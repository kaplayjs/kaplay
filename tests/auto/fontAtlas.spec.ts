import { beforeAll, describe, expect, test } from "vitest";
import "vitest-puppeteer";
import "../../dist/declaration/global";

describe("Font atlas lifetime", () => {
    beforeAll(async () => {
        await page.addScriptTag({ path: "dist/kaplay.js" });
    });

    test(
        "recreates glyph textures when KAPLAY is initialized after quit",
        async () => {
            const result = await page.evaluate(async () => {
                const createContext = () => {
                    const canvas = document.createElement("canvas");
                    document.body.append(canvas);
                    const k = kaplay({
                        canvas,
                        width: 128,
                        height: 64,
                        pixelDensity: 1,
                        background: [0, 0, 0],
                        global: false,
                        debug: false,
                    });
                    return { canvas, k };
                };
                const first = createContext();
                const options = { text: "A", font: "sans-serif", size: 24 };
                const renderText = (k: typeof first.k) => {
                    const surface = k.makeCanvas(128, 64);
                    surface.draw(() => {
                        surface.clear();
                        k.drawText({ ...options, pos: k.vec2(8, 8) });
                    });
                    const pixels = surface.toImageData().data;
                    let litPixels = 0;
                    for (let i = 0; i < pixels.length; i += 4) {
                        if (pixels[i] || pixels[i + 1] || pixels[i + 2]) {
                            litPixels++;
                        }
                    }
                    return litPixels;
                };
                const firstLitPixels = renderText(first.k);
                const firstTexture = first.k.formatText(options).chars[0].tex;
                const reuseWithinFirst =
                    first.k.formatText(options).chars[0].tex
                        === firstTexture;
                const firstTextureWasValid = firstTexture.ctx.gl.isTexture(
                    firstTexture.glTex,
                );
                await new Promise<void>((resolve) => {
                    first.k.onCleanup(resolve);
                    first.k.quit();
                });
                const firstTextureWasFreed = !firstTexture.ctx.gl.isTexture(
                    firstTexture.glTex,
                );
                const second = createContext();
                const secondLitPixels = renderText(second.k);
                const secondTexture = second.k.formatText(options).chars[0].tex;
                const reuseWithinSecond = second.k.formatText({
                    ...options,
                    text: "AB",
                }).chars.every(ch => ch.tex === secondTexture);
                const result = {
                    firstLitPixels,
                    secondLitPixels,
                    reuseWithinFirst,
                    firstTextureWasValid,
                    firstTextureWasFreed,
                    differentTexture: firstTexture !== secondTexture,
                    correctContext: secondTexture.ctx.gl
                        === second.canvas.getContext("webgl"),
                    secondTextureIsValid: secondTexture.ctx.gl.isTexture(
                        secondTexture.glTex,
                    ),
                    reuseWithinSecond,
                };
                await new Promise<void>((resolve) => {
                    second.k.onCleanup(resolve);
                    second.k.quit();
                });
                first.canvas.remove();
                second.canvas.remove();
                return result;
            });

            expect(result.firstLitPixels).toBeGreaterThan(0);
            expect(result.secondLitPixels).toBe(result.firstLitPixels);
            expect(result).toEqual({
                firstLitPixels: result.firstLitPixels,
                secondLitPixels: result.firstLitPixels,
                reuseWithinFirst: true,
                firstTextureWasValid: true,
                firstTextureWasFreed: true,
                differentTexture: true,
                correctContext: true,
                secondTextureIsValid: true,
                reuseWithinSecond: true,
            });
        },
        20000,
    );
});
