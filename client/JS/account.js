import { createUI } from "./ui.js";

for (const panel of document.querySelectorAll(".account-panel")) {
    const frame = document.createElement("canvas");
    frame.setAttribute("aria-hidden", "true");
    panel.prepend(frame);
    const ui = createUI(frame.getContext("2d"));
    const observer = new ResizeObserver(() => {
        if (!panel.offsetWidth) return;
        frame.width = panel.offsetWidth;
        frame.height = panel.offsetHeight;
        ui.drawMenuFrame(0, 0, frame.width, frame.height);
    });
    observer.observe(panel);
}

const island = document.getElementById("island");
const ctx = island.getContext("2d");
const sprites = {};

function load(name, path) {
    const image = new Image();
    image.src = "./assets/" + path + ".png";
    sprites[name] = image;
    return image.decode();
}

function drawIsland() {
    const scale = Math.max(1, Math.min(innerWidth / 940, innerHeight / 530));
    island.width = Math.round(innerWidth / scale);
    island.height = Math.round(innerHeight / scale);
    ctx.imageSmoothingEnabled = false;
    const width = island.width;
    const height = island.height;
    const shore = Math.floor(height * 0.72);
    const rows = Math.max(3, Math.ceil((shore - 180) / 68));
    ctx.fillStyle = "#357ac4";
    ctx.fillRect(0, 0, width, height);
    for (let x = 0; x < width; x += 64) {
        for (let y = shore; y < height; y += 64) ctx.drawImage(sprites.water, x, y, 64, 64);
        for (let y = shore - 64; y > -64; y -= 64) ctx.drawImage(sprites.grass, x, y, 64, 64);
        ctx.drawImage(sprites.edge, x, shore, 64, 64);
    }

    function plant(n, x, y, size) {
        ctx.drawImage(sprites["tree" + n], x - size / 2, y - size, size, size);
    }
    for (let row = 0; row < rows; row++) {
        for (let i = 0; i < width / 90 + 1; i++) {
            const x = i * 90 + (row % 2) * 44;
            const y = row * 68 + 36 + (i * 23 % 41);
            plant(1 + (i * 3 + row) % 5, x, y, 132);
        }
    }
    for (const side of [1, -1]) {
        const centre = side === 1 ? width * 0.15 : width * 0.85;
        const ground = shore - 50;
        plant(3, centre - side * 120, ground - 48, 154);
        plant(2, centre + side * 113, ground - 55, 144);
        plant(side === 1 ? 1 : 4, centre + 38, ground - 64, 158);
        plant(side === 1 ? 5 : 3, centre - 36, ground - 5, 166);
        ctx.drawImage(side === 1 ? sprites.boulder : sprites.rock, centre + 28, ground - 43, 66, 66);
        ctx.drawImage(sprites.flower, centre - 22, ground + 24, 24, 24);
        plant(4, centre + side * 140, shore + 14, 154);
        plant(1, centre - side * 138, shore + 28, 168);
        for (let i = 0; i < 5; i++) {
            const offset = [-84, -61, 48, 72, 91][i];
            ctx.drawImage(i % 2 ? sprites.flower : sprites.mushroom, centre + side * offset, ground + i * 9 % 38, 24, 24);
        }
    }
    ctx.fillStyle = "rgba(19,16,37,0.28)";
    ctx.fillRect(0, 0, width, height);
}

const scenery = [
    load("grass", "map/Forest/center"),
    load("edge", "map/Forest/b-flat"),
    load("water", "map/Water/water"),
    load("boulder", "biomes/forest/rocks/forest-rock-2"),
    load("rock", "biomes/forest/rocks/forest-rock-3"),
    load("flower", "biomes/forest/flower/forest-flower-1"),
    load("mushroom", "biomes/forest/mushroom/forest-mushroom-1")
];
for (let i = 1; i <= 5; i++) scenery.push(load("tree" + i, "biomes/forest/trees/forest-tree-" + i));
Promise.all(scenery).then(() => {
    drawIsland();
    window.addEventListener("resize", () => {
        if (island.offsetWidth) drawIsland();
    });
});

