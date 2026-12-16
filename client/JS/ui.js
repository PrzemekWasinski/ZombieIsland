const ink = "#160f16";
const timber = ["#542d24", "#905033", "#c7834b"];
const iron = ["#34303f", "#565366", "#9898a5"];
const brass = ["#784527", "#c28536", "#ffe192"];
const awnings = {
    market: ["#853429", "#c65820", "#f18b32"],
    potion: ["#36215e", "#523297", "#8c65d4"],
    forge: ["#292637", "#49465a", "#77798e"]
};

export function createUI(ctx) {
    function block(x, y, w, h, colour) {
        ctx.fillStyle = colour;
        ctx.fillRect(Math.round(x), Math.round(y), w, h);
    }

    function cutBox(x, y, w, h, cut, colour) {
        block(x + cut, y, w - cut * 2, h, colour);
        block(x, y + cut, cut, h - cut * 2, colour);
        block(x + w - cut, y + cut, cut, h - cut * 2, colour);
    }

    function bevel(x, y, w, h, palette) {
        const [shadow, face, light] = palette;
        cutBox(x, y, w, h, 4, ink);
        cutBox(x + 2, y + 2, w - 4, h - 4, 3, shadow);
        cutBox(x + 2, y + 2, w - 6, h - 7, 3, light);
        cutBox(x + 4, y + 4, w - 8, h - 10, 2, face);
    }

    function stud(x, y) {
        block(x - 3, y - 3, 6, 7, ink);
        block(x - 2, y - 2, 4, 4, brass[1]);
        block(x - 2, y - 2, 3, 2, brass[2]);
    }

    function drawPanel(x, y, w, h, fill = "#2b2022") {
        cutBox(x + 3, y + 5, w, h, 6, "rgba(14,8,16,0.45)");
        bevel(x, y, w, h, timber);
        block(x + 6, y + 6, w - 12, h - 13, ink);
        block(x + 8, y + 8, w - 16, h - 17, fill);
    }

    function drawMenuFrame(x, y, w, h, theme = "market") {
        drawPanel(x, y, w, h);
        const cloth = awnings[theme];
        const middle = x + w / 2;

        //Timber posts with iron bindings
        for (const post of [x, x + w - 14]) {
            bevel(post, y + 6, 14, h - 12, timber);
            for (let i = 76; i < h - 40; i += 66) {
                block(post + 6, y + i, 2, 18, timber[0]);
                block(post + 8, y + i + 18, 2, 7, timber[0]);
            }
            for (const offset of [4, 46, h - 32]) {
                bevel(post - 2, y + offset, 18, 26, iron);
                stud(post + 7, y + offset + 12);
            }
        }

        //Folded canvas with a stepped gold hem
        const count = Math.round((w - 32) / 112);
        const span = (w - 32) / count;
        for (let i = 0; i < count; i++) {
            const start = Math.round(x + 16 + i * span);
            const width = Math.round(x + 16 + (i + 1) * span) - start;
            block(start, y + 8, width, 30, cloth[1]);
            block(start, y + 8, width, 4, cloth[2]);
            for (const [inset, drop] of [[0, 0], [6, 4], [16, 8], [32, 11]]) {
                const length = width - inset * 2;
                block(start + inset, y + 34 + drop, length, 10, ink);
                block(start + inset, y + 32 + drop, length, 8, brass[1]);
                block(start + inset, y + 31 + drop, length, 7, brass[2]);
                block(start + inset, y + 25 + drop, length, 10, cloth[0]);
                block(start + inset, y + 18 + drop, length, 13, cloth[1]);
            }
            for (const side of [0, 1]) {
                const edge = start + side * width;
                const dir = side ? -1 : 1;
                for (let step = 0; step < 4; step++) {
                    const offset = step * 4 + side * 6;
                    block(edge + dir * offset, y + 8 + step * 4, 6, 5, cloth[0]);
                    block(edge + dir * (offset + 6), y + 13 + step * 4, 6, 3, cloth[2]);
                }
            }
        }
        bevel(middle - 170, y + 4, 340, 56, timber);
        block(middle - 160, y + 11, 320, 40, "#442721");
        block(middle - 160, y + 30, 320, 3, "#301b1d");
        for (const dx of [-151, 151]) {
            stud(middle + dx, y + 19);
            stud(middle + dx, y + 43);
        }
    }

    function drawSlot(x, y, occupied, highlighted, equipment = false, hotbar = false) {
        const rim = highlighted || hotbar ? brass : equipment ? timber : iron;
        bevel(x, y, 80, 80, rim);
        block(x + 5, y + 5, 70, 69, ink);
        block(x + 7, y + 10, 66, 62, occupied ? "#443336" : "#21191f");
        if (hotbar && !highlighted) block(x + 7, y + 10, 66, 62, occupied ? "#523b27" : "#38281c");
        block(x + 7, y + 70, 66, 2, highlighted || hotbar ? brass[2] : "#604443");
        if (highlighted && hotbar) {
            ctx.save();
            ctx.strokeStyle = "#fff7c2";
            ctx.lineWidth = 3;
            ctx.strokeRect(x + 2, y + 2, 76, 76);
            ctx.restore();
        }
    }

    const buttons = {
        normal: iron,
        active: timber,
        craft: ["#183830", "#36624c", "#79ab74"],
        close: ["#671f24", "#a5372e", "#ef7950"],
        disabled: ["#251d24", "#342b30", "#524347"]
    };

    function drawButton(x, y, w, h, type = "normal") {
        bevel(x, y, w, h, buttons[type]);
        if (type === "active") {
            block(x + 8, y + h - 6, w - 16, 3, brass[2]);
            stud(x + 14, y + h / 2);
            stud(x + w - 14, y + h / 2);
        }
    }

    function drawClose(x, y, size) {
        drawButton(x, y, size, size, "close");
        const middle = Math.round(size / 2);
        for (let i = -2; i <= 2; i++) {
            block(x + middle + i * 3 - 2, y + middle + i * 3 - 2, 3, 3, "#ffe8bd");
            block(x + middle + i * 3 - 2, y + middle - i * 3 - 2, 3, 3, "#ffe8bd");
        }
    }

    return { drawPanel, drawMenuFrame, drawSlot, drawButton, drawClose };
}

const canvas = document.getElementById("game");
export const { drawPanel, drawMenuFrame, drawSlot, drawButton, drawClose } = createUI(canvas.getContext("2d"));
