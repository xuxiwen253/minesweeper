# 💣 扫雷网页游戏

一个使用**原生 HTML + CSS + JavaScript** 构建的经典扫雷游戏，适合学习前端基础技术栈。

---

## 📋 目录

- [快速开始](#快速开始)
- [技术栈概览](#技术栈概览)
- [项目结构](#项目结构)
- [核心技术详解](#核心技术详解)
  - [HTML —— 页面结构](#html--页面结构)
  - [CSS —— 视觉样式](#css--视觉样式)
  - [JavaScript —— 游戏逻辑](#javascript--游戏逻辑)
- [架构设计](#架构设计)
- [关键算法](#关键算法)
- [学习路线建议](#学习路线建议)
- [扩展练习](#扩展练习)

---

## 🚀 快速开始

### 方式一：直接打开（最简单）

1. 找到 `minesweeper/index.html` 文件
2. 双击用浏览器打开
3. 开始游戏！

### 方式二：用 VS Code Live Server（推荐开发时使用）

1. 用 VS Code 打开 `minesweeper/` 文件夹
2. 安装 **Live Server** 插件
3. 右键 `index.html` → **Open with Live Server**
4. 浏览器自动打开，修改代码后自动刷新

### 方式三：用 Node.js 本地服务器

```bash
# 进入项目目录
cd minesweeper

# 用 npx 启动一个临时 HTTP 服务器（无需安装）
npx serve .

# 或者用 Python
python -m http.server 8080
```

---

## 📦 技术栈概览

| 技术 | 作用 | 文件 |
|------|------|------|
| **HTML5** | 页面骨架，定义元素结构 | `index.html` |
| **CSS3** | 视觉样式、布局、动画 | `css/style.css` |
| **JavaScript (ES6+)** | 游戏逻辑、DOM 交互 | `js/game.js`, `js/ui.js`, `js/main.js` |

> **为什么选这个技术栈？** 原生三件套是前端开发的基石。无论以后学 React、Vue 还是其他框架，都建立在 HTML/CSS/JS 的基础上。这个项目零依赖，打开浏览器就能跑。

---

## 📁 项目结构

```
minesweeper/
├── index.html          # 入口页面 —— 定义 DOM 结构
├── css/
│   └── style.css       # 样式表 —— 布局、颜色、动画
├── js/
│   ├── game.js         # 游戏核心逻辑 —— 数据层（不碰 DOM）
│   ├── ui.js           # UI 渲染层 —— 把数据显示到屏幕上
│   └── main.js         # 应用入口 —— 组装并启动
└── README.md           # 本文件
```

### 依赖关系

```
main.js  ← 入口，创建实例
  ├── game.js  ← 数据层（Cell 类、Game 类、算法）
  └── ui.js    ← 展示层（DOM 操作、事件监听）
        └── 依赖 game.js（通过构造函数传入）
```

**关键设计原则：game.js 完全不碰 DOM，ui.js 不修改游戏数据。** 这种分离叫做"关注点分离"，是这个项目最重要的架构思想。

---

## 🔧 核心技术详解

### HTML —— 页面结构

**文件：** `index.html`

#### 📌 关键知识点

```html
<!-- 语义化标签：用有意义的标签描述内容 -->
<h1>扫雷</h1>           <!-- 标题用 h1，而不是 <div class="title"> -->
<button>初级</button>   <!-- 按钮用 button，而不是 <div onclick="..."> -->

<!-- data-* 自定义属性：在 HTML 上存储数据，JS 中通过 .dataset 读取 -->
<button data-difficulty="beginner">初级</button>
<!-- JS 中：btn.dataset.difficulty → "beginner" -->

<!-- 外部资源加载顺序很重要 -->
<script src="js/game.js"></script>  <!-- 先加载：定义 Game 类 -->
<script src="js/ui.js"></script>    <!-- 再加载：UI 类依赖 Game -->
<script src="js/main.js"></script>  <!-- 最后：入口，创建实例 -->
```

#### 📌 学习要点

| 概念 | 说明 |
|------|------|
| `<!DOCTYPE html>` | 声明文档类型，告诉浏览器用标准模式渲染 |
| `<meta charset="UTF-8">` | 字符编码，支持中文 |
| `<meta viewport>` | 移动端适配，控制页面缩放 |
| 语义化标签 | `<h1>`, `<button>`, `<span>` 等 —— 让 HTML 更有意义 |
| `data-*` 属性 | 在 DOM 上存储自定义数据，JS 通过 `element.dataset.*` 访问 |

---

### CSS —— 视觉样式

**文件：** `css/style.css`

#### 📌 关键知识点

**1. CSS 变量（Custom Properties）**

```css
:root {
  --primary-color: #e94560;   /* 定义变量 */
}

.button {
  background: var(--primary-color);   /* 使用变量 */
}
```

> **为什么用变量？** 如果要改主题色，只需改 `:root` 里的一个值，所有引用处自动更新。不用一个个找。

**2. CSS Grid 布局**

```css
.board {
  display: grid;
  grid-template-columns: repeat(9, 32px);  /* 9 列，每列 32px */
  grid-template-rows: repeat(9, 32px);     /* 9 行，每行 32px */
  gap: 2px;                                 /* 格子间距 */
}
```

> **为什么用 Grid？** Grid 是二维布局的神器。扫雷棋盘天然是网格，用 Grid 只需几行代码。JS 中动态设置 `repeat(N, 32px)` 就能适配不同难度。

**3. CSS Transition / Animation**

```css
/* Transition：属性变化时的过渡动画 */
.cell {
  transition: background 0.1s ease;    /* 背景色变化用 0.1 秒过渡 */
}

/* Animation：自定义关键帧动画 */
@keyframes modalIn {
  from { transform: scale(0.8); opacity: 0; }
  to   { transform: scale(1);   opacity: 1; }
}

.modal {
  animation: modalIn 0.4s ease;   /* 弹窗弹出动画 */
}
```

**4. 伪类和响应式设计**

```css
.cell:hover { }           /* 鼠标悬停 */
.cell.revealed { }         /* 已翻开的格子 */
.cell[data-number="3"] { } /* 属性选择器：匹配数字 3 的格子 */

@media (max-width: 600px) { /* 小屏幕设备 */
  .cell { width: 26px; }
}
```

#### 📌 学习要点

| 概念 | 说明 |
|------|------|
| CSS 变量 | `--name: value` 定义，`var(--name)` 使用 —— 统一管理主题 |
| Flexbox | 一维布局：状态栏、难度选择器 |
| Grid | 二维布局：棋盘 |
| Transition | 属性变化时的平滑过渡 |
| Animation + @keyframes | 自定义动画 |
| 属性选择器 | `[data-number="3"]` 匹配特定属性值 |
| @media 查询 | 响应式设计，适配不同屏幕 |
| box-sizing: border-box | 让宽高包含 border 和 padding |

---

### JavaScript —— 游戏逻辑

#### 📌 关键知识点

**1. Class（类）—— ES6 语法**

```javascript
class Cell {
  constructor(row, col) {
    this.row = row;
    this.isMine = false;
  }
}

class Game {
  constructor(difficulty) {
    this.rows = DIFFICULTIES[difficulty].rows;
  }

  reveal(row, col) {
    // 方法定义在原型上，所有实例共享
  }
}
```

> Class 是 ES6 的语法糖，底层还是原型链。但它让面向对象编程更直观。

**2. 二维数组 —— 网格数据结构**

```javascript
// 创建 rows × cols 的二维数组
this.board = Array.from({ length: rows }, (_, row) =>
  Array.from({ length: cols }, (_, col) => new Cell(row, col))
);

// 访问：board[row][col]
this.board[3][5].isMine = true;
```

**3. 方向数组 —— 遍历邻居的技巧**

```javascript
// 不用写 8 个 if，用方向数组 + 循环
const directions = [
  [-1,-1], [-1,0], [-1,1],
  [ 0,-1],         [ 0,1],
  [ 1,-1], [ 1,0], [ 1,1],
];

for (const [dr, dc] of directions) {
  const nr = row + dr;  // 邻居行号
  const nc = col + dc;  // 邻居列号
  // 检查边界后访问 board[nr][nc]
}
```

**4. 事件委托（Event Delegation）**

```javascript
// ❌ 不好：给 480 个格子各绑一个事件（浪费内存）
cells.forEach(cell => cell.addEventListener('click', handler));

// ✅ 好：在父容器上绑一个事件，利用冒泡机制
boardEl.addEventListener('click', (e) => {
  const cell = e.target.closest('.cell');  // 找到实际点击的格子
  const row = cell.dataset.row;             // 读取坐标
  const col = cell.dataset.col;
  game.reveal(row, col);
});
```

**5. Fisher-Yates 洗牌算法**

```javascript
// O(n) 时间，等概率随机排列
for (let i = arr.length - 1; i > 0; i--) {
  const j = Math.floor(Math.random() * (i + 1));
  [arr[i], arr[j]] = [arr[j], arr[i]];  // ES6 解构交换
}
```

**6. 闭包与箭头函数**

```javascript
// 箭头函数自动绑定外层 this，避免 const self = this 的写法
this.timerInterval = setInterval(() => {
  this.timer++;  // this 指向 Game 实例
}, 1000);
```

---

## 🏗 架构设计

### 分层架构

```
┌─────────────────────────────────┐
│           main.js               │  ← 入口层：创建实例、组装
├─────────────────────────────────┤
│           ui.js                 │  ← 展示层：DOM 操作、事件监听
│  (UI 类)                        │     依赖 Game，不修改 Game
├─────────────────────────────────┤
│          game.js                │  ← 数据层：棋盘数据、游戏规则
│  (Cell 类, Game 类)             │     纯逻辑，不碰 DOM
└─────────────────────────────────┘
```

### 为什么这样分层？

1. **可以单独测试**：你可以在 Node.js 中 import Game 类，不打开浏览器就能测逻辑
2. **可以换 UI**：同样的 Game 类，换个 ui.js 就能改成 Canvas 渲染或命令行版
3. **职责清晰**：出 bug 时很容易定位——显示问题看 ui.js，规则问题看 game.js

### 数据流

```
用户点击
  → UI 捕获事件（ui.js）
    → 调用 Game 方法（game.js）
      → Game 修改内部数据（this.board）
    ← 返回结果
  ← UI 根据数据更新 DOM
```

数据永远单向流动：**用户操作 → 修改数据 → 更新视图**

---

## 🧠 关键算法

### 1. 泛洪填充（Flood Fill）

游戏中最核心的算法。当你点到一个空白格（周围没有雷），会自动展开一片区域。

```
算法：深度优先搜索（DFS 递归版）

function floodFill(row, col):
  如果 (row, col) 已翻开 或 已插旗 → 返回
  翻开 (row, col)
  如果 周围雷数 == 0:
    对周围 8 个邻居分别调用 floodFill()
```

**时间复杂度**：O(rows × cols)，最坏情况下访问所有格子

**空间复杂度**：O(rows × cols)，递归深度

### 2. 首次点击安全保障

```
游戏开始时棋盘是空的（没有雷）
玩家第一次点击 → 先避开点击位置布雷 → 再翻开
这样保证第一次永远安全。
```

### 3. 胜负判定

```
胜利条件：所有非雷格子都被翻开
  → 维护 safeCellsRemaining 计数器
  → 每翻开一格减 1，归零时获胜

失败条件：翻到地雷
  → reveal() 时检查 isMine
```

---

## 📚 学习路线建议

### 初学者（入门）

1. **先玩几局**，理解扫雷规则
2. **读 `index.html`**，认识 HTML 标签和结构
3. **读 `css/style.css`** 的上半部分（CSS 变量、Flexbox、Grid）
4. **读 `js/main.js`**，理解程序怎么启动
5. **试着改一些数值**：颜色、格子大小、地雷数量，看效果变化

### 中级（理解逻辑）

1. **读 `js/game.js`**：
   - `Cell` 类和 `Game` 类是怎么定义的
   - `floodFill` 递归算法是怎么工作的
   - 方向数组是怎么遍历 8 个邻居的
2. **读 `js/ui.js`**：
   - 事件委托是怎么减少事件监听器数量的
   - `renderBoard` 是怎么生成 DOM 的
   - `updateCellDOM` 是怎么更新一个格子的
3. **在浏览器控制台输入 `__game` 和 `__ui`** 查看运行时的对象

### 进阶（扩展改造）

1. 试试把递归的 `floodFill` 改成 BFS（用队列）
2. 加一个"最高分"功能（用 `localStorage` 存储）
3. 把项目改成用 **TypeScript** 写（加类型约束）

---

## 🛠 扩展练习

如果你想深入学习，可以尝试以下改造：

| 难度 | 任务 | 涉及技术 |
|------|------|----------|
| ⭐ | 修改主题配色 | CSS 变量 |
| ⭐ | 添加音效（翻开、插旗、爆炸） | `<audio>` + JS |
| ⭐⭐ | 添加最高分排行榜 | `localStorage` API |
| ⭐⭐ | 支持双击快速翻开（Chord） | 事件处理 |
| ⭐⭐⭐ | 用 Canvas 重写渲染层 | Canvas API |
| ⭐⭐⭐ | 用 TypeScript 改写 | TypeScript 基础 |
| ⭐⭐⭐⭐ | 用 React 重写整个项目 | React 组件、状态管理 |

---

## 📖 推荐资源

- **MDN Web Docs**（最好的前端文档）：https://developer.mozilla.org/zh-CN/
- **CSS Grid 花园**（游戏化学习 Grid）：https://cssgridgarden.com/
- **Flexbox 青蛙**（游戏化学习 Flexbox）：https://flexboxfroggy.com/
- **JavaScript 现代教程**：https://zh.javascript.info/

---

## 📄 许可

本项目仅用于学习目的，可自由使用和修改。

---

*祝你学习愉快！🎉*
