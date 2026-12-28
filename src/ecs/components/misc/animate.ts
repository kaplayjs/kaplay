import type { KEventController } from "../../../events/events";
import { clamp } from "../../../math/clamp";
import { Color } from "../../../math/color";
import { type EaseFunc, easings } from "../../../math/easings";
import { lerp, type LerpValue } from "../../../math/lerp";
import { catmullRom, hermiteFirstDerivative, vec2 } from "../../../math/math";
import { Vec2 } from "../../../math/Vec2";
import { _k } from "../../../shared";
import type { Comp, GameObj } from "../../../types";
import type { NamedComp } from "./named";

type TimeDirection =
    /* Animate forward */
    | "forward"
    /* Animate in reverse */
    | "reverse"
    /* Alternate animating forward and reverse */
    | "ping-pong";

type Interpolation =
    /* No interpolation */
    | "none"
    /* Linear interpolation */
    | "linear"
    /* Spherical linear interpolation */
    | "slerp"
    /* Spline interpolation */
    | "spline";

export interface AnimateOpt {
    /**
     * Duration of the animation in seconds
     */
    duration: number;
    /**
     * Loops, Default is undefined aka infinite
     */
    loops?: number;
    /**
     * Behavior when reaching the end of the animation. Default is forward.
     */
    direction?: TimeDirection;
    /**
     * Easing function. Default is linear time.
     */
    easing?: EaseFunc;
    /**
     * Interpolation function. Default is linear interpolation.
     */
    interpolation?: Interpolation;
    /**
     * Timestamps in percent for the given keys, if omitted, keys are equally spaced.
     */
    timing?: number[];
    /**
     * Easings for the given keys, if omitted, easing is used.
     */
    easings?: EaseFunc[];
}

export interface AnimateCompOpt {
    /**
     * Changes the angle so it follows the motion, requires the rotate component
     */
    followMotion?: boolean;
    /**
     * The animation is added to the base values of pos, angle, scale and opacity instead of replacing them
     */
    relative?: boolean;
}

export interface BaseValues {
    pos: Vec2;
    angle: number;
    scale: Vec2;
    opacity: number;
}

/**
 * The {@link animate `animate()`} component.
 */
export interface AnimateComp extends Comp {
    /**
     * Animates a property on this object.
     * @param name - Name of the property to animate.
     * @param keys - Keys determining the value at a certain point in time.
     * @param opts - Options.
     */
    animate<T extends LerpValue>(
        name: string,
        keys: T[],
        opts: AnimateOpt,
    ): void;
    /**
     * Removes the animation from the given property.
     * @param name - Name of the property to remove the animation from.
     */
    unanimate(name: string): void;
    /**
     * Removes the animations from all properties
     */
    unanimateAll(): void;
    /**
     * Attaches an event handler which is called when all the animation channels have finished.
     * @param cb - The event handler called when the animation finishes.
     */
    onAnimateFinished(cb: () => void): KEventController;
    /**
     * Attaches an event handler which is called when an animation channels has finished.
     * @param cb - The event handler called when an animation channel finishes.
     */
    onAnimateChannelFinished(cb: (name: string) => void): KEventController;
    /**
     * Base values for relative animation
     */
    base: BaseValues;
    animation: {
        /**
         * Pauses playing
         */
        paused: boolean;
        /**
         * Move the animation to a specific point in time
         * @param time - Time to move the animation to in seconds
         */
        seek(time: number): void;
        /**
         * Returns the duration of the animation
         */
        duration: number;
        /**
         * Returns the animation with the specified name
         * @param name - Name of the animation to retrieve
         */
        get(name: string): Anim;
        /**
         * Play the animation with the specified name
         * @param name
         */
        play(name: string): void;
        /**
         * Stop playing the current animation
         */
        stop(): void;
    };
    /**
     * Serializes the animation of this object to plain Javascript types
     */
    serializeAnimations(): Record<string, AnimationChannels>;
    /**
     * Serializes the options of this object to plain Javascript types
     */
    serializeAnimationOptions(): { followMotion?: boolean; relative?: boolean };
}

/**
 * Baseclass for animation channels, only handles parameter normalization and keyframe searches
 */
