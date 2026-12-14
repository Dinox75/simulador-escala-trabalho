package br.com.simuladorescala.widget;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

/** The calendar is bundled in the APK and opens without a network connection. */
public final class CalendarActivity extends BridgeActivity {
    private PlayUpdateController updates;

    @Override public void onCreate(Bundle state) {
        registerPlugin(EscalouWidgetPlugin.class);
        super.onCreate(state);
        updates = new PlayUpdateController(this);
    }

    @Override public void onResume() {
        super.onResume();
        WidgetUpdater.refresh(this);
        updates.onResume();
    }

    @Override public void onDestroy() {
        if (updates != null) updates.onDestroy();
        super.onDestroy();
    }
}
