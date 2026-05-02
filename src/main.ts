import "./styles.css";
import {
  FPS_UPDATE_INTERVAL_MS,
  INITIAL_RANDOM_SEED,
  JUMP_KEY,
  KEY_TO_BEAM_ATTRIBUTE,
  MOVE_LEFT_KEY,
  MOVE_RIGHT_KEY,
  PRIMARY_POINTER_BUTTON,
  RESET_KEY,
  SPACE_KEY_CODE,
  SPACE_KEY_STATE,
  WORLD_DISPLAY_OFFSET,
} from "./appConstants";
import { CardSystem } from "./card/CardSystem";
import { CARD_UPGRADE_INCREMENT, PART_CARD_BY_ID, type PartCardData } from "./card/parts";
import { BEAM_ATTRIBUTE_LABELS, BeamAttribute } from "./game/BeamAttribute";
import { BattleField } from "./game/BattleField";
import { Enemy } from "./game/Enemy";
import {
  BOSS_EXTRA_ENEMY_COUNT,
  ELECTRIC_DAMAGE,
  ENEMY_COUNT,
  ENEMY_FIRST_SPAWN_X,
  ENEMY_SPAWN_SPACING,
  ENEMY_SPAWN_Y,
  FIRE_CONTACT_DAMAGE,
  PIXEL_SIM_FRAME_INTERVAL,
} from "./game/gameConstants";
import { GameRenderer } from "./game/GameRenderer";
import { GameState } from "./game/GameState";
import type { ActiveBeam, InputState } from "./game/gameTypes";
import { SeededRandom } from "./game/SeededRandom";
import { ScreenMode } from "./game/ScreenMode";
import { EVENT_DAMAGE_AMOUNT, EVENT_HEAL_AMOUNT, EVENT_HEAL_CHANCE, MIN_EVENT_HP } from "./game/stateConstants";
import { Player } from "./game/Player";
import { MapGraph } from "./map/MapGraph";
import { type MapNode, NODE_TYPE_LABELS, NodeType } from "./map/NodeTypes";
import { ElementType } from "./sim/elements";
import { FIELD_WIDTH, FRAME_DURATION_MS, VIEW_HEIGHT, VIEW_WIDTH } from "./sim/simConstants";

const canvasElement = document.querySelector<HTMLCanvasElement>("#simCanvas");
const battleScreenElement = document.querySelector<HTMLElement>("#battleScreen");
const mapScreenElement = document.querySelector<HTMLElement>("#mapScreen");
const cardScreenElement = document.querySelector<HTMLElement>("#cardScreen");
const restScreenElement = document.querySelector<HTMLElement>("#restScreen");
const eventScreenElement = document.querySelector<HTMLElement>("#eventScreen");
const runEndScreenElement = document.querySelector<HTMLElement>("#runEndScreen");
const fpsCounterElement = document.querySelector<HTMLDivElement>("#fpsCounter");
const hpValueElement = document.querySelector<HTMLElement>("#hpValue");
const maxHpValueElement = document.querySelector<HTMLElement>("#maxHpValue");
const beamValueElement = document.querySelector<HTMLElement>("#beamValue");
const enemyValueElement = document.querySelector<HTMLElement>("#enemyValue");
const worldValueElement = document.querySelector<HTMLElement>("#worldValue");
const nodeValueElement = document.querySelector<HTMLElement>("#nodeValue");
const partValueElement = document.querySelector<HTMLElement>("#partValue");
const mapNodeListElement = document.querySelector<HTMLElement>("#mapNodeList");
const cardChoiceListElement = document.querySelector<HTMLElement>("#cardChoiceList");
const cardTitleElement = document.querySelector<HTMLElement>("#cardTitle");
const restHealButtonElement = document.querySelector<HTMLButtonElement>("#restHealButton");
const restUpgradeListElement = document.querySelector<HTMLElement>("#restUpgradeList");
const eventDescriptionElement = document.querySelector<HTMLElement>("#eventDescription");
const eventContinueButtonElement = document.querySelector<HTMLButtonElement>("#eventContinueButton");
const runEndTitleElement = document.querySelector<HTMLElement>("#runEndTitle");
const runEndDescriptionElement = document.querySelector<HTMLElement>("#runEndDescription");
const runRestartButtonElement = document.querySelector<HTMLButtonElement>("#runRestartButton");
const beamButtons = Array.from(document.querySelectorAll<HTMLButtonElement>(".beam-button"));