class AnimateChannel {
    name: string;
    duration: number;
    loops: number;
    direction: TimeDirection;
    easing: EaseFunc;
    interpolation: Interpolation;
    isFinished: boolean;
    timing: number[] | undefined;
    easings: EaseFunc[] | undefined;
    relative: boolean;
    constructor(name: string, opts: AnimateOpt, relative: boolean) {
        this.name = name;
        this.duration = opts.duration;
        this.loops = opts.loops || 0;
        this.direction = opts.direction || "forward";
        this.easing = opts.easing || easings.linear;
        this.interpolation = opts.interpolation || "linear";
        this.isFinished = false;
        this.timing = opts.timing;
        this.easings = opts.easings;
        this.relative = relative;
    }

    update(obj: GameObj<any>, t: number): boolean {
        return true;
    }

    /**
     * Returns the first key index for the given time, as well as the relative time towards the second key.
     * @param t - The time in seconds.
     * @param timing - The optional timestamps in percent.
     *
     * @returns The first key index for the given time, as well as the relative time towards the second key.
     */
    getLowerKeyIndexAndRelativeTime(
        t: number,
        count: number,
        timing?: number[],
    ): [number, number, boolean] {
        const maxIndex = count - 1;
        // Check how many loops we've made
        let p = t / this.duration;
        if (this.loops !== 0 && p >= this.loops) {
            // the direction of the last loop decides which end it stops on
            const backwards = this.direction == "reverse"
                || (this.direction == "ping-pong" && !(this.loops & 1));
            return [backwards ? 0 : maxIndex, 0, true];
        }
        // Split looped and actual time
        const m = Math.trunc(p);
        p -= m;
        // Reverse if needed
        if (
            this.direction == "reverse"
            || (this.direction == "ping-pong" && (m & 1))
        ) {
            p = 1 - p;
        }
        // If we have individual keyframe positions, use them, otherwise use uniform spread
        if (timing) {
            let index = 0;
            while (timing[index + 1] !== undefined && timing[index + 1] < p) {
                index++;
            }
            if (index >= maxIndex) {
                return [maxIndex, 0, true];
            }
            return [
                index,
                (p - timing[index]) / (timing[index + 1] - timing[index]),
                false,
            ];
        }
        else {
            const index = Math.floor((count - 1) * p);
            return [index, (p - index / maxIndex) * maxIndex, false];
        }
    }

    setValue<T>(obj: GameObj<any>, name: string, value: T) {
        if (this.relative) {
            switch (name) {
                case "pos":
                    obj["pos"] = obj.base.pos.add(value as Vec2);
                    break;
                case "angle":
                    obj["angle"] = obj.base.angle + (value as number);
                    break;
                case "scale":
                    obj["scale"] = obj.base.scale.scale(value as Vec2);
                    break;
                case "opacity":
                    obj["opacity"] = obj.base.opacity * (value as number);
                    break;
                default:
                    obj[name] = value;
            }
        }
        else {
            obj[name] = value;
        }
    }

    serialize(): AnimationChannel {
        const serialization: AnimationChannel = {
            duration: this.duration,
            keys: [],
        };
        if (this.loops) {
            serialization.loops = this.loops;
        }
        if (this.direction !== "forward") {
            serialization.direction = this.direction;
        }
        if (this.easing != easings.linear) {
            serialization.easing = this.easing.name;
        }
        if (this.interpolation !== "linear") {
            serialization.interpolation = this.interpolation;
        }
        if (this.timing) {
            serialization.timing = this.timing;
        }
        if (this.easings) {
            serialization.easings = this.easings.map(e => this.easing.name);
        }
        return serialization;
    }
}

/**
 * Reflects a point around another point
 * @param a - Point to reflect
 * @param b - Point to reflect around
 *
 * @returns Reflected point
 */
function reflect(a: Vec2, b: Vec2) {
    return b.add(b.sub(a));
}

/**
 * Subclass handling number keys
 */
class AnimateChannelNumber extends AnimateChannel {
    keys: number[];
    constructor(
        name: string,
        keys: number[],
        opts: AnimateOpt,
        relative: boolean,
    ) {
        super(name, opts, relative);
        this.keys = keys;
    }

