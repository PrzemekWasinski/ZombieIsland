import { defaultAppearance } from "./appearance.js";
import { hairstyles } from "./images.js";
import { drawAppearancePreview } from "./functions.js";

function hexFromHSV(hue, saturation, value) {
    const channels = [5, 3, 1].map(offset => {
        const k = (offset + hue / 60) % 6;
        const intensity = value * (1 - saturation * Math.max(0, Math.min(k, 4 - k, 1)));
        return Math.round(intensity * 255).toString(16).padStart(2, "0");
    });
    return "#" + channels.join("").toUpperCase();
}

function colourPicker(key, label, onChange) {
    const field = document.createElement("div");
    field.className = "custom-picker";
    field.innerHTML = `
        <label for="hex-${key}"><i></i>${label}</label>
        <div class="palette"><span></span></div>
        <input type="range" min="0" max="360" aria-label="${label} hue">
        <input type="text" maxlength="7" spellcheck="false" id="hex-${key}" aria-label="${label} hex code">
    `;
    document.getElementById("colour-pickers").append(field);
    const panel = field.querySelector(".palette");
    const cursor = panel.querySelector("span");
    const hue = field.querySelector("input[type=range]");
    const hex = field.querySelector("input[type=text]");
    const swatch = field.querySelector("i");
    let saturation = 0;
    let value = 0;

    function paint(colour) {
        panel.style.setProperty("--hue", "hsl(" + hue.value + ",100%,50%)");
        cursor.style.left = saturation * 100 + "%";
        cursor.style.top = (1 - value) * 100 + "%";
        swatch.style.background = colour;
        hex.setAttribute("aria-invalid", "false");
    }

    function setColour(colour) {
        const [r, g, b] = colour.slice(1).match(/../g).map(pair => parseInt(pair, 16));
        const max = Math.max(r, g, b);
        const delta = max - Math.min(r, g, b);
        value = max / 255;
        saturation = max ? delta / max : 0;
        if (delta) {
            let sector;
            if (max === r) sector = (g - b) / delta;
            else if (max === g) sector = 2 + (b - r) / delta;
            else sector = 4 + (r - g) / delta;
            hue.value = Math.round((sector * 60 + 360) % 360);
        }
        hex.value = colour;
        paint(colour);
    }

    function selectColour() {
        const colour = hexFromHSV(Number(hue.value), saturation, value);
        hex.value = colour;
        paint(colour);
        onChange(key, colour);
    }

    function selectPoint(event) {
        const box = panel.getBoundingClientRect();
        saturation = Math.min(1, Math.max(0, (event.clientX - box.left) / box.width));
        value = 1 - Math.min(1, Math.max(0, (event.clientY - box.top) / box.height));
        selectColour();
    }

    panel.onpointerdown = event => {
        panel.setPointerCapture(event.pointerId);
        selectPoint(event);
    };
    panel.onpointermove = event => {
        if (panel.hasPointerCapture(event.pointerId)) selectPoint(event);
    };
    hue.oninput = selectColour;
    hex.oninput = () => {
        if (!/^#?[0-9a-f]{6}$/i.test(hex.value)) {
            hex.setAttribute("aria-invalid", "true");
            onChange(key, null);
            return;
        }
        const colour = "#" + hex.value.slice(-6).toUpperCase();
        setColour(colour);
        onChange(key, colour);
    };
    return { key, setColour };
}

export function createCustomiser(save) {
    const dialog = document.getElementById("customise");
    const preview = dialog.querySelector(".custom-preview canvas");
    const status = dialog.querySelector("[role=status]");
    const saveButton = dialog.querySelector("#custom-save");
    const styleList = dialog.querySelector("#hair-styles");
    let draft;
    let row;
    let player;
    let station;
    let saving = false;
    let frame;

    const styles = hairstyles.map((_, index) => {
        const button = document.createElement("button");
        const label = index ? "Style " + index : "Bald";
        button.innerHTML = '<canvas width="24" height="20"></canvas>' + label;
        button.onclick = () => change("style", index);
        styleList.append(button);
        return button;
    });

    function render() {
        drawAppearancePreview(preview, draft, row, player.equipmentStyles);
        styles.forEach((button, index) => {
            button.setAttribute("aria-pressed", String(index === draft.style));
            drawAppearancePreview(button.querySelector("canvas"), draft, 0, null, index);
        });
    }

    function change(key, value) {
        if (value !== null) draft = { ...draft, [key]: value };
        const invalid = dialog.querySelector('[aria-invalid="true"]');
        saveButton.disabled = Boolean(invalid) || saving;
        if (!saving) status.textContent = invalid ? "Enter a six-digit hex code" : "";
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(render);
    }

    const pickers = [
        colourPicker("skin", "Skin", change),
        colourPicker("eyes", "Eyes", change),
        colourPicker("hair", "Hair", change)
    ];

    function reset() {
        draft = { ...(player.appearance ?? defaultAppearance) };
        row = 0;
        for (const picker of pickers) picker.setColour(draft[picker.key]);
        status.textContent = "";
        saveButton.disabled = false;
        render();
    }

    const directions = [0, 1, 3, 2];
    dialog.querySelectorAll(".turn button").forEach((button, i) => {
        button.onclick = () => {
            row = directions[(directions.indexOf(row) + (i ? 1 : 3)) % 4];
            render();
        };
    });
    dialog.querySelector("#custom-reset").onclick = reset;
    dialog.querySelector("#custom-close").onclick = () => dialog.close();
    dialog.oncancel = event => {
        if (saving) event.preventDefault();
    };
    dialog.onkeydown = event => {
        event.stopPropagation();
        if (saving || event.repeat || event.key.toLowerCase() !== "f") return;
        if (event.target.matches('input[type="text"]') || event.ctrlKey || event.metaKey || event.altKey) return;
        event.preventDefault();
        dialog.close();
    };
    saveButton.onclick = async () => {
        if (saving || saveButton.disabled) return;
        saving = true;
        status.textContent = "Saving...";
        dialog.inert = true;
        try {
            await save(draft);
            dialog.close();
        } catch {
            status.textContent = "Could not save. Please try again.";
        } finally {
            dialog.inert = false;
            saving = false;
        }
    };

    return {
        get open() { return dialog.open; },
        show(currentPlayer, location) {
            if (dialog.open) return;
            player = currentPlayer;
            station = location;
            reset();
            dialog.showModal();
        },
        checkDistance() {
            if (!dialog.open || saving) return;
            if (Math.abs(player.mapX - station.x) > 1 || Math.abs(player.mapY - station.y) > 1) dialog.close();
        }
    };
}
