/**
 * @file Checkbox
 * @description How to create simple UI checkboxes
 * @difficulty 1
 * @tags ui
 * @minver 3001.0
 * @category concepts
 */

// Simple UI and setup for checkboxes

kaplay();

loadBean();
loadSprite("check_mark", "/sprites/check_mark.png");

const MULFOK_BLACK = Color.fromHex("#1f102a");
const MULFOK_BLUE = Color.fromHex("#6d80fa");
const MULFOK_RED = Color.fromHex("#cc425e");

const background = add([
    rect(width(), height()),
    color(135, 62, 132),
]);

// reset cursor to default on frame start for easier cursor management
onUpdate(() => setCursor("default"));

// Function that adds a checkbox to the game with a given text, position, initialValue and onChange function
function addCheckbox(
    name,
    position = vec2(200, 100),
    initialValue = true,
    onChange = () => {},
) {
    let value = initialValue;

    // add the text, return this later so the user can modify it however they want
    const textName = add([
        text(name),
        pos(position.add(50, 0)),
        anchor("left"),
    ]);

    // add a parent background object
    const bg = add([
        rect(60, 60, { radius: 8 }),
        pos(position),
        outline(4),
        anchor("center"),
    ]);

    // add the check that signals the value
    let check = bg.add([
        rect(50, 50, { radius: 8 }),
        pos(),
        color(MULFOK_BLACK),
        anchor("center"),
        scale(),
        area(),
    ]);

    // make it start hidden depending on the initialValue
    check.hidden = !initialValue;

    // onHoverUpdate() comes from area() component
    // it runs every frame when the object is being hovered
    check.onHoverUpdate(() => {
        setCursor("pointer");
    });

    // when the check is clicked, invert the boolean value and hide it or not
    // also run the onChange() function passing the new value
    check.onClick(() => {
        value = !value;
        check.hidden = !value;
        onChange(value);
    });

    // Return
    return {
        // the object for the text
        text: textName,
        // getter and setter for the check, setter restarts its behaviour
        get check() {
            return check;
        },
        set check(v) {
            check = v;
            check.hidden = !value;
            check.parent = bg;

            check.onClick(() => {
                value = !value;
                check.hidden = !value;
                onChange(value);
            });

            check.onHover(() => {
                setCursor("pointer");
            });
        },
        // getter and setter for the value
        get value() {
            return value;
        },
        set value(v) {
            value = v;
            check.hidden = !value;
            onChange(v);
        },
    };
}

// Create a checkbox for showing or not the background object
const backgroundCheckbox = addCheckbox(
    "background",
    vec2(100, 50),
    true,
    (value) => {
        // make a small animation for bouncing the check
        tween(
            vec2(1.1),
            vec2(1),
            0.1,
            (p) => backgroundCheckbox.check.scale = p,
        );
        background.hidden = !value;
    },
);

// Create a checkbox for showing or not the bean object
const bean = add([
    sprite("bean"),
    pos(400, 150),
    anchor("center"),
    rotate(0),
    color(),
]);
bean.hidden = true;

const beanCheckbox = addCheckbox(
    "bean",
    vec2(100, 150),
    false,
    (value) => {
        // make a small animation for bouncing the check
        tween(
            vec2(1.1),
            vec2(1),
            0.1,
            (p) => beanCheckbox.check.scale = p,
        );

        bean.hidden = !value;
    },
);

// Create a checkbox that makes bean spin or not
let spin = false;
const beanSpinCheckbox = addCheckbox(
    "spin bean?",
    vec2(200, 250),
    false,
    (value) => {
        // if bean is hidden, unhide it, it's necessary to spin it
        if (value && !beanCheckbox.value) beanCheckbox.value = true;

        // make a small animation for bouncing the check
        tween(
            vec2(1.1),
            vec2(1),
            0.1,
            (p) => beanSpinCheckbox.check.scale = p,
        );

        spin = value;
    },
);

bean.onUpdate(() => {
    if (spin) bean.angle += 1;
    else bean.angle = 0;
});

// Create a checkbox that determines if bean is red or not
const beanRedCheckbox = addCheckbox(
    "bean red?",
    vec2(200, 350),
    false,
    (value) => {
        // make a small animation for bouncing the check
        tween(
            vec2(1.1),
            vec2(1),
            0.1,
            (p) => beanRedCheckbox.check.scale = p,
        );

        // if bean is hidden, unhide it, it's necessary to color it
        if (value && !beanCheckbox.value) beanCheckbox.value = true;

        // Later a checkbox that determines if bean is blue or not it's added
        // Both of these can't be true, if it's BLUE, turn off that one and turn on this one
        if (bean.color == MULFOK_BLUE) beanBlueCheckbox.value = false;

        if (value) bean.color = MULFOK_RED;
        else bean.color = WHITE;
    },
);
// Grab the check object and color it RED
beanRedCheckbox.check.color = MULFOK_RED;

// Create a checkbox that determines if bean is blue or not
const beanBlueCheckbox = addCheckbox(
    "bean blue?",
    vec2(200, 450),
    false,
    (value) => {
        // make a small animation for bouncing the check
        tween(
            vec2(1.1),
            vec2(1),
            0.1,
            (p) => beanBlueCheckbox.check.scale = p,
        );

        // if bean is hidden, unhide it, it's necessary to color it
        if (value && !beanCheckbox.value) beanCheckbox.value = true;

        // Earlier a checkbox that determined if bean is blue or not was added
        // Both of these can't be true, if it's RED, turn off that one and turn on this one
        if (bean.color == MULFOK_RED) beanRedCheckbox.value = false;
        if (value) bean.color = MULFOK_BLUE;
        else bean.color = WHITE;
    },
);
// Grab the check object and color it BLUE
beanBlueCheckbox.check.color = MULFOK_BLUE;

// Create a checkbox that determines if the background is green or not
const customSpriteCheckbox = addCheckbox(
    "background green?",
    vec2(100, 550),
    false,
    (value) => {
        // make a small animation for bouncing the check
        tween(
            vec2(1.1),
            vec2(1),
            0.1,
            (p) => customSpriteCheckbox.check.scale = p,
        );

        // if background is hidden, unhide it, it's necessary to color it
        if (!backgroundCheckbox.value) backgroundCheckbox.value = true;
        if (value) background.color = rgb(91, 166, 117);
        else background.color = rgb(135, 62, 132);
    },
);
// We destroy the current check and add ours
// The click and onChange behaviours get added when check is re-defined
// Check is also parented to the background square
customSpriteCheckbox.check.destroy();
customSpriteCheckbox.check = add([
    sprite("check_mark"),
    pos(0),
    anchor("center"),
    scale(),
    area(),
]);
