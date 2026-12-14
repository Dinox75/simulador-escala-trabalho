package br.com.simuladorescala.widget;

import static org.junit.Assert.*;
import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.drawable.GradientDrawable;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.util.Arrays;
import java.util.HashSet;
import java.util.Set;
import android.view.View;
import android.widget.LinearLayout;
import android.widget.RemoteViews;
import android.widget.TextView;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.RuntimeEnvironment;
import org.robolectric.annotation.Config;

@RunWith(RobolectricTestRunner.class)
@Config(sdk = 34, qualifiers = "mdpi")
@org.robolectric.annotation.GraphicsMode(org.robolectric.annotation.GraphicsMode.Mode.NATIVE)
public class WidgetViewsTest {
    private static String text(View view, int id) {
        return ((TextView) view.findViewById(id)).getText().toString();
    }

    @Test public void bothSizesInflateAndDescribeNightAndRestWithoutColorAlone() {
        Context context = RuntimeEnvironment.getApplication();
        ScheduleEngine.Selection selection = new ScheduleEngine.Selection(
                new ScheduleEngine.Scale("12x36", "ciclo_horas", 12, 36, null),
                LocalDate.parse("2026-12-07"), LocalTime.of(18, 0));
        LocalDateTime now = LocalDateTime.parse("2026-12-08T02:00");
        for (int count : new int[]{3, 7}) {
            int layout = count == 3 ? R.layout.widget_compact : R.layout.widget_expanded;
            RemoteViews widget = WidgetUpdater.makeViews(context, layout, selection,
                    ScheduleEngine.snapshot(selection, now), now, false, false, count);
            View root = widget.apply(context, new LinearLayout(context));
            LinearLayout strip = root.findViewById(R.id.widget_days);
            assertEquals(count, strip.getChildCount());
            assertEquals("Turno · Noite", text(root, R.id.widget_status));
            assertEquals("HOJE", text(strip.getChildAt(0), R.id.widget_day_name));
            assertEquals("Fim", text(strip.getChildAt(0), R.id.widget_day_status));
            assertEquals("Noite", text(strip.getChildAt(1), R.id.widget_day_status));
            assertTrue(strip.getChildAt(0).getContentDescription().toString().contains("Fim de turno"));
        }
    }

    @Test public void weeklyWidgetUsesMoreHeightAndSceneFollowsShiftNotClock() throws IOException {
        Context context = RuntimeEnvironment.getApplication();
        ScheduleEngine.Selection selection = new ScheduleEngine.Selection(
                new ScheduleEngine.Scale("Teste", "turno_rotativo", 0, 0,
                        Arrays.asList("Manhã", "Tarde", "Noite", "Folga")),
                LocalDate.parse("2026-12-13"), LocalTime.MIDNIGHT);
        String[] titles = {"Turno · Manhã", "Turno · Tarde", "Turno · Noite", "Folga agora"};
        Set<Integer> backgroundColors = new HashSet<>();
        for (int day = 0; day < titles.length; day++) {
            LocalDateTime now = LocalDateTime.parse("2026-12-13T14:00").plusDays(day);
            View root = WidgetUpdater.makeViews(context, R.layout.widget_expanded, selection,
                    ScheduleEngine.snapshot(selection, now), now, false, false, 7)
                    .apply(context, new LinearLayout(context));
            assertEquals(titles[day], text(root, R.id.widget_status));
            backgroundColors.add(((GradientDrawable) root.getBackground()).getColors()[0]);
            View scene = root.findViewById(R.id.widget_scene);
            assertEquals(View.VISIBLE, scene.getVisibility());
            assertEquals(View.IMPORTANT_FOR_ACCESSIBILITY_NO, scene.getImportantForAccessibility());
            for (int[] size : new int[][]{{250, 210}, {360, 280}}) {
                root.measure(View.MeasureSpec.makeMeasureSpec(size[0], View.MeasureSpec.EXACTLY),
                        View.MeasureSpec.makeMeasureSpec(size[1], View.MeasureSpec.EXACTLY));
                root.layout(0, 0, size[0], size[1]);
                assertTrue(root.findViewById(R.id.widget_hero).getHeight() >= (size[1] == 280 ? 110 : 57));
                int footerBottom = root.findViewById(R.id.widget_now).getBottom();
                assertTrue(footerBottom >= size[1] - 25 && footerBottom <= size[1]);
            }
            String previews = System.getenv("ESCALOU_WIDGET_RENDER_DIR");
            if (previews != null) {
                Bitmap bitmap = Bitmap.createBitmap(root.getWidth() * 2, root.getHeight() * 2,
                        Bitmap.Config.ARGB_8888);
                Canvas canvas = new Canvas(bitmap);
                canvas.scale(2, 2);
                root.draw(canvas);
                try (FileOutputStream out = new FileOutputStream(new File(previews, "widget-" + day + ".png"))) {
                    bitmap.compress(Bitmap.CompressFormat.PNG, 100, out);
                }
            }
            assertEquals(7, ((LinearLayout) root.findViewById(R.id.widget_days)).getChildCount());
        }
        assertEquals(4, backgroundColors.size());
    }

    @Test public void adjustedScheduleDoesNotRenderMisleadingDayStrip() {
        Context context = RuntimeEnvironment.getApplication();
        RemoteViews widget = WidgetUpdater.makeViews(context, R.layout.widget_expanded, null, null,
                LocalDateTime.parse("2026-12-08T08:00"), false, true, 7);
        View root = widget.apply(context, new LinearLayout(context));
        assertEquals("Há ajustes manuais", text(root, R.id.widget_status));
        assertEquals(View.GONE, root.findViewById(R.id.widget_days).getVisibility());
    }
}
