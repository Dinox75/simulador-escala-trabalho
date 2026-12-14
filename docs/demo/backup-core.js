(function attachScaleBackup(global) {
    "use strict";

    const STORAGE_KEY = "simulador_escala_demo_v014_local";
    const FALLBACK_KEYS = ["simulador_escala_demo_v013", "simulador_escala_demo_v09"];
    const FORMAT = "simulador-escalas-backup";
    const MAX_FILE_BYTES = 512 * 1024;
    const MAX_SCALES = 200;
    const MAX_CYCLE = 120;
    const MAX_TURNS = 60;
    const DAY_EDITS_KEY = "escalou.orbita.day-edits.1";
    const DAY_STATUSES = new Set(["", "work", "off", "morning", "afternoon", "night", "vacation"]);

    function plainObject(value) {
        return value !== null && typeof value === "object" && !Array.isArray(value)
            && Object.getPrototypeOf(value) === Object.prototype;
    }

    function positiveInteger(value) {
        return Number.isInteger(value) && value > 0;
    }

    function validateScales(value) {
        if (!Array.isArray(value) || value.length > MAX_SCALES) {
            throw new Error(`O backup deve conter uma lista com até ${MAX_SCALES} escalas.`);
        }
        const names = new Set();
        const configurations = new Set();
        return value.map((scale, index) => {
            if (!plainObject(scale) || typeof scale.nome !== "string" ||
                scale.nome.trim() !== scale.nome || !scale.nome || scale.nome.length > 80 ||
                /[\u0000-\u001f\u007f]/u.test(scale.nome)) {
                throw new Error(`A escala ${index + 1} tem nome inválido (máximo de 80 caracteres).`);
            }
            const nameKey = scale.nome.toLocaleLowerCase("pt-BR");
            if (names.has(nameKey)) throw new Error(`O nome "${scale.nome}" aparece mais de uma vez.`);
            names.add(nameKey);

            let result;
            let allowed;
            if (scale.tipo === "ciclo_dias" || scale.tipo === "ciclo_horas") {
                const workKey = scale.tipo === "ciclo_dias" ? "dias_trabalho" : "horas_trabalho";
                const offKey = scale.tipo === "ciclo_dias" ? "dias_folga" : "horas_folga";
                if (!positiveInteger(scale[workKey]) || !positiveInteger(scale[offKey]) ||
                    scale[workKey] + scale[offKey] > MAX_CYCLE) {
                    throw new Error(`A escala "${scale.nome}" precisa de períodos positivos e ciclo de até ${MAX_CYCLE}.`);
                }
                result = { nome: scale.nome, tipo: scale.tipo, [workKey]: scale[workKey], [offKey]: scale[offKey] };
                allowed = ["nome", "tipo", workKey, offKey];
            } else if (scale.tipo === "turno_rotativo") {
                if (!Array.isArray(scale.sequencia_turnos) || !scale.sequencia_turnos.length ||
                    scale.sequencia_turnos.length > MAX_TURNS ||
                    scale.sequencia_turnos.some((turn) => typeof turn !== "string" ||
                        turn.trim() !== turn || !turn || turn.length > 32 || /[\u0000-\u001f\u007f]/u.test(turn))) {
                    throw new Error(`A escala "${scale.nome}" precisa de 1 a ${MAX_TURNS} turnos válidos.`);
                }
                result = { nome: scale.nome, tipo: scale.tipo, sequencia_turnos: [...scale.sequencia_turnos] };
                allowed = ["nome", "tipo", "sequencia_turnos"];
            } else {
                throw new Error(`A escala "${scale.nome}" tem tipo desconhecido.`);
            }
            if (Object.keys(scale).some((key) => !allowed.includes(key))) {
                throw new Error(`A escala "${scale.nome}" contém campos não reconhecidos.`);
            }
            const configuration = JSON.stringify({ ...result, nome: undefined });
            if (configurations.has(configuration)) {
                throw new Error(`A configuração da escala "${scale.nome}" está repetida.`);
            }
            configurations.add(configuration);
            return result;
        });
    }

    function readStored(storage) {
        for (const key of [STORAGE_KEY, ...FALLBACK_KEYS]) {
            const raw = storage.getItem(key);
            if (raw === null) continue;
            let value;
            try { value = JSON.parse(raw); }
            catch { throw new Error(`Os dados existentes em ${key} não são JSON válido. Eles não foram alterados.`); }
            try { return { key, scales: validateScales(value) }; }
            catch (error) { throw new Error(`Os dados existentes em ${key} precisam de revisão: ${error.message}`); }
        }
        return { key: STORAGE_KEY, scales: [] };
    }

    function validateActive(value) {
        if (value === null) return null;
        const allowed = ["version", "scale", "start", "flow", "source", "modelId", "offStart", "knownAnchor", "queryTime"];
        const cycle = global.ScaleReferences;
        const integerIn = (number, upper) => Number.isInteger(number) && number >= 0 && number < upper;
        if (!plainObject(value) || value.version !== 1 ||
            Object.keys(value).some((key) => !allowed.includes(key)) ||
            !["admin", "hours", "alternative", "custom", "saved"].includes(value.flow) ||
            (value.source != null && !["local", "api"].includes(value.source)) ||
            (value.modelId != null && (typeof value.modelId !== "string" || value.modelId.length > 80)) ||
            (value.offStart != null && !integerIn(value.offStart, 7)) ||
            (value.flow === "alternative" && !integerIn(value.offStart, 7)) ||
            (value.queryTime != null && (typeof value.queryTime !== "string" ||
                !/^([01]\d|2[0-3]):[0-5]\d$/u.test(value.queryTime)))) {
            throw new Error("A escala em uso no backup é inválida.");
        }
        const [scale] = validateScales([value.scale]);
        if (!cycle.validStart(scale.tipo, value.start) ||
            (["admin", "alternative"].includes(value.flow) && (scale.tipo !== "ciclo_dias" ||
                scale.dias_trabalho !== 5 || scale.dias_folga !== 2)) ||
            (value.flow === "hours" && (scale.tipo !== "ciclo_horas" ||
                scale.horas_trabalho !== 12 || scale.horas_folga !== 36))) {
            throw new Error("A escala em uso tem regra ou início inválido.");
        }
        if ("knownAnchor" in value) {
            const anchor = value.knownAnchor;
            if (scale.tipo !== "turno_rotativo" || !plainObject(anchor) ||
                Object.keys(anchor).some((key) => !["date", "index"].includes(key)) ||
                !integerIn(anchor.index, scale.sequencia_turnos.length) || !cycle.validStart(scale.tipo, anchor.date)) {
                throw new Error("A data de referência da sequência está inválida.");
            }
            const expected = new Date(value.start + "T00:00:00Z");
            expected.setUTCDate(expected.getUTCDate() + anchor.index);
            if (expected.toISOString().slice(0, 10) !== anchor.date) {
                throw new Error("A data de referência não corresponde à posição no ciclo.");
            }
        }
        return { ...value, scale };
    }

    function validateDayEdits(value) {
        if (!plainObject(value)) throw new Error("A lista de ajustes por dia é inválida.");
        const result = {};
        for (const [key, edit] of Object.entries(value)) {
            let scope, date;
            try {
                [scope, date] = JSON.parse(key);
            } catch { throw new Error("Um ajuste tem identificação inválida."); }
            if (typeof scope !== "string" || !scope || scope.length > 4096 ||
                key !== JSON.stringify([scope, date]) || !global.ScaleReferences.validStart("ciclo_dias", date) ||
                !plainObject(edit) || Object.keys(edit).some((field) => !["status", "note"].includes(field)) ||
                !DAY_STATUSES.has(edit.status) || typeof edit.note !== "string" || edit.note.length > 240) {
                throw new Error("O backup contém um ajuste por dia inválido.");
            }
            result[key] = { status: edit.status, note: edit.note };
        }
        return result;
    }

    function readPersonal(storage) {
        const rawActive = storage.getItem(global.ScaleActiveSelection.KEY);
        const rawEdits = storage.getItem(DAY_EDITS_KEY);
        const active = validateActive(rawActive === null ? null : JSON.parse(rawActive));
        const dayEdits = validateDayEdits(rawEdits === null ? {} : JSON.parse(rawEdits));
        // Migra chaves antigas da escala ativa para uma data local portátil,
        // mantendo as chaves originais no aparelho até o usuário restaurar.
        if (active) {
            const { scale, flow, start } = active;
            const work = scale.horas_trabalho ?? scale.dias_trabalho ?? null;
            const off = scale.horas_folga ?? scale.dias_folga ?? null;
            const turns = scale.sequencia_turnos ?? null;
            const anchor = new Date(scale.tipo === "ciclo_horas" ? start : start + "T00:00");
            const scope = JSON.stringify([flow, scale.nome, scale.tipo, start, work, off, turns]);
            const legacy = JSON.stringify([flow, scale.nome, scale.tipo, +anchor, work, off, turns]);
            for (const [key, edit] of Object.entries(dayEdits)) {
                const [owner, date] = JSON.parse(key);
                if (owner !== legacy) continue;
                const target = JSON.stringify([scope, date]);
                if (!Object.prototype.hasOwnProperty.call(dayEdits, target)) dayEdits[target] = edit;
                delete dayEdits[key];
            }
        }
        return { active, dayEdits };
    }

    function parseEnvelope(text) {
        if (typeof text !== "string" || new TextEncoder().encode(text).length > MAX_FILE_BYTES) {
            throw new Error("O arquivo excede 512 KB.");
        }
        let value;
        try { value = JSON.parse(text.replace(/^\uFEFF/u, "")); }
        catch { throw new Error("O arquivo não contém JSON válido."); }
        if (!plainObject(value) || value.format !== FORMAT || ![1, 2, 3].includes(value.version) ||
            Object.keys(value).some((key) => !["format", "version", "exported_at", "scales", "references", "active", "dayEdits"].includes(key)) ||
            (value.version === 1 && "references" in value) ||
            (value.version >= 2 && !Array.isArray(value.references)) ||
            (value.version < 3 && ("active" in value || "dayEdits" in value))) {
            throw new Error("O arquivo não é um backup compatível do Simulador.");
        }
        const scales = validateScales(value.scales);
        const references = value.version >= 2
            ? global.ScaleReferences.mergeImport([], value.references, scales, 2) : [];
        const personal = value.version === 3 ? {
            active: validateActive(value.active),
            dayEdits: validateDayEdits(value.dayEdits)
        } : {};
        return { version: value.version, scales, references, ...personal };
    }

    function parseBackup(text) {
        return parseEnvelope(text).scales;
    }

    function createBackup(scales, references = [], exportedAt = new Date().toISOString()) {
        const validScales = validateScales(scales);
        const validReferences = global.ScaleReferences.mergeImport([], references, validScales, 2);
        const text = JSON.stringify({ format: FORMAT, version: 2, exported_at: exportedAt,
            scales: validScales, references: validReferences }, null, 2);
        if (new TextEncoder().encode(text).length > MAX_FILE_BYTES) throw new Error("O backup excede 512 KB.");
        return text;
    }

    function createPersonalBackup(storage, exportedAt = new Date().toISOString()) {
        const scales = readStored(storage).scales;
        const references = global.ScaleReferences.mergeImport(
            global.ScaleReferences.read(storage), [], scales, 1);
        const personal = readPersonal(storage);
        const text = JSON.stringify({ format: FORMAT, version: 3, exported_at: exportedAt,
            scales, references, ...personal }, null, 2);
        if (new TextEncoder().encode(text).length > MAX_FILE_BYTES) throw new Error("O backup excede 512 KB.");
        return text;
    }

    function createWidgetBackup(scales, exportedAt = new Date().toISOString()) {
        const text = JSON.stringify({ format: FORMAT, version: 1, exported_at: exportedAt,
            scales: validateScales(scales) }, null, 2);
        if (new TextEncoder().encode(text).length > MAX_FILE_BYTES) throw new Error("O backup excede 512 KB.");
        return text;
    }

    global.ScaleBackup = Object.freeze({
        STORAGE_KEY, MAX_FILE_BYTES, MAX_SCALES, validateScales, readStored, parseEnvelope, parseBackup,
        DAY_EDITS_KEY, createBackup, createWidgetBackup, createPersonalBackup
    });
}(window));
