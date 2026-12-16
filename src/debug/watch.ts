import type { KEventController } from "../events/events";
import type { TextStyles } from "../gfx/draw/drawText";
import { _k } from "../shared";
import type { GameObj } from "../types";
import type { NonCallableKeys } from "../utils/types";

// TODO: make a function that creates a watch entry from all the possible params and adds a setter for it
// so that when you change order or whatever, dirty = true

/**
 * An entry in the debugger watch window.
 * @group Debug
 * @since v4000.0
 */
export type WatchEntry = {
    /**
     * Optional parameter that identifier a specific entry, in case you want to remove it using {@link WatchController.remove `WatchController.remove()`}
     */
    id?: string;
    /**
     * The label of the value.
     */
    label: string | (() => string) | undefined;
    /**
     * The actual value that is being tracked.
     */
    value: string | (() => string);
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
export interface WatchController<
    addFunc extends (...args: any[]) => unknown = () => void,
> {
    /**
     * Adds more entries to the existing watch call.
     */
    add: addFunc;
    /**
     * Removes an entry from the watch call using the optional {@link WatchEntry.id `id`} property.
     * @param id The id of the entry to remove
     */
    remove(id: string): void;
    /**
     * Cancels the call entirely and removes all of its entries.
     */
    cancel(): void;
    /**
     * Get an entry from this specific call using its optional {@link WatchEntry.id `id`} property
     * @param id The id of the entry to get
     */
    getEntry(id: string): WatchEntry | undefined;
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

// sets setters for the getEntry() thing
function setSettersForEntry(entry: WatchEntry): WatchEntry {
    const WATCH_FIELDS = [
        "id",
        "label",
        "value",
        "stay",
        "if",
        "order",
    ] as const;

    const data: Record<string, unknown> = {};
    for (const key of WATCH_FIELDS) data[key] = (entry as any)[key];

    const newEntry = {} as WatchEntry;
    for (const key of WATCH_FIELDS) {
        Object.defineProperty(newEntry, key, {
            enumerable: true,
            configurable: true,
            get: () => data[key],
            set: (v) => {
                if (data[key] === v) return; // nothing changed, no rebuild
                data[key] = v;
                dirty = true;
            },
        });
    }
    return newEntry;
}

// The type for the function of WatchController.add()
export type WatchAddFunc =
    & ((
        label: string | (() => string) | undefined,
        value: string | (() => string),
        opt?: WatchOpt,
    ) => void)
    & ((entries: WatchEntry | WatchEntry[]) => void);

function watch(
    id: string,
    label: string | (() => string) | undefined,
    value: string | (() => string),
    opt?: WatchOpt,
): WatchController<WatchAddFunc>;
function watch(
    id: string,
    entries: WatchEntry | WatchEntry[],
    opt?: WatchOpt,
): WatchController<WatchAddFunc>;
function watch(
    id: string,
    a: string | (() => string) | WatchEntry | WatchEntry[] | undefined,
    b?: string | (() => string) | WatchOpt,
    c?: WatchOpt,
): WatchController<WatchAddFunc> {
    // first checks params and turns them into array if necessary

    function workSource(
        pA: string | (() => string) | WatchEntry | WatchEntry[] | undefined,
        pB?: string | (() => string) | WatchOpt,
    ): WatchEntry[] {
        // if pA is WatchEntry | WatchEntry[]
        if (
            pA !== undefined && typeof pA !== "string"
            && typeof pA !== "function"
        ) {
            return toArray(pA).map((entry) =>
                setSettersForEntry({
                    label: entry.label,
                    value: entry.value,
                    id: entry.id,
                    if: entry.if,
                    order: entry.order,
                    stay: entry.stay,
                })
            );
        }

        // else, pA will be string or function or undefined, pB will be value and NOT WatchOpt
        // because it can only be it in the case
        // variable to enforce its type as string | () => string
        const value = typeof pB === "string" || typeof pB === "function"
            ? pB
            : () => "";

        return [setSettersForEntry({ label: pA, value })];
    }

    const opt = (typeof b == "object" ? b : c) as WatchOpt | undefined;
    const entries = workSource(a, b);

    // if there's already a call it removes it and adds it again to bump the idx
    let call = watchCalls.get(id);
    if (call) {
        const i = calls.indexOf(call);
        if (i >= 0) calls.splice(i, 1);
        call.entries = [...entries];
        call.styles = opt?.styles ?? {};
    }
    else {
        // if not, creates the call and pushes it
        call = {
            styles: opt?.styles ?? {},
            entries: [...entries],
        };
    }

    calls.push(call);
    watchCalls.set(id, call);
    organizeEntries(entries);

    // it's gonna be dirty anyways
    dirty = true;

    return {
        // @ts-ignore
        add(newA, newB, newC) {
            const newEntries = workSource(newA, newB);
            call.entries.push(...newEntries);
            call.styles = Object.assign(
                call.styles,
                newC,
            );
            organizeEntries(newEntries);
            dirty = true;
        },
        remove(id) {
            call.entries = call.entries.filter((entry) => entry.id !== id);
            dirty = true;
        },
        cancel() {
            unwatch(id);
        },
        getEntry(id) {
            return call.entries.find((entry) => entry.id == id);
        },
    };
}

function unwatch(id: string) {
    const call = watchCalls.get(id);
    if (!call) return;
    watchCalls.delete(id);
    // updates the calls array
    const i = calls.indexOf(call);
    if (i >= 0) calls.splice(i, 1);
    dirty = true;
}

function watchMouse(
    opt?: WatchOpt & Pick<WatchEntry, "if" | "stay" | "order">,
    label: string = "mousePos",
) {
    const w = watch(
        "mousePos",
        {
            value: () => _k.app.state.mousePos.toString(),
            label: () => label,
            if: opt?.if,
            order: opt?.order,
            stay: opt?.stay,
        },
        {
            styles: opt?.styles,
        },
    );
    return {
        cancel: w.cancel,
    };
}

type PropOption<T extends GameObj> = {
    comp?: never;
    prop: NonCallableKeys<T>;
    label?: string;
    formatValue?: (v: any) => string;
};

type CompOption = {
    label?: never;
    formatValue?: never;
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
        id?: WatchEntry["id"];
    };

// object -> call
// keeps track of what obj holds what calls
// watchObj(bean, "comps", [{ ... }]) -> <bean, { entries: [ { ... } ] } }>>
const objCalls = new WeakMap<GameObj, WatchCall[]>();
// stores wheter a onDestroy has been set for that object
const objDestroys = new WeakMap<GameObj, KEventController>();

// update order in all new entries, pass an array to assign them order
function organizeEntries(entriesArr: WatchEntry[]) {
    const all = calls.flatMap((call) => call.entries);

    const entriesWithSetOrder = new Set(
        entriesArr.filter((e) => e.order !== undefined),
    );

    // using sets because of O(1) lookup
    const newEntries = entriesArr.filter((e) => e.order === undefined);
    const newEntriesSet = new Set(newEntries);

    // now it fixes them before sorting them
    // gets the biggest order now
    let next = Math.max(
        -1,
        ...all.filter((e) => !newEntriesSet.has(e)).map((e) => e.order ?? -1),
    ) + 1;
    for (const e of newEntries) e.order = next++;

    all.sort((a, b) =>
        a.order! - b.order!
        || (entriesWithSetOrder.has(b) ? 1 : 0)
            - (entriesWithSetOrder.has(a) ? 1 : 0)
    );
    all.forEach((e, i) => (e.order = i));
}

// converts any type of entry to watchEntry (also includes id to know how to store in objectCalls)
function toWatchEntry<T extends GameObj = GameObj>(
    obj: T,
    source: any,
): WatchEntry {
    // if it's string (prop)
    if (typeof source === "string") source = { prop: source };
    else {
        // if is comp option
        if (source.comp !== undefined) {
            const compId = source.comp as string;
            const inspectFunction = obj.c(compId)?.inspect;
            const newEntry = {
                label: inspectFunction
                    ? (inspectFunction as () => string)
                    : () => `No inspect for: ${compId}`,
                value: undefined as unknown as any,
                if: source.if,
                stay: source.stay,
                order: source.order,
                id: source.id,
            };
            return newEntry;
        }
    }

    // if is prop option
    const val = source.formatValue != undefined
        // @ts-ignore
        ? () => source.formatValue(obj[source.prop])
        : () => obj[source.prop] as string;
    return {
        label: source.label ?? String(source.prop),
        value: val,
        if: source.if,
        stay: source.stay,
        order: source.order,
        id: source.id,
    };
}

const toArray = <E>(e: E | E[]): E[] => (Array.isArray(e) ? e : [e]);

function watchObj<T extends GameObj>(
    obj: T,
    source?:
        | (NonCallableKeys<T> | WatchObjEntryParams<T>)
        | (NonCallableKeys<T> | WatchObjEntryParams<T>)[],
    opt?: WatchOpt,
): WatchController<(newSource: typeof source) => void> {
    function workSource(aSource: typeof source) {
        let entries = [] as WatchEntry[];

        // if no passed parameters, watch the entire object
        if (!aSource) {
            const list = [...(obj as any)._compStates.keys()].map((
                id: string,
            ) => ({
                comp: id,
            }));
            for (const entry of list) {
                entries.push(setSettersForEntry(toWatchEntry(obj, entry)));
            }
        }
        else {
            // for every entry in source it checks whether it existed or not and updates it
            for (const entry of toArray(aSource ?? [])) {
                entries.push(setSettersForEntry(toWatchEntry(obj, entry)));
            }
        }

        return entries;
    }

    const entries = workSource(source);

    // if there's already calls on this object
    let callsThisObj = objCalls.get(obj);
    if (!callsThisObj) {
        callsThisObj = [];
        objCalls.set(obj, callsThisObj);
    }

    const call: WatchCall = {
        styles: opt?.styles ?? {},
        entries: [...entries],
    };
    callsThisObj.push(call);
    calls.push(call);

    // onDestroy calls
    const destroyEv = objDestroys.get(obj);
    if (!destroyEv) {
        objDestroys.set(obj, obj.onDestroy(() => unwatchObj(obj)));
    }

    organizeEntries(entries);

    // something change so it dirties the cache
    dirty = true;

    return {
        add(newSource) {
            const newEntries = workSource(newSource);
            call.entries.push(...newEntries);
            organizeEntries(call.entries);
            dirty = true;
        },
        remove(id) {
            call.entries = call.entries.filter((entry) => entry.id !== id);
            dirty = true;
        },
        cancel() {
            // updates the calls array
            const i = calls.indexOf(call);
            if (i >= 0) calls.splice(i, 1);
            dirty = true;
        },
        getEntry(id) {
            return call.entries.find((entry) => entry.id == id);
        },
    };
}

function unwatchObj(obj: GameObj) {
    // map with the entries under that id
    const callsThisObj = objCalls.get(obj);
    if (!callsThisObj) return;

    // remove all the calls with that obj
    for (const call of callsThisObj) {
        // updates the calls array
        const i = calls.indexOf(call);
        if (i >= 0) calls.splice(i, 1);
    }

    objCalls.delete(obj);
    objDestroys.delete(obj);

    dirty = true;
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
                    .sort((a, b) => a.order! - b.order!);
                watchData.entries.forEach((e, i) => (e.order = i));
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

            dirty = true;
        },
        watch,
        unwatch,
        watchMouse,
        watchObj,
        unwatchObj,
    };
}
