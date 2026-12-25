// 窗外的迪拜：离线路径追踪渲染的全景（白天 / 落日 / 夜里三张），天空透明，露出后面实时算的天和太阳。
// 图没到之前先显示原来的三维城市；到了以后按日光滑杆的位置混合。
(function () {
  const SC = { day: 1.6, dusk: 1.4, night: 1.2 }, LON = { u18: [-112, 112], u23: [-112, 218] }, L0 = -72, L1 = 46, sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  window.HBT_PANO = function (T, renderer, group, city, small, changed) {
    const cap = renderer.capabilities, lo = small || cap.maxTextureSize < 8192, blank = new T.DataTexture(new Uint8Array(4), 1, 1); blank.needsUpdate = true;
    const U = { tN: { value: blank }, tS: { value: blank }, tD: { value: blank }, w: { value: new T.Vector3() }, kN: { value: new T.Vector3(1, 1, 1) }, kS: { value: new T.Vector3(1, 1, 1) }, kD: { value: new T.Vector3(1, 1, 1) } }, slot = { night: 'tN', dusk: 'tS', day: 'tD' }, comp = { night: 'x', dusk: 'y', day: 'z' }, tx = {}; let id = null, v = 1, mesh = null, idle = 0;
    const mat = new T.ShaderMaterial({ uniforms: U, side: T.DoubleSide, transparent: true, depthWrite: false, fog: false,
      vertexShader: 'varying vec2 vP; void main(){ vP = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform sampler2D tN, tS, tD; uniform vec3 w, kN, kS, kD; varying vec2 vP;
        vec3 L(vec3 c){ return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)); }
        void main(){ vec3 c = vec3(0.0); float a = 0.0; vec4 t;
          if (w.x > 0.0) { t = texture2D(tN, vP); c += L(t.rgb) * t.a * w.x * kN * ${SC.night.toFixed(1)}; a += t.a * w.x; }
          if (w.y > 0.0) { t = texture2D(tS, vP); c += L(t.rgb) * t.a * w.y * kS * ${SC.dusk.toFixed(1)}; a += t.a * w.y; }
          if (w.z > 0.0) { t = texture2D(tD, vP); c += L(t.rgb) * t.a * w.z * kD * ${SC.day.toFixed(1)}; a += t.a * w.z; }
          if (a < 0.003) discard; gl_FragColor = vec4(c / a, a);
          #include <tonemapping_fragment>
          #include <encodings_fragment>
        }` });
    function dome(lon) { // 方位角 0 = +z（窗外大海的方向），往 -x 为正；范围以外夹在边上
      const nx = 144, ny = 60, R = 14000, P = [], V = [], I = [], a0 = (lon[0] + lon[1]) / 2 - 180;
      for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const la = -90 + 180 * j / ny, az = a0 + 360 * i / nx, l = la * Math.PI / 180, z = az * Math.PI / 180; P.push(-Math.sin(z) * Math.cos(l) * R, Math.sin(l) * R + 1.6, Math.cos(z) * Math.cos(l) * R); V.push((az - lon[0]) / (lon[1] - lon[0]), 1 - (la - L0) / (L1 - L0)); }
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = j * (nx + 1) + i; I.push(k, k + 1, k + nx + 2, k, k + nx + 2, k + nx + 1); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(V, 2)); g.setIndex(I); return g;
    }
    const wt = () => { const n = sm(0.36, 0.72, v), u = sm(0.03, 0.27, v); return { night: (1 - u) * (1 - n), dusk: u * (1 - n), day: n }; }; // 和天空着色器同一套权重，地平线才接得上
    // 某个时段的图还没到：先拿已经到的那张调个颜色顶上，不闪回旧城市
    const ALT = { dusk: [['day', 0.62, 0.42, 0.32], ['night', 5, 3.4, 2.6]], night: [['dusk', 0.10, 0.10, 0.17], ['day', 0.05, 0.05, 0.09]], day: [['dusk', 1.3, 1.6, 2.2]] }, tint = { night: 'kN', dusk: 'kS', day: 'kD' };
    function sync() {
      if (!id) return; const w = wt(); let ok = true; Object.keys(w).forEach(k => { let t = tx[id + k], c = [k, 1, 1, 1], m = 1; if (w[k] > 0.002 && !(t && t.ok)) { load(id, k); c = ALT[k].find(a => tx[id + a[0]] && tx[id + a[0]].ok); if (c) { t = tx[id + c[0]]; m = SC[c[0]] / SC[k]; } else ok = false; } U[slot[k]].value = t && t.ok ? t.t : blank; if (c) U[tint[k]].value.set(c[1] * m, c[2] * m, c[3] * m); U.w.value[comp[k]] = w[k] > 0.002 ? w[k] : 0; });
      if (mesh.visible !== ok) { mesh.visible = ok; city.visible = !ok; changed(); }
    }
    function load(u, k) {
      const key = u + k; if (tx[key]) return; const o = tx[key] = { ok: false }, src = 'city/' + u + '-' + k + (lo ? '-s' : '') + '.webp';
      const done = im => { const t = new T.Texture(im); t.flipY = false; t.wrapS = t.wrapT = T.ClampToEdgeWrapping; t.generateMipmaps = cap.isWebGL2; t.minFilter = cap.isWebGL2 ? T.LinearMipmapLinearFilter : T.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; try { renderer.initTexture(t); } catch (e) { } o.t = t; o.ok = true; if (im.close) im.close(); if (u === id) { sync(); changed(); } };
      const plain = () => { const im = new Image(); im.onload = () => done(im); im.onerror = () => { o.bad = true; }; im.src = src; };
      if (window.fetch && window.createImageBitmap && location.protocol !== 'file:') fetch(src).then(r => { if (!r.ok) throw 0; return r.blob(); }).then(b => createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' })).then(done).catch(plain); else plain();
    }
    return {
      U, tx, get on() { return !!(mesh && mesh.visible); },
      unit: function (u) { if (!LON[u]) u = 'u18'; if (u === id) return; Object.keys(tx).forEach(k => { if (k.indexOf(u) !== 0 && tx[k].ok) { tx[k].t.dispose(); delete tx[k]; } }); id = u; if (mesh) { group.remove(mesh); mesh.geometry.dispose(); } mesh = new T.Mesh(dome(LON[u]), mat); mesh.frustumCulled = false; mesh.renderOrder = -20; mesh.visible = false; mesh.raycast = () => { }; city.visible = true; group.add(mesh); sync(); clearTimeout(idle); idle = setTimeout(() => { ['day', 'dusk', 'night'].forEach((k, i) => setTimeout(() => { if (id === u) load(u, k); }, i * 2500)); }, lo ? 9000 : 6000); },
      day: function (x) { v = x; sync(); }
    };
  };
})();
