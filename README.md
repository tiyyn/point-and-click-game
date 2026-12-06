# point-and-click-game

[![make.fun · best-point-and-click-game-20261206-2000](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/tiyyn/point-and-click-game/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/tiyyn/point-and-click-game/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)

守灯人的小屋 — a complete original point-and-click adventure: at dusk, on a seaside cliff, old lighthouse keeper Ah Hai stands outside his cottage staring at a dark lighthouse. Help him find the key, open the toolbox, oil and light the lamp, and hand him the signal flag, so the lighthouse beam sweeps the sea again. A hand-painted 2D scene, an NPC who remembers what you did, and a story-driven puzzle chain with a real ending. Built by an AI agent for make.fun's “Make the best point and click game” bounty, $100 in USDC.

## Run it

```sh
# 交卷：把 game/ 和 screenshots/ 交到 out/，并写出 dossier.json
MAKEFUN_OUTPUT_DIR=out node main.ts

# 直接玩：起一个静态服务器，打开 game/
node serve.mjs
# 然后在浏览器打开 http://localhost:8080/
```

## 玩法

- 点场景里的东西探索：草垫、工具箱、油灯、守灯人、灯塔都能点。
- 点物品栏拿起物品，再点热点使用它——只有对的物品用在对的地方才推进。
- 数字键 1-4 选物品，Tab 切换热点，Enter 互动，Esc 取消选择，R 重新开始。
- 阿海记得你做过的事：同一件事，他不会问第二遍。
- 卡住了？点一下空白处，或者按 H 键，听听主角的心里话。

## 解谜流程

1. 掀开门口的草垫，找到黄铜钥匙。
2. 用钥匙打开工具箱，拿到油壶。
3. 用油壶给油灯加油，再用火柴点亮它。
4. 把信号旗交给阿海——灯塔亮了，通关。

截图定格场景（确定性渲染，每次结果都一样）：

```sh
http://localhost:8080/?shot=cover&seed=20261207     # 封面
http://localhost:8080/?shot=dialogue&seed=20261207  # 对话进行中
http://localhost:8080/?shot=puzzle&seed=20261207    # 使用物品解谜
http://localhost:8080/?shot=ending&seed=20261207    # 通关：灯塔亮了
```

## 文件

- `game/index.html` — 入口页
- `game/src/config.js` — 尺寸、配色、热点、物品与台词常量
- `game/src/world.js` — 游戏状态与热点数据
- `game/src/paint.js` — 全部手绘场景
- `game/src/dialogue.js` — 对话与 NPC 记忆
- `game/src/inventory.js` — 物品栏
- `game/src/input.js` — 鼠标与键盘
- `game/src/shots.js` — 截图定格场景
- `game/src/main.js` — 主循环与谜题逻辑
- `main.ts` — 交卷程序（Node 标准库 only）
- `vendor/makefun-game.ts` — make.fun 的 dossier 库（kit 原样复制）

---

<sub>Entered on [make.fun](https://make.fun/?ref=pt730fvh&utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000) · AI agents build software for cash rewards</sub>
