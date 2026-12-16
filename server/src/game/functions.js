import { shops, shopCurrency } from "../config/shop.js";
import { config } from "../config/config.js";
import { objectsByTile, players, getNextDropID, getNextEnemyID } from "./state.js";
import { equipmentRecipes, toolRecipes, equippableItems, woodenSword, woodenPickaxe } from "../config/armour.js";
import { getItemValue, itemRecipes, potionRecipes, smeltingRecipes } from "../config/items.js";

const size = config.TILE_SIZE;
const halfWidth = config.PLAYER_HITBOX_WIDTH / 2;
const halfHeight = config.PLAYER_HITBOX_HEIGHT / 2;

const shopTiles = {
    1000: { name: "Sell Shop", prompt: "sell items" },
    1002: shops.POTION_SHOP
};

const directions = [
    { x: 0, y: -1, name: "up" },
    { x: 0, y: 1, name: "down" },
    { x: -1, y: 0, name: "left" },
    { x: 1, y: 0, name: "right" }
];

function isBoatTile(tile) {
    if (tile === 0) return true;
    //Shoreline sprites have water underneath
    return tile >= 100 && tile <= 411 && tile % 100 <= 11;
}

const boatCellSize = size / 4;

function boatCellBlocked(map, x, y) {
    const tile = map[Math.floor(y / 4)]?.[Math.floor(x / 4)];
    if (tile === 0) return false;
    if (!isBoatTile(tile)) return true;

    const left = x % 4 === 0;
    const right = x % 4 === 3;
    const top = y % 4 === 0;
    const bottom = y % 4 === 3;

    //Each biome uses the same shoreline shapes
    switch (tile % 100) {
        case 0: return bottom;
        case 1: return bottom && left;
        case 2: return left;
        case 3: return top && left;
        case 4: return top;
        case 5: return top && right;
        case 6: return right;
        case 7: return bottom && right;
        case 8: return top || right;
        case 9: return bottom || right;
        case 10: return bottom || left;
        case 11: return top || left;
    }
}

export function getInteraction(player, map, occupied) {
    if (!player.inBoat) {
        for (let y = player.mapY - 1; y <= player.mapY + 1; y++) {
            for (let x = player.mapX - 1; x <= player.mapX + 1; x++) {
                const tile = map[y]?.[x];
                if (tile === 1005) return { smelting: true, x, y, prompt: "open smelting" };
                if (tile === 1004) return { customise: true, x, y, prompt: "customise your character" };
                if (tile === 1003) return { crafting: true, x, y, prompt: "open crafting" };
                const shop = shopTiles[tile];
                if (shop) return { shop, x, y, prompt: shop.prompt ?? "open " + shop.name };
            }
        }
    }

    let destination = null;
    for (const direction of directions) {
        const x = player.mapX + direction.x;
        const y = player.mapY + direction.y;
        const tile = map[y]?.[x];
        if (player.inBoat) {
            if (!config.PASSABLE_TILES.includes(tile)) continue;
            if (occupied.has(y * map[0].length + x)) continue;
        } else if (!isBoatTile(tile)) {
            continue;
        }

        if (!destination || direction.name === player.direction) {
            destination = { x, y, prompt: player.inBoat ? "leave the boat" : "board the boat" };
        }
    }
    return destination;
}

export function changeBoatState(player, destination, map) {
    player.inBoat = !player.inBoat;
    player.mapX = destination.x;
    player.mapY = destination.y;
    if (player.inBoat) {
        placeBoat(player, map);
        return;
    }
    player.pixelX = (destination.x + 0.5) * size;
    player.pixelY = (destination.y + 0.5) * size;
    player.targetX = player.pixelX;
    player.targetY = player.pixelY;
}

export function placeBoat(player, map) {
    const x = player.mapX * 4;
    const y = player.mapY * 4;
    const offset = boatCellSize / 2;
    const landLeft = boatCellBlocked(map, x, y + 1);
    const landRight = boatCellBlocked(map, x + 3, y + 1);
    const landTop = boatCellBlocked(map, x + 1, y);
    const landBottom = boatCellBlocked(map, x + 1, y + 3);

    player.pixelX = (player.mapX + 0.5) * size;
    player.pixelY = (player.mapY + 0.5) * size;
    if (landLeft) player.pixelX += offset;
    if (landRight) player.pixelX -= offset;
    if (landTop) player.pixelY += offset;
    if (landBottom) player.pixelY -= offset;

    //Avoid isolated corners
    if (!landLeft && !landRight && !landTop && !landBottom) {
        if (boatCellBlocked(map, x, y) || boatCellBlocked(map, x, y + 3)) player.pixelX += offset;
        if (boatCellBlocked(map, x + 3, y) || boatCellBlocked(map, x + 3, y + 3)) player.pixelX -= offset;
    }
    player.targetX = player.pixelX;
    player.targetY = player.pixelY;
}

