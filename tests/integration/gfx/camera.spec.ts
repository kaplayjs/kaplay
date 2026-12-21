import { expect, test } from "@playwright/test";

for (const mode of ["vector", "timed vector", "timed scalar"]) {
    test(`zero-intensity shake keeps screen coordinates stable (${mode})`, async ({ page }) => {
        await page.addScriptTag({ path: "dist/kaplay.js" });
        const positions = await page.evaluate((mode) => {
            const k = kaplay({ global: false, width: 200, height: 120 });
            return new Promise<number[][]>((resolve) => {
                const frames: number[][] = [];
                k.onLoad(() => {
                    const intensity = mode === "timed scalar"
                        ? 0
                        : k.vec2(0, 0);
                    k.shake(intensity, mode === "vector" ? undefined : 0.5);
                    k.onDraw(() => {
                        const p = k.toScreen(k.vec2(100, 60));
                        frames.push([p.x, p.y]);
                        if (frames.length === 2) resolve(frames);
                    });
                });
            });
        }, mode);
        expect(positions).toEqual([[100, 60], [100, 60]]);
    });
}
