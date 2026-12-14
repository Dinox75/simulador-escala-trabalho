package br.com.simuladorescala.widget;

import java.text.Normalizer;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

final class WidgetPresentation {
    enum Kind {
        MORNING("Manhã", "Manhã"), AFTERNOON("Tarde", "Tarde"), NIGHT("Noite", "Noite"),
        WORK("Trab.", "Trabalho"), OFF("Folga", "Folga"), WAIT("—", "Ainda não começou");
        final String chip, title;
        Kind(String chip, String title) { this.chip = chip; this.title = title; }
    }
    private static final String[] DAYS = {"SEG", "TER", "QUA", "QUI", "SEX", "SÁB", "DOM"};
    private WidgetPresentation() {}

    static final class Day {
        final LocalDate date;
        final String weekday;
        final Kind kind;
        final boolean carry;
        Day(LocalDate date, Kind kind, boolean carry) {
            this.date = date;
            this.weekday = DAYS[date.getDayOfWeek().getValue() - 1];
            this.kind = kind;
            this.carry = carry;
        }
        String chip() { return carry ? "Fim" : kind.chip; }
        String label() { return carry ? "Fim de turno iniciado antes, sem novo turno neste dia" : kind.title; }
    }

    private static boolean hourly(ScheduleEngine.Selection selection) {
        return "ciclo_horas".equals(selection.scale.type);
    }

    static LocalDateTime anchor(ScheduleEngine.Selection selection) {
        return hourly(selection) ? selection.startDate.atTime(selection.startTime)
                : selection.startDate.atStartOfDay();
    }

    static Kind now(ScheduleEngine.Selection selection, LocalDateTime now) {
        if (now.isBefore(anchor(selection))) return Kind.WAIT;
        String status = ScheduleEngine.status(selection, now);
        if (!hourly(selection)) return kindFromTurn(status);
        if ("Folga".equals(status)) return Kind.OFF;
        LocalDateTime start = ScheduleEngine.nextChange(selection, now).minusHours(selection.scale.work);
        int hour = start.getHour();
        if (hour < 6 || hour >= 18) return Kind.NIGHT;
        return hour < 12 ? Kind.MORNING : Kind.AFTERNOON;
    }

    static List<Day> days(ScheduleEngine.Selection selection, LocalDate start, int count) {
        List<Day> days = new ArrayList<>(count);
        for (int offset = 0; offset < count; offset++) {
            LocalDate date = start.plusDays(offset);
            LocalDateTime first = date.atStartOfDay();
            LocalDateTime end = date.plusDays(1).atStartOfDay();
            LocalDateTime begin = anchor(selection);
            Kind kind;
            boolean carry = false;
            if (!begin.isBefore(end)) {
                kind = Kind.WAIT;
            } else {
                if (first.isBefore(begin)) first = begin;
                kind = now(selection, first);
                if (hourly(selection)) {
                    // A day with any working interval is not a whole day off.
                    // If two distinct shift kinds touch it, show the neutral work label.
                    LocalDateTime next = ScheduleEngine.nextChange(selection, first);
                    carry = kind != Kind.OFF && first.equals(date.atStartOfDay()) &&
                            first.isAfter(begin) && now(selection, first.minusNanos(1)) != Kind.OFF &&
                            next.isBefore(end) && now(selection, next) == Kind.OFF;
                    while (next.isBefore(end)) {
                        Kind nextKind = now(selection, next);
                        if (nextKind != Kind.OFF) {
                            carry = false;
                            kind = kind == Kind.OFF ? nextKind : kind == nextKind ? kind : Kind.WORK;
                        }
                        next = ScheduleEngine.nextChange(selection, next);
                    }
                }
            }
            days.add(new Day(date, kind, carry));
        }
        return days;
    }

    private static Kind kindFromTurn(String status) {
        String turn = Normalizer.normalize(status, Normalizer.Form.NFD)
                .replaceAll("\\p{M}+", "").toLowerCase(Locale.ROOT);
        switch (turn) {
            case "manha": return Kind.MORNING;
            case "tarde": return Kind.AFTERNOON;
            case "noite": return Kind.NIGHT;
            case "folga":
            case "descanso":
            case "ferias": return Kind.OFF;
            default: return Kind.WORK;
        }
    }
}
