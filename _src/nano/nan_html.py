exec(open('/home/claude/build/cm_html.py').read())
lb=lambda p:f'<label class="tog"><input type="checkbox" id="{p}Lb" checked> 標示</label>'
page('nano','奈米材料：切小、碳的奈米材料、蓮花效應（平面版與 3D 版）','把一塊金一直切小，表面積、顏色、熔點怎麼變；石墨烯、奈米碳管、巴克球；蓮葉為什麼不沾水。','奈米材料','東西小到幾奈米，顏色、熔點、強度都會變。',
 [('c2','切小　平面版'),('c3','切小　3D 版'),('g2','碳的奈米材料　平面版'),('g3','碳的奈米材料　3D 版'),('l2','蓮花效應　平面版'),('l3','蓮花效應　3D 版')],
 bflat('c2','a','A',lb('a'),'把金切小平面圖',True)+bsolid('c3','b','B',lb('b'),'把金切小立體圖')+bflat('g2','c','C',lb('c'),'碳的奈米材料平面圖')+bsolid('g3','d','D',lb('d'),'碳的奈米材料立體圖')+bflat('l2','e','E',lb('e'),'蓮花效應平面圖')+bsolid('l3','f','F',lb('f'),'蓮花效應立體圖'),
 '''<section class="panel box wide"><h3>其他奈米的例子</h3><div class="tbw"><table class="tb"><tr><th>例子</th><th>為什麼特別</th></tr><tr><td>奈米二氧化鈦（光觸媒）</td><td>照到<b>紫外光</b>時，可以分解髒東西、殺菌；只有可見光時效果很差</td></tr><tr><td>壁虎的腳</td><td>有幾百萬根奈米細毛，靠分子間的吸引力抓住牆壁</td></tr><tr><td>蝴蝶的翅膀</td><td>顏色來自奈米結構反射光，不是色素</td></tr><tr><td>蜜蜂</td><td>身體裡有磁性奈米粒子，像羅盤一樣可以認方向</td></tr></table></div></section>''')
