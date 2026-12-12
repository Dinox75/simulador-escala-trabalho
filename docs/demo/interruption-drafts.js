// Local-only recovery drafts. Never used as confirmed values or included in exports.
(() => {
    const prefix = "escalou.interruption-draft.1:";
    const lifetime = 7 * 24 * 60 * 60 * 1000;
    function read(storage, key, now = Date.now()) {
        try {
            const raw = storage.getItem(prefix + key);
            if (!raw) return null;
            let record;
            try { record = JSON.parse(raw); } catch {}
            if (record?.until > now && record.until <= now + lifetime && record.value) return record.value;
            storage.removeItem(prefix + key);
        } catch {}
        return null;
    }
    function prune(storage, now = Date.now()) {
        try {
            for (let index = storage.length - 1; index >= 0; index -= 1) {
                const key = storage.key(index);
                if (key?.startsWith(prefix)) read(storage, key.slice(prefix.length), now);
            }
        } catch {}
    }
    function write(storage, key, value, now = Date.now()) {
        try {
            storage.setItem(prefix + key, JSON.stringify({until: now + lifetime, value}));
            return true;
        } catch { return false; }
    }
    function clear(storage, key) {
        try { storage.removeItem(prefix + key); return true; }
        catch { return false; }
    }
    function safeStorage() {
        try { return globalThis.localStorage; } catch { return null; }
    }
    globalThis.EscalouDrafts = {
        read: key => read(safeStorage(), key),
        prune: () => prune(safeStorage()),
        write: (key, value) => write(safeStorage(), key, value),
        clear: key => clear(safeStorage(), key)
    };
    if (typeof module !== "undefined") module.exports = {read, prune, write, clear, lifetime};
})();
