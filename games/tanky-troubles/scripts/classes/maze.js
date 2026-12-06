import { getGlobal, GLOBAL_COLOR_KEYS, MAZE_TILES_TYPES, MAZE_WALLS_TYPES } from "../global-state.js";
import { drawRect, drawTextBox } from "../utils/graphics-utils.js";
import { randomInt, randomRange, randomSeeded, Vec2 } from "../utils/math-utils.js";


const GENERATE_MAZE_AT_ONCE = false;

// MARK: Maze
export class Maze {
    static TILE_PADDING = 0.003;
    static WALL_WIDTH = 0.1;

    constructor(width, height, seed) {
        this.width = width;
        this.height = height;
        this.seed = seed;

        this.tiles = Array.from(
            { length: height + 1 },() => Array.from(
                { length: width + 1 },() => (
                    {tile: false, bottomWall: false, leftWall: false}
                )
            )
        ); // 2d grid with boolean twin for bottom and left wall (extra + 1 width and height for walls)
        this.tilesCount = 0;
        this.wallsCount = 0;

        this.generatorsCompleted = 0;
        this.mazeTilesGenerator;
        this.mazeWallsGenerator;

        this.tankSpawnpoints = [];

        this.useRandomPattern = false;
        this.backgroundPattern;
        this.initializeGenerators();
    }

    initializeGenerators() {
        // Assign Generators
        getGlobal().gameTime.paused = true;
        this.populateMazeWithTiles(MAZE_TILES_TYPES.ALL);
        this.populateMazeWithWalls(MAZE_WALLS_TYPES.LOOPY);

        // Background pattern
        this.backgroundPattern = generateBackgroundPattern(this.seed, this.width * this.height);
    }

    // MARK: update()
    update() {
        if (!(this.mazeTilesGenerator || this.mazeWallsGenerator)) return;
        
        const useFixedUpdates = true;
        const fixedUpdatesPerUpdate = 5;

        const targetGeneratorFPS = 200; // fps
        const maxExecutionTime = 1000 / targetGeneratorFPS; // ms
        const startTime = performance.now();

        let generatorUpdatePerUpdate = 0;

        // We count per generator
        switch (this.generatorsCompleted) {
            case 0: // Tiles
                while (
                    useFixedUpdates
                        ? generatorUpdatePerUpdate < fixedUpdatesPerUpdate
                        : performance.now() - startTime < maxExecutionTime
                ) {
                    if (!this.mazeTilesGenerator.update()) {
                        this.setMazeOuterWall();
                        this.generatorsCompleted++;
                        break;
                    }

                    generatorUpdatePerUpdate++;
                }
                break;

            case 1: // Walls
                while (
                    useFixedUpdates
                        ? generatorUpdatePerUpdate < fixedUpdatesPerUpdate
                        : performance.now() - startTime < maxExecutionTime
                ) {
                    if (!this.mazeWallsGenerator.update()) {
                        this.generatorsCompleted++;
                        break;
                    }

                    generatorUpdatePerUpdate++;
                }
                break;

            case 2: // Done – execute once
                getGlobal().gameTime.paused = false;

                // position tanks
                const tanks = getGlobal().entities.tanks;
                const tankPositions = this.getRandomTankPositions(tanks.length);
                tanks.forEach((tank, i) => {
                    tank.pos.set(tankPositions[i].x, tankPositions[i].y);
                });
                this.generatorsCompleted++;

            case 3: // Post-generation – execute continuously
                //
            }

        // call always
        getGlobal().debuggingText += `Tiles: ${this.tilesCount}`;
        getGlobal().debuggingText += `\nWalls: ${this.wallsCount}`;
        getGlobal().debuggingText += `\ngupu: ${generatorUpdatePerUpdate} generations per update`;
    }

