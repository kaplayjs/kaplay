import {
    type AreaComp,
    getLocalAreaVersion,
    getRenderAreaVersion,
} from "../../ecs/components/physics/area";
import {
    getTransformVersion,
    objectTransformNeedsUpdate,
} from "../../ecs/entity/GameObjRaw";
import { exists, isPaused } from "../../ecs/entity/utils";
import type { GameObj } from "../../types";
import { Polygon, type Rect } from "../math";
import { calcTransform } from "../various";
import type { BroadPhaseAlgorithm } from ".";

/**
 * Left or right edge of an object's bbox
 */
class SapEdgeHorizontal {
    obj: GameObj<AreaComp>;
    x: number;
    isLeft: boolean;
    projectionVersion = -1;
    centerX = 0;
    centerY = 0;
    minX = 0;
    maxX = 0;
    minY = 0;
    maxY = 0;

    constructor(obj: GameObj<AreaComp>, isLeft: boolean) {
        this.obj = obj;
        this.x = 0;
        this.isLeft = isLeft;
    }

    project(version: number) {
        if (this.projectionVersion === version) return;
        const shape = this.obj.worldArea();
        if (
            !(shape instanceof Polygon) || shape.constructor !== Polygon
            || shape.support !== Polygon.prototype.support
            || Object.hasOwn(shape, "gjkCenter")
        ) return;
        const pts = shape.pts;
        this.centerX = this.minX = this.maxX = pts[0].x;
        this.centerY = pts[0].y;
        this.minY = this.maxY = pts[0].y;
        for (let i = 1; i < pts.length; i++) {
            this.minX = Math.min(this.minX, pts[i].x);
            this.maxX = Math.max(this.maxX, pts[i].x);
            this.minY = Math.min(this.minY, pts[i].y);
            this.maxY = Math.max(this.maxY, pts[i].y);
        }
        this.projectionVersion = version;
    }

    // Bound the first GJK support dot product in the same direction
    // (from the first vertex of A to that of B). Each support vertex
    // is inside its bounds. Only a strictly negative upper bound can
    // reject the pair. Zero, including underflow, still goes to GJK.
    separatedFrom(other: SapEdgeHorizontal, version: number) {
        if (
            this.projectionVersion !== version
            || other.projectionVersion !== version
        ) return false;

        const dx = other.centerX - this.centerX;
        const dy = other.centerY - this.centerY;
        const x = dx < 0 ? this.minX - other.maxX : this.maxX - other.minX;
        const y = dy < 0 ? this.minY - other.maxY : this.maxY - other.minY;
        return dx * x + dy * y < 0;
    }
}

/**
 * One dimensional horizontal sweep and prune
 *
 * @ignore
 */
export class SweepAndPruneHorizontal implements BroadPhaseAlgorithm {
    edges: Array<SapEdgeHorizontal>;
    objects: Map<GameObj<AreaComp>, [SapEdgeHorizontal, SapEdgeHorizontal]>;
    versionsForObject: Map<GameObj<AreaComp>, [number, number, number]> =
        new Map<
            GameObj<AreaComp>,
            [number, number, number]
        >();

    private readonly useGjk: boolean;
    private projectionVersion = 0;

    constructor(useGjk = false) {
        this.useGjk = useGjk;
        this.edges = [];
        this.objects = new Map<
            GameObj<AreaComp>,
            [SapEdgeHorizontal, SapEdgeHorizontal]
        >();
    }

    /**
     * Add the object and its edges to the list
     * @param obj - The object to add
     */
    add(obj: GameObj<AreaComp>) {
        const left = new SapEdgeHorizontal(obj, true);
        const right = new SapEdgeHorizontal(obj, false);
        this.edges.push(left);
        this.edges.push(right);
        this.objects.set(obj, [left, right]);
        this.versionsForObject.set(obj, [
            -1,
            -1,
            -1,
        ]);
    }

    /**
     * Remove the object and its edges from the list
     * @param obj - The object to remove
     */
    remove(obj: GameObj<AreaComp>) {
        const pair = this.objects.get(obj);
        if (pair) {
            this.edges.splice(this.edges.indexOf(pair[0]), 1);
            this.edges.splice(this.edges.indexOf(pair[1]), 1);
            this.objects.delete(obj);
            this.versionsForObject.delete(obj);
        }
    }

    clear() {
        this.edges = [];
        this.objects.clear();
    }

