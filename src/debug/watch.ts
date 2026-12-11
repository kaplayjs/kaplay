import type { TextStyles } from "../gfx/draw/drawText";
import { _k } from "../shared";
import type { GameObj } from "../types";
import type { NonCallableKeys } from "../utils/types";

/**
 * An entry in the debugger watch window.
 * @group Debug
 * @since v4000.0
 */
export type WatchEntry = {
    /**
     * The label of the value.
     */
    label: string | (() => string);
    /**
     * Function that returns the value as a string.
     */
    value: () => string;
    /**
     * Whether it should stay throughout scenes.
     */
    stay?: boolean;
    /**
     * Function that returns whether the entry should be displayed.
     */
    if?: () => boolean;
    /**
     * The position in the watch window at which to draw this specific entry. The order of the entries in it will be as they are added and updated.
     */
    order?: number;
};

/**
 * Optional parameters for a watch call.
 * @group Debug
 * @since v4000.0
 */
export type WatchOpt = {
    /**
     * The styles to which use when drawing the entries, all styles related to watches get merged in the end.
     */
    styles?: TextStyles;
};

type WatchCall = {
    styles: TextStyles;
    entries: WatchEntry[];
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

// every call, oldest first
const calls: WatchCall[] = [];
// id -> call
const watchCalls = new Map<string, WatchCall>();
let currentOrder = 0;
// is the array of calls of all the calls ever
let watchData: { entries: WatchEntry[]; styles: TextStyles } = {
    entries: [],
    styles: {},
};

// is the "cache", determines whether to re-arrange the watchData object when it's asked for
// when it's dirty, the object gets re-arranged
let dirty = false;

function watch(
    label: string,
    source: string | (() => string) | WatchEntry | WatchEntry[],
    opt: WatchOpt = {},
): WatchController {
    // first checks params and turns them into array if necessary
    let entries = [] as WatchEntry[];

    // only drawing text
    if (typeof source == "string") {
        entries = [{
            label: undefined as unknown as any,
            value: () => source,
        }];
    }
    // if it's a function
    else if (typeof source == "function") {
        entries = [{
            label: label,
            value: source as () => string,
        }];
    }
    else if (!Array.isArray(source)) {
        entries = [{
            ...source,
        }];
    }
    else {
        entries = source;
    }

    function organizeEntries(entriesArr: typeof entries) {
        // update order in all new entries
        const allEntries = calls.flatMap((call) => call.entries);
        entriesArr = entriesArr.map((e) => {
            if (e.order == undefined) {
                e.order = allEntries.length - 1;
            }

            return { ...e, order: e.order };
        });

        // sort them by order before fixing them
        // @ts-ignore
        allEntries.sort((a, b) => a.order - b.order);
        // fixes entries
        allEntries.forEach((entry, index) => {
            entry.order = index;
        });
    }

    // if there's already a call it just updates the entries
    let call = watchCalls.get(label);
    if (call) {
        call.entries = [...entries];
    }
    else {
        // if not, creates the call and pushes it
        call = {
            styles: opt?.styles ?? {},
            entries: [...entries],
        };
        calls.push(call);
        watchCalls.set(label, call);
    }

    organizeEntries(entries);

    // it's gonna be dirty anyways
    dirty = true;

    return {
        add(entries) {
            const arr = Array.isArray(entries) ? entries : [entries];
            call.entries.push(...arr);
            organizeEntries(arr);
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
    opt?: WatchOpt & Pick<WatchEntry, "if" | "stay">,
    label: string = "mousePos",
) {
    return watch(label, {
        label: label,
        value: () => _k.k.mousePos().toString(),
        stay: opt?.stay ?? undefined,
        if: opt?.if ?? undefined,
    }, opt);
}

type PropOption<T extends GameObj> = {
    comp?: never;
    prop: NonCallableKeys<T>;
    label?: string;
    formatValue?: (v: any) => string;
};

type CompOption = {
    prop?: never;
    comp: string;
};

/**
 * Union type of the available param options for a {@link watchObj `watchObj()`} call.
 */
export type WatchObjEntryParams<T extends GameObj> =
    & (
        | PropOption<T>
        | CompOption
    )
    & {
        if?: WatchEntry["if"];
        stay?: WatchEntry["stay"];
        order?: WatchEntry["order"];
    };

// object -> (entry id -> the call that holds that entry)
const objCalls = new WeakMap<GameObj, Map<string, WatchCall>>();

// converts any type of entry to watchEntry (also includes id to know how to store in objectCalls)
function toWatchEntry(obj: GameObj, entry: any): WatchEntry & { id: string } {
    // if it's string (prop)
    if (typeof entry === "string") entry = { prop: entry };

    // if is comp option
    if (entry.comp !== undefined) {
        const id = entry.comp as string;
        const inspectFunction = obj.c(id)?.inspect;
        return {
            id: "comp:" + id,
            label: inspectFunction
                ? (inspectFunction as () => string)
                : () => `No comp:${id}`,
            value: undefined as unknown as any,
            if: entry.if,
            stay: entry.stay,
            order: entry.order,
        };
    }

    // if is prop option
    return {
        id: "prop:" + entry.prop,
        label: entry.label ?? entry.prop,
        value: entry.formatValue
            ? () => entry.formatValue(obj[entry.prop])
            : () => obj[entry.prop],
        if: entry.if,
        stay: entry.stay,
        order: entry.order,
    };
}

const toArray = <E>(e: E | E[]): E[] => (Array.isArray(e) ? e : [e]);

// checks if an object already has an entry with the id somewhere, if it does replaces the entry
// if not, add it
function upsertEntry(
    obj: GameObj,
    call: WatchCall,
    entry: WatchEntry & { id: string },
) {
    // gets a map of example:
    // { prop:pos, { entries: [ { prop: "pos" } ] } }
    let map = objCalls.get(obj);
    if (!map) objCalls.set(obj, map = new Map());

    // checks the watchcall that has the entry with that prop/comp
    const ownerCall = map.get(entry.id);

    // that id already exists in some call, replace it with the new entry
    if (ownerCall) {
        const idx = ownerCall.entries.findIndex((e: any) => e.id === entry.id);
        ownerCall.entries[idx] = entry;
    }
    // that id is new for this object, add it to the call
    else {
        // update the map too, so we know later which calls owns that prop/comp
        call.entries.push(entry);
        map.set(entry.id, call);
    }
}

function watchObj<T extends GameObj>(
    obj: T,
    source?:
        | (NonCallableKeys<T> | WatchObjEntryParams<T>)
        | (NonCallableKeys<T> | WatchObjEntryParams<T>)[],
    opt?: WatchOpt,
) {
    // creates the call
    const call: WatchCall = {
        styles: opt?.styles ?? {},
        entries: [],
    };
    calls.push(call);

    // if no source watch every component the object has
    if (!source) {
        const list = [...(obj as any)._compStates.keys()].map((id: string) => ({
            comp: id,
        }));
        for (const e of list) {
            upsertEntry(obj, call, toWatchEntry(obj, e));
        }
    }
    else {
        // for every entry in source it checks whether it existed or not and updates it
        for (const e of toArray(source ?? [])) {
            upsertEntry(obj, call, toWatchEntry(obj, e));
        }
    }

    function organizeEntries(entriesArr: typeof call.entries) {
        // update order in all new entries
        const allEntries = calls.flatMap((call) => call.entries);
        entriesArr = entriesArr.map((e) => {
            if (e.order == undefined) {
                e.order = allEntries.length - 1;
            }

            return { ...e, order: e.order };
        });

        // sort them by order before fixing them
        // @ts-ignore
        allEntries.sort((a, b) => a.order - b.order);
        // fixes entries
        allEntries.forEach((entry, index) => {
            entry.order = index;
        });
    }

    function cancel() {
        // get the map for this object
        const map = objCalls.get(obj);
        // for every entry deletes it from the map
        for (const e of call.entries as any[]) {
            if (map?.get(e.id) === call) map.delete(e.id);
        }
        // removes everything
        call.entries = [];

        const i = calls.indexOf(call);
        if (i >= 0) calls.splice(i, 1);
        // dirties it so it updates
        dirty = true;
    }

    // destroying the object cancels all watches related
    obj.onDestroy(cancel);

    organizeEntries(call.entries);
    // something change so it dirties the cache
    dirty = true;

    return {
        add(entries: any[]) {
            const entriesArr = toArray(entries);
            for (const e of entriesArr) {
                upsertEntry(obj, call, toWatchEntry(obj, e));
            }
            organizeEntries(entriesArr);
        },
        remove(entry: any) {
            // gets the id in entry
            const id = "prop" in entry
                ? "prop:" + String(entry.prop)
                : "comp:" + String(entry.comp);

            // gets the map of this object
            const map = objCalls.get(obj);
            if (!map) return;

            // gets the owner call of that entry
            const owner = map.get(id);
            if (!owner) return;

            // filters the entry from the call
            owner.entries = owner.entries.filter((e: any) => e.id !== id);
            map.delete(id);

            // dirties it so it updates
            dirty = true;
        },
        cancel,
    };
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
                watchData.entries = calls.flatMap((call) => call.entries)
                    // @ts-ignore will always be defined
                    .sort((a, b) => a.order - b.order);
                dirty = false;
            }
            return watchData;
        },
        _clearSceneWatches() {
            for (let n = calls.length - 1; n >= 0; n--) {
                const call = calls[n];
                call.entries = call.entries.filter((e) => e.stay);
                if (call.entries.length === 0) calls.splice(n, 1);
            }

            for (const [id, call] of watchCalls) {
                if (!calls.includes(call)) watchCalls.delete(id);
            }
        },
        watch,
        unwatch,
        watchMouse,
        watchObj,
    };
}
