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

    // create a small child
    const smallChild = channel.createChannel("child");
    loop(0.5, () => {
        smallChild.playSound("mark_voice");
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

let childExists = true;
let rootExists = true;
let loopingSoundExists = true;
let time = 0;

const counter = add([
    text(""),
    color(BLACK),
    pos(center()),
    anchor("center"),
]);

onUpdate(() => {
    counter.text = time.toFixed(2);
    // using onUpdate so time only goes if channel is not paused
    if (!channel.paused) {
        time += dt();

        // get rid of child using getAudioChannel
        if (time >= 2 && childExists) {
            childExists = false;
            const child = getAudioChannel("game/child");
            debug.log(child.name); // should be "game/child"
            child.destroy();
        }
        else if (time >= 4 && rootExists) {
            rootExists = false;
            const parent = getAudioChannel("game");
            debug.log(parent.name); // should be "game"
            parent.destroy(); // shut up
            const newChannel = createChannel("new");
            newChannel.playSound("mark_voice", { loop: true, volume: 0.5 });
            debug.log("new channel: " + newChannel.name);
        }
        else if (time >= 6 && loopingSoundExists) {
            loopingSoundExists = false;
            const ch = getAudioChannel("new");
            const sound = Array.from(ch.audios)[0];
            ch.clearAll();
            debug.log("cleared all sounds, now they won't work");
            sound.paused = false;
        }
    }
});

// path test
const root = createChannel("1");
const second = root.createChannel("2");
const third = second.createChannel("3");
debug.log(third.path); // should be "1/2/3"
const thirdGotten = getAudioChannel("1/2/3"); // should get the same as third
debug.log(thirdGotten.path); // should be "1/2/3"
thirdGotten.name = "4";
debug.log(thirdGotten.path); // should be "1/2/4"
const checkforFour = second.getChannel("4");
debug.log(checkforFour.name); // should be "4"
checkforFour.createChannel("5");
debug.log(second.getChannel("4/5").path); // should be "1/2/4/5"
