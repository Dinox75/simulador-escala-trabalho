package br.com.simuladorescala.widget;

import static org.junit.Assert.*;
import static br.com.simuladorescala.widget.WidgetPresentation.Kind.*;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.Arrays;
import java.util.List;
import org.junit.Test;

public class WidgetPresentationTest {
    private static ScheduleEngine.Selection hourly() {
        return new ScheduleEngine.Selection(new ScheduleEngine.Scale("12x36", "ciclo_horas",
                12, 36, null), LocalDate.parse("2026-12-07"), LocalTime.of(18, 0));
    }

    @Test public void weekStartsTodayAndIncludesBothHalvesOfNightShift() {
        List<WidgetPresentation.Day> days = WidgetPresentation.days(hourly(),
                LocalDate.parse("2026-12-07"), 7);
        assertEquals(7, days.size());
        assertEquals("SEG", days.get(0).weekday);
        assertEquals("DOM", days.get(6).weekday);
        assertEquals(NIGHT, days.get(0).kind);
        assertEquals(NIGHT, days.get(1).kind);
        assertTrue(days.get(1).carry);
        assertEquals("Fim", days.get(1).chip());
        assertEquals(NIGHT, days.get(2).kind);
        assertFalse(days.get(2).carry);
        assertEquals("2026-12-13", days.get(6).date.toString());
    }

    @Test public void centerUsesCurrentPhaseWhileStripDescribesTheEntireDay() {
        assertEquals(NIGHT, WidgetPresentation.now(hourly(), LocalDateTime.parse("2026-12-08T02:00")));
        assertEquals(OFF, WidgetPresentation.now(hourly(), LocalDateTime.parse("2026-12-08T06:00")));
        assertEquals(NIGHT, WidgetPresentation.days(hourly(),
                LocalDate.parse("2026-12-08"), 3).get(0).kind);
    }

    @Test public void dayShiftScheduleStillHasFullDaysOff() {
        ScheduleEngine.Selection dayShift = new ScheduleEngine.Selection(hourly().scale,
                LocalDate.parse("2026-12-07"), LocalTime.of(6, 0));
        List<WidgetPresentation.Day> days = WidgetPresentation.days(dayShift, dayShift.startDate, 3);
        assertEquals(MORNING, days.get(0).kind);
        assertEquals(OFF, days.get(1).kind);
        assertFalse(days.get(1).carry);
    }

    @Test public void futureStartIsNotPresentedAsRealWorkAndRotatingLabelsAreRecognized() {
        assertEquals(WAIT, WidgetPresentation.now(hourly(), LocalDateTime.parse("2026-12-07T17:59")));
        assertEquals(WAIT, WidgetPresentation.days(hourly(),
                LocalDate.parse("2026-12-06"), 3).get(0).kind);
        ScheduleEngine.Selection rotate = new ScheduleEngine.Selection(
                new ScheduleEngine.Scale("Turma", "turno_rotativo", 0, 0,
                        Arrays.asList("Manhã", "Tarde", "Noite", "Folga", "Turma 4")),
                LocalDate.parse("2026-12-07"), LocalTime.MIDNIGHT);
        List<WidgetPresentation.Day> days = WidgetPresentation.days(rotate, rotate.startDate, 7);
        assertEquals(MORNING, days.get(0).kind);
        assertEquals(AFTERNOON, days.get(1).kind);
        assertEquals(NIGHT, days.get(2).kind);
        assertEquals(OFF, days.get(3).kind);
        assertEquals(WORK, days.get(4).kind);
    }
}
