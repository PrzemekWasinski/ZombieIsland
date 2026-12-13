import { armourRecipes } from "./armour.js";

export const items = {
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

for (const armour of armourRecipes) {
    let value = 0;
    for (const [material, amount] of Object.entries(armour.recipe)) {
        value += getItemValue(material) * amount;
    }
    items[armour.name] = { consumable: false, value };
}

// Helper function to check if an item is consumable
export function isConsumable(itemName) {
    const item = items[itemName];
    return item ? item.consumable : false;
}

// Helper function to get health restoration amount
export function getHealthRestore(itemName) {
    const item = items[itemName];
    return item && item.consumable ? item.healthRestore : 0;
}

// Helper function to get item sell value
export function getItemValue(itemName) {
    const item = items[itemName];
    return item ? item.value : 0;
}
