import { equipmentSlots, tileImages, objectImages, playerImages, getEquipmentImage, getWeaponImage, itemImages, boatSprite } from "./images.js";

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const tileSize = 64; //Tile size in pixels

const halfCanvasWidth = canvas.width / 2; //Half canvas width
const halfCanvasHeight = canvas.height / 2; //Half canvas height
const halfTileSize = tileSize / 2; //Half tile size

export function setGameFont(size) {
    ctx.font = "bold " + size + "px Arial, sans-serif";
}

export function drawGameText(text, x, y, maxWidth = canvas.width) {
    ctx.save();
    ctx.lineWidth = 3;
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#100e14";
    ctx.strokeText(text, x, y, maxWidth);
    ctx.fillText(text, x, y, maxWidth);
    ctx.restore();
}

export function drawControls() {
    const bindings = [
        ["W A S D", "Move"],
        ["Space or left click", "Attack"],
        ["E", "Use a shop, station or boat"],
        ["I", "Open inventory"],
        ["Left click on item", "Use, buy or sell"],
        ["T", "Open chat"],
        ["Enter", "Send message"],
        ["Esc", "Open controls or cancel chat"]
    ];
    const left = halfCanvasWidth - 360;
    const top = halfCanvasHeight - 300;
    ctx.save();
    ctx.fillStyle = "rgba(0, 0, 0, 0.88)";
    ctx.fillRect(left, top, 720, 600);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.5)";
    ctx.lineWidth = 2;
    ctx.strokeRect(left, top, 720, 600);
    ctx.textBaseline = "middle";
    ctx.textAlign = "center";
    ctx.fillStyle = "#FFD700";
    setGameFont(30);
    drawGameText("Controls", halfCanvasWidth, top + 44);
    setGameFont(23);
    for (let i = 0; i < bindings.length; i++) {
        const [key, action] = bindings[i];
        const y = top + 104 + i * 59;
        ctx.fillStyle = "#333641";
        ctx.fillRect(left + 40, y - 22, 248, 44);
        ctx.textAlign = "center";
        ctx.fillStyle = "#FFD700";
        drawGameText(key, left + 164, y);
        ctx.textAlign = "left";
        ctx.fillStyle = "white";
        drawGameText(action, left + 322, y);
    }
    ctx.textAlign = "center";
    ctx.fillStyle = "#ddd";
    setGameFont(18);
    drawGameText("Press any key to close", halfCanvasWidth, top + 565);
    ctx.restore();
}

const hitFlashDuration = 150;
const flashCanvas = document.createElement("canvas");
flashCanvas.width = 128;
flashCanvas.height = 128;
const flashContext = flashCanvas.getContext("2d");

function drawCombatSprite(entity, image, sourceX, sourceY, size, x, y) {
    const elapsed = performance.now() - entity.lastHitTime;
    if (entity.lastHitTime === undefined || elapsed >= hitFlashDuration) {
        ctx.drawImage(image, sourceX, sourceY, size, size, x, y, size, size);
        return;
    }

    //Tint only the visible pixels of this frame
    flashContext.clearRect(0, 0, size, size);
    flashContext.drawImage(image, sourceX, sourceY, size, size, 0, 0, size, size);
    flashContext.save();
    flashContext.globalCompositeOperation = "source-atop";
    flashContext.globalAlpha = 0.9 * (1 - elapsed / hitFlashDuration);
    flashContext.fillStyle = "#ff2020";
    flashContext.fillRect(0, 0, size, size);
    flashContext.restore();
    ctx.drawImage(flashCanvas, 0, 0, size, size, x, y, size, size);
}

function getTileOrigin(player) {
    const renderX = player.renderPixelX ?? player.pixelX;
    const renderY = player.renderPixelY ?? player.pixelY;
    return {
        x: Math.round(halfCanvasWidth - renderX),
        y: Math.round(halfCanvasHeight - renderY)
    };
}

export function applyCameraZoom(player, zoom) {
    const origin = getTileOrigin(player);
    const scale = Math.round(tileSize * zoom) / tileSize;
    const x = halfCanvasWidth + (origin.x - halfCanvasWidth) * scale;
    const y = halfCanvasHeight + (origin.y - halfCanvasHeight) * scale;

    //Align the zoomed tile grid to whole pixels
    const offsetX = Math.round(x) - origin.x * scale;
    const offsetY = Math.round(y) - origin.y * scale;
    ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
    ctx.imageSmoothingEnabled = false;
}

export function drawMap(currentPlayer, waterSprite, waterFrameIndex, waterFrameSize) { //Draw game map
    if (!currentPlayer.map) {
        return;
    }

    const map = currentPlayer.map;
    const centerTileX = Math.floor(map[0].length / 2);
    const centerTileY = Math.floor(map.length / 2);

    const origin = getTileOrigin(currentPlayer);
    const left = origin.x + (currentPlayer.mapX - centerTileX) * tileSize;
    const top = origin.y + (currentPlayer.mapY - centerTileY) * tileSize;

    // Tile type constants
    const WATER = 0;
    const OAK_TREE = 98;
    const FRUIT_TREE = 99;
    const SELL_SHOP = 1000;
    const UPGRADES_SHOP = 1001;
    const POTION_SHOP = 1002;
    const CRAFTING_STATION = 1003;
    const FLOOR_TILE = 3;

    const shopTypes = {
        [SELL_SHOP]: "Sell Shop",
        [UPGRADES_SHOP]: "Upgrades Shop",
        [POTION_SHOP]: "Potion Shop"
    };

    // Tree type mapping
    const treeTypes = {
        [OAK_TREE]: "Oak Tree",
        [FRUIT_TREE]: "Fruit Tree"
    };

    //Only draw tiles inside the zoomed camera
    const camera = ctx.getTransform();
    const firstX = Math.max(0, Math.floor((-camera.e / camera.a - left) / tileSize));
    const firstY = Math.max(0, Math.floor((-camera.f / camera.d - top) / tileSize));
    const lastX = Math.ceil(((canvas.width - camera.e) / camera.a - left) / tileSize);
    const lastY = Math.ceil(((canvas.height - camera.f) / camera.d - top) / tileSize);
    for (let y = firstY; y < Math.min(lastY, map.length); y++) {
        for (let x = firstX; x < Math.min(lastX, map[y].length); x++) {
            const tileValue = map[y][x];

            const screenX = left + x * tileSize;
            const screenY = top + y * tileSize;

            // Draw water tiles where map value is 0
            if (tileValue === WATER) {
                if (waterSprite && waterSprite.complete) {
                    ctx.drawImage(
                        waterSprite,
                        waterFrameIndex * waterFrameSize, 0, // Source x, y
                        waterFrameSize, waterFrameSize,      // Source width, height
                        screenX, screenY,                     // Destination x, y
                        tileSize, tileSize                    // Destination width, height
                    );
                } else {
                    // Fallback to blue fill if sprite not loaded yet
                    ctx.fillStyle = "#4287f5";
                    ctx.fillRect(screenX, screenY, tileSize, tileSize);
                }
                continue; // Skip to next tile
            }

            // For tiles 100-999, draw water underneath first
            if (tileValue >= 100 && tileValue < 1000) {
                if (waterSprite && waterSprite.complete) {
                    ctx.drawImage(
                        waterSprite,
                        waterFrameIndex * waterFrameSize, 0, // Source x, y
                        waterFrameSize, waterFrameSize,      // Source width, height
                        screenX, screenY,                     // Destination x, y
                        tileSize, tileSize                    // Destination width, height
                    );
                } else {
                    // Fallback to blue fill if sprite not loaded yet
                    ctx.fillStyle = "#4287f5";
                    ctx.fillRect(screenX, screenY, tileSize, tileSize);
                }
            }

            // Draw base tile
            let baseTile;
            if (tileValue >= 1000) {
                baseTile = tileImages[FLOOR_TILE];
            } else {
                baseTile = tileImages[tileValue];
            }

            if (baseTile && baseTile.complete) {
                ctx.drawImage(baseTile, screenX, screenY, tileSize, tileSize);
            }

            if (tileValue === CRAFTING_STATION) {
                ctx.fillStyle = "#ff0000";
                ctx.fillRect(screenX, screenY, tileSize, tileSize);
                continue;
            }

            //Draw trees and shops
            const objectName = shopTypes[tileValue] || treeTypes[tileValue];
            if (objectName) {
                const objectImg = objectImages[objectName];
                if (objectImg && objectImg.complete) {
                    ctx.drawImage(objectImg, screenX, screenY, tileSize, tileSize);
                }
            }
        }
    }
}

export function drawDamageNumbers(numbers, player) {
    const lifetime = 1200;
    const now = performance.now();
    while (numbers.length && now - numbers[numbers.length - 1].time >= lifetime) {
        numbers.pop();
    }
    if (!numbers.length) return;

    const origin = getTileOrigin(player);
    const placed = [];
    ctx.save();
    setGameFont(18);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#ff6868";

    for (const hit of numbers) {
        const label = "-" + hit.amount;
        const halfWidth = ctx.measureText(label).width / 2 + 3;
        const x = origin.x + Math.round(hit.target.pixelX);
        let y = origin.y + Math.round(hit.target.pixelY) - halfTileSize - 40;

        //Keep the newest hit closest to the target
        while (placed.some(other => Math.abs(x - other.x) < halfWidth + other.halfWidth && Math.abs(y - other.y) < 24)) {
            y -= 24;
        }
        placed.push({ x, y, halfWidth });
        ctx.globalAlpha = Math.min(1, (lifetime - (now - hit.time)) / 300);
        drawGameText(label, x, y);
    }
    ctx.restore();
}

