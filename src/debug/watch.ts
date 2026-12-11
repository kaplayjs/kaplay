import type { TextStyles } from "../gfx/draw/drawText";
import { _k } from "../shared";

/**
 * An entry in a watch
 * @group Debug
 * @since v4000.0
 */
export type WatchEntry = {
    /**
     * Whether it should stay throughout scenes.
     */
    stay?: boolean;
    /**
     * The label of the value.
     */
    label: string;
    /**
     * Function that returns the value as a string.
     */
    value: () => string;
    /**
     * Function that returns whether the entry should be displayed.
     */
    if?: () => boolean;
};

/**
 * Optional parameters for a watch call.
 * @group Debug
 * @since v4000.0
 */
type WatchOpt = {
    /**
     * The styles to which use when drawing the entries, all styles related to watches get merged in the end.
     */
    styles?: TextStyles;
    /**
     * The position in the watch window at which to draw this specific call. The order of the entries in it will be as they are in the array.
     */
    order?: number;
};

type WatchCall = { order: number; styles: TextStyles; entries: WatchEntry[] };

// every call, oldest first
const calls: WatchCall[] = [];
// id -> call
const watchCalls = new Map<string, WatchCall>();
let nextOrder = 0;
// is the array of calls of all the calls ever
let watchData: { entries: WatchEntry[]; styles: TextStyles } = {
    entries: [],
    styles: {},
};

// is the "cache", determines whether to re-arrange the watchData object when it's asked for
// when it's dirty, the object gets re-arranged
let dirty = false;

/**
 * Multiple params to add an entry as a simple watch to the watch debugger.
 *
 * @group Debug
 * @since v4000.0
 */
export type WatchEntryParams = {
    /**
     * The name and identifier of this call.
     */
    label: string;
    /**
     * Whether it should stay through scenes.
     */
    stay?: boolean;
    /**
     * The function that returns the value that is being tracked.
     */
    value: () => string;
    /**
     * The function that returns whether the entry should be displayed or not.
     */
    if?: () => boolean;
};

/**
 * The object that controls an existing watch call.
 *
 * @group Debug
 * @since v4000.0
 */
export interface WatchController {
    /**
     * Adds more entries to the existing watch call.
     * @param entry The entries to add
     */
    add(entries: WatchEntry | WatchEntry[]): void;
    /**
     * Removes an entry from the watch call using the label that identifies it.
     * @param label
     */
    remove(label: string): void;
    /**
     * Cancels the call entirely and removes all of its entries.
     */
    cancel(): void;
}

function watch(
    label: string,
    source: string | (() => string) | WatchEntryParams | WatchEntryParams[],
    opt?: WatchOpt,
): WatchController {
    // first checks params and turns them into array if necessary
    let entries = [] as WatchEntryParams[];

    // only drawing text
    if (typeof source == "string") {
        entries = [{ label: undefined as unknown as any, value: () => source }];
    }
    // if it's a function
    else if (typeof source == "function") {
        entries = [{ label: label, value: source as () => string }];
    }
    else if (!Array.isArray(source)) entries = [source];
    else {
        entries = source;
    }

    // if there's already a call it just updates the entries
    let call = watchCalls.get(label);
    if (call) {
        call.entries = [...entries];
    }
    else {
        // if not, creates the call and pushes it
        call = {
            order: opt?.order ?? nextOrder++,
            styles: opt?.styles ?? {},
            entries: [...entries],
        };
        calls.push(call);
        watchCalls.set(label, call);
    }
    // it's gonna be dirty anyways
    dirty = true;

    return {
        add(entries) {
            const arr = Array.isArray(entries) ? entries : [entries];
            call.entries.push(...arr);
            dirty = true;
        },
        remove(label) {
            call.entries = call.entries.filter((entry) =>
                entry.label !== label
            );
            dirty = true;
        },
        cancel() {
            unwatch(label);
        },
    };
}

function unwatch(label: string) {
    const call = watchCalls.get(label);
    if (!call) return;
    watchCalls.delete(label);
    // updates the calls array
    const i = calls.indexOf(call);
    if (i >= 0) calls.splice(i, 1);
    dirty = true;
}

function watchMouse(
    opt?: WatchOpt & Pick<WatchEntryParams, "if" | "stay">,
    label: string = "mousePos",
) {
    return watch(label, {
        label: label,
        value: () => _k.k.mousePos().toString(),
        stay: opt?.stay ?? undefined,
        if: opt?.if ?? undefined,
    }, opt);
}

export function createWatchFunctions() {
    return {
        // what the drawer calls every frame
        getWatchData() {
            if (dirty) {
                watchData.styles = Object.assign(
                    {},
                    ...calls.flatMap((call) => call.styles),
                );
                // pushes new entries to watchData.entries
                watchData.entries = [...calls].sort((a, b) => a.order - b.order)
                    .flatMap((call) => call.entries);
                dirty = false;
            }
            return watchData;
        },
        watch,
        unwatch,
        watchMouse,
    };
}
