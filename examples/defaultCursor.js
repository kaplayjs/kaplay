/**
 * @file Default Cursor
 * @description Set default cursor style and change it on hover
 * @difficulty 0
 * @tags basics, input
 * @minver 4000.0
 * @category basics
 */

kaplay({
    // Can be a simple CSS keyword value like "crosshair"
    // But can also use a custom image url with pointer coordinates and fallback
    // Tip: you can use "none" if you plan to use fakeMouse() instead
    defaultCursor: `url("/sprites/cursor_default.png") 8 6, default`,
    font: "happy",
    background: "#301f36",
});

loadBean();
loadHappy();

// You don't have to register obj area hover events and set them manually

// obj.onHover(() => setCursor("pointer"));
// obj.onHoverEnd(() => setCursor(getDefaultCursor()));

// You can use area({ cursor: value }) option instead:

const pointerTxt = add([
    anchor("center"),
    pos(center().sub(0, 64)),
    text("Pointer Hover", { align: "center" }),
    area({
        cursor: `url("/sprites/cursor_pointer.png") 8 4, pointer`,
    }),
]);

const crosshairTxt = add([
    pos(center()),
    anchor("center"),
    text("Crosshair Hover", { align: "center" }),
    area({ cursor: "crosshair" }),
]);

const draggable = add([
    pos(center().add(0, 80)),
    anchor("center"),
    area({
        cursor: `url("/sprites/grab.png") 10 4, grab`,
        scale: vec2(1.2, 1.8),
    }),
    {
        draw() {
            drawRect({
                anchor: this.anchor,
                width: this.width,
                height: this.height,
                scale: this.area.scale,
                color: getBackground().darken(10),
                opacity: 0.85,
            });
        },
    },
    text("Drag me!", { align: "center" }),
    dragAndDrop(),
]);

function dragAndDrop() {
    return {
        requires: ["area"],
        dragController: null,
        dragEndController: null,

        add() {
            this.onClick(() => {
                if (!isMousePressed("left")) return;
                const oz = this.z;
                this.use(z(Infinity));

                dragController = this.onMouseMove((_, d) => this.moveBy(d));
                dragEndController = this.onMouseRelease(() => {
                    if (oz) this.z = z;
                    else this.unuse("z");

                    dragController?.cancel();
                    return cancel();
                });
            });
        },
    };
}
