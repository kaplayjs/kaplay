// @vitest-environment node

import { beforeEach, expect, test, vi } from "vitest";
import { restDt } from "../../src/app";
import type { AreaComp } from "../../src/components/physics/area";
import { body } from "../../src/components/physics/body";
import type { BodyComp } from "../../src/components/physics/body";
import type { PosComp } from "../../src/components/transform/pos";
import { type Vec2, vec2 } from "../../src/math/math";
import type { GameObj } from "../../src/types";

vi.mock("../../src/app", () => ({
    dt: () => 0.02,
    fixedDt: () => 0.02,
    restDt: vi.fn(() => 0),
}));

vi.mock("../../src/kaplay", () => ({ _k: { game: { gravity: null } } }));

beforeEach(() => {
    vi.mocked(restDt).mockReturnValue(0);
});

function createBody() {
    const comp = body();
    const obj = {
        ...comp,
        pos: vec2(10, 20),
        has: () => false,
        move(velocity: Vec2) {
            this.pos = this.pos.add(velocity.scale(0.02));
        },
    } as unknown as GameObj<PosComp | BodyComp | AreaComp>;

    comp.add!.call(obj);
    return { comp, obj };
}

test("skips interpolation when the last fixed step did not save a position", () => {
    const { comp, obj } = createBody();

    comp.fixedUpdate!.call(obj);
    vi.mocked(restDt).mockReturnValue(0.01);
    comp.update!.call(obj);

    expect(obj.pos).toEqual(vec2(10, 20));
});

test("interpolates across both axes when a fixed step saved its positions", () => {
    const { comp, obj } = createBody();

    obj.vel = vec2(100, 200);
    vi.mocked(restDt).mockReturnValue(0.01);
    comp.fixedUpdate!.call(obj);
    comp.update!.call(obj);

    expect(obj.pos).toEqual(vec2(13, 26));
});