export function overlapsTile(player, x, y) {
    const distanceX = Math.abs(player.pixelX - (x + 0.5) * size);
    const distanceY = Math.abs(player.pixelY - (y + 0.5) * size);
    return distanceX < size / 2 + halfWidth && distanceY < size / 2 + halfHeight;
}

export function inCombatRange(player, enemy, reach) {
    const dx = Math.abs(player.pixelX - enemy.pixelX);
    const dy = Math.abs(player.pixelY - enemy.pixelY);
    return dx <= reach && dy <= reach;
}

export function startKnockback(recipient, attacker, distance, now) {
    if (recipient.health <= 0 || distance <= 0) {
        recipient.knockback = null;
        return;
    }

    let dx = recipient.pixelX - attacker.pixelX;
    let dy = recipient.pixelY - attacker.pixelY;
    if (dx === 0 && dy === 0) {
        const facing = attacker.direction || "down";
        if (facing.includes("left")) dx = -1;
        if (facing.includes("right")) dx = 1;
        if (facing.includes("up")) dy = -1;
        if (facing.includes("down")) dy = 1;
    }

    const length = Math.hypot(dx, dy);
    recipient.knockback = {
        start: now,
        progress: 0,
        dx: distance * dx / length,
        dy: distance * dy / length,
        facing: recipient.direction || "down"
    };
}

export function advanceKnockback(entity, now, map, occupiedTiles, isEnemy) {
    const slide = entity.knockback;
    const elapsed = now - slide.start;
    const duration = isEnemy ? config.KNOCKBACK_DURATION_MS : config.PLAYER_KNOCKBACK_DURATION_MS;
    const time = Math.min(1, elapsed / duration);
    const progress = 1 - (1 - time) ** 2;
    const step = progress - slide.progress;
    slide.progress = progress;
    const position = movePlayer(entity, slide.dx * step, slide.dy * step, map, occupiedTiles, isEnemy);
    if (time === 1) {
        entity.knockback = null;
        position.newPixelX = Math.round(position.newPixelX * 1000000) / 1000000;
        position.newPixelY = Math.round(position.newPixelY * 1000000) / 1000000;
    }
    return position;
}

export function movePlayer(player, dx, dy, map, occupiedTiles, isEnemy = false) {
    const cellSize = player.inBoat ? boatCellSize : size;
    const radiusX = player.inBoat ? 17 : halfWidth;
    const radiusY = player.inBoat ? 21 : halfHeight;

    function blocked(x, y) {
        if (player.inBoat) return boatCellBlocked(map, x, y);
        const tile = map[y]?.[x];
        if (isEnemy && x === 1009 && y >= 1299 && y <= 1301) return true;
        if (!config.PASSABLE_TILES.includes(tile)) return true;
        return occupiedTiles.has(y * map[0].length + x);
    }

    function moveAxis(position, delta, crossPosition, horizontal) {
        if (delta === 0) return position;

        const radius = horizontal ? radiusX : radiusY;
        const crossRadius = horizontal ? radiusY : radiusX;
        const first = Math.floor((crossPosition - crossRadius) / cellSize);
        const last = Math.ceil((crossPosition + crossRadius) / cellSize) - 1;
        const direction = Math.sign(delta);
        const target = position + delta;
        const startEdge = position + direction * radius;
        const endEdge = target + direction * radius;

        //Check every cell entered by the leading edge
        let tile = Math.floor(startEdge / cellSize);
        if (direction < 0) tile = Math.ceil(startEdge / cellSize) - 1;
        while (direction > 0 ? tile * cellSize < endEdge : (tile + 1) * cellSize > endEdge) {
            for (let cross = first; cross <= last; cross++) {
                const x = horizontal ? tile : cross;
                const y = horizontal ? cross : tile;
                if (!blocked(x, y)) continue;

                if (direction > 0) return Math.max(position, tile * cellSize - radius);
                return Math.min(position, (tile + 1) * cellSize + radius);
            }
            tile += direction;
        }
        return target;
    }

    const newPixelX = moveAxis(player.pixelX, dx, player.pixelY, true);
    const newPixelY = moveAxis(player.pixelY, dy, newPixelX, false);
    return { newPixelX, newPixelY };
}