    update(obj: GameObj<any>, t: number): boolean {
        const [index, alpha, isFinished] = this.getLowerKeyIndexAndRelativeTime(
            t,
            this.keys.length,
            this.timing,
        );
        // Return exact value in case of exact hit or no interpolation, otherwise interpolate
        if (alpha == 0 || this.interpolation === "none") {
            this.setValue(obj, this.name, this.keys[index]);
        }
        else {
            const easing = this.easings ? this.easings[index] : this.easing;
            this.setValue(
                obj,
                this.name,
                lerp(
                    this.keys[index],
                    this.keys[index + 1],
                    easing(alpha),
                ),
            );
        }
        return isFinished;
    }

    serialize() {
        return Object.assign(super.serialize(), { keys: this.keys });
    }
}

/**
 * Subclass handling vector keys
 */
class AnimateChannelVec2 extends AnimateChannel {
    keys: Vec2[];
    curves?: ((t: number) => Vec2)[];
    dcurves?: ((t: number) => Vec2)[];
    constructor(
        name: string,
        keys: Vec2[],
        opts: AnimateOpt,
        relative: boolean,
        followMotion: boolean,
    ) {
        super(name, opts, relative);
        this.keys = keys;
        // If spline interpolation is used, bake splines
        if (this.interpolation === "spline") {
            this.curves = [];
            // If following motion, bake derivatives as well
            if (followMotion) {
                this.dcurves = [];
            }
            for (let i = 0; i < this.keys.length - 1; i++) {
                const prevKey = this.keys[i];
                const nextIndex = i + 1;
                const nextKey = this.keys[nextIndex];
                const prevPrevKey = i > 0
                    ? this.keys[i - 1]
                    : reflect(nextKey, prevKey);
                const nextNextKey = nextIndex < this.keys.length - 1
                    ? this.keys[nextIndex + 1]
                    : reflect(prevKey, nextKey);
                this.curves.push(
                    catmullRom(prevPrevKey, prevKey, nextKey, nextNextKey),
                );
                if (followMotion) {
                    this.dcurves?.push(
                        catmullRom(
                            prevPrevKey,
                            prevKey,
                            nextKey,
                            nextNextKey,
                            hermiteFirstDerivative,
                        ),
                    );
                }
            }
        }
    }

    update(obj: GameObj<any>, t: number): boolean {
        const [index, alpha, isFinished] = this.getLowerKeyIndexAndRelativeTime(
            t,
            this.keys.length,
            this.timing,
        );
        // Return exact value in case of exact hit or no interpolation, otherwise interpolate
        if (alpha == 0 || this.interpolation === "none") {
            this.setValue(obj, this.name, this.keys[index]);
        }
        else {
            const easing = this.easings ? this.easings[index] : this.easing;
            // Use linear or spline interpolation
            switch (this.interpolation) {
                case "linear":
                    this.setValue(
                        obj,
                        this.name,
                        this.keys[index].lerp(
                            this.keys[index + 1],
                            easing(alpha),
                        ),
                    );
                    break;
                case "slerp":
                    this.setValue(
                        obj,
                        this.name,
                        this.keys[index].slerp(
                            this.keys[index + 1],
                            easing(alpha),
                        ),
                    );
                    break;
                case "spline":
                    if (this.curves) {
                        this.setValue(
                            obj,
                            this.name,
                            this.curves[index](easing(alpha)),
                        );
                        if (this.dcurves) {
                            this.setValue(
                                obj,
                                "angle",
                                this.dcurves[index](easing(alpha)).angle(),
                            );
                        }
                        break;
                    }
            }
        }
        return isFinished;
    }

    serialize() {
        return Object.assign(super.serialize(), {
            keys: this.keys.map(v => [v.x, v.y]),
        });
    }
}

/**
 * Subclass handling color keys
 */
class AnimateChannelColor extends AnimateChannel {
    keys: Color[];
    constructor(
        name: string,
        keys: Color[],
        opts: AnimateOpt,
        relative: boolean,
    ) {
        super(name, opts, relative);
        this.keys = keys;
    }

    update(obj: GameObj<any>, t: number): boolean {
        const [index, alpha, isFinished] = this.getLowerKeyIndexAndRelativeTime(
            t,
            this.keys.length,
            this.timing,
        );
        // Return exact value in case of exact hit or no interpolation, otherwise interpolate
        if (alpha == 0 || this.interpolation == "none") {
            this.setValue(obj, this.name, this.keys[index]);
        }
        else {
            const easing = this.easings ? this.easings[index] : this.easing;
            this.setValue(
                obj,
                this.name,
                this.keys[index].lerp(
                    this.keys[index + 1],
                    easing(alpha),
                ),
            );
        }
        return isFinished;
    }

