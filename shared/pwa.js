/* 可安裝網頁：註冊 service worker（離線可用）＋首頁的「安裝成 App」按鈕。
   每一頁的 <head> 由 tools/pwa.py 自動加上這支程式，不用手動引用。 */
(function () {
  var me = document.currentScript, root = new URL('..', me ? me.src : location.href);   // shared/ 的上一層＝網站根目錄
  var standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  var ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var deferred = null;

  function $$(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }
  function say(t) { $$('.pwaState').forEach(function (e) { e.textContent = t; e.hidden = !t; }); }
  function showBtn(on) { $$('.pwaInstall').forEach(function (b) { b.hidden = !on; }); }

  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    addEventListener('load', function () {
      navigator.serviceWorker.register(new URL('sw.js', root).href, { scope: root.pathname }).catch(function () {});
      navigator.serviceWorker.ready.then(function (reg) {
        var sw = reg.active; if (!sw) return;
        navigator.serviceWorker.addEventListener('message', function (e) {
          if (e.data && e.data.version) say(standalone ? '✓ 已安裝，沒有網路也能用' : '✓ 全站已下載，沒有網路也能開');
        });
        sw.postMessage('version');
      });
    });
  }

  addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferred = e; showBtn(true); });
  addEventListener('appinstalled', function () { deferred = null; showBtn(false); say('✓ 已安裝，可以從桌面或主畫面打開'); });

  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.pwaInstall'); if (!b) return;
    if (deferred) { deferred.prompt(); deferred.userChoice.then(function () { deferred = null; showBtn(false); }); }
    else {
      var tip = $$('.pwaTip')[0];
      if (tip) tip.hidden = !tip.hidden;
    }
  });

  document.addEventListener('DOMContentLoaded', function () {
    if (standalone) { showBtn(false); return; }
    // iPhone／iPad 的 Safari 沒有安裝視窗，只能從「分享 → 加入主畫面」；其他瀏覽器若沒跳出安裝事件，也顯示按鈕給說明
    if (ios) showBtn(true);
    else setTimeout(function () { if (!deferred) showBtn(true); }, 2500);
  });
})();
