// shots.js — 截图定格场景：?shot=<名字>&seed=<数字> 打开游戏时，
// 直接把状态设到某个游戏时刻，并把时钟冻结，让截图每次都一样。
// 四个场景：cover（封面）、dialogue（对话）、puzzle（解谜）、ending（通关）。

import { SHOT_SEED } from './config.js';
import { createWorldState, findHotspot } from './world.js';
import { addItem, toggleSelectItem } from './inventory.js';
import { say } from './dialogue.js';

/** 截图场景名 → 状态摆法。返回 null 表示不是截图模式。 */
export function shotStateFor(name) {
  switch (name) {
    case 'cover':
      return coverShot();
    case 'dialogue':
      return dialogueShot();
    case 'puzzle':
      return puzzleShot();
    case 'ending':
      return endingShot();
    default:
      return null;
  }
}

/**
 * 封面：刚开局的完整画面——角色、三个解谜热点、一句对话、
 * 两个物品的物品栏，全都在画面里；时钟冻结在 1.2 秒。
 */
function coverShot() {
  const state = createWorldState();
  state.clock = 1.2;
  state.flags.metKeeper = true;
  say(state, '守灯人阿海', '天快黑了，可灯塔的灯还没亮……帮我一把，好吗？');
  return state;
}

/**
 * 对话进行中：守灯人正在交代找钥匙的事；
 * 热点“守灯人”被框出来，像是正被点着。
 */
function dialogueShot() {
  const state = createWorldState();
  state.clock = 2.6;
  state.flags.metKeeper = true;
  state.focusedHotspot = 'keeper';
  say(state, '守灯人阿海', '先找找钥匙——草垫下面，也许压着什么。工具箱的锁就靠它了。');
  return state;
}

/**
 * 使用物品解谜：钥匙已找到、工具箱已打开、油壶已拿到手正拿着，
 * 对话框里是加油的反馈；物品栏里四件物品排开。
 */
function puzzleShot() {
  const state = createWorldState();
  state.clock = 4.1;
  state.flags.metKeeper = true;
  state.flags.keyFound = true;
  state.flags.toolboxOpen = true;
  addItem(state, 'key');
  addItem(state, 'oilcan');
  toggleSelectItem(state, 'oilcan');
  state.focusedHotspot = 'lamp';
  say(state, '你', '油壶拿到了。把油倒进灯里，灯芯泡透了，就差一把火。');
  return state;
}

/**
 * 通关：油灯亮着、信号旗交出去了、灯塔光束扫过海面，
 * 画面上盖着“灯塔亮了”的结算。
 */
function endingShot() {
  const state = createWorldState();
  state.clock = 6.0;
  state.flags.metKeeper = true;
  state.flags.keyFound = true;
  state.flags.toolboxOpen = true;
  state.flags.lampFilled = true;
  state.flags.lampLit = true;
  state.flags.flagGiven = true;
  state.ending = true;
  addItem(state, 'key');
  addItem(state, 'oilcan');
  return state;
}

/** 从地址栏读截图参数：?shot=cover&seed=20261207。 */
export function readShotParams(search) {
  const params = new URLSearchParams(search);
  const shot = params.get('shot');
  const seedRaw = Number(params.get('seed'));
  return {
    shot,
    seed: Number.isSafeInteger(seedRaw) ? seedRaw : SHOT_SEED,
  };
}

/**
 * 每个截图场景悬停在哪个热点上（画给评委看“这里能点”）：
 * 封面和解谜停在油灯上，对话停在守灯人身上，通关不需要悬停。
 */
export function shotHoverHotspot(name) {
  switch (name) {
    case 'cover':
    case 'puzzle':
      return findHotspot('lamp');
    case 'dialogue':
      return findHotspot('keeper');
    default:
      return null;
  }
}
