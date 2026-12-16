export const armourRecipes = [
    { name: "Wood Chestplate", slot: "top", hex: "#A66A3D", maxHealth: 10, speedPercent: 1, recipe: { "Wood": 30, Gold: 15 } },
    { name: "Wood Leggings", slot: "trousers", hex: "#A66A3D", maxHealth: 5, speedPercent: 1.5, recipe: { "Wood": 20, Gold: 10 } },
    { name: "Wood Boots", slot: "boots", hex: "#A66A3D", maxHealth: 3, speedPercent: 2.5, recipe: { "Wood": 10, Gold: 5 } }
];

export const weaponRecipes = [
    { name: "Bone Sword", slot: "weapon", hex: "#F0DBAA", damage: 1, recipe: { Bone: 4, "Sword Grip": 1, Gold: 10 } }
];

const metals = [
    { name: "Copper", hex: "#D97849", health: 14, damage: 2, miningPower: 4, dropChance: 30, fee: 4, setSpeed: 10 },
    { name: "Tin", hex: "#A2AAA4", health: 18, damage: 3, miningPower: 5, dropChance: 40, fee: 6, setSpeed: 20 },
    { name: "Iron", hex: "#867978", health: 22, damage: 4, miningPower: 6, dropChance: 50, fee: 8, setSpeed: 30 },
    { name: "Silver", hex: "#CADFF3", health: 26, damage: 5, miningPower: 8, dropChance: 60, fee: 10, setSpeed: 40 },
    { name: "Cobalt", hex: "#4262CE", health: 30, damage: 6, miningPower: 10, dropChance: 70, fee: 14, setSpeed: 55 },
    { name: "Platinum", hex: "#D8BFEA", health: 34, damage: 7, miningPower: 12, dropChance: 80, fee: 18, setSpeed: 70 },
    { name: "Titanium", hex: "#7585AE", health: 38, damage: 8, miningPower: 15, dropChance: 90, fee: 24, setSpeed: 85 },
    { name: "Mithril", hex: "#39D7BD", health: 42, damage: 9, miningPower: 18, dropChance: 100, fee: 30, setSpeed: 100 }
];

for (const { name, hex, health, damage, fee, setSpeed } of metals) {
    const ingot = name + " Ingot";
    const extra = damage >= 8 ? { "Spirit Crystal": 1 } : {};
    armourRecipes.push(
        { name: name + " Chestplate", slot: "top", hex, maxHealth: health, speedPercent: setSpeed * 0.2,
            recipe: { [ingot]: 8, "Armour Padding": 2, ...extra, Gold: fee * 3 } },
        { name: name + " Leggings", slot: "trousers", hex, maxHealth: health / 2, speedPercent: setSpeed * 0.3,
            recipe: { [ingot]: 5, "Armour Padding": 1, ...extra, Gold: fee * 2 } },
        { name: name + " Boots", slot: "boots", hex, maxHealth: Math.round(health / 3), speedPercent: setSpeed * 0.5,
            recipe: { [ingot]: 3, Binding: 2, ...extra, Gold: fee } }
    );
    weaponRecipes.push({
        name: name + " Sword", slot: "weapon", hex, damage,
        recipe: { [ingot]: 5, "Sword Grip": 1, ...extra, Gold: fee * 2 }
    });
}

export const equipmentRecipes = [...armourRecipes, ...weaponRecipes];

export const woodenSword = { name: "Wooden Sword", slot: "weapon", damage: 0, hex: "#C88A50" };
export const woodenPickaxe = { name: "Wooden Pickaxe", slot: "tool", pickaxe: true, damage: 0, miningPower: 3, dropChance: 20 };
export const tools = [woodenPickaxe];
export const axes = [];
for (const metal of metals) {
    axes.push({ name: metal.name + " Axe" });
    tools.push({
        name: metal.name + " Pickaxe", slot: "tool", pickaxe: true,
        damage: metal.damage, miningPower: metal.miningPower, dropChance: metal.dropChance,
        recipe: { [metal.name + " Ingot"]: 3, Wood: 5, Gold: metal.fee * 2 }
    });
}

export const toolRecipes = tools.filter(tool => tool.recipe);
export const equippableItems = [woodenSword, ...equipmentRecipes, ...tools];
