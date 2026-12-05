import { getGlobal, ENTITY_TYPES } from '../global-state.js';
import { drawRect, drawCircle, drawRegPolygon, drawLine, drawVectorArrow} from '../utils/graphics-utils.js';
import { Vec2, Size2, lerp, lerpAngle, normalizeAngle } from "../utils/math-utils.js";






//      |==================|
//      |      CAMERA      |
//      |==================|



class Camera {
    constructor() {
        this.pos = new Vec2(); // World Space
        this.vel = new Vec2(); // World Space
        this.acc = new Vec2(); // World Space
        this.springStrength = 4;
        this.damping = 3;

        this.posTarget = new Vec2();
        this.zoomLevel = 1 / 8;
        this.zoomLevelTarget = 1 / 8;
        this.angle = 0;
        this.angleTarget = 0;
        this.targetEntities = []; // e.g. follow player(s)
        this.doTrackPosition = false;
        this.doTrackVelocity = false;
        this.velocityTrackingScale = 1.5;
        this.doTrackRotation = false;
        this.doTrackZoom = false;
        this.smoothness = 0.02; // camera lerp (current -> target)
        this.padding = 1; // tiles
        this.zoomMax = 1; // tiles
        this.zoomMin = 0.01; // tiles
        this.renderArea = new Size2(2);
    }

    // so its probably smarter to not use scale -1 so it flips y, because now text is upside down, but to just 
    setTargets(entities) {
        this.targetEntities = entities;
    }
    
    update(gameDeltaTime, canvasWidth, canvasHeight) {
        if (this.targetEntities.length === 0) return;

        const smoothness = 1 - Math.pow(1 - this.smoothness, gameDeltaTime * 60);

        // Position
        if (this.doTrackPosition) {
            this.posTarget = this.#getTargetPosition();

            if (this.initialized) {        
                this.posTarget = this.#getTargetPosition();
                const displacement = this.posTarget.sub(this.pos);

                this.acc.set(
                    displacement.x * this.springStrength - this.vel.x * this.damping,
                    displacement.y * this.springStrength - this.vel.y * this.damping
                );
                this.vel.addMutScaled(this.acc, gameDeltaTime);
                this.pos.addMutScaled(this.vel, gameDeltaTime);
            } else {
                this.pos.set(this.posTarget.x, this.posTarget.y);
            }
        }

        // Zoom
        if (this.doTrackZoom) {
            this.zoomLevelTarget = this.#getTargetZoom(canvasWidth, canvasHeight);

            if (this.initialized) {
                this.zoomLevel = lerp(this.zoomLevel, this.zoomLevelTarget, smoothness);
            } else {
                this.zoomLevel = this.zoomLevelTarget;
            }
        }

        // Rotation
        if (this.doTrackRotation) {
            this.angleTarget = this.#getTargetRotation();

            if (this.initialized) {
                this.angle = normalizeAngle(this.angle);
                this.angle = lerpAngle(
                    this.angle,
                    this.angleTarget,
                    smoothness * (this.targetEntities.length === 1 ? 2 : 1)
                );
            } else {
                this.angle = this.angleTarget;
            }
        }

        this.initialized = true;

        // RenderArea
        const width = canvasWidth / getGlobal().renderScale;
        const height = canvasHeight / getGlobal().renderScale;

        if (this.angle === 0) {
            this.renderArea.set(width, height);
        } else {
            const cos = Math.abs(Math.cos(this.angle));
            const sin = Math.abs(Math.sin(this.angle));

            this.renderArea.set(
                width * cos + height * sin,
                width * sin + height * cos
            );
        }
    }