    /**
     * Update edges and sort
     */
    update() {
        // Update edge data
        for (const [obj, edges] of this.objects.entries()) {
            if (!exists(obj)) continue;

            // Check if this world area changed since last frame
            const versions = this.versionsForObject.get(obj);
            if (
                versions![0] === getTransformVersion(obj)
                && versions![1] === getRenderAreaVersion(obj)
                && versions![2] === getLocalAreaVersion(obj)
            ) {
                // No change
                continue;
            }

            if (objectTransformNeedsUpdate(obj)) {
                calcTransform(obj, obj.transform);
            }
            else {
                versions![0] = getTransformVersion(obj);
            }
            versions![1] = getRenderAreaVersion(obj);
            versions![2] = getLocalAreaVersion(obj);

            const bbox = obj.worldBbox();
            edges[0].x = bbox.pos.x;
            edges[1].x = bbox.pos.x + bbox.width;
        }
        // Insertion sort is ~O(n) for nearly-sorted lists - which this will be
        // on all but the first iteration. The builtin Array.sort() can't make
        // this guarantee of speed -- JS engines typically use various other sorting
        // algorithms (introsort, mergesort, selection sort, treesort, etc.) that don't
        // have this nice property.
        //
        // There's an insertionSort() function elsewhere, but inlining it here
        // offers some speed benefits especially with dumber JS optimizers that
        // won't or can't automatically inline "hot" functions.
        for (let i = 1; i < this.edges.length; i++) {
            for (let j = i - 1; j >= 0; j--) {
                if (this.edges[j].x < this.edges[j + 1].x) break;
                const temp = this.edges[j];
                this.edges[j] = this.edges[j + 1];
                this.edges[j + 1] = temp;
            }
        }
    }

    /**
     * Iterates all object pairs which potentially collide
     */
    iterPairs(
        pairCb: (obj1: GameObj<AreaComp>, obj2: GameObj<AreaComp>) => void,
    ) {
        const touching = new Set<GameObj<AreaComp>>();
        this.projectionVersion++;

        for (const edge of this.edges) {
            if (edge.isLeft) {
                if (isValidCollisionObject(edge.obj)) {
                    for (const obj of touching) {
                        const other = this.useGjk
                            ? this.objects.get(obj)?.[0]
                            : undefined;
                        const version = this.projectionVersion;
                        if (other?.separatedFrom(edge, version)) continue;
                        if (!isValidCollisionObject(obj)) continue;

                        // Read live geometry only when GJK would. An early
                        // read can cache an old transform after a callback.
                        if (
                            other && !obj.collisionIgnore.length
                            && !edge.obj.collisionIgnore.length
                        ) {
                            other.project(version);
                            edge.project(version);
                            if (other.separatedFrom(edge, version)) continue;
                        }

                        // Only a stock polygon miss is safe to reuse. A
                        // listener or custom support can move a third body.
                        const hit: unknown = pairCb(obj, edge.obj);
                        if (
                            hit !== false
                            || other?.projectionVersion !== version
                            || edge.projectionVersion !== version
                        ) this.projectionVersion++;
                    }
                }
                touching.add(edge.obj);
            }
            else {
                touching.delete(edge.obj);
            }
        }
    }

    retrieve(rect: Rect, retrieveCb: (obj: GameObj<AreaComp>) => void) {
        const left = rect.pos.x;
        const right = left + rect.width;
        const hits = new Set<GameObj<AreaComp>>();
        for (const edge of this.edges) {
            if (edge.isLeft) {
                if (edge.x < right) {
                    hits.add(edge.obj);
                }
            }
            else {
                if (edge.x < left) {
                    hits.delete(edge.obj);
                }
            }
        }
        hits.forEach(retrieveCb);
    }
}

/**
 * Left or right edge of an object's bbox
 */
class SapEdgeVertical {
    obj: GameObj<AreaComp>;
    y: number;
    isTop: boolean;

    constructor(obj: GameObj<AreaComp>, isTop: boolean) {
        this.obj = obj;
        this.y = 0;
        this.isTop = isTop;
    }
}

/**
 * One dimensional vertical sweep and prune
 *
 * @ignore
 */
export class SweepAndPruneVertical implements BroadPhaseAlgorithm {
    edges: Array<SapEdgeVertical>;
    objects: Map<GameObj<AreaComp>, [SapEdgeVertical, SapEdgeVertical]>;
    versionsForObject: Map<GameObj<AreaComp>, [number, number, number]> =
        new Map<
            GameObj<AreaComp>,
            [number, number, number]
        >();

