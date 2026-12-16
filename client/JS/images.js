export const tileSources = {
	0: "../assets/map/Water/water.png",
	//Main tile images
	1: "../assets/map/Sand/center.png",
	2: "../assets/map/Plains/center.png",
	3: "../assets/map/Forest/center.png",
	4: "../assets/map/Snow/center.png",

	99: "../assets/map/Forest/center.png",
	98: "../assets/map/Forest/center.png",

	//Tile edges and corners
	100: "../assets/map/Sand/t-flat.png",
	101: "../assets/map/Sand/tr-edge.png",
	102: "../assets/map/Sand/r-flat.png",
	103: "../assets/map/Sand/br-edge.png",
	104: "../assets/map/Sand/b-flat.png",
	105: "../assets/map/Sand/bl-edge.png",
	106: "../assets/map/Sand/l-flat.png",
	107: "../assets/map/Sand/tl-edge.png",
	108: "../assets/map/Sand/tr-corner.png",
	109: "../assets/map/Sand/br-corner.png",
	110: "../assets/map/Sand/bl-corner.png",
	111: "../assets/map/Sand/tl-corner.png",

	200: "../assets/map/Plains/t-flat.png",
	201: "../assets/map/Plains/tr-edge.png",
	202: "../assets/map/Plains/r-flat.png",
	203: "../assets/map/Plains/br-edge.png",
	204: "../assets/map/Plains/b-flat.png",
	205: "../assets/map/Plains/bl-edge.png",
	206: "../assets/map/Plains/l-flat.png",
	207: "../assets/map/Plains/tl-edge.png",
	208: "../assets/map/Plains/tr-corner.png",
	209: "../assets/map/Plains/br-corner.png",
	210: "../assets/map/Plains/bl-corner.png",
	211: "../assets/map/Plains/tl-corner.png",

	300: "../assets/map/Forest/t-flat.png",
	301: "../assets/map/Forest/tr-edge.png",
	302: "../assets/map/Forest/r-flat.png",
	303: "../assets/map/Forest/br-edge.png",
	304: "../assets/map/Forest/b-flat.png",
	305: "../assets/map/Forest/bl-edge.png",
	306: "../assets/map/Forest/l-flat.png",
	307: "../assets/map/Forest/tl-edge.png",
	308: "../assets/map/Forest/tr-corner.png",
	309: "../assets/map/Forest/br-corner.png",
	310: "../assets/map/Forest/bl-corner.png",
	311: "../assets/map/Forest/tl-corner.png",

	400: "../assets/map/Snow/t-flat.png",
	401: "../assets/map/Snow/tr-edge.png",
	402: "../assets/map/Snow/r-flat.png",
	403: "../assets/map/Snow/br-edge.png",
	404: "../assets/map/Snow/b-flat.png",
	405: "../assets/map/Snow/bl-edge.png",
	406: "../assets/map/Snow/l-flat.png",
	407: "../assets/map/Snow/tl-edge.png",
	408: "../assets/map/Snow/tr-corner.png",
	409: "../assets/map/Snow/br-corner.png",
	410: "../assets/map/Snow/bl-corner.png",
	411: "../assets/map/Snow/tl-corner.png",
};

