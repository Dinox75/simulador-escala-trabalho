const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.join(__dirname, "../..");
const fixture = path.join(root, "android-widget/app/src/test/resources/parity-cases.tsv");
const rows = fs.readFileSync(fixture, "utf8").trimEnd().split(/\r?\n/).slice(1);
const window = {};
vm.runInNewContext(fs.readFileSync(path.join(root, "docs/demo/calendar-core.js"), "utf8"), { window });
const core = window.ScaleCalendarCore;

for (const [i, row] of rows.entries()) {
    const [type, date, time, work, off, turns, query, expected] = row.split("\t");
    test(`paridade Web ${i + 1}: ${type}, ${date} → ${query}`, () => {
        const start = new Date(date + "T" + time + ":00");
        const at = new Date(query);
        const actual = {
            ciclo_dias: () => core.cycleDaysStatus(start, at, Number(work), Number(off)),
            ciclo_horas: () => core.cycleHoursStatus(start, at, Number(work), Number(off)),
            turno_rotativo: () => core.rotativeStatus(start, at, turns.split("|")),
        }[type]();
        assert.equal(actual, expected);
    });
}
