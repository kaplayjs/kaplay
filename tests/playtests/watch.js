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
    debug.removeWatch(bean, "scale");
});

debug.watch(bean, "scale", "vector size");
debug.watch(bean, "pos", "position");
debug.watchText("divider", "------------------------------");
debug.watch(bean, "anchor");
debug.watch(bean, "sprite");
debug.watch(bean, "opacity");
debug.watchMouse(0); // uses index so it gets added on top of everything
// debug.removeWatchMouse();
// debug.removeWatchText("divider");

onUpdate(() => {
    if (mousePos().dist(center()) < 150) {
        debug.quickWatch("distToCenter", mousePos().dist(center()).toFixed(2));
    }
    // lookup is fast so this is okay
    else debug.removeQuickWatch("distToCenter");

    debug.quickWatch("up", isKeyDown("up"));
    debug.quickWatch("entriesLength", debug.watchEntries.length);
});
