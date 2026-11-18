import { GLOBAL_COLOR_KEYS } from "../global-state.js";
import { drawRect } from "../utils/graphics-utils.js";
import { randomInt, randomSeeded } from "../utils/math-utils.js";

// MARK: Maze
export class Maze {
    constructor(width, height, seed) {
        this.width = width;
        this.height = height;
        this.seed = seed;

        this.tiles = [];
        this.walls = [];

        this.useRandomPattern = true;
        this.backgroundPattern;

        this.generate();
    }

    generate() {
        this.backgroundPattern = generateBackgroundPattern(this.seed, this.width * this.height);
        // Generate maze layout
        // Create tiles and walls
    }

    // Function to render the background theme and maze
    render(ctx) {
        for (let row = 0; row < this.height; row++) {
            for (let col = 0; col < this.width; col++) {
                const index = row * this.width + col;
    
                const color = this.useRandomPattern
                    ? this.backgroundPattern[index]
                    : (row + col) % 2 === 0
                        ? GLOBAL_COLOR_KEYS.CHECKERBOARD_1
                        : GLOBAL_COLOR_KEYS.CHECKERBOARD_2;
    
                drawRect(
                    ctx,
                    { x: col, y: row },
                    { w: 1, h: 1 },
                    color
                );
            }
        }
    }

    checkCollision(entity) {
        // Check entity against maze walls
    }
}

function generateBackgroundPattern(seed, length) {
    return Array.from(
        { length },
        () => {
            const random = randomSeeded(seed++);

            return random < 0.5
                ? GLOBAL_COLOR_KEYS.CHECKERBOARD_1
                : GLOBAL_COLOR_KEYS.CHECKERBOARD_2;
        }
    );
}