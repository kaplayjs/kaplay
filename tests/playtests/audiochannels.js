kaplay();

loadSound("bean_voice", "/sounds/bean_voice.wav");
loadSound("mark_voice", "/sounds/mark_voice.wav");
loadSound("explode", "sounds/explode.mp3");
loadSprite("kaboom", "sprites/kaboom.png");
loadSprite("portal", "sprites/portal.png");
loadSprite("mark", "sprites/mark.png");
loadMusic("OtherworldlyFoe", "/sounds/OtherworldlyFoe.mp3");

onLoad(() => {
    let i = 0;
    function createChannelMixer(name, parent, action) {
        const channel = createChannel(name, { parent });
        action(channel);

        const baseX = 100;
        const offset = 200 * i;

        // create quickie slider
        const nameObj = add([
            text(name),
            color(BLACK),
            pos(baseX + offset, center().y - 80),
            anchor("center"),
            opacity(),
            area(),
            {
                update() {
                    this.text = channel.name;
                },
            },
        ]);

        nameObj.onClick(() => {
            channel.muted = !channel.muted;
        });

        const bg = add([
            rect(50, 300),
            color(BLACK),
            pos(baseX + offset, center().y + 250),
            anchor("bot"),
            opacity(),
        ]);

        const sliderBg = bg.add([
            rect(40, 490),
            pos(0, -5),
            anchor("bot"),
            opacity(),
        ]);

        const sliderButton = bg.add([
            rect(70, 20),
            anchor("center"),
            outline(4, BLACK),
            pos(0, -bg.height + 15),
            area(),
            opacity(),
        ]);

        const volumeObj = add([
            text("1.0"),
            color(BLACK),
            pos(baseX + offset, height() - 30),
            opacity(),
            anchor("center"),
            {
                update() {
                    this.text = channel.volume.toFixed(1);
                },
            },
        ]);

        let dragging = false;

        onUpdate(() => {
            nameObj.opacity = channel.muted ? 0.5 : 1;
            bg.opacity = channel.muted ? 0.5 : 1;
            sliderButton.opacity = channel.muted ? 0.5 : 1;
            sliderBg.opacity = channel.muted ? 0.5 : 1;
            volumeObj.opacity = channel.muted ? 0.5 : 1;

            if (isMousePressed("left") && sliderButton.isHovering()) {
                dragging = true;
            }

            if (isMouseReleased("left")) dragging = false;

            sliderBg.height = map(channel.volume, 0, 1, 0, bg.height - 10);

            if (dragging) {
                const mPos = sliderButton.parent.fromWorld(mousePos()).y;
                sliderButton.pos.y = clamp(
                    mPos,
                    -bg.height + 15,
                    0,
                );

                channel.volume = map(
                    sliderButton.pos.y,
                    -bg.height + 15,
                    0,
                    1,
                    0,
                );
            }
        });

        i++;

        return channel;
    }

    // const master channel
    const sfxChannel = createChannelMixer("sfx", undefined, (channel) => {
        const explosion = add([
            scale(0.5),
            sprite("kaboom"),
            anchor("center"),
            area(),
            pos(100, 175),
        ]);

        explosion.onClick(() => {
            channel.playSound("explode");
            shake();
        });
    });

    const beanChannel = createChannelMixer("bean", sfxChannel, (channel) => {
        loop(0.5, () => {
            channel.playSound("bean_voice");
        });
    });

    const markChannel = createChannelMixer("mark", sfxChannel, (channel) => {
        channel.volume = 0.5;

        const mark = add([
            sprite("mark"),
            anchor("center"),
            area(),
            pos(100 * 5, 175),
            opacity(),
        ]);

        mark.onClick(() => {
            const sound = playSound("mark_voice");
            channel.addAudio(sound);
        });
    });

    const musicChannel = createChannelMixer("music", undefined, (channel) => {
        const music = channel.playMusic("OtherworldlyFoe", { loop: true });
        const portal = add([
            sprite("portal"),
            anchor("center"),
            area(),
            pos(100 * 7, 175),
            opacity(),
        ]);

        portal.onClick(() => {
            music.paused = !music.paused;
            if (music.paused) portal.opacity = 0.5;
            else portal.opacity = 1;
        });
    });
});