export const sprites = {
	//EnemyName-Action: [path, imageSize, frameAmount]

	//Ghosts
	"Ghost-attack": ["../assets/enemies/ghosts/ghost/attack.png", 64, 12],
	"Ghost-death": ["../assets/enemies/ghosts/ghost/death.png", 64, 9],
	"Ghost-hurt": ["../assets/enemies/ghosts/ghost/hurt.png", 64, 4],
	"Ghost-walk": ["../assets/enemies/ghosts/ghost/walk.png", 64, 6],

	"Shadow Ghost-attack": ["../assets/enemies/ghosts/shadow-ghost/attack.png", 64, 12],
	"Shadow Ghost-death": ["../assets/enemies/ghosts/shadow-ghost/death.png", 64, 9],
	"Shadow Ghost-hurt": ["../assets/enemies/ghosts/shadow-ghost/hurt.png", 64, 4],
	"Shadow Ghost-walk": ["../assets/enemies/ghosts/shadow-ghost/walk.png", 64, 6],

	"Night Ghost-attack": ["../assets/enemies/ghosts/night-ghost/attack.png", 64, 12],
	"Night Ghost-death": ["../assets/enemies/ghosts/night-ghost/death.png", 64, 9],
	"Night Ghost-hurt": ["../assets/enemies/ghosts/night-ghost/hurt.png", 64, 4],
	"Night Ghost-walk": ["../assets/enemies/ghosts/night-ghost/walk.png", 64, 6],

	//Goblins
	"Goblin-attack": ["../assets/enemies/goblins/goblin/attack.png", 64, 5],
	"Goblin-death": ["../assets/enemies/goblins/goblin/death.png", 64, 6],
	"Goblin-hurt": ["../assets/enemies/goblins/goblin/hurt.png", 64, 4],
	"Goblin-walk": ["../assets/enemies/goblins/goblin/walk.png", 64, 6],

	"Sand Goblin-attack": ["../assets/enemies/goblins/sand-goblin/attack.png", 64, 5],
	"Sand Goblin-death": ["../assets/enemies/goblins/sand-goblin/death.png", 64, 6],
	"Sand Goblin-hurt": ["../assets/enemies/goblins/sand-goblin/hurt.png", 64, 4],
	"Sand Goblin-walk": ["../assets/enemies/goblins/sand-goblin/walk.png", 64, 6],

	"Snow Goblin-attack": ["../assets/enemies/goblins/snow-goblin/attack.png", 64, 5],
	"Snow Goblin-death": ["../assets/enemies/goblins/snow-goblin/death.png", 64, 6],
	"Snow Goblin-hurt": ["../assets/enemies/goblins/snow-goblin/hurt.png", 64, 4],
	"Snow Goblin-walk": ["../assets/enemies/goblins/snow-goblin/walk.png", 64, 6],

	//Golems
	"Sand Golem-attack": ["../assets/enemies/golems/sand-golem/attack.png", 128, 9],
	"Sand Golem-death": ["../assets/enemies/golems/sand-golem/death.png", 128, 8],
	"Sand Golem-hurt": ["../assets/enemies/golems/sand-golem/hurt.png", 128, 4],
	"Sand Golem-walk": ["../assets/enemies/golems/sand-golem/walk.png", 128, 8],

	"Snow Golem-attack": ["../assets/enemies/golems/snow-golem/attack.png", 128, 9],
	"Snow Golem-death": ["../assets/enemies/golems/snow-golem/death.png", 128, 8],
	"Snow Golem-hurt": ["../assets/enemies/golems/snow-golem/hurt.png", 128, 4],
	"Snow Golem-walk": ["../assets/enemies/golems/snow-golem/walk.png", 128, 8],

	"Night Golem-attack": ["../assets/enemies/golems/night-golem/attack.png", 128, 9],
	"Night Golem-death": ["../assets/enemies/golems/night-golem/death.png", 128, 8],
	"Night Golem-hurt": ["../assets/enemies/golems/night-golem/hurt.png", 128, 4],
	"Night Golem-walk": ["../assets/enemies/golems/night-golem/walk.png", 128, 8],

	//Orcs
	"Orc-attack": ["../assets/enemies/orcs/orc/attack.png", 64, 8],
	"Orc-death": ["../assets/enemies/orcs/orc/death.png", 64, 8],
	"Orc-hurt": ["../assets/enemies/orcs/orc/hurt.png", 64, 6],
	"Orc-walk": ["../assets/enemies/orcs/orc/walk.png", 64, 6],

	"Blue Orc-attack": ["../assets/enemies/orcs/blue-orc/attack.png", 64, 8],
	"Blue Orc-death": ["../assets/enemies/orcs/blue-orc/death.png", 64, 8],
	"Blue Orc-hurt": ["../assets/enemies/orcs/blue-orc/hurt.png", 64, 6],
	"Blue Orc-walk": ["../assets/enemies/orcs/blue-orc/walk.png", 64, 6],

	"Orc Warrior-attack": ["../assets/enemies/orcs/orc-worrior/attack.png", 64, 8],
	"Orc Warrior-death": ["../assets/enemies/orcs/orc-worrior/death.png", 64, 8],
	"Orc Warrior-hurt": ["../assets/enemies/orcs/orc-worrior/hurt.png", 64, 6],
	"Orc Warrior-walk": ["../assets/enemies/orcs/orc-worrior/walk.png", 64, 6],

	//Skeletons
	"Skeleton-attack": ["../assets/enemies/skeletons/skeleton/attack.png", 64, 9],
	"Skeleton-death": ["../assets/enemies/skeletons/skeleton/death.png", 64, 6],
	"Skeleton-hurt": ["../assets/enemies/skeletons/skeleton/hurt.png", 64, 4],
	"Skeleton-walk": ["../assets/enemies/skeletons/skeleton/walk.png", 64, 6],

	"Golden Skeleton-attack": ["../assets/enemies/skeletons/golden-skeleton/attack.png", 64, 9],
	"Golden Skeleton-death": ["../assets/enemies/skeletons/golden-skeleton/death.png", 64, 6],
	"Golden Skeleton-hurt": ["../assets/enemies/skeletons/golden-skeleton/hurt.png", 64, 4],
	"Golden Skeleton-walk": ["../assets/enemies/skeletons/golden-skeleton/walk.png", 64, 6],

	"Skeleton Warrior-attack": ["../assets/enemies/skeletons/skeleton-worrior/attack.png", 64, 9],
	"Skeleton Warrior-death": ["../assets/enemies/skeletons/skeleton-worrior/death.png", 64, 6],
	"Skeleton Warrior-hurt": ["../assets/enemies/skeletons/skeleton-worrior/hurt.png", 64, 4],
	"Skeleton Warrior-walk": ["../assets/enemies/skeletons/skeleton-worrior/walk.png", 64, 6],

	//Slimes
	"Crystal Slime-attack": ["../assets/enemies/slimes/crystal-slime/attack.png", 64, 9],
	"Crystal Slime-death": ["../assets/enemies/slimes/crystal-slime/death.png", 64, 10],
	"Crystal Slime-hurt": ["../assets/enemies/slimes/crystal-slime/hurt.png", 64, 5],
	"Crystal Slime-walk": ["../assets/enemies/slimes/crystal-slime/walk.png", 64, 8],

	"Electric Slime-attack": ["../assets/enemies/slimes/electric-slime/attack.png", 64, 10],
	"Electric Slime-death": ["../assets/enemies/slimes/electric-slime/death.png", 64, 10],
	"Electric Slime-hurt": ["../assets/enemies/slimes/electric-slime/hurt.png", 64, 5],
	"Electric Slime-walk": ["../assets/enemies/slimes/electric-slime/walk.png", 64, 8],

	"Fire Slime-attack": ["../assets/enemies/slimes/fire-slime/attack.png", 64, 10],
	"Fire Slime-death": ["../assets/enemies/slimes/fire-slime/death.png", 64, 10],
	"Fire Slime-hurt": ["../assets/enemies/slimes/fire-slime/hurt.png", 64, 5],
	"Fire Slime-walk": ["../assets/enemies/slimes/fire-slime/walk.png", 64, 8],

	"Ghost Slime-attack": ["../assets/enemies/slimes/ghost-slime/attack.png", 64, 11],
	"Ghost Slime-death": ["../assets/enemies/slimes/ghost-slime/death.png", 64, 10],
	"Ghost Slime-hurt": ["../assets/enemies/slimes/ghost-slime/hurt.png", 64, 5],
	"Ghost Slime-walk": ["../assets/enemies/slimes/ghost-slime/walk.png", 64, 8],

	"Green Slime-attack": ["../assets/enemies/slimes/green-slime/attack.png", 64, 10],
	"Green Slime-death": ["../assets/enemies/slimes/green-slime/death.png", 64, 10],
	"Green Slime-hurt": ["../assets/enemies/slimes/green-slime/hurt.png", 64, 5],
	"Green Slime-walk": ["../assets/enemies/slimes/green-slime/walk.png", 64, 8],

	"Hell Slime-attack": ["../assets/enemies/slimes/hell-slime/attack.png", 64, 10],
	"Hell Slime-death": ["../assets/enemies/slimes/hell-slime/death.png", 64, 10],
	"Hell Slime-hurt": ["../assets/enemies/slimes/hell-slime/hurt.png", 64, 5],
	"Hell Slime-walk": ["../assets/enemies/slimes/hell-slime/walk.png", 64, 8],

	"Ice Slime-attack": ["../assets/enemies/slimes/ice-slime/attack.png", 64, 10],
	"Ice Slime-death": ["../assets/enemies/slimes/ice-slime/death.png", 64, 10],
	"Ice Slime-hurt": ["../assets/enemies/slimes/ice-slime/hurt.png", 64, 5],
	"Ice Slime-walk": ["../assets/enemies/slimes/ice-slime/walk.png", 64, 8],

	"Lava Slime-attack": ["../assets/enemies/slimes/lava-slime/attack.png", 64, 9],
	"Lava Slime-death": ["../assets/enemies/slimes/lava-slime/death.png", 64, 10],
	"Lava Slime-hurt": ["../assets/enemies/slimes/lava-slime/hurt.png", 64, 5],
	"Lava Slime-walk": ["../assets/enemies/slimes/lava-slime/walk.png", 64, 8],

	//Zombies
	"Zombie-attack": ["../assets/enemies/zombies/zombie/attack.png", 64, 10],
	"Zombie-death": ["../assets/enemies/zombies/zombie/death.png", 64, 9],
	"Zombie-hurt": ["../assets/enemies/zombies/zombie/hurt.png", 64, 4],
	"Zombie-walk": ["../assets/enemies/zombies/zombie/walk.png", 64, 6],

	"Night Zombie-attack": ["../assets/enemies/zombies/night-zombie/attack.png", 64, 10],
	"Night Zombie-death": ["../assets/enemies/zombies/night-zombie/death.png", 64, 9],
	"Night Zombie-hurt": ["../assets/enemies/zombies/night-zombie/hurt.png", 64, 4],
	"Night Zombie-walk": ["../assets/enemies/zombies/night-zombie/walk.png", 64, 6],

	"Viking Zombie-attack": ["../assets/enemies/zombies/viking-zombie/attack.png", 64, 10],
	"Viking Zombie-death": ["../assets/enemies/zombies/viking-zombie/death.png", 64, 9],
	"Viking Zombie-hurt": ["../assets/enemies/zombies/viking-zombie/hurt.png", 64, 4],
	"Viking Zombie-walk": ["../assets/enemies/zombies/viking-zombie/walk.png", 64, 6],
};

