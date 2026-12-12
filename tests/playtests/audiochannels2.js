kaplay();

loadSound("bean_voice", "/sounds/bean_voice.wav");
loadSound("mark_voice", "/sounds/mark_voice.wav");
loadSound("explode", "sounds/explode.mp3");
loadMusic("OtherworldlyFoe", "/sounds/OtherworldlyFoe.mp3");

// recreating a small kaplayware :)
const channel = createChannel("game");

function start(channel) {
    // music, should play when unpaused
    channel.playMusic("OtherworldlyFoe");

    // added sound, it's paused by choice so don't unpause
    channel.playSound("explode", { paused: true });

    // press while paused, will play when it's unpaused
    onKeyPress("e", () => {
        const sound = channel.playSound("explode");
        // sound.play() doesn't bypass channel being paused
        sound.play();
    });
}

// starts paused
channel.paused = true;
start(channel);

// pause
onDraw(() => {
    if (channel.paused) {
        drawRect({
            width: width(),
            height: height(),
            color: BLACK,
            opacity: 0.5,
        });

        drawText({
            text: "PAUSED",
            anchor: "center",
            pos: center(),
        });
    }
});

onKeyPress("space", () => {
    channel.paused = !channel.paused;
});
