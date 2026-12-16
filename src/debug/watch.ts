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
export interface WatchController<
    addFunc extends (...args: any[]) => unknown = () => void,
> {
    /**
     * Adds more entries to the existing watch call.
     */
    add: addFunc;
    /**
     * Removes an entry from the watch call using the optional {@link WatchEntry.id `id`} parameter.
     * @param id The id of the entry to remove
     */
    remove(id: string): void;
    /**
     * Cancels the call entirely and removes all of its entries.
     */
    cancel(): void;
    // /**
    //  * // TODO: get them using the id, this includes adding a functioning setter for all its props
    //  */
    // getEntry(id: string): WatchEntry;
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
    id: string,
    label: string,
    value: string | (() => string),
    opt?: WatchOpt,
): WatchController<
    (
        label: string,
        value: string | (() => string),
        opt?: WatchOpt,
    ) => void
>;
function watch(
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
function watch(
    id: string,
    a: string | (() => string) | WatchEntry | WatchEntry[] | undefined,
    b?: string | (() => string) | WatchOpt,
    c?: WatchOpt,
): WatchController<
    | ((
        label: string,
        value: string | (() => string),
        opt?: WatchOpt,
    ) => void)
    | ((
        label: string,
        value: string | (() => string),
        opt?: WatchOpt,
    ) => void)
> {
    // first checks params and turns them into array if necessary

    function workSource(pA: typeof a, pB: typeof b) {
        let entries = [] as WatchEntry[];

        let label: (() => string) | undefined = () => "";
        let value: () => string = () => "";

        if (typeof pB == "string") value = () => pB;
        else if (typeof pB == "function") value = pB;

        // a is undefined, only text
        if (pA == undefined) {
            label = undefined;
            entries = [{
                // @ts-ignore
                label: label,
                value: value,
            }];
        }
        // a is string label
        else if (typeof pA == "string") {
            label = () => pA;
            entries = [{
                label: label,
                value: value,
            }];
        }
        // a is function for label
        else if (typeof pA == "function") {
            label = pA;
            entries = [{
                label: label,
                value: value,
            }];
        }
        // a is WatchEntry[], the label is in the entries
        else if (Array.isArray(pA)) {
            for (const entry of pA) {
                entry.label;
                entries.push({
                    // @ts-ignore
                    label: typeof entry.label == "function"
                        ? entry.label
                        : () => entry.label,
                    // @ts-ignore
                    value: typeof entry.value == "function"
                        ? entry.value
                        : () => entry.value,
                    id: entry.id,
                    if: entry.if,
                    order: entry.order,
                    stay: entry.stay,
                });
            }
        }
        // a is WatchEntry, the label is in the entry
        else {
            entries.push({
                // @ts-ignore
                label: typeof pA.label == "function"
                    ? pA.label
                    : () => pA.label,
                // @ts-ignore
                value: typeof pA.value == "function"
                    ? pA.value
                    : () => pA.value,
                id: pA.id,
                if: pA.if,
                order: pA.order,
                stay: pA.stay,
            });
        }

        return entries;
    }

    const opt = (typeof b == "object" ? b : c) as WatchOpt | undefined;
    const entries = workSource(a, b);

    // if there's already a call it removes it and adds it again to bump the idx
    let call = watchCalls.get(id);
    if (call) {
        calls.splice(calls.indexOf(call), 1);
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
    organizeEntries(call.entries);

    // it's gonna be dirty anyways
    dirty = true;

    return {
        add(newA, newB, newC) {
            const newEntries = workSource(newA, newB);
            call.entries.push(...newEntries);
            call.styles = Object.assign(
                {},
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

// object -> (call id -> call)
// used to keep track of what ids hold a call
// watchObj(bean, "comps", [{ ... }]) -> <bean, <"comps", { entries: { ... } }>>
const objCalls = new WeakMap<GameObj, Map<string, WatchCall>>();

// update order in all new entries, pass an array to assign them order
function organizeEntries(entriesArr: WatchEntry[]) {
    const allEntries = calls.flatMap((call) => call.entries);
    entriesArr = entriesArr.map((e) => {
        if (e.order == undefined) {
            e.order = allEntries.length - 1;
        }

        return { ...e, order: e.order };
    });

    // sort them by order before fixing them
    // fixing them makes it so their order turns into their index in the array
    // if you fix them before ordering them, an entry that was just added with order = -1 (for example) will get the last index
    // @ts-ignore
    allEntries.sort((a, b) => a.order - b.order);
    // fixes entries
    allEntries.forEach((entry, index) => {
        entry.order = index;
    });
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
    id: string,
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
                entries.push(toWatchEntry(obj, entry));
            }
        }
        else {
            // for every entry in source it checks whether it existed or not and updates it
            for (const entry of toArray(aSource ?? [])) {
                entries.push(toWatchEntry(obj, entry));
            }
        }

        return entries;
    }

    const entries = workSource(source);

    // if there's already a call it removes it and adds it again to bump the index
    let map = objCalls.get(obj);
    if (!map) objCalls.set(obj, map = new Map());

    let call = map.get(id);
    if (call != undefined) {
        calls.splice(calls.indexOf(call), 1);
        call.entries = [...entries];
        call.styles = opt?.styles ?? {};
    }
    else {
        call = {
            styles: opt?.styles ?? {},
            entries: [...entries],
        };
    }

    // if call was removed, add it again, if not add it, set it again just in case
    calls.push(call);
    map.set(id, call);

    // destroying the object cancels all watches related
    obj.onDestroy(() => unwatchObj(obj, id));

    organizeEntries(call.entries);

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
            unwatchObj(obj, id);
        },
    };
}

function unwatchObj(obj: GameObj, id?: string) {
    // map with the entries under that id
    const mapIds = objCalls.get(obj);
    if (!mapIds) return;

    // remove all the calls with that obj
    if (!id) {
        for (const [id, call] of mapIds) {
            // updates the calls array
            const i = calls.indexOf(call);
            if (i >= 0) calls.splice(i, 1);
        }

        objCalls.delete(obj);
        objCalls.delete(obj);
    }
    // gets the call with that id and deletes it, removes the
    else {
        const call = mapIds.get(id);
        if (!call) return;
        mapIds.delete(id);
        // updates the calls array
        const i = calls.indexOf(call);
        if (i >= 0) calls.splice(i, 1);
        // remove the entries in objCalls too
        // @ts-ignore
        call.entries.map((entry) => entry.typeId).forEach((typeId) => {
            objCalls.get(obj)?.delete(typeId);
        });
    }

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
        unwatchObj,
    };
}