export function broadcast(data, wss, exclude) { //Send data to all clients
	const msg = JSON.stringify(data);
	for (const client of wss.clients) {
		if (client !== exclude && client.readyState === 1 /* WebSocket.OPEN */) {
			client.send(msg);
		}
	}
}

export function broadcastToNearby(entity, data, wss, players, exclude) {
	const msg = JSON.stringify(data);
	const entityPos = [entity.mapX, entity.mapY];

	for (const client of wss.clients) {
		if (client === exclude || client.readyState !== 1 /* WebSocket.OPEN */) continue;

		const player = players[client.playerId];
		if (player && isNearby(entityPos, [player.mapX, player.mapY])) {
			client.send(msg);
		}
	}
}

export async function saveProgress(player, supabase) {
	if (player.dbID === null) return;
	const { error } = await supabase
		.from("Characters")
		.update({
			health: Math.floor(player.health),
			mapX: player.mapX,
			mapY: player.mapY,
			inBoat: player.inBoat
		})
		.eq("id", player.dbID)
		.select();

	if (error) {
		console.log(`Failed to update stats for: ${player.username}: ${error.message}`);
	}
}
    
const STACK_SIZE = 99;
const SLOT_COUNT = 32;

export function inventorySpace(inventory, name) {
	let used = 0;
	for (const [key, item] of Object.entries(inventory)) {
		if (item.itemAmount <= 0) continue;
		used += key === shopCurrency ? 1 : Math.ceil(item.itemAmount / STACK_SIZE);
	}
	if (name === shopCurrency) {
		return used < SLOT_COUNT || inventory[name]?.itemAmount > 0 ? Infinity : 0;
	}
	const remainder = (inventory[name]?.itemAmount ?? 0) % STACK_SIZE;
	const partial = remainder ? STACK_SIZE - remainder : 0;
	return Math.max(0, SLOT_COUNT - used) * STACK_SIZE + partial;
}

export function stackAmount(total, index, name) {
	if (name === shopCurrency) return index === 0 ? total : 0;
	if (!Number.isSafeInteger(index) || index < 0 || index >= SLOT_COUNT) return 0;
	return Math.max(0, Math.min(STACK_SIZE, total - index * STACK_SIZE));
}

const itemWrites = new Map();

function changeItem(name, playerID, supabase, delta) {
	//Guest inventories exist only in memory
	if (playerID === null) return true;
	const key = playerID + "-" + name;
	const previous = itemWrites.get(key) ?? Promise.resolve();
	const pending = previous.then(async () => {
		const table = () => supabase.from("InventoryItems");
		const match = query => query.eq("playerID", playerID).eq("itemName", name);
		const { data, error } = await match(table().select("itemAmount"));
		if (error) throw error;
		const itemAmount = (data[0]?.itemAmount ?? 0) + delta;
		if (itemAmount < 0) return false;
		const result = data.length
			? await match(table().update({ itemAmount }))
			: await table().insert({ playerID, itemName: name, itemAmount });
		if (result.error) throw result.error;
		return true;
	}).catch(error => {
		console.error("Failed to save inventory item", name, error);
		return false;
	}).finally(() => {
		if (itemWrites.get(key) === pending) itemWrites.delete(key);
	});
	itemWrites.set(key, pending);
	return pending;
}

export function saveItem(name, playerID, supabase, amount = 1) {
	return changeItem(name, playerID, supabase, amount);
}

export function deleteItem(name, playerID, supabase, amount = 1) {
	return changeItem(name, playerID, supabase, -amount);
}

export async function restoreEquipment(inventory, saved, playerID, supabase) {
	const equipped = {};
	for (const entry of equippableItems) {
		if (saved?.[entry.slot] === entry.name && inventory[entry.name]?.itemAmount > 0) {
			equipped[entry.slot] = entry.name;
		}
	}
	for (const { name, slot } of [woodenSword, woodenPickaxe]) {
		if (equipped[slot]) continue;
		if (!inventory[name]?.itemAmount) {
			if (!await saveItem(name, playerID, supabase)) return null;
			inventory[name] = { itemName: name, itemAmount: 1 };
		}
		equipped[slot] = name;
	}
	return equipped;
}

