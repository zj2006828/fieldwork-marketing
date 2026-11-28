/* ==========================================================================
   boot.js — 启动
   ========================================================================== */
(function () {
  'use strict';
  function start() {
    try {
      App.init();
    } catch (err) {
      console.error('[FIELDWORK] 启动失败', err);
      var root = document.getElementById('view-root');
      if (root) {
        root.classList.remove('view-in');
        root.innerHTML = '<div class="empty" style="margin-top:64px"><strong>界面加载失败</strong><p>' +
          String(err && err.message || err).replace(/[<>]/g, '') +
          '</p><p class="xs">请刷新页面重试；若仍无法显示，请清除此站点的缓存数据。</p></div>';
      }
    } finally {
      // 入场观察器异常或资源缓存不一致时，也不能让正文永久保持透明。
      setTimeout(function () {
        document.querySelectorAll('#view-root .reveal:not(.in)').forEach(function (el) {
          el.classList.add('in');
        });
      }, 1200);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