    serialize() {
        return Object.assign(super.serialize(), { keys: this.keys });
    }
}

type AnimationChannelKeys = number[] | number[][];

type AnimationOptions = {
    duration: number;
    loops?: number;
    direction?: TimeDirection;
    easing?: string;
    interpolation?: Interpolation;
    timing?: number[];
    easings?: string[];
};

type AnimationChannel = {
    keys: AnimationChannelKeys;
} & AnimationOptions;

type AnimationChannels = Record<string, AnimationChannel>;

type Animation = {
    name: string;
    followMotion?: boolean;
    relative?: boolean;
    anims?: Record<string, AnimationChannels>;
    children?: Animation[];
};

class Anim {
    name: string;
    opts: AnimateCompOpt;
    channels: AnimateChannel[] = [];
    isFinished: boolean = false;

    constructor(name: string, opts: AnimateCompOpt) {
        this.name = name;
        this.opts = opts;
    }

    get duration() {
        return this.channels.reduce(
            (acc, channel) => Math.max(channel.duration, acc),
            0,
        );
    }

    // Add channel
    animate<T extends LerpValue>(
        name: string,
        keys: T[],
        opts: AnimateOpt,
    ) {
        this.unanimate(name);
        if (typeof keys[0] === "number") {
            this.channels.push(
                new AnimateChannelNumber(
                    name,
                    keys as number[],
                    opts,
                    this.opts.relative || false,
                ),
            );
        }
        else if (keys[0] instanceof Vec2) {
            this.channels.push(
                new AnimateChannelVec2(
                    name,
                    keys as Vec2[],
                    opts,
                    this.opts.relative || false,
                    name === "pos" && (this.opts.followMotion || false),
                ),
            );
        }
        else if (keys[0] instanceof Color) {
            this.channels.push(
                new AnimateChannelColor(
                    name,
                    keys as Color[],
                    opts,
                    this.opts.relative || false,
                ),
            );
        }
    }

    // Remove channel
    unanimate(name: string) {
        const index = this.channels.findIndex(c => c.name === name);
        if (index >= 0) {
            this.channels.splice(index, 1);
        }
    }

    unanimateAll() {
        this.channels.length = 0;
    }

    // Play methods
    play() {
        this.isFinished = false;
    }

    stop() {
        this.isFinished = true;
    }

    serialize() {
        return this.channels.reduce(
            (o: Record<string, AnimationChannel>, c) => {
                o[c.name] = c.serialize();
                return o;
            },
            {},
        );
    }

    // Internal update
    _update(obj: GameObj<AnimateComp>, t: number) {
        if (this.isFinished) {
            return;
        }
        let allFinished: boolean = true;
        let localFinished: boolean;
        for (const c of this.channels) {
            localFinished = c.update(obj, t);
            if (localFinished && !c.isFinished) {
                c.isFinished = true;
                obj.trigger(
                    "animateChannelFinished",
                    c.name,
                );
            }
            allFinished &&= localFinished;
        }
        if (allFinished) {
            this.isFinished = true;
            obj.trigger(
                "animateFinished",
            );
        }
    }
}

