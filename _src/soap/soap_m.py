exec(open('/home/claude/build/cm_html.py').read())
m=lambda p:f'<label class="tog"><input type="checkbox" id="{p}Lb" checked> 標示</label>'
open('/home/claude/build/soap_m.html','w').write(bflat('m2','c','C',m('c'),'做肥皂平面圖')+bsolid('m3','d','D',m('d'),'做肥皂立體圖'))
