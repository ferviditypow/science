# 從 cm.js 挑出純平面工具給舊頁用：python3 mkc.py 輸出檔 名稱…
import re,sys
s=open('/home/claude/build/cm.js').read();L=s.split('\n');blk=[];cur=None
for l in L:
    if re.match(r'^(const|let|function|class|/\*)',l):
        cur=[l];blk.append(cur)
    elif cur is not None:cur.append(l)
out=[]
for n in sys.argv[2:]:
    hit=[b for b in blk if re.search(r'^(?:const|let|function|class)\s+(?:\{)?'+re.escape(n)+r'\b',b[0]) or (b[0].startswith('const ') and re.search(r'[,\s]'+re.escape(n)+r'=',b[0][:0]))]
    assert hit,n
    out.append('\n'.join(hit[0]).rstrip())
open(sys.argv[1],'w').write('/* ---- 平面版共用工具（取自 cm.js） ---- */\n'+'\n'.join(out)+'\n')