export function animate(gopts: AnimateCompOpt = {}): AnimateComp {
    const anims: Anim[] = [];
    let currentAnim: Anim | null = null;
    let t = 0;
    let isFinished = false;
    return {
        id: "animate",
        require: gopts.followMotion ? ["rotate"] : undefined,
        base: {
            pos: vec2(0, 0),
            angle: 0,
            scale: vec2(1, 1),
            opacity: 1,
        },
        animation: {
            paused: false,
            seek(time: number) {
                t = clamp(time, 0, this.duration);
                if (currentAnim) {
                    currentAnim.play();
                }
            },
            get duration() {
                return currentAnim?.duration || 0;
            },
            get(name: string): Anim {
                let anim = anims.find(anim => anim.name === name);
                if (!anim) {
                    anim = new Anim(name, gopts);
                    anims.push(anim);
                }
                return anim;
            },
            play(name: string = "") {
                currentAnim = anims.find(anim => anim.name === name) || null;
                if (!currentAnim) {
                    throw new Error(
                        `Trying to play unknown animation called ${name}`,
                    );
                }
                t = 0;
                currentAnim.play();
            },
            stop() {
                if (currentAnim) {
                    currentAnim.stop();
                }
            },
        },

        // Component events
        add(this: GameObj<AnimateComp>) {
            if (gopts.relative) {
                if (this.has("pos")) {
                    this.base.pos = (this as any).pos.clone();
                }
                if (this.has("rotate")) {
                    this.base.angle = (this as any).angle;
                }
                if (this.has("scale")) {
                    this.base.scale = (this as any).scale.clone();
                }
                if (this.has("opacity")) {
                    this.base.opacity = (this as any).opacity;
                }
            }
        },
        update(this: GameObj<AnimateComp>) {
            t += _k.app.dt();
            if (currentAnim || (currentAnim = this.animation.get(""))) {
                // debug.log(`playing ${currentAnim.name}`)
                currentAnim._update(this, t);
            }
        },

        // The following methods work on the default animation (named "") for compatibility
        animate<T extends LerpValue>(
            name: string,
            keys: T[],
            opts: AnimateOpt,
        ) {
            this.animation.get("").animate(name, keys, opts);
        },
        unanimate(name: string) {
            this.animation.get("").unanimate(name);
        },
        unanimateAll() {
            this.animation.get("").unanimateAll();
        },

        // Play events
        onAnimateFinished(cb: () => void) {
            return (this as unknown as GameObj<any>).on("animateFinished", cb);
        },
        onAnimateChannelFinished(cb: (name: string) => void) {
            return (this as unknown as GameObj<any>).on(
                "animateChannelFinished",
                cb,
            );
        },

        // Serialization
        serializeAnimations() {
            return anims.reduce((o: any, anim) => {
                o[anim.name] = anim.serialize();
                return o;
            }, {});
        },
        serializeAnimationOptions() {
            const options: any = {};
            if (gopts.followMotion) {
                options.followMotion = true;
            }
            if (gopts.relative) {
                options.relative = true;
            }
            return options;
        },
    };
}

/**
 * Serializes an animation to javascript objects for serialization to JSON.
 * @param obj - The root object to serialize from.
 * @param name - Optional name of the root object.
 *
 * @returns A javascript object serialization of the animation.
 */
export function serializeAnimation(obj: GameObj<any>, name: string): any {
    let serialization: Animation = { name: obj.name || name };
    if (obj.has("animate")) {
        serialization.anims = (obj as GameObj<AnimateComp>)
            .serializeAnimations();
        Object.assign(
            serialization,
            (obj as GameObj<NamedComp | AnimateComp>)
                .serializeAnimationOptions(),
        );
    }
    if (obj.children.length > 0) {
        serialization.children = obj.children.filter(o => o.has("named")).map(
            o => serializeAnimation(o, o.name),
        );
    }
    return serialization;
}

function deserializeKeys(keys: AnimationChannelKeys) {
    if (typeof keys[0] == "number") {
        return keys;
    }
    else if (Array.isArray(keys[0])) {
        if (keys[0].length == 2) {
            return (keys as number[][]).map(k => new Vec2(k[0], k[1]));
        }
        else if (keys[0].length == 3) {
            return (keys as number[][]).map(k => new Color(k[0], k[1], k[2]));
        }
    }
}

function deserializeOptions(options: AnimationOptions) {
    if (options.easing) {
        options.easing = (easings as any)[options.easing];
    }
    if (options.easings) {
        options.easings = options.easings.map(e => (easings as any)[e]);
    }
    return options;
}

/**
 * Applies the animation to this object and its named children
 * @param obj - The root object to deserialize to.
 * @param animation - A javascript object serialization of the animation.
 */
export function applyAnimation(obj: GameObj<any>, animation: Animation) {
    // TODO: test this
    obj.use(animate({
        followMotion: animation.followMotion,
        relative: animation.relative,
    }));
    if (animation.anims) {
        for (const name in animation.anims) {
            const anim = obj.animation.get(name);
            const propchannels = animation.anims[name];
            for (const prop in propchannels) {
                const channel = propchannels[prop];
                obj.animate(
                    prop,
                    deserializeKeys(channel.keys),
                    deserializeOptions(channel),
                );
            }
        }
    }
    if (animation.children) {
        for (const childAnimation of animation.children) {
            const q = obj.query({ name: childAnimation.name });
            if (q.length != 0) {
                applyAnimation(q[0], childAnimation);
            }
        }
    }
}