    // MARK: render()
    // Render maze with Tiles and Walls
    render(ctx) {
        // Tiles
        let color
        for (let row = 0; row < this.height; row++) {
            for (let col = 0; col < this.width; col++) {
                if (this.tiles[row][col].tile) {
                    const index = row * this.width + col;
                    
                    color = this.backgroundPattern[index]
                        ? GLOBAL_COLOR_KEYS.CHECKERBOARD_1
                        : GLOBAL_COLOR_KEYS.CHECKERBOARD_2;
        
                    drawRect(
                        ctx,
                        { x: col + Maze.TILE_PADDING, y: row + Maze.TILE_PADDING },
                        { w: 1 - 2*Maze.TILE_PADDING, h: 1 - 2*Maze.TILE_PADDING },
                        color
                    );
                }
            } 
        }

        // Walls
        for (let row = 0; row < this.height+1; row++) {
            for (let col = 0; col < this.width+1; col++) {
                const coordinate = this.tiles[row][col]
                if (coordinate.bottomWall) {
                    drawRect(
                            ctx,
                            { x: col - 0.5*Maze.WALL_WIDTH, y: row - 0.5*Maze.WALL_WIDTH },
                            { w: 1 + Maze.WALL_WIDTH, h: Maze.WALL_WIDTH },
                            GLOBAL_COLOR_KEYS.WALL
                    );
                }
                if (coordinate.leftWall) {
                    drawRect(
                            ctx,
                            { x: col - 0.5*Maze.WALL_WIDTH, y: row - 0.5*Maze.WALL_WIDTH },
                            { w: Maze.WALL_WIDTH, h: 1 + Maze.WALL_WIDTH },
                            GLOBAL_COLOR_KEYS.WALL
                    );
                }
            } 
        }

        // seed text
        drawTextBox(ctx, this.seed, { x: 0, y: 0 }, { w: 0, h: 0 })
    }

    checkCollision(entity) {
        // Check entity against maze walls
    }

    
    // TILE + WALL GENERATORS
    // MARK: TILE GENERATION

    // Switch Case
    populateMazeWithTiles(mazeType) {
        switch (mazeType) {
            case MAZE_TILES_TYPES.ALL:
                this.createTilesFullRectangleGenerator();
                break;
            case MAZE_TILES_TYPES.FULL_CIRCLE:
                this.createTilesFullCircleGenerator();
                break;
            case MAZE_TILES_TYPES.SPREAD_FROM_CENTER:
                this.createTilesSpreadFromCenterGenerator();
                break;
            case MAZE_TILES_TYPES.NOISE_PERLIN:
                this.createTilesPerlinNoiseGenerator();
                break;
            default:
                this.createTilesFullRectangleGenerator();
        }
    }

    // Maze Types
    createTilesFullRectangleGenerator() {
        const tiles = this.tiles;
        const width = this.width;
        const height = this.height;

        let row = 0;
        let col = 0;

        const update = () => {
            if (row >= height) return false;

            tiles[row][col].tile = true;
            this.tilesCount++;

            col++;
            if (col >= width) {
                col = 0;
                row++;
            }

            return true;
        };

        this.mazeTilesGenerator = { update };
    }

    createTilesFullCircleGenerator() {
        const tiles = this.tiles;
        const width = this.width;
        const height = this.height;

        const centerTile = new Vec2(Math.floor(width / 2), Math.floor(height / 2));
        const radius = Math.floor(Math.min(width, height) / 2);

        let row = 0;
        let col = 0;

        const update = () => {
            if (row >= height) return false;

            if (centerTile.distanceSquaredTowards({ x: col, y: row }) < radius * radius) {
                tiles[row][col].tile = true;
                this.tilesCount++;
            }

            col++;
            if (col >= width) {
                col = 0;
                row++;
            }

            return true;
        };

        this.mazeTilesGenerator = { update };
    }

    createTilesSpreadFromCenterGenerator() {
        const tiles = this.tiles;
        const width = this.width;
        const height = this.height;

        const centerTile = new Vec2(
            Math.floor(width / 2),
            Math.floor(height / 2)
        );

        const chance = 0.60; // %
        const queue = [centerTile];
        let index = 0;

        tiles[centerTile.y][centerTile.x].tile = true;

        const update = () => {
            if (index >= queue.length) return false;

            const tile = queue[index++];

            for (const neighbour of getTileNeighbours(tile)) {
                if (
                    neighbour.x < 0 || neighbour.x >= width ||
                    neighbour.y < 0 || neighbour.y >= height
                ) continue;

                if (tiles[neighbour.y][neighbour.x].tile) continue;

                const distanceSquared = centerTile.distanceSquaredTowards(neighbour);
                const maxDistanceSquared = centerTile.distanceSquaredTowards({
                    x: width - 1,
                    y: height - 1
                });

                const distanceFactor = 1 - distanceSquared / maxDistanceSquared;
                const chanceAtDistance = chance * distanceFactor;

                if (Math.random() < chanceAtDistance) {
                    tiles[neighbour.y][neighbour.x].tile = true;
                    this.tilesCount++;
                    queue.push(neighbour);
                }
            }

            return true;
        };

        this.mazeTilesGenerator = { update };
    }

