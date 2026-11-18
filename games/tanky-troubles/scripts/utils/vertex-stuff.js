// MARK: VertexCollection
export class VertexCollection {
    constructor(vertices = []) {
        this.vertices = Object.freeze(vertices.map(vertex =>
            Object.freeze({ ...vertex })
        ));
        this._farthestDistance = null;
    }

    // Get the farthest distance from the origin
    get farthestDistance() {
        if (this._farthestDistance === null) {
            let maxDistanceSquared = 0;

            for (const vertex of this.vertices) {
                const distanceSquared =
                    vertex.x * vertex.x +
                    vertex.y * vertex.y;

                if (distanceSquared > maxDistanceSquared) {
                    maxDistanceSquared = distanceSquared;
                }
            }

            this._farthestDistance = Math.sqrt(maxDistanceSquared);
        }

        return this._farthestDistance;
    }

    // Invalidate cached values when vertices change
    invalidateCache() {
        this._farthestDistance = null;
    }
}