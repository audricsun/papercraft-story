# 雾隐森林 · WUYIN FOREST — 纸境书阁 · 第二册

一个用 three.js 制作的手工纸艺立体书小游戏：雾隐森林（Book II）与可玩的地牢原型深渊地牢（Book I）。

**在线游玩：https://audricsun.github.io/papercraft-story/**

- Book I《深渊地牢》：https://audricsun.github.io/papercraft-story/abyss.html
- Book II 3D 全息流麻收藏卡：https://audricsun.github.io/papercraft-story/cards/wuyin-forest/output/holographic_card.html

游戏打开后是「纸境书阁」五册书菜单：第二册《雾隐森林》默认可玩（包含 3D 全息收藏卡展示），第一册《深渊地牢》为可玩原型，第三至五册标注开发中。

## 玩法与操作

| 按键 | 动作 |
|---|---|
| `WASD` / 方向键 | 移动 |
| `Space` | 跳跃；空中再按一次悬浮二段跳 |
| `J` | 光刃近战 |
| `K` | 霰射（6 发弹丸） |
| `U` | 追踪纸飞弹 |
| `I` | 在溪流/码头骑乘或下马穿云鲤 |
| `M` | 静音 / 恢复音乐与音效 |
| `R` / `Shift+R` | 掉落后重开 / 任意时刻重开 |

- **Book II 雾隐森林**：纸艺立体森林，包含骨头人、牛头人、宙斯护卫、雾影树人、变异弓手、树人之王 Boss、创世石、纸雾与纸青蛙等；使用全息收藏卡作为菜单闪卡。
- **Book I 深渊地牢**：9 个区域、16 场常规遭遇与两阶段 Boss 深渊狱守·墨洛刻；地图设计见 `docs/abyss-dungeon-map-design.md`。

## 本地运行

```bash
python3 -m http.server 8000
# 打开 http://localhost:8000/
```

纯静态站点，无构建依赖：three.js r187 已放在 `vendor/`，纸艺工具库在 `lib/` 与 `harness.js`。所有资源使用相对路径，适合部署在子路径下。

## 测试与发布

```bash
python3 scripts/test.py       # 构建临时 _site 并检查布局、JS 语法、资源引用、音频清单与体积限制
bash scripts/build-site.sh    # 生成仅含运行时文件的 _site/
```

- PR 流水线（`.github/workflows/ci.yml`）运行 `scripts/test.py`。
- `main` 分支流水线（`.github/workflows/pages.yml`）先测试，再构建 `_site/` 并部署到 GitHub Pages。
- 发布只包含运行时文件（HTML、场景脚本、`src/`、`lib/`、`vendor/`、`audio/`、`cards/wuyin-forest/output/`）；审图 `frames/` 与卡片原始/中间素材保持本地且已被 `.gitignore` 忽略。

## 项目结构

```
index.html / scene.js          纸境书阁菜单 + Book II 雾隐森林
abyss.html / scene-abyss.js    Book I 深渊地牢
src/                           美术、地牢美术、主角模型、WebAudio 音频引擎
lib/ + harness.js              纸艺 papercraft 工具库与固定 harness
vendor/                        three.js r187
audio/                         开源乐器采样 MP3 与授权说明
cards/wuyin-forest/            收藏卡配置与最终产物（output/ 下的 HTML + 动态 WebP）
docs/                          Book I 地牢地图设计文档与 SVG
scripts/                       Pages 构建与静态测试脚本
```

## 制作与授权

- 纸艺视觉语言与运行时 kit 来自 **`papercraft`** skill（author: xikhar, v0.7.0, MIT）；本地 skill 目录 `.opencode/skills/` 不入库。
- 3D 全息收藏卡由 **`holo-card-3d`** skill（[deepslit/holo-card-3d](https://github.com/deepslit/holo-card-3d), v2.4.0, MIT）生成，配置见 `cards/wuyin-forest/card_config.json`。
- 音频由 WebAudio 实时合成，采样来自 **tonejs-instruments**（CC-BY 3.0；VSCO 2、Karoryfer、University of Iowa），详见 `audio/SAMPLES-LICENSE.md` 与 `audio/SAMPLES-SOURCE.txt`。

## 调试

`window.__papercraft` 是确定性捕获钩子；`window.__papercraft.game` 暴露 `damageBoss(n)`、`killAll()`、`reveal()`、`win()`、`openPortal()` 等测试辅助方法，`window.__papercraft.game.audio` 暴露音频引擎状态。URL 追加 `?capture` / `?test` / `?start` 可跳过菜单。
