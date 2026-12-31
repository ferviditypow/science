/* 內嵌頁（凹凸面鏡、透鏡立體視角）：在裡面滾輪、兩指、拖空白處，轉給外面那一頁放大縮小 */
(function () {
    if (window.top === window) return;
    let P; try { P = window.parent; if (!P.document) return; } catch (x) { return; }
    const fe = window.frameElement; if (!fe) return;
    window.__fsK = () => P.__fsK ? P.__fsK() : 1;
    const on = () => P.document.fullscreenElement && P.__fsZoom && P.__fsZoom.wrap && P.__fsZoom.wrap.contains(fe);
    const xy = e => { const r = fe.getBoundingClientRect(), k = r.width / (fe.clientWidth || 1); return { clientX: r.left + e.clientX * k, clientY: r.top + e.clientY * k }; };
    let pr = false;
    const own = t => { const cv = t.closest && t.closest('canvas'); if (!cv) return false;
      const p = new WheelEvent('wheel', { deltaY: 0, ctrlKey: true, bubbles: true, cancelable: true }); pr = true; cv.dispatchEvent(p); pr = false; return p.defaultPrevented; };
    addEventListener('wheel', e => { if (pr || !on() || e.defaultPrevented) return; e.preventDefault();
      fe.dispatchEvent(new P.WheelEvent('wheel', Object.assign({ deltaY: e.deltaY, deltaMode: e.deltaMode, ctrlKey: true, bubbles: true, cancelable: true }, xy(e)))); }, { passive: false });
    const ids = new Map();
    const send = (t, e) => fe.dispatchEvent(new P.PointerEvent(t, Object.assign({ pointerId: e.pointerId, pointerType: e.pointerType, button: e.button, buttons: e.buttons, bubbles: true, cancelable: true }, xy(e))));
    addEventListener('pointerdown', e => { if (!on() || own(e.target)) return;
      const grab = e.target.closest && e.target.closest('canvas,svg,input,select,textarea');
      if (e.pointerType === 'mouse' && grab) return;
      ids.set(e.pointerId, e.clientX);
      if (ids.size > 1 || !grab) { if (ids.size > 1 && ids.first) { send('pointerdown', ids.first); ids.first = null; } send('pointerdown', e); } else ids.first = e; }, true);
    addEventListener('pointermove', e => { if (!ids.has(e.pointerId)) return; if (ids.first && ids.size < 2) { ids.first = e; return; } send('pointermove', e); if (ids.size > 1) { e.stopPropagation(); e.preventDefault(); } }, true);
    ['pointerup', 'pointercancel'].forEach(t => addEventListener(t, e => { if (!ids.delete(e.pointerId)) return; ids.first = null; send(t, e); }, true));
    ['touchstart', 'touchmove'].forEach(t => addEventListener(t, e => { if (on() && e.cancelable && ids.size && (e.touches.length > 1 || (t === 'touchmove' && P.__fsZoom.s > 1 && !ids.first))) e.preventDefault(); }, { capture: true, passive: false }));
  })();
