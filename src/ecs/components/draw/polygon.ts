import {
    getSpriteTexture,
    isTextureFromSprite,
    type SerializedTextureFromSpriteData,
    type TextureFromSprite,
} from "../../../assets/sprite";
import { getRenderProps } from "../../../game/utils";
import {
    drawPolygon,
    type DrawPolygonOpt,
} from "../../../gfx/draw/drawPolygon";
import type { Texture } from "../../../gfx/gfx";
import { Color, type SerializedColor } from "../../../math/color";
import { Polygon } from "../../../math/math";
import { type SerializedVec2, Vec2 } from "../../../math/Vec2";
import { _k } from "../../../shared";
import type {
    Comp,
    GameObj,
    GameObjRenderProps,
    InheritRenderProps,
    RemoveRenderProps,
} from "../../../types";
import { nextRenderAreaVersion } from "../physics/area";
import type { FillComp } from "./fill";

/**
 * The serialized {@link particles `particles()`} component.
 *
 * @group Components
 * @subgroup Component Serialization
 */
export type SerializedPolygonComp =
    & Omit<
        RemoveRenderProps<DrawPolygonOpt>,
        "pts" | "radius" | "colors" | "opacities" | "uv" | "tex" | "offset"
    >
    & {
        pts: SerializedVec2[];
        radius?: number | number[];
        colors?: SerializedColor[];
        opacities?: number[];
        uv?: SerializedVec2[];
        offset?: SerializedVec2;
        tex?: SerializedTextureFromSpriteData;
    };

/**
 * The {@link polygon `polygon()`} component.
 *
 * @since v3001.0
 * @group Components
 * @subgroup Component Types
 */
export interface PolygonComp extends Comp {
    draw: Comp["draw"];
    /**
     * Points in the polygon.
     */
    pts: Vec2[];
    /**
     * The radius of each corner.
     */
    radius?: number | number[];
    /**
     * The color of each vertex.
     */
    colors?: Color[];
    /**
     * The opacity of each vertex.
     */
    opacities?: number[];
    /**
     * The uv of each vertex.
     *
     * @since v3001.0
     */
    uv?: Vec2[];
    /**
     * The texture used when uv coordinates are present.
     *
     * @since v3001.0
     */
    tex?: Texture | TextureFromSprite;
    renderArea(): Polygon;
    serialize(): SerializedPolygonComp;
}

/**
 * Options for the {@link polygon `polygon()`} component.
 *
 * @group Components
 * @subgroup Component Types
 */
export type PolygonCompOpt = Omit<RemoveRenderProps<DrawPolygonOpt>, "pts">;

export function polygon(
    pts: Vec2[],
    opt: PolygonCompOpt = {},
): PolygonComp & { _renderAreaVersion: number } {
    if (pts.length < 3) {
        throw new Error(
            `Polygon's need more than two points, ${pts.length} points provided`,
        );
    }
    return {
        id: "polygon",
        pts,
        colors: opt.colors,
        opacities: opt.opacities,
        uv: opt.uv,
        tex: opt.tex,
        radius: opt.radius,
        draw(this: GameObj<PolygonComp | FillComp | InheritRenderProps>) {
            drawPolygon(
                {
                    pts: this.pts,
                    colors: this.colors!,
                    opacities: this.opacities!,
                    uv: this.uv!,
                    tex: this.tex!,
                    radius: this.radius!,
                    fill: this.fill ?? opt.fill,
                    triangulate: opt.triangulate!,
                    indices: opt.indices!,
                    offset: opt.offset!,
                    ...getRenderProps(this) as Required<GameObjRenderProps>,
                    // Render Props if we remove them:
                    // color: this.color!,
                    // opacity: this.opacity!,
                    // anchor: this.anchor!,
                    // outline: this.outline!,
                    // shader: this.shader!,
                    // uniform: this.uniform!,
                    // blend: this.blend!,
                    // This line is to ensure render props are added here, useful if we remove getRenderProps some day
                } satisfies Required<GameObjRenderProps<DrawPolygonOpt>>,
            );
        },
        renderArea(
            this: GameObj<PolygonComp & { _renderAreaVersion: number }>,
        ) {
            // TODO: caching
            this._renderAreaVersion = nextRenderAreaVersion();
            return new Polygon(this.pts);
        },
        _renderAreaVersion: 0,
        inspect() {
            return `polygon: ${this.pts.map(p => `[${p.x},${p.y}]`).join(",")}`;
        },
        serialize(this: GameObj<PolygonComp | FillComp | InheritRenderProps>) {
            if (this.tex && !isTextureFromSprite(this.tex)) {
                // IDEA: Would be interesting add this with debug.warn and add a way to ignore warnds in KAPLAYOpt.warnings.texSerializationWarning: false
                console.warn(
                    `Serialization of polygon() texture is only possible using a Texture from a sprite using getSpriteTexture(spr, frame). tex was skipped.`,
                );
            }

            return {
                colors: this.colors?.map((c) => c.serialize())!,
                pts: this.pts.map((p) => p.serialize())!,
                uv: this.uv?.map((p) => p.serialize())!,
                opacities: this.opacities!,
                radius: this.radius!,
                fill: this.fill ?? opt.fill,
                tex: this.tex
                    ? isTextureFromSprite(this.tex)
                        ? this.tex.serialize()
                        : undefined!
                    : undefined!,
                triangulate: opt.triangulate!,
                indices: opt.indices!,
                offset: opt.offset?.serialize()!,
                // Type-Safe line for ensuring we're passing all required properties, patching the errors with !
            } satisfies Required<SerializedPolygonComp>;
        },
    };
}

export function polygonFactory(data: SerializedPolygonComp) {
    return polygon(data.pts.map(p => Vec2.deserialize(p)), {
        ...data,
        colors: data.colors
            ? data.colors.map((c) => Color.deserialize(c))
            : undefined,
        uv: data.uv ? data.uv.map((v) => Vec2.deserialize(v)) : undefined,
        tex: data.tex
            ? getSpriteTexture(data.tex.sprite, data.tex.frame) ?? undefined
            : undefined,
        offset: data.offset ? Vec2.deserialize(data.offset) : undefined,
    });
}
