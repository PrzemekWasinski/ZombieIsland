import { WebSocketServer } from "ws";
import http from "http";
import { createClient } from "@supabase/supabase-js";
import { inCombatRange, startKnockback, getInteraction, placeBoat, changeBoatState, broadcast, updateStats, getMap, deleteItem, broadcastToNearby, getAttackObject, getNearbyObjects, sendNearbyDrops, saveProgress, spawnDrop, saveItem, exchangeItems, changeArmour, restoreEquipment, attackStats, rollObjectDrops, craftItem, busyInventories, stackAmount } from "../game/functions.js";
import { players, enemies, getNextId, objectsByTile, destroyedObjects, drops, getNextDropID } from "../game/state.js";
import { startGame } from "../game/game.js";
import { shops, shopCurrency } from "../config/shop.js";
import { armourRecipes, weaponRecipes, tools, woodenSword } from "../config/armour.js";
import { items, materials, healingAmounts, itemRecipes, potionRecipes, smeltingRecipes, isConsumable, getHealthRestore, getItemValue } from "../config/items.js";

function readAppearance(value) {
	if (!value || !Number.isInteger(value.style) || value.style < 0 || value.style > 4) return null;
	const { style, skin, eyes, hair } = value;
	const validHex = colour => typeof colour === "string" && /^#[0-9a-f]{6}$/i.test(colour);
	if (![skin, eyes, hair].every(validHex)) return null;
	return { style, skin, eyes, hair };
}

const getSerializablePlayer = (player) => {
	if (!player) {
		return null;
	}

	const { ws, ...serializablePlayer } = player;
	return serializablePlayer;
};

function sendInventoryUpdate(player, droppedStack, armour) {
	if (player.ws.readyState !== 1) return;
	player.ws.send(JSON.stringify({
		type: "update",
		id: player.id,
		health: player.health,
		maxHealth: player.maxHealth,
		inventory: player.inventory,
		droppedStack,
		armour,
		activeSlot: player.activeSlot
	}));
}

