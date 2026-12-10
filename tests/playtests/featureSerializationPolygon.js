kaplay();

loadSprite("bean", "/sprites/bean.png");
loadSprite("ghosty", "/sprites/ghosty.png");

const player = add([
    sprite("bean"), // sprite() component makes it render as a sprite
    pos(120, 80), // pos() component gives it position, also enables movement
    rotate(0), // rotate() component gives it rotation
    anchor("center"), // anchor() component defines the pivot point (defaults to "topleft")
]);

player.onUpdate(() => {
    player.angle += 120 * dt();
});

onLoad(() => {
    const tex = getSpriteTexture("ghosty");
    const q = getSpriteQuad("ghosty").clone();

    const obj = add([
        pos(center()),
        polygon([
            vec2(-32, -32),
            vec2(32, -32),
            vec2(32, 32),
            vec2(-32, 32),
        ], {
            uv: [
                vec2(q.x, q.y),
                vec2(q.x + q.w, q.y),
                vec2(q.x + q.w, q.y + q.h),
                vec2(q.x, q.y + q.h),
            ],
            opacities: [
                1,
                1,
                0,
                0,
            ],
            tex: tex,
        }),
    ]);

    const prefab = obj.serialize();
    obj.destroy();

    addPrefab(prefab, [
        {
            // Update the vertices each frame
            update() {
                this.pts = [
                    vec2(-32, -32),
                    vec2(32, -32),
                    vec2(32, 32),
                    vec2(-32, 32),
                ].map((p, index) =>
                    p.add(
                        5 * Math.cos((time() + index * 0.25) * Math.PI),
                        5 * Math.sin((time() + index * 0.25) * Math.PI),
                    )
                );
            },
        },
    ]);
});
