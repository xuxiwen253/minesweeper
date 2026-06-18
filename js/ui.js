/**
 * ============================================================
 * 扫雷游戏 UI 层
 * 技术点：DOM 操作、事件委托、数据驱动渲染
 * ============================================================
 *
 * 这个文件负责：
 *   1. 把 Game 的数据渲染到 DOM
 *   2. 监听用户操作（点击、右键）并调用 Game 方法
 *   3. 更新状态栏（计时器、剩余雷数）
 *
 * ui.js 依赖 game.js，但不修改 game.js 的任何数据。
 */

/**
 * UI 类 —— 管理所有 DOM 交互
 *
 * 技术点：关注点分离（Separation of Concerns）
 * Game 类只管数据，UI 类只管显示。两者通过方法调用通信。
 */
class UI {
  /**
   * @param {Game} game - 游戏实例
   */
  constructor(game) {
    /** @type {Game} 游戏逻辑实例 */
    this.game = game;

    // ---- 缓存 DOM 引用 ----
    // 技术点：DOM 缓存
    // 只在构造时查询一次 DOM，之后直接用引用，避免重复 querySelector
    // querySelector 的调用开销虽然不大，但频繁调用也会影响性能
    this.boardEl = document.getElementById('board');
    this.mineCounterEl = document.getElementById('mine-counter');
    this.timerEl = document.getElementById('timer');
    this.resetBtn = document.getElementById('reset-btn');
    this.overlay = document.getElementById('overlay');
    this.modalIcon = document.getElementById('modal-icon');
    this.modalTitle = document.getElementById('modal-title');
    this.modalText = document.getElementById('modal-text');
    this.modalBtn = document.getElementById('modal-btn');
    this.diffBtns = document.querySelectorAll('.diff-btn');

    // ---- 绑定事件 ----
    this.bindEvents();

    // ---- 初始渲染 ----
    this.renderBoard();
    this.updateStatusBar();
  }

