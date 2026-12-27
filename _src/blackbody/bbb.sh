cd /home/claude/build; python3 bbd_html.py >/dev/null || exit 1; cat bbd.p1.js bbd.c2.js bbd.p2.js > blackbody.main.js
cp blackbody.main.js /tmp/keepbb.js; cp blackbody.main.js /tmp/bbck.mjs; node --check /tmp/bbck.mjs 2>&1 | head -6
[ "$1" = ship ] || echo 'window.GA={ev:x=>eval(x)};' >> blackbody.main.js
echo 'B.start();' >> blackbody.main.js; python3 inlinem.py blackbody; cp /tmp/keepbb.js blackbody.main.js
