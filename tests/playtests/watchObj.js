kaplay();

loadBean();

const bean = add([
    sprite("bean"),
    pos(100, 100),
    opacity(1),
    scale(),
    rotate(0),
    anchor("center"),
    body(),
]);

// one single prop
bean.onUpdate(() => bean.move(10, 0));
debug.watchObj(bean, "pos");

// array of props
debug.watchObj(bean, ["opacity", "angle"]);

// prop with label and formatValue, overrides the previous pos
debug.watchObj(bean, {
    prop: "pos",
    label: "position",
    formatValue: (v) => `(${v.x.toFixed(0)}x, ${v.y.toFixed(0)}y)`,
});

// only passing comp, will draw it in the middle
debug.watchObj(bean, { comp: "rotate" });

// there's "prop:pos" and "comp:pos", they're different so they can co-exist
// only one "prop:pos" per object
debug.watchObj(bean, [
    // since this is a prop and prop was added before, this overrides the previous position
    { prop: "pos" },
    // adds comp pos
    {
        comp: "pos",
    },
]);

// conditional drawing
// only visible if x = 150
debug.watchObj(bean, {
    prop: "scale",
    label: "far away",
    formatValue: (c) => `scale ${c.x.toFixed(1)}`,
    if: () => bean.pos.x > 150,
});

// ordering
// shown first
debug.watchObj(bean, "hidden", { order: -1 });

// controller, add and remove entries
const c = debug.watchObj(bean, [{ comp: "body" }]);
c.add({ prop: "vel", formatValue: (v) => v.toString() });
c.remove({ comp: "body" }); // only the vel prop watch shall remain remains
// c.cancel(); // removes everything, comment line by line to make sure that they all work individually

// styles
debug.watchObj(bean, {
    prop: "angle",
    label: "[wavy]spin[/wavy]",
    formatValue: (v) =>
        v > 180 ? `[red]${v.toFixed(0)}[/red]` : `${v.toFixed(0)}`,
}, {
    styles: {
        "red": { color: RED },
        "wavy": (idx) => ({
            pos: vec2(0, wave(-4, 4, time() * 6 + idx * 0.5)),
        }),
    },
});
