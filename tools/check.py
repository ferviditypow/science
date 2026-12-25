#!/usr/bin/env python3
"""全站檢查：每次改完網站跑一次，結果是數字，可以和上次比較。

用法（在 repo 根目錄）：
    python3 tools/check.py            # 全部頁面
    python3 tools/check.py lens thermo # 只檢查指定的資料夾

需要：pip install playwright && playwright install chromium

檢查三件事：
  1. 錯誤：桌機 1300 與手機 390 寬度載入每一頁、切過每個實驗台，
     不能有 JS 錯誤、404、橫向溢出，畫布高度不能自己跳動。
  2. 全螢幕：在 1920×1080 按右下角「全螢幕」，內容要剛好填滿（留白與超出都接近 0），
     離開後畫布高度要回到原值。整頁進全螢幕的舊頁面（lens 等）只檢查有沒有進去。
  3. 手機第一屏：動畫上緣離頁面頂端幾個螢幕高（愈小愈好，超過 1.0 表示要先往下滑）。

注意：這裡的觸控是模擬的，測不出手機瀏覽器真正的手勢判定。
SVG 上的拖曳一律綁在 <svg> 本身（不要綁在裡面的 <g>），改了觸控請用實機再試一次。
"""
import functools, glob, http.server, os, sys, threading
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SKIP = {'note', 'lens3d', 'mirror', 'wave3d', 'ripple', 'moon3d', 'universe', 'seasons', 'fitness', 'tools', 'shared', 'vendor', '_src'}
PAGE_MODE = {'lens', 'pinhole', 'wave', 'wavetype', 'ripple'}       # 整頁進全螢幕
CANVAS_ONLY = {'moon3d', 'seasons3d', 'universe3d', 'wave3d'}       # 3D：只放大畫布
ASPECT = {'combustion'}                                              # 裝置圖是固定比例的 SVG，寬度已經用滿，高度填不滿是正常的

def serve():
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv.server_address[1]

HEIGHTS = "()=>[...document.querySelectorAll('canvas')].filter(c=>c.clientHeight>0&&c.id!=='inkCv').map(c=>c.clientHeight)"
FIRST = """()=>{const e=[...document.querySelectorAll('canvas,svg')].filter(e=>{const r=e.getBoundingClientRect();return r.width>=180&&r.height>=100&&e.id!=='inkCv'})[0];
  return e?Math.round(e.getBoundingClientRect().top+scrollY):-1}"""
BLANK = """()=>{const fe=document.fullscreenElement;if(!fe)return null;const w=fe.querySelector(':scope>.fszoom');if(!w)return 'canvas';
  const cs=getComputedStyle(fe);return Math.round(fe.clientHeight-parseFloat(cs.paddingTop)-parseFloat(cs.paddingBottom)-w.offsetHeight)}"""

def main():
    pages = sys.argv[1:] or sorted(p.split(os.sep)[-2] for p in glob.glob(os.path.join(ROOT, '*', 'index.html'))
                                   if p.split(os.sep)[-2] not in SKIP)
    import subprocess
    pw = subprocess.run([sys.executable, os.path.join(ROOT, 'tools', 'pwa.py'), '--check'], capture_output=True, text=True)
    if pw.returncode: print(pw.stdout.strip())
    port, rows, fails = serve(), {}, 0
    fails += bool(pw.returncode)
    url = lambda n: f'http://127.0.0.1:{port}/{n}/'
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
        for tag, (w, h, mob) in {'pc': (1300, 900, False), 'm': (390, 844, True)}.items():
            ctx = b.new_context(service_workers='block', viewport={'width': w, 'height': h}, is_mobile=mob, has_touch=mob, device_scale_factor=2 if mob else 1)
            for n in pages:
                pg = ctx.new_page(); errs = []
                pg.on('pageerror', lambda e: errs.append(str(e)[:90]))
                pg.on('console', lambda m: errs.append('console: ' + m.text[:90]) if m.type == 'error' else None)
                pg.on('response', lambda r: errs.append(f'{r.status} {r.url[-40:]}') if r.status >= 400 else None)
                pg.goto(url(n), wait_until='load'); pg.wait_for_timeout(500)
                for i in range(pg.evaluate("()=>document.querySelectorAll('#benchSeg button').length")):
                    pg.evaluate(f"()=>document.querySelectorAll('#benchSeg button')[{i}].click()"); pg.wait_for_timeout(150)
                h1 = pg.evaluate(HEIGHTS); pg.wait_for_timeout(300)
                if pg.evaluate(HEIGHTS) != h1: errs.append('畫布高度在跳動')
                ov = pg.evaluate("()=>document.documentElement.scrollWidth-document.documentElement.clientWidth")
                if ov > 1: errs.append(f'橫向溢出 {ov}px')
                r = rows.setdefault(n, {'errs': []}); r['errs'] += [f'[{tag}] {e}' for e in errs]
                if mob:
                    pg.evaluate("()=>scrollTo(0,0)"); pg.goto(url(n), wait_until='load'); pg.wait_for_timeout(500)
                    r['first'] = pg.evaluate(FIRST) / h
                pg.close()
            ctx.close()
        ctx = b.new_context(service_workers='block', viewport={'width': 1920, 'height': 1080}, has_touch=True)
        for n in pages:
            pg = ctx.new_page(); pg.goto(url(n), wait_until='load'); pg.wait_for_timeout(500); r = rows[n]
            try:
                pg.wait_for_function('()=>!document.body.dataset.busy', timeout=60000)   # 大型 3D 模型載完再量
                h0 = pg.evaluate(HEIGHTS); pg.click('.fsfix', timeout=20000); pg.wait_for_timeout(1400)
                bl = pg.evaluate(BLANK)
                for _ in range(8):          # 測試機沒有顯示卡，大型 3D 頁一格要一秒多，版面要多等幾格才會定下來
                    if not isinstance(bl, int) or abs(bl) <= 40: break
                    pg.wait_for_timeout(1000); bl = pg.evaluate(BLANK)
                pg.evaluate("()=>document.exitFullscreen()"); pg.wait_for_timeout(1500 if pg.evaluate("()=>!!document.querySelector('.three3d')") else 700)
                if bl is None: r['fs'] = '沒進入'; r['errs'].append('[fs] 沒有進入全螢幕')
                elif n in PAGE_MODE: r['fs'] = '整頁'
                elif n in CANVAS_ONLY or bl == 'canvas': r['fs'] = '只有畫面'
                else:
                    r['fs'] = f'{bl:+d}px'
                    if abs(bl) > 40 and n not in ASPECT: r['errs'].append(f'[fs] 全螢幕沒填滿：{bl:+d}px')
                h2 = pg.evaluate(HEIGHTS)
                if len(h2) != len(h0) or any(abs(x - y) > 2 for x, y in zip(h2, h0)): r['errs'].append('[fs] 離開全螢幕後畫布高度沒有還原')
            except Exception as e:
                r['fs'] = '?'; r['errs'].append('[fs] ' + str(e)[:70])
            pg.close()
        b.close()
    print(f"{'頁面':<13}{'手機第一屏':>8}  {'全螢幕':<10} 問題")
    for n in pages:
        r = rows[n]; fails += bool(r['errs'])
        print(f"{n:<14}{r.get('first', 0):>6.2f} 屏   {r.get('fs', ''):<10} {'；'.join(r['errs']) if r['errs'] else '—'}")
    print(f"\n{len(pages)} 頁，{fails} 頁有問題")
    sys.exit(1 if fails else 0)

if __name__ == '__main__':
    main()
