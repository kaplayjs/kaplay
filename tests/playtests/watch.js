kaplay();
debug.inspect = true;

// draw basic, only function
let x = 0;
debug.watch("x", () => String(x));
onUpdate(() => x++);

// add multiple entries per call
let y = 5;
let z = 10;
debug.watch("yandz", [
    { label: "y", value: () => String(y) },
    { label: "z", value: () => String(z) },
]);

// overwrite pre existing watch
debug.watch("a", () => "first");
debug.watch("b", () => "second");
debug.watch("a", () => "changed");

// draw centered thing
debug.watch("sep", "-------------------------------------");

// conditional drawing
let show = false;
debug.watch("cond", [{ label: "cond", value: () => "shown", if: () => show }]);
wait(() => show = true, 2);

// ordering
debug.watch("late", () => "A");
debug.watch("early", () => "B", { order: -1 });

// controller, add and remove entries
const c = debug.watch("ctl", [{ label: "one", value: () => "1" }]);
c.add({ label: "two", value: () => "2" }); // two lines
c.remove("one"); // only "two" remains
c.cancel(); // removes everything, comment line by line to make sure that they all work individually

// styles
debug.watch("styles", "[wavy]look at me go[/wavy]", {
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