if (
  canvasElement === null ||
  battleScreenElement === null ||
  mapScreenElement === null ||
  cardScreenElement === null ||
  restScreenElement === null ||
  eventScreenElement === null ||
  runEndScreenElement === null ||
  fpsCounterElement === null ||
  hpValueElement === null ||
  maxHpValueElement === null ||
  beamValueElement === null ||
  enemyValueElement === null ||
  worldValueElement === null ||
  nodeValueElement === null ||
  partValueElement === null ||
  mapNodeListElement === null ||
  cardChoiceListElement === null ||
  cardTitleElement === null ||
  restHealButtonElement === null ||
  restUpgradeListElement === null ||
  eventDescriptionElement === null ||
  eventContinueButtonElement === null ||
  runEndTitleElement === null ||
  runEndDescriptionElement === null ||
  runRestartButtonElement === null
) {
  throw new Error("必要なHTML要素が見つかりません。");
}

const canvas: HTMLCanvasElement = canvasElement;
const battleScreen: HTMLElement = battleScreenElement;
const mapScreen: HTMLElement = mapScreenElement;
const cardScreen: HTMLElement = cardScreenElement;
const restScreen: HTMLElement = restScreenElement;
const eventScreen: HTMLElement = eventScreenElement;
const runEndScreen: HTMLElement = runEndScreenElement;
const fpsCounter: HTMLDivElement = fpsCounterElement;
const hpValue: HTMLElement = hpValueElement;
const maxHpValue: HTMLElement = maxHpValueElement;
const beamValue: HTMLElement = beamValueElement;
const enemyValue: HTMLElement = enemyValueElement;
const worldValue: HTMLElement = worldValueElement;
const nodeValue: HTMLElement = nodeValueElement;
const partValue: HTMLElement = partValueElement;
const mapNodeList: HTMLElement = mapNodeListElement;
const cardChoiceList: HTMLElement = cardChoiceListElement;
const cardTitle: HTMLElement = cardTitleElement;
const restHealButton: HTMLButtonElement = restHealButtonElement;
const restUpgradeList: HTMLElement = restUpgradeListElement;
const eventDescription: HTMLElement = eventDescriptionElement;
const eventContinueButton: HTMLButtonElement = eventContinueButtonElement;
const runEndTitle: HTMLElement = runEndTitleElement;
const runEndDescription: HTMLElement = runEndDescriptionElement;
const runRestartButton: HTMLButtonElement = runRestartButtonElement;
const context = canvas.getContext("2d");

if (context === null) {
  throw new Error("Canvas 2Dコンテキストを取得できません。");
}

const canvasContext: CanvasRenderingContext2D = context;

canvas.width = VIEW_WIDTH;
canvas.height = VIEW_HEIGHT;
canvasContext.imageSmoothingEnabled = false;

let random = new SeededRandom(INITIAL_RANDOM_SEED);
let gameState = new GameState(INITIAL_RANDOM_SEED);
let mapGraph = new MapGraph(random);
let cardSystem = new CardSystem(random);
let currentScreen = ScreenMode.MAP;
let activeNode: MapNode | null = null;
let cardCompletionNode: MapNode | null = null;

const field = new BattleField();
const player = new Player();
const renderer = new GameRenderer(canvasContext);
const pressedKeys = new Set<string>();
const activeBeams: ActiveBeam[] = [];
const dangerElements = new Set<ElementType>([ElementType.FIRE, ElementType.ELECTRIC]);

let enemies = createEnemies(ENEMY_COUNT);
let mouseCellX = VIEW_WIDTH / 2;
let mouseCellY = VIEW_HEIGHT / 2;
let isFiring = false;
let battleWon = false;
let lastFrameTime = 0;
let fpsFrameCount = 0;
let fpsLastUpdateTime = 0;
let pixelSimFrameCount = 0;

showMapScreen();
requestAnimationFrame(loop);

function loop(time: number): void {
  if (time - lastFrameTime >= FRAME_DURATION_MS) {
    lastFrameTime = time - ((time - lastFrameTime) % FRAME_DURATION_MS);

    if (currentScreen === ScreenMode.BATTLE) {
      updateBattle();
      renderer.render(canvasContext, field, player, enemies, activeBeams);
    }

    updateFps(time);
    updateHud();
  }

  requestAnimationFrame(loop);
}

