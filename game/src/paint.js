// paint.js — 画画：黄昏海边、守灯人的小屋、灯塔、角色、热点、物品栏、对话框。
// 全部用 Canvas 2D 手绘，不加载任何图片；星星和海浪的位置由种子随机数定死，
// 所以同一 seed 下每一次画出来的画面都一模一样（截图可复现）。

import {
  CANVAS_WIDTH,
  CANVAS_HEIGHT,
  PALETTE,
  HOTSPOTS,
  DIALOGUE_BOX,
  INVENTORY_STRIP,
  TITLE_BAR,
  ITEM_DEFS,
  ENDING,
  KEYBOARD_HELP,
} from './config.js';
import { currentObjective, progressSummary } from './world.js';
import { inventorySlotRects, selectedItemBlurb } from './inventory.js';

/** 种子随机数：mulberry32，同一 seed 永远给出同一串数字。 */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 画圆角矩形的路径（描边和填充共用）。 */
function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// ------------------------------------------------------------------ 天空与海

function drawSky(ctx, state, seed) {
  const g = ctx.createLinearGradient(0, 0, 0, 420);
  g.addColorStop(0, PALETTE.skyTop);
  g.addColorStop(0.55, PALETTE.skyMid);
  g.addColorStop(1, PALETTE.skyLow);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CANVAS_WIDTH, 430);

  // 落日：半沉在海平面上，带一圈光晕。
  const sunY = 392;
  const halo = ctx.createRadialGradient(1050, sunY, 10, 1050, sunY, 150);
  halo.addColorStop(0, PALETTE.sunHalo);
  halo.addColorStop(1, 'rgba(255, 157, 92, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(880, sunY - 150, 340, 300);
  ctx.fillStyle = PALETTE.sunCore;
  ctx.beginPath();
  ctx.arc(1050, sunY, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.seaDeep;
  ctx.fillRect(1006, sunY, 88, 10);

  // 星星：天越晚越多；位置由种子定死，只随时间亮暗。
  const rng = mulberry32(seed);
  for (let i = 0; i < 70; i++) {
    const x = rng() * CANVAS_WIDTH;
    const y = rng() * 240;
    const r = 0.6 + rng() * 1.4;
    const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(state.clock * 0.7 + i));
    ctx.fillStyle = `rgba(255, 244, 214, ${(twinkle * (state.flags.lampLit ? 0.95 : 0.55)).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSea(ctx, state) {
  ctx.fillStyle = PALETTE.seaDeep;
  ctx.fillRect(0, 400, CANVAS_WIDTH, 130);
  // 海面反光：一道橘色的光带跟着落日。
  ctx.fillStyle = 'rgba(255, 170, 90, 0.35)';
  ctx.fillRect(1000, 400, 100, 130);
  // 波纹：几排横向的弧线，随时间左右轻轻晃。
  ctx.strokeStyle = 'rgba(180, 220, 240, 0.5)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 4; row++) {
    const y = 424 + row * 26;
    for (let k = 0; k < 9; k++) {
      const x = 60 + k * 140 + Math.sin(state.clock * 0.6 + row * 2 + k) * 8;
      ctx.beginPath();
      ctx.arc(x, y, 26, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    }
  }
}

function drawGround(ctx) {
  // 沙滩：从海边斜到画面底部，带一点草。
  ctx.fillStyle = PALETTE.sand;
  ctx.beginPath();
  ctx.moveTo(0, 530);
  ctx.lineTo(CANVAS_WIDTH, 500);
  ctx.lineTo(CANVAS_WIDTH, 716);
  ctx.lineTo(0, 716);
  ctx.closePath();
  ctx.fill();
  // 小路：从门口通向画面下方。
  ctx.fillStyle = '#b98f56';
  ctx.beginPath();
  ctx.moveTo(440, 568);
  ctx.lineTo(580, 568);
  ctx.lineTo(640, 716);
  ctx.lineTo(380, 716);
  ctx.closePath();
  ctx.fill();
  // 草丛：几簇小三角。
  ctx.fillStyle = PALETTE.grass;
  for (const [x, y, s] of [[120, 640, 1], [700, 660, 1.2], [1180, 620, 0.9], [60, 560, 1.1]]) {
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(x + i * 10 * s, y);
      ctx.lineTo(x + i * 10 * s + 5 * s, y - 26 * s);
      ctx.lineTo(x + i * 10 * s + 10 * s, y);
      ctx.closePath();
      ctx.fill();
    }
  }
}

// ------------------------------------------------------------------ 建筑与人物

function drawCottage(ctx, state) {
  // 墙。
  ctx.fillStyle = PALETTE.cottageWall;
  ctx.fillRect(180, 300, 330, 230);
  // 木纹横线。
  ctx.strokeStyle = 'rgba(120, 80, 40, 0.35)';
  ctx.lineWidth = 2;
  for (let y = 330; y < 520; y += 28) {
    ctx.beginPath();
    ctx.moveTo(180, y);
    ctx.lineTo(510, y);
    ctx.stroke();
  }
  // 屋顶：梯形 + 瓦纹。
  ctx.fillStyle = PALETTE.cottageRoof;
  ctx.beginPath();
  ctx.moveTo(150, 302);
  ctx.lineTo(540, 302);
  ctx.lineTo(490, 226);
  ctx.lineTo(200, 226);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(60, 20, 10, 0.5)';
  for (let x = 200; x < 500; x += 30) {
    ctx.beginPath();
    ctx.moveTo(x, 300);
    ctx.lineTo(x - 18, 228);
    ctx.stroke();
  }
  // 烟囱 + 炊烟（随时间飘）。
  ctx.fillStyle = '#8a6a4a';
  ctx.fillRect(452, 176, 34, 56);
  ctx.strokeStyle = 'rgba(240, 230, 220, 0.75)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  for (let i = 0; i <= 20; i++) {
    const t = i / 20;
    const x = 470 + Math.sin(t * 5 + state.clock * 0.8) * 14 * t;
    const y = 176 - t * 70;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  // 门。
  ctx.fillStyle = PALETTE.cottageDoor;
  ctx.fillRect(300, 380, 96, 150);
  ctx.fillStyle = '#e8b73c';
  ctx.beginPath();
  ctx.arc(380, 458, 6, 0, Math.PI * 2);
  ctx.fill();
  // 窗：灯亮了以后窗户透出暖光。
  ctx.fillStyle = '#3a2c1e';
  ctx.fillRect(424, 350, 64, 64);
  ctx.fillStyle = state.flags.lampLit ? '#ffd98a' : '#5a4a6a';
  ctx.fillRect(430, 356, 52, 52);
  ctx.strokeStyle = '#3a2c1e';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(456, 356);
  ctx.lineTo(456, 408);
  ctx.moveTo(430, 382);
  ctx.lineTo(482, 382);
  ctx.stroke();
}

function drawLighthouse(ctx, state) {
  const x = 1096;
  // 塔身：红白相间。
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i % 2 === 0 ? PALETTE.lighthouseWhite : PALETTE.lighthouseRed;
    ctx.fillRect(x, 130 + i * 88, 96, 88);
  }
  ctx.fillStyle = '#3a2c1e';
  ctx.fillRect(x - 6, 118, 108, 16);
  // 灯室：亮了以后发光。
  ctx.fillStyle = state.flags.lampLit ? PALETTE.lampGlow : '#4a4038';
  ctx.fillRect(x + 14, 82, 68, 38);
  ctx.fillStyle = '#2b2118';
  ctx.beginPath();
  ctx.moveTo(x + 8, 84);
  ctx.lineTo(x + 48, 58);
  ctx.lineTo(x + 88, 84);
  ctx.closePath();
  ctx.fill();
  // 光束：通关后才出现，扫过海面。
  if (state.flags.lampLit) {
    const sweep = Math.sin(state.clock * 0.5) * 0.35;
    ctx.save();
    ctx.translate(x + 48, 100);
    ctx.rotate(-0.5 + sweep);
    const beam = ctx.createLinearGradient(0, 0, -560, 0);
    beam.addColorStop(0, PALETTE.beam);
    beam.addColorStop(1, 'rgba(255, 230, 150, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(0, -16);
    ctx.lineTo(-560, -90);
    ctx.lineTo(-560, 90);
    ctx.lineTo(0, 16);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawTableLamp(ctx, state) {
  // 小木桌。
  ctx.fillStyle = '#7a5230';
  ctx.fillRect(748, 520, 132, 12);
  ctx.fillRect(760, 532, 10, 40);
  ctx.fillRect(858, 532, 10, 40);
  // 油灯：底座 + 灯盏 + 灯芯 + 火苗。
  ctx.fillStyle = '#3c5a78';
  ctx.beginPath();
  ctx.ellipse(814, 516, 34, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(800, 486, 28, 32);
  ctx.fillStyle = state.flags.lampFilled ? '#8a6a2a' : '#c9b896';
  ctx.beginPath();
  ctx.ellipse(814, 486, 16, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  if (state.flags.lampLit) {
    const flicker = 1 + Math.sin(state.clock * 9) * 0.12;
    const glow = ctx.createRadialGradient(814, 462, 4, 814, 462, 70);
    glow.addColorStop(0, 'rgba(255, 210, 110, 0.85)');
    glow.addColorStop(1, 'rgba(255, 210, 110, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(744, 392, 140, 140);
    ctx.fillStyle = '#ffdf8a';
    ctx.beginPath();
    ctx.moveTo(814, 436);
    ctx.quadraticCurveTo(814 + 10 * flicker, 458, 814, 478);
    ctx.quadraticCurveTo(814 - 10 * flicker, 458, 814, 436);
    ctx.fill();
  } else {
    ctx.strokeStyle = '#2b2118';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(814, 486);
    ctx.lineTo(814, 472);
    ctx.stroke();
  }
}

function drawToolbox(ctx, state) {
  const open = state.flags.toolboxOpen;
  ctx.fillStyle = '#5a3a22';
  ctx.fillRect(596, 516, 108, 54);
  ctx.fillStyle = '#7a5230';
  ctx.fillRect(596, 496, 108, 22);
  if (open) {
    ctx.save();
    ctx.translate(596, 496);
    ctx.rotate(-0.9);
    ctx.fillStyle = '#7a5230';
    ctx.fillRect(0, -16, 108, 18);
    ctx.restore();
    // 打开后能看到里面的扳手。
    ctx.strokeStyle = '#c9c9c9';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(620, 512);
    ctx.lineTo(660, 512);
    ctx.stroke();
  } else {
    // 黄铜锁。
    ctx.fillStyle = '#d8a83c';
    ctx.fillRect(640, 508, 20, 18);
    ctx.beginPath();
    ctx.arc(650, 508, 8, Math.PI, 0);
    ctx.strokeStyle = '#d8a83c';
    ctx.lineWidth = 4;
    ctx.stroke();
  }
}

function drawDoormat(ctx, state) {
  // 草垫：编织纹；钥匙没找到时翘起一角。
  ctx.fillStyle = '#a8873c';
  ctx.fillRect(420, 522, 150, 46);
  ctx.strokeStyle = '#7a6228';
  ctx.lineWidth = 2;
  for (let y = 530; y < 564; y += 8) {
    ctx.beginPath();
    ctx.moveTo(420, y);
    ctx.lineTo(570, y);
    ctx.stroke();
  }
  if (!state.flags.keyFound) {
    ctx.fillStyle = '#c9a54a';
    ctx.beginPath();
    ctx.moveTo(540, 522);
    ctx.lineTo(570, 522);
    ctx.lineTo(570, 540);
    ctx.closePath();
    ctx.fill();
  }
}

/** 守灯人阿海：黄雨衣、白胡子、旧毡帽，剪影一眼能认出来。 */
function drawKeeper(ctx, state) {
  const x = 964;
  const bob = Math.sin(state.clock * 1.2) * 2;
  // 腿。
  ctx.fillStyle = '#3a2c1e';
  ctx.fillRect(x - 26, 508, 18, 62);
  ctx.fillRect(x + 8, 508, 18, 62);
  // 黄雨衣。
  ctx.fillStyle = PALETTE.keeperCoat;
  ctx.beginPath();
  ctx.moveTo(x - 40, 510);
  ctx.lineTo(x - 30, 380);
  ctx.quadraticCurveTo(x, 366, x + 30, 380);
  ctx.lineTo(x + 40, 510);
  ctx.closePath();
  ctx.fill();
  // 腰带。
  ctx.fillStyle = '#6b4a2f';
  ctx.fillRect(x - 34, 452, 68, 10);
  // 胳膊：通关后抬起来挥旗。
  ctx.strokeStyle = PALETTE.keeperCoat;
  ctx.lineWidth = 16;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 28, 400);
  ctx.lineTo(x - 52, 470);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + 28, 400);
  if (state.flags.flagGiven) ctx.lineTo(x + 62, 330);
  else ctx.lineTo(x + 52, 466);
  ctx.stroke();
  // 手里的提灯：灯亮了以后才亮。
  ctx.fillStyle = '#2b2118';
  ctx.fillRect(x + 44, 452, 22, 30);
  ctx.fillStyle = state.flags.lampLit ? '#ffd98a' : '#5a4a3a';
  ctx.fillRect(x + 47, 456, 16, 22);
  // 头：脸、胡子、帽子。
  ctx.fillStyle = '#e8b88a';
  ctx.beginPath();
  ctx.arc(x, 348 + bob, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.keeperBeard;
  ctx.beginPath();
  ctx.moveTo(x - 22, 352 + bob);
  ctx.quadraticCurveTo(x, 396 + bob, x + 22, 352 + bob);
  ctx.quadraticCurveTo(x + 12, 372 + bob, x, 376 + bob);
  ctx.quadraticCurveTo(x - 12, 372 + bob, x - 22, 352 + bob);
  ctx.fill();
  // 眼睛。
  ctx.fillStyle = '#2b2118';
  ctx.beginPath();
  ctx.arc(x - 9, 344 + bob, 2.5, 0, Math.PI * 2);
  ctx.arc(x + 9, 344 + bob, 2.5, 0, Math.PI * 2);
  ctx.fill();
  // 毡帽。
  ctx.fillStyle = '#5a4632';
  ctx.beginPath();
  ctx.ellipse(x, 330 + bob, 36, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, 328 + bob, 20, Math.PI, 0);
  ctx.fill();
  // 旗交出去以后，他手里多了面小红旗。
  if (state.flags.flagGiven) {
    ctx.strokeStyle = '#6b4a2f';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x + 62, 330);
    ctx.lineTo(x + 62, 262);
    ctx.stroke();
    ctx.fillStyle = '#c93a2a';
    ctx.beginPath();
    ctx.moveTo(x + 62, 262);
    ctx.lineTo(x + 108, 276);
    ctx.lineTo(x + 62, 290);
    ctx.closePath();
    ctx.fill();
  }
}

// ------------------------------------------------------------------ 热点描边

function drawHotspotOutlines(ctx, state, hoverHotspot) {
  const pulse = 0.55 + 0.35 * Math.sin(state.clock * 2.4);
  for (const h of HOTSPOTS) {
    const hovered = hoverHotspot && hoverHotspot.id === h.id;
    const focused = state.focusedHotspot === h.id;
    ctx.save();
    ctx.setLineDash([8, 6]);
    ctx.lineWidth = hovered || focused ? 3.5 : 2;
    ctx.strokeStyle =
      hovered || focused ? PALETTE.hotspotHover : `rgba(255, 220, 130, ${pulse.toFixed(2)})`;
    roundRectPath(ctx, h.x - 6, h.y - 6, h.w + 12, h.h + 12, 10);
    ctx.stroke();
    ctx.setLineDash([]);
    // 标签：一直有深色底衬，浅色沙地上也看得清；悬停时加粗。
    ctx.font = hovered ? 'bold 17px sans-serif' : '15px sans-serif';
    const tw = ctx.measureText(h.label).width;
    const lx = h.x + h.w / 2 - tw / 2;
    const ly = h.y - 12;
    ctx.fillStyle = hovered || focused ? 'rgba(20, 16, 32, 0.9)' : 'rgba(20, 16, 32, 0.65)';
    roundRectPath(ctx, lx - 8, ly - 18, tw + 16, 24, 6);
    ctx.fill();
    ctx.fillStyle = hovered || focused ? '#ffe9a8' : 'rgba(255, 233, 168, 0.95)';
    ctx.fillText(h.label, lx, ly);
    ctx.restore();
  }
}

// ------------------------------------------------------------------ 物品图标

/** 画一件物品的小图标（物品栏和光标提示共用）。 */
export function drawItemIcon(ctx, itemId, x, y, size) {
  const s = size;
  ctx.save();
  ctx.translate(x, y);
  if (itemId === 'matches') {
    ctx.fillStyle = '#b8452f';
    ctx.fillRect(-s * 0.32, -s * 0.2, s * 0.64, s * 0.4);
    ctx.fillStyle = '#f4ead8';
    ctx.fillRect(-s * 0.32, -s * 0.2, s * 0.64, s * 0.12);
    ctx.strokeStyle = '#e8dcc0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-s * 0.2, s * 0.05);
    ctx.lineTo(s * 0.2, s * 0.05);
    ctx.stroke();
  } else if (itemId === 'flag') {
    ctx.strokeStyle = '#6b4a2f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-s * 0.2, s * 0.4);
    ctx.lineTo(-s * 0.2, -s * 0.4);
    ctx.stroke();
    ctx.fillStyle = '#c93a2a';
    ctx.beginPath();
    ctx.moveTo(-s * 0.2, -s * 0.4);
    ctx.lineTo(s * 0.4, -s * 0.18);
    ctx.lineTo(-s * 0.2, 0);
    ctx.closePath();
    ctx.fill();
  } else if (itemId === 'key') {
    ctx.strokeStyle = '#d8a83c';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(-s * 0.12, 0, s * 0.2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(s * 0.06, 0);
    ctx.lineTo(s * 0.42, 0);
    ctx.moveTo(s * 0.3, 0);
    ctx.lineTo(s * 0.3, s * 0.14);
    ctx.moveTo(s * 0.42, 0);
    ctx.lineTo(s * 0.42, s * 0.14);
    ctx.stroke();
  } else if (itemId === 'oilcan') {
    ctx.fillStyle = '#3c5a78';
    ctx.beginPath();
    ctx.ellipse(0, s * 0.08, s * 0.3, s * 0.24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-s * 0.08, -s * 0.3, s * 0.16, s * 0.2);
    ctx.strokeStyle = '#3c5a78';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(s * 0.28, -s * 0.05);
    ctx.lineTo(s * 0.45, -s * 0.28);
    ctx.stroke();
  }
  ctx.restore();
}

// ------------------------------------------------------------------ 界面层

function drawTitleBar(ctx, state) {
  ctx.fillStyle = 'rgba(20, 16, 32, 0.72)';
  ctx.fillRect(TITLE_BAR.x, TITLE_BAR.y, TITLE_BAR.w, TITLE_BAR.h);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('守灯人的小屋', 24, 34);
  ctx.fillStyle = '#fdf6e3';
  ctx.font = '16px sans-serif';
  ctx.fillText('目标：' + currentObjective(state), 260, 33);
  const progress = progressSummary(state);
  ctx.fillStyle = 'rgba(253, 246, 227, 0.75)';
  ctx.font = '13px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`进度 ${progress.done}/${progress.total} · 黄昏 · 海边`, CANVAS_WIDTH - 24, 32);
  ctx.textAlign = 'left';
}

function drawInventoryStrip(ctx, state) {
  const s = INVENTORY_STRIP;
  ctx.fillStyle = 'rgba(20, 16, 32, 0.88)';
  ctx.fillRect(s.x, s.y, s.w, s.h);
  ctx.fillStyle = '#e8b73c';
  ctx.fillRect(s.x, s.y, s.w, 3);
  ctx.fillStyle = '#fdf6e3';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('物品栏', 24, s.y + 30);
  ctx.font = '13px sans-serif';
  ctx.fillStyle = 'rgba(253, 246, 227, 0.7)';
  ctx.fillText('点物品拿起', 24, s.y + 56);

  const rects = inventorySlotRects(state.inventory.length);
  state.inventory.forEach((itemId, i) => {
    const r = rects[i];
    const selected = state.selectedItem === itemId;
    ctx.fillStyle = selected ? '#4a3a1a' : '#2e2a3a';
    roundRectPath(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    ctx.strokeStyle = selected ? '#ffd968' : '#6a6258';
    ctx.lineWidth = selected ? 3 : 1.5;
    ctx.stroke();
    drawItemIcon(ctx, itemId, r.x + 30, r.y + 32, 44);
    ctx.fillStyle = selected ? '#ffe9a8' : '#fdf6e3';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText(ITEM_DEFS[itemId].name, r.x + 56, r.y + 28);
    ctx.font = '11px sans-serif';
    ctx.fillStyle = 'rgba(253, 246, 227, 0.65)';
    ctx.fillText(selected ? '拿着' : '拿起', r.x + 56, r.y + 48);
  });

  // 右侧：当前拿着的东西 + 它的简介 + 操作提示。
  const sel = state.selectedItem;
  ctx.textAlign = 'right';
  ctx.font = '15px sans-serif';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText(
    sel ? `拿着：${ITEM_DEFS[sel].name} —— 点一个热点试试` : '没有拿着东西',
    CANVAS_WIDTH - 24,
    s.y + 30,
  );
  ctx.font = '13px sans-serif';
  ctx.fillStyle = 'rgba(253, 246, 227, 0.7)';
  ctx.fillText(sel ? selectedItemBlurb(state) : KEYBOARD_HELP, CANVAS_WIDTH - 24, s.y + 56);
  ctx.textAlign = 'left';
}

function drawDialogueBox(ctx, state) {
  if (!state.dialogue) return;
  const d = DIALOGUE_BOX;
  ctx.fillStyle = PALETTE.panel;
  roundRectPath(ctx, d.x, d.y, d.w, d.h, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText(state.dialogue.speaker, d.x + 20, d.y + 28);
  ctx.fillStyle = '#fdf6e3';
  ctx.font = '17px sans-serif';
  wrapText(ctx, state.dialogue.text, d.x + 20, d.y + 56, d.w - 40, 24);
  ctx.fillStyle = 'rgba(253, 246, 227, 0.6)';
  ctx.font = '13px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('点击继续 ▶', d.x + d.w - 16, d.y + d.h - 12);
  ctx.textAlign = 'left';
}

/** 中文按字换行（没有空格分词，按字符宽切）。 */
function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  let line = '';
  let cy = y;
  for (const ch of text) {
    if (ctx.measureText(line + ch).width > maxWidth && line) {
      ctx.fillText(line, x, cy);
      line = ch;
      cy += lineHeight;
    } else {
      line += ch;
    }
  }
  if (line) ctx.fillText(line, x, cy);
}

function drawEndingOverlay(ctx, state) {
  if (!state.ending) return;
  ctx.fillStyle = 'rgba(12, 10, 28, 0.72)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  // 结算文字背后加一块柔和的深色底板：海天交界处明暗不一，
  // 没有底板，文字会一半压在亮天上、一半压在暗海里，读着费劲。
  ctx.fillStyle = 'rgba(12, 10, 28, 0.6)';
  roundRectPath(ctx, CANVAS_WIDTH / 2 - 400, 268, 800, 330, 18);
  ctx.fill();
  ctx.strokeStyle = 'rgba(232, 183, 60, 0.6)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText(ENDING.title, CANVAS_WIDTH / 2, 340);
  ctx.fillStyle = '#fdf6e3';
  ctx.font = '22px sans-serif';
  ENDING.lines.forEach((line, i) => {
    ctx.fillText(line, CANVAS_WIDTH / 2, 410 + i * 36);
  });
  ctx.fillStyle = '#e8b73c';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(ENDING.credit, CANVAS_WIDTH / 2, 545);
  ctx.fillStyle = 'rgba(253, 246, 227, 0.75)';
  ctx.font = '15px sans-serif';
  ctx.fillText('按 R 重新开始', CANVAS_WIDTH / 2, 578);
  ctx.textAlign = 'left';
}

// ------------------------------------------------------------------ 主入口

/**
 * 画一帧：场景 → 热点 → 标题栏 → 物品栏 → 对话框 → 通关遮罩。
 * seed 定死星星位置；clock 为 0 时画面静止（截图用）。
 */
export function drawScene(ctx, state, seed, hoverHotspot) {
  ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  drawSky(ctx, state, seed);
  drawSea(ctx, state);
  drawGround(ctx);
  drawCottage(ctx, state);
  drawLighthouse(ctx, state);
  drawTableLamp(ctx, state);
  drawToolbox(ctx, state);
  drawDoormat(ctx, state);
  drawKeeper(ctx, state);
  drawHotspotOutlines(ctx, state, hoverHotspot);
  drawTitleBar(ctx, state);
  drawInventoryStrip(ctx, state);
  drawDialogueBox(ctx, state);
  drawEndingOverlay(ctx, state);
}
