// config.js — 《守灯人的小屋》：画布尺寸、配色、热点位置、物品与台词常量。
// 本文件只放常量，不放任何逻辑；逻辑在 world.js / dialogue.js 里。

export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 800;

// 布局：场景区在上，对话框在中下，物品栏贴底。
export const SCENE_BOTTOM = 600;
export const DIALOGUE_BOX = { x: 40, y: 604, w: 1200, h: 96 };
export const INVENTORY_STRIP = { x: 0, y: 716, w: 1280, h: 84 };
export const TITLE_BAR = { x: 0, y: 0, w: 1280, h: 52 };

// 黄昏海边的配色：橘紫天色、深蓝海面、暖黄灯光。
export const PALETTE = {
  skyTop: '#2b2350',
  skyMid: '#7a4a7d',
  skyLow: '#e8804f',
  sunCore: '#ffd98a',
  sunHalo: '#ff9d5c',
  seaDeep: '#1d3a5c',
  seaShallow: '#2e6b8a',
  sand: '#c9a86a',
  grass: '#4a7d4f',
  cottageWall: '#f2d8a7',
  cottageRoof: '#a34a3a',
  cottageDoor: '#6b4a2f',
  lighthouseRed: '#b8452f',
  lighthouseWhite: '#f4ead8',
  keeperCoat: '#e8b73c',
  keeperBeard: '#e8e4da',
  lampGlow: '#ffca6a',
  beam: 'rgba(255, 230, 150, 0.55)',
  ink: '#2b2118',
  paper: '#fdf6e3',
  panel: 'rgba(20, 16, 32, 0.95)',
  panelEdge: '#e8b73c',
  hotspotIdle: 'rgba(255, 220, 130, 0.55)',
  hotspotHover: 'rgba(255, 220, 130, 0.95)',
};

// 五个热点：名字、矩形、平时显示的短标签。
// 前三个是解谜主线（草垫→钥匙、工具箱→油壶、油灯→点灯），
// 守灯人是 NPC，灯塔是纯观察点。
export const HOTSPOTS = [
  { id: 'doormat', label: '草垫', x: 420, y: 516, w: 150, h: 52 },
  { id: 'toolbox', label: '工具箱', x: 596, y: 496, w: 108, h: 72 },
  { id: 'lamp', label: '油灯', x: 748, y: 428, w: 132, h: 140 },
  { id: 'keeper', label: '守灯人阿海', x: 906, y: 296, w: 116, h: 272 },
  { id: 'lighthouse', label: '灯塔', x: 1078, y: 96, w: 132, h: 384 },
];

// 物品定义：id、名字、简介。初始物品只有火柴和信号旗。
export const ITEM_DEFS = {
  matches: { id: 'matches', name: '火柴', blurb: '一盒受潮的火柴，还能划着。' },
  flag: { id: 'flag', name: '信号旗', blurb: '红底白纹的信号旗，升起来船就看得见。' },
  key: { id: 'key', name: '黄铜钥匙', blurb: '一把沉甸甸的黄铜钥匙。' },
  oilcan: { id: 'oilcan', name: '油壶', blurb: '装满灯油的小油壶。' },
};

export const STARTING_ITEMS = ['matches', 'flag'];

// 守灯人记住玩家做过的事：每句台词都按记忆分支。
// 顺序即优先级：越靠后的进度，台词越靠前。
export const KEEPER_LINES = {
  firstMeeting:
    '你来啦？我是守灯人阿海。天快黑了，可灯塔的灯还没亮……帮我一把，好吗？',
  afterMeeting:
    '天快黑了。先找找钥匙——草垫下面，也许压着什么。',
  keyFound:
    '钥匙找到了？好，工具箱的锁就靠它了，油壶在里头。',
  toolboxOpen:
    '油壶拿到了。灯里的油快见底了，先给油灯加满油。',
  lampFilled:
    '油加满了！快拿火柴点上它，灯一亮，屋里就暖和了。',
  lampLit:
    '灯亮了！真亮堂……把信号旗给我，我去升旗，船就能看见咱们了。',
  flagGiven:
    '旗升起来了！今晚的海面，有光了。谢谢你，小伙子。',
};

// 点热点但没有进展时的观察台词（点谁、什么状态下说什么）。
export const EXAMINE_LINES = {
  doormatEmpty: '草垫下面什么也没有了，只剩一圈压痕。',
  doormatLocked: '草垫被风吹得翘起一角，下面好像压着什么硬东西。',
  toolboxLocked: '工具箱上了锁，锁孔是黄铜的，得找把钥匙。',
  toolboxEmpty: '工具箱开着，里面只剩几把旧扳手和一块抹布。',
  lampEmpty: '油灯里的油快见底了，灯芯干巴巴的。',
  lampFilledIdle: '油加满了，灯芯泡在油里，就差一把火。',
  lampLitIdle: '油灯亮着，暖黄的光落在桌子上。',
  lighthouseDark: '灯塔还黑着。没有光，今晚过路的船就看不见岸。',
  lighthouseLit: '灯塔的光束正扫过海面，一圈，又一圈。',
  keeperIdle: '阿海望着海面出神，胡子被海风吹得一飘一飘。',
};

// 解谜成功时的反馈台词（出现在对话框里）。
export const PUZZLE_LINES = {
  foundKey: '你掀开草垫——下面果然压着一把黄铜钥匙！',
  openedToolbox: '咔哒一声，锁开了。工具箱里躺着一把油壶，还有股淡淡的灯油味。',
  filledLamp: '你把油壶嘴对准灯盏，灯油汩汩地流进去，灯芯慢慢浸透了。',
  litLamp: '火柴“嗤”地划着了。灯芯先是一抖，然后稳稳地亮起一团暖黄的光。',
  gaveFlag: '你把信号旗递给阿海。他接过旗，转身走向灯塔，脚步比刚才轻快多了。',
};

// 通关结算文字。
export const ENDING = {
  title: '灯塔亮了',
  lines: [
    '信号旗在塔顶展开，灯塔的光束划破暮色。',
    '远处海面上，一艘船慢慢调转了船头。',
    '今晚，没有船会在黑暗里迷路。',
  ],
  credit: '—— 《守灯人的小屋》 通关 ——',
};

// 点空白处时玩家心里想的话：按当前进度给一句下一步提示，
// 让卡住的玩家不用翻攻略也能继续。
export const THINKING_LINES = {
  findKey: '（先找找钥匙……草垫下面好像压着什么。）',
  openToolbox: '（钥匙有了，工具箱的锁该开了。）',
  fillLamp: '（油壶到手了，给油灯加满油。）',
  lightLamp: '（油加满了，就差一把火——火柴还在我手里。）',
  giveFlag: '（灯亮了！把信号旗交给阿海，让他去升旗。）',
  done: '（灯塔亮了，今晚的海面有光了。）',
};

// 截图用的固定种子：同一 seed 画出的星星和海浪位置完全一样。
export const SHOT_SEED = 20261207;

// 键盘：数字键选物品，Esc 取消选择，Tab 切换热点，Enter 与选中热点互动。
export const KEYBOARD_HELP = '点击探索 · 数字键 1-4 选物品 · Tab 切换热点 · Enter 互动 · Esc 取消选择';
