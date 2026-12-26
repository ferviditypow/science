exec(open('/home/claude/build/cm_html.py').read())
lb=lambda p:f'<label class="tog"><input type="checkbox" id="{p}Lb" checked> 標示</label>'
ma=lambda p:f'''<span class="tlabel">單體</span>{seg(p+'M',[('pe','乙烯'),('pvc','氯乙烯'),('ps','苯乙烯')])}{lb(p)}'''
mc=lambda p:f'''<span class="tlabel">做什麼</span>{seg(p+'C',[('ny','耐綸 66'),('pet','聚酯（寶特瓶）')])}{lb(p)}'''
page('polymer','聚合物：加成聚合、縮合聚合、熱塑性與熱固性（平面版與 3D 版）','雙鍵打開一個接一個變成聚乙烯；耐綸、聚酯每接一次放出一個水；熱塑性可以回收、熱固性會燒焦。','聚合物（塑膠）','小分子怎麼接成塑膠、哪一種可以回收。',
 [('a2','加成聚合　平面版'),('a3','加成聚合　3D 版'),('n2','縮合聚合　平面版'),('n3','縮合聚合　3D 版'),('h2','加熱　平面版'),('h3','加熱　3D 版')],
 bflat('a2','a','A',ma('a'),'加成聚合平面圖',True)+bsolid('a3','b','B',ma('b'),'加成聚合立體圖')+bflat('n2','c','C',mc('c'),'縮合聚合平面圖')+bsolid('n3','d','D',mc('d'),'縮合聚合立體圖')+bflat('h2','e','E',lb('e'),'熱塑性與熱固性平面圖')+bsolid('h3','f','F',lb('f'),'熱塑性與熱固性立體圖'),
 '''<section class="panel box wide"><h3>兩種聚合比一比</h3><div class="tbw"><table class="tb"><tr><th></th><th>加成聚合</th><th>縮合聚合</th></tr><tr><td>單體</td><td>有 C＝C 雙鍵</td><td>兩端都有可以反應的基團</td></tr><tr><td>放出小分子</td><td>沒有</td><td>有，通常是水</td></tr><tr><td>例子</td><td>聚乙烯、聚氯乙烯、聚苯乙烯、奧綸</td><td>耐綸、達克綸（聚酯）、蛋白質、澱粉、纖維素</td></tr></table></div></section>
 <section class="panel box wide"><h3>衣服的纖維</h3><div class="tbw"><table class="tb"><tr><th>種類</th><th>例子</th><th>主要成分</th><th>燃燒時</th></tr><tr><td>植物纖維</td><td>棉、麻</td><td>纖維素</td><td>像燒紙，沒有臭味</td></tr><tr><td>動物纖維</td><td>羊毛、蠶絲</td><td>蛋白質</td><td>像燒頭髮的臭味</td></tr><tr><td>再生纖維</td><td>嫘縈、醋酸纖維</td><td>纖維素處理後再抽成絲</td><td>像燒紙</td></tr><tr><td>合成纖維</td><td>耐綸、達克綸、奧綸</td><td>石油化學原料聚合</td><td>熔成小球，有臭味</td></tr></table></div></section>''')
