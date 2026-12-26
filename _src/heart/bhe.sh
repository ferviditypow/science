cd /home/claude/build; python3 hrt_html.py >/dev/null || exit 1; cat hrt.p[1-9].js > heart.main.js
cp heart.main.js /tmp/keephe.js; cp heart.main.js /tmp/heck.mjs; node --check /tmp/heck.mjs 2>&1 | head -6
[ "$1" = ship ] || echo 'window.GA={B,HS,THREE,DRAW,UI,TICK,kick,ev:x=>eval(x),go:k=>document.querySelector(`#benchSeg button[data-v="${k}"]`).click()};' >> heart.main.js
echo 'B.start();' >> heart.main.js; python3 inlinem.py heart; cp /tmp/keephe.js heart.main.js
