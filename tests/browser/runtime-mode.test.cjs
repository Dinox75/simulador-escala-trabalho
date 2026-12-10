const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const test = require("node:test");

const root = path.join(__dirname, "../../docs/demo");
const publicWindow = {};
const context = vm.createContext({ window: publicWindow, URLSearchParams });

for (const [url, expected] of [
    ["https://dinox75.github.io/simulador-escala-trabalho/demo/", "browser-only"],
    ["https://escalou.example/demo/", "browser-only"],
    ["http://192.168.0.10:8080/demo/", "browser-only"],
    ["file:///tmp/simulador.html", "browser-only"],
    ["http://localhost:8080/demo/", "local-api-optional"],
    ["http://127.0.0.1:5500/docs/demo/", "local-api-optional"],
    ["http://[::1]:8080/demo/", "local-api-optional"],
    ["http://127.0.0.1:8000/demo/", "browser-only"],
    ["https://localhost:8080/demo/", "browser-only"],
    ["http://localhost:8080/demo/?browserOnly", "browser-only"],
    ["http://localhost:8080/demo/?browserOnly=false", "browser-only"],
    ["http://localhost:8080/demo/?other=browserOnly", "local-api-optional"],
]) {
    test(url, () => {
        if (!publicWindow.ScaleRuntimeMode) {
            assert.ok(fs.existsSync(path.join(root, "runtime-mode.js")), "módulo runtime-mode.js ausente");
            vm.runInContext(fs.readFileSync(path.join(root, "runtime-mode.js"), "utf8"), context);
        }
        assert.equal(publicWindow.ScaleRuntimeMode.resolve(new URL(url)), expected);
    });
}