function drawHealthBar(entity, screenX, screenY) {
    if (!(entity.health > 0 && entity.maxHealth > 0)) return;

    const width = 40;
    const height = 5;
    const x = screenX + (tileSize - width) / 2;
    const y = screenY + tileSize;
    const fraction = Math.min(1, entity.health / entity.maxHealth);

    ctx.fillStyle = "#000";
    ctx.fillRect(x, y, width, height);
    ctx.fillStyle = "#f00";
    ctx.fillRect(x, y, width * fraction, height);
}

const playerNames = [];

export function drawPlayerNames() {
    if (!playerNames.length) return;
    ctx.save();
    ctx.fillStyle = "white";
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    setGameFont(18);
    for (const name of playerNames) {
        drawGameText(name.text, name.x, name.y);
    }
    ctx.restore();
    playerNames.length = 0;
}

//Head movement by frame facing down left right and up
const headOffsets = {
    walk: [
        [[0,1], [0,-1], [0,0], [1,1], [1,-1], [1,0]],
        [[0,0], [0,-2], [0,-1], [0,0], [0,-1], [0,-2]],
        [[0,0], [0,-2], [0,-1], [0,0], [0,-1], [0,-2]],
        [[0,0], [0,-2], [0,-1], [1,0], [1,-2], [1,-1]]
    ],
    attack: [
        [[0,0], [0,0], [0,-1], [1,2], [5,1], [5,0], [3,1], [2,1]],
        [[1,0], [0,-1], [2,-2], [-2,1], [-5,0], [-3,-1], [-3,0], [-2,0]],
        [[0,0], [0,-1], [-2,-2], [2,1], [5,0], [3,-1], [3,0], [2,0]],
        [[0,0], [0,0], [0,-1], [0,2], [-5,1], [-5,0], [-3,1], [-2,1]]
    ],
    walk_attack: [
        [[0,1], [1,2], [5,1], [5,0], [3,1], [2,1]],
        [[2,-2], [-2,1], [-5,0], [-3,-1], [-3,0], [0,0]],
        [[-2,-2], [2,1], [5,0], [3,-1], [3,0], [0,0]],
        [[-1,1], [0,2], [-4,2], [-3,0], [-1,-1], [1,0]]
    ]
};

//Each pose gives the horizontal and vertical shifts for the torso and both feet
function pose(topX, topY, leftX, leftY, rightX, rightY) {
    return { topX, topY, leftX, leftY, rightX, rightY };
}

const standing = pose(0, 0, 0, 0, 0, 0);
const walking = [
    [
        pose(0,1, 1,0, -2,-1), pose(0,-1, 1,0, -2,-1), pose(0,0, 1,0, -1,0),
        pose(1,1, 3,-1, 0,0), pose(1,-1, 3,-1, 0,0), pose(1,0, 2,0, 0,0)
    ],
    [
        pose(1,0, -1,-1, 1,-1), pose(1,-1, 1,-1, 0,-2), pose(0,-1, 1,-1, -1,-2),
        pose(0,0, -1,-1, 0,-1), pose(0,-1, 0,-1, 0,-1), pose(1,-1, 2,-1, -1,-2)
    ],
    [
        pose(-1,0, -1,-1, 1,-1), pose(-1,-1, 0,-2, -1,-1), pose(0,-1, 1,-2, -1,-1),
        pose(0,0, 0,-1, 1,-1), pose(0,-1, 0,-1, 0,-1), pose(-1,-1, 1,-2, -2,-1)
    ],
    [
        pose(0,0, 2,-1, -1,0), pose(0,-1, 2,-1, -1,0), pose(0,0, 1,0, 0,-1),
        pose(1,0, 2,0, -1,-1), pose(1,-1, 2,0, -1,-1), pose(1,0, 1,-1, 0,0)
    ]
];

const attacking = [
    [
        standing, standing, pose(0,-1, 0,0, 0,0), pose(1,2, 0,0, 1,0),
        pose(3,1, 0,0, 1,0), pose(3,0, 0,0, 1,0), pose(2,1, 0,0, 0,0), pose(1,1, 0,0, 0,0)
    ],
    [
        standing, pose(0,-1, 0,0, 0,0), pose(1,-1, 0,0, 2,0), pose(-1,1, 0,0, 2,0),
        pose(-3,0, -1,0, 0,0), pose(-2,-1, -1,0, 0,0), pose(-2,0, -1,0, 0,0), pose(-1,0, 0,0, 0,0)
    ],
    [
        standing, pose(0,-1, 0,0, 0,0), pose(-1,-1, -2,0, 0,0), pose(1,1, -2,0, 0,0),
        pose(3,0, 0,0, 1,0), pose(2,-1, 0,0, 1,0), pose(2,0, 0,0, 1,0), pose(1,0, 0,0, 0,0)
    ],
    [
        standing, standing, pose(0,-1, 0,0, 0,0), pose(-1,1, -1,0, 0,0),
        pose(-3,1, -1,0, 0,0), pose(-3,0, -1,0, 0,0), pose(-2,1, 0,0, 0,0), pose(-1,1, 0,0, 0,0)
    ]
];

function clothingPose(action, row, frame) {
    if (action === "walk") return walking[row][frame] ?? standing;
    if (action === "attack") return attacking[row][frame] ?? standing;
    if (action === "walk_attack") {
        const stride = walking[row][frame] ?? standing;
        const swing = attacking[row][frame + 2] ?? standing;
        return pose(swing.topX, swing.topY, stride.leftX, stride.leftY, stride.rightX, stride.rightY);
    }
    return standing;
}

const clothingSheets = new WeakMap();

function getClothingSheet(image, slot, action) {
    if (image.naturalWidth !== tileSize) return image;
    if (!clothingSheets.has(image)) clothingSheets.set(image, new Map());
    const sheets = clothingSheets.get(image);
    const key = slot + action;
    if (sheets.has(key)) return sheets.get(key);

    const sheet = document.createElement("canvas");
    const frames = playerImages[action][1];
    sheet.width = tileSize * frames;
    sheet.height = tileSize * 4;
    const layer = sheet.getContext("2d");

    for (let row = 0; row < 4; row++) {
        const y = row * tileSize;
        for (let frame = 0; frame < frames; frame++) {
            const x = frame * tileSize;
            const offsets = clothingPose(action, row, frame);
            if (slot === "top") {
                layer.drawImage(image, 0, y, tileSize, tileSize, x + offsets.topX, y + offsets.topY, tileSize, tileSize);
                continue;
            }

            //Keep the waistband together while the legs move separately
            const split = row === 1 ? 31 : row === 2 ? 33 : 32;
            if (slot === "trousers") {
                const waistX = Math.round((offsets.leftX + offsets.rightX) / 2);
                layer.drawImage(image, 0, y, tileSize, 40, x + waistX, y, tileSize, 40);
            }
            const leftY = y + 40 + offsets.leftY;
            const rightY = y + 40 + offsets.rightY;
            layer.drawImage(image, 0, y + 40, split, 24, x + offsets.leftX, leftY, split, 24);
            layer.drawImage(image, split, y + 40, tileSize - split, 24, x + split + offsets.rightX, rightY, tileSize - split, 24);
        }
    }
    sheets.set(key, sheet);
    return sheet;
}

let headSheet;

function getHeadSheet() {
    if (headSheet) return headSheet;
    const idle = playerImages.idle[0];
    if (!idle.complete || !idle.naturalWidth) return null;

    //Copy the head from the first idle frame in each direction
    headSheet = document.createElement("canvas");
    headSheet.width = tileSize;
    headSheet.height = tileSize * 4;
    const layer = headSheet.getContext("2d");
    for (let row = 0; row < 4; row++) {
        const y = row * tileSize + 22;
        layer.drawImage(idle, 24, y, 16, 12, 24, y, 16, 12);
    }
    return headSheet;
}

const equipmentLayers = ["trousers", "boots", "top", "head", "hair", "weapon"];
const northEquipmentLayers = ["trousers", "boots", "top", "weapon", "head", "hair"];

function drawEquipment(player, sourceX, sourceY, screenX, screenY) {
    const row = sourceY / tileSize;
    const offset = headOffsets[player.action]?.[row]?.[player.frameIndex];
    const headX = screenX + (offset?.[0] ?? 0);
    const headY = screenY + (offset?.[1] ?? 0);

    const layers = row === 3 ? northEquipmentLayers : equipmentLayers;
    for (const slot of layers) {
        if (slot === "head") {
            if (player.action === "attack" || player.action === "walk_attack") {
                const head = getHeadSheet();
                if (head) drawCombatSprite(player, head, 0, sourceY, tileSize, headX, headY);
            }
            continue;
        }
        const path = player.equipment?.[slot];
        if (!path) continue;
        if (slot === "weapon") {
            const weapon = getWeaponImage(path, player.action);
            if (weapon?.complete && weapon.naturalWidth) {
                drawCombatSprite(player, weapon, sourceX, sourceY, tileSize, screenX, screenY);
            }
            continue;
        }
        const image = getEquipmentImage(path);
        if (!image.complete || !image.naturalWidth) continue;

        let sheet = image;
        let x = screenX;
        let y = screenY;
        if (slot === "top" || slot === "trousers" || slot === "boots") {
            sheet = getClothingSheet(image, slot, player.action);
        } else if (slot === "hair" && image.naturalWidth === tileSize) {
            x = headX;
            y = headY;
        }
        const frameX = sheet.width >= sourceX + tileSize ? sourceX : 0;
        drawCombatSprite(player, sheet, frameX, sourceY, tileSize, x, y);
    }
}

