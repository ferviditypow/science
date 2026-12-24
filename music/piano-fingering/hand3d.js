// 把現成的 3D 手（hand-model.js）擺到琴鍵上，從正上方看
// 長度單位是一個白鍵寬；x 往右、y 往鍵盤裡面（0 = 白鍵前緣）、z 朝觀眾。全部先當左手算，右手左右鏡射
// M：模型；mat：材質（gloss 亮面、glass 半透明、flat 切面、tex 貼圖）
window.makeHand = (M, mat = {}) => {
  const KEY = 0.0235;                                              // 真的白鍵寬 23.5 公釐，手就是真人的大小
  const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer;
  const id = Object.fromEntries(M.names.map((n, i) => [n, i]));
  // 3×3 矩陣用三個直行表示：[右, 上（手背）, 後]，跟骨架本身的軸一樣
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], len = a => Math.hypot(...a), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const apply = (R, v) => [0, 1, 2].map(i => R[0][i] * v[0] + R[1][i] * v[1] + R[2][i] * v[2]), mul = (A, B) => B.map(c => apply(A, c)), flip = R => [0, 1, 2].map(i => [R[0][i], R[1][i], R[2][i]]);
  const turn = (axis, a) => { const [x, y, z] = axis, c = Math.cos(a), s = Math.sin(a), t = 1 - c; return [[t * x * x + c, t * x * y + s * z, t * x * z - s * y], [t * x * y - s * z, t * y * y + c, t * y * z + s * x], [t * x * z + s * y, t * y * z - s * x, t * z * z + c]]; };
  const aim = (a, b) => { const u = cross(a, b), l = len(u), k = Math.atan2(l, dot(a, b)); return l < 1e-9 ? turn([1, 0, 0], 0) : turn(u.map(v => v / l), k); };   // 把方向 a 轉到 b 的最短旋轉
  const bind = M.joints.map(j => ({ p: j.slice(0, 3).map(v => v / KEY), R: [j.slice(3, 6), j.slice(6, 9), j.slice(9, 12)] }));
  const F = ['thumb', 'index-finger', 'middle-finger', 'ring-finger', 'pinky-finger'];
  const chain = F.map((n, j) => (j ? ['phalanx-proximal', 'phalanx-intermediate', 'phalanx-distal', 'tip'] : ['metacarpal', 'phalanx-proximal', 'phalanx-distal', 'tip']).map(q => id[`${n}-${q}`]));
  const bones = chain.map(c => [0, 1, 2].map(i => len(add(bind[c[i + 1]].p, bind[c[i]].p, -1)))), full = bones.map(b => b[0] + b[1] + b[2]);
  const wrist = bind[id.wrist].p, mid = bind[chain[2][0]].p, X = [1, 0, 0];
  // 手指彎曲 a 時，從第一節到指尖的向量（在第一節自己的座標裡）和各節的旋轉
  const curl = (j, a) => { const [r1, r2] = j ? [1, 0.62] : [0.7, 0.9]; const A = [turn(X, 0), turn(X, -a * r1), turn(X, -a * (r1 + r2))]; let p = [0, 0, 0]; const at = [p]; A.forEach((R, i) => { p = add(p, apply(R, [0, 0, -bones[j][i]])); at.push(p); }); return { A, at, tip: p }; };
  const bend = (j, d) => { let a = 0.03, b = 2.1; for (let i = 0; i < 22; i++) { const m = (a + b) / 2; if (len(curl(j, m).tip) > d) a = m; else b = m; } return a; };

  // 手掌：位置 (x, y)、水平轉 yaw、抬高 z，手腕略低
  const TILT = 0.06, PALM = 1.3;
  function palm(q) { const R = mul(turn([0, 0, 1], q.yaw), turn(X, TILT)); return { R, at: p => add(apply(R, add(p, mid, -1)), [q.x, q.y, PALM + q.up]) }; }
  const Z = 0.33;                                                  // 指尖骨頭離鍵面的高度
  // xs：五指的鍵（左手方向），dark：哪些在黑鍵上，deep：白鍵長度
  function solve(xs, dark, deep) {
    const lo = j => deep * (dark[j] ? 0.43 : j ? 0.08 : 0.06), hi = j => deep * (dark[j] ? 0.6 : j ? [0, 0.41, 0.45, 0.42, 0.36][j] : 0.27), want = [0.97, 0.95, 0.94, 0.95, 0.95];
    const nD = dark.filter(Boolean).length, cx = (xs[1] + xs[2] + xs[3] + xs[4]) / 4; let best = null;
    const trial = (x, y, yaw) => {
      const q = { x, y, yaw, up: nD ? 0.25 : 0 }, P = palm(q); let cost = (yaw / 0.35) ** 2 * 0.25 + y * y * 0.012; const ys = [];
      for (let j = 0; j < 5; j++) {
        const a = P.at(bind[chain[j][0]].p), dx = xs[j] - a[0], z = Z + (dark[j] ? 0.45 : 0), dz = z - a[2], flat = dx * dx + dz * dz, L = full[j];
        const ty = Math.max(lo(j), Math.min(hi(j), a[1] + Math.sqrt(Math.max(0.05, (L * want[j]) ** 2 - flat)))), r = Math.sqrt(flat + (ty - a[1]) ** 2) / L, side = Math.abs(Math.atan2(dx, Math.max(0.01, ty - a[1])) - yaw * -1);
        ys.push(ty); cost += (r - want[j]) ** 2 * 5 + Math.max(0, r - 0.995) ** 2 * 900 + (j ? side * side * 0.4 : 0) + (ty < a[1] ? 3 : 0);
      }
      if (!best || cost < best.cost) best = { ...q, cost, tips: xs.map((x, j) => ({ x, y: ys[j], z: Z + (dark[j] ? 0.45 : 0) })) };
    };
    for (let a = -8; a <= 8; a++) for (let b = 0; b <= 12; b++) for (let c = -3; c <= 3; c++) trial(cx + a * 0.25, -2.6 + b * 0.25, c * 0.12);
    const c0 = best; for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) for (let c = -1; c <= 1; c++) trial(c0.x + a * 0.08, c0.y + b * 0.08, c0.yaw + c * 0.05);
    return best;
  }
  const mix = (a, b, k, lift = 1) => { const l = (p, q) => p + (q - p) * k; return { x: l(a.x, b.x), y: l(a.y, b.y), yaw: l(a.yaw, b.yaw), up: l(a.up, b.up) + lift * 0.35 * Math.sin(Math.PI * k), tips: a.tips.map((t, j) => ({ x: l(t.x, b.tips[j].x), y: l(t.y, b.tips[j].y), z: l(t.z, b.tips[j].z) + lift * 0.3 * Math.sin(Math.PI * k) })) }; };

  // 每根骨頭相對於原始姿勢的旋轉和位置
  function pose(q) {
    const P = palm(q), out = bind.map(b => ({ R: P.R, p: P.at(b.p) }));
    chain.forEach((c, j) => {
      const root = out[c[0]].p, to = add([q.tips[j].x, q.tips[j].y, q.tips[j].z], root, -1), a = bend(j, Math.min(len(to), full[j] * 0.995)), k = curl(j, a);
      // 起始方向：四指朝著要按的鍵、關節朝上彎；拇指沿用模型自然的方向
      const l = Math.hypot(to[0], to[1]) || 1, h = [to[0] / l, to[1] / l], R0 = j ? [[h[1], -h[0], 0], [0, 0, 1], [-h[0], -h[1], 0]] : mul(P.R, bind[c[0]].R), v = apply(R0, k.tip), R = mul(aim(v, to), R0);
      c.forEach((n, i) => { const Q = mul(R, k.A[Math.min(i, 2)]); out[n] = { R: mul(Q, flip(bind[n].R)), p: add(root, apply(R, k.at[i])) }; });
    });
    return out;
  }

  // ── WebGL ──
  let gl, prog, loc, count;
  const canvas = document.createElement('canvas');
  // 手機切到別的 app 時，顯示卡資源可能被收回；回來後重新準備
  canvas.addEventListener('webglcontextlost', e => e.preventDefault()); canvas.addEventListener('webglcontextrestored', () => { gl = undefined; });
  function init() {
    if (gl !== undefined) return gl;
    gl = canvas.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: true }) || null; if (!gl) return null; if (gl.isContextLost()) { gl = undefined; return null; }
    if (mat.flat) gl.getExtension('OES_standard_derivatives');
    const N = M.joints.length, sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(x)); return x; };
    prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, `attribute vec2 uv;varying vec2 q;attribute vec3 pos,nor;attribute vec4 jnt,wgt;uniform vec4 B[${N * 3}];uniform vec4 view;uniform vec2 hand;varying vec3 n;varying vec3 p;
      vec3 go(float j,vec4 v){int i=int(j+.5)*3;return vec3(dot(B[i],v),dot(B[i+1],v),dot(B[i+2],v));}
      void main(){vec4 v=vec4(pos*hand.y,1.),m=vec4(nor,0.);vec4 w=wgt/dot(wgt,vec4(1.));
      p=go(jnt.x,v)*w.x+go(jnt.y,v)*w.y+go(jnt.z,v)*w.z+go(jnt.w,v)*w.w;n=go(jnt.x,m)*w.x+go(jnt.y,m)*w.y+go(jnt.z,m)*w.z+go(jnt.w,m)*w.w;
      q=uv;p.x*=hand.x;n.x*=hand.x;gl_Position=vec4(p.x*view.x+view.z,p.y*view.y+view.w,-p.z*.1,1.);}`));
    // 霧面材質：上方柔光、側面補光、邊緣稍深
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, `${mat.flat ? '#extension GL_OES_standard_derivatives:enable\n' : ''}precision ${mat.flat ? 'highp' : 'mediump'} float;varying vec3 n;varying vec3 p;varying vec2 q;uniform sampler2D tex;uniform vec3 lit,base,dim;
      void main(){vec3 m=normalize(${mat.flat ? 'cross(dFdx(p),dFdy(p))' : 'n'});${mat.flat ? 'if(m.z<0.)m=-m;' : ''}float d=dot(m,normalize(vec3(-.45,.5,.75)))*.5+.5,e=clamp(m.z,0.,1.);
      vec3 c=mix(dim,base,smoothstep(.25,.78,d));c=mix(c,lit,smoothstep(.72,1.,d)*.85);c=mix(dim*.82,c,smoothstep(0.,.55,e));c*=mix(.86,1.,smoothstep(-.1,1.7,p.z));float a=1.;
      ${mat.tex ? 'c*=texture2D(tex,q).rgb*2.4+.05;' : ''}${mat.gloss ? 'c+=vec3(.55)*pow(max(0.,dot(m,normalize(vec3(-.25,.3,.95)))),40.);' : ''}${mat.glass ? 'a=mix(.95,.28,smoothstep(.1,.85,e));c=mix(lit,base,e);' : ''}
      gl_FragColor=vec4(min(c,1.)*a,a);}`));
    gl.linkProgram(prog); gl.useProgram(prog);
    const at = (name, size, type, data, norm) => { const l = gl.getAttribLocation(prog, name); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, type, norm, 0, 0); };
    at('pos', 3, gl.FLOAT, Float32Array.from(new Int16Array(bytes(M.pos)))); at('nor', 3, gl.FLOAT, Float32Array.from(new Int8Array(bytes(M.nor))));
    at('jnt', 4, gl.FLOAT, Float32Array.from(new Uint8Array(bytes(M.jnt)))); at('wgt', 4, gl.FLOAT, Float32Array.from(new Uint8Array(bytes(M.wgt))));
    if (mat.tex) {
      at('uv', 2, gl.FLOAT, new Float32Array(bytes(M.uv))); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, mat.tex);
      gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    }
    const ix = new Uint16Array(bytes(M.idx)); count = ix.length; gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW);
    loc = Object.fromEntries(['B', 'view', 'hand', 'lit', 'base', 'dim'].map(k => [k, gl.getUniformLocation(prog, k)])); gl.enable(gl.DEPTH_TEST);
    return gl;
  }
  // 畫一隻手，回傳可以貼上去的畫布。box：畫布涵蓋的範圍（白鍵單位），px：一個白鍵幾個像素
  function render(q, right, box, px, colors) {
    if (!init() || gl.isContextLost()) return null;
    const W = Math.ceil((box.x1 - box.x0) * px), H = Math.ceil((box.y1 - box.y0) * px); if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const B = new Float32Array(bind.length * 12); pose(q).forEach(({ R, p }, i) => { const t = add(p, apply(R, bind[i].p), -1); for (let r = 0; r < 3; r++) B.set([R[0][r], R[1][r], R[2][r], t[r]], i * 12 + r * 4); });
    gl.uniform4fv(loc.B, B); const sx = 2 / (box.x1 - box.x0), sy = 2 / (box.y1 - box.y0); gl.uniform4f(loc.view, sx, sy, -1 - box.x0 * sx, -1 - box.y0 * sy); gl.uniform2f(loc.hand, right ? -1 : 1, M.scale / KEY);
    colors.forEach((c, i) => gl.uniform3f(loc[['lit', 'base', 'dim'][i]], ...[1, 3, 5].map(k => parseInt(c.slice(k, k + 2), 16) / 255)));
    gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0); return canvas;
  }
  return { ready: () => !!init(), solve, mix, render, full, pose, chain };
};
