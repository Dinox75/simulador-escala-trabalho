package br.com.simuladorescala.widget;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.widget.RemoteViews;
import android.view.View;

import java.io.IOException;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;

/** Inexact boundary alarm plus the platform's 30-minute widget refresh. */
public final class WidgetUpdater {
    private static final DateTimeFormatter MOMENT =
            DateTimeFormatter.ofPattern("dd/MM HH:mm", Locale.forLanguageTag("pt-BR"));
    private WidgetUpdater() {}

    public static void refresh(Context context) {
        ScheduleEngine.Selection selection = null;
        boolean invalid = false;
        WidgetState.Stored stored = null;
        try {
            stored = WidgetState.readState(context);
            if (stored != null) {
                selection = stored.selection;
            }
        } catch (IOException error) {
            invalid = true;
        }
        LocalDateTime now = LocalDateTime.now();
        ScheduleEngine.Snapshot snapshot = selection == null
                ? null : ScheduleEngine.snapshot(selection, now);
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        int widgetCount = updateProvider(context, manager, CompactWidget.class, R.layout.widget_compact,
                selection, snapshot, now, invalid, stored);
        widgetCount += updateProvider(context, manager, ExpandedWidget.class, R.layout.widget_expanded,
                selection, snapshot, now, invalid, stored);
        LocalDateTime next = snapshot == null ? null : snapshot.nextChange;
        if (snapshot != null && now.isBefore(WidgetPresentation.anchor(selection))) {
            next = WidgetPresentation.anchor(selection);
        }
        schedule(context, next, widgetCount > 0);
    }

    private static int updateProvider(Context context, AppWidgetManager manager,
                                       Class<?> provider, int layout,
                                       ScheduleEngine.Selection selection,
                                       ScheduleEngine.Snapshot snapshot,
                                       LocalDateTime now, boolean invalid, WidgetState.Stored stored) {
        int[] ids = manager.getAppWidgetIds(new ComponentName(context, provider));
        int horizon = layout == R.layout.widget_expanded ? 7 : 3;
        boolean adjusted = stored != null && stored.affectsForecast(now.toLocalDate(), horizon);
        for (int id : ids) {
            RemoteViews views = makeViews(context, layout, selection, adjusted ? null : snapshot, now, invalid, adjusted, horizon);
            manager.updateAppWidget(id, views);
        }
        return ids.length;
    }

