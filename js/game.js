/**
 * ============================================================
 * 扫雷游戏核心逻辑
 * 技术点：数据结构设计、递归算法（泛洪填充）、事件处理
 * ============================================================
 *
 * 这个文件是纯数据层，不涉及任何 DOM 操作。
 * 这样做的好处是：
 *   1. 逻辑和 UI 分离，方便测试和维护
 *   2. 同样的逻辑可以被不同 UI 复用（命令行、Canvas、DOM 等）
 */

/**
 * 游戏配置：定义三种难度的棋盘参数
 * 使用对象映射（Object Map）模式，通过 key 快速获取配置
 */
const DIFFICULTIES = {
  beginner:   { rows: 9,  cols: 9,  mines: 10, label: '初级' },
  intermediate: { rows: 16, cols: 16, mines: 40, label: '中级' },
  expert:     { rows: 16, cols: 30, mines: 99, label: '高级' },
};

/**
 * 游戏状态枚举
 * 使用字符串常量而不是魔法数字，提高代码可读性
 *
 * 技术点：枚举模式
 * 在 JS 中，可以用对象模拟枚举，避免散落魔法字符串
 */
const GAME_STATE = {
  READY: 'ready',       // 等待第一次点击
  PLAYING: 'playing',   // 游戏中
  WIN: 'win',           // 胜利
  LOSE: 'lose',         // 失败
};

/**
 * Cell 类 —— 棋盘上每个格子的数据模型
 *
 * 技术点：类（Class）
 * ES6 的 class 语法糖，本质还是原型链继承。
 * 用 class 封装格子的状态和行为，比普通对象更清晰。
 */
class Cell {
  constructor(row, col) {
    /** @type {number} 行坐标 */
    this.row = row;
    /** @type {number} 列坐标 */
    this.col = col;
    /** @type {boolean} 是否是地雷 */
    this.isMine = false;
    /** @type {boolean} 是否已翻开 */
    this.revealed = false;
    /** @type {boolean} 是否已插旗 */
    this.flagged = false;
    /** @type {number} 周围 8 格的地雷数（0-8） */
    this.adjacentMines = 0;
  }
}

/**
 * Game 类 —— 游戏主控制器
 *
 * 技术点：单一职责原则
 * 这个类只管游戏状态和规则，不管怎么画到屏幕上。
 * UI 相关的代码在 ui.js 里。
 */
class Game {
  /**
   * 构造函数：初始化游戏
   *
   * @param {string} difficulty - 难度 key：'beginner' | 'intermediate' | 'expert'
   *
   * 技术点：构造函数初始化
   * new Game('beginner') 时自动调用，设置初始状态
   */
  constructor(difficulty = 'beginner') {
    /** @type {string} 当前难度 */
    this.difficulty = difficulty;

    const config = DIFFICULTIES[difficulty];
    /** @type {number} 棋盘行数 */
    this.rows = config.rows;
    /** @type {number} 棋盘列数 */
    this.cols = config.cols;
    /** @type {number} 地雷总数 */
    this.totalMines = config.mines;

    /**
     * @type {Cell[][]} 棋盘二维数组
     * board[row][col] 访问指定格子
     *
     * 技术点：二维数组
     * 用数组的数组表示网格。这是一种常见的数据结构模式。
     * 访问方式是 O(1) 时间复杂度。
     */
    this.board = [];

    /** @type {string} 当前游戏状态 */
    this.state = GAME_STATE.READY;

    /** @type {number} 剩余未翻开的安全格子数。为 0 时获胜 */
    this.safeCellsRemaining = 0;

    /** @type {number} 计时器秒数 */
    this.timer = 0;

    /** @type {number|null} 计时器 interval ID，用于清除定时器 */
    this.timerInterval = null;

    // 初始化空棋盘
    this.initBoard();
  }

