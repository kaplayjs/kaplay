import { expect, test } from "@playwright/test";
// Initialize the math module before app.ts enters its circular imports.
import "../../../src/math/math";
import { type AppState } from "../../../src/app/app";
import { ButtonProcessor } from "../../../src/app/inputBindings";
import { KEventHandler } from "../../../src/events/events";

function setup() {
    const processor = new ButtonProcessor();
    const state = { events: new KEventHandler() } as AppState;
    return { processor, state };
}

test("rebinding a chord keeps its modifier for chords on other keys", () => {
    const { processor, state } = setup();
    processor.updateBinding("jump", { keyboard: "shift+a" });
    processor.updateBinding("run", { keyboard: "shift+b" });
    processor.updateBinding("jump", { keyboard: "e" });

    processor.processKeydown("shift", "ShiftLeft", state);
    processor.processKeydown("b", "KeyB", state);

    expect(processor.state.down.has("run")).toBe(true);
});

test("rebinding a chord keeps the modifier of another button on the same key", () => {
    const { processor, state } = setup();
    processor.updateBinding("jump", { keyboard: "shift+a" });
    processor.updateBinding("run", { keyboard: "shift+a" });
    processor.updateBinding("jump", { keyboard: "e" });

    processor.processKeydown("a", "KeyA", state);
    expect(processor.state.down.has("run")).toBe(false);
    processor.processKeyup("a", "KeyA", state);

    processor.processKeydown("shift", "ShiftLeft", state);
    processor.processKeydown("a", "KeyA", state);
    expect(processor.state.down.has("run")).toBe(true);
});
