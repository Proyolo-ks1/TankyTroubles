const powerUpImages = {};
const projectileImages = {};
let globalScale = 1; // Track the game scale

// Function to load an image
function loadImage(src) {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error(`Failed to load image: ${src}`));
        img.src = src;
    });
}

// Function to load multiple images concurrently
async function loadImages(imageObject, imagePath, imageNames) {
    const entries = Object.entries(imageNames);

    const images = await Promise.all(
        entries.map(([name, fileName]) =>
            loadImage(new URL(fileName, imagePath))
        )
    );

    entries.forEach(([name], index) => {
        imageObject[name] = images[index];
    });
}

// Asset paths
const imageBasePath = new URL("../../assets/images/", import.meta.url);

const powerUpImagePath = new URL("power-ups/", imageBasePath);
const projectileImagePath = new URL("projectiles/", imageBasePath);

// Preload and store all images
export async function preloadImages() {
    // Power-ups - Offensive
    const offensiveImages = {
        "unknown-gray": "unknown-gray.png",
        "booby-trap": "booby-trap.png",
        "chaingun": "chaingun.png",
        "cryo-bomb": "cryo-bomb.png",
        "double-barrel": "double-barrel.png",
        "drill": "drill.png",
        "drone-tank-detonator": "drone-tank-detonator.png",
        "drone-tank-shooter": "drone-tank-shooter.png",
        "laser": "laser.png",
        "missle-homing": "missle-homing.png",
        "railgun": "railgun.png",
        "shotgun": "shotgun.png",
        "shrapnal-bomb": "shrapnal-bomb.png",
        "smoke-bomb": "smoke-bomb.png"
    };

    // Power-ups - Defensive
    const defensiveImages = {
        "unknown-blue": "unknown-blue.png",
        "healing": "healing.png",
        "shield-hp": "shield-hp.png",
        "shield-time": "shield-time.png"
    };

    // Power-ups - Boosts
    const boostImages = {
        "unknown-yellow": "unknown-yellow.png",
        "boost-bullet-damage": "boost-bullet-damage.png",
        "boost-bullet-speed": "boost-bullet-speed.png",
        "boost-movement-speed": "boost-movement-speed.png"
    };

    // Projectiles
    const projectileImageFiles = {
        "booby-trap": "booby-trap.png",
        "missile": "missile.png"
    };

    // Load all images concurrently
    await Promise.all([
        loadImages(powerUpImages, powerUpImagePath, offensiveImages),
        loadImages(powerUpImages, powerUpImagePath, defensiveImages),
        loadImages(powerUpImages, powerUpImagePath, boostImages),
        loadImages(projectileImages, projectileImagePath, projectileImageFiles)
    ]);
}

// Rescale all images when needed
export function rescaleImages(scale) {
    globalScale = scale;
    
    // Function to create a scaled version of an image
    function scaleImage(image, scale) {
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");
        canvas.width = image.width * scale;
        canvas.height = image.height * scale;
        ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
        return canvas;
    }

    // Rescale images
    for (let key in powerUpImages) {
        powerUpImages[key] = scaleImage(powerUpImages[key], scale);
    }
    for (let key in projectileImages) {
        projectileImages[key] = scaleImage(projectileImages[key], scale);
    }
}

// Function to get an image
export function getImage(category, name) {
    if (category === "powerup") return powerUpImages[name];
    if (category === "projectile") return projectileImages[name];
    console.error(`Image not found: ${category}/${name}`);
    return null;
}