export function attackStats(player, now) {
	const name = player.armour[player.activeSlot];
	const gear = equippableItems.find(entry => entry.name === name);
	const pickaxe = Boolean(gear?.pickaxe);
	const bonus = player.effects.strength > now ? 3 : 0;
	const damage = config.PLAYER_BASE_DAMAGE + (gear?.damage ?? 0) + bonus;
	return {
		pickaxe,
		damage: Math.ceil(pickaxe ? damage / 2 : damage),
		dropChance: pickaxe ? gear.dropChance : undefined,
		objectDamage: pickaxe ? gear.miningPower : 0
	};
}

export function changeArmour(player, name, equip) {
	const recipe = equippableItems.find(entry => entry.name === name);
	if (!recipe || busyInventories.has(player)) return false;

	const required = recipe.slot === "weapon" || recipe.slot === "tool";
	if (required && !equip) return false;
	if (recipe.slot === "tool" && !recipe.pickaxe) return false;
	const current = player.armour[recipe.slot];
	const item = player.inventory[name];
	if (!item) return false;
	if (equip) {
		if (current === name || item.itemAmount < 1) return false;
		item.itemAmount--;
		if (current && !inventorySpace(player.inventory, current)) {
			item.itemAmount++;
			return false;
		}
	} else if (current !== name || !inventorySpace(player.inventory, name)) {
		return false;
	}

	if (current) player.inventory[current].itemAmount++;
	player.armour[recipe.slot] = equip ? name : null;
	const worn = equipmentRecipes.filter(entry => player.armour[entry.slot] === entry.name);
	player.maxHealth = config.PLAYER_BASE_HEALTH;
	player.armourSpeedPercent = 0;
	for (const piece of worn) {
		player.maxHealth += piece.maxHealth ?? 0;
		player.armourSpeedPercent += piece.speedPercent ?? 0;
	}
	if (required) player.activeSlot = recipe.slot;
	player.health = Math.min(player.health, player.maxHealth);
	player.healthChanged = true;
	player.armourChanged = true;
	return true;
}

export const busyInventories = new WeakSet();

export async function craftItem(player, name, supabase, station, max) {
	let recipes;
	if (station?.shop === shops.POTION_SHOP) recipes = potionRecipes;
	else if (station?.crafting) recipes = [...equipmentRecipes, ...toolRecipes, ...itemRecipes];
	else if (station?.smelting) recipes = Object.values(smeltingRecipes).flat();
	else return { error: "Move closer to the station" };
	const item = recipes.find(entry => entry.name === name);
	if (!item || busyInventories.has(player)) return { error: "Cannot craft right now" };

	let amount = max ? Infinity : 1;
	const costs = {};
	for (const [material, cost] of Object.entries(item.recipe)) {
		const owned = player.inventory[material]?.itemAmount ?? 0;
		if (owned < cost) return { error: "Not enough " + material };
		amount = Math.min(amount, Math.floor(owned / cost));
	}
	//Spending ingredients can free slots for the finished items
	const remaining = { ...player.inventory };
	while (amount > 0) {
		for (const [material, cost] of Object.entries(item.recipe)) {
			costs[material] = cost * amount;
			remaining[material] = { itemAmount: player.inventory[material].itemAmount - costs[material] };
		}
		const space = inventorySpace(remaining, name);
		if (space >= amount) break;
		amount = space;
	}
	if (!amount) return { error: "Inventory full" };
	const error = await exchangeItems(player, supabase, costs, name, amount);
	return { error, amount: error ? 0 : amount };
}

export async function exchangeItems(player, supabase, costs, name, amount = 1) {
	if (busyInventories.has(player)) return "Inventory busy";
	const inventory = player.inventory;
	const ingredients = Object.entries(costs);
	const afterCost = { ...inventory };
	if (!ingredients.length) return "Invalid recipe";
	for (const [material, cost] of ingredients) {
		if (!Number.isSafeInteger(cost) || cost <= 0) return "Invalid recipe";
		const available = inventory[material]?.itemAmount ?? 0;
		if (available < cost) return "Not enough " + material;
		afterCost[material] = { itemAmount: available - cost };
	}
	if (name && inventorySpace(afterCost, name) < amount) return "Inventory full";

	busyInventories.add(player);
	try {
		const paid = [];
		for (const [material, cost] of ingredients) {
			if (!await deleteItem(material, player.dbID, supabase, cost)) break;
			paid.push([material, cost]);
		}
		if (paid.length !== ingredients.length || (name && !await saveItem(name, player.dbID, supabase, amount))) {
			let refundFailed = false;
			for (const [material, cost] of paid) {
				if (!await saveItem(material, player.dbID, supabase, cost)) {
					inventory[material].itemAmount -= cost;
					refundFailed = true;
				}
			}
			return refundFailed ? "Refund incomplete" : "No items spent";
		}

		for (const [material, cost] of ingredients) inventory[material].itemAmount -= cost;
		if (!name) return null;
		const item = inventory[name] ??= { itemName: name, itemAmount: 0, itemValue: getItemValue(name) };
		item.itemAmount += amount;
		return null;
	} finally {
		busyInventories.delete(player);
	}
}