  /**
   * 绑定所有事件监听器
   *
   * 技术点：事件委托（Event Delegation）
   * 不对每个格子单独绑定事件，而是在父容器（棋盘）上绑定一次。
   * 利用事件冒泡机制，通过 event.target 确定实际点击的格子。
   * 这样做的好处：
   *   - 内存占用少：几百个格子只需一个监听器
   *   - 动态渲染友好：重新渲染棋盘时不需要重新绑定
   */
  bindEvents() {
    // 棋盘点击 —— 事件委托在棋盘容器上
    this.boardEl.addEventListener('click', (e) => this.handleCellClick(e));

    // 棋盘右键 —— contextmenu 事件，阻止默认右键菜单
    this.boardEl.addEventListener('contextmenu', (e) => {
      e.preventDefault();  // 阻止浏览器默认右键菜单
      this.handleCellRightClick(e);
    });

    // 重置按钮
    this.resetBtn.addEventListener('click', () => this.handleReset());

    // 弹窗按钮
    this.modalBtn.addEventListener('click', () => this.handleReset());

    // 难度按钮 —— 遍历所有按钮分别绑定
    this.diffBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const difficulty = btn.dataset.difficulty;
        this.handleDifficultyChange(difficulty);
      });
    });

    // 定时更新计时器显示
    // 技术点：requestAnimationFrame 用于每帧更新 UI
    // 这里用 setInterval 200ms 比每秒更新更平滑
    this.timerUpdateInterval = setInterval(() => {
      this.updateStatusBar();
    }, 200);
  }

  /**
   * 渲染棋盘：根据 game.board 创建所有 DOM 格子
   *
   * 技术点：CSS Grid + 数据驱动渲染
   * 1. 用 innerHTML 批量生成 HTML 字符串（比逐个 createElement 快）
   * 2. 通过 CSS Grid 的 grid-template-columns/rows 控制布局
   * 3. 每个格子的 data-row / data-col 属性存储坐标，点击时读取
   */
  renderBoard() {
    // 设置 Grid 布局参数
    this.boardEl.style.gridTemplateColumns = `repeat(${this.game.cols}, 32px)`;
    this.boardEl.style.gridTemplateRows = `repeat(${this.game.rows}, 32px)`;

    // 技术点：用 DocumentFragment 的思想，但直接拼字符串更高效
    // 对于几百个格子，innerHTML 是最高效的批量 DOM 创建方式
    let html = '';
    for (let row = 0; row < this.game.rows; row++) {
      for (let col = 0; col < this.game.cols; col++) {
        html += `<div class="cell" data-row="${row}" data-col="${col}"></div>`;
      }
    }
    this.boardEl.innerHTML = html;
  }

  /**
   * 更新整个棋盘的外观（根据 game.board 的数据状态）
   *
   * 技术点：增量更新 vs 全量更新
   * 这里用全量更新——遍历所有格子，根据数据更新每个 DOM。
   * 对于扫雷这种规模（最多 480 格），全量更新完全够用。
   * 更大规模的应用可以考虑虚拟 DOM 或增量 diff。
   */
  updateAllCells() {
    const cellEls = this.boardEl.children;  // HTMLCollection，实时更新
    for (let row = 0; row < this.game.rows; row++) {
      for (let col = 0; col < this.game.cols; col++) {
        const cell = this.game.board[row][col];
        const el = cellEls[row * this.game.cols + col];
        this.updateCellDOM(el, cell);
      }
    }
  }

  /**
   * 更新单个格子的 DOM 外观
   *
   * @param {HTMLElement} el - 格子 DOM 元素
   * @param {Cell} cell - 格子数据对象
   *
   * 技术点：CSS 类切换
   * 通过添加/移除 CSS 类来控制外观，而不是直接修改 style。
   * 这样做的好处是样式集中在 CSS 文件中，便于维护。
   */
  updateCellDOM(el, cell) {
    // 清除之前的类
    el.className = 'cell';

    if (cell.revealed) {
      el.classList.add('revealed');
      if (cell.isMine) {
        el.classList.add('mine');
        el.textContent = '💣';
      } else if (cell.adjacentMines > 0) {
        el.textContent = cell.adjacentMines;
        el.dataset.number = cell.adjacentMines;  // CSS 用属性选择器匹配颜色
      } else {
        el.textContent = '';
      }
    } else if (cell.flagged) {
      el.classList.add('flagged');
      el.textContent = '🚩';
    } else {
      el.textContent = '';
    }
  }

  /**
   * 处理格子左键点击
   *
   * @param {MouseEvent} e
   *
   * 技术点：事件委托 + 数据集（dataset）
   * 通过 e.target.dataset 读取格子的 data-row/data-col 属性，
   * 不需要在 JS 中维护 "格子 DOM → 坐标" 的映射表。
   */
  handleCellClick(e) {
    // 获取点击的格子元素（可能是子元素，找最近的 .cell）
    // 技术点：closest() 方法 —— 沿 DOM 树向上查找匹配的元素
    const cellEl = e.target.closest('.cell');
    if (!cellEl) return;

    // 游戏已结束则不再响应点击
    if (this.game.state === GAME_STATE.WIN || this.game.state === GAME_STATE.LOSE) return;

    const row = parseInt(cellEl.dataset.row);
    const col = parseInt(cellEl.dataset.col);

    const result = this.game.reveal(row, col);

    // 更新 UI
    this.updateAllCells();
    this.updateStatusBar();

    if (result.hitMine) {
      this.game.revealAllMines();
      this.updateAllCells();
      this.showGameOver(false);
    } else if (this.game.state === GAME_STATE.WIN) {
      this.showGameOver(true);
    }
  }

  /**
   * 处理格子右键点击（插旗/取消插旗）
   *
   * @param {MouseEvent} e
   */
  handleCellRightClick(e) {
    const cellEl = e.target.closest('.cell');
    if (!cellEl) return;

    // 游戏结束不响应
    if (this.game.state === GAME_STATE.WIN || this.game.state === GAME_STATE.LOSE) return;

    const row = parseInt(cellEl.dataset.row);
    const col = parseInt(cellEl.dataset.col);

    this.game.toggleFlag(row, col);
    this.updateAllCells();
    this.updateStatusBar();
  }

  /**
   * 处理重置按钮
   */
  handleReset() {
    this.game.reset();
    this.renderBoard();
    this.updateStatusBar();
    this.resetBtn.textContent = '😊';
    this.hideOverlay();
  }

  /**
   * 处理难度切换
   *
   * @param {string} difficulty
   */
  handleDifficultyChange(difficulty) {
    // 更新难度按钮的 active 状态
    // 技术点：classList 操作
    this.diffBtns.forEach(btn => {
      btn.classList.toggle('active', btn.dataset.difficulty === difficulty);
    });

    // 切换游戏难度并重新渲染
    this.game.changeDifficulty(difficulty);
    this.renderBoard();
    this.updateStatusBar();
    this.resetBtn.textContent = '😊';
    this.hideOverlay();
  }

  /**
   * 更新状态栏：剩余雷数、计时器
   *
   * 技术点：textContent vs innerHTML
   * textContent 只设置纯文本，不解析 HTML，更安全更快
   */
  updateStatusBar() {
    const flagsUsed = this.game.getFlagCount();
    const remaining = this.game.totalMines - flagsUsed;
    this.mineCounterEl.textContent = remaining;
    this.timerEl.textContent = this.game.timer;
  }

  /**
   * 显示游戏结束弹窗
   *
   * @param {boolean} isWin - 是否胜利
   */
  showGameOver(isWin) {
    if (isWin) {
      this.modalIcon.textContent = '🎉';
      this.modalTitle.textContent = '恭喜通关！';
      this.modalText.textContent =
        `你用了 ${this.game.timer} 秒完成了${DIFFICULTIES[this.game.difficulty].label}难度！`;
      this.resetBtn.textContent = '😎';
    } else {
      this.modalIcon.textContent = '💥';
      this.modalTitle.textContent = '游戏结束';
      this.modalText.textContent = '你踩到地雷了！点击下方按钮重新开始。';
      this.resetBtn.textContent = '😵';
    }

    // 技术点：使用 classList 切换显示/隐藏，利用 CSS transition 做淡入动画
    this.overlay.classList.add('show');
  }

  /**
   * 隐藏弹窗
   */
  hideOverlay() {
    this.overlay.classList.remove('show');
  }
}
