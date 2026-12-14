(function initDeviceData() {
    "use strict";

    const backup = window.ScaleBackup;
    const activeSelection = window.ScaleActiveSelection;
    const references = window.ScaleReferences;
    const count = document.querySelector("#storedCount");
    const feedback = document.querySelector("#dataFeedback");
    const exportButton = document.querySelector("#exportBackup");
    const compatExportButton = document.querySelector("#exportCompatBackup");
    const widgetExportButton = document.querySelector("#exportWidgetBackup");
    const fileInput = document.querySelector("#importFile");
    const preview = document.querySelector("#importPreview");
    const confirmButton = document.querySelector("#confirmImport");
    let current = [];
    let currentReferences = [];
    let pending = null;
    let reviewedState = null;
    let readGeneration = 0;

    function message(text, error = false) {
        feedback.textContent = text;
        feedback.dataset.feedbackType = error ? "error" : "success";
    }

    function clearPreview() {
        readGeneration += 1;
        pending = null;
        reviewedState = null;
        confirmButton.disabled = true;
        preview.hidden = true;
        preview.replaceChildren();
    }

    function refreshCurrent() {
        try {
            const stored = backup.readStored(localStorage);
            current = stored.scales;
            currentReferences = references.read(localStorage);
            count.textContent = `${current.length} escala${current.length === 1 ? "" : "s"} salva${current.length === 1 ? "" : "s"} neste navegador.`;
            const active = activeSelection.read(localStorage);
            count.textContent += active ? ` Em uso: ${active.scale?.nome || "escala guardada"}.` : " Nenhuma escala em uso.";
            exportButton.disabled = false;
            if (compatExportButton) compatExportButton.disabled = false;
            widgetExportButton.disabled = false;
            return true;
        } catch (error) {
            current = [];
            count.textContent = "Os dados locais precisam de revisão; nenhuma escala foi alterada.";
            exportButton.disabled = true;
            if (compatExportButton) compatExportButton.disabled = true;
            widgetExportButton.disabled = true;
            clearPreview();
            message(error.message, true);
            return false;
        }
    }

    async function downloadBackup(widget = false, compat = false) {
        try {
            if (!refreshCurrent()) return;
            const text = widget ? backup.createWidgetBackup(current) :
                compat ? backup.createBackup(current, references.mergeImport(currentReferences, [], current, 1)) :
                    backup.createPersonalBackup(localStorage);
            const name = `${widget ? "backup-widget-v1" : compat ? "backup-escalas-v2" : "escalou-backup-v3"}-${new Date().toISOString().slice(0, 10)}.json`;
            if (window.Capacitor?.isNativePlatform?.() && typeof window.Capacitor?.Plugins?.EscalouWidget?.saveBackup === "function") {
                const result = await window.Capacitor.Plugins.EscalouWidget.saveBackup({ text, name });
                message(result.saved ? "Backup salvo no local escolhido." : "Exportação cancelada. Seus dados continuam no aparelho.");
                return;
            }
            const url = URL.createObjectURL(new Blob([text], { type: "application/json;charset=utf-8" }));
            const link = document.createElement("a");
            link.href = url;
            link.download = name;
            document.body.append(link);
            link.click();
            link.remove();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
            message("Download solicitado. Confira se o arquivo apareceu e guarde uma cópia fora deste dispositivo.");
        } catch (error) { message(error.message, true); }
    }

    function activeImportEffect(active, scales, nextReferences, version) {
        if (version === 3) return { remove: false, start: null };
        if (!active) return { remove: false, start: null };
        if (activeSelection.invalidatedByReplacement(active, current, scales)) {
            return { remove: true, start: null, reason: "cadastro removido ou alterado" };
        }
        const source = active.flow === "saved" ? (active.source || "local") : "model";
        let start = null;
        try { start = references.find(nextReferences, active.scale, source); }
        catch { /* Um registro legado pode ter parâmetros que exigem nova confirmação. */ }
        if (version === 2 && active.flow === "saved" && source === "local" && !start) {
            return { remove: true, start: null, reason: "referência ausente no backup v2" };
        }
        return { remove: false, start: start && start !== active.start ? start : null };
    }

    function personalEffect(envelope) {
        const name = envelope.active?.scale.nome;
        const edits = Object.values(envelope.dayEdits).filter((edit) => edit.status || edit.note).length;
        return (name ? `A escala em uso será substituída por “${name}”.` : "O arquivo não tem escala em uso; a escala em uso neste aparelho será removida.") +
            ` Os ajustes e anotações atuais serão substituídos por ${edits} registro(s) do arquivo.`;
    }

    function showPreview(envelope, active) {
        const scales = envelope.scales;
        const nextReferences = references.mergeImport(currentReferences, envelope.references, scales, envelope.version);
        const existingNames = new Set(current.map((scale) => scale.nome.toLocaleLowerCase("pt-BR")));
        const incomingNames = new Set(scales.map((scale) => scale.nome.toLocaleLowerCase("pt-BR")));
        const removed = current.filter((scale) => !incomingNames.has(scale.nome.toLocaleLowerCase("pt-BR")));
        const added = scales.filter((scale) => !existingNames.has(scale.nome.toLocaleLowerCase("pt-BR")));
        const title = document.createElement("h3");
        title.textContent = "Prévia da substituição";
        const description = document.createElement("p");
        description.textContent = `Neste navegador: ${current.length} escala(s). No arquivo: ${scales.length} escala(s). ${removed.length} nome(s) sairão e ${added.length} nome(s) entrarão. Escalas de mesmo nome receberão a configuração do arquivo.`;
        const names = document.createElement("p");
        names.textContent = `O arquivo contém: ${scales.slice(0, 8).map((scale) => scale.nome).join(", ")}${scales.length > 8 ? "…" : ""}${scales.length ? "." : " nenhuma escala."}`;
        const effect = activeImportEffect(active, scales, nextReferences, envelope.version);
        const activeEffect = document.createElement("p");
        activeEffect.textContent = envelope.version === 3 ? personalEffect(envelope) : effect.remove
            ? `A consulta guardada "${active.scale.nome}" também será removida: ${effect.reason}.`
            : effect.start ? `A consulta guardada passará a usar a referência ${effect.start} do backup.` :
                active ? "A consulta guardada permanecerá neste dispositivo." :
                "Não há consulta guardada para remover.";
        const referenceEffect = document.createElement("p");
        referenceEffect.textContent = `Formato v${envelope.version}: ${currentReferences.length} referência(s) agora; ${nextReferences.length} após importar. ` +
            (envelope.version === 1
                ? "O arquivo não traz referências; as de cadastros idênticos serão mantidas, e as de cadastros removidos ou alterados serão descartadas."
                : "As referências locais serão substituídas pelas do arquivo; referências de modelos e da API local que não aparecem nele permanecem.");
        preview.replaceChildren(title, description, names, referenceEffect, activeEffect);
        preview.hidden = false;
        confirmButton.disabled = false;
    }

    function currentState(active) {
        return JSON.stringify([current, currentReferences, active, localStorage.getItem(backup.DAY_EDITS_KEY)]);
    }

    function requireNewPreview() {
        clearPreview();
        fileInput.value = "";
        message("Os dados mudaram. Selecione o backup novamente antes de importar.", true);
    }

    async function prepareImport() {
        clearPreview();
        const file = fileInput.files?.[0];
        if (!file) return;
        if (!refreshCurrent()) return;
        const generation = readGeneration;
        message("Lendo o backup neste dispositivo…");
        try {
            if (!/\.json$/iu.test(file.name)) throw new Error("Selecione um backup .json do Escalou.");
            if (file.size === 0) throw new Error("O arquivo está vazio.");
            if (file.size > backup.MAX_FILE_BYTES) throw new Error("O arquivo excede 512 KB.");
            const bytes = await file.arrayBuffer();
            if (generation !== readGeneration) return;
            const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
            const envelope = backup.parseEnvelope(text);
            if (!refreshCurrent()) return;
            const active = activeSelection.read(localStorage);
            showPreview(envelope, active);
            reviewedState = currentState(active);
            pending = envelope;
            message("Confira a prévia. As escalas atuais continuam intactas até sua confirmação.");
        } catch (error) {
            if (generation !== readGeneration) return;
            clearPreview();
            fileInput.value = "";
            message(`Backup não importado: ${error.message}`, true);
        }
    }

    function confirmImport() {
        if (!pending) return;
        if (!refreshCurrent()) return;
        const active = activeSelection.read(localStorage);
        if (currentState(active) !== reviewedState) {
            requireNewPreview();
            return;
        }
        let nextReferences;
        try { nextReferences = references.mergeImport(currentReferences, pending.references, pending.scales, pending.version); }
        catch (error) { message(error.message, true); return; }
        const effect = activeImportEffect(active, pending.scales, nextReferences, pending.version);
        const effectText = pending.version === 3 ? ` ${personalEffect(pending)}` : effect.remove ? " A consulta guardada vinculada será removida." :
            effect.start ? ` A consulta guardada passará a usar ${effect.start}.` : " A consulta guardada permanecerá.";
        if (!window.confirm(`Substituir as ${current.length} escala(s) deste navegador pelas ${pending.scales.length} escala(s) do backup v${pending.version}? ${currentReferences.length} referência(s) atuais, ${nextReferences.length} após importar.${effectText} Esta ação não altera a API local.`)) return;
        if (!pending || !refreshCurrent()) return;
        if (currentState(activeSelection.read(localStorage)) !== reviewedState) {
            requireNewPreview();
            return;
        }
        const changes = [
            [backup.STORAGE_KEY, JSON.stringify(pending.scales)],
            [references.KEY, JSON.stringify(nextReferences)]
        ];
        if (pending.version === 3) {
            changes.push([activeSelection.KEY, pending.active ? JSON.stringify(pending.active) : null],
                [backup.DAY_EDITS_KEY, JSON.stringify(pending.dayEdits)]);
        } else if (effect.remove) changes.push([activeSelection.KEY, null]);
        else if (effect.start) changes.push([activeSelection.KEY, JSON.stringify({ ...active, start: effect.start })]);
        const applied = [];
        const write = (key, value) => value === null ? localStorage.removeItem(key) : localStorage.setItem(key, value);
        try {
            const snapshot = changes.map(([key]) => [key, localStorage.getItem(key)]);
            for (const [i, [key, value]] of changes.entries()) {
                write(key, value);
                applied.push(snapshot[i]);
            }
        } catch (error) {
            let rollbackFailed = false;
            for (const [key, value] of applied.reverse()) {
                try { write(key, value); } catch { rollbackFailed = true; }
            }
            message(rollbackFailed ? "Falha ao restaurar os dados anteriores. Guarde seu arquivo e confira os dados neste dispositivo."
                : `Nada foi importado: ${error.message}`, true);
            return;
        }
        const restored = pending.version === 3;
        clearPreview();
        fileInput.value = "";
        refreshCurrent();
        if (typeof window.dispatchEvent === "function") window.dispatchEvent(new Event("escalou:active-saved"));
        message(restored ? "Backup restaurado, incluindo a escala em uso e os ajustes do arquivo. Abra o calendário para conferir."
            : "Backup importado. Abra o calendário para conferir as escalas restauradas.");
    }

    const menuButton = document.querySelector("#mobileMenuButton");
    const menu = document.querySelector("#navLinks");
    menuButton.addEventListener("click", () => {
        const expanded = menu.classList.toggle("open");
        menuButton.setAttribute("aria-expanded", String(expanded));
        menuButton.setAttribute("aria-label", expanded ? "Fechar menu" : "Abrir menu");
    });
    exportButton.addEventListener("click", () => downloadBackup(false));
    compatExportButton?.addEventListener("click", () => downloadBackup(false, true));
    widgetExportButton.addEventListener("click", () => downloadBackup(true));
    fileInput.addEventListener("change", prepareImport);
    confirmButton.addEventListener("click", confirmImport);
    window.addEventListener("storage", (event) => {
        if (event.key === null || event.key === backup.STORAGE_KEY ||
            event.key === activeSelection.KEY || event.key === references.KEY || event.key === backup.DAY_EDITS_KEY) {
            requireNewPreview();
            refreshCurrent();
        }
    });
    refreshCurrent();
}());