function updateBattle(): void {
  const input = buildInputState();
  const stats = gameState.getStats();

  if (pixelSimFrameCount % PIXEL_SIM_FRAME_INTERVAL === 0) {
    field.step();
  }

  pixelSimFrameCount += 1;

  if (!battleWon && player.hp > 0) {
    player.update(input, field, stats);

    for (const enemy of enemies) {
      enemy.update(player, field);
    }

    applyEnvironmentalDamage();

    for (const shot of player.tryShoot(input, stats)) {
      activeBeams.push(field.firePlayerBeam(shot, enemies));
    }

    battleWon = enemies.every((enemy) => !enemy.isAlive);

    if (battleWon && activeNode !== null) {
      gameState.setCurrentHpFromBattle(player.hp);
      showCardScreen(activeNode, "戦闘報酬");
    }
  }

  if (player.hp <= 0) {
    gameState.setCurrentHpFromBattle(player.hp);
    showRunEnd(false);
  }

  field.updateCamera(player.getCenterX());
  updateActiveBeams();
}

function buildInputState(): InputState {
  return {
    left: pressedKeys.has(MOVE_LEFT_KEY),
    right: pressedKeys.has(MOVE_RIGHT_KEY),
    jump: pressedKeys.has(JUMP_KEY) || pressedKeys.has(SPACE_KEY_STATE),
    fire: isFiring,
    mouseWorldX: field.getMouseWorldX(mouseCellX),
    mouseWorldY: mouseCellY,
  };
}

function applyEnvironmentalDamage(): void {
  for (const enemy of enemies) {
    if (!enemy.isAlive) {
      continue;
    }

    if (field.overlapsElement(enemy.x, enemy.y, enemy.width, enemy.height, dangerElements)) {
      enemy.takeDamage(FIRE_CONTACT_DAMAGE + ELECTRIC_DAMAGE, field);
    }
  }

  if (field.overlapsElement(player.x, player.y, player.width, player.height, dangerElements)) {
    player.takeDamage(FIRE_CONTACT_DAMAGE + ELECTRIC_DAMAGE);
  }
}

function updateActiveBeams(): void {
  for (const beam of activeBeams) {
    beam.lifeFrames -= 1;
  }

  for (let index = activeBeams.length - 1; index >= 0; index -= 1) {
    if (activeBeams[index].lifeFrames <= 0) {
      activeBeams.splice(index, 1);
    }
  }
}

function showMapScreen(): void {
  activeNode = null;
  currentScreen = ScreenMode.MAP;
  setVisibleScreen(ScreenMode.MAP);
  renderMap();
  updateHud();
}

function renderMap(): void {
  const availableNodes = new Set(
    mapGraph.getAvailableNodes(gameState.currentWorldIndex, gameState.currentNodeId).map((node) => node.id),
  );
  const worldNodes = mapGraph.getWorldNodes(gameState.currentWorldIndex);
  const layerDepths = [...new Set(worldNodes.map((node) => node.depth))].sort((a, b) => a - b);

  mapNodeList.replaceChildren();

  for (const depth of layerDepths) {
    const layer = document.createElement("div");
    layer.className = "map-layer";

    for (const node of worldNodes.filter((worldNode) => worldNode.depth === depth)) {
      const button = document.createElement("button");
      const isAvailable = availableNodes.has(node.id);
      const isCompleted = gameState.completedNodeIds.has(node.id);
      button.type = "button";
      button.className = `map-node map-node-${node.type.toLowerCase()}`;
      button.textContent = NODE_TYPE_LABELS[node.type];
      button.disabled = !isAvailable || isCompleted;
      button.dataset.state = isCompleted ? "completed" : isAvailable ? "available" : "locked";
      button.addEventListener("click", () => startNode(node));
      layer.append(button);
    }

    mapNodeList.append(layer);
  }
}

function startNode(node: MapNode): void {
  activeNode = node;

  switch (node.type) {
    case NodeType.BATTLE:
    case NodeType.BOSS:
      startBattle(node);
      break;
    case NodeType.CARD:
      showCardScreen(node, "カード選択");
      break;
    case NodeType.REST:
      showRestScreen(node);
      break;
    case NodeType.EVENT:
      showEventScreen(node);
      break;
  }
}

function startBattle(node: MapNode): void {
  currentScreen = ScreenMode.BATTLE;
  setVisibleScreen(ScreenMode.BATTLE);
  resetBattle(node.type === NodeType.BOSS ? ENEMY_COUNT + BOSS_EXTRA_ENEMY_COUNT : ENEMY_COUNT);
}

function showCardScreen(completionNode: MapNode, title: string): void {
  currentScreen = ScreenMode.CARD;
  cardCompletionNode = completionNode;
  cardTitle.textContent = title;
  setVisibleScreen(ScreenMode.CARD);
  renderCardChoices(cardSystem.drawChoices());
}

