/**
 * @file Dropdowns
 * @description How to create simple UI dropdown
 * @difficulty 2
 * @tags ui
 * @minver 3001.0
 * @category concepts
 */

// Simple UI and setup for dropdown

kaplay({
    background: [135, 62, 132],
});

loadBean();
loadSprite("mark", "sprites/mark.png");
loadSprite("kat", "sprites/kat.png");
loadSprite("bag", "sprites/bag.png");

// reset cursor to default on frame start for easier cursor management
onUpdate(() => setCursor("default"));

// Function that adds a dropdown to the game with a given set of options, a default value, position, the width, on change function and an optional set of texts to use for the options
function addDropdown(
    name = "",
    options = [],
    defaultValue,
    position = vec2(200, 100),
    width = 300,
    onChange = (newValue) => {},
    texts = [],
) {
    // if it can't get the text from the texts array it gets it from options
    let value = defaultValue;
    if (!options.includes(defaultValue)) {
        throw new Error("Options doesn't include default value");
    }
    const getText = (idx) => texts[idx] ?? options[idx];

    // add a parent background object, it's the one to click to drop down the list of options
    const bg = add([
        rect(width, 50, { radius: 8 }),
        pos(position),
        scale(1),
        anchor("left"),
        outline(4),
        color(255, 255, 255),
        area(),
    ]);

    const nameText = add([
        text(name),
        pos(position.add(bg.width + 10, 0)),
        scale(1),
        anchor("left"),
        outline(4),
        color(WHITE),
        area(),
    ]);

    // it's the text inside
    const currentOption = bg.add([
        text(getText(options.indexOf(defaultValue))),
        color(BLACK),
        anchor("center"),
        pos(bg.width / 2, 0),
    ]);

    // onHoverUpdate() comes from area() component
    // it runs every frame when the object is being hovered
    bg.onHoverUpdate(() => {
        setCursor("pointer");
    });

    bg.onUpdate(() => {
        currentOption.pos.x = bg.width / 2;
    });

    // when you click on the button, it will drop down the options
    bg.onClick(() => {
        if (bg.get("option").length > 0) bg.removeAll("option");
        else {
            for (let i = 0; i < options.length; i++) {
                // add the options
                const option = bg.add([
                    rect(bg.width, 50, { radius: 8 }),
                    pos(0, bg.height + 50 * i),
                    outline(3),
                    anchor("left"),
                    area(),
                    "option",
                ]);

                option.onHoverUpdate(() => {
                    setCursor("pointer");
                });

                const optionText = option.add([
                    text(getText(i)),
                    color(BLACK),
                    anchor("center"),
                    pos(option.width / 2, 0),
                ]);

                option.onUpdate(() => {
                    option.width = bg.width;
                    optionText.pos.x = option.width / 2;
                });

                // when you click on the option it changes the value, updates the text and runs the onChange function
                option.onClick(() => {
                    value = options[i];
                    currentOption.text = getText(i);
                    bg.removeAll("option");
                    onChange(value);
                });
            }
        }
    });

    return {
        get width() {
            return bg.width;
        },
        set width(val) {
            bg.width = val;
            currentOption.width = val;
            bg.get("option").forEach((child) => child.width = bg.width);
        },
        get value() {
            return value;
        },
        set value(val) {
            if (!options.includes(val)) {
                throw new Error(
                    "The value you set it's not included in options",
                );
            }
            bg.children.removeAll("option");
            value = val;
            onChange(value);
        },
    };
}

// Add a drop down that determines how which crew will this kaplay obj be
const kaplayObj = add([
    sprite("bean"),
    pos(600, 100),
    anchor("center"),
    color(),
]);

addDropdown(
    "crew",
    ["bean", "mark", "kat", "bag"],
    "bean",
    vec2(200, 50),
    300,
    (newValue) => {
        kaplayObj.sprite = newValue;
    },
);

addDropdown(
    "color",
    [WHITE, RED, BLUE, GREEN],
    WHITE,
    vec2(200, 350),
    300,
    (newValue) => {
        kaplayObj.color = newValue;
    },
    ["white", "red", "blue", "green"],
);
