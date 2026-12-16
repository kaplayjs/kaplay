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
            let t = debug.getWatchData().entries.map((entry) => {
                const value = typeof entry.value == "function"
                    ? entry.value()
                    : entry.value;
                const order = (entry.order ?? "undefined").toString();
                return `${order} - ${value}\n`;
            }).join("");

            thingy.text = t;
        },
    },
]);

debug.watch("0", undefined, "first");
debug.watch("1", undefined, "second");
debug.watch("2", undefined, "third");
debug.watch("3", undefined, "fourth");

debug.unwatch("0");
debug.unwatch("1");

const fifth = debug.watch("4", { value: () => "fifth", id: "a" });
debug.watch("5", { value: () => "NEW first", order: 0 });
debug.watch("6", { value: () => "NEW-ER first", order: -1 });

// move "4" to -2
fifth.getEntry("a").value = "now im first woo hoo!";
fifth.getEntry("a").order = -2;