    debugrender(ctx, gameDeltaTime, canvasWidth, canvasHeight) {
        if (this.targetEntities.length === 0) return;
        const renderScale = getGlobal().renderScale;
        
        const { bounds, center } = getBoundsAndCenter(this.targetEntities);

        drawRect(ctx,  bounds.pos.sub({x: this.padding, y: this.padding}), {w: bounds.size.w+ 2*this.padding, h: bounds.size.h + 2*this.padding}, undefined, "rgb(255, 153, 0)", 5 / renderScale)
        drawRect(ctx, bounds.pos, bounds.size, undefined, "rgb(255, 94, 0)", 5 / renderScale)

        const p = this.padding;

        // outer
        const oTL = { x: bounds.pos.x - p, y: bounds.pos.y - p };
        const oTR = { x: bounds.pos.x + bounds.size.w + p, y: bounds.pos.y - p };
        const oBR = { x: bounds.pos.x + bounds.size.w + p, y: bounds.pos.y + bounds.size.h + p };
        const oBL = { x: bounds.pos.x - p, y: bounds.pos.y + bounds.size.h + p };

        // inner
        const iTL = bounds.pos;
        const iTR = { x: bounds.pos.x + bounds.size.w, y: bounds.pos.y };
        const iBR = { x: bounds.pos.x + bounds.size.w, y: bounds.pos.y + bounds.size.h };
        const iBL = { x: bounds.pos.x, y: bounds.pos.y + bounds.size.h };

        // inner to outer
        drawLine(ctx, oTL, iTL, "rgb(255, 94, 0)", 2 / renderScale);
        drawLine(ctx, oTR, iTR, "rgb(255, 94, 0)", 2 / renderScale);
        drawLine(ctx, oBR, iBR, "rgb(255, 94, 0)", 2 / renderScale);
        drawLine(ctx, oBL, iBL, "rgb(255, 94, 0)", 2 / renderScale);

        for (const target of this.targetEntities) {
            drawCircle(ctx, target.pos, 10 / renderScale, "rgb(255, 94, 0)")
            drawLine(ctx, target.pos, center, "rgb(255, 94, 0)", 1 / renderScale)
        }

        // Position
        drawLine(ctx, iTL, iBR, "rgb(255, 60, 0)", 5 / renderScale);
        drawLine(ctx, iTR, iBL, "rgb(255, 60, 0)", 5 / renderScale);
        drawCircle(ctx, center, 10 / renderScale, "rgb(255, 60, 0)")
        const screenCenter = this.pos
        drawVectorArrow(ctx, screenCenter, center.sub(screenCenter), "rgb(162, 102, 231)", 5 / renderScale)
        drawCircle(ctx, screenCenter, 10 / renderScale, "rgb(122, 36, 221)")

        // Zoom
        const zoomTargetRectSize = zoomDebugRectSize(this.zoomLevelTarget, renderScale)
        drawRect(ctx, screenCenter.sub({ x: zoomTargetRectSize.w / 2, y: zoomTargetRectSize.h / 2 }), zoomTargetRectSize, undefined, "rgb(255, 60, 0)", 5 / renderScale)
        const zoomCurrentRectSize = zoomDebugRectSize(this.zoomLevel, renderScale)
        drawRect(ctx, screenCenter.sub({ x: zoomCurrentRectSize.w / 2, y: zoomCurrentRectSize.h / 2 }), zoomCurrentRectSize, undefined, "rgb(122, 36, 221)", 5 / renderScale)

        // Culling
        if (getGlobal().debugOverlays.cullingBoxes) {
            drawRect(ctx, {x: screenCenter.x-1/2*this.renderArea.w, y: screenCenter.y-1/2*this.renderArea.h}, this.renderArea, null, "rgb(150, 200, 200)", 0.02);
        }

        // Physics
        if (getGlobal().debugOverlays.entityPhysics) {
            drawVectorArrow(ctx, this.pos, this.vel, "#0000FF", 0.02);
            drawVectorArrow(ctx, this.pos, this.acc, "#4c4cb4", 0.02);
        }
    }

    #getTargetPosition() {
        const { center } = getBoundsAndCenter(this.targetEntities);
        if (!this.doTrackVelocity) {
            return center
        }
        return center.add(this.targetEntities[0].vel.clone().scaleMut(this.velocityTrackingScale));
    }

    #getTargetZoom(canvasWidth, canvasHeight) {
        const { bounds } = getBoundsAndCenter(this.targetEntities);

        const canvasRatio = canvasWidth / canvasHeight;
        const spread = Math.max(
            bounds.size.w + 2 * this.padding,
            (bounds.size.h + 2 * this.padding) * canvasRatio
        );

        return Math.max(this.zoomMin, Math.min(this.zoomMax, 1 / spread));
    }

    #getTargetRotation() {
        if (this.targetEntities.length === 1) {
            return this.targetEntities[0].angle - 0.5 * Math.PI;
        }

        if (this.targetEntities.length === 2) {
            const dx = this.targetEntities[1].pos.x - this.targetEntities[0].pos.x;
            const dy = this.targetEntities[1].pos.y - this.targetEntities[0].pos.y;

            return Math.atan2(dy, dx);
        }
        // else
        return this.angleTarget;
    }
}

function zoomDebugRectSize(zoomLevel, renderScale) {
    return  { w: zoomLevel * 100 / renderScale, h: zoomLevel * 100 / renderScale }
}

export const camera = new Camera();






//      |=====================|
//      |      FUNCTIONS      |
//      |=====================|



function getBoundsAndCenter(entities) {
    if (entities.length === 0) {
        return {
            center: new Vec2(),
            bounds: {
                pos: new Vec2(),
                size: { w: 0, h: 0 }
            }
        };
    }

    if (entities.length === 1) {
        const pos = entities[0].pos;
        return {
            center: pos.clone(),
            bounds: {
                pos: pos.clone(),
                size: { w: 0, h: 0 }
            }
        };
    }

    let minX = Infinity, minY = Infinity;
    let maxX = -Infinity, maxY = -Infinity;

    for (let i = 0; i < entities.length; i++) {
        const x = entities[i].pos.x;
        const y = entities[i].pos.y;

        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
    }

    return {
        center: new Vec2((minX + maxX) / 2, (minY + maxY) / 2),
        bounds: {
            pos: new Vec2(minX, minY),
            size: {w: maxX - minX, h: maxY - minY},
        }
    };
}