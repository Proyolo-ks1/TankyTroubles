import { drawRect, drawCircle, drawText, drawRegPolygon, drawLine, drawVectorArrow } from '../utils/graphics-utils.js';

// 


class CollisionShape {
    
    constructor(pos) {
        this.pos = pos;
    }
}

class CollisionCircle extends CollisionShape {
    constructor(owner, radius) {
        super(owner.pos);
        this.radius = radius
    }

    renderHitbox(ctx){
        drawCircle(ctx, this.pos, this.radius, null, "#0a0", 0.01)
    }
}

class CollisionAABB extends CollisionShape {
    constructor(owner, size) {
        super(owner.pos);
        this.size = size;
    }

    renderHitbox(ctx){
        drawRect(ctx, { x: this.pos.x - this.size.w/2, y: this.pos.y - this.size.h/2 }, this.size, null, "#0a0", 0.01)
    }
}

class CollisionBox extends CollisionShape {
    constructor(owner, width, height) {
        super(owner.pos);
        this.width = width;
        this.height = height;
    }

    debugrender(ctx) {
        
    }
}

class CollisionRegularPolygon extends CollisionShape {

}

class CollisionConvexPolygon extends CollisionShape {

}

class CollisionConcavePolygon extends CollisionShape {

}

class ComplexCollision extends CollisionShape {
    // And this is where you can simply combine multiple shapes into one.
}

// MARK: Export: COLLISIONSHAPES 

export const COLLISIONSHAPES = {
    circle: CollisionCircle,
    rectangleAABB: CollisionAABB,
    rectangle: CollisionBox,
    polygonRegular: CollisionRegularPolygon,
    polygonConvex: CollisionConvexPolygon,
    polygonConcave: CollisionConcavePolygon,
};