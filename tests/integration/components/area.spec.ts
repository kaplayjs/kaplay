import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
    await page.addScriptTag({ path: "dist/kaplay.js" });
});

test.describe("area component", () => {
    test("sets correct cursor on hover", async ({ page }) => {
        const result = await page.evaluate(async () => {
            const k = kaplay({ global: false });
            const results: string[] = [];

            // overlapping objects
            const objL = k.add([
                k.pos(10),
                k.rect(100, 100),
                k.area({ cursor: "pointer" }),
            ]);
            const objR = k.add([
                k.pos(objL.pos.add(50, 0)),
                k.rect(100, 100),
                k.area({ cursor: "grab" }),
            ]);
            const objB = k.add([
                k.pos(objL.pos.add(25, 50)),
                k.rect(100, 100),
                k.area({ cursor: "crosshair" }),
            ]);

            const pushResult = async () => {
                await k.wait(0.1, () => results.push(k.getCursor()));
            };

            await k.nextFrame();
            await pushResult(); // default

            k._k.app.state.mousePos = objL.pos.add(1);
            await pushResult(); // pointer
            k._k.app.state.mousePos = objR.pos.add(1);
            await pushResult(); // grab
            k._k.app.state.mousePos = objB.pos.add(objB.width / 2, 1); // all 3 overlap
            await pushResult(); // crosshair

            objB.destroy();
            await pushResult(); // grab

            k._k.app.state.mousePos = k.vec2(0);
            await pushResult(); // default

            objL.use(k.z(1));
            k._k.app.state.mousePos = objR.pos.add(1);
            await pushResult(); // pointer

            objL.area.cursor = null;
            await pushResult(); // grab

            return results;
        });

        expect(result).toEqual([
            "default",
            "pointer",
            "grab",
            "crosshair",
            "grab",
            "default",
            "pointer",
            "grab",
        ]);
    });
});
