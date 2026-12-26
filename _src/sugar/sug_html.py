exec(open('/home/claude/build/cm_html.py').read())
lb=lambda p:f'<label class="tog"><input type="checkbox" id="{p}Lb" checked> 標示</label>'
mj=lambda p:f'''<span class="tlabel">雙醣</span>{seg(p+'K',[('malt','麥芽糖'),('lact','乳糖'),('sucr','蔗糖')])}{lb(p)}'''
mt=lambda p:f'''<span class="tlabel">試劑</span>{seg(p+'R',[('ben','本氏液'),('iod','碘液')])}<label class="tog" id="{p}HyW"><input type="checkbox" id="{p}Hy"> 蔗糖先加稀酸水解</label>{lb(p)}'''
page('sugar','醣類：單醣、雙醣、多醣與檢驗（平面版與 3D 版）','兩個單醣脫去一個水變成雙醣、加水又拆開；澱粉捲成螺旋、纖維素並排；碘液和本氏液檢驗七種醣。','醣類','單醣怎麼接起來、澱粉和纖維素差在哪、怎麼檢驗。',
 [('j2','接起來　平面版'),('j3','接起來　3D 版'),('p2','澱粉與纖維素　平面版'),('p3','澱粉與纖維素　3D 版'),('t2','檢驗　平面版'),('t3','檢驗　3D 版')],
 bflat('j2','a','A',mj('a'),'單醣脫水成雙醣平面圖',True)+bsolid('j3','b','B',mj('b'),'單醣脫水成雙醣立體圖')+bflat('p2','c','C',lb('c'),'澱粉與纖維素平面圖')+bsolid('p3','d','D',lb('d'),'澱粉與纖維素立體圖')+bflat('t2','e','E',mt('e'),'醣類檢驗平面圖')+bsolid('t3','f','F',mt('f'),'醣類檢驗立體圖'),
 '''<section class="panel box wide"><h3>醣類整理</h3><div class="tbw"><table class="tb"><tr><th>分類</th><th>例子</th><th>分子式</th><th>由什麼組成</th><th>還原醣（本氏液）</th></tr><tr><td>單醣</td><td>葡萄糖、果糖、半乳糖</td><td>C₆H₁₂O₆</td><td>不能再水解；三者互為同分異構物</td><td>是</td></tr><tr><td rowspan="3">雙醣</td><td>麥芽糖</td><td rowspan="3">C₁₂H₂₂O₁₁</td><td>葡萄糖 ＋ 葡萄糖</td><td>是</td></tr><tr><td>乳糖</td><td>葡萄糖 ＋ 半乳糖</td><td>是</td></tr><tr><td>蔗糖</td><td>葡萄糖 ＋ 果糖</td><td>不是（水解後才是）</td></tr><tr><td>多醣</td><td>澱粉、纖維素、肝醣</td><td>(C₆H₁₀O₅)ₙ</td><td>很多個葡萄糖；n 不同，不是同分異構物</td><td>不是</td></tr></table></div></section>''')
