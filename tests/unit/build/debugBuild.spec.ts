import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);

for (const extension of ["js", "cjs", "mjs"]) {
    test(`debug ${extension} bundle keeps readable names and source maps`, () => {
        const normal = readFileSync(`dist/kaplay.${extension}`, "utf8");
        const debug = readFileSync(`dist/kaplay.debug.${extension}`, "utf8");
        const sourceMap = JSON.parse(
            readFileSync(`dist/kaplay.debug.${extension}.map`, "utf8"),
        );

        expect(debug).toMatch(/(?:function|var|const|let) createEngine\b/);
        expect(debug).toContain(
            `sourceMappingURL=kaplay.debug.${extension}.map`,
        );
        expect(debug.length).toBeGreaterThan(normal.length);
        expect(sourceMap.sources).toContain("../src/core/engine.ts");
    });
}

test("debug subpath resolves separately from regular package entry points", () => {
    expect(require.resolve("kaplay")).toMatch(/dist[\\/]kaplay\.cjs$/);
    expect(require.resolve("kaplay/debug")).toMatch(
        /dist[\\/]kaplay\.debug\.cjs$/,
    );
    expect(fileURLToPath(import.meta.resolve("kaplay"))).toMatch(
        /dist[\\/]kaplay\.mjs$/,
    );
    expect(fileURLToPath(import.meta.resolve("kaplay/debug"))).toMatch(
        /dist[\\/]kaplay\.debug\.mjs$/,
    );
});

test("debug browser bundle initializes a game context", async ({ page }) => {
    await page.addScriptTag({ path: "dist/kaplay.debug.js" });
    const position = await page.evaluate(() => {
        const k = kaplay({ global: false, width: 320, height: 240 });
        const player = k.add([k.rect(10, 10), k.pos(3, 4)]);
        return { x: player.pos.x, y: player.pos.y };
    });
    expect(position).toEqual({ x: 3, y: 4 });
});