export const objectImages = {
	//Forest
	"Red Wildflower": "../assets/biomes/forest/flower/forest-flower-1.png",
	"Violet Cluster": "../assets/biomes/forest/flower/forest-flower-2.png",
	"Scarlet Cap": "../assets/biomes/forest/mushroom/forest-mushroom-1.png",
	"Chestnut Caps": "../assets/biomes/forest/mushroom/forest-mushroom-2.png",
	"Granite Block": "../assets/biomes/forest/rocks/forest-rock-1.png",
	"Mossy Boulder": "../assets/biomes/forest/rocks/forest-rock-2.png",
	"Split Boulder": "../assets/biomes/forest/rocks/forest-rock-3.png",
	"Green Elm": "../assets/biomes/forest/trees/forest-tree-1.png",
	"Weeping Willow": "../assets/biomes/forest/trees/forest-tree-2.png",
	"Apple Tree": "../assets/biomes/forest/trees/forest-tree-3.png",
	"Twisted Elm": "../assets/biomes/forest/trees/forest-tree-4.png",
	"Bare Elm": "../assets/biomes/forest/trees/forest-tree-5.png",

	//Desert
	"Sunbloom": "../assets/biomes/desert/flower/desert-flower-1.png",
	"Desert Rose": "../assets/biomes/desert/flower/desert-flower-2.png",
	"Sand Cap": "../assets/biomes/desert/mushroom/desert-mushroom-1.png",
	"Thorn Caps": "../assets/biomes/desert/mushroom/desert-mushroom-2.png",
	"Sandstone Pile": "../assets/biomes/desert/rocks/desert-rock-1.png",
	"Red Mesa": "../assets/biomes/desert/rocks/desert-rock-2.png",
	"Layered Shale": "../assets/biomes/desert/rocks/desert-rock-3.png",
	"Oasis Palm": "../assets/biomes/desert/trees/desert-tree-1.png",
	"Leaning Palm": "../assets/biomes/desert/trees/desert-tree-2.png",
	"Acacia": "../assets/biomes/desert/trees/desert-tree-3.png",
	"Fan Palm": "../assets/biomes/desert/trees/desert-tree-4.png",
	"Desert Ironwood": "../assets/biomes/desert/trees/desert-tree-5.png",
	"Saguaro": "../assets/biomes/desert/cacti/cactus-1.png",
	"Blooming Saguaro": "../assets/biomes/desert/cacti/cactus-2.png",

	//Plains
	"Daisy": "../assets/biomes/plains/flower/plains-flower-1.png",
	"Poppies": "../assets/biomes/plains/flower/plains-flower-2.png",
	"Golden Chanterelle": "../assets/biomes/plains/mushroom/plains-mushroom-1.png",
	"Meadow Caps": "../assets/biomes/plains/mushroom/plains-mushroom-2.png",
	"Pebble Bank": "../assets/biomes/plains/rocks/plains-rock-1.png",
	"Slate Boulder": "../assets/biomes/plains/rocks/plains-rock-2.png",
	"Stone Fin": "../assets/biomes/plains/rocks/plains-rock-3.png",
	"Silver Birch": "../assets/biomes/plains/trees/plains-tree-1.png",
	"Poplar": "../assets/biomes/plains/trees/plains-tree-2.png",
	"Meadow Elm": "../assets/biomes/plains/trees/plains-tree-3.png",
	"Golden Maple": "../assets/biomes/plains/trees/plains-tree-4.png",
	"Windblown Pine": "../assets/biomes/plains/trees/plains-tree-5.png",

	//Snow
	"Ice Lily": "../assets/biomes/snow/flower/snow-flower-1.png",
	"Frost Blossoms": "../assets/biomes/snow/flower/snow-flower-2.png",
	"Glacier Cap": "../assets/biomes/snow/mushroom/snow-mushroom-1.png",
	"Crystal Caps": "../assets/biomes/snow/mushroom/snow-mushroom-2.png",
	"Snowcap Boulder": "../assets/biomes/snow/rocks/snow-rock-1.png",
	"Glacier Shard": "../assets/biomes/snow/rocks/snow-rock-2.png",
	"Frozen Crag": "../assets/biomes/snow/rocks/snow-rock-3.png",
	"Alpine Fir": "../assets/biomes/snow/trees/snow-tree-1.png",
	"Frost Birch": "../assets/biomes/snow/trees/snow-tree-2.png",
	"Frozen Snag": "../assets/biomes/snow/trees/snow-tree-3.png",
	"Snow Spruce": "../assets/biomes/snow/trees/snow-tree-4.png",
	"Winter Maple": "../assets/biomes/snow/trees/snow-tree-5.png",

	"Sell Shop": "../assets/map/Shops/sell-shop.png",
	"Potion Shop": "../assets/map/Shops/potion-shop.png"
}

