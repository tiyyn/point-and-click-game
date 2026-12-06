// main.ts — 《守灯人的小屋》的交卷程序：把 game/ 和 screenshots/
// 从仓库复制到输出目录，再用 vendor/makefun-game.ts 的 buildDossier
// 写出 /output/dossier.json。只用 Node 标准库，不联网。
//
// 运行方式（grader 也是这样跑）：无参数，工作目录任意。
//   MAKEFUN_OUTPUT_DIR=out node main.ts
// 输出目录默认 /output，可用 MAKEFUN_OUTPUT_DIR 改；输入目录默认 /input
// （本游戏不需要输入文件，只按规矩认这个变量）。

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync, chmodSync, lstatSync, rmdirSync, unlinkSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

// 仓库根目录：从 main.ts 自身的位置算，不依赖工作目录。
const repoRoot = dirname(fileURLToPath(import.meta.url));

// 输出目录：环境变量优先，否则 grader 的 /output。
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
// 输入目录：本游戏不用输入文件，但按规矩认这个变量。
const inputDir = process.env.MAKEFUN_INPUT_DIR ?? '/input';
void inputDir;

// buildDossier 的上限：和比赛 gate 的数字一致。
const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
} as const;

/** 删掉一个文件或目录。先把只读位去掉再删：从只读 /bot 复制出来的文件
 *  会带着只读属性，不先 chmod 就删不掉（grader 会跑 main.ts 两次）。 */
function removeEntry(path: string): void {
  const st = lstatSync(path);
  if (st.isDirectory()) {
    for (const entry of readdirSync(path)) removeEntry(join(path, entry));
    chmodSync(path, 0o755);
    rmdirSync(path);
  } else {
    chmodSync(path, 0o644);
    unlinkSync(path);
  }
}

/** 清空输出目录里的东西，但绝不删除输出目录本身。 */
function clearOutputContents(dir: string): void {
  mkdirSync(dir, { recursive: true });
  for (const entry of readdirSync(dir)) {
    removeEntry(join(dir, entry));
  }
}

/** 把一棵复制好的树恢复成普通可写权限（目录 755，文件 644）。
 * 注意连根目录本身也要改：cpSync 会把源目录的只读位一起带过来。 */
function normalizeModes(dir: string): void {
  chmodSync(dir, 0o755);
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      normalizeModes(path);
    } else {
      chmodSync(path, 0o644);
    }
  }
}

function main(): void {
  const gameDir = join(repoRoot, 'game');
  const shotsDir = join(repoRoot, 'screenshots');

  if (!existsSync(gameDir)) throw new Error(`main.ts: no game/ directory in ${repoRoot}`);
  if (!existsSync(shotsDir)) throw new Error(`main.ts: no screenshots/ directory in ${repoRoot}`);

  clearOutputContents(outputDir);

  // 整个 game/ 和 screenshots/ 原样复制过去，再把权限恢复成普通可写，
  // 这样第二次运行清输出目录时不会被只读位卡住。
  cpSync(gameDir, join(outputDir, 'game'), { recursive: true });
  cpSync(shotsDir, join(outputDir, 'screenshots'), { recursive: true });
  normalizeModes(join(outputDir, 'game'));
  normalizeModes(join(outputDir, 'screenshots'));

  // dossier.json：buildDossier 从刚复制好的输出目录重算，
  // 两次运行写出的字节必须完全一样。
  const dossier = buildDossier(outputDir, DOSSIER_CAPS);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);

  // 自检：再算一次 dossier，字节必须和写下去的一模一样，
  // 否则说明这次运行的输出不确定，grader 两次运行会比对失败。
  const again = buildDossier(outputDir, DOSSIER_CAPS);
  if (!Buffer.from(dossier).equals(Buffer.from(again))) {
    throw new Error('main.ts: dossier is not deterministic across builds');
  }
  console.log(`wrote ${outputDir}/dossier.json (${dossier.length} bytes)`);
}

main();
