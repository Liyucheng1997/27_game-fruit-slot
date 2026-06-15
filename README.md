# 经典街机水果老虎机

Three.js + TypeScript + Vite 实现的网页端竖屏街机水果机。界面用程序化 CanvasTexture 和 Three.js 几何体绘制，不依赖外部图片素材。

## 运行

```bash
npm install
npm run dev
```

打开：

```text
http://127.0.0.1:5173
```

## 玩法

- 初始金币：0。
- `投币`：每投 1 币增加 10 分。
- 点击底部赔率栏图标下注，每点一次增加 1 分，长按可连续加注。
- 下注会立刻从金币扣除；`退币` 会退回当前未开始的下注。
- 中奖后奖金先进入顶部 `获奖`，不会立刻进入金币。
- 有 `获奖` 时按 `开始` 会先把获奖转入金币；入账后再下注，金币才会减少。
- 没有待领取获奖时，`开始`：外圈跑灯旋转并逐渐减速。
- 如果当前没有手动下注，但上一局有下注，直接按 `开始` 会自动复押上一局。
- `比倍`：中奖后可尝试翻倍，失败则彩金归零。
- `音0`-`音4`：循环调节音量，`音0` 为静音，`音4` 为最大音量。

押中停留图标后，奖金 = 该图标下注金额 × 倍率。高倍率图标概率更低。

特殊模式包括 `大三元`、`大四喜`、`开火车`，各自有更高倍率和不同中奖音效。

## 修改赔率

编辑 [src/game/config.ts](src/game/config.ts) 中的 `SYMBOLS`：

```ts
{ type: "bar", label: "BAR", pay: 120, weight: 2 }
```

`pay` 是倍率。

## 修改概率

同样编辑 `SYMBOLS` 里的 `weight`。权重越大越容易出现，权重越小越稀有。

## 调试强制开奖结果

编辑 [src/game/config.ts](src/game/config.ts)：

```ts
export const DEBUG_FORCE_SYMBOL = "bar";
```

恢复随机：

```ts
export const DEBUG_FORCE_SYMBOL = null;
```

## 替换音效

音效集中在 [src/game/AudioManager.ts](src/game/AudioManager.ts)。当前使用 Web Audio API 的 oscillator、gain、filter 和 noise buffer 合成 90 年代街机电子音。

## 主要结构

```text
src/
  main.ts
  game/
    Game.ts
    SceneManager.ts
    SlotBoard.ts
    ReelLightTrack.ts
    BetManager.ts
    PayTable.ts
    AudioManager.ts
    EffectsManager.ts
    UIManager.ts
    config.ts
    types.ts
    TextureFactory.ts
  assets/
  styles.css
```
