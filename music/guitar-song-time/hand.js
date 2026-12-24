// 半透明的左手：現成的 3D 手（hand-model.js）擺到指板上。
// 座標用公釐：x 往琴身、y 從 1 弦往 6 弦、z 朝觀眾（0 = 弦的高度）。手從 1 弦那側繞過琴頸，手掌和拇指在後面。
globalThis.makeFretHand = M => {
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], len = a => Math.hypot(...a), unit = a => a.map(v => v / (len(a) || 1));
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  // 3×3 矩陣用三個直行表示
  const apply = (R, v) => [0, 1, 2].map(i => R[0][i] * v[0] + R[1][i] * v[1] + R[2][i] * v[2]), mul = (A, B) => B.map(c => apply(A, c)), flip = R => [0, 1, 2].map(i => [R[0][i], R[1][i], R[2][i]]);
  const turn = (axis, a) => { const [x, y, z] = axis, c = Math.cos(a), s = Math.sin(a), t = 1 - c; return [[t * x * x + c, t * x * y + s * z, t * x * z - s * y], [t * x * y - s * z, t * y * y + c, t * y * z + s * x], [t * x * z + s * y, t * y * z - s * x, t * z * z + c]]; };
  const aim = (a, b) => { const u = cross(a, b), l = len(u); return l < 1e-9 ? turn([1, 0, 0], 0) : turn(u.map(v => v / l), Math.atan2(l, dot(a, b))); };
  const X = [1, 0, 0], id = Object.fromEntries(M.names.map((n, i) => [n, i]));
  // 模型是左手、手指朝 +y、拇指在 +x。指板座標的 x 和它相反，所以骨架都在模型座標裡算，最後畫的時候 x 變號
  const bind = M.joints.map(j => ({ p: j.slice(0, 3).map(v => v * 1000), R: [j.slice(3, 6), j.slice(6, 9), j.slice(9, 12)] }));
  const chain = ['thumb', 'index-finger', 'middle-finger', 'ring-finger', 'pinky-finger'].map((n, j) => (j ? ['phalanx-proximal', 'phalanx-intermediate', 'phalanx-distal', 'tip'] : ['metacarpal', 'phalanx-proximal', 'phalanx-distal', 'tip']).map(q => id[`${n}-${q}`]));
  const bones = chain.map(c => [0, 1, 2].map(i => len(add(bind[c[i + 1]].p, bind[c[i]].p, -1)))), full = bones.map(b => b[0] + b[1] + b[2]);
  const mid = bind[chain[2][0]].p;
  const curl = (j, a) => { const A = [turn(X, 0), turn(X, -a), turn(X, -a * 1.62)]; let p = [0, 0, 0]; const at = [p]; A.forEach((R, i) => { p = add(p, apply(R, [0, 0, -bones[j][i]])); at.push(p); }); return { A, at, tip: p }; };
  const bend = (j, d) => { let a = 0.03, b = 2.05; for (let i = 0; i < 20; i++) { const m = (a + b) / 2; if (len(curl(j, m).tip) > d) a = m; else b = m; } return a; };

  // 手掌：中指根部的位置 (x, y, z)、水平轉 yaw、手腕往琴頸後面低下去 pitch
  const palm = q => { const R = mul(turn([0, 0, 1], q.yaw), turn(X, q.pitch)); return { R, at: p => add(apply(R, add(p, mid, -1)), [-q.x, q.y, q.z]) }; };
  const root = (q, j) => { const p = palm(q).at(bind[chain[j][0]].p); return [-p[0], p[1], p[2]]; };

  // 一個手掌位置放不放得到這些點。T：[{j, x, y, z, flat}]，回傳 cost 和最勉強的程度 worst
  function rate(q, T, edge) {
    const P = palm(q); let cost = ((q.y - edge + 14) / 16) ** 2 * 0.12 + ((q.z - 2) / 12) ** 2 * 0.1 + (q.yaw / 0.3) ** 2 * 0.12 + ((q.pitch - 0.75) / 0.4) ** 2 * 0.1, worst = 0;
    for (let j = 1; j < 5; j++) { const a = P.at(bind[chain[j][0]].p); cost += Math.max(0, a[1] - (edge - 5)) ** 2 * 0.02; }
    for (const t of T) {
      const a = P.at(bind[chain[t.j][0]].p), v = [-t.x - a[0], t.y - a[1], t.z - a[2]];
      if (!t.j) { const r = len(add(v, [0, bones[0][2] * 0.8, -bones[0][2] * 0.6])) / (bones[0][0] + bones[0][1]); cost += Math.max(0, r - 0.97) ** 2 * 2; continue; }
      const r = len(v) / full[t.j], side = Math.atan2(-v[0], Math.max(6, v[1])) - q.yaw, want = t.flat ? 0.9 : 0.7;
      cost += (r - want) ** 2 * 3 + Math.max(0, r - 0.95) ** 2 * 400 + Math.max(0, 0.52 - r) ** 2 * 40 + side * side * 0.5 + Math.max(0, Math.abs(side) - 0.42) ** 2 * 12 + Math.max(0, 14 - v[1]) ** 2 * 0.01;
      worst = Math.max(worst, (r - 0.95) * 10, (Math.abs(side) - 0.5) * 2.5, (10 - v[1]) / 12, (0.36 - r) * 5);
    }
    return { cost, worst };
  }
  function solve(T, edge, near) {
    const f = T.filter(t => t.j), cx = f.length ? f.reduce((s, t) => s + t.x - [0, -21, 0, 20, 37][t.j], 0) / f.length : near ? near.x : 40;
    let best = null; const tryQ = q => { const r = rate(q, T, edge); if (near) r.cost += Math.abs(q.x - near.x) * 0.0015; if (!best || r.cost < best.cost) { best = { ...q, ...r }; return true; } };
    for (const dx of [-14, 0, 14]) for (const y of [-20, -4, 12]) tryQ({ x: cx + dx, y: edge + y - 6, z: 2, yaw: 0, pitch: 0.75 });
    for (let st = 1; st > 0.06; st *= 0.55) for (let n = 0; n < 8; n++) { let ok = false; for (const [k, d] of [['x', 9], ['y', 9], ['z', 7], ['yaw', 0.14], ['pitch', 0.18]]) for (const s of [-1, 1]) { const v = { x: best.x, y: best.y, z: best.z, yaw: best.yaw, pitch: best.pitch }; v[k] += s * d * st; if (v.z < -14 || v.z > 24 || Math.abs(v.yaw) > 0.5 || v.pitch < 0.3 || v.pitch > 1.25) continue; ok = tryQ(v) || ok; } if (!ok) break; }
    return best;
  }

  // 每根骨頭相對於原始姿勢的旋轉和位置。tips：四指指尖（指板座標）；thumb：0 = 在琴頸後面，1 = 扣在 6 弦上
  function pose(q, tips, thumb) {
    const P = palm(q), out = bind.map(b => ({ R: P.R, p: P.at(b.p) }));
    chain.forEach((c, j) => {
      const base = out[c[0]].p;
      if (!j) {
        const [, l2, l3] = bones[0], l1 = bones[0][0], T = [-thumb.x, thumb.y, thumb.z], dir = unit([0, thumb.dir[0], thumb.dir[1]]);
        let D = add(T, dir, -l3), v = add(D, base, -1), d = len(v); const max = (l1 + l2) * 0.985, far = d > max; if (far) d = max;   // 指尖要準，差的一點藏在琴頸後面
        const u = unit(v), ca = Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))), pole = [0.5, 0, -1], w = unit(add(pole, u, -dot(pole, u))), K = add(add(base, u, l1 * ca), w, l1 * Math.sqrt(1 - ca * ca)), at = [base, K, D, add(D, dir, l3)];
        if (far || thumb.k > 0) { const o = thumb.k; at[1] = add(D, unit([u[0] * (1 - 0.6 * o), u[1] * (1 - 0.4 * o), 0.7 + 0.7 * o]), -l2); }   // 看得到的兩節保持原長，只有藏在琴頸後面的掌根那節會補長度
        c.forEach((n, i) => { const s = Math.min(i, 2), from = apply(P.R, unit(add(bind[c[s + 1]].p, bind[c[s]].p, -1))), to = unit(add(at[s + 1], at[s], -1)); out[n] = { R: mul(turn(to, 1.2 * (1 - thumb.k)), mul(aim(from, to), P.R)), p: at[i] }; });
        return;
      }
      const t = tips[j], to = add([-t.x, t.y, t.z], base, -1), k = curl(j, bend(j, Math.min(len(to), full[j] * 0.995)));
      const l = Math.hypot(to[0], to[1]) || 1, h = [to[0] / l, to[1] / l], R0 = [[h[1], -h[0], 0], [0, 0, 1], [-h[0], -h[1], 0]], R = mul(aim(apply(R0, k.tip), to), R0);
      c.forEach((n, i) => { out[n] = { R: mul(mul(R, k.A[Math.min(i, 2)]), flip(bind[n].R)), p: add(base, apply(R, k.at[i])) }; });
    });
    return out;
  }

  // ── WebGL ──
  let gl, loc, count;
  const canvas = document.createElement('canvas'), bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer;
  canvas.addEventListener('webglcontextlost', e => e.preventDefault()); canvas.addEventListener('webglcontextrestored', () => { gl = undefined; });   // 手機切回來時重建
  function init() {
    if (gl !== undefined) return gl;
    gl = canvas.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: true }) || null; if (!gl) return null;
    const prog = gl.createProgram(), sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(x)); gl.attachShader(prog, x); };
    sh(gl.VERTEX_SHADER, `attribute vec3 pos,nor;attribute vec4 jnt,wgt;uniform vec4 B[${bind.length * 3}];uniform vec4 view;uniform float size;varying vec3 n;varying vec3 p;
      vec3 go(float j,vec4 v){int i=int(j+.5)*3;return vec3(dot(B[i],v),dot(B[i+1],v),dot(B[i+2],v));}
      void main(){vec4 v=vec4(pos*size,1.),m=vec4(nor,0.);vec4 w=wgt/dot(wgt,vec4(1.));
      p=go(jnt.x,v)*w.x+go(jnt.y,v)*w.y+go(jnt.z,v)*w.z+go(jnt.w,v)*w.w;n=go(jnt.x,m)*w.x+go(jnt.y,m)*w.y+go(jnt.z,m)*w.z+go(jnt.w,m)*w.w;
      p.x*=-1.;n.x*=-1.;gl_Position=vec4(p.x*view.x+view.z,p.y*view.y+view.w,-p.z*.004,1.);}`);
    // 琴頸擋住的部分不畫；邊緣亮、中間透
    sh(gl.FRAGMENT_SHADER, `precision mediump float;varying vec3 n;varying vec3 p;uniform vec3 lit,base;uniform vec3 neck;
      void main(){if(p.z<neck.z&&p.y>neck.x&&p.y<neck.y)discard;vec3 m=normalize(n);float e=clamp(m.z,0.,1.),deep=smoothstep(-46.,-8.,p.z);
      float a=mix(.92,.3,smoothstep(.1,.85,e))*deep;vec3 c=mix(lit,base,e);c+=vec3(.16)*pow(max(0.,dot(m,normalize(vec3(-.3,-.45,.85)))),14.);
      gl_FragColor=vec4(min(c,1.)*a,a);}`);
    gl.linkProgram(prog); gl.useProgram(prog);
    const at = (name, size, data) => { const l = gl.getAttribLocation(prog, name); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, Float32Array.from(data), gl.STATIC_DRAW); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, gl.FLOAT, false, 0, 0); };
    at('pos', 3, new Int16Array(bytes(M.pos))); at('nor', 3, new Int8Array(bytes(M.nor))); at('jnt', 4, new Uint8Array(bytes(M.jnt))); at('wgt', 4, new Uint8Array(bytes(M.wgt)));
    const ix = new Uint16Array(bytes(M.idx)); count = ix.length; gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW);
    loc = Object.fromEntries(['B', 'view', 'size', 'lit', 'base', 'neck'].map(k => [k, gl.getUniformLocation(prog, k)])); gl.enable(gl.DEPTH_TEST);
    return gl;
  }
  // v：{w, h 像素, s 每公釐幾像素, ox, oy 原點在畫布的位置, neck: [y0, y1, z]}
  function render(bonesAt, v) {
    if (!init()) return null;
    if (canvas.width !== v.w || canvas.height !== v.h) { canvas.width = v.w; canvas.height = v.h; }
    gl.viewport(0, 0, v.w, v.h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const B = new Float32Array(bind.length * 12); bonesAt.forEach(({ R, p }, i) => { const t = add(p, apply(R, bind[i].p), -1); for (let r = 0; r < 3; r++) B.set([R[0][r], R[1][r], R[2][r], t[r]], i * 12 + r * 4); });
    gl.uniform4fv(loc.B, B); gl.uniform4f(loc.view, 2 * v.s / v.w, -2 * v.s / v.h, 2 * v.ox / v.w - 1, 1 - 2 * v.oy / v.h);
    gl.uniform1f(loc.size, M.scale * 1000); gl.uniform3f(loc.neck, ...v.neck); gl.uniform3f(loc.lit, 0.9, 0.97, 1); gl.uniform3f(loc.base, 0.5, 0.72, 0.86);
    gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0); return canvas;
  }
  return { ready: () => !!init(), solve, rate, pose, root, render, full, chain };
};