  /**
   * 初始化棋盘：创建 rows × cols 的二维数组，每个元素是一个 Cell 对象
   *
   * 技术点：Array.from 工厂方法
   * Array.from({ length: n }, callback) 比 for 循环更函数式
   */
  initBoard() {
    this.board = Array.from({ length: this.rows }, (_, row) =>
      Array.from({ length: this.cols }, (_, col) => new Cell(row, col))
    );
    this.safeCellsRemaining = this.rows * this.cols - this.totalMines;
    this.state = GAME_STATE.READY;
    this.timer = 0;
    this.clearTimer();
  }

  /**
   * 布雷：在首次点击之后调用，确保玩家第一下永远不会踩雷
   *
   * @param {number} safeRow - 安全格的行坐标（玩家首次点击的位置）
   * @param {number} safeCol - 安全格的列坐标
   *
   * 技术点：Fisher-Yates 洗牌算法的变体
   * 思路：
   *   1. 列出所有非安全格的坐标
   *   2. 从中随机选 totalMines 个作为地雷
   *   3. 遍历所有格子计算 adjacentMines
   *
   * 为什么要首次点击后才布雷？
   *   经典扫雷的设计：保证玩家的第一次点击永远是安全的，
   *   且如果点到 0 会触发大面积的泛洪展开。
   */
  placeMines(safeRow, safeCol) {
    // ---- 第一步：收集所有非安全格的坐标 ----
    // 技术点：flatMap 扁平化数组
    const candidates = this.board.flatMap(rowCells =>
      rowCells
        .filter(cell => cell.row !== safeRow || cell.col !== safeCol)
        .map(cell => ({ row: cell.row, col: cell.col }))
    );

    // ---- 第二步：随机洗牌，取前 totalMines 个 ----
    // Fisher-Yates 洗牌：O(n) 时间复杂度，保证每个排列等概率
    for (let i = candidates.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [candidates[i], candidates[j]] = [candidates[j], candidates[i]];  // ES6 解构交换
    }

    const minePositions = candidates.slice(0, this.totalMines);

    // 在地雷格子上标记 isMine = true
    for (const pos of minePositions) {
      this.board[pos.row][pos.col].isMine = true;
    }

    // ---- 第三步：计算每个格子周围的地雷数 ----
    // 技术点：遍历八个方向
    for (let row = 0; row < this.rows; row++) {
      for (let col = 0; col < this.cols; col++) {
        if (this.board[row][col].isMine) continue;
        this.board[row][col].adjacentMines = this.countAdjacentMines(row, col);
      }
    }
  }

  /**
   * 计算 (row, col) 周围 8 格中的地雷数量
   *
   * @param {number} row
   * @param {number} col
   * @returns {number}
   *
   * 技术点：方向数组（Direction Array）
   * 用数组定义 8 个方向的偏移量，然后循环检查。
   * 这比写 8 个 if 语句更简洁、更不容易出错。
   */
  countAdjacentMines(row, col) {
    // 8 个方向的偏移量：[行偏移, 列偏移]
    const directions = [
      [-1, -1], [-1, 0], [-1, 1],
      [ 0, -1],          [ 0, 1],
      [ 1, -1], [ 1, 0], [ 1, 1],
    ];

    let count = 0;
    for (const [dr, dc] of directions) {
      const nr = row + dr;
      const nc = col + dc;
      // 边界检查：确保不越界
      if (nr >= 0 && nr < this.rows && nc >= 0 && nc < this.cols) {
        if (this.board[nr][nc].isMine) count++;
      }
    }
    return count;
  }

  /**
   * 翻开一个格子（左键点击）
   *
   * @param {number} row
   * @param {number} col
   * @returns {{ hitMine: boolean, revealedCount: number }}
   *   hitMine: 是否踩雷，revealedCount: 本次翻开了多少格
   *
   * 这个方法是游戏的核心交互逻辑。
   */
  reveal(row, col) {
    const cell = this.board[row][col];

    // 已翻开 or 已插旗 → 忽略点击
    if (cell.revealed || cell.flagged) return { hitMine: false, revealedCount: 0 };

    // 首次点击 → 先布雷，确保安全
    if (this.state === GAME_STATE.READY) {
      this.placeMines(row, col);
      this.state = GAME_STATE.PLAYING;
      this.startTimer();
    }

    // 踩到地雷 → 游戏结束
    if (cell.isMine) {
      this.state = GAME_STATE.LOSE;
      this.clearTimer();
      cell.revealed = true;
      return { hitMine: true, revealedCount: 1 };
    }

    // 安全格子 → 执行泛洪展开
    const revealedCount = this.floodFill(row, col);

    // 检查是否获胜
    this.safeCellsRemaining -= revealedCount;
    if (this.safeCellsRemaining <= 0) {
      this.state = GAME_STATE.WIN;
      this.clearTimer();
    }

    return { hitMine: false, revealedCount };
  }

