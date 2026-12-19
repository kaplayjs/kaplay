/**
 * @file Number stepper
 * @description How to create simple UI number stepper
 * @difficulty 2
 * @tags ui
 * @minver 3001.0
 * @category concepts
 */

// Simple UI and setup for number stepper

kaplay({
    background: [135, 62, 132],
});

loadBean();

// reset cursor to default on frame start for easier cursor management
onUpdate(() => setCursor("default"));

// Function that adds a number stepper to the game with a given initial value, increase and decrease amount, min and max, position, format function and onChange function
function addNumberStepper(
    initialValue = 0,
    increase = 1,
    decrease = 1,
    min = 0,
    max = 10,
    position = vec2(200, 100),
    format = (val) => "",
    onChange = (val) => {},
) {
    let value = initialValue;

    // add a parent background object
    const bg = add([
        rect(250, 50, { radius: 8 }),
        pos(position),
        scale(1),
        anchor("left"),
        outline(4),
        color(255, 255, 255),
        area(),
    ]);

    // the text, will always be formatted
    const numberText = bg.add([
        text(format(value)),
        pos(bg.width / 2, 0),
        scale(1),
        color(BLACK),
        anchor("center"),
        area(),
    ]);

    // add the buttons
    const minButton = bg.add([
        rect(66, 50, { radius: 8 }),
        pos(33, 0),
        scale(1),
        anchor("center"),
        outline(4),
        color(255, 255, 255),
        area(),
    ]);
    minButton.add([text("-"), anchor("center"), color(BLACK)]);
    // when you click on the button, it will decrease the value, clamp it and format it
    minButton.onClick(() => {
        value = Math.max(value - increase, min);
        onChange(value);
        numberText.text = format(value);
    });
    // onHoverUpdate() comes from area() component
    // it runs every frame when the object is being hovered
    minButton.onHoverUpdate(() => {
        setCursor("pointer");
    });

    const maxButton = bg.add([
        rect(66, 50, { radius: 8 }),
        pos(bg.width - minButton.width / 2, 0),
        scale(1),
        anchor("center"),
        outline(4),
        color(255, 255, 255),
        area(),
    ]);
    maxButton.add([text("+"), anchor("center"), color(BLACK)]);
    // when you click on the button, it will increase the value, clamp it and format it
    maxButton.onClick(() => {
        value = Math.min(max, value + increase);
        onChange(value);
        numberText.text = format(value);
    });
    // onHoverUpdate() comes from area() component
    // it runs every frame when the object is being hovered
    maxButton.onHoverUpdate(() => {
        setCursor("pointer");
    });

    return {
        get value() {
            return value;
        },
        set value(v) {
            value = v;
            onChange(value);
            numberText.text = format(value);
        },
        get format() {
            return format;
        },
        set format(v) {
            format = v;
        },
        get increase() {
            return increase;
        },
        set increase(v) {
            increase = v;
        },
        get decrease() {
            return decrease;
        },
        set decrease(v) {
            decrease = v;
        },
    };
}

// Add a number stepper that determines how big bean will be
const bean = add([
    sprite("bean"),
    pos(center()),
    scale(1),
    anchor("center"),
]);

addNumberStepper(
    1,
    0.1,
    0.1,
    0.1,
    10,
    vec2(200, 100),
    (val) => val.toFixed(1),
    (val) => {
        bean.scale = vec2(val);
    },
);
