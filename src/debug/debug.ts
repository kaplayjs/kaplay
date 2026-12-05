import type { App } from "../app/app";
import type { ButtonBinding } from "../app/inputBindings";
import type { InternalAudioCtx } from "../audio/audio";
import { DEBUG_SYMBOLS, LOG_MAX } from "../constants/general";
import type { FrameRenderer } from "../core/frameRendering";
import type { TextCompOpt } from "../ecs/components/draw/text";
import type { Game } from "../game/game";
import type { TextStyles } from "../gfx/draw/drawText";
import type { AppGfxCtx } from "../gfx/gfxApp";
import { _k } from "../shared";
import type { KAPLAYOpt } from "../types";
import type { Recording } from "./record";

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
 * @group Debug
 */
export type WatchEntry<T extends object = any> =
    | {
        type: "object";
        object: T;
        key: keyof T;
        name: string;
        index: number;
        stay: boolean;
        styles: TextStyles;
        format?: (v: unknown) => string;
    }
    | {
        type: "property";
        name: string;
        value: unknown;
        index: number;
        stay: boolean;
        styles: TextStyles;
    }
    | {
        type: "text";
        name: string;
        value: string;
        index: number;
        stay: boolean;
        styles: TextStyles;
    };

/**
 * Options for the {@link Debug.watch `debug.watch()`} and other Watch functions.
 *
 * @group Debug
 * @since v4000.0
 */
