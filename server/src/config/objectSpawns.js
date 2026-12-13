//Drop chances are percentages per hit including the final hit
function spawn(biome, name, objectAmount, health, drops) {
    const possibleDrops = Object.entries(drops).map(([name, chance]) => ({ name, chance }));
    return {
        biome,
        objectAmount,
        objectStats: { name, health: [health, health], possibleDrops }
    };
}

export const objectSpawns = {
    //Forest
    FOREST_FLOWER_1: spawn("Forest", "Red Wildflower", 340, 6, { "Heart": 26 }),
    FOREST_FLOWER_2: spawn("Forest", "Violet Cluster", 260, 9, { "Heart": 22, "Small Health Potion": 3 }),
    FOREST_MUSHROOM_1: spawn("Forest", "Scarlet Cap", 340, 9, { "Heart": 21 }),
    FOREST_MUSHROOM_2: spawn("Forest", "Chestnut Caps", 260, 12, { "Heart": 18, "Small Health Potion": 4 }),
    FOREST_ROCK_1: spawn("Forest", "Granite Block", 280, 24, { "Gold": 37 }),
    FOREST_ROCK_2: spawn("Forest", "Mossy Boulder", 230, 30, { "Gold": 40 }),
    FOREST_ROCK_3: spawn("Forest", "Split Boulder", 190, 36, { "Gold": 43 }),
    FOREST_TREE_1: spawn("Forest", "Green Elm", 270, 42, { "Wood": 32, "Apple": 13 }),
    FOREST_TREE_2: spawn("Forest", "Weeping Willow", 240, 48, { "Wood": 34, "Apple": 10 }),
    FOREST_TREE_3: spawn("Forest", "Apple Tree", 220, 36, { "Wood": 24, "Apple": 32 }),
    FOREST_TREE_4: spawn("Forest", "Twisted Elm", 250, 45, { "Wood": 35, "Apple": 11 }),
    FOREST_TREE_5: spawn("Forest", "Bare Elm", 220, 30, { "Wood": 37, "Apple": 5 }),

    //Desert
    DESERT_FLOWER_1: spawn("Desert", "Sunbloom", 270, 9, { "Heart": 27 }),
    DESERT_FLOWER_2: spawn("Desert", "Desert Rose", 230, 12, { "Heart": 24, "Small Health Potion": 4 }),
    DESERT_MUSHROOM_1: spawn("Desert", "Sand Cap", 230, 12, { "Heart": 24 }),
    DESERT_MUSHROOM_2: spawn("Desert", "Thorn Caps", 170, 15, { "Heart": 21, "Small Health Potion": 5 }),
    DESERT_ROCK_1: spawn("Desert", "Sandstone Pile", 360, 30, { "Gold": 42 }),
    DESERT_ROCK_2: spawn("Desert", "Red Mesa", 300, 39, { "Gold": 45 }),
    DESERT_ROCK_3: spawn("Desert", "Layered Shale", 240, 45, { "Gold": 48 }),
    DESERT_TREE_1: spawn("Desert", "Oasis Palm", 230, 45, { "Wood": 35 }),
    DESERT_TREE_2: spawn("Desert", "Leaning Palm", 210, 36, { "Wood": 34 }),
    DESERT_TREE_3: spawn("Desert", "Acacia", 190, 54, { "Wood": 39 }),
    DESERT_TREE_4: spawn("Desert", "Fan Palm", 210, 42, { "Wood": 36 }),
    DESERT_TREE_5: spawn("Desert", "Desert Ironwood", 160, 60, { "Wood": 41 }),
    DESERT_CACTUS_1: spawn("Desert", "Saguaro", 340, 18, { "Wood": 18, "Heart": 13 }),
    DESERT_CACTUS_2: spawn("Desert", "Blooming Saguaro", 260, 21, { "Wood": 17, "Heart": 19 }),

    //Plains
    PLAINS_FLOWER_1: spawn("Plains", "Daisy", 290, 12, { "Heart": 28 }),
    PLAINS_FLOWER_2: spawn("Plains", "Poppies", 210, 15, { "Heart": 24, "Small Health Potion": 5 }),
    PLAINS_MUSHROOM_1: spawn("Plains", "Golden Chanterelle", 170, 18, { "Heart": 23, "Medium Health Potion": 3 }),
    PLAINS_MUSHROOM_2: spawn("Plains", "Meadow Caps", 230, 15, { "Heart": 26 }),
    PLAINS_ROCK_1: spawn("Plains", "Pebble Bank", 240, 33, { "Gold": 46 }),
    PLAINS_ROCK_2: spawn("Plains", "Slate Boulder", 210, 45, { "Gold": 49 }),
    PLAINS_ROCK_3: spawn("Plains", "Stone Fin", 150, 51, { "Gold": 52 }),
    PLAINS_TREE_1: spawn("Plains", "Silver Birch", 170, 51, { "Wood": 37, "Apple": 11 }),
    PLAINS_TREE_2: spawn("Plains", "Poplar", 200, 42, { "Wood": 38 }),
    PLAINS_TREE_3: spawn("Plains", "Meadow Elm", 210, 54, { "Wood": 38, "Apple": 15 }),
    PLAINS_TREE_4: spawn("Plains", "Golden Maple", 180, 60, { "Wood": 40, "Apple": 14 }),
    PLAINS_TREE_5: spawn("Plains", "Windblown Pine", 140, 48, { "Wood": 41 }),

    //Snow
    SNOW_FLOWER_1: spawn("Snow", "Ice Lily", 330, 15, { "Heart": 30 }),
    SNOW_FLOWER_2: spawn("Snow", "Frost Blossoms", 270, 18, { "Heart": 26, "Medium Health Potion": 3 }),
    SNOW_MUSHROOM_1: spawn("Snow", "Glacier Cap", 340, 18, { "Heart": 29 }),
    SNOW_MUSHROOM_2: spawn("Snow", "Crystal Caps", 260, 21, { "Heart": 24, "Medium Health Potion": 4 }),
    SNOW_ROCK_1: spawn("Snow", "Snowcap Boulder", 390, 45, { "Gold": 50 }),
    SNOW_ROCK_2: spawn("Snow", "Glacier Shard", 290, 60, { "Gold": 56 }),
    SNOW_ROCK_3: spawn("Snow", "Frozen Crag", 320, 54, { "Gold": 53 }),
    SNOW_TREE_1: spawn("Snow", "Alpine Fir", 320, 60, { "Wood": 42 }),
    SNOW_TREE_2: spawn("Snow", "Frost Birch", 270, 57, { "Wood": 40, "Apple": 12 }),
    SNOW_TREE_3: spawn("Snow", "Frozen Snag", 240, 45, { "Wood": 43 }),
    SNOW_TREE_4: spawn("Snow", "Snow Spruce", 320, 54, { "Wood": 41 }),
    SNOW_TREE_5: spawn("Snow", "Winter Maple", 250, 66, { "Wood": 43, "Apple": 14 })
};