export function drawPlayer(player, isCurrentPlayer, currentPlayer, sprite) { //Draw player
    if (player.knockbackFacing) {
        player = { ...player, action: "idle", direction: player.knockbackFacing, frameIndex: 0 };
        sprite = playerImages.idle;
    } else if (player.action === "attack" && player.swingAction === "walk_attack") {
        player = { ...player, action: "walk_attack" };
        sprite = playerImages.walk_attack;
    }
    let screenX, screenY;
    if (isCurrentPlayer) { //You
        screenX = Math.round((canvas.width - tileSize) / 2);
        screenY = Math.round((canvas.height - tileSize) / 2);
    } else { //Other players
        const playerRenderX = player.renderPixelX !== undefined ? player.renderPixelX : player.pixelX;
        const playerRenderY = player.renderPixelY !== undefined ? player.renderPixelY : player.pixelY;
        const currentRenderX = currentPlayer.renderPixelX !== undefined ? currentPlayer.renderPixelX : currentPlayer.pixelX;
        const currentRenderY = currentPlayer.renderPixelY !== undefined ? currentPlayer.renderPixelY : currentPlayer.pixelY;

        const relativeX = playerRenderX - currentRenderX;
        const relativeY = playerRenderY - currentRenderY;
        screenX = Math.round(halfCanvasWidth - halfTileSize + relativeX);
        screenY = Math.round(halfCanvasHeight - halfTileSize + relativeY);
        if ( //Skip if off-screen
            screenX < -tileSize || screenX > canvas.width ||
            screenY < -tileSize || screenY > canvas.height
        ) {
            return;
        }
    }

    // Check if player is in a boat
    if (player.inBoat) {
        // Use boat sprite with animations
        const boatImage = boatSprite.image;
        const frameSize = boatSprite.frameSize;

        // Determine which row of the sprite sheet to use based on direction
        // Sprite sheet order: up, down, left, right
        let sourceY;
        if (player.direction === "up" || player.direction === "up-left" || player.direction === "up-right") {
            sourceY = 0; // up row
        } else if (player.direction === "down" || player.direction === "down-left" || player.direction === "down-right") {
            sourceY = 1; // down row
        } else if (player.direction === "left") {
            sourceY = 2; // left row
        } else if (player.direction === "right") {
            sourceY = 3; // right row
        } else {
            sourceY = 1; // Default to down
        }

        // Calculate source position in sprite sheet
        const sourceX = player.frameIndex * frameSize;
        sourceY *= frameSize;

        // Check if boat sprite is loaded
        if (boatImage && boatImage.complete && boatImage.naturalHeight > 0) {
            try {
                drawCombatSprite(player, boatImage, sourceX, sourceY, frameSize, screenX, screenY);
            } catch (error) {
                console.error('Failed to draw boat sprite:', error);
            }
        }
    } else {
        // Use regular player sprites with animations
        const spritePath = sprite[0];
        const spriteSize = 64;

        const frameWidth = spriteSize;
        const frameHeight = spriteSize;
        const sourceX = player.frameIndex * frameWidth;
        let sourceY;

        if (player.direction == "down" || player.direction == "down-left" || player.direction == "down-right") {
            sourceY = 0
        } else if (player.direction == "left") {
            sourceY = 1
        } else if (player.direction == "right") {
            sourceY = 2
        } else if (player.direction == "up" || player.direction == "up-left" || player.direction == "up-right") {
            sourceY = 3
        }

        sourceY *= frameHeight;
        //Check if image is loaded
        if (!spritePath.complete || spritePath.naturalHeight === 0) {
            console.warn('Image not ready, skipping draw');
            return;
        }

        try {
            drawCombatSprite(player, spritePath, sourceX, sourceY, spriteSize, screenX, screenY);
            drawEquipment(player, sourceX, sourceY, screenX, screenY);
        } catch (error) {
            console.error('DrawImage failed:', error);
        }
    }

    if (!isCurrentPlayer) {
        playerNames.push({
            text: player.username + " lv." + player.level,
            x: screenX + halfTileSize,
            y: screenY - 10
        });
    }
    drawHealthBar(player, screenX, screenY);

    // Show messages for all players (filter out old messages and system messages)
    const currentTime = Date.now();
    const MESSAGE_LIFETIME = 5000; // 5 seconds - match server lifetime
    const activeMessages = player.messages.filter(msg =>
        currentTime - msg.timestamp < MESSAGE_LIFETIME && !msg.isSystem
    );

    ctx.fillStyle = "rgb(255, 255, 255)";
    setGameFont(18);
    ctx.textAlign = "center";
    let space = 0;
    for (let i = 0; i < activeMessages.length; i++) {
        drawGameText(activeMessages[i].text, screenX + 32, (screenY - 40) - space);
        space += 23;
    }

    // Show typing indicator
    if (player.isTyping && !isCurrentPlayer) {
        const typingY = (screenY - 40) - space;
        const dotSize = 3;
        const dotSpacing = 5;
        const animationSpeed = 500; // ms per animation cycle
        const time = Date.now() % animationSpeed;
        const animationProgress = time / animationSpeed;

        // Draw "..." with bouncing animation
        ctx.fillStyle = "rgba(255, 255, 255, 0.8)";
        for (let i = 0; i < 3; i++) {
            const dotX = screenX + 32 + (i - 1) * (dotSize * 2 + dotSpacing);
            const bounce = Math.abs(Math.sin((animationProgress + i * 0.33) * Math.PI * 2)) * 3;
            ctx.beginPath();
            ctx.arc(dotX, typingY - bounce, dotSize, 0, Math.PI * 2);
            ctx.fill();
        }
    }
}

export function drawEnemy(enemy, currentPlayer, sprite) {
    const currentRenderX = currentPlayer.renderPixelX !== undefined ? currentPlayer.renderPixelX : currentPlayer.pixelX;
    const currentRenderY = currentPlayer.renderPixelY !== undefined ? currentPlayer.renderPixelY : currentPlayer.pixelY;

    const relativeX = enemy.pixelX - currentRenderX;
    const relativeY = enemy.pixelY - currentRenderY;
    let screenX = Math.round(halfCanvasWidth - halfTileSize + relativeX);
    let screenY = Math.round(halfCanvasHeight - halfTileSize + relativeY);

    const spritePath = sprite[0];
    const spriteSize = sprite[1];
    
    const frameWidth = spriteSize;
    const frameHeight = spriteSize;
    let sourceX = enemy.frameIndex * frameWidth;
    let sourceY;
    
    if (enemy.direction == "down" || enemy.direction == "down-left" || enemy.direction == "down-right") {
        sourceY = 0
    } else if (enemy.direction == "up" || enemy.direction == "up-left" || enemy.direction == "up-right") {
        sourceY = 1
    } else if (enemy.direction == "left") {
        sourceY = 2
    } else if (enemy.direction == "right") {
        sourceY = 3
    }
    sourceY *= frameHeight;


    //Check if image is loaded
    if (!spritePath.complete || spritePath.naturalHeight === 0) {
        console.warn('Image not ready, skipping draw');
        return;
    }

    try {
        const offset = (spriteSize - tileSize) / 2;
        drawCombatSprite(enemy, spritePath, sourceX, sourceY, spriteSize, screenX - offset, screenY - offset);
    } catch (error) {
        console.error('DrawImage failed:', error);
    }

    drawHealthBar(enemy, screenX, screenY);

    ctx.fillStyle = "rgb(255, 255, 255)";
    setGameFont(18);
    ctx.textAlign = "center";
    drawGameText(
        `${enemy.name} lv.${enemy.level} ${enemy.health}/${enemy.maxHealth}`,
        screenX + 30,
        screenY - 10
    );
}

export function drawObject(object, currentPlayer) {
    const origin = getTileOrigin(currentPlayer);
    const screenX = origin.x + object.mapX * tileSize;
    const screenY = origin.y + object.mapY * tileSize;

    if ( //Skip if off screen
        screenX < -tileSize || screenX > canvas.width ||
        screenY < -tileSize || screenY > canvas.height
    ) {
        return;
    }
    const img = objectImages[object.name]

    // Check if object was recently damaged (flash white)
    const currentTime = Date.now();
    const timeSinceHit = object.lastHitTime ? currentTime - object.lastHitTime : Infinity;
    const flashDuration = 150; // Flash duration in milliseconds

    // Create pulsing effect (normal -> darker -> normal)
    const time = currentTime / 1000; // Convert to seconds
    const pulseSpeed = 2.0; // Speed of the pulse

    // Use sine wave: goes from 1 -> 0 -> 1 (normal -> dark -> normal)
    const brightness = Math.sin(time * pulseSpeed) * 0.5 + 0.5; // Range 0 to 1
    const minBrightness = 0.4; // How dark it gets (0.4 = 60% darker)
    const maxBrightness = 1.0; // Normal brightness

    const darkenAmount = minBrightness + (maxBrightness - minBrightness) * brightness;

    ctx.save();

    // Apply white flash effect if recently hit
    if (timeSinceHit < flashDuration) {
        const flashIntensity = 1 - (timeSinceHit / flashDuration); // Fade out the flash
        // Combine brightness filter with white flash
        const flashBrightness = darkenAmount + (flashIntensity * 2); // Add extra brightness for flash
        ctx.filter = `brightness(${flashBrightness})`;
    } else {
        // Normal pulsing effect
        ctx.filter = `brightness(${darkenAmount})`;
    }

    ctx.drawImage(img, screenX, screenY, tileSize, tileSize);

    ctx.restore();
    drawHealthBar(object, screenX, screenY);
}

