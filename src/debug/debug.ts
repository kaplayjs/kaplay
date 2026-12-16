import type { App } from "../app/app";
import type { ButtonBinding } from "../app/inputBindings";
import type { InternalAudioCtx } from "../audio/audio";
import { DEBUG_SYMBOLS, LOG_MAX } from "../constants/general";
import type { FrameRenderer } from "../core/frameRendering";
import type { Game } from "../game/game";
import type { TextStyles } from "../gfx/draw/drawText";
import type { AppGfxCtx } from "../gfx/gfxApp";
import { _k } from "../shared";
import type { GameObj, KAPLAYOpt } from "../types";
import type { NonCallableKeys } from "../utils/types";
import type { Recording } from "./record";
import {
    createWatchFunctions,
    type WatchController,
    type WatchEntry,
    type WatchObjEntryParams,
    type WatchOpt,
} from "./watch";

/**
 * Available debugging message styles.
 *
 * @group Debug
 */
type DebugLogStyle = "info" | "warn" | "error";

/**
 * Acceptable values for debugging message.
 *
 * @group Debug
 */
type DebugMessage = string | { toString(): string } | Error;

/**
 * @group Debug
 */
export type DebugLog = {
    msg: DebugMessage;
    time: number;
    style: DebugLogStyle;
};

/**
 * An interface for debugging the game.
 *
 * @group Debug
 */
