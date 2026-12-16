import { createCustomiser } from "./customise.js";
import { drawButton, drawClose } from "./ui.js";
import { equipmentSlots, DEFAULT_EQUIPMENT, loadImages, sprites, playerImages } from "./images.js";
import {
	setGameFont, drawGameText, drawPauseMenu, drawItemTooltip, drawCrafting, recipeList, applyCameraZoom, drawDamageNumbers, drawMap, drawPlayer, drawPlayerNames, drawEnemy, drawDrop, drawObject, menuCloseButton, drawInventory, drawDraggedItem, isNearby,
	drawInteractionPrompt, drawHUD, createHotbar, drawHotbar, drawChatBox, drawPickupNotifications, drawChatToggleButton,
	getWorldTime, drawWorldLighting, drawMinimap, drawMobileChatBox, drawMobileKeyboard, updatePlayerMotion
} from "./functions.js"

export function startGame({ userId, token, logout, saveAppearance }) {
	/////////////////////////////////
	/// SERVER CONFIGURATION HERE ///	
	/////////////////////////////////
	
	//const socket = new WebSocket("wss://ws.zombieisland.online/"); //Prod server
	const socket = new WebSocket("ws://localhost:8080"); //Local server

	const armourKey = "armour:" + userId;
	socket.onopen = () => {
		let armour = {};
		try {
			armour = JSON.parse(localStorage.getItem(armourKey) || "{}");
		} catch {
			armour = {};
		}
		console.log("Connected to server");

		socket.send(JSON.stringify({
			type: "auth",
			armour,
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
			if (inPauseMenu) return handlePauseClick(e);
			const cell = hotbarAt(e);
			if (cell) return useHotbar(cell);
			mouseLeftX = (e.clientX - rect.left) * scaleX;
			mouseLeftY = (e.clientY - rect.top) * scaleY;
			const list = listAt(e);
			if (list?.maxScroll && itemPointer(e).x >= list.x + list.width - 20) {
				const thumb = list.height ** 2 / (list.height + list.maxScroll);
				const y = itemPointer(e).y - list.y;
				const offset = y - crafting.scroll * list.height / (list.height + list.maxScroll);
				const grip = offset >= 0 && offset <= thumb ? offset : thumb / 2;
				const menu = crafting;
				function move(event) {
					if (crafting !== menu) return;
					const position = itemPointer(event).y - list.y - grip;
					scrollList(position * list.maxScroll / (list.height - thumb), list);
				}
				move(e);
				window.addEventListener("mousemove", move);
				window.addEventListener("mouseup", () => window.removeEventListener("mousemove", move), { once: true });
				return;
			}
			if (closeMenuAt(e) || handleCraftingInput(e)) return;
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
		if (inPauseMenu) return handlePauseClick(e.changedTouches[0]);
		for (let i = 0; i < e.changedTouches.length; i++) {
			const touch = e.changedTouches[i];
			const cell = hotbarAt(touch);
			if (cell) {
				hotbarTouches.set(touch.identifier, cell);
				continue;
			}
			const list = listAt(touch);
			if (list) {
				if (!crafting.swipe) {
					crafting.swipe = { id: touch.identifier, y: itemPointer(touch).y, scroll: crafting.scroll, list };
				}
				continue;
			}
			if (closeMenuAt(touch) || handleCraftingInput(touch) || beginItemDrag(touch, touch.identifier)) continue;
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
			const cell = hotbarTouches.get(touch.identifier);
			if (cell) {
				hotbarTouches.delete(touch.identifier);
				if (cell === hotbarAt(touch)) useHotbar(cell);
				continue;
			}
			const swipe = crafting?.swipe;
			if (swipe?.id === touch.identifier) {
				crafting.swipe = null;
				if (!swipe.moved && Math.abs(swipe.y - itemPointer(touch).y) <= 8) handleCraftingInput(touch);
				continue;
			}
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
							setTyping(false);
						} else if (keyData.key === 'Enter') {
							sendChat();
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
					setTyping(true);
					activeTouches.delete(touch.identifier);
					touchStartTimes.delete(touch.identifier);
					touchStartPositions.delete(touch.identifier);
					continue;
				}
			} 


			if (isTap) {
				if (inSellInventory) {
					const now = Date.now();
					if (now - lastShopPurchaseTime >= SHOP_PURCHASE_COOLDOWN) {
						for (const item in inventory) {
							const currentItem = inventory[item];
							if (item === shopCurrency || !currentItem.itemAmount) continue;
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
			if (hotbarTouches.has(touch.identifier)) continue;
			const swipe = crafting?.swipe;
			if (swipe?.id === touch.identifier) {
				const delta = swipe.y - itemPointer(touch).y;
				if (Math.abs(delta) > 8) swipe.moved = true;
				if (swipe.moved) scrollList(swipe.scroll + delta, swipe.list);
				continue;
			}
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
	const customiser = createCustomiser(async appearance => {
		if (socket.readyState !== WebSocket.OPEN) throw new Error("Disconnected");
		await saveAppearance(appearance);
		socket.send(JSON.stringify({ type: "keydown", dir: "customise", pressed: true, appearance }));
	});
	let armourRecipes = [];
	let weaponRecipes = [];
	let toolRecipes = [];
	let itemRecipes = [];
	let potionRecipes = [];
	let equipmentRecipes = [];
	let tooltips = [];
	const gear = equipmentSlots.map(slot => ({ ...slot, equipped: true, stack: null }));
	let hover = null;
	let returnSlot = null;

	function listAt(event) {
		if (!crafting) return null;
		const list = recipeList(crafting.recipes[crafting.tab].length, crafting.smelting);
		if (!list.maxScroll) return null;
		const { x, y } = itemPointer(event);
		if (x < list.x || x >= list.x + list.width || y < list.y || y >= list.y + list.height) return null;
		return list;
	}

	function scrollList(offset, list) {
		const scroll = Math.max(0, Math.min(offset, list.maxScroll));
		if (scroll === crafting.scroll) return;
		crafting.scroll = scroll;
		crafting.buttons = [];
	}

	canvas.addEventListener("wheel", event => {
		const list = listAt(event);
		if (!list || event.ctrlKey) return;
		event.preventDefault();
		let delta = event.deltaY;
		if (event.deltaMode === 1) delta *= 32;
		if (event.deltaMode === 2) delta *= list.height;
		scrollList(crafting.scroll + delta, list);
	}, { passive: false });

	function handleCraftingInput(event) {
		if (!crafting) return false;
		const { x, y } = itemPointer(event);
		const button = crafting.buttons.find(b => x >= b.x && x < b.x + b.width && y >= b.y && y < b.y + b.height);
		if (!button) return false;
		if (button.purchase) {
			const now = Date.now();
			if (isMobile && now - lastShopPurchaseTime < SHOP_PURCHASE_COOLDOWN) return true;
			lastShopPurchaseTime = now;
			socket.send(JSON.stringify({ type: "keydown", dir: "buyItem", pressed: true, item: button.purchase, playerID: userId }));
		} else if (button.recipe) {
			if (crafting.pending) return true;
			crafting.pending = true;
			crafting.message = crafting.smelting ? "Smelting..." : "Crafting...";
			socket.send(JSON.stringify({ type: "keydown", dir: "craft", pressed: true, item: button.recipe, max: button.max }));
		} else if (button.label === "X") crafting = null;
		else {
			crafting.tab = button.label;
			crafting.scroll = 0;
			crafting.swipe = null;
			crafting.buttons = [];
			crafting.message = "";
		}
		return true;
	}
	let inSellInventory = false;
	let inPauseMenu = false;
	let pauseButtons = null;
	let loggingOut = false;

	function releaseInputs() {
		mouseLeftClicked = false;
		activeTouches.clear();
		for (const key of Object.keys(keysHeld)) {
			if (!keysHeld[key]) continue;
			keysHeld[key] = false;
			socket.send(JSON.stringify({ type: "keydown", dir: key, pressed: false, playerID: userId }));
		}
	}

	async function handlePauseClick(event) {
		if (!pauseButtons || loggingOut) return;
		const { x, y } = itemPointer(event);
		const inside = button => x >= button.x && x < button.x + button.width &&
			y >= button.y && y < button.y + button.height;
		if (inside(pauseButtons.resume)) inPauseMenu = false;
		if (inside(pauseButtons.logout)) {
			loggingOut = true;
			try {
				await logout();
				window.location.href = "/";
			} catch {
				loggingOut = false;
				window.alert("Could not log out. Please try again.");
			}
		}
	}

	let chatBoxVisible = true;
	let minimapVisible = true;

	let shopCurrency = null;
	let shopPosition = null; // Store shop position when opened
	let inventory = {};
	const STACK_SIZE = 99;
	const slots = Array.from({ length: 32 }, () => ({ stack: null }));
	let drag = null;
	const hotbar = createHotbar(gear, slots);
	const hotbarTouches = new Map();
	let consumables = new Set();

	function showHotbar() {
		return players[playerId] && !customiser.open && !inPauseMenu && !inInventory &&
			!inSellInventory && !crafting && !isTyping && !mobileKeyboardVisible;
	}

	function hotbarAt(event) {
		if (!showHotbar()) return null;
		const { x, y } = itemPointer(event);
		if (x < hotbar.x || x >= hotbar.x + hotbar.width || y < hotbar.y || y >= hotbar.y + hotbar.height) return null;
		//Keep clicks on the frame from triggering attacks
		return hotbar.cells.find(cell => x >= cell.x && x < cell.x + 80 && y >= cell.y && y < cell.y + 80) ?? hotbar;
	}

	function useHotbar({ slot }) {
		if (!slot?.stack || socket.readyState !== WebSocket.OPEN) return;
		if (slot.equipped) {
			socket.send(JSON.stringify({ type: "keydown", dir: "selectGear", pressed: true, slot: slot.layer }));
			players[playerId].activeSlot = slot.layer;
			return;
		}
		const item = slot.stack.itemName;
		const tool = equipmentRecipes.find(entry => entry.pickaxe && entry.name === item);
		if (tool) return equipItem(tool, slot);
		if (!consumables.has(item)) return;
		socket.send(JSON.stringify({ type: "keydown", dir: "consumeItem", pressed: true, playerID: userId, item }));
	}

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
			stack.itemAmount = stack.itemName === shopCurrency ? total : Math.min(STACK_SIZE, total - stack.index * STACK_SIZE);
			if (stack.itemAmount <= 0) slot.stack = null;
		}
		if (drag && !drag.source.stack) drag = null;

		for (const { itemName, itemAmount } of Object.values(next)) {
			if (itemAmount <= 0) continue;
			const size = itemName === shopCurrency ? itemAmount : STACK_SIZE;
			for (let index = 0; index * size < itemAmount; index++) {
				if (slots.some(slot => slot.stack?.itemName === itemName && slot.stack.index === index)) continue;
				const preferred = returnSlot?.item === itemName && !returnSlot.slot.stack;
				const empty = preferred ? returnSlot.slot : slots.find(slot => !slot.stack);
				if (!empty) return;
				empty.stack = { itemName, index, itemAmount: Math.min(size, itemAmount - index * size) };
			}
		}
	}

	function closeMenuAt(event) {
		if ((!inInventory && !inSellInventory) || mobileKeyboardVisible) return false;
		const { x, y } = itemPointer(event);
		const button = menuCloseButton();
		if (x < button.x || x >= button.x + button.size || y < button.y || y >= button.y + button.size) return false;
		inInventory = false;
		inSellInventory = false;
		shopPosition = null;
		drag = null;
		hover = null;
		mouseLeftClicked = false;
		return true;
	}

	function itemPointer(event) {
		const bounds = canvas.getBoundingClientRect();
		const x = (event.clientX - bounds.left) * canvas.width / bounds.width;
		const y = (event.clientY - bounds.top) * canvas.height / bounds.height;
		const target = [...slots, ...gear].find(slot => x >= slot.x && x < slot.x + 80 && y >= slot.y && y < slot.y + 80);
		return { x, y, target };
	}

	function beginItemDrag(event, id) {
		if (!inInventory || inSellInventory || mobileKeyboardVisible || drag) return false;
		const { x, y, target } = itemPointer(event);
		if (!target?.stack) return false;
		drag = { id, source: target, startX: x, startY: y, clientX: event.clientX, clientY: event.clientY, time: Date.now(), active: false };
		return true;
	}

	function moveItemDrag(event, id) {
		if (drag?.id !== id) return false;
		Object.assign(drag, itemPointer(event));
		if (Math.hypot(event.clientX - drag.clientX, event.clientY - drag.clientY) > (id === "mouse" ? 6 : 10)) {
			drag.active = true;
		}
		return true;
	}

	function equipItem(recipe, source) {
		const current = players[playerId].armour?.[recipe.slot];
		if (current === recipe.name) return;
		if (current && source.stack.itemAmount === 1) returnSlot = { item: current, slot: source };
		socket.send(JSON.stringify({ type: "keydown", dir: "equip", pressed: true, item: recipe.name }));
	}

	function finishItemDrag(event, id) {
		if (!moveItemDrag(event, id)) return false;
		const { source, target, active, startX, startY, time, x, y } = drag;
		drag = null;
		if (!inInventory) return true;
		const item = source.stack.itemName;
		const recipe = equipmentRecipes.find(entry => entry.name === item);
		if (source.equipped && (source.layer === "weapon" || source.layer === "tool")) {
			if (active && target?.stack && !target.equipped) {
				const replacement = equipmentRecipes.find(entry => entry.name === target.stack.itemName);
				if (replacement?.slot === source.layer) equipItem(replacement, target);
			}
			return true;
		}
		if (source.equipped) {
			if ((!active && source === target) || (target && !target.equipped && !target.stack)) {
				const total = inventory[item]?.itemAmount ?? 0;
				if (total % STACK_SIZE === 0 && !slots.some(slot => !slot.stack)) return true;
				returnSlot = active ? { item, slot: target } : null;
				socket.send(JSON.stringify({ type: "keydown", dir: "unequip", pressed: true, item }));
			}
			return true;
		}
		if (target?.equipped) {
			if (recipe && target.layer === recipe.slot) {
				equipItem(recipe, source);
			}
			return true;
		}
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
			if (!drop && recipe) {
				equipItem(recipe, source);
				return true;
			}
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
	window.addEventListener("blur", () => {
		drag = null;
		hover = null;
		if (isTyping) publishTyping(false);
	});
	window.addEventListener("focus", () => {
		if (isTyping) publishTyping(true);
	});
	canvas.addEventListener("touchcancel", event => {
		for (const touch of event.changedTouches) {
			hotbarTouches.delete(touch.identifier);
			if (crafting?.swipe?.id === touch.identifier) crafting.swipe = null;
			if (drag?.id === touch.identifier) drag = null;
			activeTouches.delete(touch.identifier);
			touchStartTimes.delete(touch.identifier);
			touchStartPositions.delete(touch.identifier);
		}
	});

	// Load minimap image
	const minimapImage = new Image();
	minimapImage.src = "../assets/HUD/map.png";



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

	function applyArmour(player, armour) {
		player.armour = armour;
		player.equipmentStyles = {};
		for (const recipe of equipmentRecipes) {
			if (armour[recipe.slot] === recipe.name) player.equipmentStyles[recipe.slot] = recipe;
		}
		if (player.id !== playerId) return;
		for (const slot of gear) {
			const itemName = armour[slot.layer];
			slot.stack = itemName ? { itemName, itemAmount: 1 } : null;
		}
		try {
			localStorage.setItem(armourKey, JSON.stringify(armour));
		} catch {
			//Storage is optional
		}
	}

	function createPlayer(data) {
		const equipment = { ...DEFAULT_EQUIPMENT, ...data.equipment };
		const player = { ...data, equipment };
		applyArmour(player, data.armour ?? {});
		return player;
	}

	function ensurePlayerDefaults(player) {
		if (!player.action) player.action = "idle";
		if (!player.direction) player.direction = "down";
		if (typeof player.frameIndex !== 'number') player.frameIndex = 0;
		if (typeof player.frameTimer !== 'number') player.frameTimer = 0;
		if (player.inBoat === undefined) player.inBoat = false;
	}

	function animatePlayer(player, deltaTime) {
		if (player.action === "attack") {
			animateSwing(player, deltaTime);
			return;
		}
		player.frameTimer = 0;
		player.frameIndex = player.motion?.walking ? Math.floor(player.motion.stride * playerImages.walk[1]) : 0;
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
			weaponRecipes = msg.weaponRecipes ?? [];
			toolRecipes = (msg.tools ?? []).filter(tool => tool.recipe);
			itemRecipes = msg.itemRecipes ?? [];
			potionRecipes = msg.potionRecipes ?? [];
			consumables = new Set(msg.consumables);
			equipmentRecipes = [...armourRecipes, ...weaponRecipes, ...(msg.tools ?? [])];
			if (msg.woodenSword) equipmentRecipes.push(msg.woodenSword);
			tooltips = [...equipmentRecipes, ...itemRecipes, ...potionRecipes];
			shopCurrency = msg.shopCurrency;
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
				if (msg.id === playerId) {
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
				if (msg.baseMaxHealth !== undefined) player.baseMaxHealth = msg.baseMaxHealth;
				if (msg.armour) applyArmour(player, msg.armour);
				if (msg.activeSlot) player.activeSlot = msg.activeSlot;
				if (msg.mapX !== undefined) player.mapX = Number(msg.mapX);
				if (msg.mapY !== undefined) player.mapY = Number(msg.mapY);
				if (msg.action === "walk" || msg.action === "idle") player.isMoving = msg.action === "walk";
				if (msg.pixelX !== undefined) player.pixelX = Number(msg.pixelX);
				if (msg.pixelY !== undefined) player.pixelY = Number(msg.pixelY);
				if (msg.targetX !== undefined) player.targetX = Number(msg.targetX);
				if (msg.targetY !== undefined) player.targetY = Number(msg.targetY);
				if (msg.username !== undefined) player.username = msg.username;
				if (msg.level !== undefined) player.level = msg.level;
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
							if (msg.armour) break;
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
						if (msg.armour) returnSlot = null;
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

		} else if (msg.type === "appearance") {
			if (players[msg.id]) players[msg.id].appearance = msg.appearance;
		} else if (msg.type === "customise") {
			inInventory = inSellInventory = inPauseMenu = false;
			crafting = drag = null;
			releaseInputs();
			customiser.show(players[playerId], msg);
		} else if (msg.type === "crafting" || msg.type === "smelting") {
			inInventory = false;
			inSellInventory = false;
			drag = null;
			const smelting = msg.type === "smelting";
			const recipes = smelting
				? { Ingots: Object.values(msg.recipes).flat() }
				: { Weapons: weaponRecipes, Tools: toolRecipes, Armour: armourRecipes, Items: itemRecipes };
			crafting = {
				x: msg.x, y: msg.y, smelting, recipes, buttons: [],
				tab: smelting ? "Ingots" : "Armour", scroll: 0
			};
		} else if (msg.type === "effect") {
			const player = players[playerId];
			player.effects ??= {};
			player.effects[msg.effect] = Date.now() + msg.duration;
		} else if (msg.type === "craftResult" && crafting) {
			crafting.pending = false;
			crafting.message = msg.error || msg.amount + " x " + msg.item + " added to inventory";
		} else if (msg.type === "shop") {
			inInventory = inSellInventory = false;
			drag = null;
			crafting = {
				x: msg.x, y: msg.y, tab: "Buy", buttons: [],
				shop: msg, currency: shopCurrency, scroll: 0,
				recipes: { Buy: [], "Craft Potions": potionRecipes }
			};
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
		"f": {"key": "interact", "direction": "current", "action": "idle"}, 
		"F": {"key": "interact", "direction": "current", "action": "idle"}
	};

	let isTyping = false;
	let inputString = "";

	function setTyping(active) {
		if (isTyping === active) return;
		isTyping = active;
		if (active) chatBoxVisible = true;
		mobileKeyboardVisible = active && isMobile;
		inputString = "";
		publishTyping(active);
	}

	function publishTyping(active) {
		if (players[playerId]) players[playerId].isTyping = active;
		if (socket.readyState === WebSocket.OPEN) {
			socket.send(JSON.stringify({ type: "typing", isTyping: active }));
		}
	}

	function sendChat() {
		if (inputString.trim()) {
			socket.send(JSON.stringify({
				type: "keydown", dir: "message", pressed: true, playerID: userId, message: inputString
			}));
		}
		setTyping(false);
	}

	function closeShop() {
		inSellInventory = false;
		shopPosition = null;
	}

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
		if (customiser.open) return;
		if (inPauseMenu) {
			if (!loggingOut && !e.repeat && e.key === "Escape") inPauseMenu = false;
			e.stopImmediatePropagation();
			return;
		}
		if (e.repeat && (e.key === "Escape" || controls[e.key]?.key === "interact")) return;

		if (crafting && !isTyping && (e.key === "Escape" || controls[e.key]?.key === "interact")) {
			crafting = null;
			e.stopImmediatePropagation();
			return;
		}


		if (inSellInventory) {
			closeShop();
			if (controls[e.key]?.key === "interact") {
				e.stopImmediatePropagation();
				return;
			}
		}

		if (!isTyping && (e.key === "t" || e.key === "T")) {
			setTyping(true);
		} else if (isTyping) {
			if (e.key === "Enter") {
				sendChat();
			} else if (e.key === "Escape") {
				setTyping(false);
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
			releaseInputs();
			pauseButtons = null;
			inPauseMenu = true;
		} else if (!e.repeat && e.key.toLowerCase() === "e") {
			drag = null;
			crafting = null;
			inInventory = !inInventory;
		} 
	});

	window.addEventListener("keydown", (event) => {
		if (customiser.open) return;
		const control = controls[event.key];
		// Don't process controls if typing or player not ready
		if (!control || isTyping || !playerId || !players[playerId]) return;

		if (control.key === "interact" && event.repeat) return;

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

		for (const id in players) {
			updatePlayerMotion(players[id], currentTime, deltaTime);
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

		ctx.fillStyle = "#287eae";
		ctx.fillRect(0, 0, canvas.width, canvas.height);

		ctx.save();
		applyCameraZoom(currentPlayer, CAMERA_ZOOM);

		drawMap(currentPlayer, currentTime, players);

		//Draw other players
		for (const id of nearbyCache.players) {
			const player = players[id];
			if (!player) continue;

			//Ensure player has valid defaults before drawing
			ensurePlayerDefaults(player);

			if (!playerImages[player.action]) continue;
			animatePlayer(player, deltaTime);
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

			if (!playerImages[player.action]) {
				ctx.restore();
				return;
			}
			animatePlayer(player, deltaTime);
			const sprite = playerImages[player.action];
			drawPlayer(currentPlayer, true, currentPlayer, sprite);
		}

		const worldTime = getWorldTime(Date.now() + serverTimeOffset);
		drawWorldLighting(worldTime);
		drawDamageNumbers(damageNumbers, currentPlayer);
		drawPlayerNames();
		ctx.restore();

		// Check if player has moved too far from shop/sell inventory
		if (inSellInventory && shopPosition && players[playerId]) {
			const currentPos = [players[playerId].mapX, players[playerId].mapY];
			const shopPos = [shopPosition.mapX, shopPosition.mapY];

			if (!isNearby(currentPos, shopPos)) {
				// Player moved too far, close shop/sell inventory
				closeShop();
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
			drawInventory(inventory, "Inventory", slots, drag, gear);
		} else if (inSellInventory) {
			drawInventory(inventory, "Sell Items", slots, drag, gear, shopCurrency);
		}

		drawHUD(currentPlayer);

		customiser.checkDistance();
		if (showHotbar()) drawHotbar(hotbar, currentPlayer.activeSlot);
		const menuOpen = customiser.open || crafting || inInventory || inSellInventory || inPauseMenu;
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
			const inventoryButton = { x: edgeMargin, y: 117 };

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

					if (btn.key === "interact" && crafting) {
						crafting = null;
						continue;
					}
					if (btn.key !== "inventory" && inSellInventory) {
						closeShop();
						if (btn.key === "interact") continue;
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
			function drawMobileButton(btn, label, name, style = "normal") {
				const pressed = touchedButtons.has(name) || (name === "inventory" && inInventory);
				ctx.save();
				ctx.globalAlpha = pressed ? 1 : 0.84;
				drawButton(btn.x, btn.y, buttonSize, buttonSize, pressed ? "active" : style);
				ctx.fillStyle = "#fff2d7";
				setGameFont(24);
				ctx.textAlign = "center";
				ctx.textBaseline = "middle";
				drawGameText(label, btn.x + buttonSize / 2, btn.y + buttonSize / 2);
				ctx.restore();
			}

			if (!mobileKeyboardVisible) {
				drawMobileButton(upButton, "↑", "up");
				drawMobileButton(downButton, "↓", "down");
				drawMobileButton(leftButton, "←", "left");
				drawMobileButton(rightButton, "→", "right");
				drawMobileButton(attackButton, "⚔", "attack", "close");
				drawMobileButton(interactButton, "F", "interact", "craft");
			}
			drawMobileButton(inventoryButton, "E", "inventory");
		}

		// Draw minimap
		const minimapButtons = drawMinimap(currentPlayer, minimapImage, minimapVisible, isMobile, worldTime);

		if (inPauseMenu) {
			pauseButtons = drawPauseMenu(currentPlayer, minimapImage, worldTime, loggingOut);
			requestAnimationFrame(draw);
			return;
		}

		if (mouseLeftClicked) {
			//Handle chat close button click
			if (chatCloseButton && chatBoxVisible) {
				if (mouseLeftX >= chatCloseButton.closeButtonX &&
					mouseLeftX <= chatCloseButton.closeButtonX + chatCloseButton.closeButtonSize &&
					mouseLeftY >= chatCloseButton.closeButtonY &&
					mouseLeftY <= chatCloseButton.closeButtonY + chatCloseButton.closeButtonSize) {
					setTyping(false);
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
			if (!isMobile && mouseLeftClicked && inSellInventory) {
				for (const item in inventory) {
					const currentItem = inventory[item];
					if (item === shopCurrency || !currentItem.itemAmount) continue;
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
				!crafting && !inInventory && !inSellInventory &&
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
		if (!isMobile && inInventory && !inSellInventory) {
			const deleteButtonSize = 28;

			for (const slot of slots) {
				if (drag?.active && drag.source === slot) continue;
				const currentItem = slot.stack;
				if (currentItem?.itemAmount > 0) {
					const deleteButtonX = slot.x + 80 - deleteButtonSize;
					const deleteButtonY = slot.y;

					drawClose(deleteButtonX, deleteButtonY, deleteButtonSize);
				}
			}
		}

		if (inInventory && hover && !drag) {
			const name = hover.target?.stack?.itemName;
			const entry = tooltips.find(recipe => recipe.name === name);
			if (entry) drawItemTooltip(entry, hover);
		}
		if (inInventory && drag?.active) drawDraggedItem(drag.source.stack, drag);
		requestAnimationFrame(draw);
	}

	loadImages(() => {
		requestAnimationFrame(draw);
	});
}
