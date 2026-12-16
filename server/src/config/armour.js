export const armourRecipes = [
    { name: "Wood Chestplate", slot: "top", hex: "#A66A3D", maxHealth: 10, recipe: { "Wood": 30 } },
    { name: "Wood Leggings", slot: "trousers", hex: "#A66A3D", maxHealth: 5, recipe: { "Wood": 20 } },
    { name: "Wood Boots", slot: "boots", hex: "#A66A3D", maxHealth: 3, recipe: { "Wood": 10 } }
];

export const weaponRecipes = [
    { name: "Bone Sword", slot: "weapon", hex: "#F0DBAA", damage: 1, recipe: { Bone: 4, "Sword Grip": 1 } }
];

const metals = [
    { name: "Copper", hex: "#D97849", health: 14, damage: 2, miningPower: 4 },
    { name: "Tin", hex: "#A2AAA4", health: 18, damage: 3, miningPower: 5 },
    { name: "Iron", hex: "#867978", health: 22, damage: 4, miningPower: 6 },
    { name: "Silver", hex: "#CADFF3", health: 26, damage: 5, miningPower: 8 },
    { name: "Cobalt", hex: "#4262CE", health: 30, damage: 6, miningPower: 10 },
    { name: "Platinum", hex: "#D8BFEA", health: 34, damage: 7, miningPower: 12 },
    { name: "Titanium", hex: "#7585AE", health: 38, damage: 8, miningPower: 15 },
    { name: "Mithril", hex: "#39D7BD", health: 42, damage: 9, miningPower: 18 }
];

for (const { name, hex, health, damage } of metals) {
    const ingot = name + " Ingot";
    const extra = damage >= 8 ? { "Spirit Crystal": 1 } : {};
    armourRecipes.push(
        { name: name + " Chestplate", slot: "top", hex, maxHealth: health,
            recipe: { [ingot]: 8, "Armour Padding": 2, ...extra } },
        { name: name + " Leggings", slot: "trousers", hex, maxHealth: health / 2,
            recipe: { [ingot]: 5, "Armour Padding": 1, ...extra } },
        { name: name + " Boots", slot: "boots", hex, maxHealth: Math.round(health / 3),
            recipe: { [ingot]: 3, Binding: 2, ...extra } }
    );
    weaponRecipes.push({
        name: name + " Sword", slot: "weapon", hex, damage,
        recipe: { [ingot]: 5, "Sword Grip": 1, ...extra }
    });
}

export const equipmentRecipes = [...armourRecipes, ...weaponRecipes];

export const woodenSword = { name: "Wooden Sword", slot: "weapon", damage: 0, hex: "#C88A50" };
export const woodenPickaxe = { name: "Wooden Pickaxe", slot: "tool", pickaxe: true, damage: 0, miningPower: 3 };
export const tools = [woodenPickaxe];
export const axes = [];
for (const metal of metals) {
    axes.push({ name: metal.name + " Axe" });
    tools.push({
        name: metal.name + " Pickaxe", slot: "tool", pickaxe: true,
        damage: metal.damage, miningPower: metal.miningPower,
        recipe: { [metal.name + " Ingot"]: 3, Wood: 5 }
    });
}

export const toolRecipes = tools.filter(tool => tool.recipe);
export const equippableItems = [woodenSword, ...equipmentRecipes, ...tools];
