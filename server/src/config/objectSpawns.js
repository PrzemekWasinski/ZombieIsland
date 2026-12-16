//Drop chances are percentages per hit including the final hit
function spawn(biome, name, objectAmount, health, drops) {
    const possibleDrops = Object.entries(drops).map(([name, chance]) => {
        if (name === "Heart") return { name, chance, health: 10 };
        return { name, chance };
    });
    return {
        biome,
        objectAmount,
        objectStats: { name, health: [health, health], possibleDrops }
    };
}

export const objectSpawns = {
    //Forest
    FOREST_FLOWER_1: spawn("Forest", "Red Wildflower", 340, 6, { "Healing Herb": 49, "Heart": 12 }),
    FOREST_FLOWER_2: spawn("Forest", "Violet Cluster", 260, 9, { "Healing Herb": 42, "Heart": 14 }),
    FOREST_MUSHROOM_1: spawn("Forest", "Scarlet Cap", 340, 9, { "Red Mushroom": 39 }),
    FOREST_MUSHROOM_2: spawn("Forest", "Chestnut Caps", 260, 12, { "Red Mushroom": 34, "Healing Herb": 10 }),
    FOREST_ROCK_1: spawn("Forest", "Granite Block", 280, 24, { "Copper Ore": 35, "Tin Ore": 8, "Coal": 12 }),
    FOREST_ROCK_2: spawn("Forest", "Mossy Boulder", 230, 30, { "Copper Ore": 23, "Tin Ore": 16, "Coal": 15 }),
    FOREST_ROCK_3: spawn("Forest", "Split Boulder", 190, 36, { "Copper Ore": 18, "Tin Ore": 22, "Coal": 14 }),
    FOREST_TREE_1: spawn("Forest", "Green Elm", 270, 42, { "Wood": 32, "Apple": 13, "Healing Herb": 4 }),
    FOREST_TREE_2: spawn("Forest", "Weeping Willow", 240, 48, { "Wood": 34, "Healing Herb": 9 }),
    FOREST_TREE_3: spawn("Forest", "Apple Tree", 220, 36, { "Wood": 24, "Apple": 32, "Healing Herb": 3 }),
    FOREST_TREE_4: spawn("Forest", "Twisted Elm", 250, 45, { "Wood": 35, "Apple": 11, "Healing Herb": 5 }),
    FOREST_TREE_5: spawn("Forest", "Bare Elm", 220, 30, { "Wood": 37, "Red Mushroom": 6 }),

    //Desert
    DESERT_FLOWER_1: spawn("Desert", "Sunbloom", 270, 9, { "Sun Petal": 35, "Heart": 13 }),
    DESERT_FLOWER_2: spawn("Desert", "Desert Rose", 230, 12, { "Sun Petal": 32, "Cactus Fruit": 8 }),
    DESERT_MUSHROOM_1: spawn("Desert", "Sand Cap", 230, 12, { "Sand Mushroom": 30 }),
    DESERT_MUSHROOM_2: spawn("Desert", "Thorn Caps", 170, 15, { "Sand Mushroom": 28, "Sun Petal": 8 }),
    DESERT_ROCK_1: spawn("Desert", "Sandstone Pile", 360, 30, { "Iron Ore": 27, "Silver Ore": 5, "Coal": 15 }),
    DESERT_ROCK_2: spawn("Desert", "Red Mesa", 300, 39, { "Iron Ore": 25, "Silver Ore": 9, "Coal": 13 }),
    DESERT_ROCK_3: spawn("Desert", "Layered Shale", 240, 45, { "Iron Ore": 18, "Silver Ore": 13, "Coal": 16 }),
    DESERT_TREE_1: spawn("Desert", "Oasis Palm", 230, 45, { "Wood": 35, "Dates": 14 }),
    DESERT_TREE_2: spawn("Desert", "Leaning Palm", 210, 36, { "Wood": 34, "Dates": 11 }),
    DESERT_TREE_3: spawn("Desert", "Acacia", 190, 54, { "Wood": 39, "Sun Petal": 5 }),
    DESERT_TREE_4: spawn("Desert", "Fan Palm", 210, 42, { "Wood": 36, "Dates": 13 }),
    DESERT_TREE_5: spawn("Desert", "Desert Ironwood", 160, 60, { "Wood": 41, "Sand Mushroom": 5 }),
    DESERT_CACTUS_1: spawn("Desert", "Saguaro", 340, 18, { "Cactus Fruit": 29, "Heart": 10 }),
    DESERT_CACTUS_2: spawn("Desert", "Blooming Saguaro", 260, 21, { "Cactus Fruit": 26, "Sun Petal": 15 }),

    //Plains
    PLAINS_FLOWER_1: spawn("Plains", "Daisy", 290, 12, { "Meadow Nectar": 27, "Heart": 12 }),
    PLAINS_FLOWER_2: spawn("Plains", "Poppies", 210, 15, { "Meadow Nectar": 24, "Heart": 15 }),
    PLAINS_MUSHROOM_1: spawn("Plains", "Golden Chanterelle", 170, 18, { "Chanterelle": 21, "Meadow Nectar": 6 }),
    PLAINS_MUSHROOM_2: spawn("Plains", "Meadow Caps", 230, 15, { "Chanterelle": 24 }),
    PLAINS_ROCK_1: spawn("Plains", "Pebble Bank", 240, 33, { "Cobalt Ore": 21, "Platinum Ore": 4, "Coal": 16 }),
    PLAINS_ROCK_2: spawn("Plains", "Slate Boulder", 210, 45, { "Cobalt Ore": 17, "Platinum Ore": 7, "Coal": 14 }),
    PLAINS_ROCK_3: spawn("Plains", "Stone Fin", 150, 51, { "Cobalt Ore": 14, "Platinum Ore": 9, "Coal": 15 }),
    PLAINS_TREE_1: spawn("Plains", "Silver Birch", 170, 51, { "Wood": 37, "Birch Sap": 10 }),
    PLAINS_TREE_2: spawn("Plains", "Poplar", 200, 42, { "Wood": 38, "Meadow Nectar": 5 }),
    PLAINS_TREE_3: spawn("Plains", "Meadow Elm", 210, 54, { "Wood": 38, "Chanterelle": 6 }),
    PLAINS_TREE_4: spawn("Plains", "Golden Maple", 180, 60, { "Wood": 40, "Maple Sap": 11 }),
    PLAINS_TREE_5: spawn("Plains", "Windblown Pine", 140, 48, { "Wood": 41, "Chanterelle": 5 }),

    //Snow
    SNOW_FLOWER_1: spawn("Snow", "Ice Lily", 330, 15, { "Frost Bloom": 19, "Heart": 15 }),
    SNOW_FLOWER_2: spawn("Snow", "Frost Blossoms", 270, 18, { "Frost Bloom": 17, "Heart": 17 }),
    SNOW_MUSHROOM_1: spawn("Snow", "Glacier Cap", 340, 18, { "Glacier Cap": 17 }),
    SNOW_MUSHROOM_2: spawn("Snow", "Crystal Caps", 260, 21, { "Glacier Cap": 15, "Frost Bloom": 5 }),
    SNOW_ROCK_1: spawn("Snow", "Snowcap Boulder", 390, 45, { "Titanium Ore": 15, "Mithril Ore": 2, "Coal": 16 }),
    SNOW_ROCK_2: spawn("Snow", "Glacier Shard", 290, 60, { "Titanium Ore": 10, "Mithril Ore": 6, "Coal": 14 }),
    SNOW_ROCK_3: spawn("Snow", "Frozen Crag", 320, 54, { "Titanium Ore": 13, "Mithril Ore": 4, "Coal": 15 }),
    SNOW_TREE_1: spawn("Snow", "Alpine Fir", 320, 60, { "Wood": 42, "Frostberry": 7 }),
    SNOW_TREE_2: spawn("Snow", "Frost Birch", 270, 57, { "Wood": 40, "Birch Sap": 9 }),
    SNOW_TREE_3: spawn("Snow", "Frozen Snag", 240, 45, { "Wood": 43, "Glacier Cap": 4 }),
    SNOW_TREE_4: spawn("Snow", "Snow Spruce", 320, 54, { "Wood": 41, "Frostberry": 8 }),
    SNOW_TREE_5: spawn("Snow", "Winter Maple", 250, 66, { "Wood": 43, "Maple Sap": 10 })
};