export const playerImages = {
	"attack": ["../assets/player/base/attack.png", 8],
	"idle": ["../assets/player/base/idle.png", 12],
	"walk_attack": ["../assets/player/base/walk-attack.png", 6],
	"walk": ["../assets/player/base/walk.png", 6]
};

export const hairstyles = [null, "hair1", "hair2", "hair3", "hair4"];

export const DEFAULT_EQUIPMENT = {
	weapon: "../assets/player/swords/basic-sword/attack.png"
};

export const armourLayers = {
	top: "../assets/player/tops/black-tshirt.png",
	trousers: "../assets/player/trousers/black-trousers.png",
	boots: "../assets/player/shoes/black-shoes.png"
};

const equipmentImages = new Map();

export function getEquipmentImage(path) {
	if (!equipmentImages.has(path)) {
		const image = new Image();
		image.src = path;
		equipmentImages.set(path, image);
	}
	return equipmentImages.get(path);
}

export function getWeaponImage(path, action) {
	if (action === "attack") return getEquipmentImage(path);
	if (action === "walk_attack") {
		const folder = path.slice(0, path.lastIndexOf("/") + 1);
		return getEquipmentImage(folder + "walk-attack.png");
	}
	return null;
}

export const boatSprite = {
	path: "../assets/player/boat/boat.png"
};

