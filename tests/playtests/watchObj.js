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
    debug.watchObj(bean, "pos");

    // array of props
    debug.watchObj(bean, ["opacity", "angle"]);

    // prop with WatchEntry, label and formatValue, adds even tho "pos" prop is already being watched
    debug.watchObj(bean, {
        prop: "pos",
        label: "position",
        formatValue: (v) => `(${v.x.toFixed(0)}x, ${v.y.toFixed(0)}y)`,
    });

    // only passing comp, will draw left aligned because it's using the inspect() function as label
    debug.watchObj(bean, { comp: "rotate" });

    // conditional drawing
    // only visible if x = 150
    debug.watchObj(bean, {
        prop: "scale",
        label: "far away",
        formatValue: (v) => `scale ${v.x.toFixed(1)}`,
        if: () => bean.pos.x > 150,
    });

    // ordering
    // shown first
    debug.watchObj(bean, {
        prop: "hidden",
        formatValue: () => "showing",
        label: "ordering",
        order: -1,
    });

    // controller, add and remove entries
    const controller = debug.watchObj(bean, [{
        comp: "body",
        id: "body",
    }]);
    controller.add({ prop: "vel", formatValue: (v) => v.toString() });
    controller.remove("body"); // only the vel prop watch shall remain
    controller.cancel(); // removes everything, comment line by line to make sure that they all work individually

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

    debug.watchObj(ghosty);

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

    debug.watchObj(bag, [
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