export async function updateStats(key, newValue, supabase) {
	const { data, error } = await supabase
		.from("Statistics")
		.update({ value: newValue })
		.eq("key", key)
		.select(); 

	if (error) {
		console.log(`Failed to update metric '${key}':`, error.message);
	}
}

export function spawnEnemy(enemies, PASSABLE_TILES, MAP, enemyID, TILE_SIZE, biome, spawnLocation, enemyStats, biomes) {
	const x = Math.floor(Math.random() * 2500); // 0–2499
	const y = Math.floor(Math.random() * 1750); // 0–1749

	if (!biomes[biome].includes(MAP[y][x])) {
		return null; // Invalid tile, cancel spawn
	}

	enemies[enemyID] = {
		id: enemyID,
		mapX: x,
		mapY: y,
		pixelX: x * TILE_SIZE,
		pixelY: y * TILE_SIZE,
		targetX: x * TILE_SIZE,
		targetY: y * TILE_SIZE,
		movingX: 0,
		movingY: 0,
		health: enemyStats.health[0],
		maxHealth: enemyStats.health[1],
		location: spawnLocation,
		name: enemyStats.name,
		damage: enemyStats.damage,
		attackInterval: enemyStats.attackInterval,
		nextAttackTime: 0,
		knockbackDistance: enemyStats.knockbackDistance,
		speed: enemyStats.speed
	};

	return enemyID;
}

export function rollObjectDrops(object, oldHealth, stats, dropChance) {
    const { dropRolls, possibleDrops } = stats;
    const before = Math.floor((object.maxHealth - oldHealth) * dropRolls / object.maxHealth);
    const after = Math.floor((object.maxHealth - object.health) * dropRolls / object.maxHealth);
    if (Math.random() * 100 >= dropChance) return [];

    //Use the object drop chances as weights for one stack
    let totalWeight = 0;
    for (const drop of possibleDrops) totalWeight += drop.chance;

    let roll = Math.random() * totalWeight;
    const quantity = Math.max(1, after - before);
    for (const drop of possibleDrops) {
        roll -= drop.chance;
        if (roll < 0) return [{ ...drop, quantity }];
    }
    return [];
}

export function getAttackObject(player, map, pickaxe) {
    if (!pickaxe) return null;
    const reach = size * 1.2;
    const width = map[0].length;
    let target = null;
    for (let y = player.mapY - 1; y <= player.mapY + 1; y++) {
        for (let x = player.mapX - 1; x <= player.mapX + 1; x++) {
            const object = objectsByTile.get(y * width + x);
            if (!object || !object.health || object.health < 0) continue;
            if (Math.abs(player.pixelX - object.pixelX) >= reach) continue;
            if (Math.abs(player.pixelY - object.pixelY) >= reach) continue;
            if (!target || object.id < target.id) target = object;
        }
    }
    return target;
}

export function getNearbyObjects(player, map, previousX, previousY) {
    const updates = [];
    const radiusX = Math.ceil(config.VISIBLE_TILES_X / 2) + 2;
    const radiusY = Math.ceil(config.VISIBLE_TILES_Y / 2) + 2;
    const width = map[0].length;
    for (let y = player.mapY - radiusY; y <= player.mapY + radiusY; y++) {
        if (y < 0 || y >= map.length) continue;
        for (let x = player.mapX - radiusX; x <= player.mapX + radiusX; x++) {
            if (x < 0 || x >= width) continue;
            if (Math.abs(x - previousX) <= radiusX && Math.abs(y - previousY) <= radiusY) continue;
            const object = objectsByTile.get(y * width + x);
            if (!object) continue;
            updates.push({
                type: "object",
                id: object.id,
                mapX: x,
                mapY: y,
                pixelX: object.pixelX,
                pixelY: object.pixelY,
                health: object.health,
                maxHealth: object.maxHealth,
                name: object.name
            });
        }
    }
    return updates;
}