export const slotImages = {};
export const equipmentSlots = [
    { label: "Weapon", layer: "weapon", placeholder: "sword" },
    { label: "Tool", placeholder: "tool" },
    { label: "Chestplate", layer: "top", placeholder: "chestplate" },
    { label: "Leggings", layer: "trousers", placeholder: "leggings" },
    { label: "Boots", layer: "boots", placeholder: "boots" }
];

function ingotIcon(light, face, side) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" shape-rendering="crispEdges">
        <path fill="#201925" d="M2 16L8 8H26L31 15V21L24 26H2Z"/>
        <path fill="${light}" d="M5 16L9 10H25L21 16Z"/>
        <path fill="${face}" d="M4 17H21L23 24H4Z"/>
        <path fill="${side}" d="M22 16L26 11L29 16V20L24 23Z"/>
        <path fill="#fff" opacity=".75" d="M10 11H17L15 13H8ZM5 17H10V18H5Z"/>
        <path fill="#160f23" opacity=".25" d="M4 22H22V24H4Z"/>
    </svg>`;
    return "data:image/svg+xml," + encodeURIComponent(svg);
}

export const itemImages = {
    "Copper Ingot": ingotIcon("#ffca89", "#d97849", "#884335"),
    "Tin Ingot": ingotIcon("#e4e5d5", "#a2aaa4", "#576368"),
    "Iron Ingot": ingotIcon("#b6a8a2", "#76686a", "#433941"),
    "Silver Ingot": ingotIcon("#ffffff", "#cadff3", "#728da9"),
    "Cobalt Ingot": ingotIcon("#82bdff", "#4262ce", "#243979"),
    "Platinum Ingot": ingotIcon("#fff6ff", "#d8bfea", "#896eab"),
    "Titanium Ingot": ingotIcon("#b7c9ff", "#7585ae", "#453b76"),
    "Mithril Ingot": ingotIcon("#befff0", "#39d7bd", "#148486"),

	"Bone Sword": "../assets/items/weapons/bone-sword.png",
	"Bone": "../assets/items/ingredients/bone.png",
	"Binding": "../assets/items/ingredients/binding.png",
	"Sword Grip": "../assets/items/ingredients/sword-grip.png",
	"Armour Padding": "../assets/items/ingredients/armour-padding.png",
	"Spirit Crystal": "../assets/items/ingredients/spirit-crystal.png",
	"Mushroom Stew": "../assets/items/food/mushroom-stew.png",
	"Desert Rations": "../assets/items/food/desert-rations.png",
	"Frostberry Pie": "../assets/items/food/frostberry-pie.png",
	"Strength Potion": "../assets/items/potions/strength-potion.png",
	"Swiftness Potion": "../assets/items/potions/swiftness-potion.png",
	"Guard Potion": "../assets/items/potions/guard-potion.png",

	"Gold": "../assets/items/items/gold-coin.png",
	"Heart": "../assets/items/items/heart.png",
	"Wood Chestplate": "../assets/items/armour-icons/wood-chestplate.png",
	"Wood Leggings": "../assets/items/armour-icons/wood-leggings.png",
	"Wood Boots": "../assets/items/armour-icons/wood-boots.png",
	"Apple": "../assets/items/items/apple.png",
	"Wood": "../assets/items/items/wood.png",

	"Red Mushroom": "../assets/items/food/red-mushroom.png",
	"Sand Mushroom": "../assets/items/food/sand-mushroom.png",
	"Dates": "../assets/items/food/dates.png",
	"Cactus Fruit": "../assets/items/food/cactus-fruit.png",
	"Chanterelle": "../assets/items/food/chanterelle.png",
	"Birch Sap": "../assets/items/food/birch-sap.png",
	"Maple Sap": "../assets/items/food/maple-sap.png",
	"Glacier Cap": "../assets/items/food/glacier-cap.png",
	"Frostberry": "../assets/items/food/frostberry.png",
	"Healing Herb": "../assets/items/ingredients/healing-herb.png",
	"Bone Dust": "../assets/items/ingredients/bone-dust.png",
	"Sun Petal": "../assets/items/ingredients/sun-petal.png",
	"Ember Gel": "../assets/items/ingredients/ember-gel.png",
	"Meadow Nectar": "../assets/items/ingredients/meadow-nectar.png",
	"Slime Gel": "../assets/items/ingredients/slime-gel.png",
	"Frost Bloom": "../assets/items/ingredients/frost-bloom.png",
	"Spirit Essence": "../assets/items/ingredients/spirit-essence.png",
	"Coal": "../assets/items/minerals/coal.png",
	"Copper Ore": "../assets/items/minerals/copper-ore.png",
	"Tin Ore": "../assets/items/minerals/tin-ore.png",
	"Iron Ore": "../assets/items/minerals/iron-ore.png",
	"Silver Ore": "../assets/items/minerals/silver-ore.png",
	"Cobalt Ore": "../assets/items/minerals/cobalt-ore.png",
	"Platinum Ore": "../assets/items/minerals/platinum-ore.png",
	"Titanium Ore": "../assets/items/minerals/titanium-ore.png",
	"Mithril Ore": "../assets/items/minerals/mithril-ore.png",

	//Potion shop
	"Small Health Potion": "../assets/items/potions/small-healing-potion.png",
	"Medium Health Potion": "../assets/items/potions/medium-healing-potion.png",
	"Large Health Potion": "../assets/items/potions/large-healing-potion.png"
}

export const tileImages = {};

function itemPlaceholder(name) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 64;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#ffe4a4";
    ctx.textAlign = "center";
    ctx.font = "bold 16px monospace";
    const words = name.split(" ");
    words.forEach((word, i) => {
        const y = 36 + (i - (words.length - 1) / 2) * 16;
        ctx.fillText(word, 32, y, 62);
    });
    return canvas.toDataURL();
}

for (const metal of ["Copper", "Tin", "Iron", "Silver", "Cobalt", "Platinum", "Titanium", "Mithril"]) {
    const prefix = metal.toLowerCase();
    for (const piece of ["Chestplate", "Leggings", "Boots"]) {
        itemImages[metal + " " + piece] = "../assets/items/armour-icons/" + prefix + "-" + piece.toLowerCase() + ".png";
    }
    itemImages[metal + " Sword"] = "../assets/items/weapons/" + prefix + "-sword.png";
}

export function loadImages(callback) {
	if (DEFAULT_EQUIPMENT.weapon) {
		getWeaponImage(DEFAULT_EQUIPMENT.weapon, "attack");
		getWeaponImage(DEFAULT_EQUIPMENT.weapon, "walk_attack");
	}
	const pending = [];

	function load(path, itemName) {
		const image = new Image();
		pending.push(new Promise(resolve => {
			image.onload = resolve;
			image.onerror = () => {
				if (itemName) {
					image.dataset.placeholder = "true";
					image.onerror = resolve;
					image.src = itemPlaceholder(itemName);
					return;
				}
				console.error("Failed to load image", path);
				resolve();
			};
		}));
		image.src = path;
		return image;
	}

	for (let i = 1; i < hairstyles.length; i++) {
		hairstyles[i] = load("../assets/player/hair/" + hairstyles[i] + ".png");
	}
	for (const key in tileSources) tileImages[key] = load(tileSources[key]);
	for (const sprite of Object.values(sprites)) sprite[0] = load(sprite[0]);
	for (const key in objectImages) objectImages[key] = load(objectImages[key]);
	for (const sprite of Object.values(playerImages)) sprite[0] = load(sprite[0]);
	for (const { placeholder } of equipmentSlots) {
		slotImages[placeholder] = load("../assets/items/placeholders/" + placeholder + ".png");
	}
	for (const key in itemImages) itemImages[key] = load(itemImages[key], key);
	boatSprite.image = load(boatSprite.path);

	Promise.all(pending).then(() => callback());
}
