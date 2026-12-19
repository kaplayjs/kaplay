/**
 * @file Sliders
 * @description How to create simple UI sliders
 * @difficulty 2
 * @tags ui
 * @minver 3001.0
 * @category concepts
 */

// Simple UI and setup for sliders

kaplay({
    background: [135, 62, 132],
});

loadBean();
loadSprite("mark", "sprites/mark.png");
loadSound("mark_voice", "sounds/mark_voice.wav");

// reset cursor to default on frame start for easier cursor management
onUpdate(() => setCursor("default"));

const MULFOK_BLUE = Color.fromHex("#6d80fa");
const MULFOK_RED = Color.fromHex("#cc425e");

// Function that adds a slider to the game with a given name, position, initialValue and on change function
function addSlider(
    name,
    position = center(),
    initialValue = 1,
    onChange = (v) => {},
) {
    let value = initialValue;

    // add the text, return this later so the user can modify it however they want
    const textName = add([
        text(name),
        pos(position.sub(10, 0)),
        scale(1),
        anchor("right"),
        outline(4),
        color(255, 255, 255),
    ]);

    // add a parent background object
    const bg = add([
        rect(500, 40, { radius: 8 }),
        pos(position),
        scale(1),
        anchor("left"),
        outline(4),
        color(255, 255, 255),
    ]);

    // add the colored bar that signals the amount of value
    const content = add([
        rect(500, 40, { radius: 8 }),
        pos(position),
        scale(1),
        anchor("left"),
        outline(4),
        color(MULFOK_BLUE),
        area(),
    ]);

    // add the button that gets dragged to control the value
    const btn = add([
        rect(25, 50, { radius: 8 }),
        // it starts at the initial position, then adds a range of 0 to bg.width using the initial value
        pos(position.add(bg.width * initialValue, 0)),
        area(),
        scale(1),
        anchor("center"),
        outline(4),
        color(255, 255, 255),
        area(),
    ]);

    // onHoverUpdate() comes from area() component
    // it runs every frame when the object is being hovered
    btn.onHoverUpdate(() => {
        setCursor("pointer");
    });

    // every frame will check the state of the dragging
    let dragging = false;
    btn.onUpdate(() => {
        // if the btn is clicked, the dragging will start and if you release while dragging, it'll stop
        if (btn.isClicked()) dragging = true;
        else if (dragging && isMouseReleased()) dragging = false;

        // here we clamp and calculate the position of the button and the width of the content bar
        // these always exist in case the value gets changed through the setter
        btn.pos.x = clamp(btn.pos.x, bg.pos.x, bg.pos.x + bg.width);
        content.width = clamp(content.width, 0, bg.width);
        content.width = map(value, 0, 1, 0, bg.width);

        // when dragging
        if (dragging) {
            // clamp the button using the mouse's position, so it doesn't go out of the bar
            btn.pos.x = clamp(mousePos().x, bg.pos.x, bg.pos.x + bg.width);

            // calculate the new value using map
            // and check if it's different, if it is run the passed function
            let oldValue = value;
            value = map(btn.pos.x, bg.pos.x, bg.pos.x + bg.width, 0, 1);
            if (value != oldValue) onChange(value);
        }
    });

    // return a few getters and setters
    return {
        // return the text object so users can use it however they like
        text: textName,
        // getter and setter for color of bar
        set color(v) {
            content.color = v;
        },
        get color() {
            return content.color;
        },
        // getter and setter for the width of the bar
        get width() {
            return bg.width;
        },
        set width(v) {
            bg.width = v;
        },
        // getter and setter for value
        set value(v) {
            value = v;
            // use lerp() to calculate the position of the button with the new value
            btn.pos.x = lerp(bg.pos.x, bg.pos.x + bg.width, value);
            // run the onChange() function
            onChange(v);
        },
        get value() {
            return value;
        },
    };
}

// Add a slider that controls the volume
const volumeText = add([
    text("1.00"),
    scale(1),
    anchor("left"),
    pos(740, 100),
]);

const volumeSlider = addSlider("volume", vec2(200, 100), 1, (newValue) => {
    setVolume(newValue);
    volumeText.text = getVolume().toFixed(2);
});
// make it start at half
volumeSlider.value = 0.5;

// Add a slider that controls the size of bean
const bean = add([
    sprite("bean"),
    scale(2),
    anchor("center"),
    pos(800, 200),
]);

addSlider("size", vec2(200, 200), 1, (newValue) => {
    bean.scale = vec2(1 + newValue);

    // add a sound that plays when you're dragging, calculate the diff between the values
    // so it only plays every 0.01 units
    const diff = Math.abs(
        Number(newValue.toFixed(2)) - Number(getVolume().toFixed(2)),
    );

    if (diff > 0.01) {
        burp({ detune: 50 * newValue });
    }
});

// Add a slider that controls the redness of mark
const mark = add([
    sprite("mark"),
    anchor("center"),
    pos(800, 300),
    color(),
]);

const redness = addSlider("redness", vec2(200, 300), 0, (newValue) => {
    mark.color = WHITE.lerp(MULFOK_RED, newValue);
});
redness.color = MULFOK_RED;

// Add a slider that defines how magic the text is
const rainbow = addSlider("rainbow", vec2(200, 400), 1);
rainbow.width = 250;

const wowText = add([
    pos(480, 400),
    anchor("left"),
    text(
        "[rainbow]woooooow!!!!![/rainbow]",
        {
            styles: {
                "rainbow": (idx, ch) => ({
                    // use the value of the slider to calculate the magic-ness of the text
                    pos: vec2(
                        0,
                        wave(
                            -10 * rainbow.value,
                            10 * rainbow.value,
                            time() * 12 + idx * 0.5 * rainbow.value,
                        ),
                    ),
                    color: hsl2rgb(
                        (time() * 0.2 + idx * 0.1) % 1,
                        0.7 * rainbow.value,
                        0.8,
                    ),
                }),
            },
        },
    ),
]);

onUpdate(() => {
    const rainbowColor = hsl2rgb((time()) % 1, 0.7, 0.8);
    // use lerp() to calculate the magic-ness of the bar with the value
    rainbow.color = WHITE.lerp(rainbowColor, rainbow.value);

    if (rainbow.value < 0.25) {
        wowText.text = "[rainbow]wow........[/rainbow]";
    }
    else if (rainbow.value < 0.5) {
        wowText.text = "[rainbow]woow....![/rainbow]";
    }
    else if (rainbow.value < 0.75) {
        wowText.text = "[rainbow]wooooww!![/rainbow]";
    }
    else wowText.text = "[rainbow]WWWOOWWW!!![/rainbow]";
});
