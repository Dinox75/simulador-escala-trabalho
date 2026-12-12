(function attachScaleRuntimeMode(global) {
    "use strict";

    function resolve(location) {
        const host = location.hostname.toLowerCase();
        const isLoopback = host === "localhost" || host === "127.0.0.1" || host === "[::1]";
        const forcedBrowserOnly = new URLSearchParams(location.search).has("browserOnly");
        return !forcedBrowserOnly && location.protocol === "http:" && isLoopback && location.port !== "8000"
            ? "local-api-optional"
            : "browser-only";
    }

    global.ScaleRuntimeMode = Object.freeze({ resolve });
}(window));