export function drawDrop(drop, currentPlayer) { //Draw drop
    const currentRenderX = currentPlayer.renderPixelX !== undefined ? currentPlayer.renderPixelX : currentPlayer.pixelX;
    const currentRenderY = currentPlayer.renderPixelY !== undefined ? currentPlayer.renderPixelY : currentPlayer.pixelY;

    const relativeX = drop.pixelX - currentRenderX;
    const relativeY = drop.pixelY - currentRenderY;
    const dropSize = tileSize / 2;
    const halfDropSize = dropSize / 2;
    const screenX = Math.round(halfCanvasWidth - halfDropSize + relativeX);
    const screenY = Math.round(halfCanvasHeight - halfDropSize + relativeY);

    const img = itemImages[drop.name]
    ctx.drawImage(img, screenX, screenY, dropSize, dropSize)
}

export function isNearby(coord1, coord2) {
	const dx = Math.abs(coord1[0] - coord2[0]);
	const dy = Math.abs(coord1[1] - coord2[1]);
	return dx + dy <= 50;
}

function drawEquipmentSlots(x, y) {
    ctx.save();
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    setGameFont(17);
    for (let i = 0; i < equipmentSlots.length; i++) {
        const slot = equipmentSlots[i];
        const top = y + i * 98;
        ctx.fillStyle = "#29251e";
        ctx.fillRect(x, top, 80, 80);
        ctx.strokeStyle = "#ba9855";
        ctx.lineWidth = 2;
        ctx.strokeRect(x, top, 80, 80);
        if (!slot.shape) slot.shape = new Path2D(slot.icon);
        ctx.save();
        ctx.translate(x + 16, top + 16);
        ctx.scale(2, 2);
        ctx.fillStyle = "#89754e";
        ctx.fill(slot.shape);
        ctx.restore();
        ctx.fillStyle = "#ffe4a4";
        drawGameText(slot.label, x + 92, top + 40);
    }
    ctx.restore();
}

const panelWidth = 960;
const panelHeight = 600;

export function drawArmourTooltip(armour, hover) {
    const width = 210;
    const height = 76;
    const x = hover.x + width + 16 < canvas.width ? hover.x + 16 : hover.x - width - 16;
    const y = hover.y > height + 12 ? hover.y - height - 12 : hover.y + 12;
    ctx.save();
    ctx.fillStyle = "#10141c";
    ctx.fillRect(x, y, width, height);
    ctx.strokeStyle = "#ba9855";
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, width, height);
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    setGameFont(18);
    ctx.fillStyle = "#ffd76b";
    drawGameText(armour.name, x + 14, y + 23, width - 28);
    ctx.fillStyle = "#a6efae";
    drawGameText("+" + armour.maxHealth + " Max Health", x + 14, y + 52);
    ctx.restore();
}

export function drawCrafting({ tab, recipes, pending, message }, inventory, hover) {
    const left = halfCanvasWidth - panelWidth / 2;
    const top = halfCanvasHeight - panelHeight / 2;
    const buttons = [];
    ctx.save();
    ctx.fillStyle = "#171a21";
    ctx.fillRect(left, top, panelWidth, panelHeight);
    ctx.fillStyle = "#0c0e13";
    ctx.fillRect(left, top, panelWidth, 68);
    ctx.strokeStyle = "#626b7b";
    ctx.lineWidth = 2;
    ctx.strokeRect(left, top, panelWidth, panelHeight);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#ffd76b";
    setGameFont(28);
    drawGameText("Crafting", halfCanvasWidth, top + 35);

    function button(label, x, y, width, height) {
        buttons.push({ label, x, y, width, height });
        const active = tab === label;
        ctx.fillStyle = active ? "#494337" : "#2b3240";
        ctx.fillRect(x, y, width, height);
        ctx.fillStyle = active ? "#ffd76b" : "#d6dde8";
        if (active) ctx.fillRect(x, y + height - 4, width, 4);
        setGameFont(20);
        drawGameText(label, x + width / 2, y + height / 2);
    }

    button("X", left + panelWidth - 58, top + 12, 44, 44);
    const tabs = ["Weapons", "Armour", "Potions"];
    const tabWidth = (panelWidth - 48 - 12 * (tabs.length - 1)) / tabs.length;
    tabs.forEach((label, index) => button(label, left + 24 + index * (tabWidth + 12), top + 88, tabWidth, 52));
    ctx.fillStyle = "#222731";
    ctx.fillRect(left + 24, top + 156, panelWidth - 48, panelHeight - 180);
    setGameFont(20);
    if (tab === "Armour") {
        const wood = inventory.Wood?.itemAmount ?? 0;
        ctx.textAlign = "left";
        ctx.fillStyle = "#ffd76b";
        drawGameText("Wood available: " + wood, left + 48, top + 186);
        let hoveredRecipe;
        recipes.forEach((recipe, index) => {
            const y = top + 214 + index * 104;
            if (hover && hover.x >= left + 44 && hover.x < left + panelWidth - 44 &&
                hover.y >= y && hover.y < y + 92) {
                hoveredRecipe = recipe;
            }
            const enough = wood >= recipe.wood;
            ctx.fillStyle = "#303845";
            ctx.fillRect(left + 44, y, panelWidth - 88, 92);
            const icon = itemImages[recipe.name];
            if (icon?.naturalWidth) ctx.drawImage(icon, left + 60, y + 14, 64, 64);
            ctx.textAlign = "left";
            ctx.fillStyle = "#ffffff";
            drawGameText(recipe.name, left + 148, y + 46);
            ctx.fillStyle = enough ? "#d6dde8" : "#ff998d";
            drawGameText(recipe.wood + " Wood", left + 490, y + 46);

            const x = left + panelWidth - 226;
            const enabled = enough && !pending;
            if (enabled) buttons.push({ recipe: recipe.name, x, y: y + 20, width: 160, height: 52 });
            ctx.fillStyle = enabled ? "#37664e" : "#242a35";
            ctx.fillRect(x, y + 20, 160, 52);
            ctx.textAlign = "center";
            ctx.fillStyle = enabled ? "#deffdc" : "#949eac";
            drawGameText("Craft", x + 80, y + 46);
        });
        ctx.fillStyle = "#ffd76b";
        if (message) drawGameText(message, halfCanvasWidth, top + 548);
        if (hoveredRecipe) drawArmourTooltip(hoveredRecipe, hover);
    } else {
        ctx.fillStyle = "#d6dde8";
        drawGameText("No recipes available yet", halfCanvasWidth, top + 156 + (panelHeight - 180) / 2);
    }
    ctx.restore();
    return buttons;
}

export function drawInventory(inventory, title = "Inventory", slots, drag) {
    ctx.save();
    ctx.textBaseline = "alphabetic";
    const panelX = (canvas.width - panelWidth) / 2;
    const panelY = (canvas.height - panelHeight) / 2;

    // Draw main panel background
    ctx.fillStyle = "rgba(0, 0, 0, 0.8)";
    ctx.fillRect(panelX, panelY, panelWidth, panelHeight);

    // Draw panel border
    ctx.strokeStyle = "rgba(255, 255, 255, 0.4)";
    ctx.lineWidth = 3;
    ctx.strokeRect(panelX, panelY, panelWidth, panelHeight);

    // Draw title bar
    ctx.fillStyle = "rgba(0, 0, 0, 0.9)";
    ctx.fillRect(panelX, panelY, panelWidth, 50);
    ctx.strokeRect(panelX, panelY, panelWidth, 50);

    // Title text
    ctx.fillStyle = "#FFD700";
    setGameFont(28);
    ctx.textAlign = "center";
    drawGameText(title, panelX + panelWidth / 2, panelY + 35);

    const showEquipment = title === "Inventory";
    const items = Object.values(inventory).filter(item => item.itemAmount > 0);
    const itemSize = 80;
    const columns = 8;
    const startX = panelX + (showEquipment ? 224 : 40);
    const startY = panelY + (showEquipment ? 104 : 80);
    const rightPadding = showEquipment ? 24 : 40;
    const stepX = (panelX + panelWidth - rightPadding - itemSize - startX) / (columns - 1);
    const stepY = showEquipment ? 124 : 134;

    if (showEquipment) {
        ctx.fillStyle = "#171a21";
        ctx.fillRect(panelX + 1, panelY + 51, panelWidth - 2, panelHeight - 52);
        ctx.fillStyle = "#3f4550";
        ctx.fillRect(panelX + 202, panelY + 70, 2, 508);
        ctx.textAlign = "left";
        ctx.fillStyle = "#ffd76b";
        setGameFont(17);
        drawGameText("Equipment", panelX + 18, panelY + 86);
        drawGameText("Items", startX, panelY + 86);
        ctx.textAlign = "right";
        ctx.fillStyle = "#d6dde8";
        drawGameText(slots.filter(slot => slot.stack).length + " / " + slots.length, panelX + panelWidth - rightPadding, panelY + 86);
        drawEquipmentSlots(panelX + 18, startY);
    }

    const slotCount = showEquipment ? slots.length : items.length;
    for (let index = 0; index < slotCount; index++) {
        const slot = showEquipment ? slots[index] : null;
        const item = slot ? slot.stack : items[index];
        const x = startX + (index % columns) * stepX;
        const y = startY + Math.floor(index / columns) * stepY;
        if (slot) {
            slot.x = x;
            slot.y = y;
        }
        const hovered = drag?.active && drag.target === slot;
        ctx.fillStyle = showEquipment ? (item ? "#343c49" : "#222731") : "rgba(50, 50, 50, 0.6)";
        ctx.fillRect(x, y, itemSize, itemSize);
        ctx.strokeStyle = hovered ? "#ffd76b" : item ? "#8993a3" : "#454d5b";
        ctx.lineWidth = hovered ? 4 : 2;
        ctx.strokeRect(x, y, itemSize, itemSize);
        if (!item || (drag?.active && drag.source === slot)) continue;

        const img = itemImages[item.itemName];
        if (img?.complete && img.naturalWidth) {
            ctx.drawImage(img, x + 8, y + 8, itemSize - 16, itemSize - 16);
        }

        setGameFont(14);
        const badgeWidth = Math.max(26, ctx.measureText(item.itemAmount).width + 8);
        ctx.fillStyle = "rgba(0, 0, 0, 0.8)";
        ctx.fillRect(x + itemSize - badgeWidth - 2, y + itemSize - 22, badgeWidth, 20);
        ctx.fillStyle = "white";
        ctx.textAlign = "right";
        drawGameText(item.itemAmount, x + itemSize - 5, y + itemSize - 7);
        ctx.textAlign = "center";
        drawGameText(item.itemName, x + itemSize / 2, y + itemSize + 18, stepX - 5);

        item.xPosition = x;
        item.yPosition = y;
    }
    ctx.restore();
}

