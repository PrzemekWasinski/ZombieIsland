import { players, enemies, destroyedObjects, drops, getNextDropID, getNextEnemyID, objects, objectsByTile, getNextObjectID } from "./state.js";
import { config } from "../config/config.js";
import { inCombatRange, startKnockback, advanceKnockback, getInteraction, movePlayer, spawnEnemy, getMap, isNearby, spawnDrop, saveProgress, saveItem, spawnObject, broadcastToNearby, getNearbyObjects } from "./functions.js";

export function startGame(wss, TILE_SIZE, VISIBLE_TILES_X, VISIBLE_TILES_Y, PASSABLE_TILES, PLAYER_SPAWN, ENEMY_SPAWNS, OBJECT_SPAWNS, MAP, supabase, biomes) {
    const occupiedTiles = objectsByTile;
    for (const object of Object.values(objects)) {
        occupiedTiles.set(object.mapY * MAP[0].length + object.mapX, object);
    }

    const views = new WeakMap();
    const radiusX = Math.ceil(VISIBLE_TILES_X / 2) + 2;
    const radiusY = Math.ceil(VISIBLE_TILES_Y / 2) + 2;

    function inView(viewer, entity) {
        return Math.abs(viewer.mapX - entity.mapX) <= radiusX &&
            Math.abs(viewer.mapY - entity.mapY) <= radiusY;
    }

    function updateEnemyPosition(enemy, newPixelX, newPixelY, action) {
        enemy.pixelX = newPixelX;
        enemy.pixelY = newPixelY;
        enemy.mapX = Math.floor(enemy.pixelX / TILE_SIZE);
        enemy.mapY = Math.floor(enemy.pixelY / TILE_SIZE);
        enemy.targetX = enemy.pixelX;
        enemy.targetY = enemy.pixelY;

        enemy.action = action;
    }

    function sendFrame(viewer, updates, playerChanges, activeEnemies) {
        const socket = viewer.ws;
        if (!socket || socket.readyState !== 1) return;
        if (!views.has(socket)) {
            views.set(socket, { players: new Set(), enemies: new Set() });
        }
        const view = views.get(socket);
        for (const id in players) {
            const player = players[id];
            if (player === viewer) continue;
            if (!inView(viewer, player)) {
                if (view.players.delete(player.id)) updates.push({ type: "leave", id: player.id });
                continue;
            }
            if (!view.players.has(player.id)) {
                view.players.add(player.id);
                updates.push({
                    type: "join",
                    player: {
                        id: player.id, username: player.username, level: player.level,
                        mapX: player.mapX, mapY: player.mapY,
                        pixelX: player.pixelX, pixelY: player.pixelY,
                        targetX: player.pixelX, targetY: player.pixelY,
                        health: player.health, maxHealth: player.maxHealth,
                        direction: player.direction, action: player.action, inBoat: player.inBoat,
                        messages: player.messages, isTyping: player.isTyping,
                        knockbackFacing: player.knockback?.facing
                    }
                });
            } else if (playerChanges.has(player.id)) {
                updates.push(playerChanges.get(player.id));
            }
        }

        for (const id of view.players) {
            if (!players[id]) view.players.delete(id);
        }
        for (const id of view.enemies) {
            const enemy = enemies[id];
            if (!enemy || !inView(viewer, enemy)) {
                view.enemies.delete(id);
                if (enemy) updates.push({ type: "enemyLeave", id });
            }
        }
        for (const enemy of activeEnemies) {
            if (!inView(viewer, enemy)) continue;
            const entering = !view.enemies.has(enemy.id);
            if (!entering && !enemy.action) continue;
            const update = {
                type: "enemy", id: enemy.id,
                pixelX: enemy.pixelX, pixelY: enemy.pixelY,
                direction: enemy.direction, action: enemy.action || "rest",
                knockedBack: Boolean(enemy.knockback)
            };
            if (entering) {
                view.enemies.add(enemy.id);
                update.name = enemy.name;
                update.health = enemy.health;
                update.maxHealth = enemy.maxHealth;
                update.level = enemy.level;
            }
            updates.push(update);
        }
        if (updates.length) socket.send(JSON.stringify(updates));
    }

    let locationData = {};
    let objectData = {};

    for (const key of Object.keys(ENEMY_SPAWNS)) {
        locationData[key] = 0;
    }

    for (const key of Object.keys(OBJECT_SPAWNS)) {
        objectData[key] = 0;
    }


    let newDrops = new Set();
    let newObjects = new Set();

    setInterval(() => {
        //Clear tracking sets at start of each tick
        newDrops.clear();
        newObjects.clear();

        const currentTime = Date.now();
        const MESSAGE_LIFETIME = 5000;

        //Handle dead enemies
        const deadEnemies = Object.keys(enemies).filter(id => enemies[id].health <= 0);

        for (const id of deadEnemies) {
            const enemy = enemies[id];
            const loc = enemy.location;
            locationData[loc]--;

            for (let i = 0; i < ENEMY_SPAWNS[loc].enemyStats.possibleDrops.length; i++) {
                let possibleDrop = ENEMY_SPAWNS[loc].enemyStats.possibleDrops[i]
                const rolls = possibleDrop.roll || 1;

                // Roll multiple times based on the roll property
                for (let r = 0; r < rolls; r++) {
                    const rand = Math.floor(Math.random() * 100) + 1;
                    if (rand < possibleDrop.chance) {
                        const dropID = getNextDropID();
                        spawnDrop(possibleDrop, enemy.pixelX, enemy.pixelY, dropID, drops, TILE_SIZE);
                        newDrops.add(dropID); //Track new drop
                    }
                }
            }

            delete enemies[id];
        }

        for (const id of destroyedObjects) {
            const object = objects[id];
            const loc = object.location;
            objectData[loc]--;

            for (let i = 0; i < OBJECT_SPAWNS[loc].objectStats.possibleDrops.length; i++) {
                let possibleDrop = OBJECT_SPAWNS[loc].objectStats.possibleDrops[i]
                const rolls = possibleDrop.roll || 1;

                // Roll multiple times based on the roll property
                for (let r = 0; r < rolls; r++) {
                    const rand = Math.floor(Math.random() * 100) + 1;
                    if (rand < possibleDrop.chance) {
                        const dropID = getNextDropID();
                        spawnDrop(possibleDrop, object.pixelX, object.pixelY, dropID, drops, TILE_SIZE);
                        newDrops.add(dropID); // Track new drop
                    }
                }
            }

            occupiedTiles.delete(object.mapY * MAP[0].length + object.mapX);
            delete objects[id];
        }
        destroyedObjects.clear();

        //Broadcast only NEW drops 
        for (const dropID of newDrops) {
    		const drop = drops[dropID];
    		if (drop) {
    			broadcastToNearby(drop, {
    				type: "drop",
    				id: drop.id,
    				name: drop.name,
    				mapX: drop.mapX,
    				mapY: drop.mapY,
    				pixelX: drop.pixelX,
    				pixelY: drop.pixelY,
    			}, wss, players);
    		}
        }

        //Spawn enemies if needed
        const spawnKeys = Object.keys(ENEMY_SPAWNS);
        const objectKeys = Object.keys(OBJECT_SPAWNS);

        for (const key of spawnKeys) {
            const spawnData = ENEMY_SPAWNS[key];
            let tries = 0;

            while (locationData[key] < spawnData.enemyAmount && tries < 10) {
                const newID = spawnEnemy(enemies, PASSABLE_TILES, MAP, getNextEnemyID(), TILE_SIZE, spawnData.biome, key, spawnData.enemyStats, biomes);
                if (newID !== null) {
                    locationData[key]++;
                }
                tries++;
            }
        }

        for (const key of objectKeys) {
            const spawnData = OBJECT_SPAWNS[key];
            let tries = 0;

            while (objectData[key] < spawnData.objectAmount && tries < 10) {
                const newID = spawnObject(objects, PASSABLE_TILES, MAP, getNextObjectID(), TILE_SIZE, spawnData.biome, key, spawnData.objectStats, biomes);
                if (newID !== null) {
                    newObjects.add(newID);
                    objectData[key]++;
                }
                tries++;
            }
        }

        //Broadcast only new objects
        for (const objectID of newObjects) {
            const object = objects[objectID];
            if (object) {
                broadcastToNearby(object, {
                    type: "object",
                    id: object.id,
                    mapX: object.mapX,
                    mapY: object.mapY,
                    pixelX: object.pixelX,
                    pixelY: object.pixelY,
                    health: object.health,
                    maxHealth: object.maxHealth,
                    name: object.name,
                }, wss, players);
            }
        }



        const frames = new Map();
        const playerChanges = new Map();
        const activeEnemies = [];
        const activePlayers = Object.values(players);

        for (const id in players) { //Update all players
            const player = players[id];

            let playerMoved = false; //Track if player  moved
            let actionChanged = false; //Track if action changed

            while (player.messages.length && currentTime - player.messages[0].timestamp >= MESSAGE_LIFETIME) {
                player.messages.shift();
            }

            let position;
            const sliding = Boolean(player.knockback);
            if (sliding) {
                position = advanceKnockback(player, currentTime, MAP, occupiedTiles, false);
                actionChanged = true;
            } else {
                let velocityX = 0;
                let velocityY = 0;

                if (player.movingUp) velocityY = -player.speed;
                else if (player.movingDown) velocityY = player.speed;
                if (player.movingLeft) velocityX = -player.speed;
                else if (player.movingRight) velocityX = player.speed;

                // Calculate direction based on movement
                if (player.movingUp) player.direction = "up";
                else if (player.movingDown) player.direction = "down";
                else if (player.movingLeft) player.direction = "left";
                else if (player.movingRight) player.direction = "right";

                // Set action based on movement and track if it changed
                // Don't override action if player is attacking
                const previousAction = player.action;

                if (player.action === "attack" && player.attackStartTime) {
                    const elapsed = currentTime - player.attackStartTime;
                    if (elapsed >= config.PLAYER_ATTACK_COOLDOWN_MS) {
                        // Attack animation finished, clear it
                        player.action = null; // Will be set below based on movement
                        player.attackStartTime = null;
                        actionChanged = true; // Force broadcast of action change
                    }
                }

                if (player.action !== "attack") {
                    if (velocityX !== 0 || velocityY !== 0) {
                        player.action = "walk";
                    } else {
                        player.action = "idle";
                    }
                }
                if (previousAction !== player.action) {
                    actionChanged = true;
                }

                if (velocityX !== 0 && velocityY !== 0) { //Normalize diagonal speed
                    const normalizer = 1 / Math.sqrt(2);
                    velocityX *= normalizer;
                    velocityY *= normalizer;
                }

                position = movePlayer(player, velocityX, velocityY, MAP, occupiedTiles);
            }
            const { newPixelX, newPixelY } = position;

            if (newPixelX !== player.pixelX || newPixelY !== player.pixelY) { //Update position if moved
                player.pixelX = newPixelX;
                player.pixelY = newPixelY;
                player.mapX = Math.floor(player.pixelX / TILE_SIZE);
                player.mapY = Math.floor(player.pixelY / TILE_SIZE);
                player.targetX = player.pixelX;
                player.targetY = player.pixelY;
                playerMoved = true;
            }

            if (Math.floor(player.health) < 1) {
                player.mapX = PLAYER_SPAWN[0]
                player.mapY = PLAYER_SPAWN[1]
                player.pixelX = (PLAYER_SPAWN[0] * TILE_SIZE) + (Math.floor(TILE_SIZE / 2))
                player.pixelY = (PLAYER_SPAWN[1] * TILE_SIZE) + (Math.floor(TILE_SIZE / 2))
                player.targetX = (PLAYER_SPAWN[0] * TILE_SIZE) + (Math.floor(TILE_SIZE / 2))
                player.targetY = (PLAYER_SPAWN[1] * TILE_SIZE) + (Math.floor(TILE_SIZE / 2))
                player.health = player.maxHealth;
                player.knockback = null;
                player.inBoat = false; 
                playerMoved = true; 
            }

            // Only regenerate and send map if player moved to a new tile
            const updates = [];
            frames.set(player, updates);
            let sendMap = false;
            if (player.lastMapX !== player.mapX || player.lastMapY !== player.mapY) {
                updates.push(...getNearbyObjects(player, MAP, player.lastMapX, player.lastMapY));
                player.map = getMap(player.mapY, player.mapX, MAP, VISIBLE_TILES_X, VISIBLE_TILES_Y);
                player.lastMapX = player.mapX;
                player.lastMapY = player.mapY;
                sendMap = true;
            }

            const interaction = player.knockback ? null : getInteraction(player, MAP, occupiedTiles);
            const prompt = interaction?.prompt ?? "";
            const promptChanged = player.interactionPrompt !== prompt;
            player.interactionPrompt = prompt;

            // Only send self updates when something actually changed
            const ws_client = player.ws;
            if (ws_client && ws_client.readyState === 1 && (sliding || playerMoved || player.healthChanged || sendMap || promptChanged)) {
                const selfUpdatePayload = {
                    hit: player.hit,
                    knockbackFacing: player.knockback?.facing ?? null,
                    type: "update",
                    id: player.id,
                    mapX: player.mapX,
                    mapY: player.mapY,
                    pixelX: player.pixelX,
                    pixelY: player.pixelY,
                    targetX: player.targetX,
                    targetY: player.targetY,
                    map: sendMap ? player.map : undefined,
                    interactionPrompt: promptChanged ? prompt : undefined,
                    health: player.health,
                    inBoat: player.inBoat
                };
                updates.push(selfUpdatePayload);
            }

            //Only broadcast to other players if this player moved, health changed, or action changed
            if (playerMoved || sendMap || player.healthChanged || actionChanged) {
                const othersUpdatePayload = {
                    hit: player.hit,
                    knockbackFacing: player.knockback?.facing ?? null,
                    type: "update",
                    id: player.id,
                    mapX: player.mapX,
                    mapY: player.mapY,
                    pixelX: player.pixelX,
                    pixelY: player.pixelY,
                    targetX: player.targetX,
                    targetY: player.targetY,
                    health: player.health,
                    maxHealth: player.healthChanged ? player.maxHealth : undefined,
                    inBoat: player.inBoat,
                    direction: player.direction,
                    action: player.action
                };
                playerChanges.set(player.id, othersUpdatePayload);

                player.healthChanged = false;
                player.hit = undefined;
            }
        }

        for (const enemyID in enemies) { //Update all enemies
            const enemy = enemies[enemyID];
            enemy.action = null;
            if (enemy.knockback) {
                activeEnemies.push(enemy);
                const position = advanceKnockback(enemy, currentTime, MAP, occupiedTiles, true);
                const action = enemy.knockback ? "hurt" : "walk";
                updateEnemyPosition(enemy, position.newPixelX, position.newPixelY, action);
                continue;
            }
            const readyToAttack = currentTime >= enemy.nextAttackTime && enemy.damage > 0;
            let attackTarget = null;
            let target = null;
            let closestDistance = Infinity;
            for (const player of activePlayers) {
                if (!isNearby([enemy.mapX, enemy.mapY], [player.mapX, player.mapY])) continue;

                if (readyToAttack && inCombatRange(player, enemy, config.ENEMY_ATTACK_RANGE)) {
                    if (currentTime - player.lastDamagedTime >= config.PLAYER_INVULNERABILITY_MS) {
                        attackTarget = player;
                        break;
                    }
                }

                const dx = Math.abs(player.pixelX - enemy.pixelX);
                const dy = Math.abs(player.pixelY - enemy.pixelY);
                const distance = Math.max(dx, dy);
                if (distance < closestDistance) {
                    closestDistance = distance;
                    target = player;
                }
            }
            if (attackTarget || target) activeEnemies.push(enemy);
            if (attackTarget) {
                const dx = attackTarget.pixelX - enemy.pixelX;
                const dy = attackTarget.pixelY - enemy.pixelY;
                if (Math.abs(dx) > Math.abs(dy)) enemy.direction = dx > 0 ? "right" : "left";
                else if (dy !== 0) enemy.direction = dy > 0 ? "down" : "up";
                else if (!enemy.direction) enemy.direction = "down";

                enemy.nextAttackTime = currentTime + enemy.attackInterval;
                attackTarget.health = Math.max(0, attackTarget.health - enemy.damage);
                attackTarget.lastDamagedTime = currentTime;
                attackTarget.healthChanged = true;
                attackTarget.hit = true;
                startKnockback(attackTarget, enemy, config.PLAYER_KNOCKBACK_DISTANCE, currentTime);
                updateEnemyPosition(enemy, enemy.pixelX, enemy.pixelY, "attack");
                continue;
            }
            if (!target) continue;

            // Store old position
            const oldPixelX = enemy.pixelX;
            const oldPixelY = enemy.pixelY;

            let velocityX = 0;
            let velocityY = 0;
            if (!inCombatRange(target, enemy, config.ENEMY_ATTACK_RANGE)) {
                const dx = target.pixelX - enemy.pixelX;
                const dy = target.pixelY - enemy.pixelY;
                const distance = Math.hypot(dx, dy);
                const speed = Math.min(enemy.speed, distance);
                velocityX = dx / distance * speed;
                velocityY = dy / distance * speed;

                const horizontal = dx > 0 ? "right" : "left";
                const vertical = dy > 0 ? "down" : "up";
                if (Math.abs(dx) > Math.abs(dy) * 2) enemy.direction = horizontal;
                else if (Math.abs(dy) > Math.abs(dx) * 2) enemy.direction = vertical;
                else enemy.direction = vertical + "-" + horizontal;
            }

            let newPixelX = enemy.pixelX + velocityX;
            let newPixelY = enemy.pixelY + velocityY;

            const currentTileX = Math.floor(enemy.pixelX / TILE_SIZE);
            const currentTileY = Math.floor(enemy.pixelY / TILE_SIZE);
            const newTileX = Math.floor(newPixelX / TILE_SIZE);
            const newTileY = Math.floor(newPixelY / TILE_SIZE);

            if (newTileX !== currentTileX) { //Check horizontal collision

                const checkX = newTileX;
                const checkY = currentTileY;

                const isBlockedCoordinate =
                    (checkY === 1301 && checkX === 1009) ||
                    (checkY === 1300 && checkX === 1009) ||
                    (checkY === 1299 && checkX === 1009);

                const tile = MAP[checkY]?.[checkX];
                const isPassable = PASSABLE_TILES.includes(tile) && !occupiedTiles.has(checkY * MAP[0].length + checkX);

                if (
                    checkY < 0 || checkY >= MAP.length || checkX < 0 || checkX >= MAP[0].length ||
                    !isPassable ||
                    isBlockedCoordinate
                ) {
                    newPixelX = velocityX > 0 ? currentTileX * TILE_SIZE + TILE_SIZE - 1 : currentTileX * TILE_SIZE;
                }
            }

            if (newTileY !== currentTileY) { //Check vertical collision
                const checkX = currentTileX;
                const checkY = newTileY;

                const isBlockedCoordinate =
                    (checkY === 1301 && checkX === 1009) ||
                    (checkY === 1300 && checkX === 1009) ||
                    (checkY === 1299 && checkX === 1009);

                const tile = MAP[checkY]?.[checkX];
                const isPassable = PASSABLE_TILES.includes(tile) && !occupiedTiles.has(checkY * MAP[0].length + checkX);

                if (
                    checkY < 0 || checkY >= MAP.length || checkX < 0 || checkX >= MAP[0].length ||
                    !isPassable ||
                    isBlockedCoordinate
                ) {
                    newPixelY = velocityY > 0 ? currentTileY * TILE_SIZE + TILE_SIZE - 1 : currentTileY * TILE_SIZE;
                }
            }

            if (newTileX !== currentTileX && newTileY !== currentTileY) { //Check diagonal collision
                const checkX = newTileX;
                const checkY = newTileY;

                const tile = MAP[checkY]?.[checkX];
                const isPassable = PASSABLE_TILES.includes(tile) && !occupiedTiles.has(checkY * MAP[0].length + checkX);

                if (
                    checkY < 0 || checkY >= MAP.length || checkX < 0 || checkX >= MAP[0].length ||
                    !isPassable
                ) {
                    newPixelX = enemy.pixelX;
                    newPixelY = enemy.pixelY;
                }
            }

            if (newPixelX !== oldPixelX || newPixelY !== oldPixelY) {
                updateEnemyPosition(enemy, newPixelX, newPixelY, "walk");
            }
        }

        for (const [player, updates] of frames) {
            sendFrame(player, updates, playerChanges, activeEnemies);
        }

        let deadDrops = []

        for (const dropID in drops) {
            const drop = drops[dropID]

            for (const playerID in players) {
                const player = players[playerID]
                const dx = Math.abs(player.pixelX - drop.pixelX);
                const dy = Math.abs(player.pixelY - drop.pixelY);
                if (dx < TILE_SIZE * 0.4 && dy < TILE_SIZE * 0.4) {
                    //Check if drop is gold/health
                    if (drop.name === "Heart") {
                        player.health = Math.min(player.maxHealth, player.health + drop.value);
                        player.healthChanged = true;
                        deadDrops.push(dropID);

                        // Send update to player
                        if (player.ws && player.ws.readyState === 1) {
                            player.ws.send(JSON.stringify({
                                type: "update",
                                id: player.id,
                                inventory: player.inventory,
                                gold: player.gold,
                                health: player.health,
                            }));
                        }
                        break;
                    }

                    if (drop.name === "Gold") {
                        player.gold += drop.value;
                        deadDrops.push(dropID);

                        // Send update to player
                        if (player.ws && player.ws.readyState === 1) {
                            player.ws.send(JSON.stringify({
                                type: "update",
                                id: player.id,
                                inventory: player.inventory,
                                gold: player.gold,
                                health: player.health,
                            }));
                        }
                        break;
                    }

                    //If not add it to inventory
                    if (!player.inventory[drop.name]) {
                        player.inventory[drop.name] = {
                            itemName: drop.name,
                            itemAmount : 1,
                            itemValue: drop.value || 10 // Store the item's sell value
                        };

                        saveItem(drop.name, player.dbID, supabase);
                    } else {
                        // Check if adding would exceed 999 limit
                        if (player.inventory[drop.name].itemAmount >= 999) {
                            continue; // Skip this drop, inventory full for this item
                        }
                        player.inventory[drop.name].itemAmount++;
                        // Update value if it doesn't exist (for old items)
                        if (!player.inventory[drop.name].itemValue) {
                            player.inventory[drop.name].itemValue = drop.value || 10;
                        }
                        saveItem(drop.name, player.dbID, supabase);
                    }

                    //Save immediately to database

                    deadDrops.push(dropID);

                    // Send inventory update only to this player
                    if (player.ws && player.ws.readyState === 1) {
                        player.ws.send(JSON.stringify({
                            type: "update",
                            id: player.id,
                            inventory: player.inventory,
                            gold: player.gold,
                            health: player.health,
                        }));
                    }
                    break; //One player picks it up
                }
            }
        }

        for (let i = 0; i < deadDrops.length; i++) {
            const dropID = deadDrops[i];
            const drop = drops[dropID];

            // Broadcast drop deletion to nearby players
            if (drop) {
                broadcastToNearby(drop, {
                    type: "dropDelete",
                    id: dropID
                }, wss, players);
            }

            delete drops[dropID];
        }
    }, 20);

    setInterval(() => { 
        for (const id in players) {
            const player = players[id];
            saveProgress(player, supabase);
    }
    }, 5_000);
}