function renderCardChoices(cards: readonly PartCardData[]): void {
  cardChoiceList.replaceChildren();

  for (const card of cards) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "card-choice";
    button.innerHTML = `<strong>${card.name}</strong><span>${card.description}</span>`;
    button.addEventListener("click", () => chooseCard(card));
    cardChoiceList.append(button);
  }
}

function chooseCard(card: PartCardData): void {
  if (cardCompletionNode === null) {
    return;
  }

  cardSystem.selectCard(gameState, card);
  completeNodeAndReturn(cardCompletionNode);
}

function showRestScreen(node: MapNode): void {
  currentScreen = ScreenMode.REST;
  activeNode = node;
  setVisibleScreen(ScreenMode.REST);
  renderRestOptions();
}

function renderRestOptions(): void {
  restUpgradeList.replaceChildren();

  for (const ownedPart of gameState.ownedParts) {
    const card = PART_CARD_BY_ID.get(ownedPart.cardId);

    if (card === undefined) {
      continue;
    }

    const button = document.createElement("button");
    button.type = "button";
    button.className = "upgrade-choice";
    button.textContent = `${card.name} Lv.${ownedPart.rank} → Lv.${ownedPart.rank + CARD_UPGRADE_INCREMENT}`;
    button.addEventListener("click", () => chooseUpgrade(ownedPart.cardId));
    restUpgradeList.append(button);
  }

  if (gameState.ownedParts.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-note";
    empty.textContent = "強化できるパーツはまだありません。";
    restUpgradeList.append(empty);
  }
}

function chooseUpgrade(cardId: string): void {
  if (activeNode === null) {
    return;
  }

  gameState.upgradePart(cardId);
  completeNodeAndReturn(activeNode);
}

function showEventScreen(node: MapNode): void {
  currentScreen = ScreenMode.EVENT;
  activeNode = node;
  setVisibleScreen(ScreenMode.EVENT);

  if (random.next() < EVENT_HEAL_CHANCE) {
    gameState.currentHp = Math.min(gameState.getStats().maxHp, gameState.currentHp + EVENT_HEAL_AMOUNT);
    eventDescription.textContent = `古い補給槽を発見。HPが${EVENT_HEAL_AMOUNT}回復した。`;
  } else {
    gameState.currentHp = Math.max(MIN_EVENT_HP, gameState.currentHp - EVENT_DAMAGE_AMOUNT);
    eventDescription.textContent = `暴走した罠が作動。HPを${EVENT_DAMAGE_AMOUNT}失った。`;
  }

  updateHud();
}

function completeNodeAndReturn(node: MapNode): void {
  gameState.completeNode(node.id);
  cardCompletionNode = null;

  if (node.type === NodeType.BOSS) {
    if (mapGraph.isFinalWorld(gameState.currentWorldIndex)) {
      gameState.runWon = true;
      showRunEnd(true);
      return;
    }

    gameState.advanceWorld();
  }

  showMapScreen();
}

function showRunEnd(won: boolean): void {
  currentScreen = ScreenMode.RUN_END;
  setVisibleScreen(ScreenMode.RUN_END);
  runEndTitle.textContent = won ? "深層到達" : "機体停止";
  runEndDescription.textContent = won
    ? "始原機械神を突破した。フェーズ3の通し進行は完了です。"
    : "コアが沈黙した。再起動して新しい経路を試せます。";
}

function resetBattle(enemyCount: number): void {
  field.generate();
  player.reset(gameState.currentHp, gameState.getStats());
  enemies = createEnemies(enemyCount);
  activeBeams.length = 0;
  pressedKeys.clear();
  isFiring = false;
  battleWon = false;
  pixelSimFrameCount = 0;
  updateBeamUi();
}

function resetRun(): void {
  random = new SeededRandom(Date.now());
  gameState = new GameState(random.getSeed());
  mapGraph = new MapGraph(random);
  cardSystem = new CardSystem(random);
  activeNode = null;
  cardCompletionNode = null;
  showMapScreen();
}

function updateFps(time: number): void {
  fpsFrameCount += 1;

  if (time - fpsLastUpdateTime < FPS_UPDATE_INTERVAL_MS) {
    return;
  }

  const elapsedSeconds = (time - fpsLastUpdateTime) / 1000;
  const fps = Math.round(fpsFrameCount / elapsedSeconds);
  fpsCounter.textContent = `FPS ${fps}`;
  fpsFrameCount = 0;
  fpsLastUpdateTime = time;
}

