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
    const dispatched = [];
    const window = {addEventListener:(name,fn)=>hooks.set(name,fn), dispatchEvent:(event)=>dispatched.push(event.type), confirm:()=>true};
    const document = {querySelector:get, createElement:element};
    const context = createContext({window, document, TextDecoder, TextEncoder, localStorage, Event});
    const scripts = ["reference-core", "active-selection", "backup-core", "dados"];
    for (const script of scripts) {
        if (script === "dados") items.set(window.ScaleBackup.STORAGE_KEY, JSON.stringify([scale("Atual")]));
        runInContext(readFileSync(new URL(`../../docs/demo/${script}.js`, import.meta.url), "utf8"),
            // Keep object creation and the validator in the same VM realm.
            context);
    }
    let noStorageWrite = () => assert.deepEqual([...items.values()], [JSON.stringify([scale("Atual")])]);
    return {
        get, hooks, window, items, localStorage, noStorageWrite, dispatched,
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

const active = {
    version: 1, flow: "custom", source: null, modelId: null, offStart: 6, start: "2026-12-11",
    scale: {nome:"Minha sequência", tipo:"turno_rotativo", sequencia_turnos:["Manhã","Noite","Folga"]},
    knownAnchor: {date:"2026-12-12",index:1}
};
const editKey = JSON.stringify([
    JSON.stringify(["custom","Minha sequência","turno_rotativo","2026-12-11",null,null,["Manhã","Noite","Folga"]]),
    "2026-12-13"
]);
const edits = {[editKey]:{status:"morning",note:"Troca confirmada"}};
function jsonFile(text) {
    const bytes = new TextEncoder().encode(text);
    return {name:"escalou-backup-v3.json",size:bytes.length,arrayBuffer:async()=>bytes.buffer};
}

test("v3 transfere a escala em uso, posição no ciclo e ajustes mesmo sem cadastros", async () => {
    const old = harness();
    const {ScaleBackup: backup, ScaleActiveSelection: activeKey} = old.window;
    old.items.delete(backup.STORAGE_KEY);
    old.items.set(activeKey.KEY, JSON.stringify(active));
    old.items.set(backup.DAY_EDITS_KEY, JSON.stringify(edits));

    const fresh = harness();
    fresh.items.clear();
    await fresh.select(jsonFile(backup.createPersonalBackup(old.localStorage)));
    assert.equal(fresh.items.size, 0);
    assert.match(fresh.get("#importPreview").children.at(-1).textContent, /Minha sequência.*1 registro/);
    fresh.get("#confirmImport").click();
    assert.deepEqual(JSON.parse(fresh.items.get(activeKey.KEY)),active);
    assert.deepEqual(JSON.parse(fresh.items.get(backup.DAY_EDITS_KEY)),edits);
    assert.deepEqual(JSON.parse(fresh.items.get(backup.STORAGE_KEY)),[]);
    assert.deepEqual(fresh.dispatched,["escalou:active-saved"]);
});

test("v3 recusa posição de referência falsa e ajuste malformado antes de gravar", async () => {
    const h = harness();
    const value = {format:"simulador-escalas-backup",version:3,scales:[],references:[],active,dayEdits:edits};
    for (const candidate of [
        {...value, active:{...active,knownAnchor:{date:"2026-12-15",index:1}}},
        {...value, dayEdits:{[editKey]:{status:"invalid",note:""}}},
        {...value, dayEdits:'not an object'},
        {...value, active:undefined}
    ]) {
        await h.select(jsonFile(JSON.stringify(candidate)));
        assert.equal(h.get("#confirmImport").disabled,true);
        h.noStorageWrite();
    }
});

test("v3 restaura escala em uso e dados anteriores se gravar ajustes falhar", async () => {
    const h = harness();
    const {ScaleBackup: backup, ScaleActiveSelection: activeKey} = h.window;
    h.items.set(activeKey.KEY, JSON.stringify(active));
    h.items.set(backup.DAY_EDITS_KEY, JSON.stringify(edits));
    const snapshot = new Map(h.items);
    await h.select(jsonFile(JSON.stringify({format:"simulador-escalas-backup",version:3,
        scales:[],references:[],active:null,dayEdits:{}})));
    const set = h.localStorage.setItem;
    h.localStorage.setItem = (key, value) => {
        if (key === backup.DAY_EDITS_KEY) throw new Error("armazenamento cheio");
        return set(key, value);
    };
    h.get("#confirmImport").click();
    assert.deepEqual(h.items,snapshot);
    assert.match(h.get("#dataFeedback").textContent,/Nada foi importado/);
    assert.deepEqual(h.dispatched,[]);
});

test("v2 continua aceito e não substitui ajustes nem a escala pessoal em uso", async () => {
    const h = harness();
    const {ScaleBackup: backup, ScaleActiveSelection: activeKey} = h.window;
    h.items.set(activeKey.KEY, JSON.stringify(active));
    h.items.set(backup.DAY_EDITS_KEY, JSON.stringify(edits));
    await h.select(jsonFile(JSON.stringify({format:"simulador-escalas-backup",version:2,scales:[],references:[]})));
    h.get("#confirmImport").click();
    assert.deepEqual(JSON.parse(h.items.get(activeKey.KEY)),active);
    assert.deepEqual(JSON.parse(h.items.get(backup.DAY_EDITS_KEY)),edits);
});

test("v3 exporta ajustes da chave antiga da escala ativa com referência portátil", () => {
    const h = harness();
    const {ScaleBackup: backup, ScaleActiveSelection: activeKey} = h.window;
    const [scope,date] = JSON.parse(editKey);
    const oldScope = JSON.parse(scope);
    oldScope[3] = +new Date(active.start + "T00:00");
    const old = {[JSON.stringify([JSON.stringify(oldScope),date])]:edits[editKey]};
    h.items.set(activeKey.KEY, JSON.stringify(active));
    h.items.set(backup.DAY_EDITS_KEY, JSON.stringify(old));
    const data = JSON.parse(backup.createPersonalBackup(h.localStorage));
    assert.deepEqual(data.dayEdits,edits);
    assert.deepEqual(JSON.parse(h.items.get(backup.DAY_EDITS_KEY)),old);
});
