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
    const anchor = new Date(2026, 11, 7);
    let days = core.viewDates(anchor, "7");
    const hoursStart = new Date(2026, 11, 7, 18);
    const labels = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
    const dateLabel = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short" });
    const spokenDate = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long" });
    const weekday = new Intl.DateTimeFormat("pt-BR", { weekday: "long" });
    const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const motionToggle = card.querySelector("#exampleMotionToggle");
    let mode = "days";
    let selected = 0;
    let pointerFrame = 0;

    function updateMotion() {
        const off = card.classList.contains("orbital-flat");
        card.classList.toggle("motion-off", off);
        card.classList.remove("is-tracking");
        card.style.setProperty("--tilt-x", "0deg");
        card.style.setProperty("--tilt-y", "0deg");

    }

    function time(minutes) {
        return String(Math.floor(minutes / 60)).padStart(2, "0") + ":" + String(minutes % 60).padStart(2, "0");
    }

    function periods(day) {
        if (day < anchor) return [{ status: "Antes do início", startMinute: 0, endMinute: 1440 }];
        if (mode === "days") return [{
            status: core.cycleDaysStatus(anchor, day, 5, 2),
            startMinute: 0, endMinute: 1440
        }];
        const segments = core.cycleHoursSegments(hoursStart, day, 12, 36);
        if (+day !== +anchor) return segments;
        const startMinute = 18 * 60;
        return [{ status: "Antes do início", startMinute: 0, endMinute: startMinute },
            ...segments.filter((segment) => segment.endMinute > startMinute).map((segment) =>
                ({ ...segment, startMinute: Math.max(segment.startMinute, startMinute) }))];
    }

    const buttons = days.map((_, index) => {
        const button = document.createElement("button");
        button.type = "button";
        button.style.setProperty("--day-index", index);
        const dayLabel = document.createElement("span");
        dayLabel.textContent = labels[index];
        const number = document.createElement("strong");
        const tag = document.createElement("small");
        button.append(dayLabel, number, tag);
        button.addEventListener("click", () => { selected = index; render(true); });
        grid.append(button);
        return button;
    });

    function render(lift = false) {
        const byHours = mode === "hours";
        card.querySelector("#exampleRange").textContent = `${dateLabel.format(days[0])} – ${dateLabel.format(days[6])}`;
        modes.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.exampleMode === mode)));
        rule.textContent = byHours
            ? "12 h de trabalho, 36 h de folga. Primeiro plantão: segunda, 7/12, às 18h."
            : "5 dias de trabalho, 2 de folga. Primeiro dia de trabalho: segunda, 7/12.";
        buttons.forEach((button, index) => {
            const segments = periods(days[index]);
            const status = segments.length > 1 ? (+days[index] === +anchor ? "Início às 18h" : "Trabalho e folga") :
                segments[0].status === "Trabalhando" ? "Trabalho" : segments[0].status;
            button.querySelector("strong").textContent = String(days[index].getDate()).padStart(2, "0");
            button.querySelector("small").textContent = segments.length > 1 ? "Horários" : status;
            button.className = segments.length > 1 ? "mixed" : status === "Folga" ? "off" : status === "Trabalho" ? "work" : "";
            button.setAttribute("aria-pressed", String(index === selected));
            button.setAttribute("aria-label", `${weekday.format(days[index])}, ${spokenDate.format(days[index])}: ${status}`);
            if (lift && index === selected && !card.classList.contains("motion-off")) {
                button.classList.add("is-lifted");
                button.addEventListener("animationend", () => button.classList.remove("is-lifted"), { once: true });
            }
        });
        const date = days[selected];
        const result = periods(date);
        const title = document.createElement("strong");
        const label = result[0].status === "Trabalhando" ? "Trabalho" : result[0].status;
        title.textContent = `${labels[selected]}, ${dateLabel.format(date)} · ${byHours ? "Horários do dia" : label}`;
        if (!byHours) {
            const description = document.createElement("p");
            description.textContent = label === "Antes do início" ? "A escala de exemplo ainda não começou." :
                label === "Folga" ? "Dia inteiro de folga neste exemplo." : "Dia de trabalho neste exemplo.";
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

    modes.forEach((button) => button.addEventListener("click", () => { mode = button.dataset.exampleMode; render(true); }));
    card.addEventListener("pointermove", (event) => {
        if (event.pointerType !== "mouse" || card.classList.contains("motion-off")) return;
        const x = event.clientX;
        const y = event.clientY;
        if (pointerFrame) cancelAnimationFrame(pointerFrame);
        pointerFrame = requestAnimationFrame(() => {
            const box = card.getBoundingClientRect();
            card.style.setProperty("--tilt-x", `${(((y - box.top) / box.height) - .5) * -7}deg`);
            card.style.setProperty("--tilt-y", `${(((x - box.left) / box.width) - .5) * 9}deg`);
            card.classList.add("is-tracking");
            pointerFrame = 0;
        });
    });
    card.addEventListener("pointerleave", () => {
        if (pointerFrame) cancelAnimationFrame(pointerFrame);
        pointerFrame = 0;
        card.classList.remove("is-tracking");
        card.style.setProperty("--tilt-x", "0deg");
        card.style.setProperty("--tilt-y", "0deg");
    });
    function step(direction) {
        days = core.viewDates(core.moveView(days[0], "7", direction), "7");
        render();
    }
    window.EscalouOrbitalWeek.connect(grid, { toggle: motionToggle, surface: card, step });
    card.querySelector("#examplePrevious").addEventListener("click", () => step(-1));
    card.querySelector("#exampleNext").addEventListener("click", () => step(1));
    card.querySelector("#exampleToday").addEventListener("click", () => {
        days = core.viewDates(anchor, "7");
        selected = 0;
        render();
    });
    motionToggle.addEventListener("click", updateMotion);
    motionPreference.addEventListener("change", updateMotion);
    updateMotion();
    render();
    card.querySelector("#exampleFallback").hidden = true;
    controls.hidden = false;
    buttons[buttons.length - 1].addEventListener("animationend", () => card.classList.remove("is-playing"));
    document.querySelector("#testExample").addEventListener("click", () => {
        card.focus({ preventScroll: true });
        if (!card.classList.contains("orbital-flat")) card.classList.add("is-playing");
    });
})();