export function drawDraggedItem(item, { x, y }) {
    ctx.save();
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = "#343c49";
    ctx.fillRect(x - 40, y - 40, 80, 80);
    const img = itemImages[item.itemName];
    if (img?.complete && img.naturalWidth) ctx.drawImage(img, x - 32, y - 32, 64, 64);
    setGameFont(14);
    ctx.textAlign = "center";
    ctx.fillStyle = "white";
    drawGameText(item.itemName, x, y + 56);
    ctx.restore();
}

export function drawShopInventory(inventory, playerSpeed, playerDamage, playerMaxHealth, shopName = "Shop") {
    // Shop panel settings
    const panelWidth = 960;
    const panelHeight = 600;
    const panelX = (canvas.width - panelWidth) / 2;
    const panelY = (canvas.height - panelHeight) / 2;

    // Draw main panel background
    ctx.fillStyle = "rgba(0, 0, 0, 0.8)";
    ctx.fillRect(panelX, panelY, panelWidth, panelHeight);

    // Draw panel border
    ctx.strokeStyle = "rgba(255, 255, 255, 0.4)";
    ctx.lineWidth = 3;
    ctx.strokeRect(panelX, panelY, panelWidth, panelHeight);

    // Draw title bar
    ctx.fillStyle = "rgba(0, 0, 0, 0.9)";
    ctx.fillRect(panelX, panelY, panelWidth, 50);
    ctx.strokeRect(panelX, panelY, panelWidth, 50);

    // Title text
    ctx.fillStyle = "#FFD700";
    setGameFont(28);
    ctx.textAlign = "center";
    drawGameText(shopName, panelX + panelWidth / 2, panelY + 35);

    // Item grid settings - calculate to fit evenly
    const itemSize = 80;
    const itemsPerRow = 8;
    const gridPadding = 40; // Padding on left and right
    const totalGridWidth = panelWidth - (gridPadding * 2);
    const itemSpacing = (totalGridWidth - (itemsPerRow * itemSize)) / (itemsPerRow - 1);
    const startX = panelX + gridPadding;
    const startY = panelY + 80;
    const rowSpacing = 30; // Space for item name below

    let row = 0;
    let col = 0;

    for (const item in inventory) {
        const currentItem = inventory[item];
        const x = startX + col * (itemSize + itemSpacing);
        const y = startY + row * (itemSize + itemSpacing + rowSpacing);

        // Draw item slot background
        ctx.fillStyle = "rgba(50, 50, 50, 0.6)";
        ctx.fillRect(x, y, itemSize, itemSize);

        // Draw item slot border
        ctx.strokeStyle = "rgba(255, 255, 255, 0.3)";
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, itemSize, itemSize);

        // Draw item image
        const img = itemImages[currentItem.itemName];
        try {
            ctx.drawImage(img, x + 8, y + 8, itemSize - 16, itemSize - 16);
        } catch (error) {
        }

        // Draw price in bottom-right corner with gold background
        const isMaxed = (currentItem.itemName === "Speed Upgrade" && playerSpeed >= 10) ||
                        (currentItem.itemName === "Health Upgrade" && playerMaxHealth >= 1000) ||
                        (currentItem.itemName === "Sword Upgrade" && playerDamage >= 50);

        if (isMaxed) {
            const priceText = `No Stock`;
            setGameFont(14);
            const priceWidth = ctx.measureText(priceText).width + 8;

            ctx.fillStyle = "#ff8980"; // Red background for maxed
            ctx.fillRect(x + itemSize - priceWidth - 2, y + itemSize - 22, priceWidth + 2, 20);

            ctx.fillStyle = "black";
            ctx.textAlign = "right";
            ctx.fillText(priceText, x + itemSize - 4, y + itemSize - 6);
        } else {
            const priceText = `${currentItem.itemValue} G`;
            setGameFont(14);
            const priceWidth = ctx.measureText(priceText).width + 8;

            ctx.fillStyle = "rgba(218, 165, 32, 0.9)"; // Gold background
            ctx.fillRect(x + itemSize - priceWidth - 2, y + itemSize - 22, priceWidth + 2, 20);

            ctx.fillStyle = "black";
            ctx.textAlign = "right";
            ctx.fillText(priceText, x + itemSize - 4, y + itemSize - 6);
        }

        // Draw item name below slot
        ctx.fillStyle = "white";
        setGameFont(14);
        ctx.textAlign = "center";

        if (currentItem.itemName === "Speed Upgrade") {
            drawGameText(`+ Speed: ${playerSpeed}`, x + itemSize / 2, y + itemSize + 18, itemSize + itemSpacing - 6);
        } else if (currentItem.itemName === "Sword Upgrade") {
            drawGameText(`+ Damage: ${playerDamage}`, x + itemSize / 2, y + itemSize + 18, itemSize + itemSpacing - 6);
        } else if (currentItem.itemName === "Health Upgrade") {
            drawGameText(`+ Max Health: ${playerMaxHealth}`, x + itemSize / 2, y + itemSize + 18, itemSize + itemSpacing - 6);
        } else {
            drawGameText(currentItem.itemName, x + itemSize / 2, y + itemSize + 18, itemSize + itemSpacing - 6);
        }


        // Store position for click detection
        currentItem.xPosition = x;
        currentItem.yPosition = y;

        col++;
        if (col >= itemsPerRow) {
            col = 0;
            row++;
        }
    }
}

export function drawInteractionPrompt(prompt, isMobile) {
    const message = (isMobile ? "Tap E to " : "Press E to ") + prompt;
    ctx.save();
    setGameFont(26);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const width = Math.ceil(ctx.measureText(message).width) + 48;
    const left = Math.round((canvas.width - width) / 2);
    ctx.fillStyle = "rgba(0, 0, 0, 0.8)";
    ctx.fillRect(left, 20, width, 54);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.3)";
    ctx.lineWidth = 2;
    ctx.strokeRect(left, 20, width, 54);
    ctx.fillStyle = "#FFD700";
    drawGameText(message, canvas.width / 2, 47);
    ctx.restore();
}

export function drawHUD(player) {
    const padding = 20;
    const hudWidth = 350;
    const hudHeight = 140;
    const barWidth = 280;
    const barHeight = 30;

    // Draw semi-transparent dark background panel (top-left)
    ctx.fillStyle = "rgba(0, 0, 0, 0.7)";
    ctx.fillRect(padding, padding, hudWidth, hudHeight);

    // Draw border around panel
    ctx.strokeStyle = "rgba(255, 255, 255, 0.3)";
    ctx.lineWidth = 2;
    ctx.strokeRect(padding, padding, hudWidth, hudHeight);

    // Player name and level
    ctx.fillStyle = "#FFD700"; // Gold color
    setGameFont(24);
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    drawGameText(`${player.username} - Lv.${player.level}`, padding + 15, padding + 30);

    // Health bar background
    const healthBarX = padding + 15;
    const healthBarY = padding + 45;
    ctx.fillStyle = "rgba(50, 50, 50, 0.8)";
    ctx.fillRect(healthBarX, healthBarY, barWidth, barHeight);

    // Health bar fill
    const healthPercent = player.health / player.maxHealth;
    const healthColor = healthPercent > 0.5 ? "#4CAF50" : healthPercent > 0.25 ? "#FFA500" : "#F44336";
    ctx.fillStyle = healthColor;
    ctx.fillRect(healthBarX, healthBarY, barWidth * healthPercent, barHeight);

    // Health bar border
    ctx.strokeStyle = "rgba(255, 255, 255, 0.5)";
    ctx.lineWidth = 2;
    ctx.strokeRect(healthBarX, healthBarY, barWidth, barHeight);

    // Health text
    ctx.fillStyle = "white";
    setGameFont(16);
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    drawGameText(`HP: ${Math.floor(player.health)}/${player.maxHealth}`, healthBarX + barWidth / 2, healthBarY + 20);

    // Gold and coordinates
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    setGameFont(18);
    ctx.fillStyle = "#FFD700";
    drawGameText(`Gold: ${player.gold}`, padding + 15, padding + 100);

    ctx.fillStyle = "white";
    drawGameText(`X: ${player.mapX}`, padding + 15, padding + 120);
    drawGameText(`Y: ${player.mapY}`, padding + 90, padding + 120);
}

