#!/usr/bin/env python3
"""上課筆記（note/）：改完程式、commit 前跑一次。
把 index.html 裡各支程式後面的 ?v= 換成內容的指紋，並更新 note/sw.js 的離線檔案清單。
note/ 是老師自己用的 PDF 筆記程式，和動畫頁無關：不放首頁連結，tools/pwa.py、tools/check.py 都會跳過它。"""
import hashlib, os, re
R = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'note')
rd = lambda f: open(os.path.join(R, f), encoding='utf-8').read()
JS = ['ink.js', 'paint.js', 'store.js', 'cloud.js', 'app.js', 'home.js', 'pdfw.js']
v = hashlib.sha1(''.join(rd(f) for f in JS).encode()).hexdigest()[:10]
s = rd('index.html'); s = re.sub(r"const VER = '[^']*'", f"const VER = '?v={v}'", s)
for f in JS: s = re.sub(r'src="' + re.escape(f) + r'(\?v=\w+)?"', f'src="{f}?v={v}"', s)
open(os.path.join(R, 'index.html'), 'w', encoding='utf-8').write(s)
files = ['./', 'manifest.webmanifest'] + [f'{f}?v={v}' for f in JS] + ['lib/pdf.min.js', 'lib/pdf.worker.min.js', 'lib/pdf-lib.min.js', 'icons/icon-192.png']
ver = hashlib.sha1((s + rd('manifest.webmanifest') + v).encode()).hexdigest()[:10]
w = rd('sw.js'); w = re.sub(r"const VERSION = '[^']*', FILES = \[.*?\];", lambda m: f"const VERSION = '{ver}', FILES = {files!r};", w, flags=re.S)
open(os.path.join(R, 'sw.js'), 'w', encoding='utf-8').write(w); print('note', ver)
