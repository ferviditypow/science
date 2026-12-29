exec(open('/home/claude/build/cm_html.py').read().replace('高1 化學 · 化學與生活','國1 生物 · 下學期 第 1 章 生殖'))
lb=lambda p:f'<label class="tog"><input type="checkbox" id="{p}Lb" checked> 標示名稱</label>'
ov=lambda p:'<span class="tlabel">子房裡的胚珠</span>'+seg(p+'Ov',[('1','1 個（桃子、芒果）'),('4','很多個（番石榴、木瓜）')],0)
AFTER='''<section class="panel box wide"><h3>常常弄混的三件事</h3><div class="tbw"><table class="tb"><tr><th></th><th>是什麼</th><th>地點</th></tr><tr><td><b>授粉</b></td><td>花粉落到雌蕊的柱頭上</td><td>柱頭</td></tr><tr><td><b>受精</b></td><td>精細胞和卵細胞結合，變成受精卵</td><td>子房裡的胚珠</td></tr><tr><td><b>結果</b></td><td>子房 → 果實；胚珠 → 種子；受精卵 → 胚</td><td>子房</td></tr></table></div></section>
<section class="panel box wide"><h3>誰幫忙傳花粉</h3><div class="tbw"><table class="tb"><tr><th></th><th>靠昆蟲、鳥（蟲媒花）</th><th>靠風（風媒花）</th></tr><tr><td>花的樣子</td><td>花瓣大、顏色鮮豔，有香味或花蜜</td><td>花小、不鮮豔，沒有香味和花蜜</td></tr><tr><td>花粉</td><td>比較少，表面黏黏的或有刺，容易沾在昆蟲身上</td><td>很多、又小又輕，容易被風吹走</td></tr><tr><td>例子</td><td>百合、玫瑰、油菜花</td><td>稻、玉米、松樹</td></tr></table></div></section>'''
page('reproduction','生殖：花與果實（平面版與 3D 版）','一朵花怎麼變成果實：花粉成熟、授粉、花粉管、受精、子房變果實，一步一步看。','生殖','新的個體是怎麼來的？一步一步看。',
 [('f2','花與果實　平面版'),('f3','花與果實　3D 版')],
 bflat('f2','a','A',ov('a')+lb('a'),'花的構造與受精平面圖',True)+bsolid('f3','b','B',ov('b')+lb('b'),'花的構造與受精立體圖'),AFTER)