    constructor() {
        this.edges = [];
        this.objects = new Map<
            GameObj<AreaComp>,
            [SapEdgeVertical, SapEdgeVertical]
        >();
    }

    /**
     * Add the object and its edges to the list
     * @param obj - The object to add
     */
    add(obj: GameObj<AreaComp>) {
        const top = new SapEdgeVertical(obj, true);
        const bottom = new SapEdgeVertical(obj, false);
        this.edges.push(top);
        this.edges.push(bottom);
        this.objects.set(obj, [top, bottom]);
        this.versionsForObject.set(obj, [-1, -1, -1]);
    }

    /**
     * Remove the object and its edges from the list
     * @param obj - The object to remove
     */
    remove(obj: GameObj<AreaComp>) {
        const pair = this.objects.get(obj);
        if (pair) {
            this.edges.splice(this.edges.indexOf(pair[0]), 1);
            this.edges.splice(this.edges.indexOf(pair[1]), 1);
            this.objects.delete(obj);
            this.versionsForObject.delete(obj);
        }
    }

    clear() {
        this.edges = [];
        this.objects.clear();
    }

    /**
     * Update edges and sort
     */
    update() {
        // Update edge data
        for (const [obj, edges] of this.objects.entries()) {
            if (!exists(obj)) continue;

            // Check if this world area changed since last frame
            const versions = this.versionsForObject.get(obj);
            if (
                versions![0] === getTransformVersion(obj)
                && versions![1] === getRenderAreaVersion(obj)
                && versions![2] === getLocalAreaVersion(obj)
            ) {
                // No change
                continue;
            }

            if (objectTransformNeedsUpdate(obj)) {
                calcTransform(obj, obj.transform);
            }
            else {
                versions![0] = getTransformVersion(obj);
            }
            versions![1] = getRenderAreaVersion(obj);
            versions![2] = getLocalAreaVersion(obj);

            const bbox = obj.worldBbox();
            edges[0].y = bbox.pos.y;
            edges[1].y = bbox.pos.y + bbox.height;
        }
        // Insertion sort is ~O(n) for nearly-sorted lists - which this will be
        // on all but the first iteration. The builtin Array.sort() can't make
        // this guarantee of speed -- JS engines typically use various other sorting
        // algorithms (introsort, mergesort, selection sort, treesort, etc.) that don't
        // have this nice property.
        //
        // There's an insertionSort() function elsewhere, but inlining it here
        // offers some speed benefits especially with dumber JS optimizers that
        // won't or can't automatically inline "hot" functions.
        for (let i = 1; i < this.edges.length; i++) {
            for (let j = i - 1; j >= 0; j--) {
                if (this.edges[j].y < this.edges[j + 1].y) break;
                const temp = this.edges[j];
                this.edges[j] = this.edges[j + 1];
                this.edges[j + 1] = temp;
            }
        }
    }

    /**
     * Iterates all object pairs which potentially collide
     */
    iterPairs(
        pairCb: (obj1: GameObj<AreaComp>, obj2: GameObj<AreaComp>) => void,
    ): void {
        const touching = new Set<GameObj<AreaComp>>();

        for (const edge of this.edges) {
            if (edge.isTop) {
                if (isValidCollisionObject(edge.obj)) {
                    for (const obj of touching) {
                        if (isValidCollisionObject(obj)) {
                            pairCb(obj, edge.obj);
                        }
                    }
                }
                touching.add(edge.obj);
            }
            else {
                touching.delete(edge.obj);
            }
        }
    }

    retrieve(rect: Rect, retrieveCb: (obj: GameObj<AreaComp>) => void) {
        const top = rect.pos.y;
        const bottom = top + rect.height;
        const hits = new Set<GameObj<AreaComp>>();
        for (const edge of this.edges) {
            if (edge.isTop) {
                if (edge.y < bottom) {
                    hits.add(edge.obj);
                }
            }
            else {
                if (edge.y < top) {
                    hits.delete(edge.obj);
                }
            }
        }
        hits.forEach(retrieveCb);
    }
}

function isValidCollisionObject(obj: GameObj) {
    return obj.exists() && (obj.isSensor || obj.has("body")) && !isPaused(obj);
}
