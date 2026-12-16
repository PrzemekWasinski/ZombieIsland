//Biome difficulty increases from Forest to Desert to Plains to Snow

function enemyDrops(heartChance, loot) {
    return [
        { name: "Gold", maxQuantity: 10 },
        { name: "Heart", chance: heartChance, health: 5 },
        ...Object.entries(loot).map(([name, chance]) => ({ name, chance }))
    ];
}

export const enemySpawns = {
    //GHOSTS - Snow Biome (Hardest)
    GHOST: {
        enemyAmount: 150,
        biome: "Snow",

        enemyStats: {
            health: [60, 60],
            speed: 3,
            damage: 6,
            attackInterval: 900,
            knockbackDistance: 96,
            name: "Ghost",
            possibleDrops: enemyDrops(8, { "Spirit Essence": 31, "Frostberry": 12 })
        }
    },

    SHADOW_GHOST: {
        enemyAmount: 150,
        biome: "Snow",

        enemyStats: {
            health: [80, 80],
            speed: 4,
            damage: 7,
            attackInterval: 800,
            knockbackDistance: 96,
            name: "Shadow Ghost",
            possibleDrops: enemyDrops(8, { "Spirit Essence": 34, "Glacier Cap": 12 })
        }
    },

    NIGHT_GHOST: {
        enemyAmount: 150,
        biome: "Snow",

        enemyStats: {
            health: [70, 70],
            speed: 4,
            damage: 6,
            attackInterval: 780,
            knockbackDistance: 96,
            name: "Night Ghost",
            possibleDrops: enemyDrops(8, { "Spirit Essence": 38, "Frost Bloom": 13 })
        }
    },

    //GOBLINS - Progression across biomes
    GOBLIN: {
        enemyAmount: 105,
        biome: "Forest",

        enemyStats: {
            health: [15, 15],
            speed: 2,
            damage: 1,
            attackInterval: 900,
            knockbackDistance: 96,
            name: "Goblin",
            possibleDrops: enemyDrops(15, { "Apple": 52, "Healing Herb": 37 })
        }
    },

    SAND_GOBLIN: {
        enemyAmount: 105,
        biome: "Desert",

        enemyStats: {
            health: [35, 35],
            speed: 3,
            damage: 3,
            attackInterval: 1040,
            knockbackDistance: 96,
            name: "Sand Goblin",
            possibleDrops: enemyDrops(12, { "Dates": 44, "Silver Ore": 12 })
        }
    },

    SNOW_GOBLIN: {
        enemyAmount: 105,
        biome: "Snow",

        enemyStats: {
            health: [55, 55],
            speed: 3,
            damage: 5,
            attackInterval: 820,
            knockbackDistance: 96,
            name: "Snow Goblin",
            possibleDrops: enemyDrops(8, { "Frostberry": 33, "Titanium Ore": 15 })
        }
    },

    //GOLEMS - Boss-tier enemies per biome
    NIGHT_GOLEM: {
        enemyAmount: 36,
        biome: "Plains",

        enemyStats: {
            health: [80, 80],
            speed: 1,
            damage: 8,
            attackInterval: 1600,
            knockbackDistance: 96,
            name: "Night Golem",
            possibleDrops: enemyDrops(10, { "Cobalt Ore": 51, "Platinum Ore": 15 })
        }
    },

    SAND_GOLEM: {
        enemyAmount: 36,
        biome: "Desert",

        enemyStats: {
            health: [120, 120],
            speed: 1,
            damage: 7,
            attackInterval: 1800,
            knockbackDistance: 96,
            name: "Sand Golem",
            possibleDrops: enemyDrops(12, { "Iron Ore": 60, "Silver Ore": 22 })
        }
    },

    SNOW_GOLEM: {
        enemyAmount: 36,
        biome: "Snow",

        enemyStats: {
            health: [150, 150],
            speed: 1,
            damage: 12,
            attackInterval: 1500,
            knockbackDistance: 96,
            name: "Snow Golem",
            possibleDrops: enemyDrops(8, { "Titanium Ore": 41, "Mithril Ore": 10 })
        }
    },

    //ORCS - Mid-tier enemies
    ORC: {
        enemyAmount: 105,
        biome: "Forest",

        enemyStats: {
            health: [25, 25],
            speed: 2,
            damage: 2,
            attackInterval: 1260,
            knockbackDistance: 96,
            name: "Orc",
            possibleDrops: enemyDrops(15, { "Wood": 64, "Red Mushroom": 43 })
        }
    },

    BLUE_ORC: {
        enemyAmount: 105,
        biome: "Snow",

        enemyStats: {
            health: [65, 65],
            speed: 3,
            damage: 7,
            attackInterval: 1040,
            knockbackDistance: 96,
            name: "Blue Orc",
            possibleDrops: enemyDrops(8, { "Glacier Cap": 32, "Titanium Ore": 18 })
        }
    },

    ORC_WORRIOR: {
        enemyAmount: 105,
        biome: "Snow",

        enemyStats: {
            health: [75, 75],
            speed: 3,
            damage: 9,
            attackInterval: 1140,
            knockbackDistance: 96,
            name: "Orc Warrior",
            possibleDrops: enemyDrops(8, { "Titanium Ore": 29, "Mithril Ore": 7 })
        }
    },

    //SKELETONS
    SKELETON: {
        enemyAmount: 135,
        biome: "Forest",

        enemyStats: {
            health: [20, 20],
            speed: 2,
            damage: 2,
            attackInterval: 1140,
            knockbackDistance: 96,
            name: "Skeleton",
            possibleDrops: enemyDrops(15, { "Bone": 90, "Copper Ore": 22 })
        }
    },

    SKELETON_WORRIOR: {
        enemyAmount: 135,
        biome: "Plains",

        enemyStats: {
            health: [35, 35],
            speed: 2,
            damage: 5,
            attackInterval: 1040,
            knockbackDistance: 96,
            name: "Skeleton Warrior",
            possibleDrops: enemyDrops(10, { "Bone": 70, "Cobalt Ore": 28 })
        }
    },

    GOLDEN_SKELETON: {
        enemyAmount: 135,
        biome: "Desert",

        enemyStats: {
            health: [50, 50],
            speed: 3,
            damage: 4,
            attackInterval: 1160,
            knockbackDistance: 96,
            name: "Golden Skeleton",
            possibleDrops: enemyDrops(12, { "Bone": 73, "Silver Ore": 25 })
        }
    },

    //SLIMES - Low-tier enemies across biomes
    CRYSTAL_SLIME: {
        enemyAmount: 75,
        biome: "Plains",

        enemyStats: {
            health: [25, 25],
            speed: 2,
            damage: 4,
            attackInterval: 980,
            knockbackDistance: 96,
            name: "Crystal Slime",
            possibleDrops: enemyDrops(10, { "Slime Gel": 55, "Platinum Ore": 11 })
        }
    },

    GREEN_SLIME: {
        enemyAmount: 75,
        biome: "Plains",

        enemyStats: {
            health: [28, 28],
            speed: 2,
            damage: 4,
            attackInterval: 940,
            knockbackDistance: 96,
            name: "Green Slime",
            possibleDrops: enemyDrops(10, { "Slime Gel": 65, "Meadow Nectar": 18 })
        }
    },

    GHOST_SLIME: {
        enemyAmount: 75,
        biome: "Plains",

        enemyStats: {
            health: [30, 30],
            speed: 3,
            damage: 4,
            attackInterval: 840,
            knockbackDistance: 96,
            name: "Ghost Slime",
            possibleDrops: enemyDrops(10, { "Slime Gel": 58, "Chanterelle": 27 })
        }
    },

    ELECTRIC_SLIME: {
        enemyAmount: 75,
        biome: "Desert",

        enemyStats: {
            health: [40, 40],
            speed: 3,
            damage: 3,
            attackInterval: 880,
            knockbackDistance: 96,
            name: "Electric Slime",
            possibleDrops: enemyDrops(12, { "Ember Gel": 62, "Silver Ore": 13 })
        }
    },

    FIRE_SLIME: {
        enemyAmount: 75,
        biome: "Desert",

        enemyStats: {
            health: [42, 42],
            speed: 2,
            damage: 4,
            attackInterval: 1280,
            knockbackDistance: 96,
            name: "Fire Slime",
            possibleDrops: enemyDrops(12, { "Ember Gel": 71, "Sun Petal": 22 })
        }
    },

    HELL_SLIME: {
        enemyAmount: 75,
        biome: "Desert",

        enemyStats: {
            health: [45, 45],
            speed: 3,
            damage: 4,
            attackInterval: 1060,
            knockbackDistance: 96,
            name: "Hell Slime",
            possibleDrops: enemyDrops(12, { "Ember Gel": 68, "Coal": 38 })
        }
    },

    LAVA_SLIME: {
        enemyAmount: 75,
        biome: "Desert",

        enemyStats: {
            health: [48, 48],
            speed: 2,
            damage: 5,
            attackInterval: 1400,
            knockbackDistance: 96,
            name: "Lava Slime",
            possibleDrops: enemyDrops(12, { "Ember Gel": 66, "Iron Ore": 29 })
        }
    },

    ICE_SLIME: {
        enemyAmount: 75,
        biome: "Snow",

        enemyStats: {
            health: [60, 60],
            speed: 3,
            damage: 6,
            attackInterval: 940,
            knockbackDistance: 96,
            name: "Ice Slime",
            possibleDrops: enemyDrops(8, { "Spirit Essence": 26, "Frost Bloom": 19 })
        }
    },

    //ZOMBIES - Forest Biome (Easiest)
    ZOMBIE: {
        enemyAmount: 90,
        biome: "Forest",

        enemyStats: {
            health: [18, 18],
            speed: 1,
            damage: 1,
            attackInterval: 1500,
            knockbackDistance: 96,
            name: "Zombie",
            possibleDrops: enemyDrops(15, { "Bone": 48, "Apple": 24 })
        }
    },

    NIGHT_ZOMBIE: {
        enemyAmount: 90,
        biome: "Forest",

        enemyStats: {
            health: [28, 28],
            speed: 2,
            damage: 2,
            attackInterval: 1200,
            knockbackDistance: 96,
            name: "Night Zombie",
            possibleDrops: enemyDrops(15, { "Bone": 54, "Red Mushroom": 26 })
        }
    },

    VIKING_ZOMBIE: {
        enemyAmount: 90,
        biome: "Forest",

        enemyStats: {
            health: [35, 35],
            speed: 2,
            damage: 3,
            attackInterval: 1400,
            knockbackDistance: 96,
            name: "Viking Zombie",
            possibleDrops: enemyDrops(15, { "Bone": 57, "Tin Ore": 27 })
        }
    },
}