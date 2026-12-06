// input.js — 鼠标与键盘：把点击、悬停、按键翻译成游戏动作。
// 本文件只负责“玩家想点哪里”，点中之后发生什么在 main.js 里。

import { CANVAS_WIDTH, CANVAS_HEIGHT, HOTSPOTS, INVENTORY_STRIP, DIALOGUE_BOX } from './config.js';
import { hotspotAt, inventorySlotAt } from './world.js';
import { inventorySlotRects } from './inventory.js';

/** 把浏览器里的鼠标坐标换算成 1280x800 的游戏坐标。 */
export function toGameCoords(canvas, clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / rect.width) * CANVAS_WIDTH,
    y: ((clientY - rect.top) / rect.height) * CANVAS_HEIGHT,
  };
}

/**
 * 接上鼠标和键盘。handlers 由 main.js 给：
 * onHotspotClick(id) 点了热点；onInventoryClick(i) 点了物品栏第 i 格；
 * onDialogueClick() 点了对话框；onBackgroundClick() 点了空白处；
 * onSelectItem(i) 数字键；onCycleHotspot() Tab；onActivateFocused() Enter；
 * onCancelSelection() Esc；onHint() H 键（心里话提示）。
 * 返回一个读当前悬停状态的小接口，供 paint.js 画悬停提示。
 */
export function attachInput(canvas, handlers) {
  const hover = { x: -1, y: -1, hotspot: null };

  function updateHover(clientX, clientY) {
    const p = toGameCoords(canvas, clientX, clientY);
    hover.x = p.x;
    hover.y = p.y;
    hover.hotspot = hotspotAt(p.x, p.y);
  }

  canvas.addEventListener('mousemove', (e) => {
    updateHover(e.clientX, e.clientY);
    canvas.style.cursor = hover.hotspot ? 'pointer' : 'default';
  });

  canvas.addEventListener('mouseleave', () => {
    hover.x = -1;
    hover.y = -1;
    hover.hotspot = null;
  });

  canvas.addEventListener('click', (e) => {
    const p = toGameCoords(canvas, e.clientX, e.clientY);
    // 先看是不是点在物品栏里。
    const slots = inventorySlotRects(handlers.inventoryCount());
    const slot = inventorySlotAt(p.x, p.y, slots);
    if (slot >= 0) {
      handlers.onInventoryClick(slot);
      return;
    }
    // 再看是不是点在对话框里（对话框打开时，点它就关掉）。
    if (handlers.dialogueOpen()) {
      const d = DIALOGUE_BOX;
      if (p.x >= d.x && p.x <= d.x + d.w && p.y >= d.y && p.y <= d.y + d.h) {
        handlers.onDialogueClick();
        return;
      }
    }
    // 最后看热点；都没点中就是空白处。
    const hit = hotspotAt(p.x, p.y);
    if (hit) handlers.onHotspotClick(hit.id);
    else handlers.onBackgroundClick();
  });

  window.addEventListener('keydown', (e) => {
    if (e.key >= '1' && e.key <= '9') {
      handlers.onSelectItem(Number(e.key) - 1);
    } else if (e.key === 'Escape') {
      handlers.onCancelSelection();
    } else if (e.key === 'Tab') {
      e.preventDefault();
      handlers.onCycleHotspot();
    } else if (e.key === 'Enter' || e.key === ' ') {
      handlers.onActivateFocused();
    } else if (e.key === 'h' || e.key === 'H') {
      handlers.onHint();
    }
  });

  return {
    /** 当前悬停的热点（没有返回 null）。 */
    hoveredHotspot: () => hover.hotspot,
    /** 当前鼠标的游戏坐标。 */
    hoverPoint: () => ({ x: hover.x, y: hover.y }),
  };
}

/** 键盘 Tab 轮到的下一个热点：按 HOTSPOTS 的顺序循环。 */
export function nextHotspot(currentId) {
  const i = HOTSPOTS.findIndex((h) => h.id === currentId);
  return HOTSPOTS[(i + 1) % HOTSPOTS.length];
}

/** 物品栏在不在这个坐标上（给光标形状用）。 */
export function isOverInventoryStrip(x, y) {
  const s = INVENTORY_STRIP;
  return x >= s.x && x <= s.x + s.w && y >= s.y && y <= s.y + s.h;
}
