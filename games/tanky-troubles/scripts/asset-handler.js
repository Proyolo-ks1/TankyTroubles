const powerUpImages = {};
const projectileImages = {};
let globalScale = 1; // Track the game scale

// Function to preload images
function loadImage(src) {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.src = src;
        img.onload = () => resolve(img);
        img.onerror = reject;
    });
}

// Asset paths
const imageBasePath = new URL("../assets/images/", import.meta.url);

const powerUpImagePath = new URL("power-ups/", imageBasePath);
const projectileImagePath = new URL("projectiles/", imageBasePath);

// Preload and store all images
export async function preloadImages() {
    // Power-ups - Offensive
    powerUpImages["unknown-gray"] = await loadImage(new URL("unknown-gray.png", powerUpImagePath));
    powerUpImages["booby-trap"] = await loadImage(new URL("booby-trap.png", powerUpImagePath));
    powerUpImages["chaingun"] = await loadImage(new URL("chaingun.png", powerUpImagePath));
    powerUpImages["cryo-bomb"] = await loadImage(new URL("cryo-bomb.png", powerUpImagePath));
    powerUpImages["double-barrel"] = await loadImage(new URL("double-barrel.png", powerUpImagePath));
    powerUpImages["drill"] = await loadImage(new URL("drill.png", powerUpImagePath));
    powerUpImages["drone-tank-detonator"] = await loadImage(new URL("drone-tank-detonator.png", powerUpImagePath));
    powerUpImages["drone-tank-shooter"] = await loadImage(new URL("drone-tank-shooter.png", powerUpImagePath));
    powerUpImages["laser"] = await loadImage(new URL("laser.png", powerUpImagePath));
    powerUpImages["missle-homing"] = await loadImage(new URL("missle-homing.png", powerUpImagePath));
    powerUpImages["railgun"] = await loadImage(new URL("railgun.png", powerUpImagePath));
    powerUpImages["shotgun"] = await loadImage(new URL("shotgun.png", powerUpImagePath));
    powerUpImages["shrapnal-bomb"] = await loadImage(new URL("shrapnal-bomb.png", powerUpImagePath));
    powerUpImages["smoke-bomb"] = await loadImage(new URL("smoke-bomb.png", powerUpImagePath));

    // Power-ups - Defensive
    powerUpImages["unknown-blue"] = await loadImage(new URL("unknown-blue.png", powerUpImagePath));
    powerUpImages["healing"] = await loadImage(new URL("healing.png", powerUpImagePath));
    powerUpImages["shield-hp"] = await loadImage(new URL("shield-hp.png", powerUpImagePath));
    powerUpImages["shield-time"] = await loadImage(new URL("shield-time.png", powerUpImagePath));

    // Power-ups - Boosts
    powerUpImages["unknown-yellow"] = await loadImage(new URL("unknown-yellow.png", powerUpImagePath));
    powerUpImages["boost-bullet-damage"] = await loadImage(new URL("boost-bullet-damage.png", powerUpImagePath));
    powerUpImages["boost-bullet-speed"] = await loadImage(new URL("boost-bullet-speed.png", powerUpImagePath));
    powerUpImages["boost-movement-speed"] = await loadImage(new URL("boost-movement-speed.png", powerUpImagePath));

    // Projectiles
    projectileImages["booby-trap"] = await loadImage(new URL("booby-trap.png", projectileImagePath));
    projectileImages["missile"] = await loadImage(new URL("missile.png", projectileImagePath));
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
