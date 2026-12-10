(() => {
    "use strict";
    const core = window.ScaleCalendarCore;
    const card = document.querySelector("#calendario-exemplo");
    if (!core || !card) return;

    const controls = card.querySelector("#exampleControls");
    const grid = card.querySelector("#exampleDays");
    const rule = card.querySelector("#exampleRule");
    const detail = card.querySelector("#exampleDetail");
    const modes = [...card.querySelectorAll("[data-example-mode]")];
    const days = core.viewDates(new Date(2026, 11, 7), "7");
    const hoursStart = new Date(2026, 11, 7, 18);
    const labels = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
    const weekday = new Intl.DateTimeFormat("pt-BR", { weekday: "long" });
    let mode = "days";
    let selected = 0;

    function time(minutes) {
        return String(Math.floor(minutes / 60)).padStart(2, "0") + ":" + String(minutes % 60).padStart(2, "0");
    }

    function periods(day, index) {
        if (mode === "days") return [{
            status: core.cycleDaysStatus(days[0], day, 5, 2),
            startMinute: 0, endMinute: 1440
        }];
        return core.cycleHoursSegments(hoursStart, day, 12, 36).map((period) =>
            index === 0 && period.startMinute < 18 * 60 ? { ...period, status: "Antes do início" } : period
        );
    }

    const buttons = days.map((day, index) => {
        const button = document.createElement("button");
        button.type = "button";
        const dayLabel = document.createElement("span");
        dayLabel.textContent = labels[index];
        const number = document.createElement("strong");
        number.textContent = String(day.getDate()).padStart(2, "0");
        const tag = document.createElement("small");
        button.append(dayLabel, number, tag);
        button.addEventListener("click", () => { selected = index; render(); });
        grid.append(button);
        return button;
    });

    function render() {
        const byHours = mode === "hours";
        modes.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.exampleMode === mode)));
        rule.textContent = byHours
            ? "12 h de trabalho, 36 h de folga. Primeiro plantão: segunda, 7/12, às 18h."
            : "5 dias de trabalho, 2 de folga. Primeiro dia de trabalho: segunda, 7/12.";
        buttons.forEach((button, index) => {
            const segments = periods(days[index], index);
            const status = segments.length > 1 ? (byHours && index === 0 ? "Início às 18h" : "Trabalho e folga") :
                segments[0].status === "Trabalhando" ? "Trabalho" : "Folga";
            button.querySelector("small").textContent = segments.length > 1 ? "Horários" : status;
            button.className = segments.length > 1 ? "mixed" : status === "Folga" ? "off" : "work";
            button.setAttribute("aria-pressed", String(index === selected));
            button.setAttribute("aria-label", `${weekday.format(days[index])}, ${days[index].getDate()} de dezembro: ${status}`);
        });
        const date = days[selected];
        const result = periods(date, selected);
        const title = document.createElement("strong");
        const label = result[0].status === "Trabalhando" ? "Trabalho" : "Folga";
        title.textContent = `${labels[selected]}, ${date.getDate()}/12 · ${byHours ? "Horários do dia" : label}`;
        if (!byHours) {
            const description = document.createElement("p");
            description.textContent = label === "Folga" ? "Dia inteiro de folga neste exemplo." : "Dia de trabalho neste exemplo.";
            detail.replaceChildren(title, description);
            return;
        }
        const list = document.createElement("ul");
        result.forEach((segment) => {
            const item = document.createElement("li");
            const status = segment.status === "Trabalhando" ? "Trabalho" : segment.status;
            item.textContent = `${time(segment.startMinute)}–${time(segment.endMinute)} · ${status}`;
            list.append(item);
        });
        detail.replaceChildren(title, list);
    }

    modes.forEach((button) => button.addEventListener("click", () => { mode = button.dataset.exampleMode; render(); }));
    render();
    card.querySelector("#exampleFallback").hidden = true;
    controls.hidden = false;
    document.querySelector("#testExample").addEventListener("click", () => card.focus({ preventScroll: true }));
})();
