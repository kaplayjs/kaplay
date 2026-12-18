import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
    await page.addScriptTag({ path: "dist/kaplay.js" });
});

test("static bodies report sustained contact, separation and re-entry on both sides", async ({ page }) => {
    const result = await page.evaluate(() => {
        const k = kaplay({ global: false });
        const tile = (x: number) =>
            k.add([
                k.pos(x, 0),
                k.rect(20, 20),
                k.area(),
                k.body({ isStatic: true }),
            ]);

        const a = tile(0);
        const b = tile(12);
        const events = [a, b].map(obj => {
            const log = { contacts: [] as string[], updates: 0, before: 0 };
            obj.onCollide(() => log.contacts.push("start"));
            obj.onCollideEnd(() => log.contacts.push("end"));
            obj.onCollideUpdate(() => log.updates++);
            obj.onBeforePhysicsResolve(() => log.before++);
            return log;
        });

        const touching: boolean[][] = [];
        return new Promise<{ events: typeof events; touching: boolean[][] }>(
            resolve => {
                k.system("sample", () => {
                    touching.push([a.isColliding(b), b.isColliding(a)]);
                    if (touching.length === 2) b.pos.y = 100;
                    // Leave a full fixed step for contact tracking to expire.
                    if (touching.length === 4) b.pos.y = 0;
                    if (touching.length === 5) {
                        resolve(structuredClone({ events, touching }));
                    }
                }, [k.SystemPhase.AfterFixedUpdate]);
            },
        );
    });

    expect(result.touching).toEqual([
        [true, true],
        [true, true],
        [true, true],
        [false, false],
        [true, true],
    ]);
    for (const log of result.events) {
        expect(log.contacts).toEqual(["start", "end", "start"]);
        expect(log.updates).toBeGreaterThanOrEqual(3);
        expect(log.before).toBeGreaterThan(0);
    }
});

for (const broad of ["sap", "sapv"] as const) {
    test(`${broad} sees an area moved by an earlier collision in the same sweep`, async ({ page }) => {
        const contacts = await page.evaluate(broad => {
            const k = kaplay({
                global: false,
                broadPhaseCollisionAlgorithm: broad,
            });
            const across = (n: number) =>
                broad === "sap" ? k.vec2(0, n) : k.vec2(n, 0);
            const tile = (n: number) =>
                k.add([
                    k.pos(across(n)),
                    k.rect(20, 20),
                    k.area(),
                    k.body({ isStatic: true }),
                ]);

            // Equal sweep coordinates are visited in reverse insertion
            // order on the first pass. A meets B before B is tested with C.
            const c = tile(100);
            const b = tile(12);
            const a = tile(0);
            const hits: string[] = [];
            a.onCollide(other => {
                if (other === b) {
                    hits.push("ab");
                    b.area.offset = across(80);
                }
            });
            c.onCollide(other => {
                if (other === b) hits.push("bc");
            });

            // Sample after the first collision pass, before bounds refresh.
            return new Promise<string[]>(resolve => {
                k.system("sample", () => resolve([...hits]), [
                    k.SystemPhase.AfterFixedUpdate,
                    k.SystemPhase.AfterUpdate,
                ]);
            });
        }, broad);

        expect(contacts).toEqual(["ab", "bc"]);
    });
}

test("moving an isolated wall in a collision updates its bounds on the next pass", async ({ page }) => {
    const hits = await page.evaluate(() => {
        const k = kaplay({ global: false });
        const tile = (x: number) =>
            k.add([
                k.pos(x, 0),
                k.rect(10, 10),
                k.area(),
                k.body({ isStatic: true }),
            ]);

        const a = tile(0);
        const b = tile(5);
        const wall = tile(100);
        const target = tile(160);
        const contacts: string[] = [];
        a.onCollide(other => {
            if (other === b) {
                contacts.push("move");
                wall.pos.x = 160;
            }
        });
        wall.onCollide(other => {
            if (other === target) contacts.push("hit");
        });

        // The wall has no candidates at its old X. Reading its world
        // area before the next transform update would cache the old X.
        let passes = 0;
        return new Promise<string[]>(resolve => {
            k.system("sample", () => {
                if (++passes === 2) resolve([...contacts]);
            }, [k.SystemPhase.AfterFixedUpdate, k.SystemPhase.AfterUpdate]);
        });
    });

    expect(hits).toEqual(["move", "hit"]);
});

test("a contact invalidates a third polygon's bounds across distinct sweep coordinates", async ({ page }) => {
    const events = await page.evaluate(() => {
        const k = kaplay({ global: false });
        const tile = (x: number, y: number) =>
            k.add([
                k.pos(x, y),
                k.rect(16, 16),
                k.area(),
                k.body({ isStatic: true }),
            ]);

        // A is separated from B and C. B meets C before A is tested
        // against D, so moving A must invalidate its earlier projection.
        const a = tile(0, 0);
        const b = tile(2, 100);
        const c = tile(4, 100);
        const d = tile(6, 200);
        const hits: string[] = [];
        b.onCollide(other => {
            if (other === c) {
                hits.push("bc");
                a.area.offset = k.vec2(0, 200);
            }
        });
        a.onCollide(other => {
            if (other === d) hits.push("ad");
        });

        return new Promise<string[]>(resolve => {
            k.system("sample", () => resolve([...hits]), [
                k.SystemPhase.AfterFixedUpdate,
                k.SystemPhase.AfterUpdate,
            ]);
        });
    });

    expect(events).toEqual(["bc", "ad"]);
});
