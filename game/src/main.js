// main.js — 主循环与谜题逻辑：启动、每帧画画、点中热点后发生什么。
// 规则只有一个方向：顺着故事找东西、解谜，绝不是“万物互点”。

import { CANVAS_WIDTH, CANVAS_HEIGHT, SHOT_SEED } from './config.js';
import { createWorldState, isGameComplete } from './world.js';
import { drawScene } from './paint.js';
import { attachInput, nextHotspot } from './input.js';
import {
  addItem,
  removeItem,
  toggleSelectItem,
  selectItemByIndex,
} from './inventory.js';
import {
  say,
  closeDialogue,
  talkToKeeper,
  examineLine,
  puzzleSolvedLine,
  thinkAloud,
} from './dialogue.js';
import { shotStateFor, shotHoverHotspot, readShotParams } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

// 截图模式：按 ?shot= 定格，不走正常开局；否则新开一局。
const { shot, seed } = readShotParams(window.location.search);
const frozenShot = shot ? shotStateFor(shot) : null;
let state = frozenShot ?? createWorldState();
let seedValue = seed;

if (!frozenShot) {
  say(state, '守灯人阿海', '你来啦？我是守灯人阿海。天快黑了，可灯塔的灯还没亮……');
}

// ------------------------------------------------------------------ 解谜规则

/**
 * 拿着一件物品点热点：只有“对的物品 + 对的热点 + 对的进度”才推进。
 * 错了就给一句提示，不扣东西、不罚玩家。
 */
function useItemOnHotspot(state, itemId, hotspotId) {
  const f = state.flags;
  if (itemId === 'key' && hotspotId === 'toolbox' && !f.toolboxOpen) {
    f.toolboxOpen = true;
    addItem(state, 'oilcan');
    state.selectedItem = null;
    state.lastSolved = 'toolbox';
    say(state, '你', puzzleSolvedLine('openedToolbox'));
    return true;
  }
  if (itemId === 'oilcan' && hotspotId === 'lamp' && !f.lampFilled) {
    f.lampFilled = true;
    removeItem(state, 'oilcan');
    state.lastSolved = 'lampFilled';
    say(state, '你', puzzleSolvedLine('filledLamp'));
    return true;
  }
  if (itemId === 'matches' && hotspotId === 'lamp' && f.lampFilled && !f.lampLit) {
    f.lampLit = true;
    state.lastSolved = 'lampLit';
    say(state, '你', puzzleSolvedLine('litLamp'));
    return true;
  }
  if (itemId === 'flag' && hotspotId === 'keeper' && f.lampLit && !f.flagGiven) {
    f.flagGiven = true;
    removeItem(state, 'flag');
    state.ending = true;
    state.lastSolved = 'flagGiven';
    say(state, '你', puzzleSolvedLine('gaveFlag'));
    return true;
  }
  return false;
}

/** 用错了东西：按拿着什么、点什么，给一句具体的提示。 */
function wrongItemLine(itemId, hotspotId) {
  const hints = {
    'matches-toolbox': '火柴点不着这把铜锁，得找钥匙。',
    'flag-toolbox': '旗子打不开工具箱，别硬来。',
    'key-lamp': '钥匙又点不着灯，灯要的是油和火。',
    'flag-lamp': '旗子不是灯油，点不着的。',
    'oilcan-keeper': '阿海不要油壶，他要的是灯亮起来。',
    'matches-keeper': '别拿火柴吓唬阿海，他一把年纪了。',
    'key-keeper': '钥匙是开工具箱的，不是给阿海的。',
    'matches-doormat': '草垫不用烧，掀开看看就行。',
    'flag-doormat': '旗子掀不开草垫，用手就行。',
  };
  return hints[`${itemId}-${hotspotId}`] ?? '这样用不对。换个东西试试，或者先看看别处。';
}

/**
 * 空手点热点：每个热点自己的事。
 * 草垫藏钥匙（第一谜）、守灯人说话（带记忆）、其余是观察。
 */
function clickHotspot(state, hotspotId) {
  const f = state.flags;
  if (hotspotId === 'doormat' && !f.keyFound) {
    f.keyFound = true;
    addItem(state, 'key');
    state.lastSolved = 'key';
    say(state, '你', puzzleSolvedLine('foundKey'));
    return;
  }
  if (hotspotId === 'keeper') {
    talkToKeeper(state);
    return;
  }
  say(state, '你', examineLine(state, hotspotId));
}

/** 点中一个热点的总入口：手里有东西就先试“用”，不行再按空手算。 */
function handleHotspotClick(state, hotspotId) {
  if (state.ending) return;
  if (state.selectedItem) {
    const used = useItemOnHotspot(state, state.selectedItem, hotspotId);
    if (used) return;
    say(state, '你', wrongItemLine(state.selectedItem, hotspotId));
    state.selectedItem = null;
    return;
  }
  clickHotspot(state, hotspotId);
}

// ------------------------------------------------------------------ 输入接线

const input = attachInput(canvas, {
  inventoryCount: () => state.inventory.length,
  dialogueOpen: () => state.dialogue !== null,
  onInventoryClick: (slot) => {
    if (state.ending) return;
    const itemId = state.inventory[slot];
    if (itemId) toggleSelectItem(state, itemId);
  },
  onDialogueClick: () => {
    // 通关结算出现后，对话框的点击不再关对话框（结算要按 R 重开）。
    if (!state.ending) closeDialogue(state);
  },
  onHotspotClick: (hotspotId) => handleHotspotClick(state, hotspotId),
  onBackgroundClick: () => {
    // 点空白处：先放下手里的东西，再小声想一句下一步该干什么。
    state.selectedItem = null;
    if (!state.ending) thinkAloud(state);
  },
  onSelectItem: (index) => {
    if (!state.ending) selectItemByIndex(state, index);
  },
  onCycleHotspot: () => {
    state.focusedHotspot = nextHotspot(state.focusedHotspot).id;
  },
  onActivateFocused: () => {
    const id = state.focusedHotspot;
    if (id) handleHotspotClick(state, id);
  },
  onCancelSelection: () => {
    state.selectedItem = null;
    state.focusedHotspot = null;
  },
  onHint: () => {
    if (!state.ending) thinkAloud(state);
  },
});

// R 键重开（通关后用；平时按了也没事，就是新开一局）。
window.addEventListener('keydown', (e) => {
  if (e.key === 'r' || e.key === 'R') {
    state = createWorldState();
    say(state, '守灯人阿海', '你来啦？我是守灯人阿海。天快黑了，可灯塔的灯还没亮……');
  }
});

// ------------------------------------------------------------------ 主循环

let lastTime = performance.now();

/** 每帧：推进时钟（截图模式冻结），画一帧。 */
function frame(now) {
  const dt = Math.min((now - lastTime) / 1000, 0.1);
  lastTime = now;
  if (!frozenShot) state.clock += dt;
  // 截图模式下没有真鼠标，悬停热点由 shots.js 指定。
  const hover = frozenShot ? shotHoverHotspot(shot) : input.hoveredHotspot();
  drawScene(ctx, state, seedValue, hover);
  requestAnimationFrame(frame);
}

// 画布尺寸固定 1280x800；CSS 只负责等比缩放。
canvas.width = CANVAS_WIDTH;
canvas.height = CANVAS_HEIGHT;
requestAnimationFrame(frame);

// 给自动化测试留一个读状态的口子（不影响正常玩）。
window.__lamplighter = {
  get state() {
    return state;
  },
  isComplete: () => isGameComplete(state),
};
