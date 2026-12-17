import { axes, equipmentRecipes, toolRecipes, woodenPickaxe, woodenSword } from "./armour.js";

export const itemRecipes = [
    { name: "Bone Dust", recipe: { Bone: 1, Gold: 1 } },
    { name: "Binding", recipe: { Wood: 2, "Healing Herb": 1, Gold: 2 } },
    { name: "Sword Grip", recipe: { Wood: 3, Binding: 1, Gold: 3 } },
    { name: "Armour Padding", recipe: { Binding: 1, "Bone Dust": 1, Gold: 3 } },
    { name: "Spirit Crystal", recipe: { "Spirit Essence": 2, "Frost Bloom": 1, "Slime Gel": 1, Gold: 10 } },
    { name: "Mushroom Stew", healthRestore: 32, recipe: { "Red Mushroom": 2, Apple: 1, Gold: 2 } },
    { name: "Desert Rations", healthRestore: 55, recipe: { Dates: 1, "Sand Mushroom": 1, "Cactus Fruit": 1, Gold: 4 } },
    { name: "Frostberry Pie", healthRestore: 95, recipe: { Frostberry: 1, "Glacier Cap": 1, "Maple Sap": 1, Gold: 8 } }
];

export const potionRecipes = [
    { name: "Small Health Potion", recipe: { "Healing Herb": 2, "Bone Dust": 1, Gold: 3 } },
    { name: "Medium Health Potion", recipe: { "Sun Petal": 2, "Ember Gel": 2, Gold: 6 } },
    { name: "Large Health Potion", recipe: { "Meadow Nectar": 2, "Slime Gel": 1, "Frost Bloom": 1, "Spirit Essence": 1, Gold: 12 } },
    { name: "Strength Potion", effect: "strength", description: "+3 damage for 60s", recipe: { "Bone Dust": 2, "Ember Gel": 1, "Sun Petal": 1, Gold: 8 } },
    { name: "Swiftness Potion", effect: "swiftness", description: "+20% speed for 60s", recipe: { "Birch Sap": 1, Chanterelle: 1, "Meadow Nectar": 1, Gold: 8 } },
    { name: "Guard Potion", effect: "guard", description: "-2 damage taken for 60s", recipe: { "Spirit Crystal": 1, "Bone Dust": 2, Gold: 10 } }
];

function ingot(metal, fee) {
    return { name: metal + " Ingot", recipe: { [metal + " Ore"]: 2, Coal: 1, Gold: fee } };
}

export const smeltingRecipes = {
    Forest: [ingot("Copper", 1), ingot("Tin", 2)],
    Desert: [ingot("Iron", 3), ingot("Silver", 4)],
    Plains: [ingot("Cobalt", 5), ingot("Platinum", 6)],
    Snow: [ingot("Titanium", 8), ingot("Mithril", 10)]
};

export const items = {
    "Red Mushroom": { consumable: true, healthRestore: 6, value: 3 },
    "Sand Mushroom": { consumable: true, healthRestore: 11, value: 6 },
    "Dates": { consumable: true, healthRestore: 12, value: 6 },
    "Cactus Fruit": { consumable: true, healthRestore: 14, value: 7 },
    "Chanterelle": { consumable: true, healthRestore: 18, value: 9 },
    "Birch Sap": { consumable: true, healthRestore: 15, value: 8 },
    "Maple Sap": { consumable: true, healthRestore: 19, value: 10 },
    "Glacier Cap": { consumable: true, healthRestore: 24, value: 12 },
    "Frostberry": { consumable: true, healthRestore: 28, value: 14 },

    "Healing Herb": { consumable: true, healthRestore: 6, value: 3 },
    "Bone": { consumable: false, value: 4 },
    "Sun Petal": { consumable: false, value: 7 },
    "Ember Gel": { consumable: false, value: 9 },
    "Meadow Nectar": { consumable: false, value: 11 },
    "Slime Gel": { consumable: false, value: 13 },
    "Frost Bloom": { consumable: false, value: 16 },
    "Spirit Essence": { consumable: false, value: 20 },
    "Coal": { consumable: false, value: 4 },
    "Copper Ore": { consumable: false, value: 5 },
    "Tin Ore": { consumable: false, value: 8 },
    "Iron Ore": { consumable: false, value: 10 },
    "Silver Ore": { consumable: false, value: 15 },
    "Cobalt Ore": { consumable: false, value: 18 },
    "Platinum Ore": { consumable: false, value: 24 },
    "Titanium Ore": { consumable: false, value: 30 },
    "Mithril Ore": { consumable: false, value: 45 },

    "Apple": {
        consumable: true,
        healthRestore: 8,
        value: 7
    },
    "Small Health Potion": {
        consumable: true,
        healthRestore: 25,
        value: 25
    },
    "Medium Health Potion": {
        consumable: true,
        healthRestore: 50,
        value: 75
    },
    "Large Health Potion": {
        consumable: true,
        healthRestore: 100,
        value: 150
    },

    // Non consumable resources
    "Gold": { consumable: false, value: 1 },
    "Wood": {
        consumable: false,
        value: 10
    }
};

for (const gear of [woodenSword, woodenPickaxe, ...axes]) {
    items[gear.name] = { consumable: false, value: 0 };
}

const products = [...Object.values(smeltingRecipes).flat(), ...itemRecipes, ...equipmentRecipes, ...toolRecipes, ...potionRecipes];
for (const product of products) {
    if (items[product.name]) {
        product.healthRestore = items[product.name].healthRestore;
        continue;
    }
    let value = 0;
    for (const [material, amount] of Object.entries(product.recipe)) {
        if (material === "Gold") continue;
        value += getItemValue(material) * amount;
    }
    items[product.name] = {
        consumable: Boolean(product.healthRestore || product.effect),
        healthRestore: product.healthRestore,
        effect: product.effect,
        value
    };
}

const ingredients = new Set();
for (const product of products) {
    for (const name of Object.keys(product.recipe)) {
        if (name !== "Gold") ingredients.add(name);
    }
}

export const materials = [...ingredients];
export const healingAmounts = {};
for (const [name, item] of Object.entries(items)) {
    if (item.healthRestore) healingAmounts[name] = item.healthRestore;
}

// Helper function to check if an item is consumable
export function isConsumable(itemName) {
    const item = items[itemName];
    return item ? item.consumable : false;
}

// Helper function to get health restoration amount
export function getHealthRestore(itemName) {
    const item = items[itemName];
    return item?.healthRestore ?? 0;
}

// Helper function to get item sell value
export function getItemValue(itemName) {
    const item = items[itemName];
    return item ? item.value : 0;
}
