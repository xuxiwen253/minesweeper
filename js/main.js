/**
 * ============================================================
 * 扫雷游戏入口
 * 技术点：模块化、应用启动
 * ============================================================
 *
 * 这个文件是应用的入口点。
 * 它的职责很简单：
 *   1. 创建 Game 实例（数据层）
 *   2. 创建 UI 实例（展示层）
 *   3. 把两者连接起来
 *
 * 技术点：依赖注入（Dependency Injection）
 * UI 接收 Game 实例作为构造参数，而不是自己 new Game()。
 * 这样做的好处：
 *   - UI 不关心 Game 是怎么创建的，解耦
 *   - 方便测试：可以传入 mock 的 Game 实例
 *
 * 注意：HTML 中 <script> 的加载顺序很重要！
 *   game.js 必须先于 ui.js 加载（因为 UI 引用了 Game）
 *   main.js 最后加载（因为它引用了 Game 和 UI）
 */

// DOMContentLoaded 事件：等 HTML 完全解析后再初始化
// 技术点：DOMContentLoaded vs load
//   DOMContentLoaded：HTML 解析完毕，DOM 树就绪（更快）
//   load：所有资源（图片、样式等）加载完毕（更慢）
//   这里只需要 DOM 就绪，所以用 DOMContentLoaded
document.addEventListener('DOMContentLoaded', () => {
  // 创建游戏实例（默认初级难度）
  const game = new Game('beginner');

  // 创建 UI 实例，把 game 传进去
  const ui = new UI(game);

  // 把 ui 挂到 window 上，方便在浏览器控制台调试
  // 技术点：调试技巧 —— 开发时暴露关键对象到全局
  // 在控制台输入 window.__game / window.__ui 可以直接查看状态
  window.__game = game;
  window.__ui = ui;

  console.log('💣 扫雷游戏已就绪！');
  console.log('   - 左键点击：翻开格子');
  console.log('   - 右键点击：插旗 / 取消插旗');
  console.log('   - 在控制台输入 __game 或 __ui 可以查看游戏状态');
});
