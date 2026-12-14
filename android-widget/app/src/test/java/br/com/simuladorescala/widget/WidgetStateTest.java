package br.com.simuladorescala.widget;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;

import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.RuntimeEnvironment;
import org.robolectric.annotation.Config;
import android.content.Context;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;

@RunWith(RobolectricTestRunner.class)
@Config(sdk = 28)
public final class WidgetStateTest {
    @Test public void savesAnchorAndGuardAtomicallyAndClearsTogether() throws Exception {
        Context context = RuntimeEnvironment.getApplication();
        ScheduleEngine.Selection selection = new ScheduleEngine.Selection(
                new ScheduleEngine.Scale("12x36", "ciclo_horas", 12, 36, null),
                LocalDate.parse("2026-12-01"), LocalTime.of(18, 0));
        try {
            WidgetState.write(context, selection, true);
            WidgetState.Stored saved = WidgetState.readState(context);
            assertTrue(saved.adjusted);
            assertEquals("Trabalhando", ScheduleEngine.status(saved.selection,
                    LocalDateTime.parse("2026-12-02T05:59")));
            assertEquals("Folga", ScheduleEngine.status(saved.selection,
                    LocalDateTime.parse("2026-12-02T06:00")));
            WidgetState.write(context, selection, false);
            assertFalse(WidgetState.readState(context).adjusted);
        } finally {
            WidgetState.clear(context);
        }
        assertNull(WidgetState.readState(context));
    }
}
