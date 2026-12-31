kaplay();

loadSprite("star", "./sprites/particle_star_filled.png");

onLoad(() => {
    go("game");
});

function woah(prefab) {
    const parts = addPrefab(prefab);
    parts.emit(20);
}

scene("game", () => {
    const partsPrefab = add([
        pos(center()),
        particles({
            max: 20,
            speed: [50, 100],
            angle: [0, 360],
            angularVelocity: [45, 90],
            lifeTime: [1.0, 1.5],
            colors: [rgb(128, 128, 255), WHITE],
            opacities: [0.1, 1.0, 0.0],
            scales: [1, 2, 1],
            texture: getSpriteTexture("star"),
            quads: [getSpriteQuad("star")],
        }, {
            lifetime: 1.5,
            rate: 0,
            direction: -90,
            spread: 40,
        }),
    ]);

    const particlePrefab = createPrefab(partsPrefab);

    onKeyPress("space", () => {
        woah(particlePrefab);
    });

    onMousePress(() => {
        woah(particlePrefab);
    });

    add([
        text("press space for particles"),
    ]);
});
