exec(open('/home/claude/build/cm_html.py').read())
mid=lambda p:f'''<span class="tlabel">清潔劑</span>{seg(p+'K',[('soap','肥皂'),('det','合成清潔劑')])}<span class="tlabel">水</span>{seg(p+'W',[('soft','軟水'),('hard','硬水（有 Ca²⁺）')])}<label class="tog"><input type="checkbox" id="{p}Lb" checked> 標示</label>'''
import os
mk=open('/home/claude/build/soap_m.html').read() if os.path.exists('/home/claude/build/soap_m.html') else '<section class="bench" id="b-m2" hidden></section><section class="bench" id="b-m3" hidden></section>'
page('soap','肥皂與清潔劑：去汙原理、硬水、製造肥皂（平面版與 3D 版）','親油端插進油汙、搓洗後捲起來變成小油滴、互相排斥散在水中；硬水裡肥皂變成皂垢；油脂加氫氧化鈉做出肥皂。','肥皂與清潔劑','按「下一步」，看一塊油汙怎麼從布上被拉下來。',
 [('w2','去汙　平面版'),('w3','去汙　3D 版'),('m2','做肥皂　平面版'),('m3','做肥皂　3D 版')],
 bflat('w2','a','A',mid('a'),'肥皂去汙平面圖',True)+bsolid('w3','b','B',mid('b'),'肥皂去汙立體圖')+mk,
 '''<section class="panel box wide"><h3>肥皂和合成清潔劑比一比</h3><div class="tbw"><table class="tb"><tr><th></th><th>肥皂</th><th>合成清潔劑</th></tr><tr><td>成分</td><td>脂肪酸鈉，例如硬脂酸鈉</td><td>例如直鏈苯磺酸鈉</td></tr><tr><td>原料</td><td>動植物油脂 ＋ 氫氧化鈉</td><td>石油化學製品</td></tr><tr><td>親水端</td><td>–COO⁻</td><td>–SO₃⁻</td></tr><tr><td>在硬水裡</td><td>和 Ca²⁺、Mg²⁺ 生成皂垢，去汙力變差</td><td>不會生成沉澱，仍然有效</td></tr><tr><td>微生物分解</td><td>容易</td><td>直鏈的可以分解；支鏈的很難分解，會汙染河川</td></tr></table></div></section>''')
