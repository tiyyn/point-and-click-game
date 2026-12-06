// dialogue.js — 对话与 NPC 记忆：守灯人阿海记得玩家做过的事，
// 每句话都按当前进度分支；同一件事不会问第二遍。

import { KEEPER_LINES, EXAMINE_LINES, PUZZLE_LINES, THINKING_LINES } from './config.js';

/** 打开一个对话框：说话人 + 台词。 */
export function say(state, speaker, text) {
  state.dialogue = { speaker, text };
}

/** 关掉对话框。 */
export function closeDialogue(state) {
  state.dialogue = null;
}

/**
 * 守灯人现在会对玩家说什么。
 * 按记忆从新到旧判断：旗交了 > 灯亮了 > 油加满了 > 箱子开了 > 钥匙找到了 > 见过面 > 初见。
 * 第一次见面会把 metKeeper 记下来，以后就不再自我介绍。
 */
export function keeperLine(state) {
  const f = state.flags;
  if (f.flagGiven) return KEEPER_LINES.flagGiven;
  if (f.lampLit) return KEEPER_LINES.lampLit;
  if (f.lampFilled) return KEEPER_LINES.lampFilled;
  if (f.toolboxOpen) return KEEPER_LINES.toolboxOpen;
  if (f.keyFound) return KEEPER_LINES.keyFound;
  if (f.metKeeper) return KEEPER_LINES.afterMeeting;
  f.metKeeper = true;
  return KEEPER_LINES.firstMeeting;
}

/** 和守灯人说话：把上面那句台词放进对话框。 */
export function talkToKeeper(state) {
  say(state, '守灯人阿海', keeperLine(state));
}

/**
 * 点一个热点、但没有物品可用时看到的观察台词。
 * 同样按记忆分支：比如工具箱上锁时和打开后，看到的东西不一样。
 */
export function examineLine(state, hotspotId) {
  const f = state.flags;
  switch (hotspotId) {
    case 'doormat':
      return f.keyFound ? EXAMINE_LINES.doormatEmpty : EXAMINE_LINES.doormatLocked;
    case 'toolbox':
      if (f.toolboxOpen) return EXAMINE_LINES.toolboxEmpty;
      return EXAMINE_LINES.toolboxLocked;
    case 'lamp':
      if (f.lampLit) return EXAMINE_LINES.lampLitIdle;
      if (f.lampFilled) return EXAMINE_LINES.lampFilledIdle;
      return EXAMINE_LINES.lampEmpty;
    case 'lighthouse':
      return f.lampLit ? EXAMINE_LINES.lighthouseLit : EXAMINE_LINES.lighthouseDark;
    case 'keeper':
      return EXAMINE_LINES.keeperIdle;
    default:
      return '海风吹过，什么也没发生。';
  }
}

/** 解谜成功时的台词：从 PUZZLE_LINES 取，配一个“你”的说话人。 */
export function puzzleSolvedLine(kind) {
  return PUZZLE_LINES[kind] ?? '';
}

/**
 * 点空白处时玩家的心里话：按当前进度提示下一步。
 * 卡住了就点一下空白处，不用翻攻略。
 */
export function hintForStuckPlayer(state) {
  const f = state.flags;
  if (f.flagGiven) return THINKING_LINES.done;
  if (f.lampLit) return THINKING_LINES.giveFlag;
  if (f.lampFilled) return THINKING_LINES.lightLamp;
  if (f.toolboxOpen) return THINKING_LINES.fillLamp;
  if (f.keyFound) return THINKING_LINES.openToolbox;
  return THINKING_LINES.findKey;
}

/** 把心里话放进对话框（说话人是“你”）。 */
export function thinkAloud(state) {
  say(state, '你', hintForStuckPlayer(state));
}
