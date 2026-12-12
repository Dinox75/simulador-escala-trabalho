import {readFileSync} from "node:fs";
import {test} from "node:test";
import assert from "node:assert/strict";
import {createContext, runInContext} from "node:vm";

const scale = (nome, dias_trabalho = 5) => ({nome, tipo: "ciclo_dias", dias_trabalho, dias_folga: 2});
const file = (nome) => {
    const bytes = new TextEncoder().encode(JSON.stringify({format:"simulador-escalas-backup",version:1,scales:[scale(nome)]}));
    return {name:"backup.json", size:bytes.length, arrayBuffer:async () => bytes.buffer};
};
function harness() {
    const hooks = new Map();
    const elements = new Map();
    const items = new Map();
    const element = () => ({
        dataset:{}, value:"", children:[],
        addEventListener(name, fn) { this[name] = fn; },
        replaceChildren(...children) { this.children = children; }
    });
    const get = selector => {
        if (!elements.has(selector)) elements.set(selector, element());
        return elements.get(selector);
    };
    const localStorage = {
        getItem:key => items.get(key) ?? null,
        setItem:(key,value) => items.set(key,value),
        removeItem:key => items.delete(key)
    };
    const window = {addEventListener:(name,fn)=>hooks.set(name,fn), confirm:()=>true};
    const document = {querySelector:get, createElement:element};
    const context = createContext({window, document, TextDecoder, TextEncoder, localStorage});
    const scripts = ["reference-core", "active-selection", "backup-core", "dados"];
    for (const script of scripts) {
        if (script === "dados") items.set(window.ScaleBackup.STORAGE_KEY, JSON.stringify([scale("Atual")]));
        runInContext(readFileSync(new URL(`../../docs/demo/${script}.js`, import.meta.url), "utf8"),
            // Keep object creation and the validator in the same VM realm.
            context);
    }
    let noStorageWrite = () => assert.deepEqual([...items.values()], [JSON.stringify([scale("Atual")])]);
    return {
        get, hooks, window, items, localStorage, noStorageWrite,
        select(value) { const input = get("#importFile"); input.files = value ? [value] : []; return input.change(); }
    };
}

test("rejects non-JSON files and large files before reading; preserves current data", async () => {
    const h = harness();
    let reads = 0;
    for (const wrong of [{name:"foto.jpg",size:300}, {name:"grande.json",size:524289}, {name:"vazio.json",size:0}]) {
        await h.select({...wrong,arrayBuffer:async()=>{reads++;return file("Outra").arrayBuffer();}});
        assert.equal(h.get("#confirmImport").disabled, true);
    }
    assert.equal(reads, 0);
    h.noStorageWrite();
});

test("ignores a previous read that finishes after a new file and keeps the latest preview", async () => {
    const h = harness();
    let finish;
    const old = h.select({...file("Antiga"), arrayBuffer:() => new Promise(resolve=>finish=resolve)});
    await h.select(file("Nova"));
    finish(await file("Antiga").arrayBuffer());
    await old;
    assert.match(h.get("#importPreview").children[2].textContent, /Nova/);
    h.noStorageWrite();
    h.get("#confirmImport").click();
    assert.match(h.items.get(h.window.ScaleBackup.STORAGE_KEY), /Nova/);
});

test("discards unfinished reads when another page changes data", async () => {
    const h = harness();
    let finish;
    const old = h.select({...file("Outra"),arrayBuffer:() => new Promise(resolve=>finish=resolve)});
    h.hooks.get("storage")({key:null});
    finish(await file("Outra").arrayBuffer());
    await old;
    assert.equal(h.get("#confirmImport").disabled, true);
    h.noStorageWrite();
});

test("requires a new preview when saved data differs from what was reviewed", async () => {
    const h = harness();
    await h.select(file("Outra"));
    const updated = JSON.stringify([scale("Atualizada em outra aba")]);
    h.items.set(h.window.ScaleBackup.STORAGE_KEY, updated);
    h.get("#confirmImport").click();
    assert.equal(h.items.get(h.window.ScaleBackup.STORAGE_KEY), updated);
    assert.equal(h.get("#confirmImport").disabled, true);
});

test("read failure and invalid reference leave current scale intact", async () => {
    const h = harness();
    await h.select({...file("Outra"),arrayBuffer:async()=>{throw new Error("leitura encerrada");}});
    assert.equal(h.get("#confirmImport").disabled, true);
    const bytes = new TextEncoder().encode(JSON.stringify({format:"simulador-escalas-backup",version:2,
        scales:[scale("Outra")], references:[{source:"local",scale:scale("Outra"),start:"2026-02-30"}]}));
    await h.select({name:"backup.json",size:bytes.length,arrayBuffer:async()=>bytes.buffer});
    assert.equal(h.get("#confirmImport").disabled, true);
    h.noStorageWrite();
});

test("if a storage write fails after confirmation, restores the saved scale", async () => {
    const h = harness();
    await h.select(file("Outra"));
    const originalSet = h.localStorage.setItem;
    h.localStorage.setItem = (key, value) => {
        if (key === h.window.ScaleReferences.KEY) throw new Error("armazenamento cheio");
        return originalSet(key, value);
    };
    h.get("#confirmImport").click();
    h.noStorageWrite();
    assert.match(h.get("#dataFeedback").textContent, /Nada foi importado/);
});
