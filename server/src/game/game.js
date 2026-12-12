import { players, enemies, enemyNextID, drops, getNextDropID, getNextEnemyID, objects, getNextObjectID } from "./state.js";
import { config } from "../config/config.js";
import { inCombatRange, startKnockback, advanceKnockback, getInteraction, getOccupiedTiles, movePlayer, broadcast, spawnEnemy, getMap, isNearby, spawnDrop, updateStats, saveProgress, saveItem, spawnObject, broadcastToNearby, sendNearbyObjects } from "./functions.js";

export function startGame(wss, TILE_SIZE, VISIBLE_TILES_X, VISIBLE_TILES_Y, PASSABLE_TILES, PLAYER_SPAWN, ENEMY_SPAWNS, OBJECT_SPAWNS, MAP, supabase, biomes) {
    function sendEnemyPosition(enemy, newPixelX, newPixelY, action) {
        enemy.pixelX = newPixelX;
        enemy.pixelY = newPixelY;
        enemy.mapX = Math.floor(enemy.pixelX / TILE_SIZE);
        enemy.mapY = Math.floor(enemy.pixelY / TILE_SIZE);
        enemy.targetX = enemy.pixelX;
        enemy.targetY = enemy.pixelY;

        broadcastToNearby(enemy, {
            type: "enemy",
            id: enemy.id,
            mapX: enemy.mapX,
            mapY: enemy.mapY,
            pixelX: enemy.pixelX,
            pixelY: enemy.pixelY,
            targetX: enemy.targetX,
            targetY: enemy.targetY,
            health: enemy.health,
            maxHealth: enemy.maxHealth,
            name: enemy.name,
            level: enemy.level,
            direction: enemy.direction,
            knockedBack: Boolean(enemy.knockback),
            action
        }, wss, players);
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

        //Clean up old chat messages (older than 5 seconds)
        const currentTime = Date.now();
        const MESSAGE_LIFETIME = 5000; // 5 seconds
        for (const id in players) {
            const player = players[id];
            if (player.messages && player.messages.length > 0) {
                player.messages = player.messages.filter(msg =>
                    currentTime - msg.timestamp < MESSAGE_LIFETIME
                );
            }
        }

        //Handle dead enemies
        const deadEnemies = Object.keys(enemies).filter(id => enemies[id].health <= 0);
        const deadObjects = Object.keys(objects).filter(id => objects[id].health <= 0);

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

        for (const id of deadObjects) {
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

            delete objects[id];
        }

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



        const occupiedTiles = getOccupiedTiles(objects, MAP);

        for (const id in players) { //Update all players
            const player = players[id];

            let playerMoved = false; //Track if player  moved
            let actionChanged = false; //Track if action changed

            for (let i = player.messages.length - 1; i >= 0; i--) {
                if (player.messages[i] && Date.now() - player.messages[i].timestamp > 3000) {
                    player.messages.splice(i, 1);
                }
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
            let sendMap = false;
            if (player.lastMapX !== player.mapX || player.lastMapY !== player.mapY) {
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
            if (ws_client && ws_client.readyState === 1 && (sliding || playerMoved || player.healthChanged || sendMap || promptChanged || player.messages.length > 0)) {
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
                    username: player.username,
                    level: player.level,
                    gold: player.gold,
                    inBoat: player.inBoat,
                    messages: player.messages,
                    inventory: player.inventory
                };
                ws_client.send(JSON.stringify(selfUpdatePayload));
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
                    username: player.username,
                    level: player.level,
                    gold: player.gold,
                    inBoat: player.inBoat,
                    messages: player.messages,
                    direction: player.direction,
                    action: player.action,
                    //No inventory for others
                };
                broadcast(othersUpdatePayload, wss, ws_client);

                // Only send nearby objects when player moves to a new tile (not every pixel)
                if (sendMap) {
                    sendNearbyObjects(players[id], objects, wss)
                }

                player.healthChanged = false;
                player.hit = undefined;
            }
        }

        for (const enemyID in enemies) { //Update all enemies
            const enemy = enemies[enemyID];
            if (enemy.knockback) {
                const position = advanceKnockback(enemy, currentTime, MAP, occupiedTiles, true);
                const action = enemy.knockback ? "hurt" : "walk";
                sendEnemyPosition(enemy, position.newPixelX, position.newPixelY, action);
                continue;
            }
            const readyToAttack = currentTime >= enemy.nextAttackTime && enemy.damage > 0;
            let attackTarget = null;
            let target = null;
            let closestDistance = Infinity;
            for (const playerID in players) {
                const player = players[playerID];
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
                sendEnemyPosition(enemy, enemy.pixelX, enemy.pixelY, "attack");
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

                let isPassable = PASSABLE_TILES.includes(MAP[checkY][checkX]);

                // Check for objects blocking the path
                for (const id in objects) {
                    const object = objects[id];
                    if (object.mapX === checkX && object.mapY === checkY) {
                        isPassable = false;
                        break;
                    }
                }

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

                let isPassable = PASSABLE_TILES.includes(MAP[checkY][checkX]);

                // Check for objects blocking the path
                for (const id in objects) {
                    const object = objects[id];
                    if (object.mapX === checkX && object.mapY === checkY) {
                        isPassable = false;
                        break;
                    }
                }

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

                let isPassable = PASSABLE_TILES.includes(MAP[checkY][checkX]);

                // Check for objects blocking the path
                for (const id in objects) {
                    const object = objects[id];
                    if (object.mapX === checkX && object.mapY === checkY) {
                        isPassable = false;
                        break;
                    }
                }

                if (
                    checkY < 0 || checkY >= MAP.length || checkX < 0 || checkX >= MAP[0].length ||
                    !isPassable
                ) {
                    newPixelX = enemy.pixelX;
                    newPixelY = enemy.pixelY;
                }
            }

            if (newPixelX !== oldPixelX || newPixelY !== oldPixelY) {
                sendEnemyPosition(enemy, newPixelX, newPixelY, "walk");
            }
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