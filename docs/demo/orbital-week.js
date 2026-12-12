(() => {
    "use strict";

    // The scene delegates navigation and selection to the page that owns the dates.
    function connect(grid, { toggle, surface, isActive = () => true, step }) {
        const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
        let flat = false;
        let gesture = null;
        let suppressClick = false;

        function updateMode() {
            const active = isActive();
            const planar = flat || preference.matches;
            toggle.hidden = !active;
            toggle.disabled = preference.matches;
            toggle.setAttribute("aria-pressed", String(planar));
            surface.classList.toggle("orbital-active", active);
            surface.classList.toggle("orbital-flat", planar);
        }

        toggle.addEventListener("click", () => {
            flat = !flat;
            updateMode();
        });
        preference.addEventListener("change", updateMode);

        grid.addEventListener("pointerdown", (event) => {
            if (!isActive() || !event.isPrimary || event.button !== 0) return;
            suppressClick = false;
            gesture = { id: event.pointerId, x: event.clientX, y: event.clientY, horizontal: false };
        });
        grid.addEventListener("pointermove", (event) => {
            if (gesture?.id !== event.pointerId || gesture.horizontal) return;
            const x = Math.abs(event.clientX - gesture.x);
            const y = Math.abs(event.clientY - gesture.y);
            if (y > 12 && y >= x) gesture = null;
            else if (x > 12 && x > y * 1.3) {
                gesture.horizontal = true;
                grid.setPointerCapture(event.pointerId);
            }
        });
        grid.addEventListener("pointerup", (event) => {
            if (gesture?.id !== event.pointerId) return;
            const x = event.clientX - gesture.x;
            suppressClick = gesture.horizontal;
            gesture = null;
            if (suppressClick && Math.abs(x) >= 42) step(x < 0 ? 1 : -1);
        });
        grid.addEventListener("pointercancel", () => { gesture = null; });
        grid.addEventListener("lostpointercapture", (event) => {
            if (event.target === grid) gesture = null;
        });
        grid.addEventListener("pointerleave", () => {
            if (!gesture?.horizontal) gesture = null;
        });
        grid.addEventListener("click", (event) => {
            if (!suppressClick || event.detail === 0) return;
            suppressClick = false;
            event.stopImmediatePropagation();
            event.preventDefault();
        }, true);
        grid.addEventListener("keydown", (event) => {
            if (!isActive() || !["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
            const buttons = [...grid.querySelectorAll("button")];
            const index = buttons.indexOf(event.target);
            if (index < 0) return;
            const next = event.key === "Home" ? 0 : event.key === "End" ? buttons.length - 1
                : index + (event.key === "ArrowRight" ? 1 : -1);
            event.preventDefault();
            buttons[Math.max(0, Math.min(buttons.length - 1, next))].focus();
        });

        updateMode();
        return updateMode;
    }

    window.EscalouOrbitalWeek = { connect };
})();
