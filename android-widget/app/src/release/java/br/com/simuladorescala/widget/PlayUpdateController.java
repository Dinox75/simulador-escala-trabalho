package br.com.simuladorescala.widget;

import android.content.pm.PackageManager;
import android.os.Build;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.IntentSenderRequest;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.appcompat.app.AlertDialog;
import androidx.lifecycle.Lifecycle;
import com.google.android.play.core.appupdate.AppUpdateInfo;
import com.google.android.play.core.appupdate.AppUpdateManager;
import com.google.android.play.core.appupdate.AppUpdateManagerFactory;
import com.google.android.play.core.appupdate.AppUpdateOptions;
import com.google.android.play.core.install.model.AppUpdateType;
import com.google.android.play.core.install.model.UpdateAvailability;

/** The store is the only source of update availability and installation. */
final class PlayUpdateController {
    private static final String PLAY_STORE = "com.android.vending";
    private static final AppUpdateOptions IMMEDIATE =
            AppUpdateOptions.newBuilder(AppUpdateType.IMMEDIATE).build();
    private final CalendarActivity activity;
    private final AppUpdateManager manager;
    private final ActivityResultLauncher<IntentSenderRequest> launcher;
    private AlertDialog prompt;
    private boolean querying;
    private boolean flowOpen;
    private int offeredVersion = -1;

    PlayUpdateController(CalendarActivity activity) {
        this.activity = activity;
        manager = installedByPlay(activity) ? AppUpdateManagerFactory.create(activity) : null;
        launcher = activity.registerForActivityResult(
                new ActivityResultContracts.StartIntentSenderForResult(), result -> flowOpen = false);
    }

    void onResume() {
        if (manager == null || querying || flowOpen || prompt != null) return;
        querying = true;
        // Not scoped to the activity: the callback must clear querying even after onStop.
        manager.getAppUpdateInfo().addOnCompleteListener(task -> {
            querying = false;
            if (!task.isSuccessful() || !canShowUi() || prompt != null || flowOpen) return;
            AppUpdateInfo info = task.getResult();
            if (info.updateAvailability() == UpdateAvailability.DEVELOPER_TRIGGERED_UPDATE_IN_PROGRESS) {
                start(info);
            } else if (info.updateAvailability() == UpdateAvailability.UPDATE_AVAILABLE
                    && info.isUpdateTypeAllowed(IMMEDIATE)
                    && info.availableVersionCode() != offeredVersion) {
                offeredVersion = info.availableVersionCode();
                prompt = new AlertDialog.Builder(activity)
                        .setTitle(R.string.play_update_title)
                        .setMessage(R.string.play_update_body)
                        .setNegativeButton(R.string.play_update_later, null)
                        .setPositiveButton(R.string.play_update_now, (dialog, which) -> start(info))
                        .create();
                prompt.setOnDismissListener(dialog -> prompt = null);
                prompt.show();
            }
        });
    }

    void onDestroy() {
        if (prompt != null) prompt.dismiss();
    }

    private boolean canShowUi() {
        return !activity.isFinishing() && !activity.isDestroyed()
                && activity.getLifecycle().getCurrentState().isAtLeast(Lifecycle.State.RESUMED);
    }

    private void start(AppUpdateInfo info) {
        if (canShowUi() && !flowOpen) {
            flowOpen = manager.startUpdateFlowForResult(info, launcher, IMMEDIATE);
        }
    }

    @SuppressWarnings("deprecation")
    private static boolean installedByPlay(CalendarActivity activity) {
        PackageManager packages = activity.getPackageManager();
        String packageName = activity.getPackageName();
        try {
            String installer = Build.VERSION.SDK_INT >= Build.VERSION_CODES.R
                    ? packages.getInstallSourceInfo(packageName).getInstallingPackageName()
                    : packages.getInstallerPackageName(packageName);
            return PLAY_STORE.equals(installer);
        } catch (PackageManager.NameNotFoundException | SecurityException ignored) {
            return false;
        }
    }
}
