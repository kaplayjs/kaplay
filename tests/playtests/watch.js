kaplay({
    buttons: {
        "right": { keyboard: ["right", "d"] },
        "left": { keyboard: ["left", "a"] },
        "up": { keyboard: ["up", "w"] },
        "down": { keyboard: ["down", "s"] },
        "cyclescene": { keyboard: ["space"] },
    },
});

loadBean();
loadSprite("ghosty", "/sprites/ghosty.png");
setBackground("#6d80fa");

debug.inspect = true;

const bean = add([
    sprite("bean"),
    pos(center()),
    anchor("center"),
    scale(2),
    opacity(),
]);

bean.fadeOut(2).onEnd(() => {
    debug.log("removed opacity from the watchers");
    debug.unwatch(bean, "opacity");
});

debug.watch(bean, "scale", { name: "vector size" });
debug.watch(bean, "pos", { name: "position" });
debug.watchText("divider", "--------------------------------------");
debug.watch(bean, "anchor");
debug.watch(bean, "sprite");
debug.watch(bean, "opacity", { format: (v) => v.toFixed(2) });

// uses index so it gets added on top of everything
// uses stay = true so it stays through scenes
debug.watchMouse(0, true);
// debug.unwatchMouse();
// debug.unwatchText("divider");

onUpdate(() => {
    if (mousePos().dist(center()) < 150) {
        // uses stay = true so it stays through scenes
        debug.quickWatch(
            "distToCenter",
            mousePos().dist(center()).toFixed(2),
            { stay: true },
        );
    }
    // lookup is fast so calling thi onUpdate is okay
    else debug.unwatchQuick("distToCenter");

    debug.quickWatch("up", isButtonDown("up"));
    debug.quickWatch("entriesLength", debug.watchEntries.length);
});

// changes the scene, all the watches that didn't have "stay" will be removed
onButtonPress("cyclescene", () => go("test"));

// scenes
scene("test", () => {
    // make a menu where quickWatches and watches are added for testing menu animations,
    // then a gameplay part that demonstrates what watches stay from last scene

    setBackground("#a32858");
    let kills = 0;
    let spawningTime = 0;
    let timeMax = rand(2, 5);

    onUpdate(() => {
        // the quickWatch wasn't removed but it has to be re-called so it keeps getting updated
        if (mousePos().dist(center()) < 150) {
            debug.quickWatch(
                "distToCenter",
                mousePos().dist(center()).toFixed(2),
                true,
            );
        }
        // lookup is fast so calling this onUpdate is okay
        else debug.unwatchQuick("distToCenter");

        debug.quickWatch(
            "spawningTime",
            `${spawningTime.toFixed(2)} (s) / ${timeMax.toFixed(2)} (s)`,
        );
        debug.quickWatch("beans", get("bean").length);
        debug.quickWatch("kills", `[red]${kills}[/red]`, {
            styles: { "red": { color: RED } },
        });

        spawningTime += dt();
        if (spawningTime > rand(2, 5)) {
            spawningTime = 0;
            timeMax = rand(2, 5);
            add([
                sprite("bean"),
                pos(rand(width()), rand(height())),
                anchor("center"),
                area({ isSensor: true }),
                "bean",
            ]);
        }
    });

    // add player
    debug.watchText(
        "playerSection",
        "[wavy][rainbow]---------------- PLAYER ----------------[/rainbow][/wavy]",
        {
            styles: {
                "wavy": (idx, ch) => ({
                    pos: vec2(0, wave(-4, 4, time() * 6 + idx * 0.5)),
                }),
                "rainbow": (idx, ch) => ({
                    color: hsl2rgb((time() * 0.2 + idx * 0.1) % 1, 0.7, 0.8),
                }),
            },
        },
    );
    const ghosty = add([
        sprite("ghosty"),
        pos(center()),
        area({ isSensor: true }),
        "bean",
        {
            mov: vec2(),
        },
    ]);

    const MAX_SPEED = 300;
    ghosty.onUpdate(() => {
        // this is to prevent bean going faster on diagonal movement
        const mov = vec2();
        mov.x = isButtonDown("left")
            ? -1
            : isButtonDown("right")
            ? 1
            : 0;
        mov.y = isButtonDown("up")
            ? -1
            : isButtonDown("down")
            ? 1
            : 0;

        ghosty.mov = mov.unit().scale(MAX_SPEED);
        ghosty.move(ghosty.mov);
    });

    ghosty.onCollide("bean", (bean) => {
        bean.destroy();
        kills++;
    });

    // debug
    debug.watch(ghosty, "pos", { name: "ghosty's pos" });
    debug.watch(ghosty, "mov", { name: "ghosty's movement" });
});