    createTilesPerlinNoiseGenerator() {
        const tiles = this.tiles;
        const width = this.width;
        const height = this.height;

        let row = 0;
        let col = 0;

        const update = () => {
            if (row >= height) return false;

            tiles[row][col].tile = true;
            this.tilesCount++;

            col++;
            if (col >= width) {
                col = 0;
                row++;
            }

            return true;
        };

        this.mazeTilesGenerator = { update };
    }
    

    // MARK: WALLS GENERATION
    populateMazeWithWalls(wallsType) {

        switch (wallsType) {
            case MAZE_WALLS_TYPES.NONE:
                break;
            case MAZE_WALLS_TYPES.ALL:
                this.createMazeWallsAllGenerator();
                break;
            case MAZE_WALLS_TYPES.HORIZONTALS:
                this.createMazeWallsHorizontalsGenerator();
                break;
            case MAZE_WALLS_TYPES.VERTICALS:
                this.createMazeWallsVerticalsGenerator();
                break;
            case MAZE_WALLS_TYPES.RANDOM:
                this.createMazeWallsRandomGenerator();
                break;
            case MAZE_WALLS_TYPES.PERFECT:
                this.createWallsPerfectGenerator();
                break;
            case MAZE_WALLS_TYPES.LOOPY:
                this.createWallsLoopyGenerator();
                break;
            default:
                this.createMazeWallsRandomGenerator();
        }
    }

    createMazeWallsAllGenerator() {
        const tiles = this.tiles;
        const width = this.width;
        const height = this.height;

        let row = 0;
        let col = 0;

        const update = () => {
            if (row >= height) return false;

            if (tiles[row][col].tile) {
                if (row !== 0) {
                    tiles[row][col].bottomWall = true;
                    this.wallsCount++;
                }

                if (col !== 0) {
                    tiles[row][col].leftWall = true;
                    this.wallsCount++;
                }
            }

            col++;
            if (col >= width) {
                col = 0;
                row++;
            }

            return true;
        };

        this.mazeWallsGenerator = { update };
    }

    createMazeWallsHorizontalsGenerator() {
        const tiles = this.tiles;
        const width = this.width;
        const height = this.height;

        let row = 0;
        let col = 0;

        const update = () => {
            if (row >= height) return false;

            if (tiles[row][col].tile) {
                tiles[row][col].bottomWall = true;
                this.wallsCount++;
            }

            col++;
            if (col >= width) {
                col = 0;
                row++;
            }

            return true;
        };

        this.mazeWallsGenerator = { update };
    }

    createMazeWallsVerticalsGenerator() {
        const tiles = this.tiles;
        const width = this.width;
        const height = this.height;

        let row = 0;
        let col = 0;

        const update = () => {
            if (row >= height) return false;

            if (tiles[row][col].tile) {
                tiles[row][col].leftWall = true;
                this.wallsCount++;
            }

            col++;
            if (col >= width) {
                col = 0;
                row++;
            }

            return true;
        };

        this.mazeWallsGenerator = { update };
    }

    createMazeWallsRandomGenerator() {
        const tiles = this.tiles;
        const width = this.width;
        const height = this.height;

        let row = 0;
        let col = 0;

        const update = () => {
            if (row >= height) return false;

            // Only on tiles
            if (tiles[row][col].tile) {
                // bottomWall
                if (Math.random() < 0.5) {
                    tiles[row][col].bottomWall = true;
                    this.wallsCount++;
                }

                // leftWall
                if (Math.random() < 0.5) {
                    tiles[row][col].leftWall = true;
                    this.wallsCount++;
                }
            }

            col++;

            if (col >= width) {
                col = 0;
                row++;
            }

            return true;
        };

        this.mazeWallsGenerator = { update };
    }

