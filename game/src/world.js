// world.js — 游戏世界的状态：从这里新建一局、查热点、推进解谜进度。
// 状态是纯数据；画画在 paint.js，对话在 dialogue.js，规则在 main.js。

import { HOTSPOTS, STARTING_ITEMS } from './config.js';

/** 新开一局的完整状态。flags 是守灯人“记住”的事，也是解谜进度。 */
export function createWorldState() {
  return {
    // 解谜进度（守灯人的记忆就存在这里）。
    flags: {
      metKeeper: false,
      keyFound: false,
      toolboxOpen: false,
      lampFilled: false,
      lampLit: false,
      flagGiven: false,
    },
    // 对话框当前显示的内容；null 表示不显示对话框。
    dialogue: null,
    // 物品栏：按获得顺序排；selected 是当前拿在手里的物品 id。
    inventory: [...STARTING_ITEMS],
    selectedItem: null,
    // 交互状态：鼠标悬停的热点、键盘 Tab 选中的热点、通关与否。
    hoverHotspot: null,
    focusedHotspot: null,
    ending: false,
    // 动画时钟（秒）。截图模式下会被冻结成固定值。
    clock: 0,
    // 刚完成的一步解谜，用来在画面上闪一下提示。
    lastSolved: null,
  };
}

/** 按 id 找热点定义；找不到返回 null。 */
export function findHotspot(id) {
  return HOTSPOTS.find((h) => h.id === id) ?? null;
}

/** 坐标落在哪个热点里（后画的在上面，所以倒序找）。 */
export function hotspotAt(x, y) {
  for (let i = HOTSPOTS.length - 1; i >= 0; i--) {
    const h = HOTSPOTS[i];
    if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h;
  }
  return null;
}

/** 物品栏里第几个槽位被点中了；点在栏外返回 -1。 */
export function inventorySlotAt(x, y, slotRects) {
  for (let i = 0; i < slotRects.length; i++) {
    const r = slotRects[i];
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return i;
  }
  return -1;
}

/** 谜题是否全部解完：灯亮了、旗交出去了。 */
export function isGameComplete(state) {
  return state.flags.lampLit && state.flags.flagGiven;
}

/** 当前目标（写在标题栏，引导玩家下一步）。 */
export function currentObjective(state) {
  const f = state.flags;
  if (f.flagGiven) return '灯塔亮了——通关！';
  if (f.lampLit) return '把信号旗交给守灯人阿海';
  if (f.lampFilled) return '用火柴点亮油灯';
  if (f.toolboxOpen) return '用油壶给油灯加油';
  if (f.keyFound) return '用黄铜钥匙打开工具箱';
  return '找找开工具箱的钥匙';
}

/** 解谜进度：四步里完成了几步（找钥匙、开箱、点灯、交旗）。 */
export function progressSummary(state) {
  const f = state.flags;
  const done = [f.keyFound, f.toolboxOpen, f.lampLit, f.flagGiven].filter(Boolean).length;
  return { done, total: 4 };
}