    static RemoteViews makeViews(Context context, int layout, ScheduleEngine.Selection selection,
                                ScheduleEngine.Snapshot snapshot, LocalDateTime now,
                                boolean invalid, boolean adjusted, int horizon) {
        RemoteViews views = new RemoteViews(context.getPackageName(), layout);
        Intent configure = new Intent(context, CalendarActivity.class);
        PendingIntent open = PendingIntent.getActivity(context, 0, configure,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        views.setOnClickPendingIntent(R.id.widget_root, open);
        views.removeAllViews(R.id.widget_days);
        views.setTextViewText(R.id.widget_now, "Atualizado " + now.format(MOMENT));

        WidgetPresentation.Kind kind = snapshot == null ? WidgetPresentation.Kind.WAIT
                : WidgetPresentation.now(selection, now);
        views.setInt(R.id.widget_root, "setBackgroundResource", sky(kind));
        if (layout == R.layout.widget_expanded && kind != WidgetPresentation.Kind.WAIT) {
            views.setImageViewResource(R.id.widget_scene, scene(kind));
            views.setViewVisibility(R.id.widget_scene, View.VISIBLE);
        } else if (layout == R.layout.widget_expanded) {
            views.setViewVisibility(R.id.widget_scene, View.GONE);
        }

        if (snapshot == null) {
            views.setImageViewResource(R.id.widget_symbol, R.drawable.orbit_status_wait);
            views.setTextColor(R.id.widget_status, color(WidgetPresentation.Kind.WAIT));
            views.setTextViewText(R.id.widget_status,
                    adjusted ? "Há ajustes manuais" : invalid ? "Dados inválidos" : "Sem escala");
            views.setTextViewText(R.id.widget_next,
                    adjusted ? "Confira os próximos dias no app" : "Toque para configurar no app");
            views.setViewVisibility(R.id.widget_days, View.GONE);
            views.setViewVisibility(R.id.widget_range, View.GONE);
            return views;
        }
        views.setImageViewResource(R.id.widget_symbol, symbol(kind));
        views.setTextColor(R.id.widget_status, color(kind));
        String status = displayStatus(kind, snapshot.status);
        String next = "Sem mudança no ciclo";
        if (kind == WidgetPresentation.Kind.WAIT) {
            next = "Começa " + WidgetPresentation.anchor(selection).format(MOMENT);
        } else if (snapshot.nextChange != null) {
            WidgetPresentation.Kind after = WidgetPresentation.now(selection, snapshot.nextChange);
            String label = after == WidgetPresentation.Kind.OFF ? "Próxima folga"
                    : kind == WidgetPresentation.Kind.OFF ? "Próximo turno" : "Próxima mudança";
            next = label + ": " + snapshot.nextChange.format(MOMENT);
        }
        views.setTextViewText(R.id.widget_status, status);
        views.setTextViewText(R.id.widget_next, next);
        views.setTextViewText(R.id.widget_range, "PRÓXIMOS " + horizon + " DIAS");
        views.setViewVisibility(R.id.widget_days, View.VISIBLE);
        views.setViewVisibility(R.id.widget_range, View.VISIBLE);
        List<WidgetPresentation.Day> days = WidgetPresentation.days(selection, now.toLocalDate(), horizon);
        for (int offset = 0; offset < days.size(); offset++) {
            WidgetPresentation.Day day = days.get(offset);
            RemoteViews cell = new RemoteViews(context.getPackageName(), R.layout.widget_day_cell);
            cell.setTextViewText(R.id.widget_day_name, offset == 0 ? "HOJE" : day.weekday);
            cell.setTextViewText(R.id.widget_day_number, String.valueOf(day.date.getDayOfMonth()));
            cell.setTextViewText(R.id.widget_day_status, day.chip());
            cell.setTextColor(R.id.widget_day_status, color(day.kind));
            if (offset == 0) cell.setInt(R.id.widget_day_root, "setBackgroundResource", R.drawable.widget_day_today);
            cell.setContentDescription(R.id.widget_day_root,
                    (offset == 0 ? "Hoje, " : "") + day.date.format(
                            DateTimeFormatter.ofPattern("EEEE, d 'de' MMMM", Locale.forLanguageTag("pt-BR")))
                            + ", " + day.label());
            views.addView(R.id.widget_days, cell);
        }
        return views;
    }

    private static String displayStatus(WidgetPresentation.Kind kind, String status) {
        switch (kind) {
            case MORNING:
            case AFTERNOON:
            case NIGHT: return "Turno · " + kind.title;
            case OFF: return "Folga agora";
            case WAIT: return "Antes do início";
            default: return "Trabalhando".equals(status) ? "Em trabalho" : "Turno · " + status;
        }
    }

    private static int color(WidgetPresentation.Kind kind) {
        switch (kind) {
            case MORNING: return Color.rgb(255, 220, 150);
            case AFTERNOON: return Color.rgb(255, 181, 156);
            case NIGHT: return Color.rgb(191, 191, 255);
            case OFF: return Color.rgb(151, 237, 211);
            case WORK: return Color.rgb(180, 217, 255);
            default: return Color.rgb(206, 202, 227);
        }
    }

    private static int sky(WidgetPresentation.Kind kind) {
        switch (kind) {
            case MORNING: return R.drawable.widget_sky_morning;
            case AFTERNOON: return R.drawable.widget_sky_afternoon;
            case NIGHT: return R.drawable.widget_sky_night;
            case OFF: return R.drawable.widget_sky_off;
            case WORK: return R.drawable.widget_sky_work;
            default: return R.drawable.widget_background;
        }
    }

    private static int scene(WidgetPresentation.Kind kind) {
        switch (kind) {
            case MORNING: return R.drawable.widget_scene_morning;
            case AFTERNOON: return R.drawable.widget_scene_afternoon;
            case NIGHT: return R.drawable.widget_scene_night;
            case OFF: return R.drawable.widget_scene_off;
            default: return R.drawable.widget_scene_work;
        }
    }

    private static int symbol(WidgetPresentation.Kind kind) {
        switch (kind) {
            case MORNING: return R.drawable.orbit_status_morning;
            case AFTERNOON: return R.drawable.orbit_status_afternoon;
            case NIGHT: return R.drawable.orbit_status_night;
            case OFF: return R.drawable.orbit_status_off;
            case WORK: return R.drawable.orbit_status_work;
            default: return R.drawable.orbit_status_wait;
        }
    }

    private static PendingIntent alarmIntent(Context context) {
        Intent refresh = new Intent(context, RefreshReceiver.class);
        return PendingIntent.getBroadcast(context, 1, refresh,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private static void schedule(Context context, LocalDateTime nextTransition,
                                 boolean hasWidgets) {
        AlarmManager alarms = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (alarms == null) return;
        PendingIntent pending = alarmIntent(context);
        alarms.cancel(pending);
        if (!hasWidgets || nextTransition == null) return;
        long boundary = nextTransition.atZone(ZoneId.systemDefault())
                .toInstant().toEpochMilli();
        long trigger = Math.max(System.currentTimeMillis() + 1000, boundary + 1000);
        alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, trigger, pending);
    }
}
