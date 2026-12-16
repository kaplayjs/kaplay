kaplay();

loadBean();
loadSprite("ghosty", "/sprites/ghosty.png");
loadSprite("bag", "/sprites/bag.png");
debug.inspect = true;

scene("1", () => {
    const bean = add([
        sprite("bean"),
        pos(100, 100),
        opacity(1),
        scale(),
        rotate(0),
        anchor("center"),
        body(),
        {
            velocity: 0,
        },
    ]);

    // one single prop
    bean.onUpdate(() => bean.move(10, 0));
    debug.watchObj(bean, "prop", "pos");

    // array of props
    debug.watchObj(bean, "props", ["opacity", "angle"]);

    // prop with label and formatValue, overrides the previous pos because it has the same id "prop"
    debug.watchObj(bean, "prop", {
        prop: "pos",
        label: "position",
        formatValue: (v) => `(${v.x.toFixed(0)}x, ${v.y.toFixed(0)}y)`,
    });

    // only passing comp, will draw left aligned
    debug.watchObj(bean, "comp", { comp: "rotate" });

    // conditional drawing
    // only visible if x = 150
    debug.watchObj(bean, "conditional", {
        prop: "scale",
        label: "far away",
        formatValue: (v) => `scale ${v.x.toFixed(1)}`,
        if: () => bean.pos.x > 150,
    });

    // ordering
    // shown first
    debug.watchObj(bean, "ordering", "hidden", { order: -1 });

    // controller, add and remove entries
    const controller = debug.watchObj(bean, "controller", [{
        comp: "body",
        id: "body",
    }]);
    controller.add({ prop: "vel", formatValue: (v) => v.toString() });
    controller.remove("body"); // only the vel prop watch shall remain
    // controller.cancel(); // removes everything, comment line by line to make sure that they all work individually

    // styles
    debug.watchObj(bean, "styles", {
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

    // destoying the object cancels all watches related to it
    // bean.destroy();

    // watching all of an object's comps
    debug.watch(
        "ghostyheader",
        undefined,
        "----- GHOSTY -----",
    );

    const ghosty = add([
        sprite("ghosty"),
        pos(100, 100),
        opacity(1),
        scale(),
        rotate(0),
        anchor("center"),
        body(),
    ]);

    debug.watchObj(ghosty, "ghosty");

    debug.watch(
        "header",
        undefined,
        "----- OTHER STUFF -----",
    );

    // check how it works with rendering text and left aligned
    debug.watch(
        "longtext",
        undefined,
        "extremely long text to check how the one below renders with only left aligned labels",
    );
    debug.watch(
        "newText",
        undefined,
        "[wavy]----------wow look at me go!--------[/wavy]",
        {
            "styles": {
                "wavy": (idx, ch) => ({
                    pos: vec2(0, wave(-4, 4, time() * 6 + idx * 0.5)),
                }),
            },
        },
    );

    // check stay with watchObj
    const bag = add([
        sprite("bag"),
        pos(300, 100),
        scale(),
        // if bag didn't have stay, the watches would get removed
        stay(),
    ]);

    debug.watch(
        "bagheader",
        undefined,
        "----- BAG -----",
    );

    debug.watchObj(bag, "bagwatch", [
        { prop: "stay", label: "bag's stay", stay: true, order: -1 },
        { prop: "pos", stay: true },
        {
            prop: "sprite",
            stay: true,
        },
        {
            prop: "scale",
            // no stay so it will be removed even tho bag has stay()
        },
    ]);

    onKeyPress("space", () => go("2"));
});

scene("2", () => {
});

go("1");
// const bean = add([
//     sprite("bean"),
//     anchor("center"),
//     pos(center()),
//     rotate(90),
// ]);

// debug.watchObj(bean, "call", "anchor");
// debug.watchObj(bean, "p", "pos");
// debug.watchObj(bean, "r", [{ comp: "rotate" }, {
//     prop: "ffefeg",
//     label: "aaaa",
//     formatValue: () => `aaa`,
// }]);
// debug.watchObj(bean, "other", [{ label: "spritee", prop: "sprite" }]);

// will override r
// debug.watchObj(bean, "r", [{
//     label: "overriden",
//     prop: "angle",
//     formatValue: (v) => v.toString(),
// }]);

// // will only remove the "p" call
// debug.unwatchObj(bean, "p");

// // will remove every single entry
// debug.unwatchObj(bean);