export function drawChatBox(messages, isTyping, currentMessage) {
    const chatWidth = 440;
    const chatHeight = 250;
    const chatX = 20;
    const inputBoxHeight = isTyping ? 40 : 0; // Account for input box if typing
    const chatY = canvas.height - chatHeight - inputBoxHeight - 40; // Move higher with more padding
    const lineHeight = 20;
    const messagePadding = 10;
    const maxMessages = 10;

    // Draw chat box background
    ctx.fillStyle = "rgba(0, 0, 0, 0.75)";
    ctx.fillRect(chatX, chatY, chatWidth, chatHeight);

    // Draw chat box border
    ctx.strokeStyle = "rgba(255, 255, 255, 0.4)";
    ctx.lineWidth = 2;
    ctx.strokeRect(chatX, chatY, chatWidth, chatHeight);

    // Draw title bar
    ctx.fillStyle = "rgba(0, 0, 0, 0.9)";
    ctx.fillRect(chatX, chatY, chatWidth, 30);
    ctx.strokeRect(chatX, chatY, chatWidth, 30);

    // Title text
    ctx.fillStyle = "#FFD700";
    setGameFont(18);
    ctx.textAlign = "left";
    drawGameText("Chat", chatX + 10, chatY + 20);

    // Draw X button in the top-right corner of the title bar
    const closeButtonSize = 24;
    const closeButtonX = chatX + chatWidth - closeButtonSize - 3;
    const closeButtonY = chatY + 3;

    // Draw close button background
    ctx.fillStyle = "rgba(220, 53, 69, 0.8)";
    ctx.fillRect(closeButtonX, closeButtonY, closeButtonSize, closeButtonSize);

    // Draw close button border
    ctx.strokeStyle = "rgba(255, 255, 255, 0.6)";
    ctx.lineWidth = 2;
    ctx.strokeRect(closeButtonX, closeButtonY, closeButtonSize, closeButtonSize);

    // Draw X
    ctx.strokeStyle = "white";
    ctx.lineWidth = 2;
    const padding = 6;
    ctx.beginPath();
    ctx.moveTo(closeButtonX + padding, closeButtonY + padding);
    ctx.lineTo(closeButtonX + closeButtonSize - padding, closeButtonY + closeButtonSize - padding);
    ctx.moveTo(closeButtonX + closeButtonSize - padding, closeButtonY + padding);
    ctx.lineTo(closeButtonX + padding, closeButtonY + closeButtonSize - padding);
    ctx.stroke();

    // Draw messages
    ctx.fillStyle = "white";
    setGameFont(14);
    const startY = chatY + 45;
    const displayMessages = messages.slice(-maxMessages);

    for (let i = 0; i < displayMessages.length; i++) {
        const msg = displayMessages[i];
        const y = startY + i * lineHeight;

        // Check if this is a system message
        if (msg.isSystem) {
            // System messages (join/leave) - render in yellow without username
            ctx.fillStyle = msg.color || "yellow";
            const maxMessageWidth = chatWidth - messagePadding * 2;
            let messageText = msg.text;
            if (ctx.measureText(messageText).width > maxMessageWidth) {
                while (ctx.measureText(messageText + "...").width > maxMessageWidth && messageText.length > 0) {
                    messageText = messageText.slice(0, -1);
                }
                messageText += "...";
            }
            drawGameText(messageText, chatX + messagePadding, y);
        } else {
            // Regular player messages
            // Draw username in color
            ctx.fillStyle = "#e4aaff";
            const usernameText = `${msg.username}: `;
            drawGameText(usernameText, chatX + messagePadding, y);

            // Draw message in white
            const usernameWidth = ctx.measureText(usernameText).width;
            ctx.fillStyle = "white";

            // Truncate message if too long
            const maxMessageWidth = chatWidth - messagePadding * 2 - usernameWidth;
            let messageText = msg.text;
            if (ctx.measureText(messageText).width > maxMessageWidth) {
                while (ctx.measureText(messageText + "...").width > maxMessageWidth && messageText.length > 0) {
                    messageText = messageText.slice(0, -1);
                }
                messageText += "...";
            }

            drawGameText(messageText, chatX + messagePadding + usernameWidth, y);
        }
    }

    // Draw typing indicator box if typing
    if (isTyping) {
        const inputBoxHeight = 35;
        const inputBoxY = chatY + chatHeight + 5;

        // Draw input box background
        ctx.fillStyle = "rgba(0, 0, 0, 0.8)";
        ctx.fillRect(chatX, inputBoxY, chatWidth, inputBoxHeight);

        // Draw input box border
        ctx.strokeStyle = "rgba(255, 255, 255, 0.5)";
        ctx.lineWidth = 2;
        ctx.strokeRect(chatX, inputBoxY, chatWidth, inputBoxHeight);

        // Draw current message being typed
        ctx.fillStyle = "white";
        setGameFont(14);
        ctx.textAlign = "left";

        // Add cursor animation
        const cursorVisible = Math.floor(Date.now() / 500) % 2 === 0;
        const displayText = currentMessage + (cursorVisible ? "|" : "");

        // Truncate if too long
        let finalText = displayText;
        const maxInputWidth = chatWidth - messagePadding * 2;
        if (ctx.measureText(finalText).width > maxInputWidth) {
            // Show end of message if it's too long
            while (ctx.measureText("..." + finalText).width > maxInputWidth && finalText.length > 0) {
                finalText = finalText.slice(1);
            }
            finalText = "..." + finalText;
        }

        drawGameText(finalText, chatX + messagePadding, inputBoxY + 22);
    }

    // Return close button bounds for click detection
    return {
        closeButtonX,
        closeButtonY,
        closeButtonSize
    };
}

export function drawMobileChatBox(messages, isTyping, currentMessage) {
    const chatWidth = 350; // Match HUD width
    const chatHeight = 200;
    const chatX = 20;
    const chatY = 270; // 15px below inventory button (175 + 80 + 15)
    const lineHeight = 20;
    const messagePadding = 10;
    const maxMessages = 8;

    // Draw chat box background
    ctx.fillStyle = "rgba(0, 0, 0, 0.75)";
    ctx.fillRect(chatX, chatY, chatWidth, chatHeight);

    // Draw chat box border
    ctx.strokeStyle = "rgba(255, 255, 255, 0.4)";
    ctx.lineWidth = 2;
    ctx.strokeRect(chatX, chatY, chatWidth, chatHeight);

    // Draw title bar
    ctx.fillStyle = "rgba(0, 0, 0, 0.9)";
    ctx.fillRect(chatX, chatY, chatWidth, 30);
    ctx.strokeRect(chatX, chatY, chatWidth, 30);

    // Title text
    ctx.fillStyle = "#FFD700";
    setGameFont(16);
    ctx.textAlign = "left";
    drawGameText("Chat", chatX + 10, chatY + 20);

    // Draw messages
    ctx.fillStyle = "white";
    setGameFont(13);
    const startY = chatY + 45;
    const displayMessages = messages.slice(-maxMessages);

    for (let i = 0; i < displayMessages.length; i++) {
        const msg = displayMessages[i];
        const y = startY + i * lineHeight;

        // Check if this is a system message
        if (msg.isSystem) {
            ctx.fillStyle = msg.color || "yellow";
            const maxMessageWidth = chatWidth - messagePadding * 2;
            let messageText = msg.text;
            if (ctx.measureText(messageText).width > maxMessageWidth) {
                while (ctx.measureText(messageText + "...").width > maxMessageWidth && messageText.length > 0) {
                    messageText = messageText.slice(0, -1);
                }
                messageText += "...";
            }
            drawGameText(messageText, chatX + messagePadding, y);
        } else {
            // Regular player messages
            ctx.fillStyle = "#e4aaff";
            const usernameText = `${msg.username}: `;
            drawGameText(usernameText, chatX + messagePadding, y);

            const usernameWidth = ctx.measureText(usernameText).width;
            ctx.fillStyle = "white";

            const maxMessageWidth = chatWidth - messagePadding * 2 - usernameWidth;
            let messageText = msg.text;
            if (ctx.measureText(messageText).width > maxMessageWidth) {
                while (ctx.measureText(messageText + "...").width > maxMessageWidth && messageText.length > 0) {
                    messageText = messageText.slice(0, -1);
                }
                messageText += "...";
            }

            drawGameText(messageText, chatX + messagePadding + usernameWidth, y);
        }
    }

    // Draw typing indicator box if typing
    if (isTyping) {
        const inputBoxHeight = 35;
        const inputBoxY = chatY + chatHeight + 5;

        // Draw input box background
        ctx.fillStyle = "rgba(0, 0, 0, 0.8)";
        ctx.fillRect(chatX, inputBoxY, chatWidth, inputBoxHeight);

        // Draw input box border
        ctx.strokeStyle = "rgba(100, 200, 100, 0.8)";
        ctx.lineWidth = 2;
        ctx.strokeRect(chatX, inputBoxY, chatWidth, inputBoxHeight);

        // Draw current message being typed
        ctx.fillStyle = "white";
        setGameFont(13);
        ctx.textAlign = "left";

        // Add cursor animation
        const cursorVisible = Math.floor(Date.now() / 500) % 2 === 0;
        const displayText = currentMessage + (cursorVisible ? "|" : "");

        // Truncate if too long
        let finalText = displayText;
        const maxInputWidth = chatWidth - messagePadding * 2;
        if (ctx.measureText(finalText).width > maxInputWidth) {
            while (ctx.measureText("..." + finalText).width > maxInputWidth && finalText.length > 0) {
                finalText = finalText.slice(1);
            }
            finalText = "..." + finalText;
        }

        drawGameText(finalText, chatX + messagePadding, inputBoxY + 22);
    }

    // Return chat box bounds for click detection
    return {
        chatX,
        chatY,
        chatWidth,
        chatHeight
    };
}

