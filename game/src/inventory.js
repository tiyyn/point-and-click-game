// inventory.js — 物品栏：玩家手里有什么、拿着哪一件、怎么增减。
// 物品栏只管数据；槽位的画法在 paint.js 里。

import { ITEM_DEFS, INVENTORY_STRIP } from './config.js';

/** 物品栏每个槽位的矩形：从 x=110 起排（左边留给“物品栏”三个字），每格 96x64，间距 12。 */
export function inventorySlotRects(count) {
  const rects = [];
  for (let i = 0; i < count; i++) {
    rects.push({
      x: 110 + i * (96 + 12),
      y: INVENTORY_STRIP.y + 10,
      w: 96,
      h: 64,
    });
  }
  return rects;
}

/** 玩家有没有这件物品。 */
export function hasItem(state, itemId) {
  return state.inventory.includes(itemId);
}

/** 拿到一件新物品（已有的不重复加）。 */
export function addItem(state, itemId) {
  if (!hasItem(state, itemId)) state.inventory.push(itemId);
}

/** 交出一件物品（用掉或送人之后从栏里拿掉）。 */
export function removeItem(state, itemId) {
  state.inventory = state.inventory.filter((id) => id !== itemId);
  if (state.selectedItem === itemId) state.selectedItem = null;
}

/** 拿起 / 放下一件物品：点已选中的就放下，点别的就换手。 */
export function toggleSelectItem(state, itemId) {
  state.selectedItem = state.selectedItem === itemId ? null : itemId;
}

/** 按数字键选物品：1 选第一件，2 选第二件…… */
export function selectItemByIndex(state, index) {
  const itemId = state.inventory[index];
  if (itemId) state.selectedItem = itemId;
}

/** 当前拿在手里的物品定义；手空着返回 null。 */
export function selectedItemDef(state) {
  return state.selectedItem ? ITEM_DEFS[state.selectedItem] : null;
}

/** 当前拿着的物品的一句简介；手空着返回空串。 */
export function selectedItemBlurb(state) {
  const def = selectedItemDef(state);
  return def ? def.blurb : '';
}

/** 物品栏里每一件的名字（给标题栏提示和截图检查用）。 */
export function inventoryNames(state) {
  return state.inventory.map((id) => ITEM_DEFS[id].name);
}