function updateHud(): void {
  const stats = gameState.getStats();
  const hp = currentScreen === ScreenMode.BATTLE ? player.hp : gameState.currentHp;
  const remainingEnemies = currentScreen === ScreenMode.BATTLE ? enemies.filter((enemy) => enemy.isAlive).length : 0;

  hpValue.textContent = `${hp}`;
  maxHpValue.textContent = `${stats.maxHp}`;
  enemyValue.textContent = `${remainingEnemies}`;
  beamValue.textContent = BEAM_ATTRIBUTE_LABELS[player.currentAttribute];
  worldValue.textContent = `${gameState.currentWorldIndex + WORLD_DISPLAY_OFFSET}`;
  nodeValue.textContent = activeNode === null ? "-" : NODE_TYPE_LABELS[activeNode.type];
  partValue.textContent = `${gameState.ownedParts.length}`;
}

function updateBeamUi(): void {
  beamButtons.forEach((button) => {
    const attribute = getBeamAttributeFromButton(button);
    button.classList.toggle("active", attribute === player.currentAttribute);
  });

  beamValue.textContent = BEAM_ATTRIBUTE_LABELS[player.currentAttribute];
}

function getBeamAttributeFromButton(button: HTMLButtonElement): BeamAttribute | null {
  const beamName = button.dataset.beam;

  if (beamName === undefined || !isBeamAttribute(beamName)) {
    return null;
  }

  return beamName;
}

function isBeamAttribute(value: string): value is BeamAttribute {
  return Object.values(BeamAttribute).includes(value as BeamAttribute);
}

function createEnemies(enemyCount: number): Enemy[] {
  const createdEnemies: Enemy[] = [];

  for (let index = 0; index < enemyCount; index += 1) {
    const x = Math.min(ENEMY_FIRST_SPAWN_X + index * ENEMY_SPAWN_SPACING, FIELD_WIDTH - ENEMY_SPAWN_SPACING);
    createdEnemies.push(new Enemy(x, ENEMY_SPAWN_Y));
  }

  return createdEnemies;
}

function setVisibleScreen(screenMode: ScreenMode): void {
  battleScreen.hidden = screenMode !== ScreenMode.BATTLE;
  mapScreen.hidden = screenMode !== ScreenMode.MAP;
  cardScreen.hidden = screenMode !== ScreenMode.CARD;
  restScreen.hidden = screenMode !== ScreenMode.REST;
  eventScreen.hidden = screenMode !== ScreenMode.EVENT;
  runEndScreen.hidden = screenMode !== ScreenMode.RUN_END;
}

function updateMouseCell(event: PointerEvent): void {
  const rect = canvas.getBoundingClientRect();
  mouseCellX = Math.floor(((event.clientX - rect.left) / rect.width) * VIEW_WIDTH);
  mouseCellY = Math.floor(((event.clientY - rect.top) / rect.height) * VIEW_HEIGHT);
}

beamButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const attribute = getBeamAttributeFromButton(button);

    if (attribute !== null) {
      player.setAttribute(attribute);
      updateBeamUi();
    }
  });
});

restHealButton.addEventListener("click", () => {
  if (activeNode === null) {
    return;
  }

  gameState.healAtRest();
  completeNodeAndReturn(activeNode);
});

eventContinueButton.addEventListener("click", () => {
  if (activeNode !== null) {
    completeNodeAndReturn(activeNode);
  }
});

runRestartButton.addEventListener("click", resetRun);

canvas.addEventListener("pointerdown", (event) => {
  if (event.button !== PRIMARY_POINTER_BUTTON || currentScreen !== ScreenMode.BATTLE) {
    return;
  }

  canvas.setPointerCapture(event.pointerId);
  updateMouseCell(event);
  isFiring = true;
});

canvas.addEventListener("pointermove", updateMouseCell);

canvas.addEventListener("pointerup", (event) => {
  isFiring = false;
  canvas.releasePointerCapture(event.pointerId);
});

canvas.addEventListener("pointercancel", () => {
  isFiring = false;
});

window.addEventListener("keydown", (event) => {
  const key = event.code === SPACE_KEY_CODE ? SPACE_KEY_STATE : event.key.toLowerCase();

  if (key === SPACE_KEY_STATE) {
    event.preventDefault();
  }

  if (key === RESET_KEY) {
    resetRun();
    return;
  }

  const attribute = KEY_TO_BEAM_ATTRIBUTE[event.key];

  if (attribute !== undefined) {
    player.setAttribute(attribute);
    updateBeamUi();
    return;
  }

  pressedKeys.add(key);
});

window.addEventListener("keyup", (event) => {
  const key = event.code === SPACE_KEY_CODE ? SPACE_KEY_STATE : event.key.toLowerCase();
  pressedKeys.delete(key);
});