    createWallsPerfectGenerator() {
        this.mazeWallsGenerator = console.log(`: createWallsPerfectGenerator()`);
    }

    createWallsLoopyGenerator() {
        const tiles = this.tiles;
        const width = this.width;
        const height = this.height;

        const centerTile = new Vec2(
            Math.floor(width / 2),
            Math.floor(height / 2)
        );

        const chance = 0.60; // %
        const queue = [centerTile];
        let index = 0;

        const update = () => {
            if (index >= queue.length) return false;

            const tile = queue[index++];

            for (const [direction, neighbour] of getTileNeighbours(tile).entries()) {
                if (!tiles[neighbour.y][neighbour.x].tile) continue; // Only on tiles
                // if (neighbour in queue) chance = 1; // Visited already, Only new tiles

                switch (direction) {
                    case 0: // Left
                        tiles[neighbour.y][neighbour.x].leftWall = true;
                        break;
                    case 1: // Right
                        tiles[neighbour.y+1][neighbour.x].leftWall = true;
                        break;
                    case 2: // Bottom
                        tiles[neighbour.y][neighbour.x].bottomWall = true;
                        break;
                    case 3: // Top
                        tiles[neighbour.y+1][neighbour.x].bottomWall = true;
                        break;
                }
                this.wallsCount++;
            }

            return true;
        };

        this.mazeWallsGenerator = { update };
    }

    // MARK: CLASS HELPERS

    setMazeOuterWall() {
        // Reset all walls
        this.wallsCount = 0;
        for (const row of this.tiles) {
            for (const coordinate of row) {
                coordinate.bottomWall = false;
                coordinate.leftWall = false;
            }
        }

        for (let row = 0; row < this.height; row++) {
            for (let col = 0; col < this.width; col++) {
                if (!this.tiles[row][col].tile) continue;
               // Check bottom neighbour
                const bottomNeighbour = this.tiles[row - 1]?.[col]?.tile;
                if (!bottomNeighbour) {
                    this.tiles[row][col].bottomWall = true;
                    this.wallsCount++;
                }

                // Check left neighbour
                const leftNeighbour = this.tiles[row]?.[col - 1]?.tile;
                if (!leftNeighbour) {
                    this.tiles[row][col].leftWall = true;
                    this.wallsCount++;
                }

                // Check top neighbour
                const topNeighbour = this.tiles[row + 1]?.[col]?.tile;
                if (!topNeighbour) {
                    this.tiles[row + 1][col].bottomWall = true;
                    this.wallsCount++;
                }

                // Check right neighbour
                const rightNeighbour = this.tiles[row]?.[col + 1]?.tile;
                if (!rightNeighbour) {
                    this.tiles[row][col + 1].leftWall = true;
                    this.wallsCount++;
                }
            }
        }
    }
    
    optimiseWalls() {
        this.mergeAdjacentWalls();
    }

    mergeAdjacentWalls() {
        // For each wall we could look if there are neighbours with that same wall and look how long we can keep going until it stops.
        // Then remove all those walls and replace it by one large wall object which we will later add in game as a static gameObject? Hitboxes etc...
    }

    getRandomTankPositions(amountOfTanks) {
        const positions = [];

        while (positions.length < amountOfTanks) {
            const x = Math.floor(randomRange(0, this.width));
            const y = Math.floor(randomRange(0, this.height));

            if (!this.tiles[y][x].tile) continue;

            positions.push(new Vec2(x + 0.5, y + 0.5)); // centered on tile
        }

        return positions;
    }

} // end class


// MARK: HELPER FUNCTIONS
function generateBackgroundPattern(seed, length) {
    return Array.from(
        { length: length },
        (_, index) => randomSeeded(seed + index) < 0.5
    );
}

// returns neighbour to the { left, right, bottom, top }
function getTileNeighbours(tile) {
    return [
        { x: tile.x - 1, y: tile.y },
        { x: tile.x + 1, y: tile.y },
        { x: tile.x, y: tile.y - 1 },
        { x: tile.x, y: tile.y + 1 }
    ];
}