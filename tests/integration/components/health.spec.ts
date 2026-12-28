import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
    await page.addScriptTag({ path: "dist/kaplay.js" });
});

test("onHurt and onHeal both get the amount hp changed by, as a positive number", async ({ page }) => {
    const amounts = await page.evaluate(() => {
        const k = (window as any).kaplay({ global: false });
        const obj = k.add([k.health(5, 10)]);
        const got: Record<string, number> = {};
        obj.onHurt((n: number) => got.hurt = n);
        obj.onHeal((n: number) => got.heal = n);
        obj.hp -= 2;
        obj.hp += 4;
        return got;
    });

    expect(amounts).toEqual({ hurt: 2, heal: 4 });
});
