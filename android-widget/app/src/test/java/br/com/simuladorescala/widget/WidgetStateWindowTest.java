package br.com.simuladorescala.widget;

import static org.junit.Assert.*;
import java.time.LocalDate;
import java.util.List;
import org.junit.Test;

public class WidgetStateWindowTest {
    @Test public void onlyAdjustmentsInTheVisibleWindowPauseForecast() {
        LocalDate today = LocalDate.of(2026, 12, 13);
        WidgetState.Stored stored = new WidgetState.Stored(null, false,
                List.of(today.minusDays(10), today.plusDays(4)));
        assertFalse(stored.affectsForecast(today, 3));
        assertTrue(stored.affectsForecast(today, 7));
        assertTrue(stored.affectsForecast(today.plusDays(4), 3));
        assertFalse(stored.affectsForecast(today.plusDays(5), 7));
        assertTrue(new WidgetState.Stored(null, true, List.of()).affectsForecast(today, 3));
    }
}
