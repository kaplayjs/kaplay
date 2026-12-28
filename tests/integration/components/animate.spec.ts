import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
    await page.addScriptTag({ path: "dist/kaplay.js" });
});

for (
    const [direction, loops, expected] of [
        ["forward", 1, 1],
        ["reverse", 1, 0],
        ["ping-pong", 1, 1],
        ["ping-pong", 2, 0],
    ] as const
) {
    test(`a ${direction} animation with ${loops} loop(s) stops on ${expected}`, async ({ page }) => {
        const value = await page.evaluate(async ([direction, loops]) => {
            const k = (window as any).kaplay({ global: false });
            const obj = k.add([k.opacity(0.5), k.animate()]);
            obj.animate("opacity", [0, 1], { duration: 0.1, loops, direction });
            await new Promise<void>((done) => obj.on("animateFinished", done));
            return obj.opacity;
        }, [direction, loops] as const);

        expect(value).toBe(expected);
    });
}
