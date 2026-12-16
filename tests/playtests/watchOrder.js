kaplay();
loadBean();
debug.inspect = true;

const bean = add([
    sprite("bean"),
]);

// using a text as to not taint the watch window
const thingy = add([
    pos(center()),
    color(BLACK),
    text(""),
    {
        update() {
            t = debug.getWatchData().entries.map((entry) => {
                const value = entry.value();
                const order = entry.order.toString();
                return `${order} - ${value}\n`;
            });
            thingy.text = t;
        },
    },
]);

debug.watch("0", { value: () => "first", order: 0 });
debug.watch("1", { value: () => "second", order: 1 });
debug.watch("2", { value: () => "third", order: 2 });
debug.watch("3", { value: () => "first-est", order: -1 });

// TODO: make sure orders work correctly
// calling first again with no order should bump it at the bottom of the array
debug.watch("0", { value: () => "updated first" });
// should get bumped at the end
debug.watch("4", { value: () => "newest" });
// 2 changes to position 1, after "second"
debug.watch("2", { value: () => "new second", order: 1 });