  /**
   * 泛洪填充（Flood Fill）—— 扫雷的核心算法
   *
   * 算法原理：
   *   如果当前格子的 adjacentMines 是 0（周围没有雷），
   *   就自动翻开周围 8 个格子；对每个新翻开的 0 格子递归执行。
   *   直到遇到有数字的格子为止。
   *
   * 技术点：BFS（广度优先搜索）/ 递归
   * 这里使用的是递归 DFS 实现，也可以用队列实现 BFS。
   * DFS 的优点是代码简洁，缺点是极端情况下可能栈溢出。
   * 对于扫雷的棋盘尺寸（最大 30×16），递归深度完全在安全范围内。
   *
   * @param {number} row
   * @param {number} col
   * @returns {number} 翻开的格子总数
   */
  floodFill(row, col) {
    const cell = this.board[row][col];

    // 终止条件：已翻开、已插旗、或越界
    if (cell.revealed || cell.flagged) return 0;

    // 翻开当前格
    cell.revealed = true;
    let count = 1;

    // 如果当前格数字为 0，递归翻开所有邻居
    if (cell.adjacentMines === 0) {
      const directions = [
        [-1, -1], [-1, 0], [-1, 1],
        [ 0, -1],          [ 0, 1],
        [ 1, -1], [ 1, 0], [ 1, 1],
      ];

      for (const [dr, dc] of directions) {
        const nr = row + dr;
        const nc = col + dc;
        if (nr >= 0 && nr < this.rows && nc >= 0 && nc < this.cols) {
          count += this.floodFill(nr, nc);
        }
      }
    }

    return count;
  }

  /**
   * 切换旗帜状态（右键点击 / 双击）
   *
   * @param {number} row
   * @param {number} col
   * @returns {boolean} 是否成功切换
   */
  toggleFlag(row, col) {
    const cell = this.board[row][col];
    if (cell.revealed) return false;

    cell.flagged = !cell.flagged;
    return true;
  }

  /**
   * 获取当前已插旗的总数
   *
   * @returns {number}
   *
   * 技术点：reduce + flat 聚合
   * board.flat() 把二维数组变成一维，然后用 reduce 累加。
   */
  getFlagCount() {
    return this.board.flat().reduce((sum, cell) => sum + (cell.flagged ? 1 : 0), 0);
  }

  /**
   * 揭示所有地雷（游戏失败时调用）
   */
  revealAllMines() {
    for (const cell of this.board.flat()) {
      if (cell.isMine) {
        cell.revealed = true;
      }
    }
  }

  // ---- 计时器方法 ----

  startTimer() {
    this.timer = 0;
    // 技术点：setInterval 返回的 ID 用于后续清除
    // 注意：用箭头函数保持 this 指向 Game 实例
    this.timerInterval = setInterval(() => {
      this.timer++;
    }, 1000);
  }

  clearTimer() {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
  }

  /**
   * 重置游戏：恢复到初始状态
   *
   * 技术点：重新初始化而不是修改状态
   * "从头创建"比"撤销所有改动"更简单、更不容易出 bug
   */
  reset() {
    this.clearTimer();
    this.initBoard();
  }

  /**
   * 切换难度
   *
   * @param {string} difficulty
   */
  changeDifficulty(difficulty) {
    this.difficulty = difficulty;
    const config = DIFFICULTIES[difficulty];
    this.rows = config.rows;
    this.cols = config.cols;
    this.totalMines = config.mines;
    this.reset();
  }
}