type WatchOpt = {
    /** For {@link Debug.watch `debug.watch()`}. The description of the value. */
    name?: string;
    /** For {@link Debug.watch `debug.watch()`}. Custom function for what comes in the value column. */
    format?: (v: unknown) => string;
    /** The position (zero-based indexing) of the watch. Later ones will override ones defined before. */
    index?: number;
    /** Wheter the watch should stay when changing scenes. */
    stay?: boolean;
    /** Stylesheet for styled chunks, similar to {@link TextCompOpt.styles}. All watch styles are merged into one, so don't override and reuse styles between watch calls. */
    styles?: TextStyles;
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
     * Gets the watch objects/properties/texts as a sorted Array.
     *
     * @group debug
     * @since v4000.0
     */
    readonly watchEntries: WatchEntry[];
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
     * Adds an object/property debugger panel to track its value.
     * @param object The object to check the key from.
     * @param key The key to check.
     * @param opt Optional parameters for watch.
     *
     * @example
     * ```js
     * const bean = add([
     *      pos(wave(10, 50, time()), 0)
     * ]);
     *
     * // Will show bean's position as "bean's position" in the first position.
     * debug.watch(bean, "pos", "bean's position", 0);
     * ```
     * @group debug
     * @since v4000.0
     */
    watch<T extends object>(
        object: T,
        key: keyof T,
        opt?: WatchOpt,
    ): void;
    /**
     * Removes an existing watch.
     * @param object The object to remove the key from.
     * @param key The key to remove.
     *
     * @example
     * ```js
     * const bean = add([
     *      pos(wave(10, 50, time()), 0)
     * ]);
     *
     * // Will show bean's position as "bean's position" in the first position.
     * debug.watch(bean, "pos", "bean's position", 0);
     *
     * // Bean destroyed, no longer needed.
     * bean.destroy();
     * debug.unwatch(bean, "pos");
     * ```
     * @group debug
     * @since v4000.0
     */
    unwatch<T extends object>(
        object: T,
        key: keyof T,
    ): void;
    /**
     * Adds an property debugger panel to track its value. Must run onUpdate.
     * @param name The name the value will show up as.
     * @param key The value to show.
     * @param opt Optional parameters for the quick watch.
     *
     * @example
     * ```js
     * onUpdate(() => {
     *      debug.quickWatch("enemies", get("enemy").length)
     * })
     * ```
     * @group debug
     * @since v4000.0
     */
    quickWatch(
        name: string,
        value: unknown,
        opt: Omit<WatchOpt, "name" | "format">,
    ): void;
    /**
     * Removes an existing property watcher.
     * @param name The name the value to remove.
     *
     * @example
     * ```js
     * onUpdate(() => {
     *      const enemiesLength = get("enemy").length
     *      if (enemiesLength > 0) debug.quickWatch("enemies", get("enemy").length)
     *      else debug.unwatchQuick("enemies")
     * })
     * ```
     * @group debug
     * @since v4000.0
     */
    unwatchQuick(
        name: string,
    ): void;
    /**
     * Adds a simple text to the debugger watch panel.
     *
     * @param name The unique name of this text.
     * @param value The text to show.
     * @param opt Optional parameters for text watch.
     *
     * @example
     * ```js
     * const bean = add([
     *      pos(wave(10, 50, time()), 0)
     * ]);
     *
     * // Will show bean's position as "bean's position" in the first position.
     * debug.watch(bean, "pos", "bean's position", 0);
     * // Add header to sepparate from quickWatches
     * debug.watchText("divider", "----------------", 1); // On index 1 so it shows after bean's position.
     * onUpdate(() => {
     *      const enemiesLength = get("enemy").length
     *      // On index 2 so it shows after the header
     *      if (enemiesLength > 0) debug.quickWatch("enemies", get("enemy").length, 2)
     *      else debug.unwatchQuick("enemies")
     * })
     * ```
     *
     * @group debug
     * @since v4000.0
     */
    watchText(
        name: string,
        value: string,
        opt: Omit<WatchOpt, "name" | "format">,
    ): void;
    /**
     * Removes an existing watch text.
     * @param name The name the text to remove.
     *
     * @example
     * ```js
     * debug.unwatchText("divider");
     * ```
     * @group debug
     * @since v4000.0
     */
    unwatchText(
        name: string,
    ): void;
    /**
     * Adds a quick watcher for the mouse's position. Can get removed with {@link unwatchMouse `unwatchMouse()`}.
     *
     * @param name The custom name it will show up as.
     * @param index The position it will show in the list.
     * @param stay Wheter it should stay between scene changes.
     *
     * @group debug
     * @since v4000.0
     */
    watchMouse(name?: string, index?: number, stay?: boolean): void;
    /**
     * Removes a {@link watchMouse `watchMouse()`}.
     *
     * @group debug
     * @since v4000.0
     */
    unwatchMouse(): void;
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

    // a map with all the watch entries
    const watchEntries = new Map<symbol, WatchEntry>();
    // for every game object, "stores" a map with watch entries
    // if bean is destroyed and its garbage collected this gets cleared too
    const objectSymbols = new WeakMap<object, Map<PropertyKey, symbol>>();
    let nextWatchIndex = 0;

    // goes through all the entries and bumps their values so one with a recenter index gets added on top
    function bumpIndicesFrom(startIndex: number): void {
        for (const entry of watchEntries.values()) {
            if (entry.index >= startIndex) {
                entry.index++;
            }
        }
        nextWatchIndex = Math.max(nextWatchIndex + 1, startIndex + 1);
    }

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
        get watchEntries() {
            return Array.from(watchEntries.values()).sort((a, b) =>
                a.index - b.index
            );
        },
        watch<T extends object = any>(
            object: T,
            key: keyof T,
            opt: WatchOpt = { name: String(key) },
        ): void {
            opt.name = opt.name ?? String(key);
            // looks up the info for that object, if no info creates a map
            let keyMap = objectSymbols.get(object);
            if (!keyMap) {
                keyMap = new Map();
                objectSymbols.set(object, keyMap);
            }

            let id = keyMap.get(key);
            if (!id) {
                // if no id for that key stores as symbol, making it unique
                id = Symbol(opt.name);
                keyMap.set(key, id);
            }

            const existing = watchEntries.get(id);
            if (existing && existing.type === "object") {
                existing.name = opt.name as string;
                if (opt?.index !== undefined && existing.index !== opt?.index) {
                    bumpIndicesFrom(opt.index);
                    existing.index = opt.index;
                }
            }
            else {
                if (opt?.index !== undefined) bumpIndicesFrom(opt.index);
                watchEntries.set(id, {
                    type: "object",
                    object,
                    key,
                    name: opt.name as string,
                    styles: opt.styles ?? {},
                    index: opt.index ?? nextWatchIndex++,
                    stay: opt?.stay ?? false,
                    format: opt?.format ?? undefined,
                });
            }
        },

        quickWatch(
            name,
            value,
            opt,
        ): void {
            // Symbol.for makes it so every time you pass this name it returns the same symbol
            // this is why it doesn't need the object reference
            const id = Symbol.for(`watch:${name}`);
            const existing = watchEntries.get(id);

            if (existing && existing.type === "property") {
                existing.value = value;
                if (opt?.index !== undefined && existing.index !== opt.index) {
                    bumpIndicesFrom(opt.index);
                    existing.index = opt.index;
                }
            }
            else {
                // if index is undefined it bumps the indexes for the new one, only does it if undefined
                if (opt?.index !== undefined) bumpIndicesFrom(opt.index);
                watchEntries.set(id, {
                    type: "property",
                    value,
                    name,
                    index: opt?.index ?? nextWatchIndex++,
                    stay: opt?.stay ?? false,
                    styles: opt?.styles ?? {},
                });
            }
        },

        unwatch<T extends object>(object: T, key: keyof T): void {
            const keyMap = objectSymbols.get(object);
            const id = keyMap?.get(key);
            if (!id) return;

            keyMap?.delete(key);
            watchEntries.delete(id);
        },

        unwatchQuick(name: string): void {
            // lookup of O(1) so can get safely deleted everyframe
            watchEntries.delete(Symbol.for(`watch:${name}`));
        },

        watchText(
            name: string,
            value: string,
            opt: WatchOpt,
        ): void {
            // Symbol.for makes it so every time you pass this name it returns the same symbol
            // this is why it doesn't need the object reference
            const id = Symbol.for(`text:${name}`);
            const existing = watchEntries.get(id);

            if (existing && existing.type === "text") {
                existing.value = value;
                if (opt?.index !== undefined && existing.index !== opt?.index) {
                    bumpIndicesFrom(opt.index);
                    existing.index = opt.index;
                }
            }
            else {
                if (opt?.index !== undefined) bumpIndicesFrom(opt.index);

                watchEntries.set(id, {
                    type: "text",
                    name,
                    value,
                    index: opt?.index ?? nextWatchIndex++,
                    stay: opt?.stay ?? false,
                    styles: opt?.styles ?? {},
                });
            }
        },

        unwatchText(name: string): void {
            // lookup of O(1) so can get safely deleted everyframe
            watchEntries.delete(Symbol.for(`text:${name}`));
        },

        watchMouse(name?: string, index?: number, stay?: boolean): void {
            this.watch(_k.app.state, "mousePos", {
                name: name ?? "mousePos",
                index,
                stay,
            });
        },

        unwatchMouse() {
            this.unwatch(_k.app.state, "mousePos");
        },
    } satisfies Debug;

    return debug;
};
