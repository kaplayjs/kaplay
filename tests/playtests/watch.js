kaplay();

loadBean();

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

debug.watch(bean, "scale", "vector size");
debug.watch(bean, "pos", "position");
debug.watchText("divider", "------------------------------");
debug.watch(bean, "anchor");
debug.watch(bean, "sprite");
debug.watch(bean, "opacity");
debug.watchMouse(0); // uses index so it gets added on top of everything
// debug.unwatchMouse();
// debug.unwatchText("divider");

onUpdate(() => {
    if (mousePos().dist(center()) < 150) {
        debug.quickWatch("distToCenter", mousePos().dist(center()).toFixed(2));
    }
    // lookup is fast so calling thi onUpdate is okay
    else debug.unwatchQuick("distToCenter");

    debug.quickWatch("up", isKeyDown("up"));
    debug.quickWatch("entriesLength", debug.watchEntries.length);
});
