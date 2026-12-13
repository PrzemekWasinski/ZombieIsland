import { DEFAULT_EQUIPMENT, loadImages, sprites, playerImages, boatSprite } from "./images.js";
import {
	setGameFont, drawGameText, drawControls, drawArmourTooltip, drawCrafting, applyCameraZoom, drawDamageNumbers, drawMap, drawPlayer, drawPlayerNames, drawEnemy, drawDrop, drawObject, drawInventory, drawDraggedItem, isNearby,
	drawInteractionPrompt, drawHUD, drawShopInventory, drawChatBox, drawPickupNotifications, drawChatToggleButton,
	getWorldTime, drawWorldLighting, drawMinimap, drawMobileChatBox, drawMobileKeyboard
} from "./functions.js"

export function startGame({ userId, token }) {
	/////////////////////////////////
	/// SERVER CONFIGURATION HERE ///	
	/////////////////////////////////
	
	//const socket = new WebSocket("wss://ws.zombieisland.online/"); //Prod server
	const socket = new WebSocket("ws://localhost:8080"); //Local server

	socket.onopen = () => {
		console.log("Connected to server");

		socket.send(JSON.stringify({
			type: "auth",
			token
		}));
	};

	const canvas = document.getElementById("game");
	const ctx = canvas.getContext("2d");
	const CAMERA_ZOOM = 1.250;
	const TILE_SIZE = 64; //Tile size in pixels

	let mouseLeftX = 0;
	let mouseLeftY = 0;
	let mouseLeftClicked = false;

	let selectedItem = null;

	const rect = canvas.getBoundingClientRect();

	const scaleX = canvas.width / rect.width;
	const scaleY = canvas.height / rect.height;

	canvas.addEventListener('contextmenu', (e) => {
		e.preventDefault();
	});

	canvas.addEventListener('mousedown', (e) => {
		// Only handle left mouse button (button 0)
		if (e.button === 0) {
			mouseLeftX = (e.clientX - rect.left) * scaleX;
			mouseLeftY = (e.clientY - rect.top) * scaleY;
			if (handleCraftingInput(e)) return;
			if (!beginItemDrag(e, "mouse")) mouseLeftClicked = true;
		}
	});

	// Mobile touch controls
	let activeTouches = new Map(); // Track active touch buttons
	let touchStartTimes = new Map(); // Track when each touch started (for hold detection)
	let touchStartPositions = new Map(); // Track where each touch started

	let lastTouchWasButton = false; // Track if last touch was on a mobile button
	let lastShopPurchaseTime = 0; // Prevent rapid-fire purchases
	const SHOP_PURCHASE_COOLDOWN = 300; // 300ms cooldown between purchases

	canvas.addEventListener('touchstart', (e) => {
		e.preventDefault();
		for (let i = 0; i < e.changedTouches.length; i++) {
			const touch = e.changedTouches[i];
			if (handleCraftingInput(touch) || beginItemDrag(touch, touch.identifier)) continue;
			const touchX = (touch.clientX - rect.left) * scaleX;
			const touchY = (touch.clientY - rect.top) * scaleY;

			// Store touch for mobile button handling
			activeTouches.set(touch.identifier, { x: touchX, y: touchY });
			touchStartTimes.set(touch.identifier, Date.now());
			touchStartPositions.set(touch.identifier, { x: touchX, y: touchY });

			// Set mouse position for potential UI clicks
			mouseLeftX = touchX;
			mouseLeftY = touchY;
			// Will set mouseLeftClicked = true later if not touching a mobile button
			lastTouchWasButton = false;
		}
	});

	canvas.addEventListener('touchend', (e) => {
		e.preventDefault();
		for (let i = 0; i < e.changedTouches.length; i++) {
			const touch = e.changedTouches[i];
			if (finishItemDrag(touch, touch.identifier)) continue;
			const touchEndX = (touch.clientX - rect.left) * scaleX;
			const touchEndY = (touch.clientY - rect.top) * scaleY;
			const touchStartTime = touchStartTimes.get(touch.identifier);
			const touchStartPos = touchStartPositions.get(touch.identifier);
			const touchDuration = Date.now() - (touchStartTime || 0);


			const moveDist = touchStartPos ? Math.sqrt(Math.pow(touchEndX - touchStartPos.x, 2) + Math.pow(touchEndY - touchStartPos.y, 2)) : 0;
			const isTap = touchDuration < 500 && moveDist < 20;

			if (isMobile && mobileKeyboardVisible && mobileKeyboardData && isTap) {
				let keyPressed = false;
				for (const keyData of mobileKeyboardData.keys) {
					if (touchEndX >= keyData.x && touchEndX <= keyData.x + keyData.width &&
					    touchEndY >= keyData.y && touchEndY <= keyData.y + keyData.height) {

						if (keyData.key === 'Close') {
							// Close keyboard
							mobileKeyboardVisible = false;
							isTyping = false;
							socket.send(JSON.stringify({
								type: "typing",
								isTyping: false,
								playerID: userId
							}));
						} else if (keyData.key === 'Enter') {
							// Send message
							if (inputString.trim()) {
								socket.send(JSON.stringify({
									type: "keydown",
									dir: "message",
									pressed: true,
									playerID: userId,
									message: inputString
								}));
							}
							inputString = "";
							mobileKeyboardVisible = false;
							isTyping = false;
							socket.send(JSON.stringify({
								type: "typing",
								isTyping: false,
								playerID: userId
							}));
						} else if (keyData.key === 'Backspace') {
							// Remove last character
							inputString = inputString.slice(0, -1);
						} else {
							// Add character to input
							inputString += keyData.key;
						}

						keyPressed = true;
						break;
					}
				}

				// If keyboard key was pressed, skip all other touch handling
				if (keyPressed) {
					activeTouches.delete(touch.identifier);
					touchStartTimes.delete(touch.identifier);
					touchStartPositions.delete(touch.identifier);
					continue;
				}
			}

			// Handle chat box tap to open keyboard (only when keyboard is closed)
			if (isMobile && !mobileKeyboardVisible && chatBoxBounds && isTap) {
				if (touchEndX >= chatBoxBounds.chatX && touchEndX <= chatBoxBounds.chatX + chatBoxBounds.chatWidth &&
				    touchEndY >= chatBoxBounds.chatY && touchEndY <= chatBoxBounds.chatY + chatBoxBounds.chatHeight) {
					mobileKeyboardVisible = true;
					isTyping = true;
					inputString = "";
					socket.send(JSON.stringify({
						type: "typing",
						isTyping: true,
						playerID: userId
					}));
					activeTouches.delete(touch.identifier);
					touchStartTimes.delete(touch.identifier);
					touchStartPositions.delete(touch.identifier);
					continue;
				}
			} 


			if (isTap) {
				if (inShopInventory) {
					const now = Date.now();
					if (now - lastShopPurchaseTime >= SHOP_PURCHASE_COOLDOWN) {
						for (const item in shopInventory) {
							const currentItem = shopInventory[item];
							if (touchEndX >= currentItem.xPosition && touchEndX <= currentItem.xPosition + 80 &&
							    touchEndY >= currentItem.yPosition && touchEndY <= currentItem.yPosition + 80) {

									// Check if upgrade is already maxed before sending request
									const player = players[playerId];
									const isMaxed = (currentItem.itemName === "Speed Upgrade" && player.speed >= 10) ||
									                (currentItem.itemName === "Health Upgrade" && player.maxHealth >= 1000) ||
									                (currentItem.itemName === "Sword Upgrade" && player.damage >= 50);

									if (!isMaxed) {
										socket.send(JSON.stringify({
											type: "keydown",
											dir: "buyItem",
											pressed: true,
											playerID: userId,
											item: currentItem.itemName
										}));
										lastShopPurchaseTime = now;
									}
									break;
							}
						}
					}
				}
	
				else if (inSellInventory) {
					const now = Date.now();
					if (now - lastShopPurchaseTime >= SHOP_PURCHASE_COOLDOWN) {
						for (const item in inventory) {
							const currentItem = inventory[item];
							if (touchEndX >= currentItem.xPosition && touchEndX <= currentItem.xPosition + 80 &&
							    touchEndY >= currentItem.yPosition && touchEndY <= currentItem.yPosition + 80) {
								socket.send(JSON.stringify({
									type: "keydown",
									dir: "sellItem",
									pressed: true,
									playerID: userId,
									item: currentItem.itemName
								}));
								lastShopPurchaseTime = now;
								break;
							}
						}
					}
				}
			}

			activeTouches.delete(touch.identifier);
			touchStartTimes.delete(touch.identifier);
			touchStartPositions.delete(touch.identifier);
		}
	});

	canvas.addEventListener('touchmove', (e) => {
		e.preventDefault();
		for (let i = 0; i < e.changedTouches.length; i++) {
			const touch = e.changedTouches[i];
			if (moveItemDrag(touch, touch.identifier)) continue;
			const touchX = (touch.clientX - rect.left) * scaleX;
			const touchY = (touch.clientY - rect.top) * scaleY;

			// Update touch position
			activeTouches.set(touch.identifier, { x: touchX, y: touchY });
		}
	});

	let attackCooldown = 250;
	let serverTimeOffset = 0;
	let playerId = null; //player ID (not userID)

	let players = {}; //All players
	let enemies = {}; //All enemies
	let drops = {} //All drops
	let objects = {} //All objects

	let inInventory = false;
	let crafting = null;
	let armourRecipes = [];
	let hover = null;

	function handleCraftingInput(event) {
		if (!crafting) return false;
		const { x, y } = itemPointer(event);
		const button = crafting.buttons.find(b => x >= b.x && x < b.x + b.width && y >= b.y && y < b.y + b.height);
		if (!button) return false;
		if (button.recipe) {
			if (crafting.pending) return true;
			crafting.pending = true;
			crafting.message = "Crafting...";
			socket.send(JSON.stringify({ type: "keydown", dir: "craft", pressed: true, item: button.recipe }));
		} else if (button.label === "X") crafting = null;
		else crafting.tab = button.label;
		return true;
	}
	let inShopInventory = false;
	let inSellInventory = false;
	let inControlsMenu = false;
	let chatBoxVisible = true;
	let minimapVisible = true;

	let shopInventory = {};
	let shopName = "";
	let shopPosition = null; // Store shop position when opened
	let inventory = {};
	const STACK_SIZE = 99;
	const slots = Array.from({ length: 32 }, () => ({ stack: null }));
	let drag = null;

	function updateInventory(next, dropped) {
		inventory = next;
		for (const slot of slots) {
			const stack = slot.stack;
			if (!stack) continue;
			if (dropped?.key === stack.itemName && dropped.index !== undefined) {
				if (stack.index === dropped.index) {
					slot.stack = null;
					continue;
				}
				if (stack.index > dropped.index) stack.index--;
			}
			const total = next[stack.itemName]?.itemAmount ?? 0;
			stack.itemAmount = Math.min(STACK_SIZE, total - stack.index * STACK_SIZE);
			if (stack.itemAmount <= 0) slot.stack = null;
		}
		if (drag && !drag.source.stack) drag = null;

		for (const { itemName, itemAmount } of Object.values(next)) {
			for (let index = 0; index * STACK_SIZE < itemAmount; index++) {
				if (slots.some(slot => slot.stack?.itemName === itemName && slot.stack.index === index)) continue;
				const empty = slots.find(slot => !slot.stack);
				if (!empty) return;
				empty.stack = { itemName, index, itemAmount: Math.min(STACK_SIZE, itemAmount - index * STACK_SIZE) };
			}
		}
	}

	function itemPointer(event) {
		const bounds = canvas.getBoundingClientRect();
		const x = (event.clientX - bounds.left) * canvas.width / bounds.width;
		const y = (event.clientY - bounds.top) * canvas.height / bounds.height;
		const target = slots.find(slot => x >= slot.x && x < slot.x + 80 && y >= slot.y && y < slot.y + 80);
		return { x, y, target };
	}

	function beginItemDrag(event, id) {
		if (!inInventory || inShopInventory || inSellInventory || mobileKeyboardVisible || drag) return false;
		const { x, y, target } = itemPointer(event);
		if (!target?.stack) return false;
		drag = { id, source: target, startX: x, startY: y, time: Date.now(), active: false };
		return true;
	}

	function moveItemDrag(event, id) {
		if (drag?.id !== id) return false;
		Object.assign(drag, itemPointer(event));
		if (Math.hypot(drag.x - drag.startX, drag.y - drag.startY) > (id === "mouse" ? 6 : 20)) {
			drag.active = true;
		}
		return true;
	}

	function finishItemDrag(event, id) {
		if (!moveItemDrag(event, id)) return false;
		const { source, target, active, startX, startY, time, x, y } = drag;
		drag = null;
		if (!inInventory) return true;
		if (!target) {
			const outside = Math.abs(x - canvas.width / 2) > 480 || Math.abs(y - canvas.height / 2) > 300;
			if (active && outside) {
				socket.send(JSON.stringify({
					type: "keydown",
					dir: "deleteItem",
					pressed: true,
					playerID: userId,
					item: source.stack.itemName,
					stackIndex: source.stack.index,
					stackAmount: source.stack.itemAmount
				}));
			}
		} else if (source !== target) {
			[source.stack, target.stack] = [target.stack, source.stack];
		} else if (!active) {
			const drop = id === "mouse"
				? !isMobile && startX >= source.x + 52 && startY < source.y + 28
				: Date.now() - time > 500;
			socket.send(JSON.stringify({
				type: "keydown",
				dir: drop ? "deleteItem" : "consumeItem",
				pressed: true,
				playerID: userId,
				item: source.stack.itemName
			}));
		}
		return true;
	}

	canvas.addEventListener("mousemove", event => {
		if (inInventory || crafting) hover = itemPointer(event);
	});
	canvas.addEventListener("mouseleave", () => { hover = null; });
	window.addEventListener("mousemove", event => moveItemDrag(event, "mouse"));
	window.addEventListener("mouseup", event => {
		if (event.button === 0) finishItemDrag(event, "mouse");
	});
	window.addEventListener("blur", () => { drag = null; hover = null; });
	canvas.addEventListener("touchcancel", event => {
		for (const touch of event.changedTouches) {
			if (drag?.id === touch.identifier) drag = null;
			activeTouches.delete(touch.identifier);
			touchStartTimes.delete(touch.identifier);
			touchStartPositions.delete(touch.identifier);
		}
	});

	// Load minimap image
	const minimapImage = new Image();
	minimapImage.src = "../assets/HUD/map.png";

	// Load water sprite animation
	const waterSprite = new Image();
	waterSprite.src = "../assets/map/Water/water-sprite.png";
	let waterFrameIndex = 0;
	let waterFrameTimer = 0;
	const WATER_FRAME_DELAY = 500; // 500ms between frames
	const WATER_FRAME_SIZE = 64;
	const WATER_FRAME_COUNT = 4;

	let globalChatMessages = []; // Global chat message queue
	const damageNumbers = [];

	function recordDamage(target, amount) {
		if (amount > 0) {
			damageNumbers.unshift({ target, amount, time: performance.now() });
		}
	}

	let pickupNotifications = []; // Item pickup notifications queue

	let lastFrameTime = performance.now(); //Last frame time
	let frameCount = 0;  //Frames counted
	let lastFpsUpdate = 0; //Last FPS check
	let currentFps = 0;  //Current FPS

	const TARGET_FPS = 60; //Target frames per second
	const FRAME_TIME = 1000 / TARGET_FPS; //Time per frame
	const INTERPOLATION_SPEED = 10.5; //Movement speed

	//Cache for nearby entities to reduce repeated calculations
	let nearbyCache = {
		enemies: new Set(),
		objects: new Set(),
		players: new Set(),
		drops: new Set(),
		lastUpdate: 0
	};

	//Cache enemy sprite keys
	const enemySpriteCache = new Map();
	let cleanupCounter = 0;
	const CLEANUP_FREQUENCY = 60; //Clean up dead entities every 60 frames

	function createPlayer(data) {
		const equipment = { ...DEFAULT_EQUIPMENT, ...data.equipment };
		return { ...data, equipment };
	}

	function ensurePlayerDefaults(player) {
		if (!player.action) player.action = "idle";
		if (!player.direction) player.direction = "down";
		if (typeof player.frameIndex !== 'number') player.frameIndex = 0;
		if (typeof player.frameTimer !== 'number') player.frameTimer = 0;
		if (player.inBoat === undefined) player.inBoat = false;
	}

	function animateSwing(player, deltaTime) {
		if (player.frameTimer === 0) {
			const local = player === players[playerId];
			const moving = local ? keysHeld.up || keysHeld.down || keysHeld.left || keysHeld.right : player.isMoving;
			player.swingAction = moving ? "walk_attack" : "attack";
		}
		const frames = playerImages[player.swingAction || "attack"][1];
		const frameDuration = attackCooldown / frames;
		player.frameTimer += deltaTime * 1000;
		player.frameIndex = Math.min(frames - 1, Math.floor(player.frameTimer / frameDuration));
	}

	function updateEnemyAction(enemy, msg) {
		if (enemy.action === "attack" && msg.action === "walk" && enemy.health > 0 && !enemy.knockedBack) {
			enemy.pendingWalk = msg.direction || enemy.direction;
			return;
		}

		if (msg.direction !== undefined) enemy.direction = msg.direction;
		if (msg.action === undefined) return;
		if (enemy.action !== msg.action || msg.action === "attack") {
			enemy.frameIndex = 0;
			enemy.frameTimer = 0;
			enemy.pendingWalk = null;
		}
		enemy.action = msg.action;
	}

	function animateEnemyAttack(enemy, frameCount, deltaTime) {
		const duration = 400;
		enemy.frameTimer += deltaTime * 1000;
		if (enemy.frameTimer < duration) {
			enemy.frameIndex = Math.floor(enemy.frameTimer / duration * frameCount);
			return;
		}

		enemy.action = enemy.pendingWalk ? "walk" : "rest";
		if (enemy.pendingWalk) enemy.direction = enemy.pendingWalk;
		enemy.pendingWalk = null;
		enemy.frameIndex = 0;
		enemy.frameTimer = 0;
	}

	function getEnemySprite(enemy) {
		const isAlive = Math.floor(enemy.health) > 0;
		const action = enemy.action === "rest" ? "walk" : enemy.action;
		const spriteKey = `${enemy.name}-${isAlive ? action : 'death'}`;
		
		if (!enemySpriteCache.has(spriteKey)) {
			enemySpriteCache.set(spriteKey, sprites[spriteKey]);
		}
		
		return enemySpriteCache.get(spriteKey);
	}

	function cleanupDeadEntities() {
		if (++cleanupCounter < CLEANUP_FREQUENCY) return;
		cleanupCounter = 0;

		for (const enemyID in enemies) {
			const enemy = enemies[enemyID];
			// Only delete if dead AND death animation is complete
			if (Math.floor(enemy.health) < 1 && enemy.deathAnimationComplete) {
				delete enemies[enemyID];
				nearbyCache.enemies.delete(enemyID);
			}
		}

		for (const objectID in objects) {
			if (Math.floor(objects[objectID].health) < 1) {
				delete objects[objectID];
				nearbyCache.objects.delete(objectID);
			}
		}
	}

	socket.onmessage = (event) => {
		const data = JSON.parse(event.data);
		if (Array.isArray(data)) {
			for (const msg of data) handleMessage(msg);
		} else {
			handleMessage(data);
		}
	};

	function handleMessage(msg) {

		if ("init" === msg.type) { //Initial game setup
			playerId = msg.id;
			armourRecipes = msg.armourRecipes ?? [];
			attackCooldown = msg.attackCooldown ?? attackCooldown;
			if (msg.serverTime !== undefined) serverTimeOffset = msg.serverTime - Date.now();
			if (msg.player) {
				players[msg.id] = createPlayer(msg.player);
				updateInventory(msg.player.inventory ?? {});
				const player = players[msg.id];
				player.pixelX = Number(player.pixelX) || Number(player.mapX || 42) * TILE_SIZE;
				player.pixelY = Number(player.pixelY) || Number(player.mapY || 46) * TILE_SIZE;
				player.targetX = Number(player.targetX) || player.pixelX;
				player.targetY = Number(player.targetY) || player.pixelY;
				ensurePlayerDefaults(player); // Ensure player has valid defaults
			}

		} else if ("join" === msg.type) { //New player joined
			players[msg.player.id] = createPlayer(msg.player);
			nearbyCache.players.add(String(msg.player.id));
			const player = players[msg.player.id];
			if (!player.pixelX) player.pixelX = player.mapX * TILE_SIZE;
			if (!player.pixelY) player.pixelY = player.mapY * TILE_SIZE;
			if (!player.targetX) player.targetX = player.pixelX;
			if (!player.targetY) player.targetY = player.pixelY;
			ensurePlayerDefaults(player); //Ensure new player has valid defaults

		} else if ("systemMessage" === msg.type) { //System message (join/leave)
			// Add system message to global chat
			globalChatMessages.push({
				text: msg.text,
				timestamp: msg.timestamp || Date.now(),
				color: msg.color || "yellow",
				isSystem: true
			});

		} else if ("chatMessage" === msg.type) { //Global chat message
			// Add chat message to global chat from any player
			globalChatMessages.push({
				username: msg.username,
				text: msg.message,
				timestamp: msg.timestamp || Date.now()
			});

			// Update player's messages array for overhead chat bubble
			const player = players[msg.playerID];
			if (player) {
				player.messages = player.messages.filter(message => Date.now() - message.timestamp < 5000);
				player.messages.push({
					text: msg.message,
					timestamp: msg.timestamp || Date.now()
				});
			}

		} else if ("update" === msg.type) { //Player update
			if (!players[msg.id]) {
				return;
			} //Skip if invalid player
			const player = players[msg.id];

			//Only update if player is nearby OR it's the current player
			if (msg.id === playerId || isNearby([players[playerId].mapX, players[playerId].mapY], [msg.mapX, msg.mapY])) {
				// Track gold and health changes for current player
				if (msg.id === playerId) {
					// Track gold changes
					if (msg.gold !== undefined && player.gold !== undefined) {
						const goldDiff = msg.gold - player.gold;
						if (goldDiff > 0) {
							pickupNotifications.push({
								itemName: "Gold",
								amount: goldDiff,
								timestamp: Date.now()
							});
						}
					}

					// Track health changes (gains only)
					if (msg.health !== undefined && player.health !== undefined) {
						const healthDiff = Number(msg.health) - player.health;
						if (healthDiff > 0) {
							pickupNotifications.push({
								itemName: "Health",
								amount: healthDiff,
								timestamp: Date.now()
							});
						}
					}
				}

				if (msg.health !== undefined) player.health = Number(msg.health);
				if (msg.maxHealth !== undefined) player.maxHealth = msg.maxHealth;
				if (msg.mapX !== undefined) player.mapX = Number(msg.mapX);
				if (msg.mapY !== undefined) player.mapY = Number(msg.mapY);
				if (msg.action === "walk" || msg.action === "idle") player.isMoving = msg.action === "walk";
				if (msg.pixelX !== undefined) player.pixelX = Number(msg.pixelX);
				if (msg.pixelY !== undefined) player.pixelY = Number(msg.pixelY);
				if (msg.targetX !== undefined) player.targetX = Number(msg.targetX);
				if (msg.targetY !== undefined) player.targetY = Number(msg.targetY);
				if (msg.username !== undefined) player.username = msg.username;
				if (msg.level !== undefined) player.level = msg.level;
				if (msg.gold !== undefined) player.gold = msg.gold;
				if (msg.speed !== undefined) player.speed = msg.speed;
				if (msg.damage !== undefined) player.damage = msg.damage;
				if (msg.hit) player.lastHitTime = performance.now();
				if (msg.knockbackFacing !== undefined) player.knockbackFacing = msg.knockbackFacing;
				if (msg.equipment) Object.assign(player.equipment, msg.equipment);
				if (msg.direction !== undefined) player.direction = msg.direction;
				if (msg.action !== undefined) {
					// If this is the current player and they're attacking,
					// ignore ALL server action updates - client fully controls attack animation
					if (msg.id === playerId && player.action === "attack") {
						// Client is animating attack, ignore all server action updates
					} else {
						// For other players, trust server's action updates
					const previousAction = player.action;
					player.action = msg.action;
					// Reset frame whenever action changes
					if (previousAction !== msg.action || msg.newSwing) {
						player.frameIndex = 0;
						player.frameTimer = 0;
					}
				}
				}
				if (msg.inBoat !== undefined) player.inBoat = msg.inBoat;

				if (msg.messages !== undefined) {
					player.messages = msg.messages;
					// Add new messages to global chat
					for (const message of msg.messages) {
						const existingMessage = globalChatMessages.find(m =>
							m.username === player.username &&
							m.text === message.text &&
							m.timestamp === message.timestamp
						);
						if (!existingMessage) {
							globalChatMessages.push({
								username: player.username,
								text: message.text,
								timestamp: message.timestamp || Date.now()
							});
						}
					}
				}

				if (msg.id === playerId) {
					if (msg.map) player.map = msg.map;
					if (msg.interactionPrompt !== undefined) player.interactionPrompt = msg.interactionPrompt;
					if (msg.inventory) {
						// Detect new items for pickup notifications
						for (const itemName in msg.inventory) {
							const newItem = msg.inventory[itemName];
							const oldItem = inventory[itemName];

							// If item amount increased, show notification
							if (oldItem && newItem.itemAmount > oldItem.itemAmount) {
								const amountGained = newItem.itemAmount - oldItem.itemAmount;
								pickupNotifications.push({
									itemName: itemName,
									amount: amountGained,
									timestamp: Date.now()
								});
							} else if (!oldItem && newItem.itemAmount > 0) {
								// New item added
								pickupNotifications.push({
									itemName: itemName,
									amount: newItem.itemAmount,
									timestamp: Date.now()
								});
							}
						}
						updateInventory(msg.inventory, msg.droppedStack);
					}
				}

				ensurePlayerDefaults(player);
			}

		} else if (msg.type === "enemyLeave") {
			delete enemies[msg.id];
			nearbyCache.enemies.delete(String(msg.id));
		} else if ("enemy" === msg.type) {
			if (msg.mapX === undefined) {
				msg.mapX = Math.floor(msg.pixelX / TILE_SIZE);
				msg.mapY = Math.floor(msg.pixelY / TILE_SIZE);
				msg.targetX = msg.pixelX;
				msg.targetY = msg.pixelY;
			}
			// Only process if nearby
			if (playerId && players[playerId] && isNearby([players[playerId].mapX, players[playerId].mapY], [msg.mapX, msg.mapY])) {
				let enemy = enemies[msg.id];
				
				if (!enemy) { //New enemy
					enemies[msg.id] = {
						mapX: msg.mapX,
						mapY: msg.mapY,
						pixelX: msg.pixelX,
						pixelY: msg.pixelY,
						targetX: msg.targetX,
						targetY: msg.targetY,
						health: msg.health,
						maxHealth: msg.maxHealth,
						name: msg.name,
						level: msg.level,
						direction: msg.direction || "down",
						knockedBack: msg.knockedBack,
						action: msg.action || "idle",
						frameIndex: 0,
						frameTimer: 0
					};
				} else { //Existing enemy - direct property assignment
					if (msg.mapX !== undefined) enemy.mapX = msg.mapX;
					if (msg.mapY !== undefined) enemy.mapY = msg.mapY;
					if (msg.pixelX !== undefined) enemy.pixelX = msg.pixelX;
					if (msg.pixelY !== undefined) enemy.pixelY = msg.pixelY;
					if (msg.targetX !== undefined) enemy.targetX = msg.targetX;
					if (msg.targetY !== undefined) enemy.targetY = msg.targetY;
					if (msg.health !== undefined) enemy.health = msg.health;
					if (msg.maxHealth !== undefined) enemy.maxHealth = msg.maxHealth;
					if (msg.name !== undefined) enemy.name = msg.name;
					if (msg.level !== undefined) enemy.level = msg.level;
					if (msg.knockedBack !== undefined) enemy.knockedBack = msg.knockedBack;
					updateEnemyAction(enemy, msg);
				}
				if (msg.hit) enemies[msg.id].lastHitTime = performance.now();
				recordDamage(enemies[msg.id], msg.damageDealt);
				nearbyCache.enemies.add(String(msg.id));
			}

		} else if ("drop" === msg.type) {
			if (playerId && players[playerId] && isNearby([msg.mapX, msg.mapY], [players[playerId].mapX, players[playerId].mapY])) {
				drops[msg.id] = {
					name: msg.name,
					mapX: msg.mapX,
					mapY: msg.mapY,
					pixelX: msg.pixelX,
					pixelY: msg.pixelY
				};
				nearbyCache.drops.add(String(msg.id));
			}

		} else if ("dropDelete" === msg.type) {
			// Remove drop from client when picked up
			delete drops[msg.id];
			nearbyCache.drops.delete(String(msg.id));

		} else if ("object" === msg.type) {
			if (playerId && players[playerId] && isNearby([players[playerId].mapX, players[playerId].mapY], [msg.mapX, msg.mapY])) {
				let object = objects[msg.id];

				if (!object) { //New object
					objects[msg.id] = {
						mapX: msg.mapX,
						mapY: msg.mapY,
						pixelX: msg.pixelX,
						pixelY: msg.pixelY,
						health: msg.health,
						maxHealth: msg.maxHealth,
						name: msg.name,
						lastHitTime: msg.lastHitTime ? Date.now() : undefined
					};
				} else { //Existing object - direct property assignment
					if (msg.mapX !== undefined) object.mapX = msg.mapX;
					if (msg.mapY !== undefined) object.mapY = msg.mapY;
					if (msg.pixelX !== undefined) object.pixelX = msg.pixelX;
					if (msg.pixelY !== undefined) object.pixelY = msg.pixelY;
					if (msg.health !== undefined) object.health = msg.health;
					if (msg.maxHealth !== undefined) object.maxHealth = msg.maxHealth;
					if (msg.name !== undefined) object.name = msg.name;
					if (msg.lastHitTime !== undefined) object.lastHitTime = Date.now();
				}
				recordDamage(objects[msg.id], msg.damageDealt);
				nearbyCache.objects.add(String(msg.id));
			}

		} else if (msg.type === "crafting") {
			inInventory = false;
			inShopInventory = false;
			inSellInventory = false;
			drag = null;
			crafting = { x: msg.x, y: msg.y, tab: "Armour", buttons: [], recipes: armourRecipes };
		} else if (msg.type === "craftResult" && crafting) {
			crafting.pending = false;
			crafting.message = msg.error || msg.item + " added to inventory";
		} else if ("shop" === msg.type) {
			crafting = null;
			inInventory = false; // Close player inventory when shop opens
			inShopInventory = true;
			shopInventory = msg.inventory;
			shopName = msg.name;
			// Store current player position when shop opens
			if (players[playerId]) {
				shopPosition = { mapX: players[playerId].mapX, mapY: players[playerId].mapY };
			}

		} else if ("sell" === msg.type) {
			crafting = null;
			inInventory = false; // Close player inventory when sell inventory opens
			inSellInventory = true;
			// Store current player position when sell inventory opens
			if (players[playerId]) {
				shopPosition = { mapX: players[playerId].mapX, mapY: players[playerId].mapY };
			}

		} else if ("typing" === msg.type) {
			if (players[msg.id]) {
				players[msg.id].isTyping = msg.isTyping;
			}

		} else if ("leave" === msg.type) { //Player left
			delete players[msg.id];
			nearbyCache.players.delete(String(msg.id));
		}
	}

	const keysHeld = {};
	const controls = { //Keybindings
		"w": {"key": "up", "direction": "up", "action": "walk"}, 
		"W": {"key": "up", "direction": "up", "action": "walk"}, 
		"a": {"key": "left", "direction": "left", "action": "walk"}, 
		"A": {"key": "left", "direction": "left", "action": "walk"}, 
		"s": {"key": "down", "direction": "down", "action": "walk"}, 
		"S": {"key": "down", "direction": "down", "action": "walk"}, 
		"d": {"key": "right", "direction": "right", "action": "walk"}, 
		"D": {"key": "right", "direction": "right", "action": "walk"}, 
		" ": {"key": "attack", "direction": "current", "action": "attack"}, 
		"e": {"key": "interact", "direction": "current", "action": "idle"}, 
		"E": {"key": "interact", "direction": "current", "action": "idle"}, 
		"i": {"key": "inventory", "direction": "current", "action": "idle"}, 
		"I": {"key": "inventory", "direction": "current", "action": "idle"},
	};

	let isTyping = false;
	let inputString = "";

	let interactKeyBlocked = false; // Flag to prevent E from reopening shop

	// Detect if on mobile device (force mobile for testing or use device detection)
	const isMobile = window.innerWidth <= 768 || // Mobile screen size
	                 /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) ||
	                 ('ontouchstart' in window) ||
	                 (navigator.maxTouchPoints > 0);

	// Mobile chat input handling
	let chatBoxBounds = null; // Store chat box position for touch detection
	let mobileKeyboardVisible = false; // Track on-screen keyboard visibility
	let mobileKeyboardData = null; // Store keyboard key positions

	window.addEventListener("keydown", (e) => {
		if (e.repeat && (e.key === "Escape" || controls[e.key]?.key === "interact")) return;

		if (crafting && !isTyping && (e.key === "Escape" || e.key.toLowerCase() === "e")) {
			crafting = null;
			e.stopImmediatePropagation();
			return;
		}

		// Close controls menu on any key press when open
		if (inControlsMenu) {
			inControlsMenu = false;
			return; // Stop processing to prevent reopening the menu
		}

		// Close shop/sell inventory on any key press when open
		if (inShopInventory) {
			shopInventory = {};
			inShopInventory = false;
			shopPosition = null;
			// Block only the interact key if E was pressed
			if (e.key === "e" || e.key === "E") {
				interactKeyBlocked = true;
				setTimeout(() => { interactKeyBlocked = false; }, 10);
			}
			// Don't return - let the key event continue to second handler for movement
		} else if (inSellInventory) {
			inSellInventory = false;
			shopPosition = null;
			// Block only the interact key if E was pressed
			if (e.key === "e" || e.key === "E") {
				interactKeyBlocked = true;
				setTimeout(() => { interactKeyBlocked = false; }, 10);
			}
			// Don't return - let the key event continue to second handler for movement
		}

		if (!isTyping && (e.key === "t" || e.key === "T")) {
			chatBoxVisible = true; // Open chat when starting to type
			isTyping = true;
			inputString = "";

			// On mobile, focus the hidden input to show keyboard
			if (isMobile && mobileChatInput) {
				mobileChatInput.value = inputString;
				mobileChatInput.focus();
			}

			socket.send(JSON.stringify({
				type: "typing",
				isTyping: true,
				playerID: userId
			}));
		} else if (isTyping) {
			if ("Enter" === e.key) {
				isTyping = false;
				socket.send(JSON.stringify({
					type: "keydown",
					dir: "message",
					pressed: true,
					playerID: userId,
					message: inputString
				}));
				socket.send(JSON.stringify({
					type: "typing",
					isTyping: false,
					playerID: userId
				}));
			} else if ("Escape" === e.key) {
				isTyping = false;
				socket.send(JSON.stringify({
					type: "typing",
					isTyping: false,
					playerID: userId
				}));
			} else if (1 === e.key.length) {
				inputString += e.key;
			} else if ("Backspace" === e.key) {
				inputString = inputString.slice(0, -1);
			}
		} else if ("Escape" === e.key) {
			if (inInventory) {
				inInventory = false;
				drag = null;
				return;
			}
			inControlsMenu = true;
		} else if ("i" === e.key) {
			crafting = null;
			inInventory = !inInventory;
		} 
	});

	window.addEventListener("keydown", (event) => {
		const control = controls[event.key];
		// Don't process controls if typing or player not ready
		if (!control || isTyping || !playerId || !players[playerId]) return;

		// Block only interact key if shop just closed
		if (interactKeyBlocked && control.key === "interact") return;

		const key = control.key;
		const player = players[playerId];

		// Check if key is already held (prevent keyboard repeat)
		if (key && keysHeld[key]) {
			return;
		}

		// Set keysHeld and send to server
		if (key) {
			keysHeld[key] = true;
			socket.send(JSON.stringify({
				type: "keydown",
				dir: key,
				pressed: true,
				playerID: userId,
			}));
		}

		// Handle attack key separately
		if (key === "attack") {
			// Only start attack if not already attacking AND attack timer isn't active
			if (!player.attackEndTime || Date.now() >= player.attackEndTime) {
				player.action = "attack";
				player.frameIndex = 0;
				player.frameTimer = 0;
				player.attackEndTime = Date.now() + attackCooldown;
			}
		} else {
			// For non-attack keys, update action and direction
			if (player.action !== "attack") player.action = control.action;

			if (control.direction !== "current") {
				player.direction = control.direction;
			}
		}
	});

	window.addEventListener("keyup", (event) => {
		const control = controls[event.key];
		if (!control || isTyping || !playerId || !players[playerId]) return;

		const key = control.key;
		if (key) {
			keysHeld[key] = false;

			socket.send(JSON.stringify({
				type: "keydown",
				dir: key,
				pressed: false,
				playerID: userId,
			}));

			const player = players[playerId];

			// Skip action updates for attack key - server handles it
			if (key === "attack" || player.action === "attack") {
				return;
			}

			if (!keysHeld.up && !keysHeld.down && !keysHeld.left && !keysHeld.right) {
				player.action = "idle";
			} else {
				if (keysHeld.up) player.direction = "up";
				else if (keysHeld.down) player.direction = "down";
				else if (keysHeld.left) player.direction = "left";
				else if (keysHeld.right) player.direction = "right";
				player.action = "walk";
			}
		}
	});

	function tileTransition(start, end, time) {
		return start + (end - start) * time;
	}

	function draw(currentTime) {
		//Early exit if not ready
		if (!playerId || !players[playerId]) {
			requestAnimationFrame(draw);
			return;
		}

		const currentPlayer = players[playerId];
		
		cleanupDeadEntities();

		//FPS calculation
		frameCount++;
		if (currentTime - lastFpsUpdate >= 1000) {
			currentFps = frameCount;
			frameCount = 0;
			lastFpsUpdate = currentTime;
		}

		const deltaTime = Math.min(0.1, (currentTime - lastFrameTime) / 1000);
		lastFrameTime = currentTime;
		const time = Math.min(1, deltaTime * INTERPOLATION_SPEED);

		//Update nearby cache
		if (currentTime - nearbyCache.lastUpdate > 200) {
			nearbyCache.enemies.clear();
			nearbyCache.objects.clear();
			nearbyCache.players.clear();
			nearbyCache.drops.clear();

			for (const id in enemies) {
				if (isNearby([currentPlayer.mapX, currentPlayer.mapY], [enemies[id].mapX, enemies[id].mapY])) {
					nearbyCache.enemies.add(id);
				}
			}

			for (const id in objects) {
				if (isNearby([currentPlayer.mapX, currentPlayer.mapY], [objects[id].mapX, objects[id].mapY])) {
					nearbyCache.objects.add(id);
				}
			}

			for (const id in players) {
				if (id !== String(playerId) && isNearby([currentPlayer.mapX, currentPlayer.mapY], [players[id].mapX, players[id].mapY])) {
					nearbyCache.players.add(id);
				}
			}

			for (const id in drops) {
				if (isNearby([currentPlayer.mapX, currentPlayer.mapY], [drops[id].mapX, drops[id].mapY])) {
					nearbyCache.drops.add(id);
				}
			}

			nearbyCache.lastUpdate = currentTime;
		}

		//Delete far away entities using cached nearby data
		for (const id in enemies) {
			if (!nearbyCache.enemies.has(id)) {
				delete enemies[id];
			}
		}
		
		for (const id in objects) {
			if (!nearbyCache.objects.has(id) || objects[id].health <= 0) {
				delete objects[id];
			}
		}

		//Update positions for all players
		for (const id in players) {
			const player = players[id];

			if (id === String(playerId)) {
				player.renderPixelX = player.pixelX;
				player.renderPixelY = player.pixelY;
			} else {
				// Use server-authoritative position for other players
				player.pixelX = tileTransition(player.pixelX, player.targetX, time);
				player.pixelY = tileTransition(player.pixelY, player.targetY, time);
				player.renderPixelX = player.pixelX;
				player.renderPixelY = player.pixelY;
			}
		}

		//Update enemy positions and animations
		for (const id of nearbyCache.enemies) {
			const enemy = enemies[id];
			if (!enemy) continue;

			enemy.pixelX = tileTransition(enemy.pixelX, enemy.targetX, time);
			enemy.pixelY = tileTransition(enemy.pixelY, enemy.targetY, time);
			if ((enemy.knockedBack || enemy.action === "rest") && enemy.health > 0) {
				enemy.frameIndex = 0;
				enemy.frameTimer = 0;
				continue;
			}
			const sprite = getEnemySprite(enemy);

			if (sprite) {
				const frameAmount = sprite[2];
				const isDead = Math.floor(enemy.health) <= 0;
				if (!isDead && enemy.action === "attack") {
					animateEnemyAttack(enemy, frameAmount, deltaTime);
					continue;
				}

				enemy.frameTimer += deltaTime * 1000;
				const frameDelay = 100;

				if (enemy.frameTimer >= frameDelay) {
					enemy.frameTimer = 0;

					if (isDead) {
						// For death animation, don't loop - stop at last frame
						if (enemy.frameIndex < frameAmount - 1) {
							enemy.frameIndex++;
						} else {
							// Mark as ready for deletion after animation completes
							enemy.deathAnimationComplete = true;
						}
					} else {
						// Normal looping animation
						enemy.frameIndex = (enemy.frameIndex + 1) % frameAmount;
					}
				}
			}
		}

		//Animate water
		waterFrameTimer += deltaTime * 1000;
		if (waterFrameTimer >= WATER_FRAME_DELAY) {
			waterFrameTimer = 0;
			waterFrameIndex = (waterFrameIndex + 1) % WATER_FRAME_COUNT;
		}

		// Clear canvas
		ctx.clearRect(0, 0, canvas.width, canvas.height);

		ctx.save();
		applyCameraZoom(currentPlayer, CAMERA_ZOOM);

		drawMap(currentPlayer, waterSprite, waterFrameIndex, WATER_FRAME_SIZE);

		//Draw other players
		for (const id of nearbyCache.players) {
			const player = players[id];
			if (!player) continue;

			//Ensure player has valid defaults before drawing
			ensurePlayerDefaults(player);

			// Use boat frame count if in boat, otherwise use player sprite frame count
			let frameAmount;
			if (player.inBoat) {
				frameAmount = boatSprite.frameCount;
			} else {
				const sprite = playerImages[player.action];
				if (!sprite) continue;
				frameAmount = sprite[1];
			}

			if (player.inBoat) {
				// Boat animation - only animate if moving (action is "walk")
				if (player.action === "walk") {
					player.frameTimer += deltaTime * 1000;
					let loopTime = 500; // Slower boat animation
					const frameDelay = loopTime / frameAmount;

					if (player.frameTimer >= frameDelay) {
						player.frameTimer = 0;
						player.frameIndex = (player.frameIndex + 1) % frameAmount;
					}
				} else {
					// When idle in boat, stay on frame 0
					player.frameIndex = 0;
					player.frameTimer = 0;
				}
			} else if (player.action === "idle") {
				player.frameIndex = 0;
				player.frameTimer = 0;
				if (player.direction === "up") {
					frameAmount = 4;
				}
			} else if (player.action === "attack") {
				animateSwing(player, deltaTime);
			} else {
				player.frameTimer += deltaTime * 1000;
				let loopTime = 600; // Faster animation (was 1200)
				const frameDelay = loopTime / frameAmount;

				if (player.frameTimer >= frameDelay) {
					player.frameTimer = 0;
					player.frameIndex = (player.frameIndex + 1) % frameAmount;
				}
			}

			const sprite = playerImages[player.action];
			drawPlayer(player, false, currentPlayer, sprite);
		}

		//Draw objects(only nearby ones)
		for (const id of nearbyCache.objects) {
			const object = objects[id];
			if (object) {
				drawObject(object, currentPlayer);
			}
		}

		//Draw enemies
		for (const id of nearbyCache.enemies) {
			const enemy = enemies[id];
			if (!enemy) continue;
			
			const sprite = getEnemySprite(enemy);
			
			if (sprite) {
				drawEnemy(enemy, currentPlayer, sprite);
			}
		}

		//Draw drops (only nearby ones)
		for (const id of nearbyCache.drops) {
			const drop = drops[id];
			if (drop) {
				drawDrop(drop, currentPlayer);
			}
		}

		//Draw current player
		if (players[playerId]) {
			const player = players[playerId];

			// Initialize defaults ONLY if truly undefined (not 0)
			if (player.action === undefined) player.action = "idle";
			if (player.direction === undefined) player.direction = "down";
			if (player.frameIndex === undefined) player.frameIndex = 0;
			if (player.frameTimer === undefined) player.frameTimer = 0;
			if (player.inBoat === undefined) player.inBoat = false;

			// Check if attack timer has expired
			if (player.action === "attack" && player.attackEndTime && Date.now() >= player.attackEndTime) {
				// Check if any movement keys are still held
				if (keysHeld.up || keysHeld.down || keysHeld.left || keysHeld.right) {
					player.action = "walk";
					// Set direction based on which key is held
					if (keysHeld.up) player.direction = "up";
					else if (keysHeld.down) player.direction = "down";
					else if (keysHeld.left) player.direction = "left";
					else if (keysHeld.right) player.direction = "right";
				} else {
					player.action = "idle";
				}
				player.frameIndex = 0;
				player.frameTimer = 0;
				player.attackEndTime = null;
			}

			// Use boat frame count if in boat, otherwise use player sprite frame count
			let frameAmount;
			if (player.inBoat) {
				frameAmount = boatSprite.frameCount;
			} else {
				const sprite = playerImages[player.action];
				if (!sprite) {
					ctx.restore();
					return;
				}
				frameAmount = sprite[1];
			}

			if (player.inBoat) {
				// Boat animation - only animate if moving (action is "walk")
				if (player.action === "walk") {
					player.frameTimer += deltaTime * 1000;
					let loopTime = 800; // Slower boat animation
					const frameDelay = loopTime / frameAmount;

					if (player.frameTimer >= frameDelay) {
						player.frameTimer = 0;
						player.frameIndex = (player.frameIndex + 1) % frameAmount;
					}
				} else {
					// When idle in boat, stay on frame 0
					player.frameIndex = 0;
					player.frameTimer = 0;
				}
			} else if (player.action === "idle") {
				// For idle, keep frame at 0 (still frame)
				player.frameIndex = 0;
				player.frameTimer = 0;
			} else if (player.action === "attack") {
				animateSwing(player, deltaTime);
			} else {
				// For other animated actions (walk, etc.), cycle through frames
				player.frameTimer += deltaTime * 1000;
				const frameDelay = 100;

				if (player.frameTimer >= frameDelay) {
					player.frameTimer = 0;
					player.frameIndex = (player.frameIndex + 1) % frameAmount;
				}
			}

			const sprite = playerImages[player.action];
			drawPlayer(currentPlayer, true, currentPlayer, sprite);
		}

		const worldTime = getWorldTime(Date.now() + serverTimeOffset);
		drawWorldLighting(worldTime);
		drawDamageNumbers(damageNumbers, currentPlayer);
		drawPlayerNames();
		ctx.restore();

		// Check if player has moved too far from shop/sell inventory
		if ((inShopInventory || inSellInventory) && shopPosition && players[playerId]) {
			const currentPos = [players[playerId].mapX, players[playerId].mapY];
			const shopPos = [shopPosition.mapX, shopPosition.mapY];

			if (!isNearby(currentPos, shopPos)) {
				// Player moved too far, close shop/sell inventory
				if (inShopInventory) {
					shopInventory = {};
					inShopInventory = false;
				}
				if (inSellInventory) {
					inSellInventory = false;
				}
				shopPosition = null;
			}
		}

		//Draw UI elements
		if (crafting && (Math.abs(currentPlayer.mapX - crafting.x) > 1 || Math.abs(currentPlayer.mapY - crafting.y) > 1)) {
			crafting = null;
		}
		if (!crafting && !inInventory) hover = null;
		if (crafting) crafting.buttons = drawCrafting(crafting, inventory, hover);
		if (!inInventory) drag = null;
		if (inInventory) {
			drawInventory(inventory, "Inventory", slots, drag);
		} else if (inSellInventory) {
			drawInventory(inventory, "Sell Items");
		} else if (inShopInventory) {
			drawShopInventory(shopInventory, players[playerId].speed, players[playerId].damage, players[playerId].maxHealth, shopName);
		}

		drawHUD(currentPlayer);

		const menuOpen = crafting || inInventory || inShopInventory || inSellInventory || inControlsMenu;
		if (currentPlayer.interactionPrompt && !menuOpen && !isTyping && !mobileKeyboardVisible) {
			drawInteractionPrompt(currentPlayer.interactionPrompt, isMobile);
		}

		// Draw chat box or toggle button
		let chatCloseButton = null;
		let chatToggleButton = null;
		let mobileChatBox = null;
		if (isMobile) {
			// Always show mobile chat box
			mobileChatBox = drawMobileChatBox(globalChatMessages, isTyping, inputString);
			chatBoxBounds = mobileChatBox; // Store for touch detection

			// Draw on-screen keyboard if visible
			if (mobileKeyboardVisible) {
				mobileKeyboardData = drawMobileKeyboard(true);
			}
		} else {
			// Desktop: toggle between chat and button
			if (chatBoxVisible) {
				chatCloseButton = drawChatBox(globalChatMessages, isTyping, inputString);
			} else {
				chatToggleButton = drawChatToggleButton();
			}
		}

		// Draw pickup notifications
		drawPickupNotifications(pickupNotifications)

		// Draw and handle mobile controls
		if (isMobile && playerId && players[playerId]) {
			const buttonSize = 80;
			const buttonGap = 15;
			const edgeMargin = 20;

			// Movement buttons (bottom left)
			const upButton = { x: edgeMargin + buttonSize + buttonGap, y: canvas.height - edgeMargin - buttonSize * 2 - buttonGap };
			const downButton = { x: edgeMargin + buttonSize + buttonGap, y: canvas.height - edgeMargin - buttonSize };
			const leftButton = { x: edgeMargin, y: canvas.height - edgeMargin - buttonSize };
			const rightButton = { x: edgeMargin + (buttonSize + buttonGap) * 2, y: canvas.height - edgeMargin - buttonSize };

			// Action buttons (bottom right)
			const attackButton = { x: canvas.width - edgeMargin - buttonSize * 2 - buttonGap, y: canvas.height - edgeMargin - buttonSize };
			const interactButton = { x: canvas.width - edgeMargin - buttonSize, y: canvas.height - edgeMargin - buttonSize };

			// Inventory button (top left, below HUD which is ~120px tall)
			const inventoryButton = { x: edgeMargin, y: 175 };

			const mobileButtons = {
				up: { ...upButton, width: buttonSize, height: buttonSize, key: "up", direction: "up", action: "walk" },
				down: { ...downButton, width: buttonSize, height: buttonSize, key: "down", direction: "down", action: "walk" },
				left: { ...leftButton, width: buttonSize, height: buttonSize, key: "left", direction: "left", action: "walk" },
				right: { ...rightButton, width: buttonSize, height: buttonSize, key: "right", direction: "right", action: "walk" },
				attack: { ...attackButton, width: buttonSize, height: buttonSize, key: "attack", direction: "current", action: "attack" },
				interact: { ...interactButton, width: buttonSize, height: buttonSize, key: "interact", direction: "current", action: "idle" },
				inventory: { ...inventoryButton, width: buttonSize, height: buttonSize, key: "inventory", direction: "current", action: "idle" }
			};

			// Check which buttons are being touched (skip if keyboard is visible)
			const touchedButtons = new Set();
			let touchingAnyButton = false;
			if (!mobileKeyboardVisible) {
				for (const [touchId, touchPos] of activeTouches) {
					for (const [btnName, btn] of Object.entries(mobileButtons)) {
						if (touchPos.x >= btn.x && touchPos.x <= btn.x + btn.width &&
						    touchPos.y >= btn.y && touchPos.y <= btn.y + btn.height) {
							touchedButtons.add(btnName);
							touchingAnyButton = true;
						}
					}
				}
			}

			// If not touching any mobile button, allow UI clicks (but not continuously)
			// Only set mouseLeftClicked once when touch first starts, not every frame
			if (!touchingAnyButton && activeTouches.size > 0 && !lastTouchWasButton) {
				// Don't set mouseLeftClicked here - let touchend handle it
			} else if (touchingAnyButton) {
				// Touching a mobile button, don't trigger UI clicks
				lastTouchWasButton = true;
			}

			// Process button touches
			const player = players[playerId];
			for (const [btnName, btn] of Object.entries(mobileButtons)) {
				const isTouched = touchedButtons.has(btnName);
				const wasHeld = keysHeld[btn.key];

				if (isTouched && !wasHeld) {
					// Button just pressed
					keysHeld[btn.key] = true;

					// Close shop/sell inventory when any mobile button is pressed (except inventory button)
					if (btn.key !== "inventory") {
						if (inShopInventory) {
							shopInventory = {};
							inShopInventory = false;
							shopPosition = null;
						} else if (inSellInventory) {
							inSellInventory = false;
							shopPosition = null;
						}
					}

					// Handle inventory button specially (don't send to server)
					if (btn.key === "inventory") {
						crafting = null;
						inInventory = !inInventory;
					} else {
						socket.send(JSON.stringify({
							type: "keydown",
							dir: btn.key,
							pressed: true,
							playerID: userId
						}));

						if (btn.key === "attack") {
							if (!player.attackEndTime || Date.now() >= player.attackEndTime) {
								player.action = "attack";
								player.frameIndex = 0;
								player.frameTimer = 0;
								player.attackEndTime = Date.now() + attackCooldown;
							}
						} else if (btn.key !== "interact") {
							if (player.action !== "attack") player.action = btn.action;
							if (btn.direction !== "current") {
								player.direction = btn.direction;
							}
						}
					}
				} else if (!isTouched && wasHeld) {
					// Button just released
					keysHeld[btn.key] = false;

					// Don't send server message for inventory button
					if (btn.key !== "inventory") {
						socket.send(JSON.stringify({
							type: "keydown",
							dir: btn.key,
							pressed: false,
							playerID: userId
						}));

						if (btn.key !== "attack" && btn.key !== "interact" && player.action !== "attack") {
							// Update player action based on remaining held keys
							if (!keysHeld.up && !keysHeld.down && !keysHeld.left && !keysHeld.right) {
								player.action = "idle";
							}
						}
					}
				}
			}

			// Draw mobile buttons (hide controls/attack/interact when keyboard is visible)
			const drawMobileButton = (btn, label, color = "rgba(255, 255, 255, 0.3)", btnName, width = buttonSize, height = buttonSize) => {
				const isTouched = touchedButtons.has(btnName);
				ctx.fillStyle = isTouched ? "rgba(255, 255, 255, 0.6)" : color;
				ctx.fillRect(btn.x, btn.y, width, height);
				ctx.strokeStyle = "rgba(255, 255, 255, 0.8)";
				ctx.lineWidth = 2;
				ctx.strokeRect(btn.x, btn.y, width, height);
				ctx.fillStyle = "white";
				setGameFont(20);
				ctx.textAlign = "center";
				ctx.textBaseline = "middle";
				drawGameText(label, btn.x + width / 2, btn.y + height / 2);
			};

			if (!mobileKeyboardVisible) {
				// Show all buttons when keyboard is closed
				drawMobileButton(upButton, "↑", "rgba(255, 255, 255, 0.3)", "up");
				drawMobileButton(downButton, "↓", "rgba(255, 255, 255, 0.3)", "down");
				drawMobileButton(leftButton, "←", "rgba(255, 255, 255, 0.3)", "left");
				drawMobileButton(rightButton, "→", "rgba(255, 255, 255, 0.3)", "right");
				drawMobileButton(attackButton, "⚔", "rgba(220, 53, 69, 0.5)", "attack");
				drawMobileButton(interactButton, "E", "rgba(53, 152, 220, 0.5)", "interact");
				drawMobileButton(inventoryButton, "I", inInventory ? "rgba(255, 193, 7, 0.8)" : "rgba(255, 193, 7, 0.5)", "inventory");
			} else {
				// Only show inventory button when keyboard is open
				drawMobileButton(inventoryButton, "I", inInventory ? "rgba(255, 193, 7, 0.8)" : "rgba(255, 193, 7, 0.5)", "inventory");
			}
		}

		// Draw minimap
		const minimapButtons = drawMinimap(currentPlayer, minimapImage, minimapVisible, isMobile, worldTime);

		// Draw controls menu (after chat and minimap so overlay covers them)
		let logoutButton = null;
		if (inControlsMenu) {
			// Draw semi-transparent overlay over everything
			ctx.fillStyle = "rgba(0, 0, 0, 0.7)";
			ctx.fillRect(0, 0, canvas.width, canvas.height);

			drawControls();

			// Draw logout button in top left (bigger size)
			const buttonWidth = 150;
			const buttonHeight = 50;
			const buttonX = 20;
			const buttonY = 20;

			// Button background
			ctx.fillStyle = "rgba(220, 53, 69, 0.9)";
			ctx.fillRect(buttonX, buttonY, buttonWidth, buttonHeight);

			// Button border
			ctx.strokeStyle = "rgba(255, 255, 255, 0.8)";
			ctx.lineWidth = 2;
			ctx.strokeRect(buttonX, buttonY, buttonWidth, buttonHeight);

			// Button text
			ctx.fillStyle = "white";
			setGameFont(18);
			ctx.textAlign = "center";
			ctx.textBaseline = "middle";
			drawGameText("Logout", buttonX + buttonWidth / 2, buttonY + buttonHeight / 2);

			logoutButton = { x: buttonX, y: buttonY, width: buttonWidth, height: buttonHeight };
		}

		if (mouseLeftClicked) {
			//Handle logout button click
			if (logoutButton && inControlsMenu) {
				if (mouseLeftX >= logoutButton.x &&
					mouseLeftX <= logoutButton.x + logoutButton.width &&
					mouseLeftY >= logoutButton.y &&
					mouseLeftY <= logoutButton.y + logoutButton.height) {
					// Redirect to login page
					window.location.href = "/";
					mouseLeftClicked = false;
				}
			}

			//Handle chat close button click
			if (chatCloseButton && chatBoxVisible) {
				if (mouseLeftX >= chatCloseButton.closeButtonX &&
					mouseLeftX <= chatCloseButton.closeButtonX + chatCloseButton.closeButtonSize &&
					mouseLeftY >= chatCloseButton.closeButtonY &&
					mouseLeftY <= chatCloseButton.closeButtonY + chatCloseButton.closeButtonSize) {
					chatBoxVisible = false;
					mouseLeftClicked = false;
				}
			}

			//Handle chat toggle button click
			if (chatToggleButton && !chatBoxVisible) {
				if (mouseLeftX >= chatToggleButton.buttonX &&
					mouseLeftX <= chatToggleButton.buttonX + chatToggleButton.buttonSize &&
					mouseLeftY >= chatToggleButton.buttonY &&
					mouseLeftY <= chatToggleButton.buttonY + chatToggleButton.buttonSize) {
					chatBoxVisible = true;
					mouseLeftClicked = false;
				}
			}

			//Handle minimap close button click
			if (minimapButtons && minimapVisible && minimapButtons.closeButtonX) {
				if (mouseLeftX >= minimapButtons.closeButtonX &&
					mouseLeftX <= minimapButtons.closeButtonX + minimapButtons.closeButtonSize &&
					mouseLeftY >= minimapButtons.closeButtonY &&
					mouseLeftY <= minimapButtons.closeButtonY + minimapButtons.closeButtonSize) {
					minimapVisible = false;
					mouseLeftClicked = false;
				}
			}

			//Handle minimap toggle button click
			if (minimapButtons && !minimapVisible && minimapButtons.toggleButtonX) {
				if (mouseLeftX >= minimapButtons.toggleButtonX &&
					mouseLeftX <= minimapButtons.toggleButtonX + minimapButtons.toggleButtonSize &&
					mouseLeftY >= minimapButtons.toggleButtonY &&
					mouseLeftY <= minimapButtons.toggleButtonY + minimapButtons.toggleButtonSize) {
					minimapVisible = true;
					mouseLeftClicked = false;
				}
			}

			//Handle shop/sell inventory clicks - Desktop only
			if (!isMobile && mouseLeftClicked && inShopInventory) {
				for (const item in shopInventory) {
					const currentItem = shopInventory[item];
					if (mouseLeftX >= currentItem.xPosition && mouseLeftX <= currentItem.xPosition + 80 &&
						mouseLeftY >= currentItem.yPosition && mouseLeftY <= currentItem.yPosition + 80) {
						selectedItem = currentItem;

						// Check if upgrade is already maxed before sending request
						const player = players[playerId];
						const isMaxed = (selectedItem.itemName === "Speed Upgrade" && player.speed >= 10) ||
						                (selectedItem.itemName === "Health Upgrade" && player.maxHealth >= 1000) ||
						                (selectedItem.itemName === "Sword Upgrade" && player.damage >= 50);

						if (!isMaxed) {
							socket.send(JSON.stringify({
								type: "keydown",
								dir: "buyItem",
								pressed: true,
								playerID: userId,
								item: selectedItem.itemName
							}));
						}
						break;
					}
				}
				mouseLeftClicked = false;
			} else if (!isMobile && mouseLeftClicked && inSellInventory) {
				for (const item in inventory) {
					const currentItem = inventory[item];
					if (mouseLeftX >= currentItem.xPosition && mouseLeftX <= currentItem.xPosition + 80 &&
						mouseLeftY >= currentItem.yPosition && mouseLeftY <= currentItem.yPosition + 80) {
						selectedItem = currentItem;
						socket.send(JSON.stringify({
							type: "keydown",
							dir: "sellItem",
							pressed: true,
							playerID: userId,
							item: selectedItem.itemName
						}));
						break;
					}
				}
				mouseLeftClicked = false;
			}

			//Handle left-click to attack (desktop only) - only when NOT interacting with any GUI
			if (!isMobile && mouseLeftClicked && !isTyping &&
				!crafting && !inInventory && !inShopInventory && !inSellInventory &&
				playerId && players[playerId]) {

				// Don't attack if the click landed on a visible GUI overlay (chat box / minimap)
				const insidePanel = (panel) =>
					panel && panel.panelX !== undefined &&
					mouseLeftX >= panel.panelX && mouseLeftX <= panel.panelX + panel.panelWidth &&
					mouseLeftY >= panel.panelY && mouseLeftY <= panel.panelY + panel.panelHeight;

				const clickedChat = chatBoxVisible && insidePanel(chatCloseButton);
				const clickedMinimap = minimapVisible && insidePanel(minimapButtons);

				if (!clickedChat && !clickedMinimap) {
					const player = players[playerId];
					// Respect the same client-side attack cooldown as the spacebar attack
					if (!player.attackEndTime || Date.now() >= player.attackEndTime) {
						socket.send(JSON.stringify({
							type: "keydown",
							dir: "attack",
							pressed: true,
							playerID: userId,
						}));

						player.action = "attack";
						player.frameIndex = 0;
						player.frameTimer = 0;
						player.attackEndTime = Date.now() + attackCooldown;
					}
				}
			}

			// Click handled - reset so each press triggers at most one attack/action
			mouseLeftClicked = false;
		}

		//Draw delete X on all inventory items (desktop only - mobile uses hold to drop)
		if (!isMobile && inInventory && !inShopInventory && !inSellInventory) {
			const deleteButtonSize = 28;

			for (const slot of slots) {
				if (drag?.active && drag.source === slot) continue;
				const currentItem = slot.stack;
				if (currentItem?.itemAmount > 0) {
					const deleteButtonX = slot.x + 80 - deleteButtonSize;
					const deleteButtonY = slot.y;

					// Draw red background
					ctx.fillStyle = "rgba(220, 53, 69, 0.9)";
					ctx.fillRect(deleteButtonX, deleteButtonY, deleteButtonSize, deleteButtonSize);

					// Draw border
					ctx.strokeStyle = "rgba(255, 255, 255, 0.8)";
					ctx.lineWidth = 2;
					ctx.strokeRect(deleteButtonX, deleteButtonY, deleteButtonSize, deleteButtonSize);

					// Draw black X
					ctx.strokeStyle = "black";
					ctx.lineWidth = 3;
					const padding = 6;
					ctx.beginPath();
					// First diagonal
					ctx.moveTo(deleteButtonX + padding, deleteButtonY + padding);
					ctx.lineTo(deleteButtonX + deleteButtonSize - padding, deleteButtonY + deleteButtonSize - padding);
					// Second diagonal
					ctx.moveTo(deleteButtonX + deleteButtonSize - padding, deleteButtonY + padding);
					ctx.lineTo(deleteButtonX + padding, deleteButtonY + deleteButtonSize - padding);
					ctx.stroke();
				}
			}
		}

		if (inInventory && hover && !drag) {
			const name = hover.target?.stack?.itemName;
			const armour = armourRecipes.find(recipe => recipe.name === name);
			if (armour) drawArmourTooltip(armour, hover);
		}
		if (inInventory && drag?.active) drawDraggedItem(drag.source.stack, drag);
		requestAnimationFrame(draw);
	}

	loadImages(() => {
		requestAnimationFrame(draw);
	});
}