export interface Debug {
    /**
     * Pause the whole game.
     */
    paused: boolean;
    /**
     * Draw bounding boxes of all objects with `area()` component, hover to inspect their states.
     */
    inspect: boolean;
    /**
     * Global time scale.
     */
    timeScale: number;
    /**
     * Show the debug log or not.
     */
    showLog: boolean;
    /**
     * The recording handle if currently in recording mode.
     *
     * @since v2000.1
     */
    curRecording: Recording | null;
    /**
     * Current frames per second, that the game is running using
     * (may be limited by the `maxFPS` or `maxTimeStep` options)
     */
    fps(): number;
    /**
     * Raw frames per second from the browser unaffected by
     * the `maxFPS` or `maxTimeStep` options.
     */
    rawFPS(): number;
    /**
     * Total number of frames elapsed.
     *
     * @since v3000.0
     */
    numFrames(): number;
    /**
     * Number of draw calls made last frame.
     */
    drawCalls(): number;
    /**
     * Step to the next frame. Useful with pausing.
     */
    stepFrame(): void;
    /**
     * Clear the debug log.
     */
    clearLog(): void;
    /**
     * Log a message to the on-screen debug log, with optional
     * style wrapping.
     *
     * @param message - The messages to log
     * @param wrapStyle - Style to wrap all messages
     *
     * @example
     * ```
     * debug.logMessage(["oh", "hi"], "warn");
     * ```
     *
     * @since v4000.0
     */
    logMessage(message: DebugMessage[], wrapStyle?: DebugLogStyle): void;
    /**
     * Log a message with the info style (white) to the on-screen debug log.
     *
     * @param message - The message to log
     *
     * @example
     * ```
     * debug.log("oh", "hi")
     * ```
     */
    log(...message: DebugMessage[]): void;
    /**
     * Log a message with the warn style (yellow) to the on-screen debug log.
     *
     * @param message - The message to log
     *
     * @example
     * ```
     * debug.warn("oh", "humm")
     * ```
     *
     * @since v4000.0
     */
    warn(...message: DebugMessage[]): void;
    /**
     * Log a message with the error style (pink since kaboom) to the on-screen debug log.
     *
     * @param message - The message to log
     *
     * @example
     * ```
     * debug.error("oh", "no")
     * ```
     */
    error(...message: DebugMessage[]): void;
    /**
     * Get total number of objects.
     *
     * @since v3001.0
     */
    numObjects(): number;
    /**
     * Get the input binding from a action debug button name.
     *
     * @param btn - The button to get binding for.
     *
     * @since v4000.0
     * @group Input
     * @subgroup Buttons API, Debug
     */
    getButton(btn: keyof typeof DEBUG_SYMBOLS): ButtonBinding;
    /**
     * Set a input binding for one of the debug actions.
     *
     * @param btn - The button to set binding for.
     *
     * @since v4000.0
     * @group Input
     * @subgroup Buttons API, Debug
     */
    setButton(btn: keyof typeof DEBUG_SYMBOLS, binding: ButtonBinding): void;
    /**
     * Returns the data stored related to debugging watches.
     *
     * @since v4000.0
     */
    getWatchData(): { entries: WatchEntry[]; styles: TextStyles };
    /**
     * Adds one or multiple entries to the watch debugger panel to track values.
     *
     * @param id The id to identify this watch call.
     * @param label The "title" of your value, if undefined the value will show up centered in the window.
     * @param value The value to track, can either be plain string or a function that returns a string.
     * @param opt Can be used to add styles to it.
     *
     * @example
     *
     * // Displaying a variable
     * ```js
     * let speed = 0
     * watch("x", "speed", () => speed.toString());
     * ```
     * // Displaying plain text, label and value
     * ```js
     * watch("x", "why did the chicken cross the road?", "idk");
     * ```
     *
     * // Displaying only value text, will show up centered in the window
     * ```js
     * let mov = vec2(100);
     * watch("beantext", undefined, "------- BEAN -------");
     * watch("beanmov", "mov", () => mov.toString());
     * ```
     * @since v4000.0
     * @returns A {@link WatchController `WatchController`}
     */
    watch(
        id: string,
        label: string | undefined,
        value: string | (() => string),
        opt?: WatchOpt,
    ): WatchController<
        (
            label: string,
            value: string | (() => string),
            opt?: WatchOpt,
        ) => void
    >;
    /**
     * Adds one or multiple entries to the watch debugger panel to track values.
     *
     * @param id The id to identify this watch call.
     * @param entries One or multiple watch entries.
     * @param opt Can be used to add styles to it.
     *
     * @example
     * ```js
     * watch("x", { label: "my x", value: () => `${x} units` });
     * ```
     * Can also be used like this:
     * ```js
     * watch("x", [
     *      { label: "my x", value: () => `${x} units` },
     * ]);
     * ```
     *
     * @since v4000.0
     * @returns A {@link WatchController `WatchController`}
     */
    watch(
        id: string,
        entries: WatchEntry | WatchEntry[],
        opt?: WatchOpt,
    ): WatchController<
        (
            label: string,
            value: string | (() => string),
            opt?: WatchOpt,
        ) => void
    >;
    /**
     * Completely removes a {@link watch `watch()`} call and all of its entries.
     *
     * @param id The ID that identifies the watch call. Calling again using the same ID will override the previous call.
     *
     * @example
     * ```js
     * watch("x", [
     *      { label: "my x", value: () => `${x} units` },
     * ]);
     *
     * // Remove it
     * unwatch("x");
     * ```
     *
     * @since v4000.0
     */
    unwatch(id: string): void;
    /**
     * Adds a simple watch call to track the mouse's position.
     *
     * @param opt The option for watch, including {@link WatchEntry.if `WatchEntry.if()`} and {@link WatchEntry.stay `WatchEntry.stay`}.
     * @param label The label as to identify this call. (default: `"mousePos"`)
     *
     * @since v4000.0
     * @returns A {@link WatchController `WatchController`}
     */
    watchMouse(
        opt?: WatchOpt & Pick<WatchEntry, "if" | "stay">,
        label?: string,
    ): {
        /**
         * Cancels the call entirely and removes the entry.
         */
        cancel: WatchController["cancel"];
    };
    /**
     * Adds a watch call related to an obj. Can be used to track one of its comps or properties.
     *
     * @param obj The game object to use when tracking.
     * @param id The ID that identifies the watch call. Calling again using the same ID will override the previous call.
     * @param source Can be either a prop, an array of props, a prop option, a comp option, or an array of all of them.
     * @param opt Can be used to order them or add styles to it.
     *
     * @example
     * ```js
     * const bean = ctx.add([...]);
     *
     * // Track its "speed" prop. Using id "prop" too
     * watchObj(bean, "speed", "speed")
     *
     * // Track multiple props.
     * watchobj(bean, "multiple", ["speed", "velocity"]);
     *
     * // Format the props.
     * watchObj(bean, "format", [
     *      { prop: "speed", label: "bean's speed", formatValue: (v) => `${v.toFixed(2)} px/s` },
     *      { prop: "velocity", label: "veloCITY", formatValue: (v) => `(${v.x}x, ${v.y}y)` }
     * ]);
     *
     * // Track a component.
     * watchObj(bean, "comp", [
     *      { comp: "rotate" }, // Will use the component's inspect() function.
     * ])
     *
     * // Calling this will destroy all of the entries
     * bean.destroy()
     * ```
     *
     * @since v4000.0
     * @returns A {@link WatchController `WatchController`}
     */
    watchObj<T extends GameObj>(
        obj: T,
        id: string,
        source?:
            | (NonCallableKeys<T> | WatchObjEntryParams<T>)
            | (NonCallableKeys<T> | WatchObjEntryParams<T>)[],
        opt?: WatchOpt,
    ): WatchController<(newSource: typeof source) => void>;
    /**
     * Completely removes a {@link watchObj `watchObj()`} call and all of its entries.
     *
     * @param obj The game obj the call was made on
     * @param id The id of the call. If undefined it will remove all of the calls related to the object
     *
     * @example
     * ```js
     * const bean = add([...]);
     *
     * watchObj(bean, "pos", [
     *      { prop: "pos" label: "bean's pos", value: () => `${bean.pos}` },
     * ]);
     *
     * // Remove it
     * unwatchObj(obj, "pos");
     * ```
     * @example
     * ```js
     * const bean = add([...]);
     *
     * watchObj(bean, "1", "pos")
     * watchObj(bean, "2", ["anchor", "angle"])
     * watchObj(bean, "3", { prop: "pos" label: "bean's pos", value: () => `${bean.pos}` })
     *
     * // Remove all of the calls ("1", "2" and "3")
     * unwatchObj(obj);
     * ```
     *
     * @since v4000.0
     */
    unwatchObj(obj: GameObj, id?: string): void;
}