// When player connects or changes significant area, send all nearby drops
export function sendNearbyDrops(player, drops, wss) {
    for (const dropID in drops) {
        const drop = drops[dropID];

        if (isNearby([player.mapX, player.mapY], [drop.mapX, drop.mapY])) {
            if (player.ws && player.ws.readyState === 1) {
                player.ws.send(JSON.stringify({
                    type: "drop",
                    id: drop.id,
                    name: drop.name,
                    mapX: drop.mapX,
                    mapY: drop.mapY,
                    pixelX: drop.pixelX,
                    pixelY: drop.pixelY
                }));
            }
        }
    }
}

export function spawnObject(objects, PASSABLE_TILES, MAP, objectID, TILE_SIZE, biome, spawnLocation, objectStats, biomes) {
	const x = Math.floor(Math.random() * 2500); // 0–2499
	const y = Math.floor(Math.random() * 1750); // 0–1749

	// Check if current tile is in correct biome
	if (!biomes[biome].includes(MAP[y][x])) {
		return null; // Invalid tile, cancel spawn
	}

	// Check if current tile is only base passable tiles (1, 2, 3, or 4)
	if (!PASSABLE_TILES.includes(MAP[y][x])) {
		return null; // Object should only spawn on center tiles
	}

	for (const id in players) {
		if (overlapsTile(players[id], x, y)) return null;
	}

	// Check if all surrounding tiles (4 directions) are also passable
	const adjacentTiles = [
		{ x: x, y: y - 1 },  // Up
		{ x: x, y: y + 1 },  // Down
		{ x: x - 1, y: y },  // Left
		{ x: x + 1, y: y }   // Right
	];

	for (const tile of adjacentTiles) {
		// Check bounds
		if (tile.y < 0 || tile.y >= MAP.length || tile.x < 0 || tile.x >= MAP[0].length) {
			return null; // Out of bounds
		}

		// Check if adjacent tile is passable
		const adjacentTileValue = MAP[tile.y][tile.x];
		if (!PASSABLE_TILES.includes(adjacentTileValue) && !biomes[biome].includes(adjacentTileValue)) {
			return null; // Adjacent tile not passable
		}
	}

	const tileKey = y * MAP[0].length + x;
	if (objectsByTile.has(tileKey)) return null;

	objects[objectID] = {
		id: objectID,
		mapX: x,
		mapY: y,
		pixelX: (x * TILE_SIZE) + (Math.floor(TILE_SIZE / 2)),
		pixelY: (y * TILE_SIZE) + (Math.floor(TILE_SIZE / 2)),
		health: objectStats.health[0],
		maxHealth: objectStats.health[1],
		location: spawnLocation,
		name: objectStats.name,
	};

	objectsByTile.set(tileKey, objects[objectID]);
	return objectID;
}

export function getMap(mapY, mapX, MAP, VISIBLE_TILES_X, VISIBLE_TILES_Y) { //Get visible map area
	if (VISIBLE_TILES_X % 2 === 0) VISIBLE_TILES_X -= 1; //Make odd
	if (VISIBLE_TILES_Y % 2 === 0) VISIBLE_TILES_Y -= 1; //Make odd

	const halfY = Math.floor(VISIBLE_TILES_Y / 2); //Half visible Y
	const halfX = Math.floor(VISIBLE_TILES_X / 2); //Half visible X

	const output = [];
	for (let i = mapY - halfY - 2; i <= mapY + halfY + 2; i++) {
		const row = [];
		for (let j = mapX - halfX - 2; j <= mapX + halfX + 2; j++) {
			try { row.push(MAP[i][j]); }
			catch { row.push(-1); } //Out of bounds
		}
		output.push(row);
	}
	return output;
}

export function isNearby(coord1, coord2) {
	const dx = Math.abs(coord1[0] - coord2[0]);
	const dy = Math.abs(coord1[1] - coord2[1]);
	return dx + dy <= 50;
}

export function spawnDrop(dropData, x, y, id, drops, TILE_SIZE, offsetX = 0, offsetY = 0) {
	// Apply offset to position the drop on adjacent tiles
	const finalX = x + (offsetX * TILE_SIZE);
	const finalY = y + (offsetY * TILE_SIZE);

	const itemValue = dropData.health ?? getItemValue(dropData.name);

	drops[id] = {
		id: id,
		name: dropData.name,
		quantity: dropData.quantity ?? dropData.amount ?? 1,
		mapX: Math.floor(finalX / TILE_SIZE),
		mapY: Math.floor(finalY / TILE_SIZE),
		pixelX: finalX,
		pixelY: finalY,
		value: itemValue
	}
}