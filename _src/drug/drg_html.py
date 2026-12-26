exec(open('/home/claude/build/cm_html.py').read())
lb=lambda p:f'<label class="tog"><input type="checkbox" id="{p}Lb" checked> 標示</label>'
ms=lambda p:f'''<span class="tlabel">制酸劑</span>{seg(p+'K',[('na','碳酸氫鈉'),('al','氫氧化鋁'),('mg','氫氧化鎂')])}{lb(p)}'''
mb=lambda p:f'''<span class="tlabel">怎麼吃</span>{seg(p+'C',[('full','照醫囑吃完 7 天'),('stop','第 3 天就停藥'),('none','不吃藥')])}{lb(p)}'''
mp=lambda p:f'''<span class="tlabel">止痛藥</span>{seg(p+'M',[('asp','阿斯匹靈'),('apap','普拿疼'),('opi','嗎啡類')])}{lb(p)}'''
page('drug','藥物：胃藥、抗生素、止痛藥（平面版與 3D 版）','三種制酸劑怎麼中和胃酸、有什麼副作用；抗生素沒吃完為什麼會有抗藥性；止痛藥在哪裡擋住痛的訊號。','藥物','胃藥怎麼中和胃酸、抗生素為什麼要吃完、止痛藥擋在哪裡。',
 [('s2','胃藥　平面版'),('s3','胃藥　3D 版'),('b2','抗生素　平面版'),('b3','抗生素　3D 版'),('p2','止痛藥　平面版'),('p3','止痛藥　3D 版')],
 bflat('s2','a','A',ms('a'),'胃藥中和胃酸平面圖',True)+bsolid('s3','b','B',ms('b'),'胃藥中和胃酸立體圖')+bflat('b2','c','C',mb('c'),'抗生素與細菌平面圖')+bsolid('b3','d','D',mb('d'),'抗生素與細菌立體圖')+bflat('p2','e','E',mp('e'),'止痛藥作用平面圖')+bsolid('p3','f','F',mp('f'),'止痛藥作用立體圖'),
 '''<section class="panel box wide"><h3>制酸劑比一比</h3><div class="tbw"><table class="tb"><tr><th></th><th>碳酸氫鈉 NaHCO₃</th><th>氫氧化鋁 Al(OH)₃</th><th>氫氧化鎂 Mg(OH)₂</th></tr><tr><td>溶於水</td><td>可溶</td><td>難溶</td><td>難溶</td></tr><tr><td>藥效</td><td>快，但不持久</td><td>慢，比較持久</td><td>慢，比較持久</td></tr><tr><td>副作用</td><td>脹氣、鈉太多</td><td>便秘</td><td>腹瀉</td></tr></table></div></section>
 <section class="panel box wide"><h3>常見藥物</h3><div class="tbw"><table class="tb"><tr><th>藥物</th><th>作用</th><th>要注意</th></tr><tr><td>阿斯匹靈（乙醯柳酸）</td><td>止痛、退燒、消炎；也能抑制血小板凝集</td><td>有酸性，會刺激胃；血友病、容易流血的人不能用</td></tr><tr><td>普拿疼（乙醯胺酚）</td><td>止痛、退燒，沒有明顯的消炎作用</td><td>過量會傷肝，不要和酒一起吃</td></tr><tr><td>抗生素（青黴素等）</td><td>殺死細菌或抑制細菌生長</td><td>對病毒沒有用（感冒大多是病毒）；要照醫囑吃完</td></tr><tr><td>磺胺類藥物</td><td>使細菌不能繁殖，再由白血球消滅</td><td>只對細菌有用</td></tr><tr><td>嗎啡類</td><td>很強的止痛</td><td>會成癮，只能由醫師管制使用</td></tr></table></div></section>''')
