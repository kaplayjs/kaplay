kaplay();
debug.inspect = true;

// draw basic, only function
let x = 0;
debug.watch("x", "x", () => String(x));
onUpdate(() => x++);

// add multiple entries per call
let y = 5;
let z = 10;
debug.watch("yandz", [
    { label: "y", value: () => String(y) },
    { label: "z", value: () => String(z) },
]);

// overwrite pre existing watch
debug.watch("a", "a", () => "first");
debug.watch("b", "b", () => "second");
debug.watch("a", "c", () => "changed");

// draw centered thing
debug.watch("sep", undefined, "-------------------------------------");

// conditional drawing
let show = false;
debug.watch("conditional", [{
    label: "cond",
    value: "shown",
    if: () => show,
}]);
wait(2, () => {
    show = true;
});

// ordering
debug.watch("late", "late", () => "A");
debug.watch("early", { label: "early", value: () => "B", order: -1 });

// controller, add and remove entries
const controller = debug.watch("ctl", [{ label: "one", value: () => "1" }]);
controller.add({ label: "two", value: () => "2" }); // two lines
controller.remove("one"); // only "two" remains
controller.cancel(); // removes everything, comment line by line to make sure that they all work individually

// styles
debug.watch("styles", undefined, "[wavy]look at me go[/wavy]", {
    styles: {
        "wavy": (idx, ch) => ({
            pos: vec2(0, wave(-4, 4, time() * 6 + idx * 0.5)),
        }),
    },
});

// styles with labels and values
let w = 0;
onUpdate(() => {
    w = wave(0, 1, time());
});

debug.watch("styles2", {
    label: "[wavy]label[/wavy]",
    value: () => w < 0.5 ? `[red]${w.toFixed(2)}[/red]` : `${w.toFixed(2)}`,
}, {
    styles: {
        "red": { color: RED },
    },
});

// watchMouse
debug.watchMouse();
// debug.unwatch("mousePos");