export function drawMobileKeyboard(isVisible) {
    if (!isVisible) return null;

    const scale = 3.5;
    const keyboardWidth = 350 * scale;
    const keyboardHeight = 180 * scale;
    const keyboardX = (canvas.width - keyboardWidth) / 2; // Center horizontally
    const keyboardY = canvas.height - keyboardHeight - 20;

    // Background
    ctx.fillStyle = "rgba(0, 0, 0, 0.95)";
    ctx.fillRect(keyboardX, keyboardY, keyboardWidth, keyboardHeight);

    // Border
    ctx.strokeStyle = "rgba(100, 200, 100, 0.8)";
    ctx.lineWidth = 2 * scale;
    ctx.strokeRect(keyboardX, keyboardY, keyboardWidth, keyboardHeight);

    const keys = [];
    const keyPadding = 3 * scale;
    const keyWidth = 30 * scale;
    const keyHeight = 35 * scale;

    // Row 1: Q W E R T Y U I O P
    const row1 = ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'];
    let startX = keyboardX + 10 * scale;
    let startY = keyboardY + 10 * scale;

    for (let i = 0; i < row1.length; i++) {
        const x = startX + i * (keyWidth + keyPadding);
        const y = startY;

        // Draw key background
        ctx.fillStyle = "rgba(60, 60, 60, 0.9)";
        ctx.fillRect(x, y, keyWidth, keyHeight);

        // Draw key border
        ctx.strokeStyle = "rgba(150, 150, 150, 0.5)";
        ctx.lineWidth = 1 * scale;
        ctx.strokeRect(x, y, keyWidth, keyHeight);

        // Draw letter
        ctx.fillStyle = "white";
        setGameFont(14 * scale);
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        drawGameText(row1[i], x + keyWidth / 2, y + keyHeight / 2);

        keys.push({ key: row1[i].toLowerCase(), x, y, width: keyWidth, height: keyHeight });
    }

    // Row 2: A S D F G H J K L
    const row2 = ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'];
    startX = keyboardX + 25 * scale;
    startY = keyboardY + 50 * scale;

    for (let i = 0; i < row2.length; i++) {
        const x = startX + i * (keyWidth + keyPadding);
        const y = startY;

        ctx.fillStyle = "rgba(60, 60, 60, 0.9)";
        ctx.fillRect(x, y, keyWidth, keyHeight);

        ctx.strokeStyle = "rgba(150, 150, 150, 0.5)";
        ctx.lineWidth = 1 * scale;
        ctx.strokeRect(x, y, keyWidth, keyHeight);

        ctx.fillStyle = "white";
        setGameFont(14 * scale);
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        drawGameText(row2[i], x + keyWidth / 2, y + keyHeight / 2);

        keys.push({ key: row2[i].toLowerCase(), x, y, width: keyWidth, height: keyHeight });
    }

    // Row 3: Z X C V B N M
    const row3 = ['Z', 'X', 'C', 'V', 'B', 'N', 'M'];
    startX = keyboardX + 40 * scale;
    startY = keyboardY + 90 * scale;

    for (let i = 0; i < row3.length; i++) {
        const x = startX + i * (keyWidth + keyPadding);
        const y = startY;

        ctx.fillStyle = "rgba(60, 60, 60, 0.9)";
        ctx.fillRect(x, y, keyWidth, keyHeight);

        ctx.strokeStyle = "rgba(150, 150, 150, 0.5)";
        ctx.lineWidth = 1 * scale;
        ctx.strokeRect(x, y, keyWidth, keyHeight);

        ctx.fillStyle = "white";
        setGameFont(14 * scale);
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        drawGameText(row3[i], x + keyWidth / 2, y + keyHeight / 2);

        keys.push({ key: row3[i].toLowerCase(), x, y, width: keyWidth, height: keyHeight });
    }

    // Row 4: Space, Backspace, Enter, Close
    startY = keyboardY + 130 * scale;

    // Space bar
    const spaceWidth = 150 * scale;
    const spaceX = keyboardX + 10 * scale;
    ctx.fillStyle = "rgba(60, 60, 60, 0.9)";
    ctx.fillRect(spaceX, startY, spaceWidth, keyHeight);
    ctx.strokeStyle = "rgba(150, 150, 150, 0.5)";
    ctx.lineWidth = 1 * scale;
    ctx.strokeRect(spaceX, startY, spaceWidth, keyHeight);
    ctx.fillStyle = "white";
    setGameFont(12 * scale);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    drawGameText("SPACE", spaceX + spaceWidth / 2, startY + keyHeight / 2);
    keys.push({ key: ' ', x: spaceX, y: startY, width: spaceWidth, height: keyHeight });

    // Backspace
    const backspaceWidth = 55 * scale;
    const backspaceX = spaceX + spaceWidth + keyPadding;
    ctx.fillStyle = "rgba(80, 60, 60, 0.9)";
    ctx.fillRect(backspaceX, startY, backspaceWidth, keyHeight);
    ctx.strokeRect(backspaceX, startY, backspaceWidth, keyHeight);
    ctx.fillStyle = "white";
    drawGameText("←", backspaceX + backspaceWidth / 2, startY + keyHeight / 2);
    keys.push({ key: 'Backspace', x: backspaceX, y: startY, width: backspaceWidth, height: keyHeight });

    // Enter
    const enterWidth = 55 * scale;
    const enterX = backspaceX + backspaceWidth + keyPadding;
    ctx.fillStyle = "rgba(60, 80, 60, 0.9)";
    ctx.fillRect(enterX, startY, enterWidth, keyHeight);
    ctx.strokeRect(enterX, startY, enterWidth, keyHeight);
    ctx.fillStyle = "white";
    drawGameText("ENTER", enterX + enterWidth / 2, startY + keyHeight / 2);
    keys.push({ key: 'Enter', x: enterX, y: startY, width: enterWidth, height: keyHeight });

    // Close button (bottom right of keyboard)
    const closeWidth = 55 * scale;
    const closeHeight = keyHeight;
    const closeX = keyboardX + keyboardWidth - closeWidth - 10 * scale;
    const closeY = startY;
    ctx.fillStyle = "rgba(150, 50, 50, 0.9)";
    ctx.fillRect(closeX, closeY, closeWidth, closeHeight);
    ctx.strokeStyle = "rgba(200, 100, 100, 0.8)";
    ctx.lineWidth = 1 * scale;
    ctx.strokeRect(closeX, closeY, closeWidth, closeHeight);
    ctx.fillStyle = "white";
    setGameFont(18 * scale);
    drawGameText("X", closeX + closeWidth / 2, closeY + closeHeight / 2);
    keys.push({ key: 'Close', x: closeX, y: closeY, width: closeWidth, height: closeHeight });

    return { keys, keyboardX, keyboardY, keyboardWidth, keyboardHeight };
}

export function drawChatToggleButton() {
    const buttonSize = 50;
    const buttonX = 20;
    const buttonY = canvas.height - buttonSize - 20;

    // Draw button background (matching HUD style)
    ctx.fillStyle = "rgba(0, 0, 0, 0.7)";
    ctx.fillRect(buttonX, buttonY, buttonSize, buttonSize);

    // Draw button border
    ctx.strokeStyle = "rgba(255, 255, 255, 0.3)";
    ctx.lineWidth = 2;
    ctx.strokeRect(buttonX, buttonY, buttonSize, buttonSize);

    // Draw three dots
    ctx.fillStyle = "#FFD700"; // Gold color like HUD
    const dotSize = 5;
    const dotSpacing = 12;
    const startX = buttonX + buttonSize / 2;
    const startY = buttonY + buttonSize / 2;

    // Draw three horizontal dots
    for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.arc(startX + (i * dotSpacing), startY, dotSize, 0, Math.PI * 2);
        ctx.fill();
    }

    // Return button bounds for click detection
    return {
        buttonX,
        buttonY,
        buttonSize
    };
}

export function getWorldTime(serverTime) {
    //One real second advances the clock by one game minute
    const minutes = (serverTime % (24 * 60 * 1000)) / 1000;
    const hour = minutes / 60;
    if (hour < 4.5 || hour >= 19.5) {
        return { minutes, stage: "Night", labelColor: "#a9ceff", night: 1, warmth: 0 };
    }
    if (hour >= 7.5 && hour < 16.5) {
        return { minutes, stage: "Day", labelColor: "#ffda68", night: 0, warmth: 0 };
    }

    //Run the sunset fade in reverse at sunrise
    const sunrise = hour < 7.5;
    const phase = sunrise ? 7.5 - hour : hour - 16.5;
    //Hold peak warmth for one game hour between fades
    const progress = phase <= 1 ? phase : Math.max(0, phase - 2);
    const fade = progress * progress * (3 - 2 * progress);
    const warmth = phase <= 1 ? fade : 1 - fade;
    const night = phase <= 1 ? 0 : fade;
    const stage = sunrise ? "Sunrise" : "Sunset";
    return { minutes, stage, labelColor: "#ffad72", night, warmth };
}

