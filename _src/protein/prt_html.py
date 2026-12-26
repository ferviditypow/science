exec(open('/home/claude/build/cm_html.py').read())
lb=lambda p:f'<label class="tog"><input type="checkbox" id="{p}Lb" checked> 標示</label>'
page('protein','蛋白質與油脂：肽鍵、變性、飽和與不飽和（平面版與 3D 版）','胺基酸脫水接成肽鏈；蛋白質折成立體形狀、加熱變性回不去；飽和與不飽和脂肪酸、氫化、反式脂肪。','蛋白質與油脂','胺基酸怎麼接成蛋白質、為什麼怕熱；豬油是固體、橄欖油是液體。',
 [('a2','接起來　平面版'),('a3','接起來　3D 版'),('f2','變性　平面版'),('f3','變性　3D 版'),('o2','油脂　平面版'),('o3','油脂　3D 版')],
 bflat('a2','a','A',lb('a'),'胺基酸接成三肽平面圖',True)+bsolid('a3','b','B',lb('b'),'胺基酸接成三肽立體圖')+bflat('f2','c','C',lb('c'),'蛋白質折疊與變性平面圖')+bsolid('f3','d','D',lb('d'),'蛋白質折疊與變性立體圖')+bflat('o2','e','E',lb('e'),'飽和與不飽和脂肪酸平面圖')+bsolid('o3','f','F',lb('f'),'飽和與不飽和脂肪酸立體圖'),
 '''<section class="panel box wide"><h3>三種養分比一比</h3><div class="tbw"><table class="tb"><tr><th></th><th>醣類（澱粉）</th><th>蛋白質</th><th>油脂</th></tr><tr><td>由什麼組成</td><td>很多個葡萄糖</td><td>很多個胺基酸</td><td>1 個甘油 ＋ 3 個脂肪酸</td></tr><tr><td>元素</td><td>C、H、O</td><td>C、H、O、N，有的還有 S、P</td><td>C、H、O</td></tr><tr><td>是不是聚合物</td><td>是</td><td>是</td><td>不是</td></tr><tr><td>水解後</td><td>葡萄糖</td><td>胺基酸</td><td>甘油和脂肪酸</td></tr></table></div></section>''')
