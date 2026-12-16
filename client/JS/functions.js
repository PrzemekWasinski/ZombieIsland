import { bodySheet, hairSheet } from "./appearance.js";
import { drawMenuFrame, drawPanel, drawSlot, drawButton, drawClose } from "./ui.js";
import { armourLayers, tileImages, objectImages, playerImages, getEquipmentImage, getWeaponImage, slotImages, itemImages, boatSprite } from "./images.js";

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const tileSize = 64; //Tile size in pixels

const halfCanvasWidth = canvas.width / 2; //Half canvas width
const halfCanvasHeight = canvas.height / 2; //Half canvas height
const halfTileSize = tileSize / 2; //Half tile size

export function setGameFont(size, weight = "bold") {
    ctx.font = weight + " " + size + "px PixelOperator, monospace";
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

function drawWorldMap(player, mapImage, minimapX, minimapY, minimapWidth, minimapHeight) {
    // Draw map image
    if (mapImage && mapImage.naturalWidth) {
        ctx.drawImage(mapImage, minimapX, minimapY, minimapWidth, minimapHeight);
    }

    // Calculate player position on minimap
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

}

const bindings = [
    ["W A S D", "Move"],
    ["Space / Click", "Attack"],
    ["F", "Interact"],
    ["E", "Inventory"],
    ["Click item", "Use, buy or sell"],
    ["Drag item", "Move or equip"],
    ["T", "Open chat"],
    ["Enter", "Send message"],
    ["Esc", "Menu or cancel"]
];

export function drawPauseMenu(player, mapImage, worldTime, loggingOut) {
    const left = Math.round(halfCanvasWidth - 780);
    const top = Math.round(halfCanvasHeight - 434);
    const side = left + 1056;
    const width = 472;
    ctx.save();
    ctx.fillStyle = "rgba(10, 8, 16, 0.74)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    drawMenuFrame(left, top, 1560, 868);
    ctx.textBaseline = "middle";
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffe192";
    setGameFont(32);
    drawGameText("World Map", halfCanvasWidth, top + 32);

    drawPanel(left + 26, top + 76, 1016, 716);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(left + 34, top + 84);
    ctx.scale(2, 2);
    ctx.beginPath();
    ctx.rect(0, 0, 500, 350);
    ctx.clip();
    drawWorldMap(player, mapImage, 0, 0, 500, 350);
    ctx.restore();

    drawButton(left + 34, top + 802, 664, 36, "disabled");
    ctx.fillStyle = "#ffd700";
    ctx.fillRect(left + 50, top + 814, 12, 12);
    ctx.textAlign = "left";
    setGameFont(21);
    drawGameText("You are here", left + 74, top + 820);
    ctx.fillStyle = "#fff0cb";
    drawGameText("X " + player.mapX + "    Y " + player.mapY, left + 374, top + 820);
    drawWorldClock(worldTime, left + 710, top + 802, 324);

    drawPanel(side, top + 76, width, 614);
    drawButton(side, top + 76, width, 54, "active");
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffe192";
    setGameFont(26);
    drawGameText("Controls", side + width / 2, top + 103);
    setGameFont(22);
    bindings.forEach(([key, action], i) => {
        const y = top + 167 + i * 60;
        drawButton(side + 18, y - 22, 184, 44);
        ctx.textAlign = "center";
        ctx.fillStyle = "#ffe192";
        drawGameText(key, side + 110, y, 166);
        ctx.textAlign = "left";
        ctx.fillStyle = "#fff0cb";
        drawGameText(action, side + 222, y, 232);
    });

    function button(y, label, style) {
        drawButton(side, y, width, 60, style);
        ctx.textAlign = "center";
        ctx.fillStyle = "white";
        setGameFont(26);
        drawGameText(label, side + width / 2, y + 30);
        return { x: side, y, width, height: 60 };
    }
    const resume = button(top + 706, "Resume", "craft");
    const logout = button(top + 778, loggingOut ? "Logging out..." : "Log out", "close");
    ctx.restore();
    return { resume, logout };
}

const hitFlashDuration = 150;
const flashCanvas = document.createElement("canvas");
flashCanvas.width = 128;
flashCanvas.height = 128;
const flashContext = flashCanvas.getContext("2d");

function drawCombatSprite(entity, image, sourceX, sourceY, size, x, y, target = ctx) {
    const elapsed = performance.now() - entity.lastHitTime;
    if (entity.lastHitTime === undefined || elapsed >= hitFlashDuration) {
        target.drawImage(image, sourceX, sourceY, size, size, x, y, size, size);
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
    target.drawImage(flashCanvas, 0, 0, size, size, x, y, size, size);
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

const spawnTrees = Object.keys(objectImages).filter(name => {
    const path = objectImages[name];
    return path.includes("/forest/trees/") || path.includes("/plains/trees/");
});

function spawnTreeAt(x, y) {
    //Use world coordinates so each tree stays the same for everyone
    const seed = Math.imul(x, 73856093) ^ Math.imul(y, 19349663);
    const index = (seed ^ (seed >>> 16)) >>> 0;
    return spawnTrees[index % spawnTrees.length];
}

const waterFrames = 8;
const waterFrameMs = 250 / 0.6;
let waves;

const wakeLifetime = 540;

export function updatePlayerMotion(player, now, deltaTime) {
    const x = player.pixelX;
    const y = player.pixelY;
    const motion = player.motion;
    const dx = x - player.renderPixelX;
    const dy = y - player.renderPixelY;
    if (!motion || motion.inBoat !== player.inBoat || player.knockbackFacing ||
        Math.hypot(dx, dy) > tileSize || deltaTime >= 0.1) {
        player.renderPixelX = x;
        player.renderPixelY = y;
        player.motion = { x, y, inBoat: player.inBoat, stride: 0, walking: false };
        if (player.inBoat) player.boatMotion = { lastX: x, lastY: y, wake: [], bob: 0 };
        else delete player.boatMotion;
        return;
    }

    //Smooth server steps while keeping the actual position unchanged
    const response = player.inBoat ? 42 : 55;
    const blend = 1 - Math.exp(-response * deltaTime);
    motion.x += (x - motion.x) * blend;
    motion.y += (y - motion.y) * blend;
    const stepX = (motion.x - player.renderPixelX) * blend;
    const stepY = (motion.y - player.renderPixelY) * blend;
    player.renderPixelX += stepX;
    player.renderPixelY += stepY;
    if (player.inBoat) {
        updateBoatMotion(player, now);
        return;
    }

    //One walk cycle covers two tiles
    const distance = Math.hypot(stepX, stepY);
    if (distance > 16 * deltaTime) {
        motion.stride = (motion.stride + distance / (2 * tileSize)) % 1;
        motion.walking = true;
        motion.lastStep = now;
    } else if (motion.walking && now - motion.lastStep > 45) {
        //Keep the stride through brief gaps between server updates
        motion.walking = false;
        motion.stride = 0;
    }
}

function updateBoatMotion(player, now) {
    const motion = player.boatMotion;
    motion.bob = Math.round(1.4 * Math.sin(now * 0.003));

    //Space the foam by distance so it follows turns at any frame rate
    const wake = motion.wake;
    while (wake.length && now - wake[0].time >= wakeLifetime) wake.shift();
    const dx = player.renderPixelX - motion.lastX;
    const dy = player.renderPixelY - motion.lastY;
    const distance = Math.hypot(dx, dy);
    if (distance < 6) return;
    const ux = dx / distance;
    const uy = dy / distance;
    for (let step = 6; step <= distance; step += 6) {
        motion.lastX += ux * 6;
        motion.lastY += uy * 6;
        wake.push({ x: motion.lastX, y: motion.lastY + 7, ux, uy, time: now });
    }
}

function drawWake(wake, origin, now) {
    ctx.save();
    for (const point of wake) {
        const age = (now - point.time) / wakeLifetime;
        const spread = 8 + 20 * age;
        const x = origin.x + point.x - point.ux * 8;
        const y = origin.y + point.y - point.uy * 8;
        ctx.globalAlpha = 0.8 * (1 - age);
        ctx.fillStyle = "#a9ecff";
        for (const side of [-1, 1]) {
            const px = Math.round(x - point.uy * spread * side);
            const py = Math.round(y + point.ux * spread * side);
            ctx.fillRect(px - 2, py, 5, 2);
            ctx.fillRect(px, py - 1, 2, 1);
        }
        ctx.globalAlpha *= 0.4;
        ctx.fillRect(Math.round(x) - 2, Math.round(y), 4, 2);
    }
    ctx.restore();
}

export function drawMap(currentPlayer, currentTime, players) {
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
    const TREE_TILE_A = 98;
    const TREE_TILE_B = 99;
    const SELL_SHOP = 1000;
    const POTION_SHOP = 1002;
    const CRAFTING_STATION = 1003;
    const CUSTOMISATION_STATION = 1004;
    const SMELTING_STATION = 1005;
    const FLOOR_TILE = 3;

    const shopTypes = {
        [SELL_SHOP]: "Sell Shop",
        [POTION_SHOP]: "Potion Shop"
    };

    //Only draw tiles inside the zoomed camera
    const camera = ctx.getTransform();
    //Scroll one tile per loop beneath the shoreline
    const water = tileImages[WATER];
    if (!waves && water?.naturalWidth) waves = ctx.createPattern(water, "repeat");
    if (waves) {
        const frame = (currentTime / waterFrameMs) % waterFrames;
        const shift = Math.round(frame * tileSize / waterFrames);
        waves.setTransform(new DOMMatrix().translate(origin.x - shift, origin.y));
        ctx.save();
        ctx.fillStyle = waves;
        ctx.fillRect(-camera.e / camera.a, -camera.f / camera.d, canvas.width / camera.a, canvas.height / camera.d);
        ctx.restore();
    }

    for (const id in players) {
        const wake = players[id].boatMotion?.wake;
        if (wake?.length) drawWake(wake, origin, currentTime);
    }

    const firstX = Math.max(0, Math.floor((-camera.e / camera.a - left) / tileSize));
    const firstY = Math.max(0, Math.floor((-camera.f / camera.d - top) / tileSize));
    const lastX = Math.ceil(((canvas.width - camera.e) / camera.a - left) / tileSize);
    const lastY = Math.ceil(((canvas.height - camera.f) / camera.d - top) / tileSize);
    for (let y = firstY; y < Math.min(lastY, map.length); y++) {
        for (let x = firstX; x < Math.min(lastX, map[y].length); x++) {
            const tileValue = map[y][x];

            const screenX = left + x * tileSize;
            const screenY = top + y * tileSize;

            if (tileValue === WATER) continue;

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

            if (tileValue === CRAFTING_STATION || tileValue === CUSTOMISATION_STATION || tileValue === SMELTING_STATION) {
                ctx.fillStyle = "#ff0000";
                if (tileValue === CUSTOMISATION_STATION) ctx.fillStyle = "#0000ff";
                if (tileValue === SMELTING_STATION) ctx.fillStyle = "#ff8a16";
                ctx.fillRect(screenX, screenY, tileSize, tileSize);
                continue;
            }

            //Draw trees and shops
            const isTree = tileValue === TREE_TILE_A || tileValue === TREE_TILE_B;
            const objectName = isTree
                ? spawnTreeAt(currentPlayer.mapX + x - centerTileX, currentPlayer.mapY + y - centerTileY)
                : shopTypes[tileValue];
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
const typingIndicators = [];

export function drawPlayerNames() {
    if (!playerNames.length && !typingIndicators.length) return;
    ctx.save();
    ctx.fillStyle = "white";
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    setGameFont(18);
    for (const name of playerNames) {
        drawGameText(name.text, name.x, name.y);
    }
    for (const { x, y } of typingIndicators) {
        ctx.fillStyle = "#160f16";
        ctx.fillRect(x - 17, y - 10, 34, 17);
        ctx.fillRect(x - 3, y + 7, 6, 3);
        ctx.fillStyle = "#ffe4a4";
        for (let i = 0; i < 3; i++) {
            const bounce = Math.round(Math.sin(performance.now() / 150 - i) * 2);
            ctx.fillRect(x - 11 + i * 9, y - 4 - bounce, 5, 5);
        }
    }
    typingIndicators.length = 0;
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

const armourPalettes = new WeakMap();

function iconPalette(icon) {
    if (!icon?.naturalWidth || icon.dataset.placeholder) return null;
    if (armourPalettes.has(icon)) return armourPalettes.get(icon);

    const canvas = document.createElement("canvas");
    canvas.width = icon.naturalWidth;
    canvas.height = icon.naturalHeight;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(icon, 0, 0);
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    const palette = [];
    for (let i = 0; i < pixels.length; i += 4) {
        if (pixels[i + 3] < 200) continue;
        const [r, g, b] = pixels.subarray(i, i + 3);
        palette.push({ r, g, b, light: 0.3 * r + 0.6 * g + 0.1 * b });
    }
    //Keep repeated colours so the main fabric matches the dominant shades
    palette.sort((a, b) => a.light - b.light);
    armourPalettes.set(icon, palette);
    return palette;
}

function tintClothing(layer, hex, icon) {
    const palette = iconPalette(icon);
    const { width, height } = layer.canvas;
    const pixels = layer.getImageData(0, 0, width, height);
    const data = pixels.data;
    const colour = parseInt(hex.slice(1), 16);
    const red = colour >> 16;
    const green = (colour >> 8) & 255;
    const blue = colour & 255;
    let darkest = 255;
    let lightest = 0;

    //Find the shade range without counting transparent pixels
    for (let i = 0; i < data.length; i += 4) {
        if (!data[i + 3]) continue;
        const shade = (data[i] + data[i + 1] + data[i + 2]) / 3;
        darkest = Math.min(darkest, shade);
        lightest = Math.max(lightest, shade);
    }

    //Match shadows and highlights to the equipped piece
    for (let i = 0; i < data.length; i += 4) {
        if (!data[i + 3]) continue;
        const shade = (data[i] + data[i + 1] + data[i + 2]) / 3;
        const amount = lightest === darkest ? 1 : Math.sqrt((shade - darkest) / (lightest - darkest));
        if (palette?.length) {
            const shadeIndex = Math.round((0.05 + amount * 0.86) * (palette.length - 1));
            const pixel = palette[shadeIndex];
            data[i] = pixel.r;
            data[i + 1] = pixel.g;
            data[i + 2] = pixel.b;
            continue;
        }
        data[i] = red * amount;
        data[i + 1] = green * amount;
        data[i + 2] = blue * amount;
    }
    layer.putImageData(pixels, 0, 0);
}

function swordSheet(image, hex) {
    if (!hex) return image;
    if (!clothingSheets.has(image)) clothingSheets.set(image, new Map());
    const sheets = clothingSheets.get(image);
    if (!sheets.has(hex)) {
        const sheet = document.createElement("canvas");
        sheet.width = image.naturalWidth;
        sheet.height = image.naturalHeight;
        const layer = sheet.getContext("2d");
        layer.drawImage(image, 0, 0);
        tintClothing(layer, hex);
        sheets.set(hex, sheet);
    }
    return sheets.get(hex);
}

function getClothingSheet(image, slot, action, style) {
    if (image.naturalWidth !== tileSize) return image;
    if (!clothingSheets.has(image)) clothingSheets.set(image, new Map());
    const sheets = clothingSheets.get(image);
    const key = slot + action + style?.name;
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
    if (style) tintClothing(layer, style.hex, itemImages[style.name]);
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

//Hand position and tool angle for each swing frame
const toolPoses = {
    attack: [
        [[26, 40, 180], [24, 36, 195], [25, 31, -105], [38, 37, 105], [44, 36, 45], [44, 32, 0], [38, 38, 75], [32, 42, 90]],
        [[32, 38, 195], [28, 34, -105], [30, 28, -75], [24, 38, 180], [18, 32, 225], [20, 30, -90], [24, 36, -105], [26, 38, 195]],
        [[30, 38, 90], [26, 36, 195], [21, 32, -105], [37, 37, 105], [46, 32, 45], [44, 30, 0], [40, 36, 15], [38, 40, 75]],
        [[38, 38, 90], [38, 36, 15], [37, 37, 75], [32, 28, -75], [20, 34, -135], [22, 36, 180], [26, 32, -105], [32, 26, -90]],
    ],
    walk_attack: [
        [[24, 36, 195], [38, 37, 105], [44, 36, 45], [44, 32, 0], [38, 38, 75], [32, 42, 90]],
        [[30, 28, -75], [24, 38, 180], [18, 32, 225], [20, 30, -90], [24, 36, -105], [28, 38, 195]],
        [[24, 33, -105], [37, 37, 105], [46, 32, 45], [44, 30, 0], [40, 36, 15], [26, 36, 195]],
        [[37, 37, 75], [32, 26, -75], [20, 34, -135], [22, 36, 180], [26, 32, -105], [32, 26, -90]],
    ]
};

function drawTool(player, row, x, y, target) {
    const pose = toolPoses[player.action]?.[row]?.[player.frameIndex];
    const icon = itemImages[player.armour?.tool];
    if (!pose || !icon?.naturalWidth) return;
    const [handX, handY, degrees] = pose;
    target.save();
    target.translate(x + handX, y + handY);
    target.rotate(degrees * Math.PI / 180);
    target.drawImage(icon, -3, -9, 12, 12);
    target.restore();
}

function drawEquipment(player, sourceX, sourceY, screenX, screenY, target = ctx) {
    const row = sourceY / tileSize;
    const offset = headOffsets[player.action]?.[row]?.[player.frameIndex];
    const headX = screenX + (offset?.[0] ?? 0);
    const headY = screenY + (offset?.[1] ?? 0);

    const layers = row === 3 ? northEquipmentLayers : equipmentLayers;
    for (const slot of layers) {
        if (slot === "head") {
            if (player.action === "attack" || player.action === "walk_attack") {
                const head = getHeadSheet();
                if (head) drawCombatSprite(player, bodySheet(head, player.appearance), 0, sourceY, tileSize, headX, headY, target);
            }
            continue;
        }
        if (slot === "hair") {
            const hair = hairSheet(player.appearance, player.previewStyle);
            if (hair) drawCombatSprite(player, hair, 0, sourceY, tileSize, headX, headY, target);
            continue;
        }
        if (slot === "weapon" && player.activeSlot === "tool") {
            drawTool(player, row, screenX, screenY, target);
            continue;
        }
        if (slot === "weapon" && !player.armour?.weapon) continue;
        const style = player.equipmentStyles?.[slot];
        const path = armourLayers[slot] && style ? armourLayers[slot] : player.equipment?.[slot];
        if (!path) continue;
        if (slot === "weapon") {
            const weapon = getWeaponImage(path, player.action);
            if (weapon?.complete && weapon.naturalWidth) {
                drawCombatSprite(player, swordSheet(weapon, style?.hex), sourceX, sourceY, tileSize, screenX, screenY, target);
            }
            continue;
        }
        const image = getEquipmentImage(path);
        if (!image.complete || !image.naturalWidth) continue;

        const sheet = getClothingSheet(image, slot, player.action, style);
        const frameX = sheet.width >= sourceX + tileSize ? sourceX : 0;
        drawCombatSprite(player, sheet, frameX, sourceY, tileSize, screenX, screenY, target);
    }
}

export function drawAppearancePreview(canvas, appearance, row, equipmentStyles, previewStyle) {
    const target = canvas.getContext("2d");
    target.clearRect(0, 0, canvas.width, canvas.height);
    const idle = playerImages.idle[0];
    if (!idle.naturalWidth) return;
    const x = (canvas.width - tileSize) / 2;
    const y = (canvas.height - tileSize) / 2 + (canvas.width < 30 ? 5 : 0);
    const sourceY = row * tileSize;
    target.drawImage(bodySheet(idle, appearance), 0, sourceY, tileSize, tileSize, x, y, tileSize, tileSize);
    drawEquipment({ appearance, equipmentStyles, previewStyle, frameIndex: 0, action: "idle" }, 0, sourceY, x, y, target);
}

export function drawPlayer(player, isCurrentPlayer, currentPlayer, sprite) { //Draw player
    if (player.knockbackFacing) {
        player = { ...player, action: "idle", direction: player.knockbackFacing, frameIndex: 0 };
        sprite = playerImages.idle;
    } else if (player.action === "attack" && player.swingAction === "walk_attack") {
        player = { ...player, action: "walk_attack" };
        sprite = playerImages.walk_attack;
    } else if (player.motion && (player.action === "walk" || player.action === "idle")) {
        const action = player.motion.walking ? "walk" : "idle";
        if (action !== player.action) {
            player = { ...player, action };
            sprite = playerImages[action];
        }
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

    //The player and boat share the same direction rows
    const direction = player.direction.split("-")[0];
    const row = { down: 0, left: 1, right: 2, up: 3 }[direction] ?? 0;
    const sourceY = row * tileSize;
    if (player.inBoat) {
        screenY += player.boatMotion?.bob ?? 0;
        const boat = boatSprite.image;
        if (boat?.naturalWidth) {
            ctx.drawImage(boat, 0, sourceY, tileSize, tileSize, screenX, screenY, tileSize, tileSize);
        }
    }

    const spritePath = sprite[0];
    if (!spritePath.complete || !spritePath.naturalHeight) return;
    const sourceX = player.frameIndex * tileSize;
    drawCombatSprite(player, bodySheet(spritePath, player.appearance), sourceX, sourceY, tileSize, screenX, screenY);
    drawEquipment(player, sourceX, sourceY, screenX, screenY);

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

    if (player.isTyping) {
        typingIndicators.push({ x: screenX + halfTileSize, y: screenY - 41 - space });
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

const smallPlants = new Set();
for (const [name, path] of Object.entries(objectImages)) {
    if (path.includes("/flower/") || path.includes("/mushroom/")) smallPlants.add(name);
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

    const size = smallPlants.has(object.name) ? tileSize / 3 : tileSize;
    const inset = (tileSize - size) / 2;
    ctx.drawImage(img, screenX + inset, screenY + inset, size, size);

    ctx.restore();
    drawHealthBar(object, screenX, screenY - inset);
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

function drawGearIcon(slot, x, y, dragging = false) {
    const empty = !slot.stack || dragging;
    const icon = empty ? slotImages[slot.placeholder] : itemImages[slot.stack.itemName];
    if (icon?.naturalWidth) {
        ctx.save();
        if (empty) ctx.globalAlpha *= 0.55;
        ctx.drawImage(icon, x + 8, y + 8, 64, 64);
        ctx.restore();
    }
}

function drawItemStack(item, x, y) {
    const itemSize = 80;
    const img = itemImages[item.itemName];
    if (img?.complete && img.naturalWidth) {
        ctx.drawImage(img, x + 8, y + 8, itemSize - 16, itemSize - 16);
    }

    setGameFont(14);
    const badgeWidth = Math.min(itemSize - 4, Math.max(26, ctx.measureText(item.itemAmount).width + 8));
    ctx.fillStyle = "rgba(0, 0, 0, 0.8)";
    ctx.fillRect(x + itemSize - badgeWidth - 2, y + itemSize - 22, badgeWidth, 20);
    ctx.fillStyle = "white";
    ctx.textAlign = "right";
    drawGameText(item.itemAmount, x + itemSize - 5, y + itemSize - 7, badgeWidth - 6);
}

const hotbarCount = 4;

export function createHotbar(gear, slots) {
    const width = 580;
    const x = Math.round(halfCanvasWidth - width / 2);
    const y = canvas.height - 124;
    const equipment = gear.filter(slot => slot.layer === "weapon" || slot.layer === "tool");
    const cells = [...equipment, ...slots.slice(0, hotbarCount)].map((slot, index) => ({
        slot, x: x + 14 + index * 90 + (slot.equipped ? 0 : 22), y: y + 12
    }));
    return { x, y, width, height: 104, cells };
}

export function drawHotbar(bar, activeSlot) {
    ctx.save();
    ctx.textBaseline = "alphabetic";
    drawPanel(bar.x, bar.y, bar.width, bar.height);
    ctx.fillStyle = "#c28536";
    ctx.fillRect(bar.x + 204, bar.y + 16, 2, 72);
    for (const { slot, x, y } of bar.cells) {
        const selected = slot.equipped && slot.stack && slot.layer === activeSlot;
        drawSlot(x, y, slot.stack, selected, slot.equipped, !slot.equipped);
        if (selected) {
            ctx.fillStyle = "#ffe192";
            ctx.fillRect(x + 22, y - 5, 36, 5);
        }
        if (slot.equipped) drawGearIcon(slot, x, y);
        else if (slot.stack) drawItemStack(slot.stack, x, y);
    }
    ctx.restore();
}

function drawEquipmentSlots(x, y, equipmentSlots, drag) {
    ctx.save();
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    setGameFont(17);
    for (let i = 0; i < equipmentSlots.length; i++) {
        const slot = equipmentSlots[i];
        const top = y + i * 98;
        slot.x = x;
        slot.y = top;
        drawSlot(x, top, slot.stack, drag?.active && drag.target === slot, true);
        const dragging = drag?.active && drag.source === slot;
        drawGearIcon(slot, x, top, dragging);
        ctx.fillStyle = "#ffe4a4";
        drawGameText(slot.label, x + 92, top + 40);
    }
    ctx.restore();
}

const panelWidth = 960;
const panelHeight = 600;

function itemStat(item) {
    if (item.pickaxe) return item.miningPower + " mining damage";
    if (item.slot === "weapon" && !item.damage) return "Base attack damage";
    if (item.slot === "tool") return "Equip in the tool slot";
    if (item.maxHealth) return "+" + item.maxHealth + " Max Health";
    if (item.damage) return "+" + item.damage + " Damage";
    if (item.healthRestore) return "Restores " + item.healthRestore + " HP";
    return item.description;
}

export function drawItemTooltip(item, hover) {
    const width = 268;
    const height = 76;
    const x = hover.x + width + 16 < canvas.width ? hover.x + 16 : hover.x - width - 16;
    const y = hover.y > height + 12 ? hover.y - height - 12 : hover.y + 12;
    ctx.save();
    drawPanel(x, y, width, height);
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    setGameFont(18);
    ctx.fillStyle = "#ffd76b";
    drawGameText(item.name, x + 14, y + 23, width - 28);
    ctx.fillStyle = "#a6efae";
    drawGameText(itemStat(item) ?? "Crafting material", x + 14, y + 52, width - 28);
    ctx.restore();
}

export function recipeList(count, smelting) {
    const height = smelting ? 404 : 300;
    return {
        x: halfCanvasWidth - panelWidth / 2 + 24,
        y: halfCanvasHeight - panelHeight / 2 + (smelting ? 126 : 214),
        width: panelWidth - 48,
        height,
        maxScroll: Math.max(0, count * 104 - 12 - height)
    };
}

export function drawCrafting({ tab, smelting, scroll = 0, shop, currency, recipes, pending, message }, inventory, hover) {
    const left = halfCanvasWidth - panelWidth / 2;
    const top = halfCanvasHeight - panelHeight / 2;
    const buttons = [];
    ctx.save();
    drawMenuFrame(left, top, panelWidth, panelHeight, shop ? "potion" : "forge");
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#ffd76b";
    setGameFont(28);
    const title = shop ? shop.name : smelting ? "Smelting" : "Crafting";
    drawGameText(title, halfCanvasWidth, top + 32);
    if (shop) drawShopBalance(currency, inventory[currency]?.itemAmount ?? 0, left + panelWidth - 222, top + 16);

    function button(label, x, y, width, height) {
        buttons.push({ label, x, y, width, height });
        const active = tab === label;
        if (label === "X") {
            drawClose(x, y, width);
            return;
        }
        drawButton(x, y, width, height, active ? "active" : "normal");
        ctx.fillStyle = active ? "#ffdf84" : "#fff2d7";
        setGameFont(20);
        drawGameText(label, x + width / 2, y + height / 2);
    }

    button("X", left + panelWidth - 58, top + 12, 44, 44);
    if (!smelting) {
        const tabs = Object.keys(recipes);
        const tabWidth = (panelWidth - 48 - 12 * (tabs.length - 1)) / tabs.length;
        tabs.forEach((label, index) => button(label, left + 24 + index * (tabWidth + 12), top + 88, tabWidth, 52));
    }
    const header = top + (smelting ? 68 : 156);
    ctx.fillStyle = "#1c151b";
    ctx.fillRect(left + 24, header, panelWidth - 48, top + panelHeight - 24 - header);
    setGameFont(20);
    if (shop && tab === "Buy") {
        drawShopInventory(shop.inventory, left, top, currency, buttons);
    } else if (recipes[tab]?.length) {
        ctx.textAlign = "left";
        ctx.fillStyle = "#ffd76b";
        drawGameText(shop ? "Potions" : smelting ? "Ingots" : tab, left + 48, header + 30);
        drawGameText("Materials (owned / required)", left + 365, header + 30, 272);
        const list = recipeList(recipes[tab].length, smelting);
        ctx.save();
        ctx.beginPath();
        ctx.rect(list.x, list.y, list.width, list.height);
        ctx.clip();
        let hoveredRecipe;
        recipes[tab].forEach((entry, index) => {
            const y = header + 58 + index * 104 - scroll;
            if (y + 92 <= list.y || y >= list.y + list.height) return;
            if (entry.slot && hover && hover.x >= left + 44 && hover.x < left + 360 &&
                hover.y >= list.y && hover.y < list.y + list.height && hover.y >= y && hover.y < y + 92) {
                hoveredRecipe = entry;
            }
            const materials = Object.entries(entry.recipe);
            const enough = materials.every(([name, cost]) => (inventory[name]?.itemAmount ?? 0) >= cost);
            drawButton(left + 44, y, panelWidth - 88, 92, "disabled");
            const icon = itemImages[entry.name];
            if (icon?.naturalWidth) ctx.drawImage(icon, left + 60, y + 14, 64, 64);
            ctx.textAlign = "left";
            ctx.fillStyle = "#ffffff";
            const stat = itemStat(entry);
            drawGameText(entry.name, left + 138, y + (stat ? 33 : 46), 215);
            if (stat) {
                setGameFont(16);
                ctx.fillStyle = "#a6efae";
                drawGameText(stat, left + 138, y + 61, 215);
            }
            const lineHeight = Math.min(26, 80 / materials.length);
            setGameFont(Math.min(19, lineHeight - 2));
            materials.forEach(([name, cost], row) => {
                const owned = inventory[name]?.itemAmount ?? 0;
                const offset = (row - (materials.length - 1) / 2) * lineHeight;
                ctx.fillStyle = owned >= cost ? "#d6dde8" : "#ff998d";
                drawGameText(name + "  " + owned + " / " + cost, left + 365, y + 46 + offset, 260);
            });
            setGameFont(20);

            const enabled = enough && !pending;
            const action = smelting ? "Smelt" : "Craft";
            function actionButton(x, width, max) {
                const start = Math.max(y + 20, list.y);
                const end = Math.min(y + 72, list.y + list.height);
                if (enabled && end > start) buttons.push({ recipe: entry.name, max, x, y: start, width, height: end - start });
                drawButton(x, y + 20, width, 52, enabled ? "craft" : "disabled");
                ctx.textAlign = "center";
                ctx.fillStyle = enabled ? "#deffdc" : "#949eac";
                drawGameText(max ? action + " Max" : action, x + width / 2, y + 46, width - 16);
            }
            actionButton(left + 638, 104, false);
            actionButton(left + 752, 144, true);
        });
        ctx.restore();
        if (list.maxScroll) {
            const x = list.x + list.width - 15;
            const thumb = Math.round(list.height ** 2 / (list.height + list.maxScroll));
            const offset = Math.round(scroll / list.maxScroll * (list.height - thumb));
            ctx.fillStyle = "#443336";
            ctx.fillRect(x, list.y, 10, list.height);
            ctx.fillStyle = "#d59c54";
            ctx.fillRect(x, list.y + offset, 10, thumb);
        }
        ctx.textAlign = "center";
        ctx.fillStyle = "#ffd76b";
        if (message) drawGameText(message, halfCanvasWidth, top + 552);
        if (hoveredRecipe) drawItemTooltip(hoveredRecipe, hover);
    } else {
        ctx.fillStyle = "#d6dde8";
        drawGameText("No recipes available yet", halfCanvasWidth, top + 156 + (panelHeight - 180) / 2);
    }
    ctx.restore();
    return buttons;
}

function drawShopBalance(currency, amount, x, y) {
    ctx.save();
    drawButton(x, y, 148, 36, "disabled");
    const coin = itemImages[currency];
    if (coin?.naturalWidth) ctx.drawImage(coin, x + 10, y + 4, 28, 28);
    ctx.fillStyle = "#ffdf84";
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    setGameFont(19);
    drawGameText(amount + " " + currency, x + 136, y + 18, 96);
    ctx.restore();
}

export function menuCloseButton() {
    return { x: halfCanvasWidth + panelWidth / 2 - 62, y: halfCanvasHeight - panelHeight / 2 + 10, size: 40 };
}

function drawMenuClose() {
    const { x, y, size } = menuCloseButton();
    drawClose(x, y, size);
}

export function drawInventory(inventory, title = "Inventory", slots, drag, gear, currency) {
    ctx.save();
    ctx.textBaseline = "alphabetic";
    const panelX = (canvas.width - panelWidth) / 2;
    const panelY = (canvas.height - panelHeight) / 2;

    drawMenuFrame(panelX, panelY, panelWidth, panelHeight);
    // Title text
    ctx.fillStyle = "#FFD700";
    setGameFont(28);
    ctx.textAlign = "center";
    drawGameText(title, panelX + panelWidth / 2, panelY + 40);

    drawMenuClose();
    const showEquipment = title === "Inventory";
    if (!showEquipment) drawShopBalance(currency, inventory[currency]?.itemAmount ?? 0, panelX + panelWidth - 222, panelY + 10);
    const items = Object.values(inventory).filter(item => item.itemAmount > 0 && (showEquipment || item.itemName !== currency));
    const itemSize = 80;
    const columns = 8;
    const startX = panelX + (showEquipment ? 224 : 40);
    const startY = panelY + (showEquipment ? 104 : 80);
    const rightPadding = showEquipment ? 24 : 40;
    const stepX = (panelX + panelWidth - rightPadding - itemSize - startX) / (columns - 1);
    const stepY = showEquipment ? 124 : 134;

    if (showEquipment) {
        ctx.fillStyle = "#835538";
        ctx.fillRect(panelX + 202, panelY + 70, 2, 508);
        ctx.textAlign = "left";
        ctx.fillStyle = "#ffd76b";
        setGameFont(17);
        drawGameText("Equipment", panelX + 18, panelY + 86);
        drawGameText("Items", startX, panelY + 86);
        ctx.textAlign = "right";
        ctx.fillStyle = "#d6dde8";
        drawGameText(slots.filter(slot => slot.stack).length + " / " + slots.length, panelX + panelWidth - rightPadding, panelY + 86);
        drawEquipmentSlots(panelX + 18, startY, gear, drag);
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
        drawSlot(x, y, item, hovered, false, showEquipment && index < hotbarCount);
        if (!item || (drag?.active && drag.source === slot)) continue;

        drawItemStack(item, x, y);
        ctx.textAlign = "center";
        drawGameText(item.itemName, x + itemSize / 2, y + itemSize + 18, stepX - 5);

        item.xPosition = x;
        item.yPosition = y;
    }
    ctx.restore();
}

export function drawDraggedItem(item, { x, y }) {
    const img = itemImages[item.itemName];
    if (img?.complete && img.naturalWidth) ctx.drawImage(img, x - 32, y - 32, 64, 64);
}

function drawShopInventory(products, left, top, currency, buttons) {
    const entries = Object.values(products);
    const width = (panelWidth - 88) / entries.length;
    entries.forEach((product, index) => {
        const center = Math.round(left + 44 + width * (index + 0.5));
        const y = top + 218;
        drawSlot(center - 40, y, true, false);
        const icon = itemImages[product.itemName];
        if (icon?.naturalWidth) ctx.drawImage(icon, center - 32, y + 8, 64, 64);
        ctx.textAlign = "center";
        ctx.fillStyle = "#fff0cb";
        drawGameText(product.itemName, center, y + 112, width - 16);
        ctx.fillStyle = "#ffd76b";
        drawGameText(product.itemValue + " " + currency, center, y + 150);
        drawButton(center - 90, y + 194, 180, 52, "craft");
        ctx.fillStyle = "#deffdc";
        drawGameText("Buy", center, y + 220);
        buttons.push({ purchase: product.itemName, x: center - 40, y, width: 80, height: 80 });
        buttons.push({ purchase: product.itemName, x: center - 90, y: y + 194, width: 180, height: 52 });
    });
}

export function drawInteractionPrompt(prompt, isMobile) {
    const message = (isMobile ? "Tap F to " : "Press F to ") + prompt;
    ctx.save();
    setGameFont(26);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const width = Math.ceil(ctx.measureText(message).width) + 48;
    const left = Math.round((canvas.width - width) / 2);
    drawPanel(left, 20, width, 54);
    ctx.fillStyle = "#FFD700";
    drawGameText(message, canvas.width / 2, 47);
    ctx.restore();
}

export function drawHUD(player) {
    const padding = 20;
    const hudWidth = 270;
    const hudHeight = 82;
    const barWidth = hudWidth - 30;
    const barHeight = 26;

    drawPanel(padding, padding, hudWidth, hudHeight);
    // Player name and level
    ctx.fillStyle = "#FFD700"; // Gold color
    setGameFont(24);
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    drawGameText(`${player.username} - Lv.${player.level}`, padding + 15, padding + 31, barWidth);

    //Health bar
    const healthBarX = padding + 15;
    const healthBarY = padding + 41;
    const healthPercent = Math.max(0, Math.min(1, player.health / player.maxHealth));
    const filled = Math.round((barWidth - 6) * healthPercent);
    ctx.fillStyle = "#160f16";
    ctx.fillRect(healthBarX, healthBarY, barWidth, barHeight);
    ctx.fillStyle = healthPercent > 0.5 ? "#438451" : healthPercent > 0.25 ? "#cc7029" : "#b43633";
    ctx.fillRect(healthBarX + 3, healthBarY + 3, filled, barHeight - 6);
    ctx.fillStyle = "rgba(255,247,187,0.4)";
    ctx.fillRect(healthBarX + 3, healthBarY + 3, filled, 5);
    ctx.fillStyle = "rgba(32,11,25,0.35)";
    ctx.fillRect(healthBarX + 3, healthBarY + barHeight - 8, filled, 5);

    // Health text
    ctx.fillStyle = "white";
    setGameFont(16);
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    drawGameText(`HP: ${Math.floor(player.health)}/${player.maxHealth}`, healthBarX + barWidth / 2, healthBarY + 18);

    let y = padding + hudHeight + 6;
    for (const [effect, expiry] of Object.entries(player.effects ?? {})) {
        const seconds = Math.ceil((expiry - Date.now()) / 1000);
        if (seconds <= 0) continue;
        drawButton(padding, y, hudWidth, 30, "disabled");
        ctx.fillStyle = "#a6efae";
        drawGameText(effect.toUpperCase() + "  " + seconds + "s", padding + hudWidth / 2, y + 20);
        y += 32;
    }
}

function drawChatInput(x, y, width, height, message) {
    ctx.save();
    drawButton(x, y, width, height, "disabled");
    setGameFont(16, "normal");
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "white";
    const limit = width - 32;
    const offset = Math.max(0, ctx.measureText(message).width - limit);
    ctx.beginPath();
    ctx.rect(x + 12, y, limit + 4, height);
    ctx.clip();
    ctx.fillText(message, x + 12 - offset, y + height / 2);
    if (Date.now() % 1000 < 500) {
        ctx.fillStyle = "#ffdf84";
        ctx.fillRect(x + 14 + Math.min(limit, ctx.measureText(message).width), y + 9, 2, 16);
    }
    ctx.restore();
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

    drawPanel(chatX, chatY, chatWidth, chatHeight, "rgba(29,21,25,0.92)");
    drawButton(chatX, chatY, chatWidth, 30, "active");
    ctx.textBaseline = "alphabetic";
    // Title text
    ctx.fillStyle = "#FFD700";
    setGameFont(18);
    ctx.textAlign = "left";
    drawGameText("Chat", chatX + 26, chatY + 20);

    // Draw X button in the top-right corner of the title bar
    const closeButtonSize = 24;
    const closeButtonX = chatX + chatWidth - closeButtonSize - 3;
    const closeButtonY = chatY + 3;

    drawClose(closeButtonX, closeButtonY, closeButtonSize);
    // Draw messages
    ctx.fillStyle = "white";
    setGameFont(14, "normal");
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
            ctx.fillText(messageText, chatX + messagePadding, y);
        } else {
            // Regular player messages
            // Draw username in color
            ctx.fillStyle = "#e4aaff";
            const usernameText = `${msg.username}: `;
            ctx.fillText(usernameText, chatX + messagePadding, y);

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

            ctx.fillText(messageText, chatX + messagePadding + usernameWidth, y);
        }
    }

    // Draw typing indicator box if typing
    if (isTyping) {
        const inputBoxHeight = 35;
        const inputBoxY = chatY + chatHeight + 5;

        drawChatInput(chatX, inputBoxY, chatWidth, inputBoxHeight, currentMessage);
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
    const chatY = 212;
    const lineHeight = 20;
    const messagePadding = 10;
    const maxMessages = 8;

    drawPanel(chatX, chatY, chatWidth, chatHeight, "rgba(29,21,25,0.92)");
    drawButton(chatX, chatY, chatWidth, 30, "active");
    ctx.textBaseline = "alphabetic";
    // Title text
    ctx.fillStyle = "#FFD700";
    setGameFont(16);
    ctx.textAlign = "left";
    drawGameText("Chat", chatX + 26, chatY + 20);

    // Draw messages
    ctx.fillStyle = "white";
    setGameFont(13, "normal");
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
            ctx.fillText(messageText, chatX + messagePadding, y);
        } else {
            // Regular player messages
            ctx.fillStyle = "#e4aaff";
            const usernameText = `${msg.username}: `;
            ctx.fillText(usernameText, chatX + messagePadding, y);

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

            ctx.fillText(messageText, chatX + messagePadding + usernameWidth, y);
        }
    }

    // Draw typing indicator box if typing
    if (isTyping) {
        const inputBoxHeight = 35;
        const inputBoxY = chatY + chatHeight + 5;

        drawChatInput(chatX, inputBoxY, chatWidth, inputBoxHeight, currentMessage);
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

    drawButton(buttonX, buttonY, buttonSize, buttonSize);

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
    drawButton(x, y, width, 36, "disabled");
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

        drawButton(buttonX, buttonY, buttonSize, buttonSize);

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

    drawPanel(minimapX - 8, hudPadding, minimapWidth + 16, minimapHeight + 44);
    drawButton(minimapX - 8, hudPadding, minimapWidth + 16, titleBarHeight, "active");
    ctx.textBaseline = "alphabetic";
    // Title text
    ctx.fillStyle = "#FFD700";
    setGameFont(18);
    ctx.textAlign = "left";
    drawGameText("Map", minimapX + 20, hudPadding + 20);

    // Draw close button (only on desktop)
    let closeButtonSize = 24;
    let closeButtonX = minimapX + minimapWidth - closeButtonSize + 5;
    let closeButtonY = hudPadding + 3;

    if (!isMobile) {
        drawClose(closeButtonX, closeButtonY, closeButtonSize);
    } else {
        // On mobile, set close button coords to invalid so they can't be clicked
        closeButtonX = -100;
        closeButtonY = -100;
        closeButtonSize = 0;
    }

    drawWorldMap(player, mapImage, minimapX, minimapY, minimapWidth, minimapHeight);

    const infoX = minimapX - 8;
    const infoY = minimapY + minimapHeight + 7;
    const infoWidth = minimapWidth + 16;
    ctx.save();
    drawButton(infoX, infoY, infoWidth, 32, "disabled");
    ctx.textBaseline = "middle";
    setGameFont(18);
    ctx.fillStyle = "#ffe4a4";
    ctx.textAlign = "left";
    drawGameText("X: " + player.mapX, infoX + 14, infoY + 16);
    ctx.textAlign = "right";
    drawGameText("Y: " + player.mapY, infoX + infoWidth - 14, infoY + 16);
    ctx.restore();
    drawWorldClock(worldTime, infoX, infoY + 32, infoWidth);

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
            backgroundColor = "rgba(218, 165, 32, " + opacity * 0.85 + ")";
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
