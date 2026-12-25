#!/usr/bin/env python3
"""可安裝網頁（PWA）：產生 sw.js 的離線檔案清單，並在每一頁 <head> 補上安裝用的標籤。

用法：
  python3 tools/pwa.py          更新 sw.js 與各頁標籤（改完網站、commit 前跑一次）
  python3 tools/pwa.py --check  只檢查，不改檔；清單過期就回傳 1（tools/check.py 會呼叫）
"""
import hashlib, json, os, re, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SKIP_DIR = ('_src/', 'tools/', '.github/', 'note/', 'music/')      # note/ 是老師自己的筆記程式，自成一套（見 tools/note.py）；music/ 是音樂教學頁，不列在首頁、不放進離線清單
SKIP_FILE = {'sw.js', 'shared/sw.template.js'}
REDIRECT = {'lens3d', 'mirror', 'wave3d', 'ripple', 'moon3d', 'universe', 'seasons'}          # 只是轉址的舊網址，不加安裝標籤
MARK0, MARK1 = '<!-- pwa -->', '<!-- /pwa -->'


def files():
    out = subprocess.run(['git', 'ls-files', '-co', '--exclude-standard'], cwd=ROOT, capture_output=True, text=True).stdout.split('\n')
    keep = []
    for f in out:
        if not f or f.startswith(SKIP_DIR) or f in SKIP_FILE or f.endswith('.md'): continue
        if not os.path.isfile(os.path.join(ROOT, f)): continue
        keep.append(f)
    return sorted(keep)


def head_block(prefix):
    p = prefix
    return (f'{MARK0}\n<link rel="manifest" href="{p}manifest.webmanifest">\n'
            f'<meta name="theme-color" content="#c2410c">\n'
            f'<link rel="icon" type="image/png" href="{p}icons/favicon-64.png">\n'
            f'<link rel="apple-touch-icon" href="{p}icons/apple-180.png">\n'
            f'<meta name="mobile-web-app-capable" content="yes">\n'
            f'<meta name="apple-mobile-web-app-capable" content="yes">\n'
            f'<meta name="apple-mobile-web-app-title" content="自然科動畫">\n'
            f'<script src="{p}shared/pwa.js" defer></script>\n{MARK1}\n')


def pages():
    ps = ['index.html']
    for d in sorted(os.listdir(ROOT)):
        f = os.path.join(d, 'index.html')
        if d not in REDIRECT and not d.startswith(('_', '.')) and d not in ('tools', 'shared', 'vendor', 'icons', 'note') and os.path.isfile(os.path.join(ROOT, f)):
            ps.append(f)
    return ps


def fix_heads(write):
    bad = []
    for f in pages():
        path = os.path.join(ROOT, f); s = open(path, encoding='utf-8').read()
        blk = head_block('' if f == 'index.html' else '../')
        if MARK0 in s:
            new = re.sub(re.escape(MARK0) + r'.*?' + re.escape(MARK1) + r'\n?', lambda m: blk, s, flags=re.S)
        else:
            new = s.replace('</head>', blk + '</head>', 1)
        if new != s:
            bad.append(f)
            if write: open(path, 'w', encoding='utf-8').write(new)
    return bad


def sw_text():
    tpl = open(os.path.join(ROOT, 'shared', 'sw.template.js'), encoding='utf-8').read()
    lst = []
    for f in files():
        h = hashlib.sha1(open(os.path.join(ROOT, f), 'rb').read()).hexdigest()[:10]
        lst.append([f, h])
        if f.endswith('/index.html'): lst.append([f[:-10], h])      # 「quantum/」這種網址也要能離線開
        if f == 'index.html': lst.append(['./', h])
    ver = hashlib.sha1(json.dumps(lst).encode()).hexdigest()[:10]
    return tpl.replace('__VERSION__', ver).replace('__FILES__', json.dumps(lst, ensure_ascii=False, separators=(',', ':')))


def main():
    check = '--check' in sys.argv
    bad = fix_heads(not check)                # 先改標籤，清單的雜湊才會是最新的
    sw = sw_text(); path = os.path.join(ROOT, 'sw.js')
    old = open(path, encoding='utf-8').read() if os.path.exists(path) else ''
    stale = old != sw
    if check:
        if bad or stale:
            print('PWA 需要更新：' + ('、'.join(bad) + ' 缺安裝標籤；' if bad else '') + ('sw.js 離線清單過期；' if stale else '') + '請跑 python3 tools/pwa.py')
            sys.exit(1)
        print('PWA：sw.js 清單與各頁標籤都是最新的'); return
    if stale: open(path, 'w', encoding='utf-8').write(sw)
    print(f'PWA：{len(pages())} 頁有安裝標籤（這次補 {len(bad)} 頁）；sw.js {"已更新" if stale else "不用改"}，離線檔案 {len(files())} 個')


if __name__ == '__main__':
    main()