export function drawWorldLighting(worldTime) {
    const blue = worldTime.night * 0.52;
    const amber = worldTime.warmth * 0.26;
    const opacity = blue + amber;
    if (opacity === 0) return;

    //Blend the two tints into one canvas layer
    const warmFraction = amber / opacity;
    const red = Math.round(8 + 247 * warmFraction);
    const green = Math.round(18 + 102 * warmFraction);
    const blueChannel = Math.round(62 - 24 * warmFraction);
    ctx.save();
    ctx.resetTransform();
    ctx.fillStyle = "rgba(" + red + "," + green + "," + blueChannel + "," + opacity + ")";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.restore();
}

function drawWorldClock(worldTime, x, y, width) {
    const hour = Math.floor(worldTime.minutes / 60);
    const minute = Math.floor(worldTime.minutes % 60);
    const time = String(hour).padStart(2, "0") + ":" + String(minute).padStart(2, "0");

    ctx.save();
    ctx.fillStyle = "rgba(0, 0, 0, 0.82)";
    ctx.fillRect(x, y, width, 36);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.3)";
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, width, 36);
    ctx.textBaseline = "middle";
    setGameFont(18);
    ctx.textAlign = "left";
    ctx.fillStyle = "white";
    drawGameText(time, x + 14, y + 18);
    ctx.textAlign = "right";
    ctx.fillStyle = worldTime.labelColor;
    drawGameText(worldTime.stage, x + width - 14, y + 18);
    ctx.restore();
}

export function drawMinimap(player, mapImage, isVisible, isMobile, worldTime) {
    const hudPadding = 20; // Same padding as HUD

    if (!isVisible) {
        // Draw toggle button when minimap is closed (top right)
        const buttonSize = 50;
        const buttonX = canvas.width - buttonSize - hudPadding;
        const buttonY = hudPadding;

        // Draw button background (matching HUD style)
        ctx.fillStyle = "rgba(0, 0, 0, 0.7)";
        ctx.fillRect(buttonX, buttonY, buttonSize, buttonSize);

        // Draw button border
        ctx.strokeStyle = "rgba(255, 255, 255, 0.3)";
        ctx.lineWidth = 2;
        ctx.strokeRect(buttonX, buttonY, buttonSize, buttonSize);

        // Draw "M" for map
        ctx.fillStyle = "#FFD700";
        setGameFont(24);
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        drawGameText("M", buttonX + buttonSize / 2, buttonY + buttonSize / 2);

        // Reset text baseline to default
        ctx.textBaseline = "alphabetic";

        return {
            toggleButtonX: buttonX,
            toggleButtonY: buttonY,
            toggleButtonSize: buttonSize
        };
    }

    // Minimap dimensions (top right, aligned with HUD)
    const minimapWidth = 250;
    const minimapHeight = 175;
    const titleBarHeight = 30;
    const minimapX = canvas.width - minimapWidth - hudPadding;
    // Adjust minimapY so the top of the panel (including title bar) aligns with HUD
    const minimapY = hudPadding + titleBarHeight + 5; // +5 for the border offset

    // Draw minimap background (panel starts at hudPadding)
    ctx.fillStyle = "rgba(0, 0, 0, 0.7)";
    ctx.fillRect(minimapX - 5, hudPadding, minimapWidth + 10, minimapHeight + 40);

    // Draw minimap border
    ctx.strokeStyle = "rgba(255, 255, 255, 0.3)";
    ctx.lineWidth = 2;
    ctx.strokeRect(minimapX - 5, hudPadding, minimapWidth + 10, minimapHeight + 40);

    // Draw title bar
    ctx.fillStyle = "rgba(0, 0, 0, 0.9)";
    ctx.fillRect(minimapX - 5, hudPadding, minimapWidth + 10, titleBarHeight);

    // Title text
    ctx.fillStyle = "#FFD700";
    setGameFont(18);
    ctx.textAlign = "left";
    drawGameText("Map", minimapX, hudPadding + 20);

    // Draw close button (only on desktop)
    let closeButtonSize = 24;
    let closeButtonX = minimapX + minimapWidth - closeButtonSize + 5;
    let closeButtonY = hudPadding + 3;

    if (!isMobile) {
        ctx.fillStyle = "rgba(220, 53, 69, 0.8)";
        ctx.fillRect(closeButtonX, closeButtonY, closeButtonSize, closeButtonSize);

        ctx.strokeStyle = "rgba(255, 255, 255, 0.6)";
        ctx.lineWidth = 2;
        ctx.strokeRect(closeButtonX, closeButtonY, closeButtonSize, closeButtonSize);

        // Draw X
        ctx.strokeStyle = "white";
        ctx.lineWidth = 2;
        const padding = 6;
        ctx.beginPath();
        ctx.moveTo(closeButtonX + padding, closeButtonY + padding);
        ctx.lineTo(closeButtonX + closeButtonSize - padding, closeButtonY + closeButtonSize - padding);
        ctx.moveTo(closeButtonX + closeButtonSize - padding, closeButtonY + padding);
        ctx.lineTo(closeButtonX + padding, closeButtonY + closeButtonSize - padding);
        ctx.stroke();
    } else {
        // On mobile, set close button coords to invalid so they can't be clicked
        closeButtonX = -100;
        closeButtonY = -100;
        closeButtonSize = 0;
    }

    // Draw map image
    if (mapImage && mapImage.complete) {
        ctx.drawImage(mapImage, minimapX, minimapY, minimapWidth, minimapHeight);
    }

    // Calculate player position on minimap
    // Map is 2500x1750 tiles, image is 500x350 pixels, minimap is 250x175
    const mapTilesWidth = 2500;
    const mapTilesHeight = 1750;

    const playerMinimapX = minimapX + (player.mapX / mapTilesWidth) * minimapWidth;
    const playerMinimapY = minimapY + (player.mapY / mapTilesHeight) * minimapHeight;

    // Draw player indicator (pulsing dot)
    const time = Date.now() / 1000;
    const pulseSize = 3 + Math.sin(time * 4) * 1.5;

    // Outer glow
    ctx.fillStyle = "rgba(255, 215, 0, 0.4)";
    ctx.beginPath();
    ctx.arc(playerMinimapX, playerMinimapY, pulseSize + 3, 0, Math.PI * 2);
    ctx.fill();

    // Player dot
    ctx.fillStyle = "#FFD700";
    ctx.beginPath();
    ctx.arc(playerMinimapX, playerMinimapY, pulseSize, 0, Math.PI * 2);
    ctx.fill();

    // Draw border around player dot
    ctx.strokeStyle = "rgba(0, 0, 0, 0.8)";
    ctx.lineWidth = 1;
    ctx.stroke();

    drawWorldClock(worldTime, minimapX - 5, minimapY + minimapHeight + 5, minimapWidth + 10);

    return {
        closeButtonX,
        closeButtonY,
        closeButtonSize
    };
}

export function ensurePlayerDefaults(player) {
    if (!player.action) player.action = "idle";
    if (!player.direction) player.direction = "down";
    if (!player.frameIndex) player.frameIndex = 0;
    if (!player.frameTimer) player.frameTimer = 0;
}

export function drawPickupNotifications(notifications) {
    const currentTime = Date.now();
    const notificationDuration = 3000; // Show for 3 seconds
    const fadeOutStart = 2000; // Start fading after 2 seconds
    const startX = canvas.width - 250; // Right side
    const notificationHeight = 40;
    const notificationSpacing = 10;
    const bottomMargin = 20;

    // Filter out expired notifications
    const activeNotifications = notifications.filter(notif =>
        currentTime - notif.timestamp < notificationDuration
    );

    // Draw notifications from bottom to top, with newest at the bottom
    activeNotifications.forEach((notif, index) => {
        const age = currentTime - notif.timestamp;
        // Calculate position from bottom up, reverse index so newest is at bottom
        const reverseIndex = activeNotifications.length - 1 - index;
        const y = canvas.height - bottomMargin - (reverseIndex + 1) * (notificationHeight + notificationSpacing);

        // Calculate opacity for fade out effect
        let opacity = 1;
        if (age > fadeOutStart) {
            opacity = 1 - ((age - fadeOutStart) / (notificationDuration - fadeOutStart));
        }

        // Determine background color based on item type
        let backgroundColor;
        if (notif.itemName === "Gold") {
            backgroundColor = `rgba(218, 165, 32, ${opacity * 0.85})`; // Golden color
        } else if (notif.itemName === "Health") {
            backgroundColor = `rgba(220, 20, 60, ${opacity * 0.85})`; // Red color
        } else {
            backgroundColor = `rgba(0, 150, 0, ${opacity * 0.85})`; // Green for other items
        }

        // Draw notification background
        ctx.fillStyle = backgroundColor;
        ctx.fillRect(startX, y, 230, notificationHeight);

        // Draw border
        ctx.strokeStyle = `rgba(255, 255, 255, ${opacity * 0.6})`;
        ctx.lineWidth = 2;
        ctx.strokeRect(startX, y, 230, notificationHeight);

        // Draw text
        ctx.save();
        ctx.globalAlpha = opacity;
        ctx.fillStyle = "white";
        setGameFont(18);
        ctx.textAlign = "left";
        drawGameText(`+ ${notif.amount} ${notif.itemName}`, startX + 10, y + 25, 210);
        ctx.restore();
    });

    // Remove expired notifications from the array
    while (notifications.length > 0 && currentTime - notifications[0].timestamp >= notificationDuration) {
        notifications.shift();
    }
}