export async function startWebSocket(config, url, apiKey) {
	const worldStartedAt = Date.now();
	const { TILE_SIZE, VISIBLE_TILES_X, VISIBLE_TILES_Y, PASSABLE_TILES, PLAYER_SPAWN, ENEMY_SPAWNS, OBJECT_SPAWNS, MAP, biomes } = config;

	const server = http.createServer();
	const wss = new WebSocketServer({ server });

	//Discard disconnected guests even if the browser never sends a close frame
	const guestHeartbeat = setInterval(() => {
		for (const ws of wss.clients) {
			if (ws.userId !== null || ws.readyState !== 1) continue;
			if (ws.awaitingPong) {
				ws.terminate();
				continue;
			}
			ws.awaitingPong = true;
			ws.ping();
		}
	}, 30000);
	wss.on("close", () => clearInterval(guestHeartbeat));

	const supabase = createClient(url, apiKey);

	function updatePlayerCount() {
		const accounts = Object.values(players).filter(player => player.dbID !== null);
		return updateStats("active_players", accounts.length, supabase);
	}

	await updatePlayerCount();

	server.listen(8080, () => {
		console.log("WebSocket server running");
	});

	wss.on("connection", (ws) => {
		let playerId = null;
		let authStarted = false;

		ws.on("message", async (message) => {
			try {
				const data = JSON.parse(message);

				//Handle user authentication
				if (data.type === "auth") {
					if (authStarted) return;
					authStarted = true;
					const guest = data.guest === true;
					const id = getNextId();
					const inventory = {};
					let appearance = null;
					let characterData;
					if (guest) {
						ws.userId = null;
						ws.on("pong", () => { ws.awaitingPong = false; });
						characterData = {
							username: "Guest",
							mapX: PLAYER_SPAWN[0],
							mapY: PLAYER_SPAWN[1],
							health: config.PLAYER_BASE_HEALTH,
							inBoat: false
						};
					} else {
						const { data: userData, error } = await supabase.auth.getUser(data.token);

						if (error || !userData.user) {
							console.error("Authentication failed:", error?.message);
							return ws.close();
						}

						ws.userId = userData.user.id;
						appearance = readAppearance(userData.user.user_metadata?.appearance);

						// Check if this user is already connected and disconnect the old session
						for (const existingPlayerId in players) {
							const existingPlayer = players[existingPlayerId];
							if (existingPlayer.dbID === ws.userId) {
								// Broadcast leave message for the old session
								broadcast({
									type: "leave",
									id: existingPlayer.id
								}, wss);

								// Close the old websocket connection
								if (existingPlayer.ws && existingPlayer.ws.readyState === 1) {
									existingPlayer.ws.close();
								}

								// Remove the old player from memory
								delete players[existingPlayerId];
								await updatePlayerCount();
								break;
							}
						}

						const { data: character, error: fetchError } = await supabase
							.from("Characters")
							.select("*")
							.eq("id", ws.userId)
							.single();

						if (fetchError || !character) {
							console.error("Failed to retrieve player data:", fetchError?.message);
							return ws.close();
						}

						characterData = character;
						//Move returning players off blocked tiles
						const savedTile = MAP[character.mapY]?.[character.mapX];
						if (!character.inBoat && !PASSABLE_TILES.includes(savedTile)) {
							[characterData.mapX, characterData.mapY] = PLAYER_SPAWN;
						}
						const { data: inv, error: invError } = await supabase
							.from("InventoryItems")
							.select("*")
							.eq("playerID", ws.userId);

						if (invError) {
							console.error("Failed to load inventory", invError);
							return ws.close();
						}
						if (inv) {
							for (let i = 0; i < inv.length; i++) {
								if (!Object.hasOwn(items, inv[i].itemName)) continue;
								inventory[inv[i].itemName] = {
									itemName: inv[i].itemName,
									itemAmount: inv[i].itemAmount
								}
							}
						}

						//Import legacy balances only when no inventory record exists
						const legacyGold = Number(characterData.gold);
						if (!inventory.Gold && legacyGold > 0) {
							if (!await saveItem("Gold", ws.userId, supabase, legacyGold)) return ws.close();
							inventory.Gold = { itemName: "Gold", itemAmount: legacyGold };
						}
					}

					const equipped = await restoreEquipment(inventory, guest ? null : data.armour, ws.userId, supabase);
					if (!equipped || ws.readyState !== 1) return ws.close();
					playerId = id;
					ws.playerId = id;
					players[id] = {
						id,
						ws, //Attach websocket connection
						dbID: ws.userId,
						mapX: characterData.mapX,
						mapY: characterData.mapY,
						pixelX: (characterData.mapX * TILE_SIZE) + (Math.floor(TILE_SIZE / 2)), //Centers the player on their tile position
						pixelY: (characterData.mapY * TILE_SIZE) + (Math.floor(TILE_SIZE / 2)),
						targetX: (characterData.mapX * TILE_SIZE) + (Math.floor(TILE_SIZE / 2)),
						targetY: (characterData.mapY * TILE_SIZE) + (Math.floor(TILE_SIZE / 2)),
						health: characterData.health,
						maxHealth: config.PLAYER_BASE_HEALTH,
						armourSpeedPercent: 0,
						armour: {},
						activeSlot: "weapon",
						effects: {},
						appearance,
						damage: config.PLAYER_BASE_DAMAGE,
						map: getMap(characterData.mapY, characterData.mapX, MAP, VISIBLE_TILES_X, VISIBLE_TILES_Y),
						movingUp: false,
						movingDown: false,
						movingLeft: false,
						movingRight: false,
						lastMapX: characterData.mapX,
						lastMapY: characterData.mapY,
						username: characterData.username,
						inBoat: characterData.inBoat,
						messages: [],
						inventory: inventory,
						healthChanged: false,
						direction: "down",
						action: "idle",
						ready: true,
						lastAttackTime: 0,
						attackStartTime: null,
						lastDamagedTime: 0
					};

					const joining = players[id];
					for (const name of Object.values(equipped)) changeArmour(joining, name, true);
					joining.activeSlot = "weapon";
					joining.health = Math.min(characterData.health, joining.maxHealth);
					if (players[id].inBoat) placeBoat(players[id], MAP);
					const serializableNewPlayer = getSerializablePlayer(players[id]);

					console.log(`${characterData.username} connected and authenticated.`);
					//Send the initial state before the first game tick
					ws.send(JSON.stringify({
						type: "init",
						armourRecipes,
						weaponRecipes,
						tools,
						woodenSword,
						consumables: Object.keys(items).filter(isConsumable),
						materials,
						healingAmounts,
						itemRecipes,
						potionRecipes,
						shopCurrency,
						serverTime: Date.now() - worldStartedAt,
						chatLimit: config.CHAT_LIMIT,
						attackCooldown: config.PLAYER_ATTACK_COOLDOWN_MS,
						id,
						player: serializableNewPlayer //Send only this player's data
					}));

					ws.send(JSON.stringify(getNearbyObjects(players[id], MAP)));
					sendNearbyDrops(players[id], drops, wss);
					if (!guest) await updatePlayerCount();

					// Broadcast join message to all players as a system message
					broadcast({
						type: "systemMessage",
						text: `${characterData.username} joined the game`,
						timestamp: Date.now(),
						color: "yellow"
					}, wss);

					return;
				}

				//Handle key input
				if (data.type === "keydown") {
					//Check if player is authenticated first
					if (playerId === null) {
						return;
					}

					const player = players[playerId];
					if (!player) {
						return;
					}

					if (busyInventories.has(player) && ["deleteItem", "sellItem", "consumeItem", "buyItem"].includes(data.dir)) {
						return;
					}

					//Handle movement keys
					if (data.dir === "up") { 
						player.movingUp = data.pressed; 
					}
					else if (data.dir === "down") { 
						player.movingDown = data.pressed; 
					}
					else if (data.dir === "left") { 
						player.movingLeft = data.pressed; 
					}
					else if (data.dir === "right") { 
						player.movingRight = data.pressed; 
					}
					else if (data.dir === "selectGear" && data.pressed) {
						if (data.slot !== "weapon" && data.slot !== "tool") return;
						if (!player.armour[data.slot]) return;
						player.activeSlot = data.slot;
						ws.send(JSON.stringify({ type: "update", id: player.id, activeSlot: player.activeSlot }));
					}
					else if (data.dir === "attack" && data.pressed) {
						const currentTime = Date.now();

						if (currentTime - player.lastAttackTime < config.PLAYER_ATTACK_COOLDOWN_MS) {
							return; // Still on cooldown, ignore this attack
						}

						player.lastAttackTime = currentTime;
						player.action = "attack"; // Set action to attack
						player.attackStartTime = currentTime; // Track when attack started

						// Broadcast attack to nearby players only (not to attacker - they control their own animation)
						const attackUpdate = {
							newSwing: true,
							activeSlot: player.activeSlot,
							type: "update",
							id: player.id,
							username: player.username,
							mapX: player.mapX,
							mapY: player.mapY,
							pixelX: player.pixelX,
							pixelY: player.pixelY,
							action: player.action,
							direction: player.direction
						};

						broadcastToNearby(player, attackUpdate, wss, players);

						const { pickaxe, damage, objectDamage, dropChance } = attackStats(player, currentTime);
						let attackHit = false;

						for (const enemyID in enemies) {
							if (attackHit) break; // Only attack one target

							const enemy = enemies[enemyID];
							if (inCombatRange(player, enemy, config.PLAYER_ATTACK_RANGE)) {
								const oldHealth = enemy.health;
								enemy.health = Math.max(0, enemy.health - damage);
								
								//Only broadcast if health actually changed
								if (enemy.health !== oldHealth) {
									startKnockback(enemy, player, enemy.knockbackDistance, currentTime);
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
										direction: enemy.direction,
										knockedBack: Boolean(enemy.knockback),
										hit: true,
										damageDealt: damage,
										action: "hurt"
									}, wss, players);
								}
								attackHit = true;
							}
						}

						//Attack objects if no enemy was hit
						if (!attackHit) {
							const object = getAttackObject(player, MAP, pickaxe);
							if (object) {
								const oldHealth = object.health;
								object.health = Math.max(0, object.health - objectDamage);
								if (object.health === 0) destroyedObjects.add(object.id);

								//Only broadcast if health actually changed
								if (object.health !== oldHealth) {
									object.lastHitTime = Date.now(); // Track when object was hit for flash effect

									const stats = OBJECT_SPAWNS[object.location].objectStats;
									const rewards = rollObjectDrops(object, oldHealth, stats, dropChance);
									for (const reward of rewards) {
										const dropID = getNextDropID();
										const offsets = [[0, -1], [0, 1], [-1, 0], [1, 0]];
										const [dx, dy] = object.health === 0 ? [0, 0] : offsets[Math.floor(Math.random() * 4)];
										spawnDrop(reward, object.pixelX, object.pixelY, dropID, drops, TILE_SIZE, dx, dy);
										const drop = drops[dropID];
										broadcastToNearby(drop, {
											type: "drop", id: drop.id, name: drop.name,
											mapX: drop.mapX, mapY: drop.mapY,
											pixelX: drop.pixelX, pixelY: drop.pixelY
										}, wss, players);
									}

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
										damageDealt: objectDamage,
										lastHitTime: object.lastHitTime
									}, wss, players);
								}
							}
						}
					} 
					else if (data.dir === "interact" && data.pressed && !player.knockback) {
						const interaction = getInteraction(player, MAP, objectsByTile);
						if (!interaction) return;

						const shop = interaction.shop;
						if (interaction.customise) {
							ws.send(JSON.stringify({ type: "customise", x: interaction.x, y: interaction.y }));
						} else if (interaction.smelting) {
							ws.send(JSON.stringify({ type: "smelting", x: interaction.x, y: interaction.y, recipes: smeltingRecipes }));
						} else if (interaction.crafting) {
							ws.send(JSON.stringify({ type: "crafting", x: interaction.x, y: interaction.y }));
						} else if (!shop) {
							changeBoatState(player, interaction, MAP);
						} else if (shop.inventory) {
							ws.send(JSON.stringify({
								type: "shop",
								x: interaction.x,
								y: interaction.y,
								name: shop.name,
								inventory: shop.inventory
							}));
						} else {
							const prices = {};
							for (const name of Object.keys(items)) prices[name] = getItemValue(name);
							ws.send(JSON.stringify({ type: "sell", prices }));
						}
					} else if (data.dir === "customise" && data.pressed) {
						const appearance = readAppearance(data.appearance);
						if (!appearance || player.knockback || !getInteraction(player, MAP, objectsByTile)?.customise) return;
						player.appearance = appearance;
						broadcastToNearby(player, { type: "appearance", id: player.id, appearance }, wss, players);
					} else if ((data.dir === "equip" || data.dir === "unequip") && data.pressed) {
						if (changeArmour(player, data.item, data.dir === "equip")) {
							sendInventoryUpdate(player, undefined, player.armour);
						}
					} else if (data.dir === "craft" && data.pressed) {
						const station = getInteraction(player, MAP, objectsByTile);
						const result = station && !player.knockback
							? await craftItem(player, data.item, supabase, station, data.max === true)
							: { error: "Move closer to the station" };
						sendInventoryUpdate(player);
						if (ws.readyState === 1) {
							ws.send(JSON.stringify({ type: "craftResult", ...result, item: data.item }));
						}
					} else if (data.dir === "message" && data.pressed) {
						if (typeof data.message !== "string" || data.message.length > config.CHAT_LIMIT || !data.message.trim()) return;
						const targetPlayer = players[playerId];
						if (targetPlayer && targetPlayer.dbID === data.playerID) {
							targetPlayer.messages.push({
								text: data.message,
								timestamp: Date.now()
							});

							// Broadcast global chat message to ALL players
							broadcast({
								type: "chatMessage",
								playerID: targetPlayer.id,
								username: targetPlayer.username,
								message: data.message,
								timestamp: Date.now()
							}, wss);

						}
					} else if (data.dir === "deleteItem") {
						const targetPlayer = players[playerId];
						if (targetPlayer && targetPlayer.dbID === data.playerID && targetPlayer.inventory[data.item]) {
							const itemName = targetPlayer.inventory[data.item].itemName;

							// Check if item amount is greater than 0
							const item = targetPlayer.inventory[data.item];
							const amount = data.stackIndex === undefined ? 1 : stackAmount(item.itemAmount, data.stackIndex, itemName);
							if (data.stackIndex !== undefined && data.stackAmount !== amount) return;
							if (amount > 0 && item.itemAmount >= amount) {
								//Find a nearby tile for the dropped item
								const validTiles = [0, ...PASSABLE_TILES];
								const adjacentOffsets = [
									{ x: 0, y: -1 },  // Up
									{ x: 0, y: 1 },   // Down
									{ x: -1, y: 0 },  // Left
									{ x: 1, y: 0 },   // Right
									{ x: 0, y: 0 }    // Same tile (player's position)
								];

								let dropPosition = null;

								// Check each adjacent tile for validity
								for (const offset of adjacentOffsets) {
									const checkX = targetPlayer.mapX + offset.x;
									const checkY = targetPlayer.mapY + offset.y;

									// Check bounds
									if (checkY >= 0 && checkY < MAP.length && checkX >= 0 && checkX < MAP[0].length) {
										const tileValue = MAP[checkY][checkX];

										// Check if tile is a valid base tile
										if (validTiles.includes(tileValue)) {
											dropPosition = { x: checkX, y: checkY, offsetX: offset.x, offsetY: offset.y };
											break;
										}
									}
								}

								// If valid position found, drop the item
								if (dropPosition) {
									// Remove item from inventory
									try {
										item.itemAmount -= amount;
										sendInventoryUpdate(targetPlayer, { key: data.item, index: data.stackIndex });
										const { pixelX, pixelY } = targetPlayer;
										const success = await deleteItem(itemName, targetPlayer.dbID, supabase, amount);
										if (success) {
											// Create drop at valid tile position
											const dropID = getNextDropID();
											const dropData = { name: itemName, quantity: amount };

											// Spawn drop on the valid tile
											spawnDrop(dropData, pixelX, pixelY, dropID, drops, TILE_SIZE, dropPosition.offsetX, dropPosition.offsetY);

											// Broadcast new drop to nearby players
											const drop = drops[dropID];
											if (drop) {
												broadcastToNearby(drop, {
													type: "drop",
													id: drop.id,
													name: drop.name,
													mapX: drop.mapX,
													mapY: drop.mapY,
													pixelX: drop.pixelX,
													pixelY: drop.pixelY
												}, wss, players);
											}
										} else {
											item.itemAmount += amount;
											sendInventoryUpdate(targetPlayer);
										}
									} catch (err) {
										console.error("Failed to drop item:", err);
									}
								}
							}
						}
					} else if (data.dir === "buyItem") {
						const shop = getInteraction(player, MAP, objectsByTile)?.shop;
						if (shop !== shops.POTION_SHOP) return;
						const product = shop.inventory[data.item];
						if (!product?.itemValue) return;
						await exchangeItems(player, supabase, { [shopCurrency]: product.itemValue }, product.itemName);
						sendInventoryUpdate(player);
					} else if (data.dir === "sellItem") {
						if (data.item === shopCurrency) return;
						const shop = getInteraction(player, MAP, objectsByTile)?.shop;
						if (!shop || shop.inventory || !player.inventory[data.item]?.itemAmount) return;
						const value = getItemValue(data.item);
						if (!value) return;
						await exchangeItems(player, supabase, { [data.item]: 1 }, shopCurrency, value);
						sendInventoryUpdate(player);
					} else if (data.dir === "consumeItem" && data.pressed) {
						const item = player.inventory[data.item];
						if (!item || item.itemAmount < 1 || !isConsumable(item.itemName)) return;
						const effect = items[item.itemName].effect;
						if (player.health <= 0 || (!effect && player.health >= player.maxHealth)) return;
						if (effect && player.effects[effect] > Date.now()) return;

						const heal = getHealthRestore(item.itemName);
						item.itemAmount--;
						if (effect) {
							player.effects[effect] = Date.now() + 60000;
							ws.send(JSON.stringify({ type: "effect", effect, duration: 60000 }));
						} else {
							player.health = Math.min(player.maxHealth, player.health + heal);
						}
						player.healthChanged = true;
						sendInventoryUpdate(player);

						const saved = await deleteItem(item.itemName, player.dbID, supabase);
						if (!saved) console.error("Failed to save consumed item", item.itemName);
						saveProgress(player, supabase);
					}
				}

				//Handle typing indicator
				if (data.type === "typing") {
					if (playerId === null) {
						return;
					}

					const player = players[playerId];
					if (!player) {
						return;
					}

					player.isTyping = data.isTyping === true;

					// Broadcast typing status to nearby players
					broadcastToNearby(player, {
						type: "typing",
						id: playerId,
						isTyping: player.isTyping
					}, wss, players, ws);
				}
			} catch (error) {
				console.error("Error processing message:", error);
			}
		});

		ws.on("close", async () => {
			if (playerId !== null) {
				const leavingPlayer = players[playerId];
				if (!leavingPlayer) return;
				const username = leavingPlayer.username;

				console.log(`Player ${username} disconnected.`);

				// Broadcast leave message to all remaining players as a system message
				broadcast({
					type: "systemMessage",
					text: `${username} left the game`,
					timestamp: Date.now(),
					color: "yellow"
				}, wss);

				delete players[playerId];
				if (leavingPlayer.dbID !== null) await updatePlayerCount();

				broadcast({
					type: "leave",
					id: playerId
				}, wss);
			}
		});

		//Handle WebSocket errors
		ws.on("error", (error) => {
			console.error("WebSocket error:", error);
		});
	});

	startGame(wss, TILE_SIZE, VISIBLE_TILES_X, VISIBLE_TILES_Y, PASSABLE_TILES, PLAYER_SPAWN, ENEMY_SPAWNS, OBJECT_SPAWNS, MAP, supabase, biomes);
}