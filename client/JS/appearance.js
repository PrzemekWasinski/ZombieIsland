import { hairstyles } from "./images.js";

export const defaultAppearance = {
    style: 0,
    skin: "#E1B26E",
    eyes: "#3F6AD4",
    hair: "#302E32"
};

const skinShades = new Map([
    [0x552d24, 0.29],
    [0x795048, 0.46],
    [0xa46f59, 0.65],
    [0xbe865f, 0.81],
    [0xe1b26e, 1],
    [0xf6ca74, 1.25]
]);
const eyeShades = new Map([[0x3f6ad4, 1], [0x374a8f, 0.62]]);
const originals = new WeakMap();
const tinted = new WeakMap();

function channels(hex) {
    const colour = parseInt(hex.slice(1), 16);
    return [colour >> 16, (colour >> 8) & 255, colour & 255];
}

//Read the original palette once per sprite sheet
function sourcePixels(image) {
    if (originals.has(image)) return originals.get(image);
    const canvas = document.createElement("canvas");
    canvas.width = image.width;
    canvas.height = image.height;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(image, 0, 0);
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    originals.set(image, data);
    return data;
}

function colourSheet(image, appearance, isHair) {
    if (!tinted.has(appearance)) tinted.set(appearance, new Map());
    const cache = tinted.get(appearance);
    if (cache.has(image)) return cache.get(image);

    const sheet = document.createElement("canvas");
    sheet.width = image.width;
    sheet.height = image.height;
    const ctx = sheet.getContext("2d");
    const pixels = ctx.createImageData(sheet.width, sheet.height);
    const data = pixels.data;
    data.set(sourcePixels(image));
    const skin = channels(appearance.skin);
    const eyes = channels(appearance.eyes);
    const hair = channels(appearance.hair);

    for (let i = 0; i < data.length; i += 4) {
        if (!data[i + 3]) continue;
        let colour;
        let shade;
        if (isHair) {
            const light = (data[i] + data[i + 1] + data[i + 2]) / 3;
            if (!light) continue;
            colour = hair;
            shade = light <= 32 ? Math.sqrt(light / 32) : 1 + (light - 32) / 170;
        } else {
            const key = (data[i] << 16) | (data[i + 1] << 8) | data[i + 2];
            if (eyeShades.has(key)) {
                if (appearance.eyes === defaultAppearance.eyes) continue;
                colour = eyes;
                shade = eyeShades.get(key);
            } else {
                if (!skinShades.has(key) || appearance.skin === defaultAppearance.skin) continue;
                colour = skin;
                shade = skinShades.get(key);
            }
        }
        for (let channel = 0; channel < 3; channel++) {
            const value = colour[channel];
            data[i + channel] = shade <= 1 ? value * shade : value + (255 - value) * (shade - 1);
        }
    }
    ctx.putImageData(pixels, 0, 0);
    cache.set(image, sheet);
    return sheet;
}

export function bodySheet(image, appearance) {
    if (!appearance || (appearance.skin === defaultAppearance.skin && appearance.eyes === defaultAppearance.eyes)) return image;
    return colourSheet(image, appearance, false);
}

export function hairSheet(appearance, style = appearance?.style) {
    const image = hairstyles[style];
    if (!image?.naturalWidth) return null;
    return colourSheet(image, appearance, true);
}
