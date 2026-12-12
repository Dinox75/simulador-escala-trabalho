import {test} from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
const {write, read, clear, prune, lifetime} = createRequire(import.meta.url)("../../docs/demo/interruption-drafts.js");

function memory() {
    const data = new Map();
    return {
        data, get length() { return data.size; },
        key: index => [...data.keys()][index],
        getItem: key => data.get(key) ?? null,
        setItem: (key, value) => data.set(key, value),
        removeItem: key => data.delete(key)
    };
}

test("stores drafts under independent keys and expires them without touching confirmed data", () => {
    const store = memory();
    store.setItem("confirmed", "important");
    write(store, "guide", {flow:"hours"}, 10);
    write(store, "day:dateA", {note:"Teste"}, 1000);
    write(store, "day:dateB", {status:"off"}, 1000);
    assert.deepEqual(read(store, "guide", 11), {flow:"hours"});
    assert.equal(read(store, "day:dateA", 11), null); // future timestamp not accepted
    prune(store, 10 + lifetime);
    assert.equal(read(store, "guide", 10 + lifetime), null);
    assert.deepEqual(read(store, "day:dateB", 10 + lifetime), {status:"off"});
    clear(store, "day:dateB");
    assert.equal(store.data.size, 1);
    assert.equal(store.getItem("confirmed"), "important");
});

test("storage failure is harmless and reported to write callers", () => {
    assert.equal(write(null, "guide", {}, 0), false);
    assert.equal(read(null, "guide", 0), null);
    assert.doesNotThrow(() => prune(null, 0));
    assert.equal(clear(null, "guide"), false);
});