export const createDebug = (
    gopt: KAPLAYOpt,
    app: App,
    appGfx: AppGfxCtx,
    audio: InternalAudioCtx,
    game: Game,
    fr: FrameRenderer,
): Debug => {
    let debugPaused = false;

    const debug = {
        inspect: false,
        set timeScale(timeScale: number) {
            app.state.timeScale = timeScale;
        },
        get timeScale() {
            return app.state.timeScale;
        },
        showLog: true,
        fps: () => app.fps(),
        rawFPS: () => app.rawFPS(),
        numFrames: () => app.numFrames(),
        stepFrame: fr.updateFrame,
        drawCalls: () => appGfx.lastDrawCalls,
        clearLog: () => game.logs = [],
        logMessage: (message, wrapStyle = "info") => {
            const max = gopt.logMax ?? LOG_MAX;
            const msg = message.length > 1
                ? message.concat(" ").join(" ")
                : message[0];

            game.logs.unshift({
                msg: msg,
                time: app.time(),
                style: wrapStyle,
            });

            if (game.logs.length > max) {
                game.logs = game.logs.slice(0, max);
            }
        },
        log: (...message) => {
            debug.logMessage(message, "info");
        },
        warn: (...message) => {
            debug.logMessage(message, "warn");
        },
        error: (...message) => {
            debug.logMessage(message, "error");
        },
        curRecording: null,
        numObjects: () => game.root.get("*", { recursive: true }).length,
        get paused() {
            return debugPaused;
        },
        set paused(v) {
            debugPaused = v;
            if (v) {
                audio.ctx.suspend();
            }
            else {
                audio.ctx.resume();
            }
        },
        getButton(btn): ButtonBinding {
            return _k.app.state.buttons[DEBUG_SYMBOLS[btn]];
        },
        setButton(btn, binding) {
            _k.app.state.buttons[DEBUG_SYMBOLS[btn]] = {
                ..._k.app.state.buttons[DEBUG_SYMBOLS[btn]],
                ...binding,
            };
            _k.app.state.buttonHandler.updateBinding(
                DEBUG_SYMBOLS[btn],
                binding,
            );
        },
        ...createWatchFunctions(),
    } satisfies Debug;

    return debug;
};
