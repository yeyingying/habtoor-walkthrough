/* 家具库：按所选效果图建的程序化 3D 模型。尺寸为按效果图估算的近似值，单位米。
   约定：模型正面朝 +z，宽沿 x，落地 y=0，中心在原点。 */
(function (root) {
  var PI = Math.PI;
  var T; // THREE，首次 build 时取
  var texC = {}, matC = {}, PERF = root.HBT_PERF = root.HBT_PERF || {}; PERF.sdf = 0; PERF.sdfN = 0; PERF.tex = 0; PERF.texN = 0;

  function rng(seed) { var a = seed >>> 0; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  function canvas(size, draw) { var c = document.createElement('canvas'); c.width = c.height = size; draw(c.getContext('2d'), size); return c; }
  function tex(key, make, rep, srgb) {
    if (texC[key]) return texC[key];
    var pt = performance.now(), cvs = make(); PERF.tex += performance.now() - pt; PERF.texN++;
    var t = new T.CanvasTexture(cvs);
    t.wrapS = t.wrapT = T.RepeatWrapping; if (rep) t.repeat.set(rep, rep);
    if (srgb !== false) t.encoding = T.sRGBEncoding;
    t.anisotropy = 4;
    return (texC[key] = t);
  }
  function noiseTex() {
    return tex('noise', function () {
      return canvas(256, function (g, s) {
        var r = rng(7), id = g.createImageData(s, s);
        for (var i = 0; i < s * s; i++) { var v = 110 + r() * 120; id.data[i * 4] = id.data[i * 4 + 1] = id.data[i * 4 + 2] = v; id.data[i * 4 + 3] = 255; }
        g.putImageData(id, 0, 0);
        for (var k = 0; k < 900; k++) { g.fillStyle = 'rgba(' + (r() > .5 ? '255,255,255' : '0,0,0') + ',' + (0.1 + r() * 0.2) + ')'; g.beginPath(); g.arc(r() * s, r() * s, 1 + r() * 2.5, 0, 6.3); g.fill(); }
      });
    }, 5, false);
  }
  function veinTex(key, base, veins, seed, n) {
    return tex(key, function () {
      return canvas(512, function (g, s) {
        var r = rng(seed); g.fillStyle = base; g.fillRect(0, 0, s, s);
        for (var b = 0; b < 26; b++) { g.fillStyle = 'rgba(' + (r() > .5 ? '255,255,255' : '120,100,80') + ',' + (0.03 + r() * 0.05) + ')'; g.beginPath(); g.ellipse(r() * s, r() * s, 40 + r() * 120, 20 + r() * 70, r() * 3, 0, 6.3); g.fill(); }
        for (var i = 0; i < n; i++) {
          var x = r() * s, y = r() * s, a = r() * 6.3;
          g.strokeStyle = veins[i % veins.length]; g.lineWidth = 0.6 + r() * r() * 5; g.globalAlpha = 0.25 + r() * 0.6;
          g.beginPath(); g.moveTo(x, y);
          for (var k = 0; k < 14; k++) { a += (r() - 0.5) * 1.1; x += Math.cos(a) * 34; y += Math.sin(a) * 34; g.lineTo(x, y); }
          g.stroke();
        }
        g.globalAlpha = 1;
      });
    }, 1);
  }
  function woodTex(key, base, dark, seed) {
    return tex(key, function () {
      return canvas(512, function (g, s) {
        var r = rng(seed); g.fillStyle = base; g.fillRect(0, 0, s, s);
        for (var i = 0; i < 150; i++) {
          var y = r() * s, amp = 2 + r() * 6, ph = r() * 6;
          g.strokeStyle = dark; g.globalAlpha = 0.05 + r() * 0.16; g.lineWidth = 0.6 + r() * 2.2;
          g.beginPath(); for (var x = 0; x <= s; x += 16) g.lineTo(x, y + Math.sin(x / 90 + ph) * amp); g.stroke();
        }
        g.globalAlpha = 1;
      });
    }, 1);
  }
  function tileTex() {
    return tex('tile', function () {
      return canvas(512, function (g, s) {
        var r = rng(21); g.fillStyle = '#d6c6b0'; g.fillRect(0, 0, s, s); for (var v = 0; v < 9; v++) { g.strokeStyle = 'rgba(150,120,90,' + (0.08 + r() * 0.1) + ')'; g.lineWidth = 1 + r() * 2.5; g.beginPath(); var vx = r() * s, vy = r() * s, va = r() * 6.3; g.moveTo(vx, vy); for (var q = 0; q < 10; q++) { va += (r() - 0.5) * 0.9; vx += Math.cos(va) * 60; vy += Math.sin(va) * 60; g.lineTo(vx, vy); } g.stroke(); }
        for (var b = 0; b < 60; b++) { g.fillStyle = 'rgba(' + (r() > .5 ? '255,250,240' : '150,128,104') + ',' + (0.03 + r() * 0.05) + ')'; g.beginPath(); g.ellipse(r() * s, r() * s, 30 + r() * 140, 8 + r() * 40, r() * 0.6, 0, 6.3); g.fill(); }
        g.strokeStyle = 'rgba(120,104,86,0.55)'; g.lineWidth = 2; g.strokeRect(0, 0, s, s); g.beginPath(); g.moveTo(0, s / 2); g.lineTo(s, s / 2); g.stroke();
      });
    }, 1);
  }
  function deckTex() {
    return tex('deck', function () {
      return canvas(256, function (g, s) {
        var r = rng(5); g.fillStyle = '#b9ab99'; g.fillRect(0, 0, s, s);
        for (var i = 0; i < 700; i++) { g.fillStyle = 'rgba(' + (r() > .5 ? '255,255,255' : '60,50,40') + ',0.07)'; g.fillRect(r() * s, r() * s, 2 + r() * 5, 2 + r() * 5); }
        g.strokeStyle = 'rgba(90,80,70,0.5)'; g.lineWidth = 2; g.strokeRect(0, 0, s, s);
      });
    }, 1);
  }

  function lin(c) { return new T.Color(c).convertSRGBToLinear(); }
  function hex3(h) { h = h.replace('#', ''); return [parseInt(h.substr(0, 2), 16), parseInt(h.substr(2, 2), 16), parseInt(h.substr(4, 2), 16)]; }
  function woodTex2(key, base, dark, seed) {
    if (texC[key]) return texC[key];
    var t = woodTexP(key, base, dark, seed), cv = t.image, im = new Image();
    im.onload = function () {
      var s = cv.width, g = cv.getContext('2d'), tmp = document.createElement('canvas'); tmp.width = tmp.height = s; var tg = tmp.getContext('2d'); tg.drawImage(im, 0, 0, s, s);
      var src = tg.getImageData(0, 0, s, s).data, dst = g.getImageData(0, 0, s, s), d = dst.data, a = hex3(base), b = hex3(dark), i, v, k;
      for (i = 0; i < s * s; i++) { v = src[i * 4] / 255; for (k = 0; k < 3; k++) d[i * 4 + k] = Math.min(255, b[k] + (a[k] * 1.12 - b[k]) * Math.pow(v, 0.72)); }
      g.putImageData(dst, 0, 0); t.needsUpdate = true;
    };
    im.src = 'tex/grain-wood.webp'; return t;
  }
  function woodTexP(key, base, dark, seed) { // 木纹：色带、随长度起伏的纹理线、山纹、导管孔
    return tex(key, function () { return canvas(1024, function (g, s) { var r = rng(seed), i, x, k; g.fillStyle = base; g.fillRect(0, 0, s, s);
      for (i = 0; i < 16; i++) { g.fillStyle = r() > 0.5 ? dark : '#fff3df'; g.globalAlpha = 0.04 + r() * 0.07; g.fillRect(0, r() * s, s, 20 + r() * 130); }
      g.strokeStyle = dark;
      for (i = 0; i < 560; i++) { var y0 = r() * s, amp = 2 + r() * 11, ph = r() * 6.3, fr = 1 + Math.floor(r() * 3); g.globalAlpha = 0.05 + r() * 0.17; g.lineWidth = 0.6 + r() * 1.7; g.beginPath(); for (x = 0; x <= s; x += 16) { var yy = y0 + Math.sin(x / s * 6.2832 * fr + ph) * amp; if (x) g.lineTo(x, yy); else g.moveTo(x, yy); } g.stroke(); }
      for (i = 0; i < 5; i++) { var cx = r() * s, cy = r() * s; for (k = 1; k < 9; k++) { g.globalAlpha = 0.05 + r() * 0.09; g.lineWidth = 1 + r() * 1.6; g.beginPath(); g.ellipse(cx, cy, k * (44 + r() * 12), k * (7 + r() * 2), 0, 0, 6.3); g.stroke(); } }
      g.fillStyle = dark; for (i = 0; i < 2800; i++) { g.globalAlpha = 0.1 + r() * 0.22; g.fillRect(r() * s, r() * s, 3 + r() * 10, 1); } g.globalAlpha = 1; }); });
  }
  function stoneTex(key, base, veins, seed, n, kind) { // 石纹：云状底色 + 分叉的主脉与细裂；洞石是横向层理 + 孔洞
    return tex(key, function () { return canvas(1024, function (g, s) { var r = rng(seed), i, k; g.fillStyle = base; g.fillRect(0, 0, s, s);
      for (i = 0; i < 70; i++) { var cx = r() * s, cy = r() * s, rad = 60 + r() * 220, gr = g.createRadialGradient(cx, cy, 0, cx, cy, rad); g.globalAlpha = 0.04 + r() * 0.07; gr.addColorStop(0, veins[i % veins.length]); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(cx - rad, cy - rad, rad * 2, rad * 2); }
      if (kind === 'trav') {
        for (i = 0; i < 230; i++) { var y0 = r() * s, amp = 1 + r() * 5, ph = r() * 6.3; g.strokeStyle = veins[i % veins.length]; g.globalAlpha = 0.07 + r() * 0.16; g.lineWidth = 0.8 + r() * 3; g.beginPath(); for (k = 0; k <= s; k += 20) { var yy = y0 + Math.sin(k / s * 6.2832 * (1 + Math.floor(r() * 2)) + ph) * amp; if (k) g.lineTo(k, yy); else g.moveTo(k, yy); } g.stroke(); }
        g.fillStyle = typeof n === 'string' ? n : '#a98f6c'; for (i = 0; i < 1100; i++) { g.globalAlpha = 0.18 + r() * 0.35; g.beginPath(); g.ellipse(r() * s, r() * s, 1.5 + r() * 6, 0.8 + r() * 1.6, 0, 0, 6.3); g.fill(); }
      } else {
        var vein = function (x, y, a, w, len, col) { var pts = [[x, y]], j; for (j = 0; j < len; j++) { a += (r() - 0.5) * 0.7; x += Math.cos(a) * (14 + r() * 14); y += Math.sin(a) * (14 + r() * 14); pts.push([x, y]); if (w > 1.2 && r() < 0.07) vein(x, y, a + (r() - 0.5) * 1.6, w * 0.45, 8 + r() * 14, col); }
          [[w * 6, 0.05], [w * 2.2, 0.13], [w, 0.55]].forEach(function (p) { g.strokeStyle = col; g.globalAlpha = p[1]; g.lineWidth = p[0]; g.lineJoin = 'round'; g.beginPath(); pts.forEach(function (q, m) { if (m) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); }); g.stroke(); }); };
        for (i = 0; i < n; i++) vein(r() * s, r() * s, r() * 6.3, 1.2 + r() * 3.2, 30 + r() * 50, veins[i % veins.length]);
        for (i = 0; i < n * 5; i++) vein(r() * s, r() * s, r() * 6.3, 0.5 + r() * 0.5, 6 + r() * 14, veins[i % veins.length]);
      } g.globalAlpha = 1; }); });
  }
  // ---- 照片贴图与织物纹理 ----
  var photoC = {};
  // 实拍材质贴图：木纹、皮面、织物都是真实材料的照片（灰度），颜色由各件家具自己的色号去染
  var imgC = {}, gate = root.HBT_GATE = root.HBT_GATE || (function () { var g = {}; g.p = new Promise(function (ok) { g.open = ok; }); setTimeout(g.open, 60000); return g; })();
  function imgTex(url, rep, linear) {
    var k = url + '|' + (rep || 1); if (photoC[k]) return photoC[k];
    // 图片到之前先垫一个 1×1 的底色（颜色图垫白、法线图垫平），不会闪黑
    var ph = document.createElement('canvas'); ph.width = ph.height = 1; var pg = ph.getContext('2d'); pg.fillStyle = linear ? 'rgb(128,128,255)' : '#e6e6e6'; pg.fillRect(0, 0, 1, 1);
    var t = new T.Texture(ph); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep || 1, rep || 1); if (!linear) t.encoding = T.sRGBEncoding; t.anisotropy = 16; t.needsUpdate = true;
    var e = imgC[url] || (imgC[url] = { im: new Image(), ts: [], ok: 0 }); if (e.ok) { t.image = e.im; } else { e.ts.push(t); if (!e.im.src) { e.im.onload = function () { e.ok = 1; e.ts.forEach(function (x) { x.image = e.im; x.needsUpdate = true; }); e.ts = []; if (root.HBT_ONTEX) root.HBT_ONTEX(); }; if (/-n\.jpg$/.test(url)) { if (!e.w) { e.w = 1; gate.p.then(function () { e.im.src = url; }); } } else e.im.src = url; } }
    return (photoC[k] = t);
  }
  function photoTex(url, mirror) { if (photoC[url]) return photoC[url]; var t = new T.TextureLoader().load(url); t.encoding = T.sRGBEncoding; t.anisotropy = 8; if (mirror) { t.wrapS = t.wrapT = T.MirroredRepeatWrapping; } return (photoC[url] = t); }
  var boucleT = null, weaveT = null;
  function boucleTex() { // 圈绒：一粒粒毛圈，缝隙偏暗
    if (boucleT) return boucleT; var s = 512, c = document.createElement('canvas'); c.width = c.height = s; var g = c.getContext('2d'), r = rng(77), i, k;
    g.fillStyle = '#cac3b8'; g.fillRect(0, 0, s, s);
    for (i = 0; i < 3400; i++) { var x = r() * s, y = r() * s, rad = 5 + r() * 6, sh = 232 + Math.floor(r() * 23);
      for (k = 0; k < 4; k++) { var px = x + (k & 1 ? (x < s / 2 ? s : -s) : 0), py = y + (k & 2 ? (y < s / 2 ? s : -s) : 0); if (px < -12 || px > s + 12 || py < -12 || py > s + 12) continue;
        var gr = g.createRadialGradient(px - rad * 0.25, py - rad * 0.25, 0.5, px, py, rad); gr.addColorStop(0, 'rgba(' + sh + ',' + sh + ',' + (sh - 3) + ',1)'); gr.addColorStop(0.7, 'rgba(' + (sh - 20) + ',' + (sh - 22) + ',' + (sh - 26) + ',0.95)'); gr.addColorStop(1, 'rgba(176,169,159,0)'); g.fillStyle = gr; g.beginPath(); g.arc(px, py, rad, 0, 6.3); g.fill(); } }
    boucleT = new T.CanvasTexture(c); boucleT.wrapS = boucleT.wrapT = T.RepeatWrapping; boucleT.repeat.set(5, 5); boucleT.encoding = T.sRGBEncoding; boucleT.anisotropy = 8; return boucleT;
  }
  function weaveTex() { // 平纹织物：经纬线
    if (weaveT) return weaveT; var s = 256, c = document.createElement('canvas'); c.width = c.height = s; var g = c.getContext('2d'), r = rng(31), i;
    g.fillStyle = '#ece8e1'; g.fillRect(0, 0, s, s);
    for (i = 0; i < s; i += 4) { var v = 215 + Math.floor(r() * 36); g.fillStyle = 'rgba(' + v + ',' + v + ',' + (v - 4) + ',0.85)'; g.fillRect(0, i, s, 3); g.fillStyle = 'rgba(150,142,130,0.35)'; g.fillRect(0, i + 3, s, 1); }
    for (i = 0; i < s; i += 4) { var w = 222 + Math.floor(r() * 30); g.fillStyle = 'rgba(' + w + ',' + w + ',' + (w - 4) + ',0.45)'; g.fillRect(i, 0, 2, s); g.fillStyle = 'rgba(140,132,120,0.22)'; g.fillRect(i + 3, 0, 1, s); }
    weaveT = new T.CanvasTexture(c); weaveT.wrapS = weaveT.wrapT = T.RepeatWrapping; weaveT.repeat.set(9, 9); weaveT.encoding = T.sRGBEncoding; weaveT.anisotropy = 8; return weaveT;
  }
  var basketT = null;
  function basketTex() { // 编织皮：宽皮条一压一挑，交界处压暗
    if (basketT) return basketT; var s = 256, n = 8, q = s / n, c = document.createElement('canvas'); c.width = c.height = s; var g = c.getContext('2d'), r = rng(53), i, j;
    g.fillStyle = '#5a5a5a'; g.fillRect(0, 0, s, s);
    for (i = 0; i < n; i++) for (j = 0; j < n; j++) { var hz = (i + j) % 2, x = i * q, y = j * q, gr = hz ? g.createLinearGradient(x, 0, x + q, 0) : g.createLinearGradient(0, y, 0, y + q), v = 205 + Math.floor(r() * 40);
      gr.addColorStop(0, 'rgb(120,120,120)'); gr.addColorStop(0.18, 'rgb(' + v + ',' + v + ',' + v + ')'); gr.addColorStop(0.82, 'rgb(' + v + ',' + v + ',' + v + ')'); gr.addColorStop(1, 'rgb(120,120,120)'); g.fillStyle = gr;
      if (hz) g.fillRect(x, y + 2, q, q - 4); else g.fillRect(x + 2, y, q - 4, q); }
    basketT = new T.CanvasTexture(c); basketT.wrapS = basketT.wrapT = T.RepeatWrapping; basketT.repeat.set(2.2, 1.6); basketT.encoding = T.sRGBEncoding; basketT.anisotropy = 8; return basketT;
  }
  // 布料的绒面感：视线越贴着布面，绒毛散射越亮。给圈绒、平纹、针织、丝绒用
  function cloth(m, a) {
    if (m.userData.cloth) return m; m.userData.cloth = a;
    m.onBeforeCompile = function (sh) { sh.fragmentShader = sh.fragmentShader.replace('gl_FragColor = vec4( outgoingLight, diffuseColor.a );', 'float hbtFz = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 2.4);\n\toutgoingLight += (reflectedLight.indirectDiffuse + reflectedLight.directDiffuse * 0.55) * hbtFz * ' + a.toFixed(2) + ';\n\tgl_FragColor = vec4( outgoingLight, diffuseColor.a );'); };
    m.customProgramCacheKey = function () { return 'cloth' + a + (m.userData.dt ? '|dt' : ''); }; return m;
  }
  function mixHex(a, b, t) { return new T.Color(a).lerp(new T.Color(b), t).getHex(); }
  function gain(k, m) { if (!m.userData.gn) { m.userData.gn = 1; m.color.multiplyScalar(k); } return m; } // 织纹贴图本身会吃掉一截亮度，补回来，色卡上是什么色、画面里就是什么色
  // 每种材料配哪张细节图。b＝凹凸毫米，g＝光泽差异，c＝缝隙明暗，m＝把原来贴图的明暗拉开多少
  function dtOf(k, o) {
    if (/^bo[0-9]/.test(k)) return { k: 'fib', s: 21, b: 0.6, c: 0.13, m: 0.55, m0: 0.562 };
    if (/^rg[0-9]/.test(k)) return { k: 'fib', s: 11, b: 1.3, c: 0.42, m: 0.25, m0: 0.55 };
    if (/^(twP|tw|sp|hd|knit)/.test(k)) return { k: 'fib', s: 16, b: 0.8, c: 0.30, m: k === 'twPlaid' ? 0 : 1.1, m0: 0.6 };
    if (/^(fa|sb)[0-9]/.test(k)) return { k: 'fib', s: 20, b: 0.55, c: 0.24, m: 0.7, m0: 0.6 };
    if (/^(vel|mv)[0-9]/.test(k)) return { k: 'fib', s: 26, b: 0.4, c: 0.26, g: 0.2, m: 0.5, m0: 0.6 };
    if (/^pc[0-9]/.test(k)) return { k: 'fib', s: 24, b: 0.25, c: 0.12, m: 0 };
    if (/^(le|leD|ltop)[0-9]/.test(k)) return { k: 'lea', s: 6, b: 0.55, g: 0.5, c: 0.30, m: 0.3, m0: 0.6 };
    if (/^(walnut|oak|ebony|ash)/.test(k)) return { k: 'wood', s: 5, b: 0.28, g: 0.5, c: 0.42, uv: 1 };
    if (/^(crema|tr$|trav|swTrav|pst-trv)/.test(k)) return { k: 'trav', s: 1.7, b: 0.7, g: 0.45, c: 0.36, uv: 1 };
    if (/^(calacatta|arabesc|viola|emper|nero|panda|breccia|fendi|lux|patagonia|mw|md|pst-)/.test(k)) return { k: 'stone', s: 5, b: 0.05, g: 0.22, c: 0.12 };
    if (/^(vase|pot|bowl)/.test(k)) return { k: 'cer', s: 9, b: 0.35, g: 0.5, c: 0.34 };
    if (/^(me|br|brass|bronze|chrome)/.test(k) || o.metalness > 0.4) return { k: 'smu', s: 3, b: 0.02, g: 0.28, c: 0.05 };
    if (o.transparent || /lass|ater|glow/.test(k)) return null;
    return o.roughness > 0.66 ? { k: 'cer', s: 11, b: 0.18, g: 0.2, c: 0.16 } : { k: 'smu', s: 3, b: 0.05, g: 0.26, c: 0.05 };
  }
  function std(key, o) { if (matC[key]) return matC[key]; var hex = typeof o.color === 'number' ? o.color : null; ['color', 'emissive'].forEach(function (k) { if (typeof o[k] === 'number') o[k] = lin(o[k]); }); var m = (matC[key] = new T.MeshStandardMaterial(o)); m.userData.mk = key; if (hex !== null) m.userData.hex = hex; var dt = dtOf(key, o); if (dt) m.userData.dt = dt; return m; }
  var M = {
    boucle: function (c) { return gain(1.12, cloth(std('bo' + c, { color: c, roughness: 1, map: imgTex('tex/fab-boucle.webp?v=2', 3.85), normalMap: imgTex('tex/fab-boucle-n.jpg?v=2', 3.85, 1), normalScale: new T.Vector2(0.85, 0.85) }), 0.55)); },
    velvet: function (c) { return gain(1.17, cloth(std('vel' + c, { color: c, roughness: 0.78, map: imgTex('tex/fab-velvet.webp', 2.1), normalMap: imgTex('tex/fab-velvet-n.jpg', 2.1, 1), normalScale: new T.Vector2(0.8, 0.8) }), 1.0)); },
    fabric: function (c) { return gain(1.18, cloth(std('fa' + c, { color: c, roughness: 0.95, map: imgTex('tex/fab-linen.webp', 5), normalMap: imgTex('tex/fab-linen-n.jpg', 5, 1), normalScale: new T.Vector2(1.0, 1.0) }), 0.3)); },
    tweed: function (c) { return gain(1.31, cloth(std('tw' + c, { color: c, roughness: 1, map: imgTex('tex/fab-wool.webp', 5), normalMap: imgTex('tex/fab-wool-n.jpg', 5, 1), normalScale: new T.Vector2(1.0, 1.0) }), 0.32)); },
    basket: function (c) { return std('bk' + c, { color: c, roughness: 0.6, map: basketTex(), bumpMap: basketTex(), bumpScale: 0.012, side: T.DoubleSide }); },
    leather: function (c) { return std('le' + c, { color: c, roughness: 0.5, map: imgTex('tex/grain-leather.webp', 4.5), normalMap: imgTex('tex/leather-n.jpg', 4.5, 1), normalScale: new T.Vector2(0.55, 0.55) }); },
    lacquer: function (c, r) { return std('la' + c + (r || ''), { color: c, roughness: r || 0.45 }); },
    metal: function (c, r) { return std('me' + c + r, { color: c, roughness: r, metalness: 1 }); },
    chrome: function () { var t = tex('chromeStreak', function () { return canvas(256, function (g, s) { var i, k, v, S = [[0.1, 0.07, 0.78], [0.33, 0.035, 0.45], [0.47, 0.02, 0.3], [0.68, 0.09, 0.85], [0.9, 0.03, 0.4]]; for (i = 0; i < s; i++) { var u = i / s; v = 1; for (k = 0; k < S.length; k++) { var d = Math.abs(u - S[k][0]); if (d > 0.5) d = 1 - d; v -= S[k][2] * Math.exp(-d * d / (2 * S[k][1] * S[k][1])); } v = Math.max(0.1, v); g.fillStyle = 'rgb(' + Math.round(238 * v + 6) + ',' + Math.round(240 * v + 6) + ',' + Math.round(243 * v + 8) + ')'; g.fillRect(i, 0, 1, s); } }); }); t.wrapS = T.RepeatWrapping; return std('chromeMirror2', { map: t, color: 0xffffff, roughness: 0.07, metalness: 1, envMapIntensity: 1.8 }); }, // 镜面不锈钢（MD-T887 餐桌的锥形脚）
    bronze: function () { return std('bronzeSatin2', { color: 0xb0a492, roughness: 0.4, metalness: 0.55, envMapIntensity: 1.2 }); }, // 古铜拉丝（BV-TB117 餐桌、BV-DJ2008 玄关台的脚）
    oak: function () { var t = woodTex2('oak2', '#b98f5e', '#6f4a26', 3); return std('oak', { map: t, normalMap: imgTex('tex/wood-n.jpg', 1, 1), normalScale: new T.Vector2(0.6, 0.6), roughness: 0.5 }); },
    walnut: function () { var t = woodTex2('walnut4', '#775841', '#38271b', 9); return std('walnut', { map: t, normalMap: imgTex('tex/wood-n.jpg', 1, 1), normalScale: new T.Vector2(0.6, 0.6), roughness: 0.5 }); },
    marbleW: function () { return std('mw', { map: stoneTex('mw2', '#f3efe8', ['#8d867c', '#b9a27a', '#6d675f'], 11, 9), roughness: 0.2 }); },
    marbleD: function () { return std('md', { map: stoneTex('md2', '#35261d', ['#e2c9a0', '#b58a55', '#f4e9d6'], 17, 12), roughness: 0.18 }); },
    trav: function () { return std('tr', { map: imgTex('tex/stone-trav.webp', 1.6), roughness: 0.6 }); },
    percale: function (c) { return gain(1.04, cloth(std('pc' + c, { color: c, roughness: 0.94, map: imgTex('tex/fab-bed.webp', 1.05), normalMap: imgTex('tex/fab-bed-n.jpg', 1.05, 1), normalScale: new T.Vector2(0.36, 0.36) }), 0.35)); },
    plain: function (c, r) { return std('pl' + c + (r || ''), { color: c, roughness: r === undefined ? 0.8 : r }); },
    flat: function (c) { return std('fl' + c, { color: c, roughness: 0.8, flatShading: true }); },
    glow: function (c) { return new T.MeshStandardMaterial({ color: lin(0xfffaf0), emissive: lin(c || 0xffd9a0), emissiveIntensity: 0.15, roughness: 0.6 }); }
  };

  // ---------- 几何助手 ----------
  function box(w, h, d) { var g = new T.BoxGeometry(w, h, d); g.translate(0, h / 2, 0); return g; }
  function LG(p, n, a, b) { // 旋转体：轮廓线先削两遍角，圆周至少 72 段，近看没有棱
    var k, i, q, o; for (k = 0; k < 2; k++) { q = [p[0]]; for (i = 0; i < p.length - 1; i++) { o = Math.min(0.25, 0.012 / Math.max(p[i].distanceTo(p[i + 1]), 1e-5)); q.push(p[i].clone().lerp(p[i + 1], o), p[i + 1].clone().lerp(p[i], o)); } q.push(p[p.length - 1]); p = q; }
    return new T.LatheGeometry(p, Math.max(72, n || 0), a || 0, b === undefined ? 2 * PI : b);
  }
  function cyl(rt, rb, h, seg) { var g = new T.CylinderGeometry(rt, rb, h, Math.max(seg || 0, Math.max(rt, rb) < 0.03 ? 20 : Math.max(rt, rb) < 0.09 ? 36 : 72)); g.translate(0, h / 2, 0); return g; }
  function ell(rx, ry, rz) { var g = new T.SphereGeometry(1, 40, 26); g.scale(rx, ry, rz); return g; }
  // cs、bs：圆角和倒边各分几段。不给就按 14、4（大圆弧用）；rbox 会按圆角大小自己定，小圆角用不着那么细
  function slab(shape, h, b, cs, bs) {
    var g = new T.ExtrudeGeometry(shape, { depth: Math.max(h - 2 * b, 0.001), bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: bs || 5, curveSegments: cs || 32 });
    g.translate(0, 0, b); g.rotateX(-PI / 2); return g;
  }
  function rbox(w, h, d, r, b) {
    b = b === undefined ? Math.min(0.03, h / 4) : b; b = Math.min(b, h / 2.01, w / 4, d / 4);
    r = Math.min(r === undefined ? 0.03 : r, w / 2, d / 2);
    var sw = w - 2 * b, sd = d - 2 * b, sr = Math.max(Math.min(r - b, sw / 2, sd / 2), 0.002), x = -sw / 2, y = -sd / 2, s = new T.Shape();
    s.moveTo(x + sr, y); s.lineTo(x + sw - sr, y); s.absarc(x + sw - sr, y + sr, sr, -PI / 2, 0, false);
    s.lineTo(x + sw, y + sd - sr); s.absarc(x + sw - sr, y + sd - sr, sr, 0, PI / 2, false);
    s.lineTo(x + sr, y + sd); s.absarc(x + sr, y + sd - sr, sr, PI / 2, PI, false);
    s.lineTo(x, y + sr); s.absarc(x + sr, y + sr, sr, PI, 1.5 * PI, false);
    // 圆角 3 厘米分 5 段、9 厘米以上才分满 14 段；倒边不到 1 厘米分 2 段。一块从两千多个三角形降到几百个，看不出差别
    return slab(s, h, b, Math.max(4, Math.min(14, Math.round(sr * 160))), b <= 0.008 ? 2 : b <= 0.02 ? 3 : 4);
  }
  function oval(w, d, h, b) { b = b === undefined ? Math.min(0.012, h / 3) : b; var s = new T.Shape(); s.absellipse(0, 0, w / 2 - b, d / 2 - b, 0, 2 * PI, false, 0); return slab(s, h, b); }
  function add(g, geo, mat, x, y, z, rx, ry, rz) {
    var m = new T.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); if (rx || ry || rz) m.rotation.set(rx || 0, ry || 0, rz || 0);
    m.castShadow = true; m.receiveShadow = true; g.add(m); return m;
  }
  function grp(parent, x, y, z, ry) { var g = new T.Group(); g.position.set(x || 0, y || 0, z || 0); if (ry) g.rotation.y = ry; if (parent) parent.add(g); return g; }
  function exact(g, x, y, z) { g.scale.set(g.scale.x * x, g.scale.y * y, g.scale.z * z); return g; } // 软体外形有 1–3 厘米的出入，这里按实测再校到清单尺寸
  function parts(g) { return g.userData.parts || (g.userData.parts = { seats: [], doors: [], lights: [], lie: null, screen: null }); }
  // 把子网格的变换烘进几何，再沿 x 弯曲（z += k·x²），做出弧形沙发
  function bend(g, k) {
    g.updateMatrixWorld(true); var inv = new T.Matrix4().copy(g.matrixWorld).invert(), list = [];
    g.traverse(function (m) { if (m.isMesh) list.push(m); });
    list.forEach(function (m) {
      var rel = new T.Matrix4().multiplyMatrices(inv, m.matrixWorld); m.geometry = m.geometry.clone(); m.geometry.applyMatrix4(rel);
      m.position.set(0, 0, 0); m.rotation.set(0, 0, 0); m.scale.set(1, 1, 1); g.add(m); m.updateMatrix();
      var p = m.geometry.attributes.position;
      for (var i = 0; i < p.count; i++) { var x = p.getX(i); p.setZ(i, p.getZ(i) + k * x * x); }
      p.needsUpdate = true; m.geometry.computeVertexNormals();
    });
    g.updateMatrixWorld(true);
  }

  // ---------- 软体建模：用距离场把坐垫、靠背、扶手融成一体，再用 surface nets 取面 ----------
  function smin(a, b, k) { var m = a < b ? a : b; if (!k) return m; var h = k - Math.abs(a - b); return h <= 0 ? m : m - h * h / (4 * k); }
  function primD(p, x, y, z) {
    var t = p[0], dx = x - p[1], dy = y - p[2], dz = z - p[3], qx, qy, qz, a, b;
    if (t === 'e') { var s = Math.sqrt(dx * dx / (p[4] * p[4]) + dy * dy / (p[5] * p[5]) + dz * dz / (p[6] * p[6])); return (s - 1) * Math.min(p[4], p[5], p[6]); }
    if (t === 'c') { // [c, cx,cy,cz, rx, hy(含两端圆头的半高), rz, 底部相对顶部的粗细比, k]：上下粗细不同的圆头柱，做手臂和裤腿
      var hs = Math.max(0, p[5] - Math.max(p[4], p[6])), yc = dy < -hs ? -hs : dy > hs ? hs : dy, f = p[7] + (1 - p[7]) * (hs ? (yc + hs) / (2 * hs) : 1), ax = p[4] * f, az = p[6] * f, ac = (ax + az) / 2, ey = dy - yc;
      return (Math.sqrt(dx * dx / (ax * ax) + ey * ey / (ac * ac) + dz * dz / (az * az)) - 1) * Math.min(ax, az);
    }
    if (t === 't') { qx = Math.abs(dx) - p[4] + p[7]; qy = Math.abs(dy) - p[5] + p[7]; a = Math.max(qx, 0); b = Math.max(qy, 0); return Math.max(Math.sqrt(a * a + b * b) + Math.min(Math.max(qx, qy), 0) - p[7], Math.abs(dz) - p[6]); } // [t, cx,cy,cz, hx,hy,hz, r]：搭在扶手上的毯子
    if (t === 'b') { // [b, cx,cy,cz, hx,hy,hz, r, k, tilt]
      if (p[9]) { var c = Math.cos(p[9]), sn = Math.sin(p[9]), ty = dy * c + dz * sn; dz = -dy * sn + dz * c; dy = ty; }
      qx = Math.abs(dx) - p[4] + p[7]; qy = Math.abs(dy) - p[5] + p[7]; qz = Math.abs(dz) - p[6] + p[7];
      a = Math.max(qx, 0); b = Math.max(qy, 0); var c2 = Math.max(qz, 0);
      return Math.sqrt(a * a + b * b + c2 * c2) + Math.min(Math.max(qx, qy, qz), 0) - p[7];
    }
    // [p, cx,cy,cz, hx,hy,hz, R(平面圆角), rr(棱边圆角), k]
    qx = Math.abs(dx) - p[4] + p[7]; qz = Math.abs(dz) - p[6] + p[7]; a = Math.max(qx, 0); b = Math.max(qz, 0);
    var d2 = Math.sqrt(a * a + b * b) + Math.min(Math.max(qx, qz), 0) - p[7];
    a = d2 + p[8]; b = Math.abs(dy) - p[5] + p[8]; var a0 = Math.max(a, 0), b0 = Math.max(b, 0);
    return Math.sqrt(a0 * a0 + b0 * b0) + Math.min(Math.max(a, b), 0) - p[8];
  }
  function sdfMesh(prims, o) {
    o = o || {}; var cell = o.cell || 0.03, bend = o.bend || 0, lump = o.lump || 0, lf = o.lf || 7, mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9], i, j, k, n, P;
    for (i = 0; i < prims.length; i++) { P = prims[i]; var pad = (P[0] === 'b' && P[9] ? 0.14 : 0.02) + cell * 2; for (j = 0; j < 3; j++) { mn[j] = Math.min(mn[j], P[1 + j] - P[4 + j] - pad); mx[j] = Math.max(mx[j], P[1 + j] + P[4 + j] + pad); } }
    if (bend) { var xm = Math.max(Math.abs(mn[0]), Math.abs(mx[0])); if (bend > 0) mx[2] += bend * xm * xm; else mn[2] += bend * xm * xm; }
    var nx = Math.ceil((mx[0] - mn[0]) / cell) + 1, ny = Math.ceil((mx[1] - mn[1]) / cell) + 1, nz = Math.ceil((mx[2] - mn[2]) / cell) + 1, sy = nx, sz = nx * ny; n = nx * ny * nz;
    var val = new Float32Array(n), ks = prims.map(function (p) { return (p[0] === 'e' ? p[7] : p[0] === 'b' || p[0] === 'c' ? p[8] : p[9]) || 0; }), id = 0, x, y, z, d, np = prims.length;
    var bb = prims.map(function (p) { var pd = p[0] === 'b' && p[9] ? 0.16 : 0.012; var sc = p[0] === 'e' || p[0] === 'c' ? Math.min(p[4], p[5], p[6]) / Math.max(p[4], p[5], p[6]) : 1; return [p[1], p[2], p[3], p[4] + pd, p[5] + pd, p[6] + pd, sc]; }), B, lb, t; // 椭球的距离是近似值，沿长轴会偏小，下限按长短轴比打折
    for (k = 0; k < nz; k++) for (j = 0; j < ny; j++) for (i = 0; i < nx; i++) {
      x = mn[0] + i * cell; y = mn[1] + j * cell; z = mn[2] + k * cell - bend * x * x; d = 1e9;
      for (var q = 0; q < np; q++) {
        B = bb[q]; lb = Math.abs(x - B[0]) - B[3]; t = Math.abs(y - B[1]) - B[4]; if (t > lb) lb = t; t = Math.abs(z - B[2]) - B[5]; if (t > lb) lb = t;
        if (lb * B[6] > d + ks[q] + 0.02) continue;
        d = smin(d, primD(prims[q], x, y, z), ks[q]);
      }
      if (lump) d += lump * (Math.sin(x * lf + 1.3) * Math.sin(y * lf * 1.31 + 0.7) * Math.sin(z * lf * 1.17 + 2.1) + 0.5 * Math.sin(x * lf * 2.3 + z * lf * 1.7) * Math.sin(y * lf * 2.1 + x * lf * 0.6));
      val[id++] = d;
    }
    var vid = new Int32Array(n).fill(-1), pos = [], tri = [], off = [0, 1, sy, sy + 1, sz, sz + 1, sz + sy, sz + sy + 1];
    var cx = [0, 1, 0, 1, 0, 1, 0, 1], cy = [0, 0, 1, 1, 0, 0, 1, 1], cz = [0, 0, 0, 0, 1, 1, 1, 1], e0 = [0, 2, 4, 6, 0, 1, 4, 5, 0, 1, 2, 3], e1 = [1, 3, 5, 7, 2, 3, 6, 7, 4, 5, 6, 7], v = new Float32Array(8);
    for (k = 0; k < nz - 1; k++) for (j = 0; j < ny - 1; j++) for (i = 0; i < nx - 1; i++) {
      var base = i + j * sy + k * sz, neg = 0, c8; for (c8 = 0; c8 < 8; c8++) { v[c8] = val[base + off[c8]]; if (v[c8] < 0) neg++; }
      if (neg === 0 || neg === 8) continue;
      var ax = 0, ay = 0, az = 0, cnt = 0;
      for (var e = 0; e < 12; e++) { var A = v[e0[e]], B = v[e1[e]]; if ((A < 0) === (B < 0)) continue; var t = A / (A - B); ax += cx[e0[e]] + (cx[e1[e]] - cx[e0[e]]) * t; ay += cy[e0[e]] + (cy[e1[e]] - cy[e0[e]]) * t; az += cz[e0[e]] + (cz[e1[e]] - cz[e0[e]]) * t; cnt++; }
      vid[base] = pos.length / 3; pos.push(mn[0] + (i + ax / cnt) * cell, mn[1] + (j + ay / cnt) * cell, mn[2] + (k + az / cnt) * cell);
    }
    function quad(a, b, c, dd, flip) { if (a < 0 || b < 0 || c < 0 || dd < 0) return; if (flip) tri.push(a, b, c, a, c, dd); else tri.push(a, c, b, a, dd, c); }
    for (k = 0; k < nz; k++) for (j = 0; j < ny; j++) for (i = 0; i < nx; i++) {
      var g = i + j * sy + k * sz, a0 = val[g] < 0;
      if (i < nx - 1 && j > 0 && k > 0 && a0 !== (val[g + 1] < 0)) quad(vid[g], vid[g - sy], vid[g - sy - sz], vid[g - sz], a0);
      if (j < ny - 1 && i > 0 && k > 0 && a0 !== (val[g + sy] < 0)) quad(vid[g], vid[g - sz], vid[g - sz - 1], vid[g - 1], a0);
      if (k < nz - 1 && i > 0 && j > 0 && a0 !== (val[g + sz] < 0)) quad(vid[g], vid[g - 1], vid[g - 1 - sy], vid[g - sy], a0);
    }
    var vol = 0; for (i = 0; i < tri.length; i += 3) { var a3 = tri[i] * 3, b3 = tri[i + 1] * 3, c3 = tri[i + 2] * 3; vol += pos[a3] * (pos[b3 + 1] * pos[c3 + 2] - pos[b3 + 2] * pos[c3 + 1]) - pos[a3 + 1] * (pos[b3] * pos[c3 + 2] - pos[b3 + 2] * pos[c3]) + pos[a3 + 2] * (pos[b3] * pos[c3 + 1] - pos[b3 + 1] * pos[c3]); }
    if (vol < 0) for (i = 0; i < tri.length; i += 3) { var sw = tri[i + 1]; tri[i + 1] = tri[i + 2]; tri[i + 2] = sw; }
    var uv = new Float32Array(pos.length / 3 * 2); for (i = 0; i < pos.length / 3; i++) { uv[i * 2] = pos[i * 3] + pos[i * 3 + 2] * 0.6; uv[i * 2 + 1] = pos[i * 3 + 1] + pos[i * 3 + 2] * 0.37; }
    return { pos: new Float32Array(pos), idx: new Uint32Array(tri), uv: uv, vol: Math.abs(vol) / 6, flipped: vol < 0 };
  }
  var softC = {}, softG = {};
  function boxUV(geo) { // 每个三角面按朝向选投影面，纹理不再被拉成长条（法线保持平滑）
    var p = geo.attributes.position.array, uv = geo.attributes.uv.array, n = p.length / 9, i, j;
    for (i = 0; i < n; i++) { var o = i * 9, ax = p[o + 3] - p[o], ay = p[o + 4] - p[o + 1], az = p[o + 5] - p[o + 2], bx = p[o + 6] - p[o], by = p[o + 7] - p[o + 1], bz = p[o + 8] - p[o + 2];
      var nx = Math.abs(ay * bz - az * by), ny = Math.abs(az * bx - ax * bz), nz = Math.abs(ax * by - ay * bx), m = nx >= ny && nx >= nz ? 0 : ny >= nz ? 1 : 2;
      for (j = 0; j < 3; j++) { var q = o + j * 3, u = i * 6 + j * 2; uv[u] = m === 0 ? p[q + 2] : p[q]; uv[u + 1] = m === 1 ? p[q + 2] : p[q + 1]; } }
    geo.attributes.uv.needsUpdate = true; return geo;
  }
  function soft(g, key, prims, mat, o, x, y, z, rx, ry) {
    var d = softC[key], geo = softG[key]; if (!d) { var pt = performance.now(); d = softC[key] = sdfMesh(prims, o); PERF.sdf += performance.now() - pt; PERF.sdfN++; }
    if (!geo) { geo = softG[key] = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(d.pos, 3)); geo.setAttribute('uv', new T.BufferAttribute(d.uv, 2)); geo.setIndex(new T.BufferAttribute(d.idx, 1)); geo.computeVertexNormals(); geo = softG[key] = boxUV(geo.toNonIndexed()); geo.userData.shared = true; }
    return add(g, geo, mat, x, y, z, rx, ry);
  }

  // ---------- 小摆件 ----------
  function bedPillow(g, c, x, y, z, w, tilt) { var h = w * 0.3, pm = c === 0xf4efe6 ? M.linen(c) : M.fabric(c); return soft(g, 'bpil2' + w, [['b', 0, h, 0, w / 2 - 0.02, h - 0.02, 0.05, 0.045, 0], ['e', 0, h, 0, w * 0.4, h * 0.8, 0.075, 0.1]], pm, { cell: 0.02, lump: 0.003, lf: 9 }, x, y - w * 0.4, z, tilt || -0.5, 0); }
  function pillow(g, c, x, y, z, w, tilt, ry, kind) { w = w || 0.5; var h = w * 0.46, pm = kind ? M[kind](c) : c === 0xf4efe6 ? M.linen(c) : M.fabric(c); return soft(g, 'pilL' + w, [['b', 0, h, 0, w / 2 - 0.02, h - 0.02, 0.014, 0.02, 0], ['e', 0, h, 0, w * 0.37, h * 0.76, 0.1, 0.12]], pm, { cell: 0.018, lump: 0.003, lf: 11 }, x, y - w * 0.4, z, tilt || -0.25, ry || 0); }
  // 搭在沙发扶手上的针织毯：一条带子裹过扶手，里侧铺到坐垫上一截，外侧垂下去带流苏
  function sofaThrow(g, c, key, band, spill, o) {
    var kn = M.knit(c), i, n = 15, s = band[1] > 0 ? 1 : -1, xo = band[1] + s * (band[4] - 0.006), yb = band[2] - band[5], B = (o && o.bend) || 0;
    soft(g, key, [band, spill, ['e', spill[1], spill[2] + 0.012, spill[3] - spill[6] * 0.35, spill[4] * 0.9, 0.02, 0.05, 0.04], ['e', spill[1] + s * 0.03, spill[2] + 0.012, spill[3] + spill[6] * 0.4, spill[4] * 0.8, 0.018, 0.045, 0.04]], kn, { cell: 0.016, lump: 0.006, lf: 23, bend: B });
    for (i = 0; i < n; i++) add(g, box(0.008, 0.05, 0.008), kn, xo, yb - 0.045, band[3] - band[6] + 0.02 + i * (band[6] * 2 - 0.04) / (n - 1) + B * xo * xo);
  }

  function pagesTex() { return tex('pages', function () { return canvas(128, function (g, s) { var r = rng(9), i, v; g.fillStyle = '#efe7d6'; g.fillRect(0, 0, s, s); for (i = 0; i < s; i++) { v = 196 + Math.floor(r() * 50); g.fillStyle = 'rgba(' + v + ',' + (v - 8) + ',' + (v - 24) + ',0.85)'; g.fillRect(0, i, s, 1); } }); }, 22); }
  function coverTex(c, ink, k) { return tex('cover' + c + k, function () { return canvas(512, function (g, s) { var r = rng(k * 7 + 3), i; g.fillStyle = hexCss(c); g.fillRect(0, 0, s, s); for (i = 0; i < 5000; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.05)'; g.fillRect(r() * s, r() * s, 2 + r() * 5, 1); } g.fillStyle = 'rgba(0,0,0,0.20)'; g.fillRect(s * 0.055, 0, 3, s); g.fillStyle = 'rgba(255,255,255,0.10)'; g.fillRect(s * 0.055 + 4, 0, 2, s);
    g.fillStyle = ink; g.textAlign = 'center'; if (k % 2) { g.font = '600 58px Georgia, serif'; g.fillText('INTERIORS', s * 0.53, s * 0.44); g.fillRect(s * 0.43, s * 0.50, s * 0.2, 2); g.font = '20px Georgia, serif'; g.fillText('V O L U M E   T W O', s * 0.53, s * 0.58); } else { g.font = '600 44px Georgia, serif'; g.fillText('Still Life', s * 0.53, s * 0.78); g.strokeStyle = ink; g.lineWidth = 2; g.beginPath(); g.ellipse(s * 0.53, s * 0.42, s * 0.15, s * 0.2, 0, 0, 6.29); g.stroke(); } }); }, 1); }
  function book(g, x, y, z, ry, w, d, h, c, ink, k) { // 精装书：两片硬壳、圆书脊、往里缩一点的书芯，封面压印书名
    var b = grp(g, x, y, z), cv = std('bookC' + c, { color: c, roughness: 0.72 }), t = 0.0028, top; b.rotation.y = ry;
    add(b, rbox(w, t, d, 0.003, 0.0009), cv, 0, 0, 0); add(b, box(w - 0.010, h - 2 * t, d - 0.010), std('pages', { map: pagesTex(), roughness: 0.95 }), 0.002, t, 0); add(b, rbox(w, t, d, 0.003, 0.0009), cv, 0, h - t, 0);
    var sp = new T.CylinderGeometry(h / 2, h / 2, d, 20, 1, false, PI, PI); sp.rotateX(PI / 2); sp.scale(0.42, 1, 1); add(b, sp, cv, -w / 2 + 0.001, h / 2, 0);
    top = new T.PlaneGeometry(w - 0.002, d - 0.002); top.rotateX(-PI / 2); add(b, top, std('bookT' + c + k, { map: coverTex(c, ink, k), roughness: 0.66 }), 0, h + 0.0004, 0); return b;
  }
  function books(g, x, y, z, ry) { book(g, x, y, z, ry || 0.2, 0.27, 0.205, 0.030, 0x2b2724, '#c9a86a', 1); book(g, x + 0.004, y + 0.0304, z, (ry || 0.2) - 0.25, 0.235, 0.175, 0.024, 0xd6cab5, '#6b5640', 2); }
  function dishBowl(g, x, y, z, r, m) { return add(g, LG([[0.001, 0], [0.42, 0], [0.62, 0.09], [0.9, 0.27], [1, 0.36], [0.975, 0.368], [0.87, 0.30], [0.58, 0.135], [0.36, 0.07], [0.001, 0.062]].map(function (p) { return new T.Vector2(p[0] * r, p[1] * r); }), 72), m, x, y, z); }
  // ---------- 沙发 ----------
  function preG(e) { // 预制网格：第一次用到时才从压缩包里取出来
    var S = window.HBT_SOFT, k = (e[12] || '') + e[2], q = S.geo[k]; if (q) return q; var n = e[3], o = e[2], b = e[12] ? S.bufs[e[12]] : S.buf, P = new Uint16Array(b, o, n * 3), N = new Int8Array(b, o + n * 6, n * 3), U = new Uint16Array(b.slice(o + n * 9, o + n * 13)), I = new Uint16Array(b.slice(o + n * 13, o + n * 13 + e[4] * 2)), p = new Float32Array(n * 3), m = new Float32Array(n * 3), u = new Float32Array(n * 2), i;
    for (i = 0; i < n; i++) { p[i * 3] = P[i] * e[8] + e[5]; p[i * 3 + 1] = P[n + i] * e[8] + e[6]; p[i * 3 + 2] = P[n * 2 + i] * e[8] + e[7]; m[i * 3] = N[i] / 127; m[i * 3 + 1] = N[n + i] / 127; m[i * 3 + 2] = N[n * 2 + i] / 127; u[i * 2] = U[i] * e[11] + e[9]; u[i * 2 + 1] = U[n + i] * e[11] + e[10]; }
    q = new T.BufferGeometry(); q.setAttribute('position', new T.BufferAttribute(p, 3)); q.setAttribute('normal', new T.BufferAttribute(m, 3)); q.setAttribute('uv', new T.BufferAttribute(u, 2)); q.setIndex(new T.BufferAttribute(I, 1)); q.userData.shared = true;
    var ao = new Uint8Array(b, o + n * 13 + e[4] * 2, n), au = new Uint8Array(n * 4); for (i = 0; i < n; i++) au[i * 4] = ao[i]; q.userData.ao = new T.BufferAttribute(au, 4, true); q.setAttribute('aBkU', q.userData.ao); return (S.geo[k] = q); // 夹缝、床裙底的遮蔽，换款后没有逐顶点光照时用
  }
  // 可替换产品的精细模型每款一个小包：放进房间时才下载，下载完原位换上
  (function (S) { if (!S) return; S.bufs = {}; S.lazy = {}; var wait = {};
    S.put = function (id, ix, z) { var r = Uint8Array.from(atob(z), function (c) { return c.charCodeAt(0); }); new Response(new Blob([r]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer().then(function (b) { S.bufs[id] = b; S.ix[id] = ix; if (wait[id]) wait[id](true); }, function () { if (wait[id]) wait[id](false); }); };
    S.has = function (id) { return S.types[id] ? S.types[id].every(function (q) { return S.got[q]; }) : !!S.ix[id]; }; S.isLazy = function (id) { return S.ok && (!!S.types[id] || /^sw-(sofa[1-6]|bed[1-689])$/.test(id)); };
    S.need = function (id) { if (S.types[id]) return S.forTypes([id]); return S.lazy[id] || (S.lazy[id] = new Promise(function (ok) { wait[id] = ok; var s = document.createElement('script'); s.async = true; s.src = 'soft/' + id + '.js'; s.onerror = function () { delete S.lazy[id]; ok(false); }; document.head.appendChild(s); })); };
  })(window.HBT_SOFT);
  function brickTex() { return tex('swBrick', function () { return canvas(256, function (g, s) { var i, j; g.fillStyle = '#f2efe8'; g.fillRect(0, 0, s, s); g.fillStyle = '#1a1a1b'; for (j = 0; j < 4; j++) for (i = -1; i < 3; i++) g.fillRect(i * s / 2 + (j % 2 ? s / 4 : 0) + 11, j * s / 4 + 10, s / 2 - 22, s / 4 - 20); }); }, 4.2); } // 黑白砖纹靠枕
  // 面料按实物照和效果图的颜色：原来偏白，亮处发死
  var TONE = { 'sofa-lobe-18': { 0xece4d8: ['boucle', 0xdccfbd] }, 'sofa-track-18': { 0xcfc5b6: ['tweed', 0xbfb2a1] }, 'sofa-arc-18': { 0xe2d9cb: ['tweed', 0xc9bfb1] }, 'sofa-tuft-23': { 0xd6cab9: ['boucle', 0xcbbdab] }, 'sofa-lobe-23': { 0xddd3c4: ['tweed', 0xccc1b2] }, 'bed-cream': { 0xe9dfd2: ['boucle', 0xdacdbc] }, 'bed-wing': { 0xe9dfd2: ['boucle', 0xdacdbc] }, 'bed-cushion': { 0xe3d9cc: ['boucle', 0xd6cabb] }, 'ch-c22': { 0xe9e2d8: ['tweed', 0xb7b0a6] }, 'ch-saddle': { 0xa4683f: ['leather', 0x94623f] }, 'ch-tub': { 0xa4643a: ['leather', 0x9a6039] } };
  function pre(g, id) { var S = window.HBT_SOFT; if (!S || !S.ok || !S.ix[id] || (!S.ix[id][0][12] && !S.got[id])) return false; S.ix[id].forEach(function (e) { var t = TONE[id] && TONE[id][e[1]]; add(g, preG(e), t ? preM(t[0], t[1]) : preM(e[0], e[1]), 0, 0, 0); }); return true; }
  function preM(k, c) { return k === 'dark' ? M.plain(c, 0.5) : k === 'plain' ? M.plain(c, 0.95) : k === 'linen' ? M.percale(c) : k === 'walnut' ? M.walnut() : k === 'chrome' ? M.chrome() : k === 'brick' ? std('swBrickM', { map: brickTex(), roughness: 0.95 }) : k === 'oak' ? M.oakH() : k === 'pot' ? std('potOlive', { color: 0xd8ccb6, roughness: 0.92, bumpMap: noiseTex(), bumpScale: 0.004 }) : k === 'petal' ? std('ptl' + c, { color: c, roughness: 0.78, side: T.DoubleSide, emissive: c, emissiveIntensity: 0.06 }) : k === 'leaf' ? std('lf' + c, { color: c, roughness: 0.62, side: T.DoubleSide }) : M[k](c); }
  function preSofa(id, seats, old) { return function () { var g = grp(); if (!pre(g, id)) return old(); parts(g).seats = seats.map(function (s) { return { x: s[0], z: s[1], y: s[2], face: 0 }; }); return g; }; }
  function sofaArc() { // 18 方案三沙发，按清单产品图：直排，靠背分左右两段、和扶手等高连成一圈圆壳，一条通长的圆胖坐垫探出扶手前沿，底下内收的深色底座
    var g = grp(), bo = M.tweed(0xd3cec4), L = 3.35, hb = L / 4 - 0.15;
    soft(g, 'sofaShell4', [['p', -(hb + 0.025), 0.39, -0.37, hb, 0.31, 0.14, 0.12, 0.1, 0], ['p', hb + 0.025, 0.39, -0.37, hb, 0.31, 0.14, 0.12, 0.1, 0], ['p', -(L / 2 - 0.15), 0.39, -0.045, 0.15, 0.31, 0.465, 0.15, 0.13, 0.09], ['p', L / 2 - 0.15, 0.39, -0.045, 0.15, 0.31, 0.465, 0.15, 0.13, 0.09]], bo, { cell: 0.028, lump: 0.005, lf: 6 });
    soft(g, 'sofaSeat4', [['p', 0, 0.3, 0.115, L / 2 - 0.17, 0.14, 0.395, 0.22, 0.13, 0]], bo, { cell: 0.028, lump: 0.007, lf: 4.6 });
    add(g, rbox(L - 0.5, 0.1, 0.66, 0.08, 0.01), M.plain(0x2a2623, 0.6), 0, 0, -0.02);
    pillow(g, 0xcdc8be, -1.12, 0.655, -0.13, 0.52, -0.22, 0.14, 'boucle'); pillow(g, 0x8a8276, -0.5, 0.62, -0.04, 0.44, -0.32, -0.2, 'knit'); pillow(g, 0xb7a892, 0.5, 0.64, -0.08, 0.48, -0.24, -0.12, 'fabric');
    sofaThrow(g, 0x8f867a, 'thrArc', ['t', L / 2 - 0.15, 0.45, 0.05, 0.172, 0.275, 0.2, 0.15], ['b', 1.2, 0.452, 0.05, 0.19, 0.016, 0.2, 0.014, 0.03]);
    parts(g).seats = [-1.0, 0, 1.0].map(function (x) { return { x: x, z: 0.2, y: 0.44, face: 0 }; }); return g; // 3350 × 1020 × 700
  }
  function sofaLobe(L, tone, accent) { tone = tone || 0xebe7e0; // 双瓣大圆扶手圈绒沙发（18 沙发2 / 23 沙发1）
    var g = grp(), bo = M.boucle(tone || 0xe7dfd0), B = 0.022, q = L / 4, pr = [['p', 0, 0.2, 0, L / 2, 0.18, 0.45, 0.42, 0.1, 0]];
    [-1, 1].forEach(function (s) {
      pr.push(['p', s * (q - 0.17), 0.415, 0.12, q - 0.25, 0.055, 0.31, 0.2, 0.05, 0.06], ['b', s * (q - 0.01), 0.5, -0.29, q - 0.02, 0.225, 0.18, 0.17, 0.035], ['b', s * (L / 2 - 0.21), 0.45, -0.01, 0.2, 0.225, 0.47, 0.19, 0.06]); // 靠背是贯通全长的一条矮圆背，两端是略低一点的大圆角扶手
    });
    [-1, 1].forEach(function (s) { pr.push(['e', s * (q - 0.17), 0.45, 0.13, q - 0.36, 0.045, 0.27, 0.05]); });
    soft(g, 'sofaLobe6' + L, pr, bo, { cell: 0.03, bend: B, lump: 0.005, lf: 6 });
    [[tone, -q - 0.3, 0.63, -0.12, 0.52, -0.24, 0.16, 'boucle'], [accent || 0x6e3a1a, -q + 0.44, 0.6, -0.02, 0.42, -0.36, -0.22, 'velvet'], [accent || 0xbcaa92, q - 0.45, 0.6, -0.03, 0.44, -0.3, 0.18, 'knit'], [tone, q + 0.3, 0.63, -0.12, 0.52, -0.24, -0.12, 'boucle']].forEach(function (p) { pillow(g, p[0], p[1], p[2], p[3] + B * p[1] * p[1], p[4], p[5], p[6], p[7]); });
    sofaThrow(g, accent ? 0xb3a58f : 0xa98f72, 'thrLobe' + L, ['t', -(L / 2 - 0.21), 0.45, 0.06, 0.222, 0.247, 0.19, 0.21], ['b', -(L / 2 - 0.58), 0.484, 0.06, 0.17, 0.016, 0.19, 0.014, 0.03], { bend: B });
    parts(g).seats = [-q, q].map(function (x) { return { x: x, z: 0.22, y: 0.5, face: 0 }; });
    return g;
  }
  function sofaTuft() { // 23 沙发2：模块拉扣方块沙发
    var g = grp(), f = M.boucle(0xd2ccc3), L = 3.2, D = 1.02, n = 5, mw = (L - 0.5) / n, pr = [['b', 0, 0.13, 0, L / 2, 0.1, D / 2, 0.05, 0]], i, a, b;
    for (i = 0; i < n; i++) {
      var x = -L / 2 + 0.25 + mw * (i + 0.5);
      for (a = 0; a < 2; a++) for (b = 0; b < 2; b++) {
        pr.push(['b', x + (a - 0.5) * mw / 2, 0.32, 0.3 - b * 0.365, mw / 4 + 0.004, 0.11, 0.186, 0.075, 0.03]);
        pr.push(['b', x + (a - 0.5) * mw / 2, 0.505 + b * 0.165, -0.39, mw / 4 + 0.004, 0.088, 0.1, 0.06, 0.03]);
      }
    }
    [-1, 1].forEach(function (s) { pr.push(['b', s * (L / 2 - 0.125), 0.28, 0, 0.125, 0.25, D / 2, 0.06, 0.02]); });
    var cwid = mw + 0.25, cxc = -L / 2 + cwid / 2; pr.push(['b', cxc, 0.13, D / 2 + 0.19, cwid / 2, 0.1, 0.19, 0.05, 0]); [-1, 1].forEach(function (k) { pr.push(['b', cxc + k * cwid / 4, 0.32, D / 2 + 0.17, cwid / 4 - 0.002, 0.11, 0.19, 0.075, 0.03]); }); // 贵妃位：总进深 1400
    soft(g, 'sofaTuft3', pr, f, { cell: 0.028, lump: 0.004, lf: 6 });
    var btn = M.fabric(0xb9aa92); for (i = 0; i < n; i++) { var bx = -L / 2 + 0.25 + mw * (i + 0.5); add(g, ell(0.016, 0.006, 0.016), btn, bx, 0.418, 0.118); add(g, ell(0.016, 0.016, 0.006), btn, bx, 0.59, -0.292); }
    pillow(g, 0xd2ccc3, -1.15, 0.66, -0.2, 0.52, -0.24, 0.14, 'boucle'); pillow(g, 0xb39f86, -0.55, 0.63, -0.13, 0.42, -0.32, -0.2, 'fabric'); pillow(g, 0x6a3819, 0.55, 0.63, -0.15, 0.44, -0.28, 0.12, 'velvet');
    pillow(g, 0xd2ccc3, 1.08, 0.66, -0.2, 0.52, -0.24, -0.1, 'boucle');
    sofaThrow(g, 0xa98f72, 'thrTuft', ['t', L / 2 - 0.125, 0.33, 0.12, 0.147, 0.225, 0.2, 0.08], ['b', 1.2, 0.442, 0.12, 0.17, 0.016, 0.2, 0.014, 0.03]);
    parts(g).seats = [-1.1, 0, 1.1].map(function (x) { return { x: x, z: 0.15, y: 0.46, face: 0 }; });
    return g;
  }

  // ---------- 茶几 ----------
  function ctOvalTrav() { var g = grp(); add(g, oval(1.25, 0.78, 0.05), M.trav(), 0, 0.33, 0); [-0.3, 0.3].forEach(function (x) { add(g, cyl(0.17, 0.17, 0.33), M.oak(), x, 0, 0); }); books(g, -0.2, 0.38, 0.05); vase(g, 0.25, 0.38, -0.05, 0xd9cdb8, 0.8, true); return g; }
  function ctDrum() {
    var g = grp(); add(g, cyl(0.42, 0.42, 0.31, 48), M.leather(0xd8c7a9)); add(g, cyl(0.425, 0.425, 0.012, 48), M.leather(0xe2d4bb), 0, 0.31, 0);
    add(g, box(0.012, 0.2, 0.012), M.plain(0x2b2420), 0, 0.05, 0.424); for (var i = 0; i < 4; i++) add(g, box(0.05, 0.008, 0.012), M.plain(0x2b2420), 0, 0.08 + i * 0.045, 0.424);
    books(g, -0.12, 0.322, 0); vase(g, 0.14, 0.322, 0.05, 0xcdbfa6, 0.75, true); return g;
  }

  // ---------- 电视柜 / 电视 ----------
  function hingedDoor(g, w, h, mat, hx, y, z, dir, bare) { // dir: 1 铰链在左，-1 在右
    var p = grp(g, hx, y, z); add(p, box(w - 0.006, h, 0.02), mat, dir * w / 2, 0, 0);
    if (!bare) add(p, box(0.012, 0.12, 0.014), M.plain(0x2b2420, 0.5), dir * (w - 0.04), h / 2 - 0.06, 0.016);
    parts(g).doors.push({ pivot: p, axis: 'y', open: -dir * 1.75 }); return p;
  }
  function tvcWalnut(L, o) { // 胡桃开放格 + 皮面柜门。18 方案三按效果图是米色；23 方案一按产品图是灰褐皮面，台面同色
    o = o || {}; var g = grp(), wn = M.walnut(), d = 0.42, H = 0.5, lea = M.leather(o.c || 0xd9c8aa), sh = M.leather(o.c || 0xd6cab7); // 外壳是米灰色皮面，开放格里面和台面才是胡桃（效果图 / 报价单产品图）
    add(g, box(L - 0.25, 0.06, d - 0.1), M.plain(0x3a2a20, 0.6), 0, 0, 0);
    add(g, rbox(L, 0.03, d, 0.1, 0.008), sh, 0, 0.06, 0); add(g, rbox(L, 0.03, d, 0.1, 0.008), sh, 0, H - 0.03, 0); add(g, rbox(L - 0.03, 0.005, d - 0.03, 0.09, 0.002), o.top ? M.leather(o.top) : wn, 0, H, 0);
    add(g, box(L - 0.12, H - 0.12, 0.02), wn, 0, 0.09, -d / 2 + 0.03);
    add(g, box(0.025, H - 0.12, d - 0.06), sh, -L / 2 + 0.07, 0.09, 0); add(g, box(0.025, H - 0.12, d - 0.06), sh, L / 2 - 0.07, 0.09, 0); add(g, box(L * 0.56 - 0.1, 0.004, d - 0.08), wn, -L * 0.22 + 0.01, 0.09, 0);
    var split = L * 0.06;
    add(g, box(0.025, H - 0.12, d - 0.06), wn, split, 0.09, 0); add(g, box(0.02, H - 0.12, d - 0.08), wn, -L * 0.2, 0.09, 0);
    add(g, box(L * 0.26 + split - 0.02, 0.02, d - 0.08), wn, (split - L * 0.2) / 2, 0.27, 0);
    var dw = (L / 2 - 0.07 - split - 0.0125) / 2, x0 = split + 0.0125;
    var pl = hingedDoor(g, dw - 0.012, H - 0.12, lea, x0, 0.09, d / 2 - 0.03, 1, 1), lc = tubes(), li; hingedDoor(g, dw - 0.012, H - 0.12, lea, L / 2 - 0.07 - 0.0125 + 0.0125, 0.09, d / 2 - 0.03, -1, 1);
    for (li = 0; li < 6; li++) { var ly = 0.095 + li * 0.038; taper(lc, [[dw - 0.034, ly, 0.0215], [dw, ly + 0.014, 0.0245], [dw + 0.030, ly + 0.030, 0.0215]], 0.0026, 0.0026, 6, 6); } tubesMesh(pl, lc, M.plain(0x2b2420, 0.6)); // 两扇门之间用皮绳斜着缝
    { var tr = loft(rect(L - 0.002, d - 0.002, 0.1), [[0, 0], [0, 0.012], [0.002, 0.014], [0.007, 0.014], [0.009, 0.012], [0.009, 0.004]], null, null); tr = tr; add(g, tr, M.walnutD(), 0, H, 0); }
    add(g, box(dw * 2 - 0.1, 0.02, d - 0.1), wn, x0 + dw, 0.27, -0.02); add(g, box(0.006, H - 0.13, 0.004), M.plain(0x2a2018, 0.8), x0 + dw, 0.095, d / 2 - 0.038);
    vase(g, -L * 0.35, 0.09, 0.02, 0xf2ede4, 0.9); books(g, -L * 0.08, 0.09, 0.03, 0); potPlant(g, -L * 0.4, H, 0, 1.1); photoFrame(g, -L * 0.46 + 0.24, H, 0.02, 0.15, 0.2, 0.3, 'patch'); diffuser(g, L * 0.12, H, 0.06);
    add(g, ell(0.07, 0.11, 0.07), M.plain(0x4d7f8f, 0.35), L * 0.42, H + 0.1, 0);
    return g;
  }
  function tvcFloat(L, o) { // 悬浮电视柜：皮面柜身、两端胡桃圆角端头、薄胡桃台面、白色锥脚。18 方案一是灰米色柜身，23 方案二是米色柜身，台面摆件也按各自效果图
    o = o || {}; var g = grp(), d = 0.42, lea = M.leather(o.c || 0xc2b099), y0 = 0.22, h = 0.33, bw = L - 0.5, ty = y0 + h + 0.02;
    add(g, rbox(bw + 0.1, h, d - 0.02, 0.03, 0.01), lea, 0, y0, -0.01);
    [-1, 1].forEach(function (s) { add(g, rbox(0.3, h, d, 0.15, 0.01), M.walnut(), s * (L / 2 - 0.15), y0, 0); });
    add(g, rbox(L - 0.02, 0.02, d + 0.01, 0.15, 0.006), M.leather(0x8b7d6c), 0, y0 + h, 0);
    [-0.55, 0.55].forEach(function (x) { kiteLeg(g, x, d / 2 - 0.002, y0 + h - 0.004, M.plain(0xf2ede4, 0.35)); add(g, cyl(0.02, 0.012, y0, 12), M.plain(0x3a2a20), x, 0, -d / 2 + 0.06); });
    var fw = bw / 2, gap = M.plain(0x2a2018, 0.8);
    add(g, box(0.014, h - 0.03, 0.004), gap, 0, y0 + 0.015, d / 2 - 0.014); add(g, box(bw, 0.006, 0.004), gap, 0, y0 + h - 0.012, d / 2 - 0.014); add(g, box(bw, 0.006, 0.004), gap, 0, y0 + 0.006, d / 2 - 0.014);
    [-1, 1].forEach(function (s) {
      var p = grp(g, s * fw / 2, y0 + 0.015, d / 2 - 0.02); add(p, box(fw - 0.01, h - 0.03, 0.018), lea, 0, 0, 0.005);
      add(p, box(0.004, h - 0.05, 0.003), M.plain(0x6f6250, 0.6), 0, 0.01, 0.0235);
      parts(g).doors.push({ pivot: p, axis: 'x', open: 1.45 });
    });
    if (o.deco === 18) { // 左：橙色皮盒、深蓝细颈瓶、灰石球；右：白色异形瓶插枝、黑色小瓶
      add(g, rbox(0.17, 0.045, 0.11, 0.012, 0.006), M.leather(0xa9602f), -L / 2 + 0.26, ty, 0.02);
      add(g, LG([[0.001, 0], [0.032, 0], [0.036, 0.02], [0.03, 0.1], [0.012, 0.17], [0.01, 0.26], [0.013, 0.265], [0.001, 0.265]].map(function (q) { return new T.Vector2(q[0], q[1]); }), 24), M.lacquer(0x22344e, 0.2), -L / 2 + 0.47, ty, -0.02);
      add(g, ell(0.036, 0.036, 0.036), M.plain(0x9c9892, 0.3), -L / 2 + 0.6, ty + 0.036, 0.04);
      vase(g, L / 2 - 0.3, ty, -0.02, 0xf2ede4, 0.95, 'branch'); add(g, LG([[0.001, 0], [0.03, 0], [0.042, 0.03], [0.036, 0.07], [0.016, 0.095], [0.019, 0.105], [0.001, 0.105]].map(function (q) { return new T.Vector2(q[0], q[1]); }), 24), M.lacquer(0x1c1a19, 0.3), L / 2 - 0.5, ty, 0.05);
    } else { // 左：白色雕塑和小碗；右：蘑菇台灯
      add(g, new T.TorusKnotGeometry(0.09, 0.035, 80, 12, 2, 3), M.plain(0xe9e1d3, 0.6), -L / 2 + 0.35, y0 + h + 0.2, 0);
      add(g, cyl(0.07, 0.045, 0.035, 24), M.plain(0xe6dccb, 0.4), -L / 2 + 0.62, ty, 0.03); books(g, 0.45, ty, 0, 0.1); lamp(g, L / 2 - 0.34, ty, 0, 0.8);
    }
    return exact(g, 1, 0.55 / 0.57, 0.42 / 0.43);
  }
  function tvArt() { // 电视画面：湖上日落。天空渐变、太阳的光晕、被夕阳照亮底面的条状云、三层远山、水面倒影和波光
    return tex('tvart2', function () {
      var c = document.createElement('canvas'); c.width = 1024; c.height = 576; var g = c.getContext('2d'), W = 1024, H = 576, hz = 372, r = rng(4), k, x;
      var sky = g.createLinearGradient(0, 0, 0, hz); sky.addColorStop(0, '#27365f'); sky.addColorStop(0.38, '#6a5a86'); sky.addColorStop(0.66, '#d98a6a'); sky.addColorStop(0.86, '#f7b96b'); sky.addColorStop(1, '#fbd58f');
      g.fillStyle = sky; g.fillRect(0, 0, W, hz);
      var sx = 640, sy = hz - 24, gl = g.createRadialGradient(sx, sy, 0, sx, sy, 320); gl.addColorStop(0, 'rgba(255,246,220,1)'); gl.addColorStop(0.055, 'rgba(255,228,164,0.96)'); gl.addColorStop(0.28, 'rgba(255,172,98,0.42)'); gl.addColorStop(1, 'rgba(255,150,90,0)'); g.fillStyle = gl; g.fillRect(0, 0, W, hz);
      for (k = 0; k < 52; k++) {
        var cy = 30 + r() * 270, cw = 80 + r() * 260, ch = (4 + r() * 13) * (1 - cy / 420), cx = r() * W, lit = cy / 300, cg = g.createLinearGradient(0, cy - ch, 0, cy + ch);
        cg.addColorStop(0, 'rgba(58,52,90,' + (0.22 + 0.2 * r()).toFixed(2) + ')'); cg.addColorStop(1, 'rgba(255,' + Math.round(148 + 62 * lit) + ',' + Math.round(108 + 34 * lit) + ',' + (0.3 + 0.32 * r()).toFixed(2) + ')');
        g.fillStyle = cg; g.beginPath(); g.ellipse(cx, cy, cw, ch, 0, 0, 6.3); g.fill();
      }
      [['#8f6f88', 30, 96], ['#5f4868', 42, 61], ['#32283e', 27, 43]].forEach(function (m, i) {
        g.fillStyle = m[0]; g.beginPath(); g.moveTo(0, hz + 2);
        for (x = 0; x <= W; x += 6) g.lineTo(x, hz - m[1] * (0.3 + 0.7 * Math.abs(Math.sin(x / (m[2] * 2.3) + i * 1.7) * Math.cos(x / (m[2] * 0.9) + i))) * (0.55 + 0.45 * Math.min(1, Math.abs(x - sx) / 260)) - r() * 2.5);
        g.lineTo(W, hz + 2); g.fill();
      });
      g.save(); g.translate(0, hz); g.scale(1, -1); g.drawImage(c, 0, hz - (H - hz), W, H - hz, 0, -(H - hz), W, H - hz); g.restore();
      var wd = g.createLinearGradient(0, hz, 0, H); wd.addColorStop(0, 'rgba(26,24,52,0.18)'); wd.addColorStop(1, 'rgba(14,16,40,0.62)'); g.fillStyle = wd; g.fillRect(0, hz, W, H - hz);
      for (k = 0; k < 420; k++) {
        var wy = hz + 3 + Math.pow(r(), 1.4) * (H - hz - 4), dp = (wy - hz) / (H - hz), wl = (10 + r() * 60) * (0.4 + dp), wx = r() * W, near = Math.max(0, 1 - Math.abs(wx - sx) / (40 + 150 * dp));
        g.fillStyle = near > 0.25 && r() < 0.8 ? 'rgba(255,' + Math.round(206 + 30 * r()) + ',150,' + (0.2 + 0.55 * near * r()).toFixed(2) + ')' : (r() < 0.5 ? 'rgba(18,18,44,' + (0.1 + 0.2 * r()).toFixed(2) + ')' : 'rgba(255,190,150,' + (0.04 + 0.1 * r()).toFixed(2) + ')');
        g.fillRect(wx - wl / 2, wy, wl, 1 + dp * 1.6);
      }
      g.fillStyle = 'rgba(40,30,52,0.55)'; g.fillRect(0, hz - 1, W, 2.5);
      var vg = g.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, W * 0.62); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.28)'); g.fillStyle = vg; g.fillRect(0, 0, W, H);
      return c;
    }, 0);
  }
  function tv(inch) {
    var g = grp(), w = inch * 0.0254 * 0.8716, h = w * 9 / 16, y = 1.4 - h / 2;
    add(g, box(w + 0.02, h + 0.02, 0.035), M.plain(0x111111, 0.4), 0, y, 0.02);
    var t = new T.TextureLoader().load('tex/tv-lake.webp'); t.encoding = T.sRGBEncoding; t.wrapS = t.wrapT = T.ClampToEdgeWrapping; t.anisotropy = 8; // 效果图里电视上的那张湖面日落
    var scr = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ color: 0x0b0b0d, roughness: 0.15, metalness: 0.2 })); scr.position.set(0, y + h / 2 + 0.01, 0.0425); g.add(scr);
    parts(g).screen = { mesh: scr, off: scr.material, on: new T.MeshBasicMaterial({ map: t }) };
    return g;
  }

  // ---------- 椅 ----------
  function legs4(g, w, d, h, mat, r, splay) {
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (s) { add(g, cyl(r, r * 0.75, h, 10), mat, s[0] * w / 2, 0, s[1] * d / 2, s[1] * (splay || 0), 0, -s[0] * (splay || 0)); });
  }
  // ---------- 餐桌 ----------
  function dining(kind) {
    var g = grp();
    if (kind === 'round') {
      add(g, cyl(0.6, 0.6, 0.04, 56), M.oakL(), 0, 0.71, 0); coneBase(g);
      [PI / 4, 3 * PI / 4, 5 * PI / 4, 7 * PI / 4].forEach(function (a) { var c = chairBoucle(); c.position.set(Math.sin(a) * 0.82, 0, Math.cos(a) * 0.82); c.rotation.y = a + PI; g.add(c); parts(g).seats.push({ x: Math.sin(a) * 0.82, z: Math.cos(a) * 0.82, y: 0.48, face: a + PI }); });
      vase(g, 0.05, 0.75, 0, 0xcbbba2, 0.9, 'branch'); add(g, cyl(0.1, 0.07, 0.04, 20), M.plain(0xd9c7a8, 0.5), -0.25, 0.75, 0.1);
    } else {
      if (kind === 'marble') { add(g, rbox(2.0, 0.04, 0.9, 0.42, 0.012), M.calacatta(), 0, 0.71, 0); [-1, 1].forEach(function (e) { curvePlate(g, champD(), 0.185, 0.71, 2.9, e * 0.30, 0.02, e * PI / 2, 0.10); curvePlate(g, champD(), 0.105, 0.71, 2.7, e * 0.36, 0.16, e * PI / 2 + PI * 0.9, 0.09); }); }
      else { add(g, oval(2.0, 0.9, 0.04), M.oakL(), 0, 0.71, 0); coneBase(g, M.chrome()); } // MD-T887：木纹椭圆台面，镜面不锈钢锥形脚
      [[-0.5, 0.77, PI], [0.5, 0.77, PI], [-0.5, -0.77, 0], [0.5, -0.77, 0]].forEach(function (p) { var c = chairEames(); c.position.set(p[0], 0, p[1]); c.rotation.y = p[2]; g.add(c); parts(g).seats.push({ x: p[0], z: p[1], y: 0.5, face: p[2] }); });
      vase(g, 0, 0.75, 0, 0xd9cdb8, 1.1, 'branch'); fruitBowl(g, -0.42, 0.75, 0.05); if (kind !== 'marble') books(g, 0.45, 0.75, 0, 0);
    }
    return g;
  }

  // ---------- 书桌 ----------

  // ---------- 床（床头朝 -z）----------
  // 床尾搭毯：粗针织，横搭过床面，两侧各垂下一截，底边一排流苏
  function footThrow(g, c, y, z) { // 床尾搭毯：一整块软毯，顶面有几道起伏的褶，两侧垂下去，底边带流苏
    var kn = M.knit(c), w = 0.54, i, pr = [['b', 0, 0, 0, 0.945, 0.016, w / 2, 0.014, 0.035]];
    [-0.2, -0.07, 0.06, 0.19].forEach(function (dz, k) { pr.push(['e', k % 2 ? 0.05 : -0.04, 0.014, dz, 0.9, 0.017, 0.04, 0.035]); });
    [-1, 1].forEach(function (s) {
      pr.push(['b', s * 0.962, -0.13, 0, 0.014, 0.145, w / 2 - 0.01, 0.012, 0.045]);
      [-0.17, 0, 0.16].forEach(function (dz) { pr.push(['e', s * 0.968, -0.14, dz, 0.016, 0.13, 0.036, 0.035]); });
    });
    soft(g, 'throw2', pr, kn, { cell: 0.015 }, 0, y, z);
    [-1, 1].forEach(function (s) { for (i = 0; i < 14; i++) add(g, box(0.01, 0.045, 0.01), kn, s * 0.964, y - 0.29, z - w / 2 + 0.03 + i * (w - 0.06) / 13); });
  }
  // 床头柜上的小物：一侧是两本书和一副眼镜盒，另一侧是一杯水和小瓷碟
  function nsProps(g, x, y, k) {
    var z = -0.9 + 0.135, s = x < 0 ? 1 : -1, n = grp(g, x + s * 0.075, y, z);
    if (k) {
      var b1 = add(n, box(0.15, 0.022, 0.108), M.plain(0x6b5a4a, 0.7), 0, 0, 0), b2 = add(n, box(0.136, 0.018, 0.098), M.plain(0xd8cdbb, 0.7), 0.004, 0.022, 0.002); b1.rotation.y = 0.25; b2.rotation.y = 0.12;
      add(n, box(0.142, 0.014, 0.1), M.plain(0xf3efe6, 0.9), 0.006, 0.004, 0).rotation.y = 0.25; add(n, rbox(0.1, 0.02, 0.04, 0.018, 0.008), M.plain(0x2e2823, 0.45), 0.01, 0.04, 0.005).rotation.y = -0.3;
    } else {
      var gl = std('nsGlass', { color: 0xdfeae6, roughness: 0.05, transparent: true, opacity: 0.32 });
      add(n, cyl(0.031, 0.027, 0.098, 24), gl, 0, 0, 0); add(n, cyl(0.026, 0.023, 0.06, 24), std('nsWater', { color: 0xcfe2e6, roughness: 0.02, transparent: true, opacity: 0.45 }), 0, 0.004, 0);
      add(n, cyl(0.046, 0.034, 0.012, 28), M.plain(0xefe9dd, 0.3), -s * 0.012, 0, 0.085); add(n, cyl(0.006, 0.006, 0.004, 12), M.metal(0xd9b56a, 0.25), -s * 0.012, 0.012, 0.085);
    }
  }
  function bed(kind) {
    var g = grp(), white = M.linen(0xf4efe6);
    if (kind === 'cream' || kind === 'wing') {
      var bo = M.boucle(0xe9e1d3), hb = grp(g); if (!pre(g, 'bed-' + kind)) {
      if (kind === 'wing') soft(hb, 'bedWingHead2', [['p', 0, 0.5, -1.11, 1.2, 0.4, 0.12, 0.12, 0.1, 0]], bo, { cell: 0.03, bend: 0.32 }); // 蝴蝶床：床头高 900，两翼向前环抱
      else soft(hb, 'bedCreamHead4', [['p', 0, 0.54, -1.05, 1.15, 0.42, 0.1, 0.1, 0.09, 0]], bo, { cell: 0.03, bend: 0.2 }); // 床头宽 2300、高 960
      soft(g, 'bedCreamBase', [['p', 0, 0.19, 0.05, 1.0, 0.17, 1.1, 0.4, 0.12, 0]], bo, { cell: 0.03 });
      soft(g, 'bedDuvet', [['p', 0, 0.5, 0.3, 0.93, 0.055, 0.73, 0.14, 0.05, 0], ['e', -0.4, 0.5, 0.25, 0.42, 0.075, 0.6, 0.05], ['e', 0.42, 0.5, 0.35, 0.4, 0.075, 0.55, 0.05]], M.linen(0xdbd0be), { cell: 0.025 });
      add(g, rbox(1.8, 0.2, 2.0, 0.12, 0.05), white, 0, 0.3, kind === 'wing' ? 0.02 : 0.05);
      footThrow(g, 0xc6b7a0, 0.555, 0.66);
      tube(g, M.fabric(0xece4d6), [-0.9, 0.565, -0.38], [0.9, 0.565, -0.38], 0.032); tube(g, M.fabric(0xd9d0c2), [-0.86, 0.5, 1.0], [0.86, 0.5, 1.0], 0.006); [-1, 1].forEach(function (s) { tube(g, M.fabric(0xd9d0c2), [s * 0.9, 0.5, -0.3], [s * 0.9, 0.5, 0.96], 0.006); });
      bedPillow(g, 0x7d4a2e, -0.44, 0.78, -0.7, 0.7, -0.42); bedPillow(g, 0x7d4a2e, 0.44, 0.78, -0.7, 0.7, -0.42); pillow(g, 0xcbb9a0, 0, 0.7, -0.48, 0.48, -0.6); }
      [-1.46, 1.46].forEach(function (x, i) {
        var ns = grp(g, x, 0, -0.9), lq = M.leather(0xa39384);
        add(ns, cyl(0.24, 0.24, 0.49, 40), lq); [0.165, 0.33].forEach(function (y) { add(ns, cyl(0.242, 0.242, 0.006, 40), M.plain(0x6f6052), 0, y, 0); });
        [0.085, 0.25, 0.41].forEach(function (y) { add(ns, box(0.012, 0.05, 0.012), M.metal(0xc9b596, 0.3), 0, y - 0.025, 0.24); });
        lamp(g, x, 0.49, -0.9, 1); nsProps(g, x, 0.49, i);
      });
    } else {
      var ch = M.fabric(0x5b5755); if (!pre(g, 'bed-char')) {
      add(g, rbox(2.15, 0.2, 2.3, 0.06, 0.04), ch, 0, 0.04, 0.02);
      soft(g, 'bedCharHead2', [['b', -0.53, 0.575, -0.99, 0.52, 0.375, 0.14, 0.12, 0, -0.08], ['b', 0.53, 0.575, -0.99, 0.52, 0.375, 0.14, 0.12, 0.03, -0.08]], ch, { cell: 0.03 });
      add(g, rbox(1.8, 0.2, 2.0, 0.1, 0.05), white, 0, 0.24, 0.05); soft(g, 'bedDuvet2', [['p', 0, 0.455, 0.35, 0.93, 0.05, 0.7, 0.12, 0.045, 0], ['e', -0.4, 0.455, 0.3, 0.42, 0.07, 0.58, 0.05], ['e', 0.42, 0.455, 0.4, 0.4, 0.07, 0.53, 0.05]], white, { cell: 0.025 });
      footThrow(g, 0x8f8b85, 0.5, 0.7);
      bedPillow(g, 0xf4efe6, -0.45, 0.62, -0.77, 0.7, -0.62); bedPillow(g, 0xf4efe6, 0.45, 0.62, -0.77, 0.7, -0.62); pillow(g, 0xa9714c, 0.1, 0.56, -0.52, 0.46, -0.6); }
      [-1.46, 1.46].forEach(function (x, i) {
        var ns = grp(g, x, 0, -0.9); add(ns, fluted(0.22, 0.47, 36), M.flat(0xa7a097)); add(ns, cyl(0.23, 0.23, 0.03, 40), M.walnut(), 0, 0.47, 0);
        lamp(g, x, 0.5, -0.9, 0.9, 'globe'); nsProps(g, x, 0.5, i);
      });
    }
    parts(g).lie = { x: 0.6, z: 1.06, y: kind !== 'char' ? 0.6 : 0.52 }; parts(g).seats = [{ x: 0, z: 1.05, y: kind !== 'char' ? 0.5 : 0.44, face: 0 }];
    return g;
  }

  // ---------- 玄关台（背靠墙，正面 +z）----------

  // ---------- 配件 ----------
  var rugT = null;
  function rugTex() { if (rugT) return rugT; var s = 512, c = document.createElement('canvas'); c.width = c.height = s; var g = c.getContext('2d'), r = rng(53), x, y;
    g.fillStyle = '#d8d2c8'; g.fillRect(0, 0, s, s);
    for (y = 0; y < s; y += 8) for (x = (y / 8 % 2) * 8 - 8; x < s; x += 16) { var v = 222 + Math.floor(r() * 30); g.fillStyle = 'rgb(' + v + ',' + v + ',' + (v - 5) + ')'; g.beginPath(); g.ellipse(x + 8, y + 4, 7.5, 3.4, 0, 0, 6.3); g.fill(); g.strokeStyle = 'rgba(120,110,96,0.35)'; g.lineWidth = 1; g.stroke(); }
    rugT = new T.CanvasTexture(c); rugT.wrapS = rugT.wrapT = T.RepeatWrapping; rugT.encoding = T.sRGBEncoding; rugT.anisotropy = 8; return rugT; }
  function floorlamp() {
    var g = grp(), bz = M.metal(0x5a4634, 0.4); add(g, cyl(0.15, 0.16, 0.02, 24), bz); add(g, cyl(0.012, 0.012, 1.55, 8), bz);
    var glow = M.glow(); var sh = new T.Mesh(new T.SphereGeometry(0.2, 64, 28, 0, 2 * PI, 0, PI / 2), bz.clone()); sh.material.side = T.DoubleSide; sh.position.set(0, 1.45, 0); sh.castShadow = true; g.add(sh);
    var bulb = add(g, ell(0.06, 0.06, 0.06), glow, 0, 1.5, 0); bulb.castShadow = false; var disc = add(g, cyl(0.185, 0.185, 0.004, 32), glow, 0, 1.452, 0); disc.castShadow = false;
    var pl = new T.PointLight(0xffc98a, 0, 5.5, 2); pl.position.set(0, 1.36, 0); g.add(pl); parts(g).lights.push({ light: pl, glow: glow, power: 1.9 });
    return g;
  }
  function plinth() { var g = grp(); add(g, rbox(0.34, 0.75, 0.34, 0.01, 0.005), M.trav()); var k = new T.Mesh(new T.TorusKnotGeometry(0.1, 0.045, 90, 14, 2, 3), M.plain(0xece4d6, 0.6)); k.position.set(0, 0.95, 0); k.castShadow = true; g.add(k); return g; }
  function shelfTree() { // 通顶旋转书架：上下转盘固定，立柱带着 19 格书一起转
    var g0 = grp(), wn = M.walnut(), r = rng(8), H = 2.73, g = grp(g0); add(g0, cyl(0.17, 0.19, 0.022, 40), wn); add(g0, cyl(0.1, 0.085, 0.02, 32), wn, 0, H - 0.02, 0); add(g, cyl(0.032, 0.045, H - 0.024, 24), wn, 0, 0.023, 0); parts(g0).spin = g;
    var BC = [0xe4dccb, 0x7a3f1e, 0x3a2e28, 0xb8a48c, 0xd8d3c8, 0x56645c, 0xa4582f, 0x2f3a48, 0xc9b27e], pg = M.plain(0xefe8d8, 0.9);
    for (var i = 0; i < 19; i++) { var a = i * 2.2, y = 0.32 + i * 0.122, s = grp(g, Math.sin(a) * 0.14, y, Math.cos(a) * 0.14, a); add(s, rbox(0.23, 0.016, 0.18, 0.02, 0.004), wn, 0, 0, 0.05); add(s, rbox(0.016, 0.16, 0.18, 0.006, 0.004), wn, -0.105, 0, 0.05);
      var x = -0.094, n = 3 + Math.floor(r() * 3); for (var b = 0; b < n && x < 0.05; b++) { var bw = 0.016 + r() * 0.018, bh = 0.092 + r() * 0.012, bd = 0.112 + r() * 0.03, bk = grp(s, x + bw / 2, 0.016, 0.055 + r() * 0.01, 0), c = M.plain(BC[Math.floor(r() * 9)], 0.62); // 书：硬壳封面、略微凹进去的书页、书脊两道细线
        [-1, 1].forEach(function (q) { add(bk, box(0.0022, bh, bd), c, q * (bw / 2 - 0.0011), 0, 0); }); add(bk, rbox(bw, bh, 0.006, 0.0015, 0.001), c, 0, 0, bd / 2 - 0.003); add(bk, box(bw - 0.0044, bh - 0.006, bd - 0.008), pg, 0, 0.003, -0.001); if (r() > 0.4) [0.72, 0.80].forEach(function (q) { add(bk, box(bw * 0.8, 0.0016, 0.0008), M.plain(0xd9c48a, 0.4), 0, bh * q, bd / 2 + 0.0002); }); if (b === n - 1 && r() > 0.35) bk.rotation.z = 0.13; x += bw + 0.0012; } }
    return g0;
  }
  function artTex(kind) {
    return tex('art' + kind, function () {
      return canvas(256, function (g, s) {
        var r = rng(kind.length * 13), i;
        if (kind === 'water') { g.fillStyle = '#7f9c8c'; g.fillRect(0, 0, s, s); var cs = ['#9fb7c9', '#5f8468', '#c9d6b0', '#e7c7c9', '#4f6f7f', '#b7c99a', '#f1e3d0']; for (i = 0; i < 420; i++) { g.fillStyle = cs[Math.floor(r() * cs.length)]; g.globalAlpha = 0.25 + r() * 0.4; g.beginPath(); g.ellipse(r() * s, r() * s, 4 + r() * 16, 2 + r() * 5, (r() - 0.5) * 0.5, 0, 6.3); g.fill(); } }
        else if (kind === 'patch') { g.fillStyle = '#d9c7a8'; g.fillRect(0, 0, s, s); var pc = ['#e9dcc6', '#b98a55', '#8a5a30', '#d2b58c', '#f1e8d8', '#a5764a', '#c9a878']; for (var py = 0; py < 3; py++) for (var px = 0; px < 5; px++) { g.fillStyle = pc[Math.floor(r() * pc.length)]; g.fillRect(px * s / 5 + r() * 6, py * s / 3 + r() * 6, s / 5 + 4, s / 3 + 4); } for (i = 0; i < 300; i++) { g.fillStyle = 'rgba(255,255,255,0.06)'; g.fillRect(r() * s, r() * s, 2 + r() * 10, 1 + r() * 3); } }
        else if (kind === 'sand') { var k2 = g.createLinearGradient(0, 0, 0, s); k2.addColorStop(0, '#e6dac6'); k2.addColorStop(0.5, '#d9c9ae'); k2.addColorStop(0.62, '#b9a07c'); k2.addColorStop(1, '#e2d5bf'); g.fillStyle = k2; g.fillRect(0, 0, s, s); for (i = 0; i < 220; i++) { g.fillStyle = r() > .5 ? '#f4ecdc' : '#a89070'; g.globalAlpha = 0.1 + r() * 0.18; g.beginPath(); g.ellipse(r() * s, s * 0.35 + r() * s * 0.45, 14 + r() * 50, 2 + r() * 7, 0, 0, 6.3); g.fill(); } }
        else if (kind === 'cloud') { g.fillStyle = '#5a3a22'; g.fillRect(0, 0, s, s); for (i = 0; i < 260; i++) { var cx2 = r() * s, cy2 = r() * s, lit = cx2 / s + (1 - cy2 / s) * 0.4 > 0.75; g.fillStyle = lit ? '#efe6d6' : (r() > .5 ? '#7a4f2c' : '#3a2416'); g.globalAlpha = 0.12 + r() * 0.25; g.beginPath(); g.ellipse(cx2, cy2, 10 + r() * 34, 6 + r() * 16, r() * 3, 0, 6.3); g.fill(); } }
        else if (kind === 'landscape') { var k = g.createLinearGradient(0, 0, 0, s); k.addColorStop(0, '#c9b089'); k.addColorStop(0.55, '#ecd9b4'); k.addColorStop(0.6, '#8a6f4a'); k.addColorStop(1, '#5a4530'); g.fillStyle = k; g.fillRect(0, 0, s, s); for (i = 0; i < 160; i++) { g.fillStyle = r() > .5 ? '#f4ead2' : '#a58a62'; g.globalAlpha = 0.12 + r() * 0.2; g.beginPath(); g.ellipse(r() * s, r() * s * 0.55, 10 + r() * 40, 3 + r() * 9, 0, 0, 6.3); g.fill(); } }
        else { g.fillStyle = '#e2d5bd'; g.fillRect(0, 0, s, s); for (i = 0; i < 520; i++) { g.strokeStyle = r() > .5 ? '#f6efe0' : '#bca683'; g.globalAlpha = 0.2 + r() * 0.4; g.lineWidth = 1 + r() * 3; g.beginPath(); var x = r() * s, y = r() * s; g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 40, y + (r() - 0.5) * 40); g.stroke(); } }
        g.globalAlpha = 1;
      });
    }, 0);
  }
  // ---------- 业主供货册款（尺寸取自询价表，外形按前期效果图做示意）----------
  var BLK = function () { return M.plain(0x1c1a19, 0.45); };
  function sofaBox(o) {
    var g = grp(), f = (o.leather ? M.leather : M.fabric)(o.c), L = o.L, D = o.D, lg = o.leg || 0, aw = o.arm || 0.2, n = o.n || 3, nb = o.nb || n, H = o.H, r = o.r || 0.05, i;
    if (lg) [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (s) { add(g, cyl(0.016, 0.012, lg, 8), BLK(), s[0] * (L / 2 - 0.12), 0, s[1] * (D / 2 - 0.12)); });
    add(g, rbox(L, 0.17, D, r, 0.03), o.base ? M.fabric(o.base) : f, 0, lg, 0);
    add(g, rbox(L, H - lg - 0.1, 0.16, r, 0.04), f, 0, lg, -D / 2 + 0.08);
    var iw = (L - 2 * aw) / n, bw = (L - 2 * aw) / nb;
    for (i = 0; i < n; i++) add(g, rbox(iw - 0.012, 0.17, D - 0.3, 0.06, 0.045), f, -L / 2 + aw + iw * (i + 0.5), lg + 0.14, 0.13);
    for (i = 0; i < nb; i++) add(g, rbox(bw - 0.02, H - lg - 0.3, 0.2, 0.08, 0.06), f, -L / 2 + aw + bw * (i + 0.5), lg + 0.3, -D / 2 + 0.26, -0.13);
    [-1, 1].forEach(function (s) { add(g, rbox(aw, (o.armH || H - 0.1) - lg, D, Math.min(r, aw / 2), 0.04), o.side ? M.fabric(o.side) : f, s * (L / 2 - aw / 2), lg, 0); });
    pillow(g, o.p1 || 0xd9cdb8, -L / 2 + aw + 0.3, lg + 0.5, 0, 0.44); pillow(g, o.p2 || 0x6a3819, L / 2 - aw - 0.3, lg + 0.5, 0, 0.44);
    var xs = n > 2 ? [-L / 3.2, 0, L / 3.2] : [-L / 4.5, L / 4.5]; parts(g).seats = xs.map(function (x) { return { x: x, z: 0.2, y: lg + 0.44, face: 0 }; });
    return g;
  }
  function sofaPebble() {
    var g = grp(), bo = M.boucle(0xcdc1af);
    soft(g, 'sofaPebble', [['e', -0.62, 0.27, 0.07, 0.82, 0.24, 0.46, 0], ['e', 0.68, 0.27, 0.05, 0.74, 0.24, 0.44, 0.08], ['e', -0.72, 0.53, -0.25, 0.6, 0.27, 0.2, 0.1], ['e', 0.88, 0.53, -0.25, 0.42, 0.27, 0.2, 0.1]], bo, { cell: 0.03 });
    add(g, rbox(2.4, 0.08, 0.6, 0.3, 0.03), M.plain(0x3a2e28, 0.6), 0, 0, 0);
    parts(g).seats = [{ x: -0.6, z: 0.15, y: 0.5, face: 0 }, { x: 0.65, z: 0.15, y: 0.5, face: 0 }]; return g;
  }
  function ctStar() { var g = grp(), ch = M.metal(0xc9c6c0, 0.2); add(g, oval(0.7, 0.55, 0.03), M.plain(0x1e1b19, 0.3), 0, 0.35, 0); add(g, cyl(0.02, 0.035, 0.34, 12), ch, 0, 0.01, 0); for (var i = 0; i < 4; i++) add(g, box(0.035, 0.02, 0.26), ch, Math.sin(i * PI / 2) * 0.13, 0, Math.cos(i * PI / 2) * 0.13, 0, i * PI / 2); return g; }
  function ctWood(w, d, h, mat, kind) {
    var g = grp();
    if (kind === 'block') { add(g, rbox(w, 0.06, d, 0.06, 0.012), mat, 0, h - 0.06, 0); add(g, rbox(w * 0.3, h - 0.06, d * 0.7, 0.03, 0.01), mat, -w * 0.25, 0, 0); add(g, rbox(w * 0.3, h - 0.06, d * 0.7, 0.03, 0.01), mat, w * 0.25, 0, 0); }
    else if (kind === 'splay') { add(g, rbox(w, 0.05, d, 0.03, 0.01), mat, 0, h - 0.05, 0); add(g, box(w * 0.5, 0.004, 0.14), M.plain(0xe6dccb, 0.5), 0.1, h, 0, 0, 0.5); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (s) { add(g, cyl(0.018, 0.01, h - 0.04, 8), M.metal(0xb89a62, 0.35), s[0] * w * 0.36, 0, s[1] * d * 0.3, s[1] * 0.2, 0, -s[0] * 0.28); }); }
    else { add(g, rbox(w, h - 0.1, d, 0.03, 0.012), mat, 0, 0.1, 0); add(g, box(w - 0.16, 0.1, d - 0.16), M.plain(0x2a211a, 0.6), 0, 0, 0); }
    books(g, -w * 0.15, h, 0); add(g, cyl(0.07, 0.05, 0.06, 16), M.plain(0x3a2e28, 0.4), w * 0.2, h, 0.05); return g;
  }
  function ctOvalPed() { var g = grp(); add(g, oval(1.55, 0.63, 0.04), M.marbleW(), 0, 0.315, 0); add(g, rbox(0.55, 0.315, 0.26, 0.13, 0.01), M.plain(0x1e1b19, 0.4), 0, 0, 0); add(g, cyl(0.1, 0.07, 0.04, 16), M.metal(0x8a6a48, 0.4), 0.2, 0.355, 0); return g; }
  function tvcBox(o) {
    var g = grp(), L = o.L, d = o.d, H = o.H, lg = o.leg || 0.14, bh = H - lg, n = o.nd || 4, dw = (L - 0.05) / n, i;
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (s) { add(g, cyl(0.014, 0.01, lg, 8), BLK(), s[0] * (L / 2 - 0.25), 0, s[1] * (d / 2 - 0.06)); });
    add(g, rbox(L, bh, d - 0.03, o.r || 0.012, 0.006), o.shell, 0, lg, -0.015);
    if (o.top) add(g, rbox(L + 0.01, 0.025, d + 0.005, o.r || 0.012, 0.006), o.top, 0, H - 0.005, 0);
    for (i = 0; i < n; i++) { var left = i % 2 === 0, p = grp(g, -L / 2 + 0.025 + dw * (i + (left ? 0 : 1)), lg + 0.03, d / 2 - 0.02); add(p, box(dw - 0.008, bh - 0.06, 0.018), o.door, (left ? 1 : -1) * dw / 2, 0, 0); parts(g).doors.push({ pivot: p, axis: 'y', open: left ? -1.7 : 1.7 }); }
    potPlant(g, L * 0.36, H + (o.top ? 0.02 : 0), 0, 1.1, 'blade'); return g;
  }
  function diningRect(o) {
    var g = grp(), L = o.L, W = o.W;
    add(g, rbox(L, 0.045, W, o.r || 0.03, 0.012), o.top, 0, 0.705, 0);
    if (o.legs === 'slab') [-1, 1].forEach(function (s) { add(g, rbox(0.07, 0.705, W * 0.78, 0.02, 0.01), o.leg, s * (L / 2 - 0.22), 0, 0); });
    else [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (s) { add(g, cyl(0.035, 0.02, 0.71, 12), o.leg, s[0] * (L / 2 - 0.14), 0, s[1] * (W / 2 - 0.1), s[1] * 0.07, 0, -s[0] * 0.1); });
    var zc = W / 2 + 0.32; [[-L / 4, zc, PI], [L / 4, zc, PI], [-L / 4, -zc, 0], [L / 4, -zc, 0]].forEach(function (p) { var c = chairSide(o.chair); c.position.set(p[0], 0, p[1]); c.rotation.y = p[2]; g.add(c); parts(g).seats.push({ x: p[0], z: p[1], y: 0.5, face: p[2] }); });
    vase(g, 0, 0.75, 0, 0x3a2e28, 0.9, 'branch'); return g;
  }
  function nsBox(g, x, z, body, top, legs) { var n = grp(g, x, 0, z), y = legs ? 0.14 : 0.03; if (legs) legs4(n, 0.4, 0.3, 0.14, BLK(), 0.014, 0.05); else add(n, cyl(0.17, 0.17, 0.03, 20), M.metal(0x9a8a72, 0.4)); add(n, rbox(0.52, 0.44 - y + 0.03, 0.42, 0.06, 0.01), body, 0, y, 0); add(n, rbox(0.54, 0.025, 0.44, 0.06, 0.008), top, 0, 0.47, 0); add(n, box(0.4, 0.006, 0.01), BLK(), 0, 0.27, 0.212); }
  function nsCyl(g, x, z, body, top) { var n = grp(g, x, 0, z); add(n, cyl(0.23, 0.23, 0.47, 30), body); add(n, cyl(0.245, 0.245, 0.025, 36), top, 0, 0.47, 0); }
  function bedBox(o) {
    var g = grp(), f = (o.leather ? M.leather : M.fabric)(o.c), W = o.W, Lg = o.L, lg = o.leg || 0, bH = o.baseH || 0.2, white = M.linen(0xf4efe6), H = o.H, zb = -Lg / 2, i;
    if (lg) [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (s) { add(g, cyl(0.02, 0.014, lg, 8), BLK(), s[0] * (W / 2 - 0.08), 0, s[1] * (Lg / 2 - 0.1)); });
    add(g, rbox(W, bH, Lg, 0.04, 0.02), o.frame || f, 0, lg, 0);
    var mw = Math.min(W - 0.12, 1.82), my = lg + bH - 0.03;
    add(g, rbox(mw, 0.2, Lg - 0.3, 0.09, 0.05), white, 0, my, 0.1); add(g, rbox(mw + 0.03, 0.09, Lg * 0.6, 0.09, 0.045), white, 0, my + 0.17, Lg * 0.16); add(g, rbox(mw + 0.08, 0.035, 0.6, 0.05, 0.015), M.fabric(o.throwC || 0x8d8172), 0, my + 0.26, Lg * 0.24);
    if (o.hb === 'channel') { var n = Math.round(W / 0.15), w = W / n; for (i = 0; i < n; i++) add(g, rbox(w - 0.006, H - lg, 0.13, 0.05, 0.035), f, -W / 2 + w * (i + 0.5), lg, zb + 0.07); }
    else { add(g, rbox(W, H - lg - 0.06, 0.07, 0.03, 0.015), o.frame || f, 0, lg, zb + 0.035); [-1, 1].forEach(function (s) { add(g, rbox(W / 2 - 0.03, H - lg - bH - 0.02, 0.16, 0.07, 0.06), o.pad ? M.fabric(o.pad) : f, s * W / 4, lg + bH + (s > 0 && o.hilo ? -0.08 : 0), zb + 0.15, -0.09); }); }
    bedPillow(g, 0xf4efe6, -mw / 4, my + 0.37, zb + 0.4, 0.7, -0.62); bedPillow(g, 0xf4efe6, mw / 4, my + 0.37, zb + 0.4, 0.7, -0.62); pillow(g, o.throwC || 0x8d8172, 0.1, my + 0.3, zb + 0.62, 0.42, -0.6);
    var nx = W / 2 + 0.32, nz = zb + 0.26; [-nx, nx].forEach(function (x) { o.ns(g, x, nz); }); lamp(g, -nx, 0.5, nz, 0.95, 'shade'); lamp(g, nx, 0.5, nz, 0.95, 'shade');
    parts(g).lie = { x: mw / 4 + 0.12, z: Lg / 2 - 0.08, y: my + 0.2 }; parts(g).seats = [{ x: 0, z: Lg / 2 - 0.12, y: my + 0.24, face: 0 }]; return g;
  }
  function officeChair(wood) {
    var g = grp(), bl = M.leather(0x1e1b19), ch = M.metal(0xb9b6b0, 0.25);
    for (var i = 0; i < 5; i++) add(g, box(0.035, 0.03, 0.3), ch, Math.sin(i * 1.2566) * 0.15, 0.04, Math.cos(i * 1.2566) * 0.15, 0, i * 1.2566);
    add(g, cyl(0.025, 0.025, 0.36, 10), ch, 0, 0.05, 0); add(g, rbox(0.54, 0.1, 0.52, 0.12, 0.04), bl, 0, 0.4, 0); add(g, rbox(0.52, 0.62, 0.1, 0.06, 0.04), bl, 0, 0.46, -0.24, -0.16);
    [-0.29, 0.29].forEach(function (x) { add(g, rbox(0.05, 0.04, 0.36, 0.02, 0.01), wood ? M.walnut() : bl, x, 0.62, -0.02); add(g, box(0.02, 0.14, 0.02), ch, x, 0.49, 0.08); });
    return g;
  }
  function deskRect(o) {
    var g = grp(), wn = M.walnut(), L = o.L, D = o.D;
    add(g, rbox(L, 0.045, D, 0.02, 0.01), wn, 0, 0.705, 0);
    if (o.kind === 'fold') { add(g, rbox(0.06, 0.705, D * 0.9, 0.02, 0.01), wn, L / 2 - 0.2, 0, 0, 0, 0, 0.22); add(g, box(0.5, 0.03, D * 0.8), BLK(), -L / 2 + 0.4, 0, 0); add(g, box(0.03, 0.705, D * 0.8), BLK(), -L / 2 + 0.25, 0, 0, 0, 0, -0.28); add(g, box(0.5, 0.12, D * 0.7), BLK(), -L / 2 + 0.45, 0.58, 0); }
    else { [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (s) { add(g, cyl(0.03, 0.016, 0.71, 10), wn, s[0] * (L / 2 - 0.12), 0, s[1] * (D / 2 - 0.08), s[1] * 0.05, 0, -s[0] * 0.12); }); add(g, rbox(0.03, 0.34, D * 0.8, 0.01, 0.005), M.leather(0x9a4f25), L / 2 - 0.02, 0.38, 0); add(g, box(L * 0.5, 0.07, D * 0.8), wn, -0.1, 0.63, 0); }
    var c = officeChair(o.kind !== 'fold'); c.position.set(0, 0, D / 2 + 0.38); c.rotation.y = PI; g.add(c); parts(g).seats = [{ x: 0, z: D / 2 + 0.38, y: 0.5, face: PI }];
    lamp(g, -L / 2 + 0.3, 0.75, -D / 4, 1, 'globe'); books(g, 0.25, 0.75, 0, 0); potPlant(g, L / 2 - 0.22, 0.75, -D / 4, 1, 'blade'); return g;
  }
  function consoleFrame() { var g = grp(), bl = BLK(); add(g, box(0.72, 0.09, 0.31), M.plain(0x6b6158, 0.5), -0.265, 0.67, 0); add(g, box(0.53, 0.09, 0.31), M.metal(0xa88f5e, 0.4), 0.36, 0.67, 0); [-0.56, 0.56].forEach(function (x) { [-0.13, 0.13].forEach(function (z) { add(g, box(0.025, 0.67, 0.025), bl, x, 0, z); }); add(g, box(0.025, 0.025, 0.28), bl, x, 0, 0); }); vase(g, -0.35, 0.76, 0, 0xf1ece3, 1.1, 'branch'); add(g, cyl(0.09, 0.06, 0.03, 16), M.plain(0xe2d6c0, 0.5), 0.35, 0.76, 0); return g; }
  function shelfUnit() {
    var g = grp(), wn = M.oak(), r = rng(44); [-0.42, 0.02, 0.44].forEach(function (x, i) { add(g, rbox(0.2, i === 1 ? 1.2 : 1.86, 0.34, 0.1, 0.01), wn, x, i === 1 ? 0.3 : 0, 0); });
    [0.35, 0.72, 1.08, 1.45, 1.8].forEach(function (y, i) { add(g, box(i % 2 ? 0.7 : 1.1, 0.025, 0.36), BLK(), i % 2 ? 0.2 : 0, y, 0); if (i < 4) for (var b = 0; b < 3; b++) add(g, box(0.03 + r() * 0.02, 0.16 + r() * 0.06, 0.2), M.plain([0xd9cdb8, 0x6a3819, 0x3a2e28][b], 0.7), -0.2 + b * 0.05 + (i % 2) * 0.3, y + 0.0125, 0); });
    return g;
  }

  // ---------- 18 户型三套方案里新增的款 ----------
  function sofaTrack() { // 方案二：直排沙发，矮方扶手，一整条坐垫，四只松软的大靠包斜靠在矮背上（效果图）
    var c = 0xd4d0cb, g = grp(), fb = M.boucle(c), L = 3.0, D = 1.0, pr = [['b', 0, 0.2, 0, L / 2, 0.13, D / 2, 0.05, 0], ['b', 0, 0.42, -D / 2 + 0.1, L / 2, 0.26, 0.1, 0.06, 0.02]];
    [-1, 1].forEach(function (s) { pr.push(['b', s * (L / 2 - 0.09), 0.36, 0, 0.09, 0.24, D / 2, 0.055, 0.02]); });
    pr.push(['b', 0, 0.4, 0.1, 1.3, 0.09, 0.38, 0.07, 0.025]);
    soft(g, 'sofaTrack3', pr, fb, { cell: 0.028, lump: 0.005, lf: 6 });
    tube(g, M.fabric(0xc4bfb8), [-L / 2 + 0.22, 0.335, D / 2 - 0.006], [L / 2 - 0.22, 0.335, D / 2 - 0.006], 0.006); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (s) { add(g, box(0.06, 0.07, 0.06), M.plain(0x2a2420, 0.5), s[0] * (L / 2 - 0.1), 0, s[1] * (D / 2 - 0.1)); });
    [[-1.0, -0.2, 0.1], [-0.36, -0.17, -0.07], [0.36, -0.17, 0.06], [1.0, -0.2, -0.1]].forEach(function (q) { soft(g, 'pilBig4', [['b', 0, 0.25, 0, 0.31, 0.25, 0.06, 0.07, 0], ['e', 0, 0.25, 0, 0.26, 0.2, 0.135, 0.1]], fb, { cell: 0.022, lump: 0.008, lf: 10 }, q[0], 0.385, q[1], -0.2, q[2]); });
    pillow(g, 0x8f7a62, -0.48, 0.665, 0.07, 0.42, -0.34, 0.22, 'velvet'); pillow(g, 0x8c8478, 0.48, 0.665, 0.06, 0.42, -0.32, -0.16, 'knit');
    sofaThrow(g, 0x9c8f7d, 'thrTrack', ['t', L / 2 - 0.09, 0.39, 0.12, 0.112, 0.235, 0.2, 0.075], ['b', 1.15, 0.5, 0.12, 0.18, 0.016, 0.2, 0.014, 0.03]);
    g.scale.set(1.1 * 3.3 / 3.317, 0.85, 1.02 * 1.02 / 1.033); parts(g).seats = [-0.95, 0, 0.95].map(function (x) { return { x: x, z: 0.2, y: 0.43, face: 0 }; }); return g; // 整体放到 3300 × 1020 × 700
  }
  function slabLeg(w, h, t, mat) { // 带椭圆镂空的板脚
    var s = new T.Shape(), r = 0.03, x = -w / 2, y = 0; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -PI / 2, 0, false); s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, PI / 2, false); s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, PI / 2, PI, false); s.lineTo(x, y + r); s.absarc(x + r, y + r, r, PI, 1.5 * PI, false);
    var hole = new T.Path(); hole.absellipse(0, h * 0.5, w * 0.2, h * 0.32, 0, 2 * PI, true, 0); s.holes.push(hole);
    var geo = new T.ExtrudeGeometry(s, { depth: t, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2, curveSegments: 20 }); geo.translate(0, 0, -t / 2); return new T.Mesh(geo, mat);
  }
  function diningTrav() { // 方案一：洞石长桌 + 胡桃镂空板脚 + 弧背椅
    var g = grp(); add(g, rbox(1.8, 0.05, 0.9, 0.03, 0.012), M.crema(), 0, 0.7, 0);
    [-0.68, 0.68].forEach(function (x) { var l = slabLeg(0.72, 0.7, 0.07, M.walnut()); l.rotation.y = PI / 2; l.position.set(x, 0, 0); l.castShadow = true; l.receiveShadow = true; g.add(l); });
    [[-0.42, 0.75, PI], [0.42, 0.75, PI], [-0.42, -0.75, 0], [0.42, -0.75, 0]].forEach(function (p) { var c = chairBand(); c.position.set(p[0], 0, p[1]); c.rotation.y = p[2]; g.add(c); parts(g).seats.push({ x: p[0], z: p[1], y: 0.5, face: p[2] }); });
    vase(g, 0, 0.75, 0, 0xd9cdb8, 1.1, 'branch'); fruitBowl(g, -0.45, 0.75, 0.05); return g;
  }
  function nsRound(g, x, z, big) { var ns = grp(g, x, 0, z), lq = M.leather(0xa39384); add(ns, cyl(0.24, 0.24, 0.49, 40), lq); [0.165, 0.33].forEach(function (y) { add(ns, cyl(0.242, 0.242, 0.006, 40), M.plain(0x6f6052), 0, y, 0); }); [0.085, 0.25, 0.41].forEach(function (y) { add(ns, box(0.012, 0.05, 0.012), M.metal(0xc9b596, 0.3), 0, y - 0.025, 0.24); }); lamp(g, x, 0.49, z, 1); }
  function bedSoft(kind) { // 方案二：方格拉扣床头；方案三：双靠包床头 + 竖纹床头柜
    var g = grp(), tuft = kind === 'tuft', c = tuft ? 0xb7aa9b : 0xdcd2c2, fb = M.boucle(c), white = M.linen(0xf4efe6), pr = [], i, j; if (!pre(g, 'bed-' + kind)) {
    soft(g, 'bedBase2' + kind, [['p', 0, 0.17, 0.01, 1.0, 0.15, 1.08, tuft ? 0.08 : 0.2, 0.06, 0]], fb, { cell: 0.03 });
    if (tuft) { pr.push(['b', 0, 0.53, -1.16, 1.15, 0.43, 0.05, 0.04, 0]); for (i = 0; i < 7; i++) for (j = 0; j < 4; j++) add(g, rbox(0.318, 0.203, 0.13, 0.042, 0.04), fb, (i - 3) * 0.3265, 0.212 + j * 0.2115, -1.085); } // 床头宽 2300、高 960
    else { pr.push(['b', -0.5, 0.62, -1.13, 0.49, 0.37, 0.095, 0.07, 0, -0.06], ['b', 0.5, 0.62, -1.13, 0.49, 0.37, 0.095, 0.07, 0.02, -0.06]); [[-0.85, -1], [0.85, -1], [-0.85, 1.05], [0.85, 1.05]].forEach(function (p) { add(g, box(0.09, 0.06, 0.09), M.plain(0x3a2e28, 0.5), p[0], 0, p[1]); }); }
    soft(g, 'bedHead5' + kind, pr, fb, { cell: 0.028 });
    add(g, rbox(1.8, 0.2, 2.0, 0.1, 0.05), white, 0, 0.28, 0.05); soft(g, 'bedDuvet2', [['p', 0, 0.455, 0.35, 0.93, 0.05, 0.7, 0.12, 0.045, 0], ['e', -0.4, 0.455, 0.3, 0.42, 0.07, 0.58, 0.05], ['e', 0.42, 0.455, 0.4, 0.4, 0.07, 0.53, 0.05]], M.linen(tuft ? 0xc2b5a3 : 0xe0d6c6), { cell: 0.025 }, 0, 0.04, 0);
    footThrow(g, tuft ? 0xb3a591 : 0xc6b7a0, 0.545, 0.68);
    tube(g, M.fabric(tuft ? 0xd6c9b6 : 0xece4d6), [-0.9, 0.53, -0.36], [0.9, 0.53, -0.36], 0.03); tube(g, M.fabric(0xd9d0c2), [-0.86, 0.48, 1.05], [0.86, 0.48, 1.05], 0.006); [-1, 1].forEach(function (s) { tube(g, M.fabric(0xd9d0c2), [s * 0.9, 0.48, -0.3], [s * 0.9, 0.48, 1.01], 0.006); });
    pillow(g, tuft ? 0xb9ab98 : 0xf4efe6, -0.45, 0.63, -0.78, 0.62, -0.5); pillow(g, tuft ? 0xb9ab98 : 0xf4efe6, 0.45, 0.63, -0.78, 0.62, -0.5); pillow(g, tuft ? 0x4a4038 : 0x8a6a52, -0.15, 0.6, -0.58, 0.46, -0.6); pillow(g, tuft ? 0xe6ddcf : 0xd6c9b6, 0.25, 0.6, -0.55, 0.42, -0.6); }
    [-1.46, 1.46].forEach(function (x, k) { nsProps(g, x, tuft ? 0.49 : 0.5, k); if (tuft) nsRound(g, x, -0.9, !k); else { var ns = grp(g, x, 0, -0.9); add(ns, fluted(0.22, 0.47, 36), M.flat(0xa7a097)); add(ns, cyl(0.23, 0.23, 0.03, 40), M.walnut(), 0, 0.47, 0); add(g, cyl(0.045, 0.06, 0.16, 16), M.metal(0xc9a56a, 0.3), x, 0.5, -0.9); lamp(g, x, 0.5, -0.9, 0.95); } });
    parts(g).lie = { x: 0.6, z: 1.06, y: 0.56 }; parts(g).seats = [{ x: 0, z: 1.05, y: 0.48, face: 0 }]; return g;
  }

  // ================= 重做：植物花艺、椅子、台面石纹 =================
  var geoC = {};
  function sharedGeo(key, make) { var g = geoC[key]; if (!g) { g = geoC[key] = make(); g.userData.shared = true; } return g; }
  function leafGeo() { return sharedGeo('leaf', function () { var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([0, 0, 0, 0.13, 0.42, 0.035, 0, 0.45, 0, 0, 1, 0.02, -0.13, 0.42, 0.035], 3)); g.setIndex([0, 1, 2, 2, 1, 3, 0, 2, 4, 2, 3, 4]); g.computeVertexNormals(); return g; }); }
  function budGeo() { return sharedGeo('bud', function () { return new T.IcosahedronGeometry(1, 1); }); }
  function blossomGeo() { // 五瓣小花：五片圆瓣，整体略微上翘
    return sharedGeo('blossom', function () {
      var p = [], idx = [], k, j;
      for (k = 0; k < 5; k++) { var a = k * 1.2566, cx = Math.cos(a) * 0.55, cz = Math.sin(a) * 0.55, b0 = p.length / 3; p.push(cx, 0.18 * 0.3025, cz); for (j = 0; j < 8; j++) { var x = cx + Math.cos(j * 0.7854) * 0.5, z = cz + Math.sin(j * 0.7854) * 0.5; p.push(x, 0.18 * (x * x + z * z), z); } for (j = 0; j < 8; j++) idx.push(b0, b0 + 1 + (j + 1) % 8, b0 + 1 + j); }
      var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
    });
  }
  function instM() { return std('instW', { color: 0xffffff, roughness: 0.75, side: T.DoubleSide }); }
  function instMesh(g, geo, mat, list) { // 一批同形状的小东西（叶、花）一次画完，每个可以有自己的颜色
    var im = new T.InstancedMesh(geo, mat, list.length), m = new T.Matrix4(), q = new T.Quaternion(), col = new T.Color(), p = new T.Vector3(), sc = new T.Vector3();
    list.forEach(function (o, i) { p.set(o.p[0], o.p[1], o.p[2]); if (typeof o.s === 'number') sc.set(o.s, o.s, o.s); else sc.set(o.s[0], o.s[1], o.s[2]); m.compose(p, o.q || q, sc); im.setMatrixAt(i, m); col.setHex(o.c).convertSRGBToLinear(); im.setColorAt(i, col); });
    im.castShadow = true; g.add(im); return im;
  }
  function tubes() { return { pos: [], uv: [], idx: [] }; }
  function taper(acc, pts, r0, r1, n, rad) { // 沿曲线的渐细圆管，攒到 acc 里最后合成一个网格
    var c = new T.CatmullRomCurve3(pts.map(function (p) { return new T.Vector3(p[0], p[1], p[2]); })), fr = c.computeFrenetFrames(n, false), base = acc.pos.length / 3, i, j;
    for (i = 0; i <= n; i++) { var P = c.getPointAt(i / n), r = r0 + (r1 - r0) * i / n, N = fr.normals[i], B = fr.binormals[i]; for (j = 0; j < rad; j++) { var a = j / rad * 2 * PI, cx = Math.cos(a) * r, sy = Math.sin(a) * r; acc.pos.push(P.x + cx * N.x + sy * B.x, P.y + cx * N.y + sy * B.y, P.z + cx * N.z + sy * B.z); acc.uv.push(j / rad * 0.2, i / n * 2); } }
    for (i = 0; i < n; i++) for (j = 0; j < rad; j++) { var a0 = base + i * rad + j, a1 = base + i * rad + (j + 1) % rad; acc.idx.push(a0, a1, a0 + rad, a1, a1 + rad, a0 + rad); }
    return c;
  }
  function tubesMesh(g, acc, mat) { var geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(acc.pos, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(acc.uv, 2)); geo.setIndex(acc.idx); geo.computeVertexNormals(); var m = new T.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; g.add(m); return m; }
  // 弯板：P(u, v, d) 给出外表面往里 d 的点；th 为 0 时只出一层皮。返回正反两层皮和一圈封边
  function shellGeo(P, nu, nv, th, uvS) {
    var pos = [], uv = [], idx = [], i, j, k, n1 = nu + 1, off = n1 * (nv + 1);
    for (k = 0; k < (th ? 2 : 1); k++) for (j = 0; j <= nv; j++) for (i = 0; i <= nu; i++) { var p = P(i / nu, j / nv, k * th); pos.push(p[0], p[1], p[2]); uv.push(i / nu * (uvS ? uvS[0] : 1), j / nv * (uvS ? uvS[1] : 1)); }
    for (j = 0; j < nv; j++) for (i = 0; i < nu; i++) { var a = j * n1 + i, b = a + 1, c = a + n1, d = c + 1; idx.push(a, c, b, b, c, d); if (th) idx.push(off + a, off + b, off + c, off + b, off + d, off + c); }
    var skin = new T.BufferGeometry(); skin.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); skin.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); skin.setIndex(idx); skin.computeVertexNormals();
    if (!th) return { skin: skin };
    var rp = [], ru = [], ri = [], ring = [];
    for (i = 0; i <= nu; i++) ring.push([i, 0]); for (j = 1; j <= nv; j++) ring.push([nu, j]); for (i = nu - 1; i >= 0; i--) ring.push([i, nv]); for (j = nv - 1; j >= 1; j--) ring.push([0, j]);
    ring.forEach(function (q, m) { var o = P(q[0] / nu, q[1] / nv, 0), n = P(q[0] / nu, q[1] / nv, th); rp.push(o[0], o[1], o[2], n[0], n[1], n[2]); ru.push(m / ring.length * 4, 0, m / ring.length * 4, 0.05); });
    for (i = 0; i < ring.length; i++) { var a2 = i * 2, b2 = ((i + 1) % ring.length) * 2; ri.push(a2, b2, a2 + 1, b2, b2 + 1, a2 + 1); }
    var rim = new T.BufferGeometry(); rim.setAttribute('position', new T.Float32BufferAttribute(rp, 3)); rim.setAttribute('uv', new T.Float32BufferAttribute(ru, 2)); rim.setIndex(ri); rim.computeVertexNormals();
    return { skin: skin, rim: rim };
  }
  M.walnutD = function () { var t = woodTex2('walnut4', '#775841', '#38271b', 9); return std('walnutD', { map: t, normalMap: imgTex('tex/wood-n.jpg', 1, 1), normalScale: new T.Vector2(0.6, 0.6), roughness: 0.5, side: T.DoubleSide }); };
  M.oakL = function () { var t = woodTex2('oakL', '#dcc19a', '#a9824e', 21); return std('oakL', { map: t, normalMap: imgTex('tex/wood-n.jpg', 1, 1), normalScale: new T.Vector2(0.6, 0.6), roughness: 0.45 }); };
  M.leatherD = function (c) { return std('leD' + c, { color: c, roughness: 0.5, map: imgTex('tex/grain-leather.webp', 4.5), normalMap: imgTex('tex/leather-n.jpg', 4.5, 1), normalScale: new T.Vector2(0.55, 0.55), side: T.DoubleSide }); };

  // ---------- 花瓶、枝条、花束 ----------
  function vase(g, x, y, z, c, s, flowers) {
    s = s || 1; c = c || 0xe9e2d6; var vg = grp(g, x, y, z), tall = flowers === 'branch', r = rng(101 + Math.round(x * 37 + z * 53 + y * 11) + (tall ? 7 : 0)), Y = new T.Vector3(0, 1, 0), i, k;
    vg.scale.set(s, s, s);
    var prof = tall ? [[0.001, 0], [0.05, 0], [0.085, 0.035], [0.1, 0.1], [0.094, 0.165], [0.066, 0.22], [0.04, 0.25], [0.036, 0.272], [0.044, 0.284], [0.034, 0.282], [0.03, 0.255]] : [[0.001, 0], [0.048, 0], [0.082, 0.035], [0.094, 0.09], [0.085, 0.14], [0.058, 0.172], [0.05, 0.19], [0.057, 0.2], [0.047, 0.198], [0.043, 0.18]];
    add(vg, LG(prof.map(function (p) { return new T.Vector2(p[0], p[1]); }), 36), std('vase' + c, { color: c, roughness: 0.55, bumpMap: noiseTex(), bumpScale: 0.0015 }));
    if (!flowers) return vg;
    var top = tall ? 0.275 : 0.195, acc = tubes(), fl = [], lf = [];
    if (tall) { // 枝条：细枝分叉，上半段开着成簇的小白花
      for (i = 0; i < 6; i++) {
        var a = i * 1.047 + r() * 0.6, sp = 0.1 + r() * 0.17, L = 0.42 + r() * 0.3;
        var cv = taper(acc, [[0, top - 0.12, 0], [Math.cos(a) * 0.012, top, Math.sin(a) * 0.012], [Math.cos(a) * sp * 0.3 + (r() - 0.5) * 0.04, top + L * 0.5, Math.sin(a) * sp * 0.3 + (r() - 0.5) * 0.04], [Math.cos(a) * sp, top + L, Math.sin(a) * sp]], 0.0042, 0.0016, 10, 5), twigs = [cv];
        for (k = 0; k < 3; k++) { var P = cv.getPointAt(0.45 + 0.4 * (k + r()) / 3), ta = a + (r() - 0.5) * 2.4, tl = 0.07 + r() * 0.1; twigs.push(taper(acc, [[P.x, P.y, P.z], [P.x + Math.cos(ta) * tl * 0.6, P.y + tl * 0.5, P.z + Math.sin(ta) * tl * 0.6], [P.x + Math.cos(ta) * tl, P.y + tl * 0.75, P.z + Math.sin(ta) * tl]], 0.0022, 0.001, 4, 4)); }
        twigs.forEach(function (tw, ti) {
          var n = ti ? 4 : 9; for (var j = 0; j < n; j++) {
            var Q = tw.getPointAt(Math.min(1, (ti ? 0.3 : 0.38) + (ti ? 0.7 : 0.62) * (j + r()) / n)), d = new T.Vector3(r() - 0.5, r() * 0.8 + 0.2, r() - 0.5).normalize(), q = new T.Quaternion().setFromUnitVectors(Y, d), sz = 0.014 + r() * 0.008;
            fl.push({ p: [Q.x + d.x * 0.006, Q.y + d.y * 0.006, Q.z + d.z * 0.006], q: q, s: sz, c: [0xfffaf0, 0xfbf1dc, 0xfff6e2, 0xf6e8c8][Math.floor(r() * 4)] }); lf.push({ p: [Q.x + d.x * 0.009, Q.y + d.y * 0.009, Q.z + d.z * 0.009], q: q, s: sz * 0.22, c: 0xdcae4a });
          }
        });
      }
      tubesMesh(vg, acc, M.plain(0x54402f, 0.9)); instMesh(vg, blossomGeo(), instM(), fl); instMesh(vg, budGeo(), instM(), lf);
    } else if ((function () { var h = grp(vg, 0, top, 0); if (pre(h, 'hydrangea')) return true; vg.remove(h); return false; })()) { // 绣球花束（精细网格）
    } else { // 花束：几朵团状的花，花头由一圈圈小花瓣堆成，底下露几片叶子
      for (i = 0; i < 6; i++) {
        var ha = i * 2.4 + r(), hr = i ? 0.035 + r() * 0.04 : 0, hc = [Math.cos(ha) * hr * 1.5, top + 0.075 + (i ? r() * 0.035 : 0.05), Math.sin(ha) * hr * 1.5], R = 0.042 + r() * 0.012;
        taper(acc, [[0, top - 0.08, 0], [hc[0] * 0.4, top + 0.02, hc[2] * 0.4], hc], 0.003, 0.0025, 4, 4);
        for (k = 0; k < 34; k++) { var yy = 1 - (k + 0.5) / 34 * 1.75, rr = Math.sqrt(Math.max(0, 1 - yy * yy)), th = k * 2.39996, d2 = new T.Vector3(Math.cos(th) * rr, yy, Math.sin(th) * rr); fl.push({ p: [hc[0] + d2.x * R, hc[1] + d2.y * R, hc[2] + d2.z * R], q: new T.Quaternion().setFromUnitVectors(Y, d2), s: 0.02 + r() * 0.006, c: [0xfffdf6, 0xf8f2e2, 0xfffaf0, 0xf1ead6][Math.floor(r() * 4)] }); }
      }
      for (i = 0; i < 7; i++) { var la = i * 0.9 + r() * 0.5, lq = new T.Quaternion().setFromUnitVectors(Y, new T.Vector3(Math.cos(la) * 0.9, 0.35 + r() * 0.3, Math.sin(la) * 0.9).normalize()); lq.multiply(new T.Quaternion().setFromAxisAngle(Y, la)); lf.push({ p: [Math.cos(la) * 0.03, top + 0.005, Math.sin(la) * 0.03], q: lq, s: [0.085, 0.085 + r() * 0.03, 0.085], c: [0x5f7d48, 0x4f6b3d, 0x6c8a52][i % 3] }); }
      tubesMesh(vg, acc, M.plain(0x5b7344, 0.9)); instMesh(vg, blossomGeo(), instM(), fl); instMesh(vg, leafGeo(), instM(), lf);
    }
    return vg;
  }
  // ---------- 橄榄树：陶盆、两股细干、分三级的枝、一千多片对生的窄叶 ----------
  function olive() {
    var g = grp(); if (pre(g, 'olive-tree')) return g; var r = rng(12), acc = tubes(), leaves = [], Y = new T.Vector3(0, 1, 0), LC = [0x6f7a4d, 0x7f8a5c, 0x5f6b42, 0x8e9670, 0x687548], sc = [], b;
    add(g, LG([[0.001, 0], [0.13, 0], [0.185, 0.04], [0.215, 0.15], [0.212, 0.27], [0.19, 0.35], [0.186, 0.375], [0.2, 0.392], [0.198, 0.405], [0.178, 0.405], [0.172, 0.385]].map(function (p) { return new T.Vector2(p[0], p[1]); }), 40), std('potOlive', { color: 0xd8ccb6, roughness: 0.92, bumpMap: noiseTex(), bumpScale: 0.004 }));
    add(g, cyl(0.176, 0.176, 0.012, 32), M.plain(0x3b2f25, 1), 0, 0.372, 0);
    [[[0.02, 0.37, 0], [-0.03, 0.72, 0.03], [0.04, 1.05, -0.02], [0.0, 1.36, 0.03]], [[-0.03, 0.37, 0.02], [0.05, 0.66, -0.04], [-0.07, 0.98, 0.05], [-0.15, 1.28, 0.1]]].forEach(function (p, i) { sc.push(taper(acc, p, i ? 0.02 : 0.027, 0.011, 16, 8)); });
    function leaf(P, d) { var q = new T.Quaternion().setFromUnitVectors(Y, new T.Vector3(d[0] + (r() - 0.5) * 1.4, d[1] + (r() - 0.5) * 1.2 - 0.1, d[2] + (r() - 0.5) * 1.4).normalize()); q.multiply(new T.Quaternion().setFromAxisAngle(Y, r() * 6.3)); var L = 0.05 + r() * 0.03; leaves.push({ p: [P.x, P.y, P.z], q: q, s: [L * 0.85, L, L * 0.85], c: LC[Math.floor(r() * LC.length)] }); }
    function branch(o, d, len, rad, depth) {
      var mid = [o[0] + d[0] * len * 0.5 + (r() - 0.5) * len * 0.3, o[1] + d[1] * len * 0.5 + (r() - 0.3) * len * 0.2, o[2] + d[2] * len * 0.5 + (r() - 0.5) * len * 0.3], c = taper(acc, [o, mid, [o[0] + d[0] * len, o[1] + d[1] * len, o[2] + d[2] * len]], rad, rad * 0.4, 5, 5), i, P, n = depth ? 3 : 4, nl = depth === 2 ? 16 : 8;
      if (depth < 2) for (i = 0; i < n; i++) { P = c.getPointAt(Math.min(1, 0.3 + 0.7 * (i + r()) / n)); var nd = new T.Vector3(d[0] + (r() - 0.5) * 1.6, d[1] + (r() - 0.4) * 1.1, d[2] + (r() - 0.5) * 1.6).normalize(); branch([P.x, P.y, P.z], [nd.x, nd.y, nd.z], len * (0.48 + r() * 0.25), rad * 0.5, depth + 1); }
      if (depth) for (i = 0; i < nl; i++) leaf(c.getPointAt(Math.min(1, 0.12 + 0.88 * (i + r()) / nl)), d);
    }
    for (b = 0; b < 12; b++) { var P0 = sc[b % 2].getPointAt(0.5 + 0.5 * ((b >> 1) + r()) / 6), a = b * 2.4 + r(), dv = new T.Vector3(Math.cos(a) * 0.8, 0.45 + r() * 0.5, Math.sin(a) * 0.8).normalize(); branch([P0.x, P0.y, P0.z], [dv.x, dv.y, dv.z], 0.3 + r() * 0.18, 0.009, 0); }
    tubesMesh(g, acc, M.plain(0x6e5a46, 0.95)); instMesh(g, leafGeo(), instM(), leaves); return g;
  }

  // ---------- 椅 ----------
  function chairWalnut() { // 2527#：胡桃弯板的环抱靠背和座板，米白皮垫嵌在里面，黑色细钢脚
    var g = grp(); if (pre(g, 'ch-wal')) return g; var bk = BLK(), wn = M.walnutD(), le = M.leatherD(0xece4d6), edge = std('plyEdge', { color: 0xc9a273, roughness: 0.6, side: T.DoubleSide });
    [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(function (s) { tube(g, bk, [s[0] * (s[1] > 0 ? 0.205 : 0.215), 0, s[1] > 0 ? 0.2 : -0.215], [s[0] * 0.17, 0.44, s[1] > 0 ? 0.16 : -0.15], 0.0105); });
    tube(g, bk, [-0.17, 0.433, 0.16], [0.17, 0.433, 0.16], 0.009); tube(g, bk, [-0.17, 0.433, -0.15], [0.17, 0.433, -0.15], 0.009);
    [-1, 1].forEach(function (s) { tube(g, bk, [s * 0.17, 0.433, 0.16], [s * 0.17, 0.433, -0.15], 0.009); tube(g, bk, [s * 0.085, 0.433, -0.15], [s * 0.095, 0.67, -0.236], 0.0105); });
    soft(g, 'c2527seat', [['p', 0, 0.452, 0.015, 0.245, 0.011, 0.235, 0.12, 0.008, 0]], M.walnut(), { cell: 0.012 });
    soft(g, 'c2527pad', [['p', 0, 0.478, 0.015, 0.228, 0.018, 0.218, 0.11, 0.018, 0], ['e', 0, 0.482, 0.015, 0.19, 0.028, 0.18, 0.03]], M.leather(0xece4d6), { cell: 0.014 });
    var back = function (u, v, d) { var th = (u * 2 - 1) * 1.3, e = Math.abs(u * 2 - 1), yb = 0.615 + 0.035 * e * e, yt = 0.835 - 0.165 * Math.pow(e, 2.4), R = 1 + 0.16 * v - d / 0.25; return [Math.sin(th) * 0.255 * R, yb + (yt - yb) * v, -Math.cos(th) * (0.225 * R + 0.05 * v) - 0.02]; };
    var sg = shellGeo(back, 30, 6, 0.011, [2.2, 1]); add(g, sg.skin, wn); add(g, sg.rim, edge);
    add(g, shellGeo(function (u, v) { return back(0.07 + u * 0.86, 0.1 + v * 0.8, 0.013 + 0.016 * Math.pow(Math.sin(PI * u) * Math.sin(PI * v), 0.4)); }, 26, 6, 0).skin, le);
    return g;
  }
  function chairBoucle() { // MD-Y313A：圈绒包覆的矮背椅，四根黑色粗圆柱脚
    var g = grp(), pr = [['e', 0, 0.455, 0.01, 0.265, 0.085, 0.25, 0.04]], i;
    [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(function (s) { add(g, cyl(0.034, 0.034, 0.41, 20), M.plain(0x1c1a19, 0.4), s[0] * 0.165, 0, s[1] * 0.15); });
    for (i = -3; i <= 3; i++) pr.push(['e', Math.sin(i * 0.33) * 0.2, 0.62 - Math.abs(i) * 0.012, -Math.cos(i * 0.33) * 0.2, 0.085, 0.2 - Math.abs(i) * 0.018, 0.075, 0.06]);
    soft(g, 'chairBoucle3', pr, M.boucle(0xefe8da), { cell: 0.02 }); return g;
  }
  function chairSide(c, leg) { // 皮面餐椅：深色框架，皮座垫和微弧的皮靠背
    var g = grp(); if (!leg && pre(g, 'ch-saddle')) return g; var fd = M.leatherD(c), bk = leg || BLK();
    [-1, 1].forEach(function (s) { tube(g, bk, [s * 0.205, 0, 0.215], [s * 0.2, 0.44, 0.19], 0.015); tube(g, bk, [s * 0.21, 0, -0.26], [s * 0.2, 0.46, -0.2], 0.016); tube(g, bk, [s * 0.2, 0.46, -0.2], [s * 0.195, 0.87, -0.28], 0.015); tube(g, bk, [s * 0.2, 0.425, 0.19], [s * 0.2, 0.425, -0.2], 0.012); });
    tube(g, bk, [-0.2, 0.425, 0.19], [0.2, 0.425, 0.19], 0.012); tube(g, bk, [-0.2, 0.425, -0.2], [0.2, 0.425, -0.2], 0.012);
    soft(g, 'chairSideSeat', [['p', 0, 0.455, 0, 0.225, 0.028, 0.215, 0.05, 0.025, 0], ['e', 0, 0.465, 0, 0.19, 0.035, 0.18, 0.03]], M.leather(c), { cell: 0.016 });
    var sg = shellGeo(function (u, v, d) { return [(u - 0.5) * 0.39, 0.57 + v * 0.29, -0.212 - 0.03 * (1 - Math.pow(u * 2 - 1, 2)) - v * 0.07 + d]; }, 10, 4, 0.022); add(g, sg.skin, fd); add(g, sg.rim, fd); return g;
  }
  function chairShell(c) { // 书桌椅：一体的环抱皮壳，四根外撇细脚
    var g = grp(); if (pre(g, c === 0xe6dfd2 ? 'ch-cream' : 'ch-tub')) return g; var fd = M.leatherD(c), bk = BLK();
    [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(function (s) { tube(g, bk, [s[0] * 0.25, 0, s[1] * 0.24], [s[0] * 0.1, 0.4, s[1] * 0.09], 0.012); });
    add(g, cyl(0.12, 0.1, 0.03, 20), bk, 0, 0.385, 0);
    var sg = shellGeo(function (u, v, d) { var th = (u * 2 - 1) * 2.25, e = Math.abs(u * 2 - 1), top = 0.86 - 0.34 * Math.pow(e, 1.6), R = 0.86 + 0.2 * v - d / 0.27; return [Math.sin(th) * 0.27 * R, 0.42 + (top - 0.42) * v, -Math.cos(th) * 0.25 * R + 0.02]; }, 36, 5, 0.03, [2, 1]);
    add(g, sg.skin, fd); add(g, sg.rim, fd);
    soft(g, 'chairShellSeat', [['p', 0, 0.43, 0.03, 0.24, 0.035, 0.23, 0.18, 0.03, 0], ['e', 0, 0.46, 0.04, 0.2, 0.035, 0.19, 0.03]], M.leather(c), { cell: 0.016 }); return g;
  }

  // ---------- 照着效果图里的台面做的石纹 ----------
  // 角砾纹大理石：逐像素算。石面被一张不规则的脉网分成大小不一的石块，脉有粗有细、边缘晕开，石块内部带云雾。比用线条画的脉更像真石头
  function brecciaTex(key, seed, o) {
    return tex(key, function () { return canvas(o.size || 512, function (g, s) {
      var r = rng(seed), N = o.n || 22, P = [], i, x, y, k, L = 8, lat = [];
      for (i = 0; i < N; i++) P.push([r() * s, r() * s, 0.45 + r() * 1.1]); for (i = 0; i < L * L * 2; i++) lat.push(r());
      var a4 = function (ix, iy, ch) { return lat[((((iy % L) + L) % L) * L + (((ix % L) + L) % L)) * 2 + ch]; };
      var noise = function (u, v, ch) { u *= L; v *= L; var x0 = Math.floor(u), y0 = Math.floor(v), fx = u - x0, fy = v - y0; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); return (a4(x0, y0, ch) * (1 - fx) + a4(x0 + 1, y0, ch) * fx) * (1 - fy) + (a4(x0, y0 + 1, ch) * (1 - fx) + a4(x0 + 1, y0 + 1, ch) * fx) * fy; };
      var img = g.createImageData(s, s), d = img.data, base = o.base, v1 = o.vein, v2 = o.vein2 || o.vein, W = (o.w || 9) * s / 512, A = o.a || 0.92;
      for (y = 0; y < s; y++) for (x = 0; x < s; x++) {
        var u = x / s, v = y / s, wx = x + (noise(u, v, 0) - 0.5) * s * 0.2 + (noise(u * 3, v * 3, 1) - 0.5) * s * 0.05, wy = y + (noise(u, v, 1) - 0.5) * s * 0.2 + (noise(u * 3, v * 3, 0) - 0.5) * s * 0.05, f1 = 1e12, f2 = 1e12, w1 = 1;
        for (k = 0; k < N; k++) { var dx = Math.abs(wx - P[k][0]) % s; if (dx > s / 2) dx = s - dx; var dy = Math.abs(wy - P[k][1]) % s; if (dy > s / 2) dy = s - dy; var dd = dx * dx + dy * dy * 1.7; if (dd < f1) { f2 = f1; f1 = dd; w1 = P[k][2]; } else if (dd < f2) f2 = dd; }
        var e = Math.sqrt(f2) - Math.sqrt(f1), nw = noise(u * 2, v * 2, 0), wid = W * w1 * (o.blot ? 0.3 + 4.2 * nw * nw * nw : 0.25 + 1.5 * nw), core = 1 - Math.min(1, e / wid); core = core * core * (3 - 2 * core);
        var halo = 1 - Math.min(1, e / (wid * 3.4)); halo = halo * halo * 0.3;
        var cl = (noise(u * 2, v * 2, 1) - 0.5) * 18 + (noise(u * 5, v * 5, 0) - 0.5) * 9, t2 = noise(u * 4, v * 4, 1), al = Math.min(1, core * A + halo), q = (y * s + x) * 4;
        d[q] = (base[0] + cl) * (1 - al) + (v1[0] + (v2[0] - v1[0]) * t2) * al; d[q + 1] = (base[1] + cl) * (1 - al) + (v1[1] + (v2[1] - v1[1]) * t2) * al; d[q + 2] = (base[2] + cl * 0.9) * (1 - al) + (v1[2] + (v2[2] - v1[2]) * t2) * al; d[q + 3] = 255;
      }
      g.putImageData(img, 0, 0);
    }); });
  }
  function stoneTex2(key, kind, seed) {
    return tex(key, function () { return canvas(1024, function (g, s) {
      var r = rng(seed), i, j, k, p;
      var wrap = function (f) { for (var ox = -1; ox <= 1; ox++) for (var oy = -1; oy <= 1; oy++) { g.setTransform(1, 0, 0, 1, ox * s, oy * s); f(); } g.setTransform(1, 0, 0, 1, 0, 0); }; // 每一笔在九宫格里各画一次，贴图首尾相接，台面上才不会出现接缝
      var blob = function (x, y, rad, col, a) { wrap(function () { var gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = a; g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2); }); };
      var line = function (pts, w, col, a) { wrap(function () { g.strokeStyle = col; g.globalAlpha = a; g.lineWidth = w; g.lineJoin = g.lineCap = 'round'; g.beginPath(); pts.forEach(function (q, m) { if (m) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); }); g.stroke(); }); };
      var walk = function (x, y, a, n, step, wob) { var o = [[x, y]]; for (var m = 0; m < n; m++) { a += (r() - 0.5) * wob; x += Math.cos(a) * step * (0.6 + r() * 0.8); y += Math.sin(a) * step * (0.6 + r() * 0.8); o.push([x, y]); } return o; };
      var fill = function (c) { g.globalAlpha = 1; g.fillStyle = c; g.fillRect(0, 0, s, s); };
      if (kind === 'calacatta') { // 白底，暖褐和灰的粗脉把台面分成大块
        fill('#f6f2ec'); for (i = 0; i < 36; i++) blob(r() * s, r() * s, 90 + r() * 220, i % 2 ? '#e7e1d8' : '#fffdf9', 0.35);
        for (i = 0; i < 6; i++) { var b0 = 0.6 + (r() - 0.5) * 0.7 + (i % 3 === 2 ? 1.7 : 0); p = walk(r() * s, r() * s, b0, 20 + r() * 8, 40, 0.32); var c = ['#9a8362', '#86847f', '#a58c62'][i % 3]; line(p, 80 + r() * 50, c, 0.08); line(p, 30 + r() * 18, c, 0.2); line(p, 7 + r() * 7, i % 3 === 1 ? '#5f5d5a' : '#6f573a', 0.55); for (j = 0; j < 4; j++) { var qc = p[Math.floor(r() * p.length)]; blob(qc[0], qc[1], 40 + r() * 70, c, 0.3); } for (j = 0; j < 2; j++) { var q3 = p[4 + Math.floor(r() * 12)]; line(walk(q3[0], q3[1], b0 + (r() > 0.5 ? 1 : -1) * (0.6 + r() * 0.5), 9 + r() * 6, 30, 0.35), 1.6 + r() * 2, c, 0.5); } }
        for (i = 0; i < 16; i++) line(walk(r() * s, r() * s, r() * 6.3, 5 + r() * 6, 18, 0.5), 0.7 + r() * 0.6, '#a39480', 0.3);
      } else if (kind === 'viola') { // 白底，几条灰褐偏紫的斜向粗脉把石面切成大块，脉边晕开，旁边带几道细支脉
        fill('#f4f0ea'); for (i = 0; i < 36; i++) blob(r() * s, r() * s, 90 + r() * 220, i % 2 ? '#e6e0d8' : '#fffdf9', 0.35);
        for (i = 0; i < 7; i++) { var a0 = 0.5 + (r() - 0.5) * 0.9 + (i % 2 ? 1.9 : 0); p = walk(r() * s, r() * s, a0, 20 + r() * 8, 40, 0.3); var vc = ['#5f474e', '#6f5f63', '#54454c'][i % 3]; line(p, 100 + r() * 60, vc, 0.11); line(p, 40 + r() * 24, vc, 0.3); line(p, 11 + r() * 10, i % 3 ? '#3a2b31' : '#30282c', 0.68); for (j = 0; j < 5; j++) { var qq = p[Math.floor(r() * p.length)]; blob(qq[0], qq[1], 40 + r() * 80, vc, 0.36); } for (j = 0; j < 2; j++) { var q2 = p[4 + Math.floor(r() * 12)]; line(walk(q2[0], q2[1], a0 + (r() > 0.5 ? 1 : -1) * (0.7 + r() * 0.5), 9 + r() * 6, 30, 0.35), 1.8 + r() * 2, vc, 0.5); } }
        for (i = 0; i < 18; i++) line(walk(r() * s, r() * s, r() * 6.3, 5 + r() * 6, 18, 0.5), 0.7 + r() * 0.7, '#9a8b80', 0.32);
      } else if (kind === 'panda') { // 白底，黑灰色的粗脉和成片的墨色
        fill('#f3f1ed'); for (i = 0; i < 30; i++) blob(r() * s, r() * s, 90 + r() * 200, '#d9d7d3', 0.4);
        for (i = 0; i < 6; i++) { p = walk(r() * s, r() * s, r() * 6.3, 34 + r() * 30, 32, 0.6); line(p, 40 + r() * 40, '#77757a', 0.08); line(p, 9 + r() * 12, '#3a383b', 0.4); line(p, 2.5 + r() * 4, '#1d1c1e', 0.85); for (j = 0; j < 4; j++) { var q = p[Math.floor(r() * p.length)]; blob(q[0], q[1], 26 + r() * 50, '#2a282b', 0.5); } if (r() > 0.3) line(walk(p[10][0], p[10][1], r() * 6.3, 16, 24, 0.9), 1.6, '#2c2a2d', 0.7); }
        for (i = 0; i < 22; i++) line(walk(r() * s, r() * s, r() * 6.3, 8 + r() * 12, 14, 1.0), 0.6 + r() * 0.9, '#5a585b', 0.4);
      } else if (kind === 'breccia') { // 深褐黑底，米色和焦糖色的碎块，再被黑色裂纹切开
        fill('#241a15'); for (i = 0; i < 30; i++) blob(r() * s, r() * s, 100 + r() * 200, '#3d2a1e', 0.5);
        for (i = 0; i < 150; i++) { var cx = r() * s, cy = r() * s, rad = 14 + r() * r() * 70, n = 5 + Math.floor(r() * 4), a0 = r() * 6.3; var al = 0.55 + r() * 0.4, fc = ['#d8bc92', '#e9d8b6', '#b5874f', '#c9a273', '#8f6238'][Math.floor(r() * 5)], pg = []; for (k = 0; k < n; k++) { var aa = a0 + k / n * 6.283, rr = rad * (0.55 + r() * 0.6); pg.push([cx + Math.cos(aa) * rr, cy + Math.sin(aa) * rr * 0.7]); } (function (pg, al, fc) { wrap(function () { g.globalAlpha = al; g.fillStyle = fc; g.beginPath(); pg.forEach(function (q, m) { if (m) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); }); g.closePath(); g.fill(); }); })(pg, al, fc); }
        for (i = 0; i < 90; i++) line(walk(r() * s, r() * s, r() * 6.3, 6 + r() * 14, 16, 1.4), 0.8 + r() * 1.4, '#17100c', 0.8);
        for (i = 0; i < 40; i++) line(walk(r() * s, r() * s, r() * 6.3, 5 + r() * 8, 12, 1.4), 0.6, '#f0e2c4', 0.5);
      } else { // crema：米黄底，很淡的云纹和细脉
        fill('#ecdfcb'); for (i = 0; i < 50; i++) blob(r() * s, r() * s, 120 + r() * 240, i % 2 ? '#f5ecde' : '#e0cfb4', 0.16);
        for (i = 0; i < 26; i++) { p = walk(r() * s, r() * s, (r() - 0.5) * 0.8, 30 + r() * 30, 32, 0.5); line(p, 10 + r() * 14, '#d2b994', 0.08); line(p, 1 + r() * 1.3, i % 2 ? '#c9ae88' : '#fbf3e6', 0.3); }
        g.fillStyle = '#c4a57c'; for (i = 0; i < 900; i++) { g.globalAlpha = 0.1 + r() * 0.15; g.fillRect(r() * s, r() * s, 1 + r() * 2, 1 + r()); }
      }
      g.globalAlpha = 1;
    }); });
  }
  M.calacatta = function () { return std('calacatta', { map: imgTex('tex/stone-calacatta.webp'), roughness: 0.18 }); }; // BV-TB117 餐桌、BV-DJ2008 玄关台：白底，浅灰的细脉
  M.oakH = function () { var t = woodTex2('oakH', '#c4a47e', '#93724c', 27); return std('oakH', { map: t, normalMap: imgTex('tex/wood-n.jpg', 1, 1), normalScale: new T.Vector2(0.6, 0.6), roughness: 0.5 }); };
  M.champ = function () { return std('champ', { color: 0xdccaa8, roughness: 0.24, metalness: 0.6 }); };
  M.arabesc = function () { return std('arabesc', { map: imgTex('tex/stone-arabesc.webp'), roughness: 0.18 }); }; // BV-DJ2008 玄关台：白底，灰色大块云纹夹锈褐（按产品图）
  M.viola = function () { return std('viola', { map: imgTex('tex/stone-viola.webp'), roughness: 0.16 }); }; // 效果图里的茶几：白底，黑褐带一点酒红的脉，局部涨成墨块
  M.panda = function () { return std('panda', { map: stoneTex2('panda', 'panda', 8), roughness: 0.16 }); };
  M.breccia = function () { return std('breccia', { map: stoneTex2('breccia', 'breccia', 13), roughness: 0.16 }); };
  M.crema = function () { return std('crema', { map: imgTex('tex/stone-trav.webp', 1.25), roughness: 0.32 }); };

  // ================= 第三轮：地毯、床品、灯具样式、桌面绿植、画灯 =================
  function css(c) { return '#' + c.getHexString(); }
  function mixc(a, b, t) { return css(new T.Color(a).lerp(new T.Color(b), t)); }
  // ---- 床品：细平纹 + 随手铺开的软褶；搭毯是粗针织 ----
  function linenTex() { return tex('linen', function () { return canvas(512, function (g, s) { var r = rng(91), i, k;
    g.fillStyle = '#f1eee8'; g.fillRect(0, 0, s, s);
    for (i = 0; i < s; i += 2) { var v = 226 + Math.floor(r() * 26); g.fillStyle = 'rgba(' + v + ',' + v + ',' + (v - 3) + ',0.7)'; g.fillRect(0, i, s, 1); }
    for (i = 0; i < s; i += 2) { var w = 228 + Math.floor(r() * 24); g.fillStyle = 'rgba(' + w + ',' + w + ',' + (w - 3) + ',0.45)'; g.fillRect(i, 0, 1, s); }
    for (i = 0; i < 12; i++) { var x = r() * s, y = r() * s, a = r() * 6.3, len = 120 + r() * 240, dx = Math.cos(a), dy = Math.sin(a); for (k = -1; k <= 1; k++) for (var m = -1; m <= 1; m++) { var ox = k * s, oy = m * s; [[-5, 'rgba(255,255,255,0.22)'], [5, 'rgba(150,145,138,0.13)']].forEach(function (q) { g.strokeStyle = q[1]; g.lineWidth = 11 + r() * 8; g.lineCap = 'round'; g.beginPath(); g.moveTo(x + ox - dy * q[0], y + oy + dx * q[0]); g.quadraticCurveTo(x + ox + dx * len * 0.5 + dy * 18 - dy * q[0], y + oy + dy * len * 0.5 - dx * 18 + dx * q[0], x + ox + dx * len - dy * q[0], y + oy + dy * len + dx * q[0]); g.stroke(); }); } }
  }); }, 2.2); }
  function knitTex() { return tex('knit', function () { return canvas(256, function (g, s) { var x, y;
    g.fillStyle = '#b9b2a6'; g.fillRect(0, 0, s, s); g.lineCap = 'round';
    for (y = -16; y < s + 16; y += 16) for (x = 0; x < s; x += 16) { [[x + 1, y, x + 7, y + 13, '#f4f1ea'], [x + 15, y, x + 9, y + 13, '#e2ded5']].forEach(function (q) { g.strokeStyle = q[4]; g.lineWidth = 6; g.beginPath(); g.moveTo(q[0], q[1]); g.lineTo(q[2], q[3]); g.stroke(); }); }
  }); }, 14); }
  M.linen = function (c) { return cloth(std('linen' + c, { color: c, roughness: 0.96, map: linenTex(), bumpMap: linenTex(), bumpScale: 0.006 }), 0.3); };
  M.knit = function (c) { return gain(1.22, cloth(std('knit' + c, { color: c, roughness: 1, map: imgTex('tex/fab-knit.webp', 8.3), normalMap: imgTex('tex/fab-knit-n.jpg', 8.3, 1), normalScale: new T.Vector2(1.0, 1.0) }), 0.35)); };

  // ---- 地毯：手工簇绒的感觉，整张一幅图案，高低绒做出浮雕 ----
  function rug(w, d, c, round, design) {
    if (design === 'plain' || round) {
      var g1 = grp(), m1 = gain(1.35, cloth(std('rg' + c, { color: c, roughness: 1, map: imgTex('tex/fab-rug.webp', 3.1), normalMap: imgTex('tex/fab-rug-n.jpg', 3.1, 1), normalScale: new T.Vector2(1.1, 1.1), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 }), 0.25)), ge = round ? new T.CircleGeometry(w / 2 - 0.012, 72) : new T.PlaneGeometry(w - 0.03, d - 0.03, Math.round(w / 0.3), Math.round(d / 0.3)), gp = ge.attributes.position, gu = ge.attributes.uv, gi;
      for (gi = 0; gi < gp.count; gi++) gu.setXY(gi, gp.getX(gi), gp.getY(gi)); var tp = new T.Mesh(ge, m1); tp.rotation.x = -PI / 2; tp.position.y = 0.0165; tp.receiveShadow = true; g1.add(tp);
      var eg = M.fabric(mixHex(c, 0x6a5847, 0.18)); if (round) { var tr = add(g1, new T.TorusGeometry(w / 2 - 0.009, 0.009, 10, 96), eg, 0, 0.0095, 0); tr.rotation.x = PI / 2; tr.castShadow = false; } else { add(g1, rbox(w, 0.0185, 0.026, 0.009, 0.008), eg, 0, 0, d / 2 - 0.013).castShadow = false; add(g1, rbox(w, 0.0185, 0.026, 0.009, 0.008), eg, 0, 0, -d / 2 + 0.013).castShadow = false; add(g1, rbox(0.026, 0.0185, d, 0.009, 0.008), eg, w / 2 - 0.013, 0, 0).castShadow = false; add(g1, rbox(0.026, 0.0185, d, 0.009, 0.008), eg, -w / 2 + 0.013, 0, 0).castShadow = false; }
      return g1;
    }
    var g = grp(), key = 'rug' + (design || 'arc') + c + (round ? 'r' : ''), base = new T.Color(c), light = mixc(c, 0xfbf6ec, 0.6), mid = css(base), dark = mixc(c, 0x6a5847, 0.42), deep = mixc(c, 0x3c3028, 0.5), asp = round ? 1 : d / w;
    var paint = function (bump) { return function () { var S = 1024, cv = document.createElement('canvas'); cv.width = S; cv.height = Math.round(S * asp); var H = cv.height, x = cv.getContext('2d'), r = rng(design === 'strata' ? 61 : design === 'ring' ? 17 : 5), i, k;
      var C = function (col, h) { if (!bump) return col; var v = Math.round(h * 255); return 'rgb(' + v + ',' + v + ',' + v + ')'; };
      x.fillStyle = C(mid, 0.5); x.fillRect(0, 0, S, H);
      if (design === 'strata') { // 横向起伏的条带：高绒、低绒交替，夹几道细线
        var y = -20; while (y < H + 20) { var bh = 14 + r() * r() * 110, t = r(), col = t < 0.3 ? light : t < 0.55 ? mid : t < 0.8 ? mixc(c, 0xfbf6ec, 0.3) : dark, hgt = t < 0.3 ? 0.78 : t < 0.55 ? 0.5 : t < 0.8 ? 0.62 : 0.28, a1 = r() * 6.3, a2 = r() * 6.3, am = 6 + r() * 16;
          x.fillStyle = C(col, hgt); x.beginPath(); x.moveTo(0, y + Math.sin(a1) * am); for (i = 0; i <= S; i += 32) x.lineTo(i, y + Math.sin(a1 + i / S * 5) * am); for (i = S; i >= 0; i -= 32) x.lineTo(i, y + bh + Math.sin(a2 + i / S * 4) * am); x.closePath(); x.fill(); y += bh; }
        for (k = 0; k < 7; k++) { var ly = r() * H, la = r() * 6.3; x.strokeStyle = C(deep, 0.15); x.lineWidth = 2.5; x.beginPath(); for (i = 0; i <= S; i += 32) { var yy = ly + Math.sin(la + i / S * 4.5) * 12; if (i) x.lineTo(i, yy); else x.moveTo(i, yy); } x.stroke(); }
      } else if (design === 'plain') { // 素色：细密的横向织纹，加一点深浅不匀
        for (i = 0; i < H; i += 5) { x.globalAlpha = bump ? 0.6 : 0.2; x.fillStyle = C((i / 5) % 2 ? light : dark, (i / 5) % 2 ? 0.62 : 0.4); x.fillRect(0, i, S, 2.5); }
        for (k = 0; k < 46; k++) { var bx0 = r() * S, by0 = r() * H, br = 60 + r() * 160, gr = x.createRadialGradient(bx0, by0, 0, bx0, by0, br); gr.addColorStop(0, C(k % 2 ? light : dark, k % 2 ? 0.6 : 0.42)); gr.addColorStop(1, 'rgba(128,128,128,0)'); x.globalAlpha = bump ? 0.12 : 0.1; x.fillStyle = gr; x.fillRect(bx0 - br, by0 - br, br * 2, br * 2); } x.globalAlpha = 1;
      } else if (design === 'ring') { // 偏心的同心环
        var cx0 = S * 0.42, cy0 = H * 0.46; for (k = 14; k >= 0; k--) { var t2 = k % 4, rr = 40 + k * 46; x.fillStyle = C(t2 === 0 ? light : t2 === 2 ? dark : t2 === 1 ? mid : mixc(c, 0xfbf6ec, 0.3), t2 === 0 ? 0.78 : t2 === 2 ? 0.3 : 0.55); x.beginPath(); x.ellipse(cx0 + k * 5, cy0 + k * 3, rr, rr * 0.96, 0.3, 0, 6.3); x.fill(); }
      } else { // arc：几片交叠的大弧形色块，边缘是一圈刻线
        var shapes = [[0.2, 0.3, 0.42, 0.5, light, 0.74], [0.74, 0.22, 0.36, 0.4, mixc(c, 0xfbf6ec, 0.3), 0.6], [0.58, 0.8, 0.5, 0.42, dark, 0.3], [0.1, 0.92, 0.3, 0.3, light, 0.74], [0.95, 0.66, 0.26, 0.34, mixc(c, 0x8a6a48, 0.3), 0.42]];
        shapes.forEach(function (p) { x.fillStyle = C(p[4], p[5]); x.beginPath(); x.ellipse(p[0] * S, p[1] * H, p[2] * S, p[3] * H, r() * 3, 0, 6.3); x.fill(); x.strokeStyle = C(deep, 0.12); x.lineWidth = 3; x.stroke(); });
        for (k = 0; k < 5; k++) { x.strokeStyle = C(deep, 0.15); x.lineWidth = 2.2; x.beginPath(); x.ellipse(shapes[k % 5][0] * S, shapes[k % 5][1] * H, shapes[k % 5][2] * S * 0.86, shapes[k % 5][3] * H * 0.86, r() * 3, r() * 3, r() * 3 + 3.6); x.stroke(); }
      }
      // 绒面的颗粒，和一圈包边
      for (i = 0; i < 52000; i++) { var gx = r() * S, gy = r() * H, b = r(); x.fillStyle = b > 0.5 ? 'rgba(255,255,255,' + (bump ? 0.16 : 0.07) + ')' : 'rgba(0,0,0,' + (bump ? 0.18 : 0.07) + ')'; x.fillRect(gx, gy, 2, 2); }
      if (!round) { x.strokeStyle = C(design === 'plain' ? mixc(c, 0x6a5847, 0.3) : dark, design === 'plain' ? 0.66 : 0.7); x.lineWidth = design === 'plain' ? 12 : 12; x.strokeRect(6, 6, S - 12, H - 12); }
      return cv; }; };
    var map = tex(key, paint(false)), bump = tex(key + 'b', paint(true), 0, false); map.wrapS = map.wrapT = bump.wrapS = bump.wrapT = T.ClampToEdgeWrapping; map.repeat.set(1, 1); bump.repeat.set(1, 1); map.anisotropy = 8;
    var top = new T.Mesh(round ? new T.CircleGeometry(w / 2 - 0.004, 72) : new T.PlaneGeometry(w - 0.008, d - 0.008), std(key + 'm', { color: 0xffffff, roughness: 1, map: map, bumpMap: bump, bumpScale: 0.035, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 })); top.rotation.x = -PI / 2; top.position.y = 0.0185; top.receiveShadow = true; g.add(top);
    var side = add(g, round ? cyl(w / 2, w / 2, 0.014, 72) : rbox(w, 0.014, d, 0.03, 0.005), std(key + 's', { color: new T.Color(dark).getHex(), roughness: 1 })); side.castShadow = false;
    return g;
  }

  // ---- 灯：不再全是蘑菇灯。shade 是陶瓷瓶身配布灯罩，globe 是黄铜座配奶白玻璃球 ----
  function lamp(g, x, y, z, s, kind) {
    s = s || 1; var l = grp(g, x, y, z), glow = M.glow(), py = 0.3 * s, power = 0.9;
    if (kind === 'candle') { add(l, cyl(0.045, 0.045, 0.09, 16), M.plain(0xd9c7a8, 0.3)); var f = add(l, ell(0.02, 0.03, 0.02), glow, 0, 0.1, 0); f.castShadow = false; py = 0.2; power = 0.35; }
    else if (kind === 'shade') {
      add(l, LG([[0.001, 0], [0.06, 0], [0.066, 0.012], [0.05, 0.03], [0.075, 0.09], [0.08, 0.15], [0.058, 0.215], [0.026, 0.25], [0.022, 0.27]].map(function (p) { return new T.Vector2(p[0] * s, p[1] * s); }), 32), std('lampBase', { color: 0xe7dfd0, roughness: 0.35 }));
      add(l, cyl(0.008 * s, 0.008 * s, 0.1 * s, 10), M.metal(0xb89a62, 0.35), 0, 0.27 * s, 0);
      glow.side = T.DoubleSide; glow.color = lin(0xf3eadb); var sh = add(l, new T.CylinderGeometry(0.115 * s, 0.155 * s, 0.19 * s, 72, 1, true), glow, 0, 0.42 * s, 0); sh.castShadow = false;
      [0.325, 0.515].forEach(function (yy, i) { var rim = new T.Mesh(new T.TorusGeometry((i ? 0.115 : 0.155) * s, 0.003 * s, 6, 36), M.plain(0xd9cdb8, 0.6)); rim.rotation.x = PI / 2; rim.position.y = yy * s; l.add(rim); }); py = 0.4 * s;
    } else if (kind === 'globe') {
      add(l, cyl(0.07 * s, 0.075 * s, 0.014 * s, 28), M.metal(0xb89a62, 0.3)); add(l, cyl(0.011 * s, 0.011 * s, 0.17 * s, 12), M.metal(0xb89a62, 0.3), 0, 0.014 * s, 0); add(l, cyl(0.03 * s, 0.022 * s, 0.03 * s, 16), M.metal(0xb89a62, 0.3), 0, 0.17 * s, 0);
      var gb = add(l, ell(0.095 * s, 0.095 * s, 0.095 * s), glow, 0, 0.285 * s, 0); gb.castShadow = false; py = 0.29 * s;
    } else { add(l, cyl(0.035 * s, 0.06 * s, 0.2 * s, 16), M.plain(0xd8cfc0, 0.5)); var dome = add(l, new T.SphereGeometry(0.15 * s, 64, 24, 0, 2 * PI, 0, PI / 2), glow, 0, 0.19 * s, 0); dome.castShadow = false; }
    var pl = new T.PointLight(0xffc98a, 0, 4.5, 2); pl.position.set(0, py, 0); l.add(pl); parts(g).lights.push({ light: pl, glow: glow, power: power });
  }

  // ---- 桌面小盆栽：宽叶一丛，或直立的剑叶 ----
  function potPlant(g, x, y, z, s, kind) {
    s = s || 1; if (window.HBT_SOFT && HBT_SOFT.ok) return vase(g, x, y, z, 0xe9e2d6, 0.6 * s, kind === 'blade' ? true : 'branch'); // 低面数的绿叶换成小花瓶
    var p = grp(g, x, y, z), r = rng(41 + Math.round(x * 91 + z * 57)), Y = new T.Vector3(0, 1, 0), lf = [], i; p.scale.set(s, s, s);
    add(p, LG([[0.001, 0], [0.05, 0], [0.062, 0.02], [0.07, 0.085], [0.066, 0.1], [0.058, 0.1], [0.055, 0.088]].map(function (q) { return new T.Vector2(q[0], q[1]); }), 28), std('pot' + (kind || 'b'), { color: kind === 'blade' ? 0x8a6a52 : 0xe9e2d6, roughness: 0.7, bumpMap: noiseTex(), bumpScale: 0.002 }));
    add(p, cyl(0.056, 0.056, 0.006, 20), M.plain(0x3b2f25, 1), 0, 0.086, 0);
    if (kind === 'blade') for (i = 0; i < 11; i++) { var a = r() * 6.3, tl = 0.12 + r() * 0.22, q = new T.Quaternion().setFromUnitVectors(Y, new T.Vector3(Math.cos(a) * tl, 1, Math.sin(a) * tl).normalize()); q.multiply(new T.Quaternion().setFromAxisAngle(Y, a)); var L = 0.2 + r() * 0.16; lf.push({ p: [Math.cos(a) * 0.02, 0.09, Math.sin(a) * 0.02], q: q, s: [0.2, L, 0.2], c: [0x56703f, 0x637f48, 0x4a6337, 0x7a8f52][i % 4] }); }
    else for (i = 0; i < 26; i++) { var a2 = i * 2.4 + r(), tl2 = 0.35 + (i / 26) * 1.1 + r() * 0.3, q2 = new T.Quaternion().setFromUnitVectors(Y, new T.Vector3(Math.cos(a2) * tl2, 1, Math.sin(a2) * tl2).normalize()); q2.multiply(new T.Quaternion().setFromAxisAngle(Y, a2 + 1.57)); var L2 = 0.1 + r() * 0.07; lf.push({ p: [Math.cos(a2) * 0.015, 0.09 + r() * 0.03, Math.sin(a2) * 0.015], q: q2, s: [L2 * 2.6, L2, L2 * 1.2], c: [0x5f7d48, 0x4f6b3d, 0x6c8a52, 0x496338][i % 4] }); }
    instMesh(p, leafGeo(), instM(), lf); return p;
  }

  // ---- 挂画：可以带一盏黄铜画灯 ----
  function art(kind, w, h, y, light) {
    var PH = { water: 1, sand: 1, patch: 1, cloud: 1, texture: 1, landscape: 1 }, g = grp(), t = PH[kind] ? photoTex('tex/art-' + kind + '.webp') : artTex(kind); t.wrapS = t.wrapT = T.ClampToEdgeWrapping; t.repeat.set(1, 1);
    // 浮框装裱：细金属框比画面略高，画布绷在里面，四周留一道窄缝
    var fm = M.metal(0xb89a62, 0.36), fd = std('artGap', { color: 0x2a211a, roughness: 0.95 }), W2 = w / 2 + 0.017, H2 = h / 2 + 0.017;
    add(g, box(w + 0.03, h + 0.03, 0.006), fd, 0, y - h / 2 - 0.015, 0.004); add(g, rbox(w + 0.044, 0.010, 0.046, 0.002, 0.0012), fm, 0, y + H2 - 0.005, 0.024); add(g, rbox(w + 0.044, 0.010, 0.046, 0.002, 0.0012), fm, 0, y - H2 - 0.005, 0.024); [-1, 1].forEach(function (s) { add(g, rbox(0.010, h + 0.026, 0.0455, 0.002, 0.0012), fm, s * W2, y - h / 2 - 0.013, 0.024); });
    add(g, rbox(w, h, 0.032, 0.002, 0.0012), std('artEdge', { color: 0xd9ccb6, roughness: 0.95 }), 0, y - h / 2, 0.021);
    var nm = PH[kind] ? imgTex('tex/art-' + kind + '-n.jpg', 1, 1) : null, p = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial(nm ? { map: t, roughness: kind === 'texture' ? 0.94 : 0.62, normalMap: nm, normalScale: new T.Vector2(0.75, 0.75) } : { map: t, roughness: 0.9, bumpMap: noiseTex(), bumpScale: 0.004 })); p.position.set(0, y, 0.0374); g.add(p);
    if (light) { var br = M.metal(0xb89a62, 0.3), ty = y + h / 2 + 0.1, glow = M.glow(), L = Math.min(w * 0.5, 0.8);
      add(g, cyl(0.03, 0.03, 0.012, 20), br, 0, ty + 0.02, 0.006, PI / 2); tube(g, br, [0, ty + 0.02, 0.01], [0, ty + 0.05, 0.1], 0.006); tube(g, br, [0, ty + 0.05, 0.1], [0, ty + 0.035, 0.15], 0.006);
      var bar = add(g, cyl(0.017, 0.017, L, 16), br, -L / 2, ty + 0.035, 0.15, 0, 0, -PI / 2); var strip = add(g, box(L - 0.04, 0.004, 0.016), glow, 0, ty + 0.016, 0.15); strip.castShadow = false;
      var pl = new T.PointLight(0xffd9a8, 0, 2.6, 2); pl.position.set(0, ty - 0.05, 0.22); g.add(pl); parts(g).lights.push({ light: pl, glow: glow, power: 0.7 }); }
    return g;
  }

  // ================= 第四轮：家居装饰品、书桌皮面 =================
  function V2(p) { return new T.Vector2(p[0], p[1]); }
  function fruitBowl(g, x, y, z, s) { // 浅口陶碗，里面几只梨
    s = s || 1; var b = grp(g, x, y, z); b.scale.set(s, s, s);
    add(b, LG([[0.001, 0.012], [0.06, 0.012], [0.13, 0.045], [0.16, 0.075], [0.165, 0.07], [0.135, 0.035], [0.065, 0], [0.001, 0]].map(V2), 36), std('bowlC', { color: 0xe6dccb, roughness: 0.5, side: T.DoubleSide }));
    [[-0.045, 0.0, 0xc9b24a, 0.2], [0.05, 0.025, 0xbfae45, -0.3], [0.0, -0.055, 0xd2bb52, 0.5]].forEach(function (p) { var f = grp(b, p[0], 0.05, p[1]); f.rotation.z = p[3]; add(f, ell(0.036, 0.038, 0.036), M.plain(p[2], 0.55)); add(f, ell(0.022, 0.03, 0.022), M.plain(p[2], 0.55), 0, 0.036, 0); add(f, cyl(0.003, 0.003, 0.022, 6), M.plain(0x4a3526, 0.8), 0, 0.058, 0); });
    return b;
  }
  function candleSet(g, x, y, z, s) { // 石托盘上放玻璃杯蜡烛和一只带盖小罐
    s = s || 1; var b = grp(g, x, y, z); b.scale.set(s, s, s);
    add(b, rbox(0.3, 0.014, 0.2, 0.04, 0.005), M.trav());
    var gl = std('candleGlass', { color: 0xd9a25a, roughness: 0.08, transparent: true, opacity: 0.42 }); var cup = add(b, cyl(0.043, 0.04, 0.09, 28), gl, -0.07, 0.014, 0.01); cup.castShadow = false;
    add(b, cyl(0.036, 0.034, 0.055, 24), M.plain(0xf3ead8, 0.7), -0.07, 0.016, 0.01); var fl = M.glow(); fl.emissiveIntensity = 1.4; var f = add(b, ell(0.007, 0.016, 0.007), fl, -0.07, 0.088, 0.01); f.castShadow = false;
    add(b, cyl(0.05, 0.05, 0.045, 28), M.plain(0xe4d8c2, 0.6), 0.075, 0.014, -0.02); add(b, cyl(0.052, 0.052, 0.01, 28), M.plain(0xd9cbb2, 0.6), 0.075, 0.059, -0.02); add(b, ell(0.012, 0.01, 0.012), M.metal(0xb89a62, 0.3), 0.075, 0.074, -0.02);
    return b;
  }
  function photoFrame(g, x, y, z, w, h, ry, pic) { // 立着的相框，略微后仰
    var b = grp(g, x, y, z, ry || 0), f = grp(b, 0, 0, 0); f.rotation.x = -0.17;
    add(f, box(w, h, 0.012), M.metal(0xb89a62, 0.35)); add(f, box(w - 0.024, h - 0.024, 0.014), M.plain(0xf6f2ea, 0.9), 0, 0.012, 0);
    var t = photoTex('tex/art-' + (pic || 'sand') + '.webp'), p = new T.Mesh(new T.PlaneGeometry(w * 0.62, h * 0.62), new T.MeshStandardMaterial({ map: t, roughness: 0.8 })); p.position.set(0, h / 2, 0.0076); f.add(p);
    add(b, box(0.012, h * 0.7, 0.006), M.metal(0xb89a62, 0.35), 0, 0, -0.045, 0.3); return b;
  }
  function diffuser(g, x, y, z) { // 香薰瓶和几根藤条
    var b = grp(g, x, y, z), r = rng(7 + Math.round(x * 50)); add(b, cyl(0.03, 0.034, 0.075, 24), std('diffG', { color: 0x7a5230, roughness: 0.12, transparent: true, opacity: 0.8 })); add(b, cyl(0.013, 0.016, 0.02, 16), M.plain(0x1c1a19, 0.4), 0, 0.075, 0);
    for (var i = 0; i < 7; i++) { var a = r() * 6.3, t = 0.12 + r() * 0.2; tube(b, M.plain(0xc9b08a, 0.9), [0, 0.06, 0], [Math.cos(a) * t * 0.22, 0.06 + 0.22, Math.sin(a) * t * 0.22], 0.0016); }
    return b;
  }
  function archSculpt(g, x, y, z, s) { // 石质拱形摆件
    s = s || 1; var b = grp(g, x, y, z); b.scale.set(s, s, s); add(b, rbox(0.2, 0.025, 0.09, 0.01, 0.004), M.plain(0x2a2623, 0.5));
    var a = new T.Mesh(new T.TorusGeometry(0.075, 0.03, 16, 40, PI), M.trav()); a.position.set(0, 0.025, 0); a.castShadow = true; b.add(a); return b;
  }
  function pampas() { // 落地陶瓶里插一把蒲苇
    var g = grp(), r = rng(29), acc = tubes(), pl = [], Y = new T.Vector3(0, 1, 0), i, k;
    add(g, LG([[0.001, 0], [0.085, 0], [0.12, 0.04], [0.15, 0.2], [0.135, 0.4], [0.085, 0.53], [0.06, 0.58], [0.066, 0.61], [0.05, 0.605], [0.046, 0.57]].map(V2), 40), std('potPampas', { color: 0xd9cdb8, roughness: 0.85, bumpMap: noiseTex(), bumpScale: 0.004 }));
    for (i = 0; i < 9; i++) {
      var a = i * 0.7 + r() * 0.5, sp = 0.12 + r() * 0.3, L = 0.75 + r() * 0.45, top = [Math.cos(a) * sp, 0.6 + L, Math.sin(a) * sp];
      var c = taper(acc, [[0, 0.3, 0], [Math.cos(a) * 0.02, 0.6, Math.sin(a) * 0.02], [Math.cos(a) * sp * 0.5, 0.6 + L * 0.6, Math.sin(a) * sp * 0.5], top], 0.004, 0.002, 10, 5);
      for (k = 0; k < 22; k++) { var u = 0.62 + 0.38 * (k + r()) / 22, P = c.getPointAt(Math.min(1, u)), tg = c.getTangentAt(Math.min(1, u)), d = new T.Vector3(tg.x + (r() - 0.5) * 0.9, tg.y * 0.6 - 0.25, tg.z + (r() - 0.5) * 0.9).normalize(), w = 0.014 + r() * 0.012;
        pl.push({ p: [P.x + d.x * 0.03, P.y + d.y * 0.03, P.z + d.z * 0.03], q: new T.Quaternion().setFromUnitVectors(Y, d), s: [w, 0.05 + r() * 0.04, w], c: [0xeadcc2, 0xdccdb0, 0xf2e8d5, 0xd4c3a4][Math.floor(r() * 4)] }); }
    }
    tubesMesh(g, acc, M.plain(0xb7a27e, 0.9)); instMesh(g, budGeo(), std('instFluff', { color: 0xffffff, roughness: 1 }), pl); return g;
  }
  // 书桌的马鞍皮台面：皮纹、压边和一圈缝线
  function leatherTop(w, d, c) {
    var key = 'ltop' + c, base = css(new T.Color(c)), dark = mixc(c, 0x3a2414, 0.4), lite = mixc(c, 0xf3dcc0, 0.35);
    var t = tex(key, function () { var S = 1024, cv = document.createElement('canvas'); cv.width = S; cv.height = Math.round(S * d / w); var H = cv.height, x = cv.getContext('2d'), r = rng(3), i;
      x.fillStyle = base; x.fillRect(0, 0, S, H);
      for (i = 0; i < 60; i++) { var px = r() * S, py = r() * H, rad = 40 + r() * 160, gr = x.createRadialGradient(px, py, 0, px, py, rad); gr.addColorStop(0, i % 2 ? 'rgba(255,225,190,0.10)' : 'rgba(60,30,10,0.10)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(px - rad, py - rad, rad * 2, rad * 2); }
      for (i = 0; i < 26000; i++) { x.fillStyle = r() > 0.5 ? 'rgba(255,235,210,0.06)' : 'rgba(40,20,8,0.09)'; x.fillRect(r() * S, r() * H, 2, 2); }
      x.strokeStyle = dark; x.lineWidth = 3; x.strokeRect(14, 14, S - 28, H - 28); x.setLineDash([9, 7]); x.strokeStyle = lite; x.lineWidth = 2.4; x.strokeRect(24, 24, S - 48, H - 48); return cv; });
    t.wrapS = t.wrapT = T.ClampToEdgeWrapping; t.repeat.set(1, 1); t.anisotropy = 8;
    var p = new T.Mesh(new T.PlaneGeometry(w - 0.006, d - 0.006), std(key + 'm', { color: 0xffffff, roughness: 0.5, map: t, bumpMap: noiseTex(), bumpScale: 0.002, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 })); p.rotation.x = -PI / 2; p.receiveShadow = true; return p;
  }

  // ================= 按报价清单的尺寸和图片重做的几件 =================
  M.nero = function () { return std('nero', { map: imgTex('tex/stone-nero.webp'), roughness: 0.14 }); };
  M.emper = function () { return std('emper', { map: imgTex('tex/stone-emper.webp'), roughness: 0.12 }); };
  function fluted(rad, h, n) { // 竖纹圆柱：一圈凹槽
    var geo = new T.CylinderGeometry(rad, rad, h, n * 6, 1), p = geo.attributes.position, i; for (i = 0; i < p.count; i++) { var x = p.getX(i), z = p.getZ(i); if (Math.hypot(x, z) > rad * 0.5) { var k = 1 - 0.075 * (0.5 + 0.5 * Math.cos(Math.atan2(z, x) * n)); p.setX(i, x * k); p.setZ(i, z * k); } } geo.translate(0, h / 2, 0); geo.computeVertexNormals(); return vertGrain(geo);
  }
  function vertGrain(ge) { var p = ge.attributes.position, n = ge.attributes.normal, u = ge.attributes.uv, i; for (i = 0; i < p.count; i++) { if (Math.abs(n.getY(i)) > 0.7) u.setXY(i, p.getX(i), p.getZ(i)); else u.setXY(i, p.getY(i), Math.abs(n.getX(i)) > Math.abs(n.getZ(i)) ? p.getZ(i) : p.getX(i)); } u.needsUpdate = true; return ge; } // 竖着的木构件，木纹也要竖着走
  function ctMarbleBlock() { // 1400 × 700 × 300，整块石纹矮几
    var g = grp(); add(g, rbox(1.4, 0.3, 0.7, 0.015, 0.008), M.viola()); books(g, -0.3, 0.3, 0.02); vase(g, 0.12, 0.3, -0.08, 0xcbbba2, 0.8, true); candleSet(g, 0.45, 0.3, 0.1, 0.8); return g;
  }
  function tvcBench() { // 18 方案二：2.2 米。黑色金属格栅矮台，后面一道矮背板，右侧坐一只浅灰皮面两抽柜体，左侧留空放灯和书
    var g = grp(), bl = M.plain(0x1b1a19, 0.42), L = 2.2, D = 0.42, lea = M.leather(0xdbd5cb), i, bx = 0.24, bw = 1.56;
    for (i = 0; i < 9; i++) add(g, box(L, 0.016, 0.03), bl, 0, 0.2, -D / 2 + 0.035 + i * 0.044);
    add(g, box(L, 0.03, 0.02), bl, 0, 0.193, D / 2 - 0.01); add(g, box(L, 0.03, 0.02), bl, 0, 0.193, -D / 2 + 0.01); [-L / 2 + 0.01, L / 2 - 0.01].forEach(function (x) { add(g, box(0.02, 0.03, D), bl, x, 0.193, 0); });
    add(g, box(L - 0.12, 0.25, 0.022), bl, -0.06, 0.216, -D / 2 + 0.011);
    [-0.62, 0.72].forEach(function (x) { [-0.15, 0.15].forEach(function (z) { add(g, box(0.022, 0.193, 0.022), bl, x, 0, z); }); add(g, box(0.022, 0.022, 0.32), bl, x, 0.171, 0); });
    add(g, rbox(bw, 0.25, 0.37, 0.012, 0.006), lea, bx, 0.216, 0.02);
    [0, 1].forEach(function (k) { var p = grp(g, bx - bw / 2 + k * bw, 0.341, 0.205); add(p, box(bw / 2 - 0.006, 0.238, 0.012), lea, (k ? -1 : 1) * bw / 4, -0.119, 0.004); parts(g).doors.push({ pivot: p, axis: 'y', open: k ? 1.6 : -1.6 }); });
    add(g, box(0.004, 0.24, 0.004), M.plain(0x8a8378, 0.6), bx, 0.221, 0.213);
    lamp(g, -0.8, 0.216, 0.0, 0.9); books(g, -1.0, 0.216, 0.06, 0.2); books(g, -0.66, 0.216, 0.1, -0.1); archSculpt(g, 0.72, 0.466, 0, 0.75); vase(g, 0.9, 0.466, -0.02, 0xd9cdb8, 0.8, 'branch'); return g;
  }
  function chairC22() { // C22-14：480 × 480 × 800，黑色实木框，圆厚坐垫，弧形小靠背
    var g = grp(); if (pre(g, 'ch-c22')) return g; var bk = M.plain(0x1c1a19, 0.45), acc = tubes(), pr = [], i;
    [-1, 1].forEach(function (s) { add(g, rbox(0.05, 0.44, 0.055, 0.014, 0.006), bk, s * 0.17, 0, 0.165); taper(acc, [[s * 0.17, 0, -0.2], [s * 0.165, 0.44, -0.175], [s * 0.14, 0.66, -0.2]], 0.026, 0.02, 8, 8); });
    tubesMesh(g, acc, bk); add(g, box(0.3, 0.035, 0.03), bk, 0, 0.4, 0.165); add(g, box(0.3, 0.035, 0.03), bk, 0, 0.4, -0.175);
    soft(g, 'c22seat', [['p', 0, 0.475, 0, 0.235, 0.038, 0.225, 0.2, 0.034, 0], ['e', 0, 0.495, 0, 0.2, 0.04, 0.19, 0.03]], M.boucle(0xaaa69f), { cell: 0.018 }); // MD-Y723 产品图是灰色圈绒
    for (i = -2; i <= 2; i++) pr.push(['e', Math.sin(i * 0.36) * 0.2, 0.69, -Math.cos(i * 0.36) * 0.2 - 0.03, 0.075, 0.105 - Math.abs(i) * 0.01, 0.042, 0.05]);
    soft(g, 'c22back', pr, M.boucle(0xaaa69f), { cell: 0.016 }); return g;
  }
  function diningCone(o) { // J10129-134：椭圆岩板台面，镜面不锈钢锥形脚
    var g = grp(), L = o.L, W = o.W, zc = W / 2 + 0.32; add(g, oval(L, W, 0.035), o.top, 0, 0.715, 0); coneBase(g, o.base);
    (o.ends ? [[-L / 4, -zc, 0], [L / 4, -zc, 0], [-(L / 2 + 0.2), 0, PI / 2], [L / 2 + 0.2, 0, -PI / 2]] : [[-L / 4, zc, PI], [L / 4, zc, PI], [-L / 4, -zc, 0], [L / 4, -zc, 0]]).forEach(function (p) { var c = o.chair(); c.position.set(p[0], 0, p[1]); c.rotation.y = p[2]; g.add(c); parts(g).seats.push({ x: p[0], z: p[1], y: 0.5, face: p[2] }); });
    vase(g, 0, 0.75, 0, o.vase || 0xcdb99a, 1.0, 'branch'); fruitBowl(g, L * 0.2, 0.75, 0.06, 0.85); return g;
  }
  function desk(kind) {
    var g = grp();
    if (kind === 'oak') { // 23 方案二：1400 × 600 × 750，圆角实木台面，一只圆柱脚 + 一块板脚
      var o = M.oakH(); add(g, rbox(1.4, 0.055, 0.6, 0.29, 0.012), o, 0, 0.695, 0); var vl = vertGrain(rbox(0.36, 0.695, 0.2, 0.098, 0.004)); add(g, vl, o, -0.4, 0, -0.02); add(g, vl, o, 0.4, 0, -0.02); pre(g, 'desk-rim');
      add(g, rbox(0.5, 0.025, 0.36, 0.03, 0.008), o, 0.26, 0.62, 0.18); add(g, rbox(0.55, 0.005, 0.36, 0.02, 0.002), M.leather(0x6b4630), 0.1, 0.75, 0.02);
      var c = chairShell(0xe6dfd2); c.position.set(0.1, 0, 0.62); c.rotation.y = PI; g.add(c); parts(g).seats = [{ x: 0.1, z: 0.62, y: 0.49, face: PI }];
      lamp(g, -0.45, 0.75, -0.1, 1); books(g, 0.2, 0.755, -0.05, 0.1); potPlant(g, 0.52, 0.75, -0.16, 0.9);
    } else { // 23 方案一 S1247-48：1400 × 700 × 750，马鞍皮台面一端下折，黑色钢架
      var col = 0xa8703f, le = M.leather(col), bl = M.plain(0x1c1a19, 0.5);
      add(g, rbox(1.4, 0.03, 0.7, 0.02, 0.008), le, 0, 0.72, 0); var tp = leatherTop(1.4, 0.7, col); tp.position.y = 0.7512; g.add(tp); add(g, rbox(0.03, 0.34, 0.7, 0.012, 0.008), le, -0.7, 0.41, 0); add(g, rbox(0.03, 0.34, 0.7, 0.012, 0.008), le, 0.7, 0.41, 0);
      [-0.58, 0.62].forEach(function (x) { [-0.31, 0.31].forEach(function (z) { add(g, box(0.028, 0.72, 0.028), bl, x, 0, z); }); add(g, box(0.028, 0.028, 0.62), bl, x, 0, 0); add(g, box(0.028, 0.028, 0.62), bl, x, 0.692, 0); });
      add(g, box(1.2, 0.028, 0.028), bl, 0.02, 0.692, -0.31); add(g, box(1.2, 0.028, 0.028), bl, 0.02, 0, -0.31);
      var c2 = chairShell(0x9c6238); c2.position.set(0.12, 0, 0.72); c2.rotation.y = PI; g.add(c2); parts(g).seats = [{ x: 0.12, z: 0.72, y: 0.49, face: PI }];
      lamp(g, -0.42, 0.752, -0.1, 1); books(g, 0.1, 0.756, 0.05, 0.1); vase(g, 0.48, 0.752, -0.12, 0xd9cdb8, 0.7, true);
    }
    return g;
  }
  function consoleT(kind) { // 玄关台 1200 × 350 × 850
    var g = grp();
    if (kind === 'walnut') {
      add(g, rbox(1.2, 0.05, 0.35, 0.1, 0.015), M.walnut(), 0, 0.8, 0);
      add(g, facet(0.802, [[0, 0.100, 0], [0.035, 0.122, 0], [0.50, 0.140, 0.005], [0.93, 0.108, 0.004], [1, 0.098, 0]], 7, 6), M.plain(0xe9e2d6, 0.92), -0.33, 0, 0); add(g, facet(0.802, [[0, 0.110, -0.01], [0.035, 0.126, -0.008], [0.42, 0.120, 0.004], [0.92, 0.092, 0.032], [1, 0.086, 0.034]], 19, 6), M.plain(0xe9e2d6, 0.92), 0.33, 0, 0);
      vase(g, -0.32, 0.85, 0, 0xf1ece3, 1.25, 'branch'); books(g, 0.22, 0.85, 0, 0.05); archSculpt(g, 0.24, 0.905, 0, 0.8);
    } else {
      add(g, rbox(1.2, 0.04, 0.35, 0.17, 0.012), M.arabesc(), 0, 0.81, 0);
      curvePlate(g, champD(), 0.128, 0.81, 3.0, -0.20, 0, PI * 0.12, 0.075); curvePlate(g, champD(), 0.128, 0.81, 3.0, 0.22, 0, PI * 1.10, 0.075);
      vase(g, -0.36, 0.85, 0, 0xf1ece3, 1.25, 'branch'); archSculpt(g, 0.12, 0.85, 0.02); photoFrame(g, 0.42, 0.85, -0.02, 0.14, 0.18, -0.3, 'cloud');
    }
    return g;
  }

  // ---------- 阳台户外家具 ----------
  function rattan(c) { var t = photoTex('tex/rattan.webp', true); t.repeat.set(2, 2); return std('rattan' + c, { color: c, roughness: 0.85, map: t, bumpMap: t, bumpScale: 0.01, side: T.DoubleSide }); }
  function tube(g, mat, a, b, r) { var va = new T.Vector3(a[0], a[1], a[2]), vb = new T.Vector3(b[0], b[1], b[2]), d = vb.clone().sub(va), m = new T.Mesh(new T.CylinderGeometry(r, r, d.length(), 10), mat); m.position.copy(va).add(vb).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); m.castShadow = true; g.add(m); return m; }
  function outChair18() { // 藤编围合椅：前面敞开、后背高、两侧收低，深色金属脚，深蓝坐垫
    var g = grp(), rt = rattan(0xf2ead8), dk = M.plain(0x26282b, 0.45), N = 40, pos = [], uv = [], idx = [], i, j;
    for (i = 0; i <= N; i++) { var t = i / N, a = PI * (-0.28 + 1.56 * t), back = Math.sin(PI * t), top = 0.5 + 0.34 * back * back, rb = 0.3, rtp = 0.46 + 0.05 * back;
      for (j = 0; j <= 6; j++) { var v = j / 6, rr = rb + (rtp - rb) * Math.pow(v, 0.7), y = 0.3 + (top - 0.3) * v; pos.push(Math.cos(a) * rr, y, -Math.sin(a) * rr * 0.92 + 0.04); uv.push(t * 3, v); } }
    for (i = 0; i < N; i++) for (j = 0; j < 6; j++) { var p = i * 7 + j; idx.push(p, p + 7, p + 1, p + 1, p + 7, p + 8); }
    var geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    var sh = new T.Mesh(geo, rt); sh.castShadow = true; sh.receiveShadow = true; g.add(sh);
    for (i = 0; i < N; i++) { var q0 = i * 7 + 6, q1 = q0 + 7; tube(g, rt, [pos[q0 * 3], pos[q0 * 3 + 1], pos[q0 * 3 + 2]], [pos[q1 * 3], pos[q1 * 3 + 1], pos[q1 * 3 + 2]], 0.013); }
    add(g, cyl(0.31, 0.3, 0.03, 36), rt, 0, 0.29, 0.03).scale.z = 0.92;
    soft(g, 'outCush18', [['b', 0, 0, 0, 0.25, 0.045, 0.22, 0.05, 0.02]], M.fabric(0x232a3a), { cell: 0.025 }, 0, 0.33, 0.06);
    pillow(g, 0x232a3a, 0, 0.5, -0.2, 0.36, -0.3);
    [-1, 1].forEach(function (s) { tube(g, dk, [s * 0.2, 0.29, 0.18], [s * 0.34, 0.012, 0.36], 0.014); tube(g, dk, [s * 0.2, 0.29, -0.14], [s * 0.34, 0.012, -0.36], 0.014); tube(g, dk, [s * 0.34, 0.012, 0.36], [s * 0.34, 0.012, -0.36], 0.014); });
    parts(g).seats = [{ x: 0, z: 0.1, y: 0.4, face: 0 }]; return g;
  }
  function outTable18() { var g = grp(), dk = M.plain(0x2c3136, 0.4); add(g, cyl(0.31, 0.31, 0.018, 48), dk, 0, 0.4, 0); [0, 1, 2].forEach(function (i) { var a = i * PI * 2 / 3 + 0.5; tube(g, dk, [Math.cos(a) * 0.2, 0.4, Math.sin(a) * 0.2], [Math.cos(a) * 0.3, 0, Math.sin(a) * 0.3], 0.011); }); var ring = new T.Mesh(new T.TorusGeometry(0.24, 0.009, 6, 36), dk); ring.rotation.x = PI / 2; ring.position.y = 0.16; g.add(ring); add(g, cyl(0.055, 0.075, 0.13, 16), M.plain(0x1f2226, 0.5), 0.08, 0.418, -0.03); return g; }
  function rattanL() { var t = tex('rattanL', function () { return canvas(256, function (g, s) { var r = rng(17), x, y; g.fillStyle = '#b08d52'; g.fillRect(0, 0, s, s);
    for (y = 0; y < s; y += 8) for (x = (y / 8 % 2) * 8 - 16; x < s; x += 16) { g.fillStyle = 'rgb(' + [214 + (r() * 16 | 0), 190 + (r() * 14 | 0), 148 + (r() * 14 | 0)] + ')'; g.fillRect(x + 1, y + 1, 14, 6); g.fillStyle = 'rgba(255,242,208,0.5)'; g.fillRect(x + 2, y + 1.5, 12, 1.5); g.fillStyle = 'rgba(105,76,38,0.4)'; g.fillRect(x + 1, y + 6, 14, 1); } }); }, 1, true);
    return std('rattanL', { map: t, bumpMap: t, bumpScale: 0.012, roughness: 0.78, side: T.DoubleSide }); }
  function outChair23() { // 23 阳台椅：浅色藤编围合椅身（圆角方形，靠背比扶手略高），坐在白色方管框架上，灰蓝坐垫 + 米白靠枕
    var g = grp(), rt = rattanL(), wh = M.plain(0xf3f1ec, 0.38), hw = 0.38, zf = 0.32, zb = 0.36, R = 0.2, pts = [], i, a, L = [0];
    for (i = 0; i <= 12; i++) pts.push([-hw, zf + (-zb + R - zf) * i / 12]);
    for (i = 1; i <= 10; i++) { a = PI + PI / 2 * i / 10; pts.push([-hw + R + R * Math.cos(a), -zb + R + R * Math.sin(a)]); }
    for (i = 1; i <= 10; i++) pts.push([-hw + R + (2 * hw - 2 * R) * i / 10, -zb]);
    for (i = 1; i <= 10; i++) { a = PI * 1.5 + PI / 2 * i / 10; pts.push([hw - R + R * Math.cos(a), -zb + R + R * Math.sin(a)]); }
    for (i = 1; i <= 12; i++) pts.push([hw, -zb + R + (zf + zb - R) * i / 12]);
    for (i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    var at = function (u) { var d = u * L[L.length - 1], k = 1; while (k < L.length - 1 && L[k] < d) k++; var f = (d - L[k - 1]) / Math.max(1e-6, L[k] - L[k - 1]), p0 = pts[k - 1], p1 = pts[k], tx = p1[0] - p0[0], tz = p1[1] - p0[1], tl = Math.hypot(tx, tz) || 1; return [p0[0] + tx * f, p0[1] + tz * f, tz / tl, -tx / tl]; };
    var P = function (u, v, d) { var q = at(u), top = 0.6 + 0.1 * Math.pow(Math.sin(PI * u), 1.5), fl = -0.045 * (1 - v) + 0.03 * v - d; return [q[0] + q[2] * fl, 0.27 + (top - 0.27) * v, q[1] + q[3] * fl]; };
    var sh = shellGeo(P, 64, 8, 0.03, [13, 2.2]); add(g, sh.skin, rt); add(g, sh.rim, rt);
    add(g, rbox(0.68, 0.03, 0.62, 0.16, 0.01), rt, 0, 0.27, -0.02);
    soft(g, 'outCush23b', [['b', 0, 0, 0, 0.3, 0.055, 0.28, 0.06, 0.03]], M.fabric(0xa9bcc6), { cell: 0.025 }, 0, 0.36, 0.0);
    pillow(g, 0xece4d6, 0.03, 0.6, -0.2, 0.4, -0.32);
    [-1, 1].forEach(function (sd) { var x = sd * 0.415; // 白色方管侧框：前后腿、扶手上沿的横管、座面高度的横管
      add(g, box(0.024, 0.615, 0.024), wh, x, 0, 0.3); add(g, box(0.024, 0.655, 0.024), wh, x, 0, -0.31); var top = add(g, box(0.024, 0.024, 0.634), wh, x, 0.6, -0.005); top.rotation.x = 0.065; add(g, box(0.02, 0.02, 0.61), wh, x, 0.25, -0.005); });
    add(g, box(0.83, 0.02, 0.02), wh, 0, 0.25, -0.31); add(g, box(0.83, 0.02, 0.02), wh, 0, 0.25, 0.3);
    parts(g).seats = [{ x: 0, z: 0.06, y: 0.43, face: 0 }]; return g;
  }
  function outTable23() { var g = grp(), wh = M.plain(0xf3f1ec, 0.38); add(g, oval(1.15, 0.5, 0.03), M.oakL(), 0, 0.33, 0); [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(function (p) { tube(g, wh, [p[0] * 0.4, 0, p[1] * 0.17], [p[0] * 0.4, 0.33, p[1] * 0.17], 0.012); }); [-1, 1].forEach(function (s) { tube(g, wh, [s * 0.4, 0.1, -0.17], [s * 0.4, 0.1, 0.17], 0.01); }); tube(g, wh, [-0.4, 0.1, 0], [0.4, 0.1, 0], 0.01); add(g, cyl(0.035, 0.03, 0.06, 14), M.plain(0xe9e1d4, 0.6), -0.12, 0.36, 0.03); add(g, cyl(0.035, 0.03, 0.06, 14), M.plain(0xe9e1d4, 0.6), 0.02, 0.36, -0.05); return g; }

  // ---------- 目录 ----------
  // ================= 可替换产品（业主“可替换产品图”文件夹，33 款）：按实物照片建模 =================
  var DS = function (key, o) { o.side = T.DoubleSide; return std(key, o); };
  // 立着的异形软包板：pts 是正面轮廓，[x, y] 直线到，[x, y, cx, cy] 二次曲线到；厚 th，边缘圆角 b
  function panelGeo(pts, th, b) {
    var s = new T.Shape(); pts.forEach(function (p, i) { if (!i) s.moveTo(p[0], p[1]); else if (p.length > 2) s.quadraticCurveTo(p[2], p[3], p[0], p[1]); else s.lineTo(p[0], p[1]); }); s.closePath();
    var g = new T.ExtrudeGeometry(s, { depth: Math.max(th - 2 * b, 0.002), bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 5, curveSegments: 18 }); g.translate(0, 0, b); return g;
  }
  function blobShape(fn, n) { var s = new T.Shape(), i, p; for (i = 0; i < n; i++) { p = fn(i / n * 2 * PI); if (i) s.lineTo(p[0], p[1]); else s.moveTo(p[0], p[1]); } s.closePath(); return s; }
  // 同一块几何体按偏移量排成一排，合成一个网格（绗缝条、拉扣格、竖纹包边都用它，免得一件家具几十个网格）
  function repeatGeo(geo, offs) {
    if (geo.index) geo = geo.toNonIndexed();
    var p = geo.attributes.position.array, nm = geo.attributes.normal.array, uv = geo.attributes.uv.array, n = p.length / 3, P = new Float32Array(p.length * offs.length), N = new Float32Array(P.length), U = new Float32Array(uv.length * offs.length), i, j, b;
    for (j = 0; j < offs.length; j++) { b = j * n * 3; for (i = 0; i < n; i++) { P[b + i * 3] = p[i * 3] + offs[j][0]; P[b + i * 3 + 1] = p[i * 3 + 1] + offs[j][1]; P[b + i * 3 + 2] = p[i * 3 + 2] + offs[j][2]; } N.set(nm, b); U.set(uv, j * uv.length); }
    var o = new T.BufferGeometry(); o.setAttribute('position', new T.BufferAttribute(P, 3)); o.setAttribute('normal', new T.BufferAttribute(N, 3)); o.setAttribute('uv', new T.BufferAttribute(U, 2)); return o;
  }
  function row(n, f) { var a = [], i; for (i = 0; i < n; i++) a.push(f(i)); return a; }
  function sofaSeats(g, xs, y) { parts(g).seats = xs.map(function (x) { return { x: x, z: 0.2, y: y, face: 0 }; }); }

  // 厚垫圆角沙发：扶手、靠背连成一圈的胖壳，n 个坐垫 + n 个靠垫
  function swChunk(key, n, mat, armW, R) {
    var g = grp(), L = 3.2, D = 1.02, pr = [], i, sw = (L - 2 * armW) / n, x;
    pr.push(['p', 0, 0.12, 0, L / 2 - 0.02, 0.12, D / 2 - 0.02, R * 0.6, 0.05, 0]);
    pr.push(['b', 0, 0.42, -D / 2 + 0.14, L / 2 - 0.04, 0.27, 0.13, R * 0.5, 0.04]);
    [-1, 1].forEach(function (s) { pr.push(['p', s * (L / 2 - armW / 2), 0.36, 0.02, armW / 2, 0.3, D / 2 - 0.03, Math.min(R, armW / 2 - 0.01), 0.09, 0.03]); });
    soft(g, key + 'a', pr, mat, { cell: 0.032 });
    pr = []; for (i = 0; i < n; i++) { x = -L / 2 + armW + sw * (i + 0.5); pr.push(['p', x, 0.36, 0.14, sw / 2 - 0.006, 0.1, D / 2 - 0.2, 0.1, 0.07, 0]); pr.push(['b', x, 0.6, -D / 2 + 0.33, sw / 2 - 0.01, 0.17, 0.1, 0.09, 0, -0.16]); }
    soft(g, key + 'b', pr, mat, { cell: 0.03, lump: 0.004, lf: 7 });
    sofaSeats(g, n > 2 ? [-0.9, 0, 0.9] : [-0.65, 0.65], 0.58); return g;
  }
  function swSofa(k) {
    var g, L = 3.2, f, f2; g = grp(); if (pre(g, 'sw-sofa' + k)) return sofaSeats(g, k === 2 || k === 4 ? [-0.7, 0.7] : k === 6 ? [-0.75, 0.75] : [-0.9, 0, 0.9], [0, 0.4, 0.41, 0.41, 0.46, 0.43, 0.45][k]) || g;
    if (k === 2) { // 平直薄扶手，通长坐垫，三块靠垫，底下一圈浅色托边
      g = sofaBox({ L: L, D: 1.02, H: 0.72, arm: 0.15, n: 1, nb: 3, c: 0xe7e5e0, r: 0.03, leg: 0.06, p1: 0x1f1f21, p2: 0xf2f0ea });
      add(g, rbox(L - 0.2, 0.06, 0.84, 0.02, 0.005), BLK(), 0, 0, 0); add(g, rbox(L + 0.05, 0.03, 1.07, 0.03, 0.01), M.leather(0xd9cfbf), 0, 0.045, 0); pillow(g, 0xf2f0ea, 0.2, 0.55, 0, 0.46, -0.25, 0.2); return g;
    }
    if (k === 5) return swChunk('swOx', 3, M.fabric(0xdccfc2), 0.3, 0.12);
    if (k === 6) { g = swChunk('swOrig', 2, M.boucle(0x4d4f55), 0.36, 0.17); pillow(g, 0x4d4f55, -0.5, 0.66, 0.02, 0.48, -0.25, 0.15, 'boucle'); pillow(g, 0x4d4f55, 0.75, 0.66, 0.02, 0.48, -0.25, -0.2, 'boucle'); return g; }
    g = grp();
    if (k === 1) { // 矮平台 + 绗缝坐垫 + 矮靠背，两端是平躺的扶手垫，两只大靠包
      f = M.fabric(0x808287); f2 = M.fabric(0x8a8c91);
      add(g, rbox(L - 0.16, 0.05, 0.86, 0.02, 0.005), BLK(), 0, 0, 0); add(g, rbox(L, 0.2, 1.0, 0.1, 0.05), f2, 0, 0.05, 0);
      add(g, repeatGeo(rbox(0.366, 0.15, 0.74, 0.04, 0.05), row(8, function (i) { return [-1.295 + i * 0.37, 0, 0]; })), f, 0, 0.24, 0.1);
      add(g, rbox(L - 0.1, 0.33, 0.17, 0.06, 0.05), f, 0, 0.24, -0.4);
      [-1, 1].forEach(function (s) { add(g, rbox(0.52, 0.16, 0.84, 0.07, 0.06), f2, s * 1.33, 0.385, 0.04, 0, 0, -s * 0.1); add(g, rbox(0.6, 0.2, 0.2, 0.07, 0.06), f, s * 1.0, 0.55, -0.4); });
      pillow(g, 0x999b9f, -0.72, 0.64, -0.2, 0.62, -0.2); pillow(g, 0x999b9f, 0.42, 0.64, -0.2, 0.62, -0.2); pillow(g, 0x8a8884, 1.02, 0.59, -0.24, 0.5, -0.18, -0.2);
      sofaSeats(g, [-0.8, 0, 0.8], 0.51); return g;
    }
    if (k === 3) { // 扶手和底座外面包一圈竖纹，坐垫也是一条条的，镀铬脚
      f = M.fabric(0xdad9d4);
      [[-1.5, -0.42], [1.5, -0.42], [-1.5, 0.42], [1.5, 0.42], [0, -0.42], [0, 0.42]].forEach(function (p) { add(g, cyl(0.016, 0.016, 0.1, 12), M.chrome(), p[0], 0, p[1]); });
      add(g, rbox(L - 0.06, 0.2, 0.96, 0.03, 0.02), f, 0, 0.1, 0); add(g, rbox(L - 0.06, 0.44, 0.2, 0.03, 0.03), f, 0, 0.1, -0.38);
      [-1, 1].forEach(function (s) { add(g, rbox(0.2, 0.44, 0.96, 0.03, 0.03), f, s * 1.47, 0.1, 0); add(g, repeatGeo(rbox(0.045, 0.44, 0.076, 0.015, 0.015), row(13, function (j) { return [0, 0, -0.48 + j * 0.08]; })), f, s * 1.575, 0.1, 0); });
      add(g, repeatGeo(rbox(0.076, 0.2, 0.045, 0.015, 0.015), row(40, function (i) { return [-1.56 + i * 0.08, 0, 0]; })), f, 0, 0.1, 0.48);
      [-1, 1].forEach(function (s) { add(g, repeatGeo(rbox(0.076, 0.24, 0.045, 0.015, 0.015), row(3, function (i) { return [s * (1.4 + i * 0.08), 0, 0]; })), f, 0, 0.3, 0.48); });
      add(g, repeatGeo(rbox(0.15, 0.14, 0.72, 0.03, 0.04), row(18, function (i) { return [-1.292 + i * 0.152, 0, 0]; })), f, 0, 0.3, 0.1);
      [-0.9, 0, 0.9].forEach(function (x) { pillow(g, 0xdedcd7, x, 0.7, -0.14, 0.64, -0.2); }); pillow(g, 0xc9c7c2, -0.48, 0.63, 0.02, 0.4, -0.2, 0.2); pillow(g, 0xc9c7c2, 0.52, 0.63, 0.02, 0.4, -0.2, -0.15);
      sofaSeats(g, [-0.9, 0, 0.9], 0.56); return g;
    }
    // k === 4：两节矮胖的云朵，没有扶手，前沿圆鼓
    var pr = [['p', 0, 0.08, 0.02, 1.57, 0.08, 0.47, 0.2, 0.06, 0.02]];
    [-0.8, 0.8].forEach(function (x) { // 每节：实心的坐垫和靠背上，各鼓起一排排软包，软包之间的浅沟就是拉扣线
      pr.push(['p', x, 0.23, 0.1, 0.78, 0.13, 0.44, 0.3, 0.12, 0.03], ['b', x, 0.46, -0.37, 0.76, 0.17, 0.15, 0.13, 0.05, -0.25]);
      [-0.5, 0, 0.5].forEach(function (u) { pr.push(['e', x + u, 0.36, 0.3, 0.29, 0.1, 0.25, 0.045], ['e', x + u, 0.365, -0.04, 0.29, 0.1, 0.24, 0.045], ['e', x + u, 0.57, -0.33, 0.29, 0.17, 0.14, 0.045]); });
    });
    soft(g, 'swCloud4', pr, M.leather(0xefe9dc), { cell: 0.026, lump: 0.011, lf: 10 });
    [-0.8, 0.8].forEach(function (x) { [-0.25, 0.25].forEach(function (u) { var bt = M.leather(0xcfc6b4); add(g, ell(0.016, 0.01, 0.016), bt, x + u, 0.395, 0.3); add(g, ell(0.016, 0.01, 0.016), bt, x + u, 0.4, -0.04); add(g, ell(0.016, 0.01, 0.016), bt, x + u, 0.395, 0.13); add(g, ell(0.016, 0.016, 0.01), bt, x + u, 0.6, -0.2); }); });
    sofaSeats(g, [-0.8, 0.8], 0.52); return g;
  }

  // 床：床垫、被子、枕头、床头柜和台灯是一套，各款只换床架和床头
  function bedDress(g, my, o) {
    o = o || {}; var white = M.linen(0xf4efe6);
    add(g, rbox(1.8, 0.2, 2.0, 0.1, 0.05), white, 0, my, 0.05);
    soft(g, 'bedDuvet2', [['p', 0, 0.455, 0.35, 0.93, 0.05, 0.7, 0.12, 0.045, 0], ['e', -0.4, 0.455, 0.3, 0.42, 0.07, 0.58, 0.05], ['e', 0.42, 0.455, 0.4, 0.4, 0.07, 0.53, 0.05]], M.linen(o.duvet || 0xe6ddd0), { cell: 0.025 }, 0, my - 0.24, 0);
    footThrow(g, o.throwC || 0xc6b7a0, my + 0.265, 0.68);
    pillow(g, 0xf4efe6, -0.45, my + 0.35, -0.78, 0.62, -0.5); pillow(g, 0xf4efe6, 0.45, my + 0.35, -0.78, 0.62, -0.5); if (o.accent) pillow(g, o.accent, -0.12, my + 0.32, -0.58, 0.44, -0.6);
    return bedSide(g, my, o);
  }
  function bedSide(g, my, o) { // 两边的床头柜、台灯，以及能坐能躺的位置
    [-1.46, 1.46].forEach(function (x, i) { if (o.ns === 'cyl') nsCyl(g, x, -0.9, M.oak(), M.oak()); else nsBox(g, x, -0.9, o.ns === 'dark' ? M.plain(0x3a3430, 0.5) : M.walnut(), o.ns === 'dark' ? M.plain(0x3a3430, 0.5) : M.walnut(), true); lamp(g, x, 0.5, -0.9, 0.95, o.lamp); nsProps(g, x, 0.5, i); });
    parts(g).lie = { x: 0.6, z: 1.06, y: my + 0.28 }; parts(g).seats = [{ x: 0, z: 1.05, y: my + 0.2, face: 0 }]; return g;
  }
  function swBed(k) {
    var g = grp(); if (pre(g, 'sw-bed' + k)) return bedSide(g, [0, 0.245, 0.29, 0.26, 0.24, 0.26, 0.28, 0, 0.26, 0.27][k], { ns: k === 6 || k === 8 ? 'cyl' : k === 5 || k === 9 ? '' : 'dark' });
    var f, feet = function (h, r, x, z0, z1, m) { [[-x, z0], [x, z0], [-x, z1], [x, z1]].forEach(function (p) { add(g, cyl(r, r * 0.7, h, 10), m || BLK(), p[0], 0, p[1]); }); };
    if (k === 1) { // 薄床台 + 两只带扣的斜靠包，棕色皮
      f = M.leather(0xb7a48b); feet(0.14, 0.022, 0.8, -0.85, 0.9); soft(g, 'swBed1', [['p', 0, 0.2, 0.02, 1.08, 0.06, 1.14, 0.14, 0.055, 0]], f, { cell: 0.03 });
      add(g, rbox(2.0, 0.5, 0.07, 0.03, 0.02), f, 0, 0.24, -1.15);
      soft(g, 'swBed1h', [['b', -0.5, 0.66, -1.03, 0.49, 0.25, 0.085, 0.08, 0, -0.14], ['b', 0.5, 0.66, -1.03, 0.49, 0.25, 0.085, 0.08, 0, -0.14]], f, { cell: 0.028 });
      return bedDress(g, 0.24, { throwC: 0xb48a55, ns: 'dark', accent: 0xd9cdb8 });
    }
    if (k === 2) { // 高背方格拉扣，床架架在细长的镀铬脚上，奶白皮
      f = M.leather(0xe9e2d3); feet(0.2, 0.014, 0.9, -1.0, 1.0, M.chrome()); add(g, rbox(1.96, 0.12, 2.12, 0.06, 0.04), f, 0, 0.2, 0);
      add(g, rbox(2.3, 0.86, 0.08, 0.03, 0.02), f, 0, 0.2, -1.14);
      add(g, repeatGeo(rbox(0.318, 0.2, 0.1, 0.04, 0.04), [].concat.apply([], row(7, function (i) { return row(4, function (j) { return [(i - 3) * 0.3265, 0.045 + j * 0.2, 0]; }); }))), f, 0, 0.2, -1.07);
      return bedDress(g, 0.3, { ns: 'dark', throwC: 0xd9d2c4 });
    }
    if (k === 3) { // 一整块向两边张开的弧形皮床头，圆鼓的床围
      f = M.leather(0xb3a28c); feet(0.05, 0.05, 0.85, -0.95, 1.0, M.plain(0x2a2422, 0.5)); soft(g, 'swBed3', [['p', 0, 0.2, 0.02, 1.1, 0.15, 1.16, 0.25, 0.13, 0]], f, { cell: 0.03 });
      [-1, 1].forEach(function (s) { add(g, panelGeo([[0, 0], [s * 0.95, 0], [s * 1.2, 0.82, s * 1.0, 0.42], [0, 0.66, s * 0.58, 0.66]], 0.12, 0.05), f, 0, 0.2, -1.26, -0.1, -s * 0.1); });
      return bedDress(g, 0.26, { ns: 'dark', throwC: 0x2a2826, duvet: 0xf0ece4 });
    }
    if (k === 4) { // 横向一道道的靠背，床架悬在内缩的底座上，底下一圈灯带
      f = M.leather(0xcfc6b8); add(g, rbox(1.7, 0.1, 1.9, 0.02, 0.005), BLK(), 0, 0, 0); add(g, box(1.84, 0.012, 2.02), M.glow(0xffd98a), 0, 0.088, 0); add(g, rbox(2.0, 0.1, 2.16, 0.05, 0.03), f, 0, 0.1, 0);
      add(g, rbox(2.1, 0.72, 0.06, 0.03, 0.02), f, 0, 0.18, -1.2);
      add(g, repeatGeo(rbox(2.1, 0.115, 0.11, 0.05, 0.05), row(6, function (j) { return [0, j * 0.115, -j * 0.012]; })), f, 0, 0.2, -1.12);
      return bedDress(g, 0.18, { ns: 'dark', throwC: 0x2f2d2c, duvet: 0xf2efe9 });
    }
    if (k === 5) { // 方方正正的布艺床：落地床围，薄背板前面两块大方靠包
      f = M.tweed(0xe6e3dd); add(g, rbox(2.0, 0.26, 2.2, 0.03, 0.02), f, 0, 0, 0); add(g, rbox(2.06, 0.98, 0.08, 0.02, 0.015), f, 0, 0, -1.17);
      soft(g, 'swBed5h', [['b', -0.5, 0.66, -1.05, 0.5, 0.33, 0.075, 0.05, 0, -0.04], ['b', 0.5, 0.66, -1.05, 0.5, 0.33, 0.075, 0.05, 0, -0.04]], f, { cell: 0.028 });
      return bedDress(g, 0.2, { duvet: 0xf4f1ea, throwC: 0xe9e4da });
    }
    if (k === 6) { // 一整块大圆角靠背，圈绒，小黑脚
      f = M.boucle(0xe9e5dc); feet(0.12, 0.026, 0.86, -0.95, 0.95); add(g, rbox(1.96, 0.2, 2.14, 0.08, 0.05), f, 0, 0.12, 0);
      add(g, rbox(1.96, 0.11, 0.92, 0.26, 0.045), f, 0, 0.58, -1.19, PI / 2);
      return bedDress(g, 0.26, { ns: 'cyl', throwC: 0xc9bca6, duvet: 0xeceaf0 });
    }
    if (k === 8) { // 蝶翼床头：中间一道缺口，两片向外上方张开，圈绒
      f = M.boucle(0xd3cfc8); feet(0.04, 0.05, 0.9, -1.0, 1.05, M.plain(0x2a2422, 0.5)); soft(g, 'swBed8', [['p', 0, 0.17, 0.05, 1.12, 0.13, 1.2, 0.3, 0.1, 0]], f, { cell: 0.03 });
      [-1, 1].forEach(function (s) { add(g, panelGeo([[s * 0.02, 0], [s * 0.98, 0], [s * 1.2, 0.96, s * 1.06, 0.45], [s * 1.06, 1.04, s * 1.19, 1.06], [s * 0.02, 0.74, s * 0.5, 0.98]], 0.15, 0.06), f, 0, 0.12, -1.26, -0.06, -s * 0.07); });
      return bedDress(g, 0.22, { ns: 'cyl', throwC: 0xd6d0c6, duvet: 0xf0eee9 });
    }
    // k === 9：圆鼓的皮床围 + 一高一低两只大靠包
    f = M.leather(0xe3d8c2); soft(g, 'swBed9', [['p', 0, 0.17, 0.04, 1.12, 0.15, 1.18, 0.32, 0.14, 0]], f, { cell: 0.03 });
    soft(g, 'swBed9h', [['b', -0.55, 0.68, -1.08, 0.55, 0.37, 0.1, 0.1, 0, -0.12], ['b', 0.53, 0.62, -1.08, 0.52, 0.31, 0.1, 0.1, 0, -0.12]], f, { cell: 0.028 });
    return bedDress(g, 0.24, { throwC: 0xcdbfa6, accent: 0xcdbfa6, duvet: 0xf2efe8 });
  }

  function patagoniaTex() { // 棕白花岗纹：米白底上大大小小的棕、黑、驼色碎块，夹几道白筋
    return tex('patagonia', function () { return canvas(512, function (g, s) { var r = rng(88), i, k, cols = ['#3a2d26', '#6b4f3a', '#9a7a5a', '#c9b79c', '#1f1a18', '#d8cdbd', '#8a6a4a', '#f4f0e8'];
      g.fillStyle = '#efe9df'; g.fillRect(0, 0, s, s);
      for (i = 0; i < 300; i++) { var x = r() * s, y = r() * s, R = 5 + Math.pow(r(), 2.2) * 44, n = 7 + Math.floor(r() * 4), a0 = r() * 6.3; g.fillStyle = cols[Math.floor(r() * cols.length)]; g.globalAlpha = 0.75 + r() * 0.25; g.beginPath(); for (k = 0; k < n; k++) { var a = a0 + k / n * 6.283, rr = R * (0.55 + r() * 0.6); if (k) g.lineTo(x + Math.cos(a) * rr * 1.3, y + Math.sin(a) * rr); else g.moveTo(x + Math.cos(a) * rr * 1.3, y + Math.sin(a) * rr); } g.closePath(); g.fill(); }
      g.globalAlpha = 0.8; g.strokeStyle = '#f6f2ea'; for (i = 0; i < 9; i++) { g.lineWidth = 1.5 + r() * 4; g.beginPath(); g.moveTo(r() * s, 0); g.bezierCurveTo(r() * s, s * 0.3, r() * s, s * 0.7, r() * s, s); g.stroke(); } g.globalAlpha = 1; }); }, 1);
  }
  function printTex() { // 餐椅1 的面料：白底上黑色的枝叶印花
    return tex('swPrint', function () { return canvas(256, function (g, s) { var r = rng(61), i, k, x, y, a, L; g.fillStyle = '#f1efea'; g.fillRect(0, 0, s, s); g.strokeStyle = '#161616'; g.fillStyle = '#161616'; g.lineCap = 'round';
      for (i = 0; i < 26; i++) { x = r() * s; y = r() * s; a = r() * 6.3; g.lineWidth = 1.5 + r() * 3; g.beginPath(); g.moveTo(x, y); for (k = 0; k < 5; k++) { a += (r() - 0.5) * 1.1; L = 10 + r() * 22; x += Math.cos(a) * L; y += Math.sin(a) * L; g.lineTo(x, y); if (r() < 0.7) { g.save(); g.translate(x, y); g.rotate(a + (r() - 0.5) * 2); g.beginPath(); g.ellipse(6, 0, 5 + r() * 9, 2 + r() * 4, 0, 0, 6.3); g.fill(); g.restore(); g.beginPath(); g.moveTo(x, y); } } g.stroke(); }
      for (i = 0; i < 260; i++) { g.globalAlpha = 0.5 + r() * 0.5; g.beginPath(); g.arc(r() * s, r() * s, 0.6 + r() * 2.2, 0, 6.3); g.fill(); } g.globalAlpha = 1; }); }, 3);
  }
  // ================= 换款件（餐椅、餐桌、茶几、书桌），逐件对着产品照片建模 =================
  // 轮廓：一圈点 [x, z]，逆时针；圆角多边形、超椭圆、任意函数三种来法
  function rpts(P, r, n) { // 多边形倒圆角
    var o = [], N = P.length, i, k; n = n || 8; for (i = 0; i < N; i++) { var a = P[(i + N - 1) % N], b = P[i], c = P[(i + 1) % N], R = b[2] !== undefined ? b[2] : r, l1 = Math.hypot(a[0] - b[0], a[1] - b[1]), l2 = Math.hypot(c[0] - b[0], c[1] - b[1]), u = [(a[0] - b[0]) / l1, (a[1] - b[1]) / l1], v = [(c[0] - b[0]) / l2, (c[1] - b[1]) / l2], ang = Math.acos(Math.max(-1, Math.min(1, u[0] * v[0] + u[1] * v[1]))), t = Math.min(R / Math.tan(ang / 2), l1 * 0.499, l2 * 0.499), rr = t * Math.tan(ang / 2), h = rr / Math.sin(ang / 2), m = [u[0] + v[0], u[1] + v[1]], ml = Math.hypot(m[0], m[1]) || 1, cx = b[0] + m[0] / ml * h, cz = b[1] + m[1] / ml * h, a0 = Math.atan2(b[1] + u[1] * t - cz, b[0] + u[0] * t - cx), a1 = Math.atan2(b[1] + v[1] * t - cz, b[0] + v[0] * t - cx), d = a1 - a0; while (d > PI) d -= 2 * PI; while (d < -PI) d += 2 * PI; for (k = 0; k <= n; k++) o.push([cx + Math.cos(a0 + d * k / n) * rr, cz + Math.sin(a0 + d * k / n) * rr]); }
    return dense(o, 0.05);
  }
  function dense(o, s) { var q = [], i, k, n; for (i = 0; i < o.length; i++) { var a = o[i], b = o[(i + 1) % o.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 1e-5) continue; n = Math.max(1, Math.ceil(l / s)); for (k = 0; k < n; k++) q.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } return q; }
  function rect(w, d, r) { return rpts([[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]], r, 10); }
  function sup(w, d, p, n) { var o = [], i; n = n || 96; for (i = 0; i < n; i++) { var t = i / n * 2 * PI, c = Math.cos(t), s = Math.sin(t); o.push([w / 2 * Math.sign(c) * Math.pow(Math.abs(c), 2 / p), d / 2 * Math.sign(s) * Math.pow(Math.abs(s), 2 / p)]); } return o; }
  function curve(fn, n) { var o = [], i; n = n || 120; for (i = 0; i < n; i++) o.push(fn(i / n * 2 * PI)); return o; }
  function arcP(r, b) { var o = [], i; for (i = 0; i <= 6; i++) { var a = i / 6 * PI / 2; o.push(b ? [r * (1 - Math.sin(a)), r * (1 - Math.cos(a))] : [r * (1 - Math.cos(a)), r * Math.sin(a)]); } return o; } // [往里收多少, 高度]
  function RP(h, rb, rt) { return arcP(rb, 1).concat(arcP(rt).map(function (p) { return [p[0], h - rt + p[1]]; })); } // 直立体：底倒圆 rb、顶倒圆 rt
  // 沿轮廓放样：prof 从下到上 [往里收, 高度]；up/dn 是顶面、底面鼓起多少。贴图按“包布”的方式摊开，侧面不拉花
  function loft(pts, prof, up, dn, ur) {
    var N = pts.length, i, j, nx = [], nz = [], A = 0, cx = 0, cz = 0; pts.forEach(function (p, i) { var q = pts[(i + 1) % N]; A += p[0] * q[1] - q[0] * p[1]; cx += p[0] / N; cz += p[1] / N; }); if (A < 0) pts = pts.slice().reverse();
    for (i = 0; i < N; i++) { var a = pts[(i + N - 1) % N], b = pts[(i + 1) % N], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; nx.push(dz / l); nz.push(-dx / l); }
    var V = ur === 'v', M = V ? N + 1 : N, per = [0], pos = [], uv = [], idx = [], R = [], top = prof[prof.length - 1], bot = prof[0], F = [0.9, 0.7, 0.45, 0.2, 0.001], len = 0, L = [0]; for (j = 1; j < prof.length; j++) L.push(len += Math.hypot(prof[j][0] - prof[j - 1][0], prof[j][1] - prof[j - 1][1]));
    if (dn !== null) F.slice().reverse().forEach(function (f) { R.push([bot[0], bot[1] - (dn || 0) * (1 - f * f), 0, f]); });
    prof.forEach(function (p, j) { R.push([p[0], p[1], dn === null ? len - L[j] : Math.min(len - L[j], L[j]), 1]); }); if (up !== null) F.forEach(function (f) { R.push([top[0], top[1] + (up || 0) * (1 - f * f), 0, f]); });
    for (i = 0; i < N; i++) per.push(per[i] + Math.hypot(pts[(i + 1) % N][0] - pts[i][0], pts[(i + 1) % N][1] - pts[i][1]));
    R.forEach(function (r) { for (var k = 0; k < M; k++) { i = k % N; var x = pts[i][0] - nx[i] * r[0], z = pts[i][1] - nz[i] * r[0]; x = cx + (x - cx) * r[3]; z = cz + (z - cz) * r[3]; pos.push(x, r[1], z); var d = r[2]; if (V) uv.push(r[1], per[k]); else if (ur) uv.push((x + nx[i] * Math.min(d, ur[2] || 0.03)) / ur[0] + 0.5, 0.5 - (z + nz[i] * Math.min(d, ur[2] || 0.03)) / ur[1]); else uv.push(x + nx[i] * d, -(z + nz[i] * d)); } });
    for (j = 0; j < R.length - 1; j++) for (i = 0; i < N; i++) { var i2 = V ? i + 1 : (i + 1) % N, p = j * M + i, q = j * M + i2, s = p + M, t = q + M; idx.push(p, s, q, q, s, t); }
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    if (V) { var nn = g.attributes.normal; for (j = 0; j < R.length; j++) { p = j * M; q = p + N; var a0 = nn.getX(p) + nn.getX(q), a1 = nn.getY(p) + nn.getY(q), a2 = nn.getZ(p) + nn.getZ(q), l0 = Math.hypot(a0, a1, a2) || 1; nn.setXYZ(p, a0 / l0, a1 / l0, a2 / l0); nn.setXYZ(q, a0 / l0, a1 / l0, a2 / l0); } } return g;
  }
  function rot(geo) { var u = geo.attributes.uv, i, t; for (i = 0; i < u.count; i++) { t = u.getX(i); u.setXY(i, u.getY(i), t); } return geo; } // 贴图转 90 度：立着的木板、木腿，木纹顺着高度走
  function cylV(rad, h) { var c = cyl(rad, rad, h, 48), u = c.attributes.uv, i; for (i = 0; i < u.count; i++) u.setXY(i, u.getY(i) * h, u.getX(i) * 2 * PI * rad); return c; }
  function latV(c, rad) { var u = c.attributes.uv, y = c.attributes.position, i; for (i = 0; i < u.count; i++) u.setXY(i, y.getY(i), u.getX(i) * 2 * PI * rad); return c; }
  function pstone(k, r) { return std('pst-' + k, { map: imgTex('tex/p-' + k + '.webp'), roughness: r || 0.14, envMapIntensity: 0.95 }); }
  function photoTop(g, pts, h, k, w, d, y, x, z, rb, rt) { return add(g, loft(pts, RP(h, rb === undefined ? 0.006 : rb, rt === undefined ? 0.004 : rt), 0, 0, [w, d]), pstone(k), x || 0, y, z || 0); } // 台面花纹是从产品照片上拉正取下来的
  function blackAsh() { var t = woodTex2('ashBlk', '#252322', '#0f0e0e', 57); return std('ashBlk', { map: t, normalMap: imgTex('tex/wood-n.jpg', 1, 1), normalScale: new T.Vector2(0.9, 0.9), roughness: 0.5 }); }
  function redOak() { var t = woodTex2('oakR', '#d2a27c', '#a36c45', 21); return std('oakR', { map: t, normalMap: imgTex('tex/wood-n.jpg', 1, 1), normalScale: new T.Vector2(0.6, 0.6), roughness: 0.5 }); }
  function brushed(c, r) { return std('br' + c, { color: c, roughness: r || 0.34, metalness: 1, normalMap: imgTex('tex/wood-n.jpg', 1, 1), normalScale: new T.Vector2(0.10, 0.10) }); }
  // 几片弧面背靠背拼的柱脚：每两个尖角之间是一道往里凹的弧
  function starPts(n, R, tw, c, a0, m) { var o = [], i, k; m = m || 14; for (i = 0; i < n; i++) { var a = a0 + i * 2 * PI / n, b = a + 2 * PI / n, p = [Math.cos(a) * R - Math.sin(a) * tw, Math.sin(a) * R + Math.cos(a) * tw], q = [Math.cos(b) * R + Math.sin(b) * tw, Math.sin(b) * R - Math.cos(b) * tw], mm = (a + b) / 2, e = [Math.cos(mm) * c, Math.sin(mm) * c]; for (k = 0; k <= m; k++) { var t = k / m, u = 1 - t; o.push([u * u * p[0] + 2 * u * t * e[0] + t * t * q[0], u * u * p[1] + 2 * u * t * e[1] + t * t * q[1]]); } } return o; }
  function wedge(P, i0, i1, inn) { var o = P.slice(i0, i1 + 1), i, q = []; for (i = o.length - 1; i >= 0; i--) q.push([o[i][0] * inn, o[i][1] * inn]); return o.concat(q); }
  function prism(pts, h) { return loft(pts, [[0, 0], [0, 0.0005], [0, h - 0.0005], [0, h]], 0, 0, 'v'); }
  function flatten(geo) { var g = geo.toNonIndexed(); g.computeVertexNormals(); return g; } // 平面件：每个面各自的法线，棱角硬
  function side9(shape, th, b) { var g = new T.ExtrudeGeometry(shape, { depth: th - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 3, curveSegments: 20 }); g.translate(0, 0, b - th / 2); return g; } // 立面轮廓 (x, y) 拉出厚度，厚度沿 z
  function path9(P, r) { var c = new T.CurvePath(), v = P.map(function (p) { return new T.Vector3(p[0], p[1], p[2]); }), last = v[0], i; for (i = 1; i < v.length - 1; i++) { var a = v[i - 1].clone().sub(v[i]), b = v[i + 1].clone().sub(v[i]), t = Math.min(r, a.length() * 0.49, b.length() * 0.49), p = v[i].clone().add(a.setLength(t)), q = v[i].clone().add(b.setLength(t)); c.add(new T.LineCurve3(last, p)); c.add(new T.QuadraticBezierCurve3(p, v[i].clone(), q)); last = q; } c.add(new T.LineCurve3(last, v[v.length - 1])); return c; }
  function pipe(g, m, P, rad, r) { return add(g, new T.TubeGeometry(path9(P, r || 0.05), Math.max(24, P.length * 18), rad, 18, false), m); }
  function rev(prof, secs, off) { // 旋转体，木纹按放射方向一片一片拼
    var pos = [], uv = [], nor = [], idx = [], S = Math.max(6, Math.ceil(96 / secs)), k, i, j, p = prof.slice(), q, l = [0]; for (k = 0; k < 2; k++) { q = [p[0]]; for (i = 0; i < p.length - 1; i++) { var o = Math.min(0.25, 0.012 / Math.max(Math.hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]), 1e-5)), a = p[i], b = p[i + 1]; q.push([a[0] + (b[0] - a[0]) * o, a[1] + (b[1] - a[1]) * o], [b[0] + (a[0] - b[0]) * o, b[1] + (a[1] - b[1]) * o]); } q.push(p[p.length - 1]); p = q; }
    for (i = 1; i < p.length; i++) l.push(l[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); var M = p.length;
    for (k = 0; k < secs; k++) for (j = 0; j <= S; j++) { var th = (k + j / S) / secs * 2 * PI, c = Math.cos(th), s = Math.sin(th), f = (j / S - 0.5) * 2 * PI / secs; for (i = 0; i < M; i++) { var A = p[Math.max(i - 1, 0)], B = p[Math.min(i + 1, M - 1)], nx = B[1] - A[1], ny = A[0] - B[0], L = Math.hypot(nx, ny) || 1; pos.push(p[i][0] * c, p[i][1], p[i][0] * s); nor.push(nx / L * c, ny / L, nx / L * s); uv.push(l[i] + k * 0.37 + (off || 0), f * Math.max(p[i][0], 0.05) + k * 0.61); if (j < S && i < M - 1) { var e = pos.length / 3 - 1; idx.push(e, e + 1, e + M, e + M, e + 1, e + M + 1); } } }
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
  }
  function mir(g) { g.scale(-1, 1, 1); var i, a = g.index ? g.index.array : null, t; if (a) for (i = 0; i < a.length; i += 3) { t = a[i]; a[i] = a[i + 1]; a[i + 1] = t; } g.computeVertexNormals(); return g; }
  function taper9(g, m, x0, z0, x1, z1, h, r0, r1, sq) { // 上粗下细、往外撇的腿
    var geo = loft(sq ? sup(2, 2, sq, 28) : sup(2, 2, 2, 24), [[0, 0], [0, 0.004], [0, h * 0.5], [0, h]], 0, 0, 'v'), p = geo.attributes.position, i; for (i = 0; i < p.count; i++) { var t = Math.max(0, Math.min(1, p.getY(i) / h)), r = r0 + (r1 - r0) * t; p.setXYZ(i, x0 + (x1 - x0) * t + p.getX(i) * r, p.getY(i), z0 + (z1 - z0) * t + p.getZ(i) * r); } geo.computeVertexNormals(); return add(g, geo, m);
  }
  function printM() { var t = imgTex('tex/p-print.webp', 2.11); t.wrapS = t.wrapT = T.MirroredRepeatWrapping; t.repeat.set(2.1, 4.8); t.offset.set(0.5, 0.35); return std('swPrint2', { map: t, roughness: 0.95, normalMap: imgTex('tex/fab-linen-n.jpg', 5, 1), normalScale: new T.Vector2(0.5, 0.5) }); }

  // 5 款餐椅（椅面朝 +z，靠背在 -z）
  function swChair(k) {
    var g = grp(), w, f, c, s, i, q;
    if (k === 1) { // 胡桃木架：后面一块中间开缝的宽立板，前面两条上粗下细的方圆腿；横着一只胶囊形大靠枕
      w = M.walnut(); f = printM();
      s = new T.Shape(); s.moveTo(-0.115, 0); s.lineTo(0.115, 0); s.lineTo(0.115, 0.68); s.lineTo(-0.115, 0.68); s.closePath(); q = new T.Path(); q.moveTo(-0.011, 0.06); q.lineTo(-0.011, 0.675); q.lineTo(0.011, 0.675); q.lineTo(0.011, 0.06); q.closePath(); s.holes.push(q); c = rot(side9(s, 0.032, 0.003)); c.rotateX(-0.03); add(g, c, w, 0, 0, -0.205);
      [-1, 1].forEach(function (e) { taper9(g, w, e * 0.20, 0.185, e * 0.185, 0.17, 0.41, 0.015, 0.024, 3.5); add(g, rbox(0.026, 0.055, 0.35, 0.006, 0.003), w, e * 0.185, 0.355, -0.01); });
      add(g, rbox(0.36, 0.055, 0.026, 0.006, 0.003), w, 0, 0.355, 0.17); add(g, rbox(0.38, 0.055, 0.026, 0.006, 0.003), w, 0, 0.355, -0.175);
      add(g, loft(sup(0.47, 0.43, 3.4, 96), [[0.05, 0], [0.02, 0.006], [0.004, 0.022], [0, 0.038], [0.006, 0.054], [0.026, 0.070], [0.055, 0.080]], 0.012, 0), f, 0, 0.408, 0.005);
      c = loft(rect(0.46, 0.21, 0.104), [[0.045, 0], [0.016, 0.010], [0.003, 0.028], [0, 0.048], [0.003, 0.068], [0.016, 0.086], [0.045, 0.096]], 0.006, 0.006); c.rotateX(PI / 2 - 0.10); add(g, c, f, 0, 0.745, -0.235);
      [-1, 1].forEach(function (e) { add(g, rbox(0.018, 0.075, 0.016, 0.006, 0.003), w, e * 0.165, 0.650, -0.150); });
    } else if (k === 2) { // 橡木座框和四条外撇腿一气连成，奶白皮座垫；整片圆肩皮靠背，边上走一道明线
      w = redOak(); f = M.leather(0xe6dfd1);
      add(g, loft(sup(0.47, 0.455, 5, 96), RP(0.042, 0.010, 0.006), 0, 0), w, 0, 0.385, 0);
      [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(function (e) { taper9(g, w, e[0] * 0.232, e[1] * 0.225 + (e[1] < 0 ? -0.03 : 0), e[0] * 0.196, e[1] * 0.188, 0.40, 0.0125, 0.0245, 2.8); });
      add(g, loft(sup(0.44, 0.42, 4.4, 96), [[0.014, 0], [0.002, 0.012], [0, 0.028], [0.010, 0.044], [0.036, 0.056], [0.07, 0.062]], 0.010, 0), f, 0, 0.424, 0.012);
      q = rpts([[-0.226, 0, 0.02], [0.226, 0, 0.02], [0.196, 0.46, 0.15], [-0.196, 0.46, 0.15]], 0.02, 14); c = loft(q, [[0.018, 0], [0.004, 0.006], [0, 0.018], [0.004, 0.030], [0.018, 0.036]], 0.010, 0.003); bend9(c, 0.055); c.rotateX(-PI / 2 - 0.0); c = c.clone(); c.scale(1, 1, 1); backUp(g, c, f, 0.415, -0.232, 0.15);
      q = loft(q, [[0.0105, 0.0335], [0.0085, 0.0355], [0.0075, 0.0335]], null, null); bend9(q, 0.055); q.rotateX(-PI / 2); backUp(g, q, M.leather(0xc9bfac), 0.415, -0.232, 0.15);
    } else if (k === 3) { // 钥匙孔形的高靠背板：上面一个圆环，中间一道沟；前面两条扁腿，圆鼓的圈绒坐垫
      w = M.walnut(); f = M.boucle(0xe9e5dc);
      s = new T.Shape(); s.moveTo(-0.092, 0); s.lineTo(0.092, 0); s.quadraticCurveTo(0.058, 0.34, 0.066, 0.60); s.quadraticCurveTo(0.072, 0.735, 0.063, 0.775); s.absarc(0, 0.845, 0.094, -0.84, PI + 0.84, false); s.quadraticCurveTo(-0.072, 0.735, -0.066, 0.60); s.quadraticCurveTo(-0.058, 0.34, -0.092, 0); q = new T.Path(); q.absarc(0, 0.845, 0.040, 0, 2 * PI, true); s.holes.push(q); c = rot(side9(s, 0.036, 0.004));
      (function (p) { for (var i = 0; i < p.count; i++) { var y = p.getY(i); p.setZ(i, p.getZ(i) - 0.20 - 0.075 * Math.pow((y - 0.42) / 0.5, 2) * (y > 0.42 ? 1 : 0.6)); } })(c.attributes.position); c = tessY(c); c.computeVertexNormals(); add(g, c, w, 0, 0, 0);
      add(g, rbox(0.012, 0.74, 0.006, 0.002, 0.001), M.plain(0x2b1a12, 0.8), 0, 0.03, -0.196);
      [-1, 1].forEach(function (e) { add(g, rot(rbox(0.062, 0.40, 0.030, 0.006, 0.004)), w, e * 0.135, 0, 0.125, 0, -e * 0.62); });
      [-1, 1].forEach(function (e) { add(g, rbox(0.022, 0.045, 0.34, 0.005, 0.003), w, e * 0.092, 0.355, -0.035, 0, e * 0.25); }); add(g, rbox(0.25, 0.045, 0.022, 0.005, 0.003), w, 0, 0.355, 0.125);
      add(g, loft(sup(0.43, 0.43, 2.2, 88), [[0.05, 0], [0.016, 0.006], [0.002, 0.026], [0.002, 0.044], [0.018, 0.066], [0.05, 0.080]], 0.014, 0), f, 0, 0.40, 0);
    } else if (k === 4) { // 一根钢管弯出来的椅架：前腿顶端弯进座下，后腿往外撇、上去接住一根弯弯的黑皮圆枕
      w = std('swMirror', { color: 0xdedfe0, roughness: 0.07, metalness: 1 }); f = M.leather(0x26262a);
      [-1, 1].forEach(function (e) { pipe(g, w, [[e * 0.205, 0.008, 0.185], [e * 0.195, 0.415, 0.165], [e * 0.10, 0.425, -0.02], [e * 0.165, 0.435, -0.185]], 0.0095, 0.055); pipe(g, w, [[e * 0.195, 0.008, -0.245], [e * 0.190, 0.36, -0.225], [e * 0.163, 0.46, -0.188], [e * 0.158, 0.78, -0.225]], 0.0095, 0.08); add(g, cyl(0.011, 0.011, 0.010, 20), M.plain(0x111111, 0.7), e * 0.205, 0, 0.185); add(g, cyl(0.011, 0.011, 0.010, 20), M.plain(0x111111, 0.7), e * 0.195, 0, -0.245); });
      add(g, loft(sup(0.44, 0.43, 2, 96), [[0.045, 0], [0.012, 0.005], [0.001, 0.020], [0.002, 0.034], [0.018, 0.050], [0.05, 0.060]], 0.010, 0), f, 0, 0.43, 0.01);
      c = new T.TubeGeometry(new T.QuadraticBezierCurve3(new T.Vector3(-0.232, 0.785, -0.165), new T.Vector3(0, 0.785, -0.335), new T.Vector3(0.232, 0.785, -0.165)), 48, 0.036, 28, false); add(g, c, f);
      [-1, 1].forEach(function (e) { var q = new T.CylinderGeometry(0.036, 0.036, 0.010, 32); q.rotateZ(PI / 2); add(g, q, f, e * 0.235, 0.785, -0.162, 0, -e * 0.633); q = new T.TorusGeometry(0.026, 0.0016, 8, 36); q.rotateY(PI / 2); add(g, q, M.plain(0x101012, 0.5), e * 0.2395, 0.785, -0.1585, 0, -e * 0.633); });
    } else { // 全包皮椅：直挺的梯形靠背，两侧一条斜线过渡到坐面，四条包皮的细腿
      f = M.leather(0xcdbfae); c = M.leather(0xb7a896);
      [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(function (e) { taper9(g, f, e[0] * 0.212, e[1] * 0.205 + (e[1] < 0 ? -0.045 : 0), e[0] * 0.205, e[1] * 0.195, 0.43, 0.0115, 0.022, 4); });
      add(g, loft(rect(0.455, 0.44, 0.03), [[0.008, 0], [0, 0.008], [0, 0.040], [0.006, 0.054], [0.022, 0.062]], 0.007, 0), f, 0, 0.395, 0);
      q = rpts([[-0.222, 0, 0.012], [0.222, 0, 0.012], [0.200, 0.455, 0.022], [-0.200, 0.455, 0.022]], 0.012, 6); i = loft(q, [[0.008, 0], [0, 0.008], [0, 0.026], [0.008, 0.034]], 0.006, 0.002); bend9(i, 0.03); i.rotateX(-PI / 2); backUp(g, i, f, 0.42, -0.222, 0.21);
      [-1, 1].forEach(function (e) { var s = new T.Shape(), h, p, i, tn = Math.tan(0.21); s.moveTo(-0.004, 0); s.lineTo(0.27, 0); s.quadraticCurveTo(0.075, 0.11, 0.030 - 0.445 * tn, 0.445); s.lineTo(-0.004 - 0.445 * tn, 0.445); s.closePath(); h = side9(s, 0.012, 0.004); h.rotateY(-PI / 2); p = h.attributes.position; for (i = 0; i < p.count; i++) p.setX(i, p.getX(i) + e * (0.2185 - p.getY(i) * 0.048)); h.computeVertexNormals(); add(g, h, f, 0, 0.425, -0.187); });
    }
    return g;
  }
  function bend9(geo, d) { var p = geo.attributes.position, i; for (i = 0; i < p.count; i++) { var x = p.getX(i) / 0.2; p.setY(i, p.getY(i) + d * x * x); } geo.computeVertexNormals(); return geo; } // 靠背左右往前抱一点
  function backUp(g, geo, m, y, z, tilt) { var P = geo.attributes.position, I = geo.index.array, i, t; for (i = 0; i < P.count; i++) P.setZ(i, -P.getZ(i)); for (i = 0; i < I.length; i += 3) { t = I[i]; I[i] = I[i + 1]; I[i + 1] = t; } geo.computeVertexNormals(); var b = grp(g, 0, y, z); b.rotation.x = -tilt; var a = add(b, geo, m); a.rotation.set(0, 0, 0); return b; }
  function tessY(geo) { return geo; }
  root.HBT_SWCHAIR = swChair;

  // 5 款餐桌（都按 1800 × 900 × 750）：四把椅子和桌上的花瓶是一套
  function swDin(k) {
    var g = grp(), L = 1.8, W = 0.9, chair = 0x8b8378, m, m2, s, q, c;
    if (k === 1) { // 白晶石，圆边；两只黑漆折板脚：一大一小两片斜着合在一起，顶上露一截内撑
      photoTop(g, rect(L, W, 0.075), 0.034, 'dt1', L, W, 0.716, 0, 0, 0.016, 0.014); m = std('swLacK', { color: 0x141415, roughness: 0.16, envMapIntensity: 0.4 });
      [-1, 1].forEach(function (e) { add(g, loft(rpts([[e * 0.49, -0.30], [e * 0.565, -0.30], [e * 0.70, 0.10], [e * 0.575, 0.31], [e * 0.50, 0.31]], 0.012, 6), RP(0.665, 0.004, 0.006), 0, 0), m, 0, 0, 0); add(g, rbox(0.05, 0.06, 0.44, 0.01, 0.003), m, e * 0.555, 0.66, 0.02); }); chair = 0x3a3a3c;
    } else if (k === 2) { // 黑白根石；黑木板下端拐个弯，跟一条镜面钢腿连成 U 形
      photoTop(g, rect(L, W, 0.07), 0.026, 'dt2', L, W, 0.724, 0, 0, 0.012, 0.005); m = blackAsh(); m2 = std('swNickel', { color: 0xd9d3c8, roughness: 0.10, metalness: 1, side: T.DoubleSide });
      s = new T.Shape(); s.moveTo(-0.28, 0.05); s.absarc(-0.24, 0.052, 0.04, PI, 1.5 * PI, false); s.lineTo(0.185, 0.012); s.lineTo(0.185, 0.115); s.lineTo(0.135, 0.115); s.absarc(0.105, 0.145, 0.03, -PI / 2, -PI, true); s.lineTo(0.075, 0.722); s.lineTo(-0.28, 0.722); s.closePath();
      [-1, 1].forEach(function (e) { var a = rot(side9(s, 0.075, 0.004)); a.rotateY(PI / 2); add(g, a, m, e * 0.60, 0, 0, 0, e > 0 ? 0 : PI); var b = grp(g, e * 0.60, 0, 0, e > 0 ? 0 : PI); add(b, rbox(0.077, 0.722, 0.085, 0.004, 0.0015), m2, 0, 0, -0.2275); // 钢腿
        var P = [], i; P.push([-0.0765, 0.722]); for (i = 0; i <= 10; i++) { var t = i / 10 * PI / 2; P.push([-0.105 - 0.0285 * Math.cos(t + PI) - 0.0, 0.145 - 0.0285 * Math.sin(t)]); } P.push([-0.186, 0.1165]); var G = ribbon(P, 0.070); add(b, G, m2); add(b, cyl(0.012, 0.012, 0.014, 16), M.plain(0x111111, 0.7), 0, 0, 0.22); add(b, cyl(0.012, 0.012, 0.014, 16), M.plain(0x111111, 0.7), 0, 0, -0.10); }); chair = 0x6b5a4a;
    } else if (k === 3) { // 黑白纹石；每边一组弧面铜板脚，尖角上包一道深色窄条
      photoTop(g, rect(L, W, 0.02), 0.030, 'dt3', L, W, 0.720, 0, 0, 0.022, 0.004); m = brushed(0x75665a, 0.36); m2 = M.metal(0x2e2926, 0.35);
      [-1, 1].forEach(function (e) { var P = starPts(4, 0.30, 0.012, 0.055, 0, 16), i; add(g, prism(P.map(function (p) { return [p[0] * 0.82, p[1]]; }), 0.722), m, e * 0.50, 0, 0); for (i = 0; i < 4; i++) { var a = i * PI / 2, x = Math.cos(a) * 0.30 * 0.82, z = Math.sin(a) * 0.30; add(g, rbox(i % 2 ? 0.030 : 0.008, 0.722, i % 2 ? 0.008 : 0.030, 0.002, 0.001), m2, e * 0.50 + x, 0, z); } }); chair = 0x2c2c2e;
    } else if (k === 4) { // 白条纹石，厚圆边；两只镜面钢箱脚，侧面拉丝，贴地一圈细踢脚
      photoTop(g, rect(L, W, 0.045), 0.040, 'dt1', L, W, 0.710, 0, 0, 0.018, 0.018); m = std('swMirror', { color: 0xdedfe0, roughness: 0.07, metalness: 1 }); m2 = brushed(0x9fa1a4, 0.44);
      [-1, 1].forEach(function (e) { add(g, rbox(0.11, 0.70, 0.60, 0.010, 0.003), m, e * 0.56, 0.012, 0); add(g, rot(rbox(0.1135, 0.66, 0.565, 0.004, 0.0015)), m2, e * 0.56, 0.042, 0); add(g, rbox(0.118, 0.022, 0.608, 0.006, 0.002), m, e * 0.56, 0, 0); }); chair = 0x1f1f21;
    } else { // 花岗纹跑道形台面，两头是整圆；两只圆边钢板脚
      photoTop(g, rect(L, W, 0.449), 0.028, 'dt5', L, W, 0.722, 0, 0, 0.012, 0.004); m = brushed(0x55504c, 0.28); m2 = std('swGunGloss', { color: 0x3b3735, roughness: 0.12, metalness: 1 });
      [-1, 1].forEach(function (e) { add(g, loft(rect(0.085, 0.50, 0.040), RP(0.722, 0.004, 0.002), 0, 0, 'v'), m, e * 0.50, 0, 0); add(g, loft(rect(0.0865, 0.17, 0.040), RP(0.718, 0.004, 0.002), 0, 0, 'v'), m2, e * 0.50, 0.002, 0.168); }); chair = 0xcfc3ae;
    }
    var zc = W / 2 + 0.32; [[-L / 4, zc, PI], [L / 4, zc, PI], [-L / 4, -zc, 0], [L / 4, -zc, 0]].forEach(function (p) { var c = chairSide(chair); c.position.set(p[0], 0, p[1]); c.rotation.y = p[2]; g.add(c); parts(g).seats.push({ x: p[0], z: p[1], y: 0.5, face: p[2] }); });
    vase(g, 0, 0.75, 0, 0xe9e4da, 0.9, 'branch'); return g;
  }
  function ribbon(P, w) { var pos = [], idx = [], uv = [], i; P.forEach(function (p, i) { pos.push(-w / 2, p[1], p[0], w / 2, p[1], p[0]); uv.push(i * 0.1, 0, i * 0.1, 1); if (i) { var a = i * 2; idx.push(a - 2, a - 1, a, a - 1, a + 1, a); } }); var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; }

  // 10 款茶几
  function swCt(k) {
    var g = grp(), a, b, c, d, i, P, s;
    if (k === 1) { // 一大一小两只圆石几：四片凹弧拉丝钢板背靠背，板缝里夹一条白石
      a = brushed(0xb4b6b7, 0.42); b = M.calacatta(); c = M.metal(0x8e9091, 0.3);
      [[-0.22, 0.05, 0.40, 0.36, 0.29, 0.3], [0.44, -0.10, 0.30, 0.46, 0.235, 0.75]].forEach(function (p) { photoTop(g, sup(p[2] * 2, p[2] * 2, 2, 120), 0.016, 'ct1', p[2] * 2, p[2] * 2, p[3] - 0.016, p[0], p[1], 0.004, 0.006); add(g, loft(sup(p[2] * 2 - 0.006, p[2] * 2 - 0.006, 2, 120), RP(0.010, 0.006, 0.002), 0, 0), a, p[0], p[3] - 0.0255, p[1]);
        var h = grp(g, p[0], 0, p[1], p[5]), R = p[4], gp = 0.011, i, n; for (i = 0; i < 4; i++) { var q = [[R, gp], [R, gp + 0.013]]; for (n = 1; n < 16; n++) { var t = n / 16, u = 1 - t; q.push([u * u * R + 2 * u * t * 0.055 + t * t * (gp + 0.013), u * u * (gp + 0.013) + 2 * u * t * 0.055 + t * t * R]); } q.push([gp + 0.013, R], [gp, R], [gp, gp]); add(h, flatSides(prism(q, p[3] - 0.026)), a, 0, 0, 0, 0, i * PI / 2); add(h, box(0.012, p[3] - 0.026, R - 0.012), b, 0, 0, 0, 0, 0).geometry.translate(0, 0, (R - 0.012) / 2); h.children[h.children.length - 1].rotation.y = i * PI / 2; } });
      candleSet(g, -0.2, 0.36, 0.04, 0.8);
    } else if (k === 2) { // 黑漆托盘几：圆润的三角形盘子托在粗柱上，盘里是放射编的藤面
      a = M.lacquer(0x111214, 0.08); b = std('swRattan', { map: sunWeave(), roughness: 0.42, envMapIntensity: 0.9 });
      [[-0.20, 0.05, 0.86, 0.33, 0.52, 0.4], [0.40, -0.14, 0.54, 0.44, 0.29, 1.4]].forEach(function (p) { var W = p[2], F = function (r) { return curve(function (t) { var q = r * (1 + 0.045 * Math.cos(3 * t + p[5]) + 0.012 * Math.cos(2 * t)); return [q * Math.cos(t), q * Math.sin(t) * 0.95]; }, 120); };
        add(g, loft(F(W / 2), [[0.12 * W, 0], [0.05 * W, 0.010], [0.012, 0.040], [0, 0.066], [0.002, 0.082], [0.008, 0.090], [0.016, 0.0905], [0.022, 0.084], [0.024, 0.074]], 0, 0), a, p[0], p[3] - 0.09, p[1]);
        add(g, loft(F(W / 2 - 0.024), [[0, 0], [0.0004, 0.0008]], 0, null, [W * 0.96, W * 0.92]), b, p[0], p[3] - 0.0163, p[1]); add(g, loft(sup(p[4], p[4] * 0.94, 3.2, 96), RP(p[3] - 0.085, 0.030, 0.002), 0, 0), a, p[0], 0, p[1]); });
    } else if (k === 3) { // 紫罗红圆几：四根香槟金圆柱当角，柱间凹面一半胡桃一半金属，底下一道金线脚
      a = M.metal(0xcdbb9c, 0.16); b = M.walnutS();
      [[0.18, 0.06, 0.45, 0.385, 0.265], [-0.50, -0.20, 0.29, 0.52, 0.170]].forEach(function (p, n) { var D = p[2] * 2, hh = p[3] - 0.034, h = grp(g, p[0], 0, p[1], n ? 0.5 : 0.35), P = starPts(4, p[4], 0.018, p[4] * 0.50, 0, 20), i;
        if (n) add(g, loft(sup(D, D, 2, 120), RP(0.034, 0.014, 0.014), 0, 0, [D, D]), pstone('ct3'), p[0], hh, p[1]).rotation.y = 1.9; else photoTop(g, sup(D, D, 2, 120), 0.034, 'ct3', D, D, hh, p[0], p[1], 0.014, 0.014);
        for (i = 0; i < 4; i++) { var j = i * 21, f = i % 2; add(h, flatSides(prism(wedge(P, j, j + 10, 0.3), hh - 0.012)), f ? a : b, 0, 0.012, 0); add(h, flatSides(prism(wedge(P, j + 10, j + 20, 0.3), hh - 0.012)), f ? b : a, 0, 0.012, 0); add(h, cyl(0.021, 0.021, hh - 0.012, 32), a, Math.cos(i * PI / 2) * p[4], 0.012, Math.sin(i * PI / 2) * p[4]); add(h, cyl(0.018, 0.018, 0.010, 24), M.plain(0x17110d, 0.6), Math.cos(i * PI / 2) * p[4], 0, Math.sin(i * PI / 2) * p[4]); }
        var Q = starPts(4, p[4] + 0.016, 0.034, p[4] * 0.52, 0, 20); add(h, loft(Q, [[0.004, 0], [0, 0.003], [0, 0.007], [0.004, 0.010]], 0, 0), a, 0, 0.008, 0); });
      vase(g, 0.18, 0.386, 0.06, 0xe9e4da, 0.7, true);
    } else if (k === 4) { // 一整块不规则岩板，轮廓和花纹都取自产品照片；两只深色弧形板脚
      P = CT4; photoTop(g, P, 0.014, 'ct4', 1.40, 0.692, 0.296, 0, 0, 0.004, 0.003); a = blackAsh();
      [[-0.40, -0.02, 0.36, 0.3], [0.40, 0.04, 0.42, PI + 0.25]].forEach(function (p) { var q = [], n, w = p[2] / 2; for (n = 0; n <= 14; n++) { var t = n / 14 * 2 - 1; q.push([0.085 * (1 - t * t) + 0.004, t * w]); } for (n = 14; n >= 0; n--) { t = n / 14 * 2 - 1; q.push([0.055 * (1 - t * t) - 0.022 + 0.010 * t * t, t * w * 0.985]); } add(g, flatSides(prism(q, 0.296)), a, p[0], 0, p[1], 0, p[3]); });
      books(g, -0.2, 0.31, 0.06); vase(g, 0.25, 0.31, -0.05, 0x8a8378, 0.7, 'branch');
    } else if (k === 5) { // 胡桃蘑菇几：厚圆边，面上木纹放射拼；中间嵌一块圆洞石，柱子也是竖纹洞石
      a = std('walnutP', { map: woodTex2('walnutP', '#5d4333', '#3c281d', 9), normalMap: imgTex('tex/wood-n.jpg', 1, 1), normalScale: new T.Vector2(0.5, 0.5), roughness: 0.42 }); b = std('swTravT', { color: 0xe9d6b4, map: imgTex('tex/p-ct5.webp'), roughness: 0.55 }); c = std('swTravV', { map: imgTex('tex/p-trv.webp', 1), roughness: 0.58 });
      var dr = function (R, h, r) { return [[0, 0], [R - r, 0], [R - r * 0.35, h * 0.08], [R, h * 0.34], [R, h * 0.62], [R - r * 0.32, h * 0.92], [R - r, h], [0, h]]; }, col = function (x, z, R, h) { var q = new T.CylinderGeometry(R, R, h, 72, 1, false), u = q.attributes.uv, n; for (n = 0; n < u.count; n++) { var U = u.getX(n) * 2 * PI * R, V = u.getY(n) * h; u.setXY(n, U / 0.36, V / 0.43); } q.translate(0, h / 2, 0); return add(g, q, c, x, 0, z); };
      add(g, rev(dr(0.46, 0.105, 0.05), 16), a, 0.14, 0.235, 0.05); col(0.14, 0.05, 0.265, 0.24); add(g, loft(sup(0.54, 0.54, 2, 110), RP(0.012, 0.001, 0.003), 0, 0, [0.54, 0.54]), b, 0.14, 0.336, 0.05);
      col(-0.44, -0.20, 0.135, 0.42); add(g, rev(dr(0.265, 0.10, 0.045), 1, 0.3), a, -0.44, 0.415, -0.20);
    } else if (k === 6) { // 白石面、古铜圆包边；三片黑木弧板当脚，板间正好塞两只布凳；另配一只小边几
      a = M.fabric(0x8f847b); b = M.metal(0x9c8c7b, 0.34); d = blackAsh();
      photoTop(g, sup(0.88, 0.88, 2, 120), 0.012, 'ct6', 0.88, 0.88, 0.368, 0.05, 0, 0.002, 0.003); add(g, loft(sup(0.92, 0.92, 2, 120), [[0.030, 0], [0.010, 0.006], [0, 0.018], [0.002, 0.030], [0.012, 0.038], [0.019, 0.039]], 0, 0), b, 0.05, 0.336, 0);
      c = starPts(3, 0.36, 0.022, 0.09, 0.45, 14); add(g, flatSides(prism(c, 0.338)), d, 0.05, 0, 0); for (i = 0; i < 3; i++) add(g, cyl(0.024, 0.024, 0.338, 28), d, 0.05 + Math.cos(0.45 + i * 2 * PI / 3) * 0.36, 0, Math.sin(0.45 + i * 2 * PI / 3) * 0.36);
      s = function (x, z, r) { var q = rpts([[-0.20, -0.17, 0.05], [0.20, -0.17, 0.05], [0.235, 0.04, 0.12], [0, 0.20, 0.30], [-0.235, 0.04, 0.12]], 0.06, 10); add(g, loft(q, [[0.012, 0], [0.002, 0.010], [0, 0.05], [0, 0.27], [0.004, 0.288], [0.016, 0.300]], 0.008, 0), a, x, 0.008, z, 0, r); add(g, loft(q, [[-0.0006, 0.262], [-0.0026, 0.2635], [-0.0006, 0.265]], null, null), M.plain(0x5f564f, 0.9), x, 0.008, z, 0, r); };
      s(-0.045, 0.30, 0.0); s(0.68, 0.16, 0.5);
      add(g, loft(sup(0.46, 0.46, 2, 96), [[0.026, 0], [0.008, 0.006], [0, 0.016], [0.003, 0.027], [0.012, 0.032], [0.018, 0.033]], 0, 0), b, -0.62, 0.427, -0.20); add(g, loft(sup(0.424, 0.424, 2, 96), RP(0.004, 0.001, 0.002), 0, 0), M.leather(0x877a6e), -0.62, 0.459, -0.20);
      c = prism(starPts(3, 0.165, 0.015, 0.045, 0.9, 12), 0.43); (function (p) { for (var i = 0; i < p.count; i++) { var f = 1.16 - 0.34 * p.getY(i) / 0.43; p.setX(i, p.getX(i) * f); p.setZ(i, p.getZ(i) * f); } })(c.attributes.position); add(g, flatSides(c), d, -0.62, 0, -0.20);
    } else if (k === 7) { // 椭圆岩板面；一条宽古铜带从桌面底下翻下来贴地，压住一只皮面抽屉鼓，鼓上顶一颗铜球
      a = brushed(0x9a8875, 0.34); b = M.leather(0xd2bb9d); photoTop(g, sup(1.30, 0.68, 2, 140), 0.012, 'ct7', 1.30, 0.68, 0.368, 0, 0, 0.002, 0.003); add(g, loft(sup(1.306, 0.686, 2, 140), RP(0.008, 0.002, 0.002), 0, 0), M.metal(0x8d7c6a, 0.25), 0, 0.3605, 0); add(g, loft(sup(1.30, 0.68, 2, 140), [[0.075, 0], [0.03, 0.006], [0.006, 0.020], [0, 0.030]], 0, 0), b, 0, 0.331, 0);
      s = new T.Shape(); s.moveTo(-0.28, 0.0); s.lineTo(0.31, 0.0); s.absarc(0.31, 0.168, 0.168, -PI / 2, PI / 2, false); s.lineTo(-0.02, 0.336); s.quadraticCurveTo(0.12, 0.325, 0.30, 0.318); s.absarc(0.30, 0.170, 0.148, PI / 2, -PI / 2, true); s.lineTo(-0.28, 0.022); s.closePath(); add(g, side9(s, 0.34, 0.003), a, 0, 0, 0);
      add(g, loft(sup(0.70, 0.48, 2.2, 110), RP(0.022, 0.004, 0.003), 0, 0), a, -0.14, 0, 0); add(g, loft(sup(0.68, 0.46, 2.1, 110), RP(0.175, 0.004, 0.008), 0, 0), b, -0.14, 0.0222, 0); add(g, ell(0.058, 0.058, 0.058), std('swBall', { color: 0x8c7a68, roughness: 0.24, metalness: 1 }), -0.22, 0.252, 0.02);
      [-0.33, 0.06].forEach(function (x) { var z = Math.sqrt(1 - Math.pow(x + 0.14, 2) / 0.1156) * 0.23; add(g, box(0.0016, 0.165, 0.003), M.plain(0x4a3c2e, 0.9), x, 0.026, z); });
      books(g, -0.3, 0.38, 0.05); vase(g, 0.3, 0.38, -0.04, 0xe9e4da, 0.7, 'branch');
    } else if (k === 8) { // 云朵形石几：大白小黑，黑木托边；胖圆墩脚上下都收圆
      a = blackAsh(); [[-0.30, 0.03, 0.50, 0.34, 1.22, 0.86, 'ct8w', 0.5, 0.090, 0.22, 3], [0.66, -0.08, 0.32, 0.43, 1.05, 0.95, 'ct8k', 2.6, 0.056, 0.15, 4]].forEach(function (p) {
        var F = curve(function (t) { var r = p[2] * (1 + p[9] * Math.cos(p[10] * t + p[7])); return [p[4] * r * Math.cos(t), p[5] * r * Math.sin(t)]; }, 132), w = p[2] * p[4] * 2.5, d = p[2] * p[5] * 2.5; photoTop(g, F, 0.020, p[6], w, d, p[3] - 0.020, p[0], p[1], 0.003, 0.007); add(g, loft(F, [[0.030, 0], [0.012, 0.004], [0.004, 0.016], [0.003, 0.022]], 0, 0), a, p[0], p[3] - 0.042, p[1]);
        for (var i = 0; i < p[10]; i++) { var t = (i * 2 * PI - p[7]) / p[10], r = p[2] * 0.78, h = p[3] - 0.040, R = p[8]; add(g, latV(LG([[0.001, 0], [R * 0.55, 0], [R * 0.86, 0.012], [R * 0.98, 0.045], [R, h * 0.45], [R * 0.98, h * 0.78], [R * 0.84, h * 0.95], [R * 0.62, h]].map(function (q) { return new T.Vector2(q[0], q[1]); }), 72), R), a, p[0] + p[4] * r * Math.cos(t), 0, p[1] + p[5] * r * Math.sin(t)); } });
      books(g, -0.3, 0.342, 0.02);
    } else if (k === 9) { // 白玉石方圆面配黑木托边，坐在黑渐变到酒红的漆鼓上，底下一圈镜面钢；边几同款漆柱
      a = std('swLacGrad', { map: tex('swLacGrad', function () { return canvas(64, function (c, n) { var q = c.createLinearGradient(0, 0, 0, n); q.addColorStop(0, '#0b0808'); q.addColorStop(0.30, '#100708'); q.addColorStop(0.55, '#3d060c'); q.addColorStop(1, '#5c0a12'); c.fillStyle = q; c.fillRect(0, 0, n, n); }); }), roughness: 0.07 }); b = M.chrome(); d = blackAsh();
      [[-0.12, 0.02, 0.30, 0.285, 0.375], [0.66, -0.10, 0.118, 0.46, 0.175]].forEach(function (p) { var R = p[2], h = p[3], q = LG([[0.001, 0], [R - 0.05, 0], [R - 0.012, 0.012], [R, 0.05], [R, h]].map(function (q) { return new T.Vector2(q[0], q[1]); }), 72), u = q.attributes.uv, o = q.attributes.position, n; for (n = 0; n < u.count; n++) u.setXY(n, 0.5, Math.max(0.01, Math.min(0.99, o.getY(n) / h))); add(g, cyl(p[4], p[4], 0.007, 72), b, p[0], 0, p[1]); add(g, q, a, p[0], 0.007, p[1]); });
      photoTop(g, sup(0.95, 0.95, 4.2, 132), 0.022, 'ct9', 0.95, 0.95, 0.326, -0.12, 0.02, 0.003, 0.012); add(g, loft(sup(0.95, 0.95, 4.2, 132), [[0.045, 0], [0.014, 0.008], [0.002, 0.026], [0, 0.036]], 0, 0), d, -0.12, 0.290, 0.02); add(g, loft(sup(0.48, 0.48, 2, 110), RP(0.034, 0.014, 0.010), 0, 0), d, 0.66, 0.466, -0.10); vase(g, -0.12, 0.348, 0.02, 0xe9e4da, 0.7, 'branch');
    } else { // k === 10：黑木框长几，框边上下斜切，嵌两条白石；T 形木脚两头各塞一只皮凳；角上叠一只黑石方几
      a = blackAsh(); b = M.leather(0xe4dfd6); var fr = function (w, d, x, y, z) { add(g, loft(rect(w, d, 0.06), [[0.030, 0], [0.002, 0.026], [0, 0.032], [0.002, 0.038], [0.022, 0.058], [0.026, 0.060]], 0, 0), a, x, y, z); };
      fr(1.25, 0.64, 0.12, 0.235, 0.08); [-1, 1].forEach(function (e) { photoTop(g, rpts([[-0.575, e > 0 ? 0.010 : -0.272, e > 0 ? 0.002 : 0.035], [0.575, e > 0 ? 0.010 : -0.272, e > 0 ? 0.002 : 0.035], [0.575, e > 0 ? 0.272 : -0.010, e > 0 ? 0.035 : 0.002], [-0.575, e > 0 ? 0.272 : -0.010, e > 0 ? 0.035 : 0.002]], 0.02, 8), 0.005, 'ct8w', 1.15, 1.15, 0.2935, 0.12, 0.08, 0.001, 0.0015); });
      add(g, rot(rbox(0.60, 0.235, 0.035, 0.004, 0.002)), a, 0.12, 0, 0.24); add(g, rot(rbox(0.60, 0.235, 0.035, 0.004, 0.002)), a, 0.12, 0, -0.10); [-1, 1].forEach(function (e) { add(g, rot(rbox(0.035, 0.235, 0.52, 0.004, 0.002)), a, 0.12 + e * 0.27, 0, 0.08); add(g, loft(rect(0.30, 0.56, 0.055), [[0.014, 0], [0.002, 0.010], [0, 0.03], [0, 0.195], [0.004, 0.212], [0.018, 0.224]], 0.006, 0), b, 0.12 + e * 0.452, 0.004, 0.08); add(g, loft(rect(0.30, 0.56, 0.055), [[-0.0005, 0.188], [-0.0020, 0.189], [-0.0005, 0.190]], null, null), M.plain(0xb9b2a6, 0.9), 0.12 + e * 0.452, 0.004, 0.08); });
      fr(0.56, 0.56, -0.58, 0.355, -0.28); photoTop(g, rect(0.49, 0.49, 0.035), 0.005, 'ct10', 0.49, 0.49, 0.4135, -0.58, -0.28, 0.001, 0.0015); add(g, rot(rbox(0.36, 0.355, 0.032, 0.004, 0.002)), a, -0.58, 0, -0.28); add(g, rot(rbox(0.032, 0.355, 0.36, 0.004, 0.002)), a, -0.58, 0, -0.28);
    }
    return g;
  }
  function flatSides(geo) { return creased(geo, 0.7); }
  function creased(geo, lim) { // 夹角大的地方断开法线，弧面照样顺滑
    var g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position, n = p.count, F = [], M = {}, i, k, a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), key = function (i) { return Math.round(p.getX(i) * 2e4) + '_' + Math.round(p.getY(i) * 2e4) + '_' + Math.round(p.getZ(i) * 2e4); }, K = [], N = new Float32Array(n * 3);
    for (i = 0; i < n; i += 3) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2); b.sub(a); c.sub(a); var f = b.clone().cross(c); F.push(f); for (k = 0; k < 3; k++) { var q = K[i + k] = key(i + k); (M[q] = M[q] || []).push(i / 3); } }
    for (i = 0; i < n; i++) { var f0 = F[i / 3 | 0], u = f0.clone().normalize(), s = new T.Vector3(); M[K[i]].forEach(function (j) { var l = F[j].length(); if (l > 1e-12 && F[j].dot(u) / l > lim) s.add(F[j]); }); if (s.lengthSq() < 1e-20) s.copy(u); s.normalize(); N[i * 3] = s.x; N[i * 3 + 1] = s.y; N[i * 3 + 2] = s.z; }
    g.setAttribute('normal', new T.BufferAttribute(N, 3)); return g;
  }
  function sunWeave() { return tex('sunWeave', function () { return canvas(1024, function (g, s) { // 放射状编的藤面：越往外格子越大，边上渐渐黑下去
    var c = s / 2, i, j, r = rng(23), n = 72, R = 6; g.fillStyle = '#140c07'; g.fillRect(0, 0, s, s); for (i = 0; R < c * 0.96; i++) { var dr = 7 + R * 0.030; for (j = 0; j < n; j++) { var a0 = (j + 0.04) / n * 2 * PI, a1 = (j + 0.96) / n * 2 * PI, on = (i + j) % 2, v = on ? 0.82 + r() * 0.3 : 0.32 + r() * 0.14, fd = 1 - Math.pow(R / (c * 0.96), 5) * 0.85; v *= fd; g.fillStyle = 'rgb(' + Math.round(196 * v) + ',' + Math.round(128 * v) + ',' + Math.round(66 * v) + ')'; g.beginPath(); g.arc(c, c, R + dr * 0.95, a0, a1); g.arc(c, c, R, a1, a0, true); g.closePath(); g.fill(); if (on) { g.fillStyle = 'rgba(255,220,160,' + (0.22 * fd) + ')'; g.beginPath(); g.arc(c, c, R + dr * 0.62, a0, a1); g.arc(c, c, R + dr * 0.34, a1, a0, true); g.closePath(); g.fill(); } } R += dr; } }); }, 1); }
  var CT4 = [[-0.6446,0.1222],[-0.6583,0.1039],[-0.6698,0.0840],[-0.6791,0.0628],[-0.6864,0.0404],[-0.6918,0.0172],[-0.6956,-0.0065],[-0.6981,-0.0307],[-0.6995,-0.0551],[-0.7000,-0.0796],[-0.6997,-0.1041],[-0.6987,-0.1286],[-0.6970,-0.1530],[-0.6942,-0.1771],[-0.6902,-0.2006],[-0.6847,-0.2233],[-0.6772,-0.2449],[-0.6674,-0.2650],[-0.6552,-0.2831],[-0.6404,-0.2990],[-0.6233,-0.3124],[-0.6042,-0.3232],[-0.5833,-0.3315],[-0.5611,-0.3376],[-0.5379,-0.3418],[-0.5141,-0.3443],[-0.4900,-0.3456],[-0.4656,-0.3460],[-0.4410,-0.3457],[-0.4164,-0.3450],[-0.3918,-0.3440],[-0.3671,-0.3429],[-0.3425,-0.3416],[-0.3178,-0.3403],[-0.2932,-0.3389],[-0.2685,-0.3376],[-0.2439,-0.3362],[-0.2193,-0.3348],[-0.1946,-0.3334],[-0.1700,-0.3321],[-0.1453,-0.3308],[-0.1207,-0.3295],[-0.0960,-0.3282],[-0.0713,-0.3270],[-0.0467,-0.3259],[-0.0220,-0.3248],[0.0026,-0.3238],[0.0273,-0.3228],[0.0520,-0.3220],[0.0766,-0.3211],[0.1013,-0.3204],[0.1260,-0.3197],[0.1507,-0.3190],[0.1753,-0.3183],[0.2000,-0.3176],[0.2247,-0.3169],[0.2494,-0.3161],[0.2740,-0.3151],[0.2987,-0.3141],[0.3233,-0.3129],[0.3480,-0.3114],[0.3726,-0.3097],[0.3971,-0.3076],[0.4216,-0.3052],[0.4460,-0.3023],[0.4703,-0.2987],[0.4944,-0.2944],[0.5181,-0.2891],[0.5414,-0.2827],[0.5641,-0.2749],[0.5860,-0.2655],[0.6068,-0.2544],[0.6264,-0.2415],[0.6443,-0.2269],[0.6604,-0.2105],[0.6743,-0.1926],[0.6855,-0.1733],[0.6937,-0.1530],[0.6986,-0.1320],[0.7000,-0.1107],[0.6978,-0.0893],[0.6922,-0.0683],[0.6834,-0.0479],[0.6719,-0.0282],[0.6582,-0.0093],[0.6429,0.0089],[0.6262,0.0264],[0.6088,0.0434],[0.5907,0.0601],[0.5722,0.0764],[0.5535,0.0924],[0.5346,0.1083],[0.5156,0.1240],[0.4964,0.1395],[0.4770,0.1549],[0.4576,0.1701],[0.4380,0.1852],[0.4184,0.2001],[0.3985,0.2149],[0.3786,0.2294],[0.3585,0.2438],[0.3383,0.2578],[0.3178,0.2715],[0.2971,0.2847],[0.2761,0.2972],[0.2547,0.3088],[0.2329,0.3192],[0.2106,0.3281],[0.1878,0.3354],[0.1646,0.3408],[0.1411,0.3444],[0.1173,0.3460],[0.0934,0.3458],[0.0694,0.3439],[0.0454,0.3406],[0.0215,0.3360],[-0.0023,0.3305],[-0.0260,0.3241],[-0.0496,0.3172],[-0.0731,0.3098],[-0.0966,0.3022],[-0.1201,0.2946],[-0.1435,0.2870],[-0.1671,0.2796],[-0.1907,0.2725],[-0.2144,0.2657],[-0.2382,0.2592],[-0.2621,0.2532],[-0.2860,0.2475],[-0.3101,0.2421],[-0.3343,0.2371],[-0.3585,0.2323],[-0.3827,0.2276],[-0.4069,0.2230],[-0.4311,0.2182],[-0.4552,0.2133],[-0.4791,0.2078],[-0.5028,0.2017],[-0.5261,0.1948],[-0.5488,0.1867],[-0.5707,0.1773],[-0.5915,0.1662],[-0.6110,0.1534],[-0.6287,0.1388]];

  // 4 款书桌（椅子、台灯、书是一套）
  function swDesk(k) {
    var g = grp(), L = k === 2 || k === 4 ? 1.6 : k === 3 ? 1.3 : 1.4, D = k === 2 ? 0.7 : k === 3 ? 0.65 : 0.6, wd, c, m, i, P;
    if (k === 1) { // 跑道形台面，下面一圈圆底抽屉身，中间留一道细缝；两只圆边厚板腿，后沿一道铜挡板
      wd = redOak(); add(g, loft(rect(L, D, D / 2 - 0.001), RP(0.022, 0.002, 0.004), 0, 0), wd, 0, 0.728, 0); add(g, loft(rect(L - 0.008, D - 0.008, D / 2 - 0.005), RP(0.006, 0.001, 0.001), 0, 0), M.plain(0x3a2616, 0.9), 0, 0.7235, 0); add(g, loft(rect(L, D, D / 2 - 0.001), [[0.075, 0], [0.032, 0.006], [0.010, 0.022], [0.001, 0.044], [0.002, 0.066]], 0, 0), wd, 0, 0.658, 0);
      [-1, 1].forEach(function (e) { add(g, loft(rect(0.135, 0.38, 0.066), RP(0.665, 0.003, 0.002), 0, 0, 'v'), wd, e * 0.47, 0, 0); add(g, box(0.0022, 0.046, 0.003), M.plain(0x3a2616, 0.9), e * 0.36, 0.677, D / 2 - 0.0006); });
      m = brushed(0xdca284, 0.36); m.side = T.DoubleSide; P = []; for (i = 0; i <= 14; i++) { var t = PI + i / 14 * 0.92; } c = new T.Shape(); c.moveTo(-0.52, 0); c.lineTo(0.52, 0); c.lineTo(0.52, 0.055); c.absarc(0.485, 0.055, 0.035, 0, PI / 2, false); c.lineTo(-0.485, 0.09); c.absarc(-0.485, 0.055, 0.035, PI / 2, PI, false); c.closePath(); c = new T.ExtrudeGeometry(c, { depth: 0.004, bevelEnabled: false, curveSegments: 12, steps: 1 }); c = subX(c, 60); (function (p) { for (var i = 0; i < p.count; i++) { var x = p.getX(i), e = Math.max(0, Math.abs(x) - (L / 2 - D / 2 + 0.02)), R = D / 2 - 0.03; p.setZ(i, p.getZ(i) + (e > 0 ? R - Math.sqrt(Math.max(0, R * R - e * e)) : 0)); } })(c.attributes.position); c.computeVertexNormals(); add(g, creased(c, 0.7), m, 0, 0.749, -D / 2 + 0.028);
    } else if (k === 2) { // 整料椭圆台面，四边往下收成斜边；一头一块平板腿，另一头两根圆柱
      wd = redOak(); P = curve(function (t) { var c = Math.cos(t), s = Math.sin(t), p = 2.7; return [L / 2 * Math.sign(c) * Math.pow(Math.abs(c), 2 / p), D / 2 * Math.sign(s) * Math.pow(Math.abs(s), 2 / p)]; }, 140); add(g, loft(P, [[0.030, 0], [0.024, 0.002], [0.002, 0.052], [0, 0.056], [0.003, 0.060]], 0, 0), wd, 0, 0.690, 0);
      add(g, rot(rbox(0.034, 0.692, 0.36, 0.004, 0.002)), wd, -L / 2 + 0.22, 0.004, 0); [-1, 1].forEach(function (e) { add(g, cylV(0.046, 0.692), wd, L / 2 - 0.30, 0, e * (D / 2 - 0.13)); });
    } else if (k === 3) { // 上下两片椭圆胡桃薄板夹着抽屉盒，两头空着当搁架；细方钢腿，两头各落在半圈扁钢上
      wd = M.walnut(); m = M.metal(0x4a4038, 0.42); P = sup(L, D, 2, 140); add(g, loft(P, RP(0.016, 0.004, 0.004), 0, 0), wd, 0, 0.734, 0); add(g, loft(P, RP(0.014, 0.004, 0.004), 0, 0), wd, 0, 0.622, 0);
      add(g, rbox(0.86, 0.098, 0.40, 0.003, 0.001), wd, -0.02, 0.636, 0.0); add(g, box(0.002, 0.094, 0.004), M.plain(0x2b1a10, 0.9), -0.12, 0.638, 0.199);
      [-1, 1].forEach(function (e) { [-1, 1].forEach(function (z) { add(g, rbox(0.014, 0.624, 0.014, 0.002, 0.001), m, e * 0.40, 0, z * 0.235); }); var q = new T.Shape(); q.absellipse(0, 0, 0.235, 0.244, -PI / 2, PI / 2, false, 0); q.absellipse(0, 0, 0.205, 0.226, PI / 2, -PI / 2, true, 0); q.closePath(); q = slab(q, 0.008, 0.001, 40, 2); add(g, q, m, e * 0.40, 0, 0, 0, e < 0 ? PI : 0); });
    } else { // 黑檀大班台：厚台面分两段抽屉，一头一块落地铜板从侧面包上来，另一头悬着三抽柜，柜顶柜脚都是铜
      wd = M.ebony(); m = brushed(0xb79a6c, 0.36); add(g, rbox(L, 0.105, D, 0.004, 0.0025), wd, 0, 0.645, 0); add(g, rot(rbox(0.022, 0.752, D * 0.66, 0.012, 0.003)), m, -L / 2 - 0.007, 0, 0); add(g, box(0.0025, 0.105, 0.003), M.plain(0x120c09, 0.9), 0.14, 0.645, D / 2 - 0.0004); add(g, box(0.0025, 0.0016, D), M.plain(0x120c09, 0.9), 0.14, 0.7493, 0);
      var x = L / 2 - 0.42; add(g, rbox(0.30, 0.040, 0.36, 0.006, 0.002), m, x, 0.606, 0); add(g, rbox(0.44, 0.535, 0.50, 0.004, 0.002), wd, x, 0.072, 0); add(g, rbox(0.38, 0.074, 0.44, 0.006, 0.002), m, x, 0, 0);
      [0, 1, 2].forEach(function (i) { var y = 0.078 + i * 0.177; add(g, rbox(0.434, 0.171, 0.020, 0.003, 0.002), wd, x, y, 0.256); add(g, rbox(0.075, 0.004, 0.020, 0.0015, 0.001), m, x, y + 0.170, 0.262); add(g, rbox(0.075, 0.020, 0.0025, 0.001, 0.0008), m, x, y + 0.153, 0.2675); });
    }
    c = chairShell(k === 3 ? 0x9c6238 : k === 4 ? 0x3a302a : 0xe6dfd2); c.position.set(k === 4 ? -0.2 : 0, 0, D / 2 + 0.36); c.rotation.y = PI; g.add(c); parts(g).seats = [{ x: c.position.x, z: D / 2 + 0.38, y: 0.5, face: PI }];
    lamp(g, -L / 2 + 0.34, 0.75, -D / 5, 1, 'globe'); books(g, 0.22, 0.75, 0, 0); return g;
  }
  function subX(geo, n) { // 沿 x 切细，弯的时候不会有折线
    var g = geo.toNonIndexed ? (geo.index ? geo.toNonIndexed() : geo) : geo, p = g.attributes.position.array, u = g.attributes.uv.array, P = [], U = [], x0 = 1e9, x1 = -1e9, i; for (i = 0; i < p.length; i += 3) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); } var st = (x1 - x0) / n;
    (function rec(a, b, c, ua, ub, uc, d) { }); var Q = []; for (i = 0; i < p.length / 9; i++) { var t = []; for (var k = 0; k < 3; k++) t.push([p[i * 9 + k * 3], p[i * 9 + k * 3 + 1], p[i * 9 + k * 3 + 2], u[i * 6 + k * 2], u[i * 6 + k * 2 + 1]]); Q.push(t); }
    while (Q.length) { var q = Q.pop(), l = [0, 1, 2].map(function (k) { return Math.abs(q[k][0] - q[(k + 1) % 3][0]); }), m = l.indexOf(Math.max(l[0], l[1], l[2])); if (l[m] <= st * 1.01) { q.forEach(function (v) { P.push(v[0], v[1], v[2]); U.push(v[3], v[4]); }); continue; } var A = q[m], B = q[(m + 1) % 3], C = q[(m + 2) % 3], H = A.map(function (v, k) { return (v + B[k]) / 2; }); Q.push([A, H, C], [H, B, C]); }
    var o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(P, 3)); o.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); o.computeVertexNormals(); return o;
  }
  // ================= 默认款里照实物重做的几件（报价单产品照） =================
  M.noir = function () { return std('noirW', { map: imgTex('tex/stone-noir.webp'), roughness: 0.12 }); };
  M.oakV = function () { var t = woodTex2('oakV', '#bb9468', '#80603a', 13); return std('oakV', { map: t, normalMap: imgTex('tex/wood-n.jpg', 1, 1), normalScale: new T.Vector2(0.5, 0.5), roughness: 0.52 }); };
  function plyEdge() { return std('plyEdge', { color: 0xc9a273, roughness: 0.6, side: T.DoubleSide }); }
  function warp(geo, fn) { var p = geo.attributes.position, i, q; for (i = 0; i < p.count; i++) { q = fn(p.getX(i), p.getY(i), p.getZ(i)); p.setXYZ(i, q[0], q[1], q[2]); } geo.computeVertexNormals(); return geo; }
  function ctRoundTrav() { // 18 方案一：Ø900 × 380。洞石圆台面，边缘往下收成斜口；三只贴橡木皮的光面粗圆柱脚，木纹竖着走
    var g = grp(), i; add(g, loft(sup(0.9, 0.9, 2, 128), [[0.034, 0], [0.012, 0.016], [0.002, 0.028], [0, 0.034], [0.0015, 0.040], [0.006, 0.045]], 0, 0), M.crema(), 0, 0.335, 0);
    for (i = 0; i < 3; i++) { var a = PI / 2 + i * 2 * PI / 3; add(g, cylV(0.112, 0.333), M.oakV(), Math.cos(a) * 0.245, 0, Math.sin(a) * 0.245, 0, i * 2.1); }
    books(g, -0.17, 0.38, 0.08); vase(g, 0.2, 0.38, -0.06, 0xd9cdb8, 0.75, true); dishBowl(g, -0.04, 0.38, -0.2, 0.085, std('brassBowl', { color: 0xb9965a, metalness: 1, roughness: 0.32, side: T.DoubleSide })); return g;
  }
  function ctDarkOval() { // 1390 × 860 × 320：黑底带灰白大花的石面，边薄；两只古铜板脚，上窄下宽往外撇
    var g = grp(), bz = std('meCtBz', { color: 0x6f5a49, roughness: 0.4, metalness: 0.75 }); add(g, loft(rpts([[-0.695, -0.43], [0.695, -0.43], [0.695, 0.43], [-0.695, 0.43]], 0.36, 28), [[0.03, 0], [0.008, 0.012], [0, 0.024], [0.001, 0.030], [0.005, 0.035]], 0, 0), M.noir(), 0, 0.285, 0);
    [-1, 1].forEach(function (s) { var b = loft(rpts([[-0.13, -0.25, 0.10], [0.10, -0.25, 0.03], [0.10, 0.25, 0.03], [-0.13, 0.25, 0.10]], 0.05, 10), [[0.004, 0], [0, 0.004], [0, 0.1], [0, 0.2], [0, 0.285]], 0, 0); warp(b, function (x, y, z) { var t = 1 - y / 0.285; return [s * (x + (x > 0 ? 0.075 : 0.0) * t), y, z * (0.86 + 0.14 * t)]; }); if (s < 0) { var I = b.index.array, i, q; for (i = 0; i < I.length; i += 3) { q = I[i]; I[i] = I[i + 1]; I[i + 1] = q; } b.computeVertexNormals(); } add(g, b, bz, s * 0.36, 0, 0); });
    books(g, -0.32, 0.32, 0.02); vase(g, 0.02, 0.32, -0.1, 0x5a3d28, 0.8, true); candleSet(g, 0.36, 0.32, 0.12, 0.85); return g;
  }
  function clipP(P, nx, nz, d) { var o = [], i; for (i = 0; i < P.length; i++) { var a = P[i], b = P[(i + 1) % P.length], u = a[0] * nx + a[1] * nz - d, v = b[0] * nx + b[1] * nz - d; if (u >= 0) o.push(a); if (u * v < 0) { var t = u / (u - v); o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } } return o; } // 用一条直线切下轮廓的一角
  function stoneNest(g, P, r, h, th, mat, cuts, cx, cz, line) { // 台面和角上的石块脚是同一条外轮廓，台面上有一道拼缝
    var Q = rpts(P, r, 14), i; add(g, loft(Q, [[0.004, 0], [0, 0.004], [0, th - 0.006], [0.002, th - 0.002], [0.006, th]], 0, 0), mat, cx, h - th, cz);
    cuts.forEach(function (c) { var K = clipP(Q, c[0], c[1], c[2]); add(g, creased(loft(dense(K, 0.04), [[0.003, 0], [0.0005, 0.004], [0.0005, h - th - 0.0005], [0.0005, h - th]], 0, 0, 'v'), 0.8), mat, cx, 0, cz); var e = []; for (i = 0; i < K.length; i++) if (Math.abs(K[i][0] * c[0] + K[i][1] * c[1] - c[2]) < 1e-4) e.push(K[i]); if (e.length > 1) { var a = e[0], b = e[e.length - 1], l = Math.hypot(a[0] - b[0], a[1] - b[1]); add(g, box(l - 0.012, 0.0006, 0.0022), M.plain(line, 0.8), cx + (a[0] + b[0]) / 2, h - 0.0002, cz + (a[1] + b[1]) / 2, 0, -Math.atan2(b[1] - a[1], b[0] - a[0])).castShadow = false; } });
  }
  function ctNest() { // 18 方案三：一大一小两只石几。大的 900 × 720 白底暖灰脉，小的 620 × 500 黑底白脉，高一截，叠在大几一角
    var g = grp();
    stoneNest(g, [[-0.45, -0.20, 0.13], [-0.20, -0.36, 0.16], [0.32, -0.33, 0.15], [0.45, 0.02, 0.13], [0.36, 0.34, 0.09], [-0.30, 0.36, 0.17]], 0.12, 0.30, 0.055, M.calacatta(), [[0.72, 0.69, 0.32], [-0.94, 0.34, 0.33], [0.55, -0.83, 0.33]], -0.16, 0.06, 0x8c847a);
    stoneNest(g, [[-0.31, -0.10, 0.09], [-0.12, -0.25, 0.10], [0.24, -0.23, 0.10], [0.31, 0.06, 0.09], [0.20, 0.25, 0.08], [-0.22, 0.24, 0.11]], 0.09, 0.45, 0.05, M.nero(), [[0.86, 0.51, 0.13], [0.35, -0.94, 0.17]], 0.40, -0.20, 0x4a4a4c);
    vase(g, -0.36, 0.3, 0.06, 0xb9a384, 0.85, true); books(g, -0.04, 0.3, 0.16); candleSet(g, 0.40, 0.45, -0.2, 0.7); return g;
  }
  function coneBase(g, mat) { add(g, LG([[0.001, 0], [0.345, 0], [0.35, 0.004], [0.35, 0.009], [0.30, 0.100], [0.20, 0.300], [0.10, 0.500], [0.052, 0.598], [0.043, 0.640], [0.050, 0.680], [0.085, 0.706], [0.13, 0.713], [0.001, 0.713]].map(function (q) { return new T.Vector2(q[0], q[1]); }), 72), mat || M.champ()); } // MD-T887：直边圆锥，顶上一小段收口
  // C20-14 餐椅：黑色白蜡木框，后腿一气往上弯成靠背立柱；一整张马鞍皮从座前兜到靠背，腰部收窄，上端套住两根立柱
  function chairSaddle() {
    var g = grp(), w = blackAsh(), le = M.leatherD(0x94623f), ed = M.leatherD(0xb98a60), s;
    for (s = -1; s < 2; s += 2) {
      taper9(g, w, s * 0.212, 0.232, s * 0.200, 0.200, 0.438, 0.0125, 0.0185, 3.2);
      var c = new T.CatmullRomCurve3([[0, -0.292], [0.20, -0.248], [0.40, -0.205], [0.52, -0.205], [0.68, -0.238], [0.80, -0.268]].map(function (p) { return new T.Vector3(p[1], p[0], 0); })), L = [], R = [], i, sh = new T.Shape(); for (i = 0; i <= 26; i++) { var t = i / 26, p = c.getPointAt(t), q = c.getTangentAt(t), h = 0.0115 + 0.0095 * Math.exp(-Math.pow((t - 0.5) / 0.17, 2)); L.push([p.x - q.y * h, p.y + q.x * h]); R.push([p.x + q.y * h, p.y - q.x * h]); }
      R.concat(L.reverse()).forEach(function (p, k) { if (k) sh.lineTo(p[0], p[1]); else sh.moveTo(p[0], p[1]); }); sh.closePath(); var ge = side9(sh, 0.026, 0.005); ge.rotateY(-PI / 2); add(g, rot(ge), w, s * 0.200, 0, 0);
      add(g, rbox(0.022, 0.034, 0.40, 0.006, 0.003), w, s * 0.196, 0.402, 0.0);
    }
    add(g, rbox(0.38, 0.030, 0.022, 0.006, 0.003), w, 0, 0.404, 0.196); add(g, rbox(0.38, 0.030, 0.022, 0.006, 0.003), w, 0, 0.404, -0.196);
    var path = new T.CatmullRomCurve3([[0.238, 0.442], [0.215, 0.4545], [0.08, 0.452], [-0.08, 0.4505], [-0.155, 0.457], [-0.196, 0.492], [-0.212, 0.56], [-0.226, 0.64], [-0.243, 0.70]].map(function (p) { return new T.Vector3(0, p[1], p[0]); }));
    var wd = function (v) { return v < 0.42 ? 0.226 + 0.004 * Math.sin(v * 7) : v < 0.62 ? 0.226 - 0.052 * (0.5 - 0.5 * Math.cos((v - 0.42) / 0.20 * PI)) : v < 0.84 ? 0.174 : 0.174 + 0.02 * (v - 0.84) / 0.16; };
    var sg = shellGeo(function (u, v, d) { var P = path.getPointAt(Math.max(0, Math.min(1, v))), t = path.getTangentAt(Math.max(0, Math.min(1, v))), x = (u * 2 - 1), e = -0.010 * (1 - x * x) * Math.sin(Math.min(1, v / 0.55) * PI) - 0.018 * (1 - x * x) * (v > 0.5 ? Math.sin((v - 0.5) / 0.5 * PI) : 0), ny = -t.z, nz = t.y, k = e - d; return [x * wd(v), P.y + ny * k, P.z + nz * k]; }, 22, 60, 0.0055, [1, 1.6]); add(g, sg.skin, le); add(g, sg.rim, ed);
    var b = grp(g, 0, 0.662, -0.231); b.rotation.x = -0.235; var hb = loft(rect(0.442, 0.040, 0.017), [[0.0025, 0], [0, 0.003], [0, 0.080], [0, 0.163], [0.003, 0.168]], 0, 0); warp(hb, function (x, y, z) { return [x, y, z - 0.012 + 0.024 * x * x / 0.049 * 0.5]; }); add(b, hb, le); [0.003, 0.163].forEach(function (y) { var ln = loft(rect(0.4435, 0.0415, 0.0175), [[0, 0], [0, 0.0022]], null, null); warp(ln, function (x, yy, z) { return [x, yy, z - 0.012 + 0.024 * x * x / 0.049 * 0.5]; }); add(b, ln, ed, 0, y, 0); });
    return g;
  }
  // 伊姆斯餐椅：胡桃弯板包奶白皮，靠背像一片月牙，两端尖、往前抱；座板前沿往下垂；四条黑色细圆钢腿
  function chairEames() {
    var g = grp(), bk = BLK(), wn = M.walnutD(), le = M.leatherD(0xe9e1d3), ed = plyEdge(), s, i, half = [[0, 0.150], [0.075, 0.146], [0.140, 0.128], [0.192, 0.096], [0.228, 0.056], [0.246, 0.018], [0.246, -0.006], [0.228, -0.026], [0.196, -0.044], [0.158, -0.070], [0.112, -0.100], [0.056, -0.116], [0, -0.120]], O = [];
    var sm = new T.CatmullRomCurve3(half.map(function (p) { return new T.Vector3(p[0], p[1], 0); })), N = 64; for (i = 0; i <= N; i++) { var p = sm.getPointAt(i / N); O.push([p.x, p.y]); } for (i = N - 1; i > 0; i--) O.push([-O[i][0], O[i][1]]);
    var seatW = function (x, y, z) { return [x, y - 0.030 * Math.pow(Math.max(0, z + 0.02) / 0.24, 2) - 0.016 * Math.pow(x / 0.25, 2) + 0.012 * Math.pow(Math.max(0, -z) / 0.23, 2), z]; }, SP = curve(function (t) { var c = Math.cos(t), q = Math.sin(t), z = 0.232 * Math.sign(q) * Math.pow(Math.abs(q), 0.86), w = 0.252 - 0.030 * Math.max(0, -z / 0.232); return [w * Math.sign(c) * Math.pow(Math.abs(c), 0.80), z]; }, 110);
    var wrp = function (o) { return function (x, y, z) { return [x, z, -(0.062 - 0.118 * Math.pow(Math.abs(x) / 0.246, 1.9)) + y + o]; }; }; // 放样时是平躺的：z → 高，y → 厚
    add(g, warp(loft(SP, [[0.010, 0], [0.002, 0.004], [0, 0.007]], null, 0), seatW), wn, 0, 0.436, 0.01); add(g, warp(loft(SP, [[0, 0.007], [0.0005, 0.013]], null, null), seatW), ed, 0, 0.436, 0.01);
    add(g, warp(loft(SP, [[0.009, 0.012], [0.007, 0.020], [0.010, 0.030], [0.022, 0.040], [0.045, 0.046]], 0.010, null), seatW), le, 0, 0.436, 0.01);
    var b = grp(g, 0, 0.690, -0.155); b.rotation.x = -0.20; var flip = function (P) { return P.map(function (q) { return [q[0], q[1]]; }); };
    add(b, warp(loft(flip(O), [[0.009, 0], [0.002, 0.003], [0, 0.006]], null, 0), wrp(-0.012)), std('walnutDs', { map: woodTex2('walnut4', '#775841', '#38271b', 9), normalMap: imgTex('tex/wood-n.jpg', 1, 1), normalScale: new T.Vector2(0.6, 0.6), roughness: 0.45, side: T.DoubleSide }));
    add(b, warp(loft(flip(O), [[0, 0.006], [0.0005, 0.012]], null, null), wrp(-0.012)), ed); add(b, warp(loft(flip(O), [[0.010, 0.010], [0.008, 0.020], [0.012, 0.030], [0.026, 0.038], [0.05, 0.042]], 0.006, null), wrp(-0.012)), le);
    b.children.forEach(function (m) { m.material.side = T.DoubleSide; });
    for (s = -1; s < 2; s += 2) { pipe(g, bk, [[s * 0.215, 0, 0.225], [s * 0.196, 0.418, 0.175]], 0.0098, 0.02); pipe(g, bk, [[s * 0.205, 0, -0.245], [s * 0.165, 0.405, -0.178], [s * 0.120, 0.545, -0.205], [s * 0.105, 0.640, -0.214]], 0.0098, 0.05); add(g, rbox(0.016, 0.026, 0.36, 0.004, 0.002), bk, s * 0.182, 0.404, 0.0); }
    add(g, rbox(0.37, 0.026, 0.016, 0.004, 0.002), bk, 0, 0.404, 0.165); add(g, rbox(0.33, 0.026, 0.016, 0.004, 0.002), bk, 0, 0.404, -0.165); return g;
  }
  // 18 方案一餐椅：黑色细圆钢从后腿绕过扶手接到前腿；靠背里侧奶白皮、外侧下半截包一片胡桃弯板，弯板上沿中间低两边高
  function chairBand() {
    var g = grp(), bk = BLK(), wn = M.walnutD(), le = M.leatherD(0xeadfcb), s, B = function (u, v, d, y0, y1) { var th = (u * 2 - 1) * 1.38, R = 1 + 0.05 * v - d / 0.25; return [Math.sin(th) * 0.268 * R, y0 + (y1 - y0) * v, -Math.cos(th) * 0.262 * R + 0.045]; };
    var top = function (u) { var e = Math.abs(u * 2 - 1); return 0.812 - 0.115 * Math.pow(e, 2.6); }, wt = function (u) { var e = Math.abs(u * 2 - 1); return 0.722 + 0.045 * e * e - 0.085 * Math.pow(e, 6); }, lo = function (u) { var e = Math.abs(u * 2 - 1); return 0.585 + 0.075 * Math.pow(e, 2.2); };
    var a = shellGeo(function (u, v, d) { return B(u, v, d, lo(u), wt(u)); }, 40, 8, 0.010, [2.2, 1]); add(g, a.skin, wn); add(g, a.rim, plyEdge());
    a = shellGeo(function (u, v, d) { var p = B(0.03 + u * 0.94, v, 0.012 + d - 0.0 + 0.020 * Math.pow(Math.max(0, Math.sin(PI * u) * Math.sin(PI * (0.06 + v * 0.88))), 0.45), lo(0.03 + u * 0.94) + 0.012, top(0.03 + u * 0.94)); return p; }, 40, 10, 0.002, [2.2, 1]); add(g, a.skin, le); add(g, a.rim, le);
    a = shellGeo(function (u, v, d) { return B(0.03 + u * 0.94, v, 0.010 + d, wt(0.03 + u * 0.94) - 0.01, top(0.03 + u * 0.94)); }, 40, 4, 0.002, [2.2, 1]); add(g, a.skin, le); // 弯板上沿露出来的那一截背面也是皮
    var P = [], i; for (i = 0; i <= 24; i++) { var u = 0.015 + 0.97 * i / 24, q = B(u, 1, 0.012, 0, top(u) + 0.003); P.push(new T.Vector3(q[0], q[1], q[2])); } add(g, new T.TubeGeometry(new T.CatmullRomCurve3(P), 90, 0.0072, 10), bk);
    for (s = -1; s < 2; s += 2) { var e = B(s < 0 ? 0.015 : 0.985, 1, 0.012, 0, top(0.985) + 0.003); pipe(g, bk, [[e[0], e[1], e[2]], [s * 0.292, 0.640, 0.105], [s * 0.262, 0.505, 0.165], [s * 0.235, 0.0, 0.235]], 0.0095, 0.09); pipe(g, bk, [[s * 0.225, 0, -0.265], [s * 0.196, 0.43, -0.190], [s * 0.188, 0.640, -0.176]], 0.0095, 0.05); pipe(g, bk, [[s * 0.262, 0.505, 0.165], [s * 0.225, 0.440, 0.03], [s * 0.196, 0.430, -0.19]], 0.0080, 0.08); }
    add(g, loft(sup(0.50, 0.47, 2.7, 96), [[0.028, 0], [0.008, 0.008], [0, 0.024], [0.004, 0.042], [0.020, 0.056], [0.05, 0.064]], 0.012, 0), le, 0, 0.428, 0.015); return g;
  }
  // 大理石餐桌、玄关台的脚：一片片竖着的弧形金属板，下面两个角是大圆角
  function curvePlate(g, mat, R, H, ang, x, z, ry, rc) {
    var W = R * ang, sg = shellGeo(function (u, v, d) { var th = (u - 0.5) * ang, e = Math.min(u, 1 - u) * W, yb = e < rc ? rc - Math.sqrt(Math.max(0, rc * rc - (rc - e) * (rc - e))) : 0; return [Math.sin(th) * (R - d), yb + (H - yb) * v, Math.cos(th) * (R - d)]; }, 56, 10, 0.012, [W, H]), b = grp(g, x, 0, z); b.rotation.y = ry; add(b, sg.skin, mat); add(b, sg.rim, mat); return b;
  }
  function champD() { return std('bronzeSatin3', { color: 0x9d9080, roughness: 0.36, metalness: 0.8, envMapIntensity: 1.2, side: T.DoubleSide, normalMap: imgTex('tex/wood-n.jpg', 1, 1), normalScale: new T.Vector2(0.06, 0.06) }); }
  function facet(H, prof, seed, n) { // 像手工削出来的石膏石脚：几个不规则的大切面，慢慢拧着往上
    var r = rng(seed), K = prof.length, V = [], P = [], U = [], i, j, k, n0 = n || 6; for (j = 0; j < K; j++) { var row = [], y = prof[j][0] * H; for (i = 0; i < n0; i++) { var a = (i + 0.30 * (r() - 0.5)) / n0 * 2 * PI + j * 0.16, R = prof[j][1] * (0.90 + 0.22 * r()); row.push([Math.cos(a) * R + prof[j][2], y, Math.sin(a) * R * 0.82]); } V.push(row); }
    var tri = function (a, b, c) { [a, b, c].forEach(function (p) { P.push(p[0], p[1], p[2]); U.push(p[0] + p[2], p[1]); }); };
    for (j = 0; j < K - 1; j++) for (i = 0; i < n0; i++) { k = (i + 1) % n0; var a = V[j][i], b = V[j][k], c = V[j + 1][i], d = V[j + 1][k]; if ((i + j) % 2) { tri(a, c, b); tri(b, c, d); } else { tri(a, c, d); tri(a, d, b); } }
    for (i = 1; i < n0 - 1; i++) { tri(V[K - 1][0], V[K - 1][i + 1], V[K - 1][i]); tri(V[0][0], V[0][i], V[0][i + 1]); }
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.computeVertexNormals(); return creased(g, 0.955);
  }
  function plaid() { return cloth(std('twPlaid', { roughness: 1, map: imgTex('tex/fab-plaid.webp', 2), normalMap: imgTex('tex/fab-plaid-n.jpg', 2, 1), normalScale: new T.Vector2(1, 1) }), 0.3); }
  // 休闲椅 800 × 900 × 750：胡桃圆料框，靠背是一整片厚软包、顶上卷成头枕，酒红断线格粗花呢；座垫灰褐皮带拉扣和滚边；后腿之间一道酒红弯横档
  function armchair() {
    var g = grp(), wn = std('walnutDk', { map: woodTex2('walnut4', '#775841', '#38271b', 9), normalMap: imgTex('tex/wood-n.jpg', 1, 1), normalScale: new T.Vector2(0.6, 0.6), roughness: 0.46, color: 0xb4a297 }), le = M.leatherD(0x8f8173), rd = M.plain(0x5a211f, 0.5), acc = tubes(), s, sh, ge, i;
    for (s = -1; s < 2; s += 2) { var x = s * 0.372; taper(acc, [[x, 0, 0.42], [x, 0.26, 0.385], [x, 0.525, 0.35]], 0.013, 0.019, 10, 12); taper(acc, [[x, 0, -0.435], [x, 0.30, -0.375], [x, 0.52, -0.355], [x, 0.715, -0.40]], 0.013, 0.017, 14, 12); taper(acc, [[x * 0.97, 0.262, 0.385], [x * 0.97, 0.235, 0], [x * 0.97, 0.215, -0.385]], 0.012, 0.012, 6, 10);
      ge = loft(rpts([[-0.026, -0.41, 0.022], [0.026, -0.41, 0.022], [0.034, 0.30, 0.03], [0.022, 0.43, 0.02], [-0.022, 0.43, 0.02], [-0.034, 0.30, 0.03]], 0.02, 8), RP(0.024, 0.009, 0.009), 0.002, 0); warp(ge, function (X, y, z) { return [X, y + 0.022 * Math.pow(Math.max(0, z) / 0.43, 2) - 0.012 * z / 0.4, z]; }); add(g, rot(ge), wn, x, 0.512, 0); }
    rot(tubesMesh(g, acc, wn).geometry); var rail = rot(rbox(0.735, 0.046, 0.016, 0.007, 0.004)); warp(rail, function (X, y, z) { return [X, y, z - 0.018 * (1 - Math.pow(X / 0.37, 2))]; }); add(g, rail, wn, 0, 0.655, -0.385); add(g, rbox(0.72, 0.034, 0.022, 0.008, 0.004), wn, 0, 0.235, 0.372);
    ge = rbox(0.73, 0.042, 0.012, 0.005, 0.003); warp(ge, function (X, y, z) { return [X, y - 0.022 * (1 - Math.pow(X / 0.37, 2)), z]; }); add(g, ge, rd, 0, 0.115, -0.408); for (s = -1; s < 2; s += 2) tube(g, wn, [s * 0.10, 0.232, 0.36], [s * 0.30, 0.150, -0.40], 0.009);
    // 靠背软包：侧面轮廓拉出宽度
    var bc = new T.CatmullRomCurve3([[-0.135, 0.268], [-0.215, 0.40], [-0.290, 0.555], [-0.352, 0.690], [-0.392, 0.752]].map(function (p) { return new T.Vector3(p[0], p[1], 0); })), A = [], B = []; for (i = 0; i <= 30; i++) { var t = i / 30, p = bc.getPointAt(t), q = bc.getTangentAt(t), h = 0.040 + 0.006 * Math.sin(t * PI) + 0.016 * Math.exp(-Math.pow((t - 0.90) / 0.11, 2)); if (t > 0.94) h *= Math.sqrt(Math.max(0, 1 - Math.pow((t - 0.94) / 0.068, 2))); if (t < 0.05) h *= Math.sqrt(Math.max(0.02, 1 - Math.pow((0.05 - t) / 0.052, 2))); A.push([p.x + q.y * h, p.y - q.x * h]); B.push([p.x - q.y * h, p.y + q.x * h]); }
    sh = new T.Shape(); A.concat(B.reverse()).forEach(function (p, k) { if (k) sh.lineTo(p[0], p[1]); else sh.moveTo(p[0], p[1]); }); sh.closePath(); ge = new T.ExtrudeGeometry(sh, { depth: 0.585, steps: 10, bevelEnabled: true, bevelThickness: 0.022, bevelSize: 0.020, bevelOffset: -0.020, bevelSegments: 5, curveSegments: 4 }); ge.translate(0, 0, -0.2925); ge.rotateY(-PI / 2); ge = creased(ge, 0.5); uvBack(ge); add(g, ge, plaid());
    // 座垫
    var st = loft(rect(0.625, 0.60, 0.055), [[0.020, 0], [0.004, 0.012], [0, 0.026], [0, 0.066], [0.004, 0.080], [0.018, 0.092], [0.045, 0.100]], 0.016, 0), bt = [[-0.16, 0.10], [0.16, 0.10], [-0.16, -0.08], [0.16, -0.08], [0, 0.01]]; st = subT(st, 0.03); warp(st, function (X, y, z) { if (y > 0.09) bt.forEach(function (q) { var d2 = (X - q[0]) * (X - q[0]) + (z - q[1]) * (z - q[1]); y -= 0.020 * Math.exp(-d2 / 0.0016); }); return [X, y, z]; }); var sg = grp(g, 0, 0.262, 0.115); sg.rotation.x = -0.115; add(sg, creased(st, 0.6), le); bt.forEach(function (q) { add(sg, new T.SphereGeometry(0.010, 12, 8), le, q[0], 0.098, q[1]).scale.y = 0.5; });
    [0.016, 0.088].forEach(function (y) { var ln = loft(rect(0.629, 0.604, 0.056), [[y > 0.05 ? 0.012 : 0.004, 0], [y > 0.05 ? 0.008 : 0, 0.0025], [y > 0.05 ? 0.012 : 0.004, 0.005]], null, null); add(sg, ln, M.leatherD(0x5e534a), 0, y - 0.0025, 0); });
    parts(g).seats = [{ x: 0, z: 0.05, y: 0.40, face: 0 }]; return g;
  }
  function uvBack(ge) { var p = ge.attributes.position, n = ge.attributes.normal, u = ge.attributes.uv, i; for (i = 0; i < p.count; i++) { if (Math.abs(n.getX(i)) > 0.7) u.setXY(i, p.getZ(i), p.getY(i)); else u.setXY(i, p.getX(i), p.getY(i) * 1.12); } return ge; }
  function subT(geo, L) { // 顶面细分，拉扣的坑才压得出来
    var g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position.array, u = g.attributes.uv.array, P = [], U = [], Q = [], i, k; for (i = 0; i < p.length / 9; i++) { var t = []; for (k = 0; k < 3; k++) t.push([p[i * 9 + k * 3], p[i * 9 + k * 3 + 1], p[i * 9 + k * 3 + 2], u[i * 6 + k * 2], u[i * 6 + k * 2 + 1]]); Q.push(t); }
    while (Q.length) { var q = Q.pop(), l = [0, 1, 2].map(function (k) { var a = q[k], b = q[(k + 1) % 3]; return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); }), m = l.indexOf(Math.max(l[0], l[1], l[2])); if (l[m] <= L) { q.forEach(function (v) { P.push(v[0], v[1], v[2]); U.push(v[3], v[4]); }); continue; } var A = q[m], B = q[(m + 1) % 3], C = q[(m + 2) % 3], D = A.map(function (v, j) { return (v + B[j]) / 2; }); Q.push([A, D, C], [D, B, C]); }
    var o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(P, 3)); o.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); o.computeVertexNormals(); return o;
  }
  function kiteLeg(g, x, z, H, mat) { // 悬浮电视柜的白色脚：上尖、往下渐宽、近地又收小，正面有一道中脊
    var P = [[0.006, H], [0.010, H * 0.86], [0.027, H * 0.30], [0.0285, H * 0.24], [0.015, 0], [-0.015, 0], [-0.0285, H * 0.24], [-0.027, H * 0.30], [-0.010, H * 0.86], [-0.006, H]], s = new T.Shape(); P.forEach(function (p, i) { if (i) s.lineTo(p[0], p[1]); else s.moveTo(p[0], p[1]); }); s.closePath(); return add(g, side9(s, 0.022, 0.004), mat, x, 0, z);
  }
  var S = function (a, b, c) { return '约 ' + a + ' × ' + b + ' × ' + c + ' mm'; };
  var C = {
    'sofa-arc-18': { name: '圆肩直排沙发', cat: '沙发', w: 3.35, d: 1.02, size: S(3350, 1020, 700), desc: '18 户型方案三。直排，圆肩扶手和靠背连成一圈，通长圆胖坐垫，米灰粗纺面料。', ref: '18s3-sofa', build: preSofa('sofa-arc-18', [[-1, 0.2, 0.435], [0, 0.2, 0.435], [1, 0.2, 0.435]], function () { return sofaArc(); }) },
    'sofa-lobe-18': { name: '双瓣圆扶手沙发', cat: '沙发', w: 3.3, d: 1.2, size: S(3300, 1200, 730), desc: '18 户型方案一。双瓣座面，两端大圆扶手，奶白圈绒，配灰绿靠包。', ref: '18s1-sofa', build: preSofa('sofa-lobe-18', [[-0.8, 0.22, 0.43], [0.8, 0.22, 0.43]], function () { var g = sofaLobe(3.3, 0xe9e1d2, 0x8fa08a); g.scale.z = 1.16; return exact(g, 1, 0.73 / 0.725, 1.2 / 1.131); }) },
    'sofa-lobe-23': { name: '双瓣圈绒沙发', cat: '沙发', w: 3.0, d: 1.02, size: S(3000, 1020, 700), desc: '23 户型方案二。双瓣圆弧，奶白圈绒。', ref: '23s2-sofa', build: preSofa('sofa-lobe-23', [[-0.75, 0.2, 0.435], [0.75, 0.2, 0.435]], function () { return exact(sofaLobe(3.0, 0xd6d3cd), 1, 0.70 / 0.725, 1.02 / 0.977); }) }, // 长度按尺寸文档改到 3000（报价单原 3350）：门框到凸墙垛前沿只有约 3470
    'sofa-tuft-23': { name: '拉扣模块沙发（带贵妃位）', cat: '沙发', w: 3.0, d: 1.4, col: [[0, 0, 3.0, 1.02], [-1.125, 0.7, 0.75, 0.4]], size: S(3000, 1400, 730), desc: '23 户型方案一。方块拉扣软包，一端带贵妃位，燕麦色。', ref: '23s1-sofa', build: preSofa('sofa-tuft-23', [[-1, 0.12, 0.405], [0, 0.12, 0.405], [1, 0.12, 0.4]], function () { return exact(sofaTuft(), 3.0 / 3.21, 0.73 / 0.758, 1.4 / 1.405); }) }, // 长度按尺寸文档改到 3000（报价单原 3200）
    'sofa-track-18': { name: '直排三人位沙发', cat: '沙发', w: 3.3, d: 1.02, size: S(3300, 1020, 700), desc: '18 户型方案二。方扶手直排，米灰肌理面料，四只松软靠包。', ref: '18s2-sofa', build: preSofa('sofa-track-18', [[-1, 0.18, 0.46], [0, 0.18, 0.46], [1, 0.18, 0.46]], sofaTrack) },
    'ct-round-trav': { name: '洞石圆茶几', cat: '茶几', w: 0.9, d: 0.9, size: 'Ø900 × 380 mm', desc: '18 户型方案一。洞石圆台面，三只竖纹圆柱木脚。', ref: '18s1-sofa', build: ctRoundTrav },
    'ct-nest': { name: '大小石几一组', cat: '茶几', w: 1.25, d: 0.95, size: '大 900 × 720 mm，小 620 × 500 mm', desc: '18 户型方案三。米白石纹矮几，配一只高一截的黑色石纹小几。', ref: '18s3-sofa', build: ctNest },
    'tvc-bench': { name: '黑色长台电视柜', cat: '电视柜', w: 2.2, d: 0.42, size: S(2200, 420, 490), desc: '18 户型方案二。黑色金属矮台，上置灰皮面两抽柜体，长 2.2 米。', ref: '18s2-tv', build: tvcBench },
    'din-rect-trav': { name: '洞石长餐桌 + 4 把弧背椅', cat: '餐桌椅', w: 1.8, d: 2.1, col: [[0, 0, 1.8, 0.9]], size: '桌' + S(1800, 900, 750), desc: '18 户型方案一。洞石台面，胡桃镂空板脚，胡桃弧背餐椅。', ref: '18s1-dining', build: diningTrav },
    'din-oval-cone': { name: '椭圆餐桌 + 4 把棕皮椅', cat: '餐桌椅', w: 2.9, d: 2.1, col: [[0, 0, 1.7, 0.85]], size: '桌' + S(1800, 900, 750), desc: '18 户型方案二。椭圆岩板台面，镜面锥形脚，棕色马鞍皮餐椅。', ref: '18s2-dining', build: function () { return diningCone({ L: 1.8, W: 0.9, ends: true, top: M.oakL(), base: M.chrome(), chair: chairSaddle }); } },
    'bed-tuft': { name: '方格拉扣软床 + 圆床头柜', cat: '床', w: 3.44, d: 2.5, col: [[0, -0.05, 2.3, 2.2], [-1.46, -0.9, 0.5, 0.5], [1.46, -0.9, 0.5, 0.5]], size: '床' + S(2300, 2300, 960), desc: '18 户型方案二。灰褐方格拉扣床头，圆形三抽床头柜和蘑菇灯。', ref: '18s2-bed', build: function () { return bedSoft('tuft'); } },
    'bed-cushion': { name: '双靠包软床 + 竖纹床头柜', cat: '床', w: 3.44, d: 2.5, col: [[0, 0.05, 2.05, 2.4], [-1.46, -0.9, 0.5, 0.5], [1.46, -0.9, 0.5, 0.5]], size: '1.8 米床，约 2050 × 2300 × 1000 mm', desc: '18 户型方案三。奶白双靠包床头，竖纹圆柱床头柜配金色底座台灯。', ref: '18s3-bed', build: function () { return bedSoft('cushion'); } },
    'out-chair-18': { name: '藤编阳台椅', cat: '单椅与配件', w: 0.84, d: 0.8, size: '尺寸待确认', desc: '18 户型阳台。藤编贝壳椅身，深色金属脚，深蓝坐垫。', ref: '18s0-balcony', build: outChair18 },
    'out-table-18': { name: '圆形阳台茶几', cat: '茶几', w: 0.62, d: 0.62, size: '尺寸待确认', desc: '18 户型阳台。深色金属圆几。', ref: '18s0-balcony', build: outTable18 },
    'out-chair-23': { name: '藤编阳台扶手椅', cat: '单椅与配件', w: 0.8, d: 0.75, size: '尺寸待确认', desc: '23 户型阳台。藤编椅身，白色金属框，灰蓝坐垫。', ref: '23s0-balcony', build: outChair23 },
    'out-table-23': { name: '椭圆木面阳台茶几', cat: '茶几', w: 1.15, d: 0.5, size: '尺寸待确认', desc: '23 户型阳台。木色椭圆台面，白色金属框。', ref: '23s0-balcony', build: outTable23 },
    'ct-oval-trav': { name: '洞石椭圆茶几', cat: '茶几', w: 1.25, d: 0.78, size: S(1250, 780, 380), desc: '18 户型沙发 1 配套。洞石纹台面，双圆柱木脚。', ref: '18-sofa1', build: ctOvalTrav },
    'ct-drum': { name: '缝线圆鼓茶几', cat: '茶几', w: 0.86, d: 0.86, size: '约 Ø850 × 320 mm', desc: '18 户型沙发 2 配套。米色皮面圆鼓，深色缝线。', ref: '18-sofa2', build: ctDrum },
    'ct-dark-oval': { name: '深色石纹椭圆茶几', cat: '茶几', w: 1.39, d: 0.86, size: S(1390, 860, 320), desc: '18 方案二 / 23 方案二。深色石纹跑道形台面，古铜椭圆墩脚。', ref: '23s2-sofa', build: ctDarkOval },
    'ct-marble-block': { name: '白石纹方块茶几', cat: '茶几', w: 1.4, d: 0.7, size: S(1400, 700, 300), desc: '23 户型方案一。整块白色石纹低几。', ref: '23s1-sofa', build: ctMarbleBlock },
    'tvc-walnut-225': { name: '胡桃开放格电视柜', cat: '电视柜', w: 2.2, d: 0.42, size: S(2200, 420, 500), desc: '18 户型方案三。左侧胡桃开放格，右侧米色柜门。', ref: '18s3-tv', build: function () { return tvcWalnut(2.2); } },
    'tvc-float-240': { name: '悬浮米色电视柜', cat: '电视柜', w: 2.2, d: 0.42, size: S(2200, 420, 550), desc: '23 户型方案二。米色柜身，白色锥脚，胡桃圆端，长 2.2 米。', ref: '23s2-tv', build: function () { return tvcFloat(2.2, { c: 0xa79985, deco: 23 }); } },
    'tvc-float-18': { name: '悬浮米色电视柜', cat: '电视柜', w: 2.2, d: 0.42, size: S(2200, 420, 550), desc: '18 户型方案一。米色柜身，白色锥脚，胡桃圆端，长 2.2 米。', ref: '18s1-tv', build: function () { return tvcFloat(2.2, { c: 0xa79985, deco: 18 }); } },
    'tvc-walnut-240': { name: '胡桃开放格电视柜', cat: '电视柜', w: 2.2, d: 0.42, size: S(2200, 420, 500), desc: '23 户型方案一。胡桃开放格配米色柜门。', ref: '23s1-tv', build: function () { return tvcWalnut(2.2, { c: 0xb7a68d, top: 0xa3927a }); } },
    'din-round': { name: '椭圆餐桌 + 4 把布艺椅', cat: '餐桌椅', w: 2.9, d: 2.1, col: [[0, 0, 1.7, 0.85]], size: '桌' + S(1800, 900, 750), desc: '18 户型方案三。椭圆台面，镜面锥形脚，黑框布艺餐椅。', ref: '18s3-dining', build: function () { return diningCone({ L: 1.8, W: 0.9, ends: true, top: M.oakL(), base: M.chrome(), chair: chairC22, vase: 0xcbbba2 }); } },
    'din-oval-marble': { name: '白石纹椭圆餐桌 + 4 椅', cat: '餐桌椅', w: 2.0, d: 2.1, col: [[0, 0, 1.9, 0.85]], size: '桌' + S(2000, 900, 750), desc: '23 户型方案一。白色石纹椭圆台面，香槟色双圆柱脚，胡桃弧背椅。', ref: '23s1-dining', build: function () { return dining('marble'); } },
    'din-oval-wood': { name: '木面椭圆餐桌 + 4 椅', cat: '餐桌椅', w: 2.0, d: 2.1, col: [[0, 0, 1.9, 0.85]], size: '桌' + S(2000, 900, 750), desc: '23 户型方案二。木色椭圆台面，镜面锥形金属脚，胡桃弧背椅。', ref: '23s2-dining', build: function () { return dining('wood'); } },
    'desk-oak': { name: '橡木圆角书桌 + 椅', cat: '书桌椅', w: 1.4, d: 1.25, col: [[0, 0, 1.4, 0.6], [0.1, 0.62, 0.5, 0.5]], size: '桌' + S(1400, 600, 750), desc: '23 户型方案二。圆角实木台面，圆柱脚，米白餐椅式书椅。', ref: '23s2-desk', build: function () { return desk('oak'); } },
    'desk-leather': { name: '马鞍皮书桌 + 椅', cat: '书桌椅', w: 1.45, d: 1.4, col: [[0, 0, 1.45, 0.7], [0.12, 0.72, 0.5, 0.5]], size: '桌' + S(1400, 700, 750), desc: '23 户型方案一。马鞍棕皮面，黑色钢架，棕色壳形椅。', ref: '23s1-desk', build: function () { return desk('leather'); } },
    'bed-cream': { name: '奶白弧形软床 + 圆床头柜', cat: '床', w: 3.44, d: 2.5, col: [[0, -0.05, 2.3, 2.2], [-1.46, -0.9, 0.5, 0.5], [1.46, -0.9, 0.5, 0.5]], size: '床' + S(2300, 2300, 960), desc: '18 户型方案一。弧形环抱床头，奶白圈绒，圆形三抽床头柜。', ref: '18s1-bed', build: function () { return bed('cream'); } },
    'bed-wing': { name: '蝴蝶弧形软床 + 圆床头柜', cat: '床', w: 3.44, d: 2.5, col: [[0, -0.04, 2.4, 2.38], [-1.46, -0.9, 0.48, 0.48], [1.46, -0.9, 0.48, 0.48]], size: '床' + S(2400, 2380, 900), desc: '23 户型方案一。床头向两侧弧形环抱，奶白圈绒，圆形三抽床头柜。', ref: '23s1-bed', build: function () { return bed('wing'); } },
    'bed-char': { name: '深灰低台软床 + 竖纹床头柜', cat: '床', w: 3.44, d: 2.5, col: [[0, 0.02, 2.15, 2.4], [-1.46, -0.9, 0.5, 0.5], [1.46, -0.9, 0.5, 0.5]], size: '1.8 米床，约 2150 × 2300 × 950 mm', desc: '23 户型卧室 2。深灰褐低台床，双片靠包床头，竖纹圆柱床头柜。', ref: '23s2-bed', build: function () { return bed('char'); } },
    'con-walnut': { name: '胡桃板面玄关台', cat: '玄关台', w: 1.2, d: 0.35, size: S(1200, 350, 850), desc: '23 户型方案二。胡桃原木边台面，白色雕塑感石脚。', ref: '23s2-entry', build: function () { return consoleT('walnut'); } },
    'con-marble': { name: '石纹台面玄关台', cat: '玄关台', w: 1.2, d: 0.35, size: S(1200, 350, 850), desc: '23 户型方案一。白金石纹台面，香槟金弧形金属脚。', ref: '23s1-entry', build: function () { return consoleT('marble'); } },
    'armchair': { name: '胡桃框架休闲椅', cat: '单椅与配件', w: 0.8, d: 0.9, size: S(800, 900, 750), desc: '23 户型电视墙旁的单椅。胡桃实木框，灰褐色拉扣皮座垫，酒红色编织靠背。', ref: '23s1-tv', build: function () { return exact(armchair(), 0.8 / 0.795, 0.75 / 0.77, 0.9 / 0.923); } },
    'plinth': { name: '洞石展台 + 雕塑', cat: '单椅与配件', w: 0.36, d: 0.36, size: S(340, 340, 750), desc: '沙发端头的洞石方台和摆件。', ref: '23s1-sofa', build: plinth },
    'floorlamp': { name: '古铜落地灯', cat: '单椅与配件', w: 0.4, d: 0.4, size: '约 Ø400 × 1650 mm', desc: '半球灯罩落地灯，可以开关。', ref: '18-dining1', build: floorlamp },
    'deco-pampas': { name: '蒲苇落地瓶', cat: '单椅与配件', w: 0.45, d: 0.45, size: '约 高 1600 mm', desc: '落地陶瓶里插一把蒲苇。', build: pampas },
    'olive': { name: '橄榄树盆栽', cat: '单椅与配件', w: 0.5, d: 0.5, size: '约 高 1900 mm', desc: '洞石盆橄榄树。', ref: '18-sofa1', build: olive },
    'shelf-tree': { name: '通顶旋转书架', cat: '单椅与配件', w: 0.5, d: 0.5, size: '约 Ø500 × 2730 mm（顶到天花）', desc: '书房窗边的胡桃旋转书架，立柱从地面顶到天花。', ref: '23-desk1', build: shelfTree },
    'rug-rect': { name: '米色地毯 3.4 × 2.4', cat: '单椅与配件', w: 3.4, d: 2.4, flat: 1, size: '3400 × 2400 mm', desc: '客厅手工簇绒地毯，素色细织纹。', build: function () { return rug(3.4, 2.4, 0xd8c5a8, false, 'plain'); } },
    'rug-liv-23': { name: '灰米地毯 3.2 × 2.4', cat: '单椅与配件', w: 3.2, d: 2.4, flat: 1, size: '3200 × 2400 mm', desc: '客厅地毯，素色细织纹。', build: function () { return rug(3.2, 2.4, 0xc6baa8, false, 'plain'); } },
    'rug-bed-23': { name: '灰米地毯 3.4 × 2.4', cat: '单椅与配件', w: 3.4, d: 2.4, flat: 1, size: '3400 × 2400 mm', desc: '卧室地毯，素色细织纹。', build: function () { return rug(3.4, 2.4, 0xc6baa8, false, 'plain'); } },
    'rug-bed-18': { name: '灰米地毯 3.0 × 2.0', cat: '单椅与配件', w: 3.0, d: 2.0, flat: 1, size: '3000 × 2000 mm', desc: '卧室地毯，素色细织纹。', build: function () { return rug(3.0, 2.0, 0xc6baa8, false, 'plain'); } },
    'rug-large': { name: '灰米地毯 3.6 × 3.0', cat: '单椅与配件', w: 3.6, d: 3.0, flat: 1, size: '3600 × 3000 mm', desc: '大户型客厅、卧室地毯，素色细织纹。', build: function () { return rug(3.6, 3.0, 0xc6baa8, false, 'plain'); } },
    'rug-round': { name: '圆形地毯 Ø2.0', cat: '单椅与配件', w: 2.0, d: 2.0, flat: 1, size: 'Ø2000 mm', desc: '书房圆毯，素色细织纹。', build: function () { return rug(2.0, 2.0, 0xd2c5ae, true, 'plain'); } },
    'tv-54': { name: '壁挂电视', cat: '固定', w: 1.2, d: 0.05, wall: 1, fixed: 1, size: '效果图标注 54 英寸', desc: '壁挂电视，可以开关。', ref: '18-tv1', build: function () { return tv(54); } },
    'tv-75': { name: '壁挂电视', cat: '固定', w: 1.66, d: 0.05, wall: 1, fixed: 1, size: '约 75 英寸', desc: '壁挂电视，可以开关。', ref: '23s1-tv', build: function () { return tv(75); } },
    'art-water': { name: '水景油画', cat: '固定', w: 1.8, d: 0.05, wall: 1, fixed: 1, size: '约 1800 × 900 mm', desc: '沙发背景墙挂画（示意色块，不是原画）。', build: function () { return art('water', 1.8, 0.9, 1.75); } },
    'art-landscape': { name: '风景挂画', cat: '固定', w: 1.2, d: 0.05, wall: 1, fixed: 1, size: '约 1200 × 900 mm', desc: '床头挂画（示意）。', build: function () { return art('landscape', 1.2, 0.9, 1.85, true); } },
    'art-sand': { name: '米色抽象挂画', cat: '固定', w: 1.8, d: 0.05, wall: 1, fixed: 1, size: '约 1800 × 900 mm', desc: '方案二沙发背景墙挂画（示意）。', ref: '18s2-sofa', build: function () { return art('sand', 1.8, 0.9, 1.75); } },
    'art-patch': { name: '拼色肌理挂画', cat: '固定', w: 1.8, d: 0.05, wall: 1, fixed: 1, size: '约 1800 × 900 mm', desc: '方案三沙发背景墙挂画（示意）。', ref: '18s3-sofa', build: function () { return art('patch', 1.8, 0.9, 1.75); } },
    'art-cloud': { name: '云景挂画', cat: '固定', w: 2.0, d: 0.05, wall: 1, fixed: 1, size: '约 2000 × 900 mm', desc: '主卧床头挂画（示意）。', ref: '18s1-bed', build: function () { return art('cloud', 2.0, 0.9, 1.8, false); } },
    'art-texture': { name: '肌理挂画', cat: '固定', w: 1.0, d: 0.05, wall: 1, fixed: 1, size: '约 1000 × 1200 mm', desc: '玄关肌理画（示意）。', build: function () { return art('texture', 1.0, 1.2, 1.75); } }
  };

  // 业主供货册款
  var X = function (id, code, name, cat, w, d, h, ref, desc, build, extra) { var e = { name: code + ' ' + name, code: code, cat: cat, w: w, d: d, size: Math.round(w0(extra, w) * 1000) + ' × ' + Math.round(d0(extra, d) * 1000) + ' × ' + Math.round(h * 1000) + ' mm', exact: 1, ref: ref, desc: '业主供货册。' + desc, build: build }; if (extra) for (var k in extra) if (k !== 'pw' && k !== 'pd') e[k] = extra[k]; C[id] = e; };
  function w0(e, w) { return e && e.pw ? e.pw : w; } function d0(e, d) { return e && e.pd ? e.pd : d; }
  X('s-s6016', 'BV-S6016', '四位直排沙发', '沙发', 3.6, 1.11, 0.67, 's-18B-living', '烟灰褐软包，四片靠背，方扶手，低座。', function () { return sofaBox({ L: 3.6, D: 1.11, H: 0.67, c: 0x8b7b69, n: 2, nb: 4, arm: 0.24 }); });
  X('s-s9007', 'BV-S9007', '圆角直排沙发', '沙发', 3.1, 1.1, 0.74, 's-18C-living', '暖灰织物，圆角扶手，两段座面，细脚。', function () { return sofaBox({ L: 3.1, D: 1.1, H: 0.74, c: 0x9c9083, n: 2, arm: 0.22, r: 0.11, leg: 0.1 }); });
  X('s-s2056', 'BV-S2056', '马鞍棕皮沙发', '沙发', 3.12, 1.08, 0.63, 's-18D-living', '马鞍棕色，三块坐垫，窄扶手，条纹底沿，细脚。', function () { return sofaBox({ L: 3.12, D: 1.08, H: 0.63, c: 0x9a4f25, leather: 1, n: 3, arm: 0.12, leg: 0.14, base: 0xe6dccb, p1: 0x9a4f25, p2: 0x9a4f25 }); });
  X('s-s2053', 'BV-S2053', '橄榄色编织侧板沙发', '沙发', 3.0, 1.02, 0.68, 's-23D-living', '橄榄色坐面与编织侧板，窄底脚，拼组。', function () { return sofaBox({ L: 3.0, D: 1.02, H: 0.68, c: 0x74733f, n: 3, arm: 0.14, leg: 0.14, side: 0x5a5a34, p1: 0x6e3a1a, p2: 0x74733f }); });
  X('s-sm1003', 'MD-SM1003', '卵石沙发', '沙发', 2.8, 0.95, 0.77, 's-23C-living', '卵石状坐垫，暖石灰纹理织物。', sofaPebble);
  X('c-cjb114', 'BV-CJB114', '椭圆茶几', '茶几', 0.7, 0.55, 0.38, 's-18B-living', '深色椭圆几面，银灰分叉脚。', ctStar);
  X('c-cq10', 'BV-CQ10', '木纹方几', '茶几', 0.8, 0.8, 0.3, 's-18C-living', '木纹拼接方几。', function () { return ctWood(0.8, 0.8, 0.3, M.walnut(), 'block'); });
  X('c-cq07', 'BV-CQ07', '胡桃拼色茶几', '茶几', 1.28, 0.78, 0.42, 's-18D-living', '胡桃色木纹面拼浅色镶片，分叉支架。', function () { return ctWood(1.28, 0.78, 0.42, M.walnut(), 'splay'); });
  X('c-c34', 'BV-C34', '云纹长椭圆茶几', '茶几', 1.55, 0.63, 0.355, 's-23B-living', '浅色云纹台面，黑色异形脚。', ctOvalPed);
  X('c-m8873', 'M8873', '红橡木茶几', '茶几', 1.2, 0.6, 0.4, 's-23C-living', '红橡色木质外观。', function () { return ctWood(1.2, 0.6, 0.4, M.oak(), 'solid'); });
  X('t-dvg05', 'BV-DVG05', '炭黑门板电视柜', '电视柜', 2.0, 0.4, 0.49, 's-18B-tv', '炭黑门板，暖木柜壳，纤细金属脚。', function () { return tvcBox({ L: 2.0, d: 0.4, H: 0.49, shell: M.oak(), door: M.plain(0x1e1c1b, 0.5), nd: 4 }); });
  X('t-dy503', 'BV-DY503', '烟棕木纹电视柜', '电视柜', 2.4, 0.45, 0.5, 's-18C-tv', '烟棕色木纹面，细金属脚。', function () { return tvcBox({ L: 2.4, d: 0.45, H: 0.5, shell: M.walnut(), door: M.walnut(), nd: 4 }); });
  X('t-d1168', 'BV-D1168', '暖褐分段门电视柜', '电视柜', 2.2, 0.435, 0.588, 's-18D-living', '暖褐色分段门板，深色台面，细脚。', function () { return tvcBox({ L: 2.2, d: 0.435, H: 0.588, shell: M.walnut(), door: M.leather(0xb58a66), top: M.marbleD(), nd: 4, leg: 0.16 }); });
  X('t-dmb211', 'BV-DMB211', '弧形深色电视柜', '电视柜', 2.2, 0.45, 0.55, 's-23C-living', '暗色弧形柜身，浅纹石色顶。', function () { return tvcBox({ L: 2.2, d: 0.45, H: 0.55, shell: M.plain(0x2e2620, 0.5), door: M.plain(0x3a2e26, 0.45), top: M.trav(), nd: 4, r: 0.2, leg: 0.08 }); });
  X('d-m007', 'M007 + 2702#', '胡桃餐桌 + 4 椅', '餐桌椅', 1.6, 2.0, 0.75, 's-18B-dining', '白蜡木胡桃色桌面和板脚，灰色皮餐椅。', function () { return diningRect({ L: 1.6, W: 0.8, top: M.walnut(), leg: M.walnut(), legs: 'slab', chair: 0x8f8377 }); }, { col: [[0, 0, 1.6, 0.8]], pd: 0.8 });
  X('d-m009', 'M009 + 2706#', '圆角胡桃餐桌 + 4 椅', '餐桌椅', 1.6, 2.0, 0.75, 's-18D-dining', '白蜡木胡桃色，圆角台面，米灰皮餐椅。', function () { return diningRect({ L: 1.6, W: 0.8, top: M.walnut(), leg: M.walnut(), r: 0.12, chair: 0xe6dccb }); }, { col: [[0, 0, 1.6, 0.8]], pd: 0.8 });
  X('d-6886', '6886 + 2711#', '浅灰石纹餐桌 + 4 椅', '餐桌椅', 1.8, 2.1, 0.75, 's-23B-dining', '雪山飞狐哑光浅灰纹面，灰钛脚，黑色餐椅。', function () { return diningRect({ L: 1.8, W: 0.9, top: M.marbleW(), leg: M.metal(0x8f8a84, 0.4), legs: 'slab', r: 0.2, chair: 0x1e1b19 }); }, { col: [[0, 0, 1.8, 0.9]], pd: 0.9 });
  var BC = function (w, l) { return [[0, 0, w, l], [-(w / 2 + 0.32), -l / 2 + 0.26, 0.5, 0.45], [w / 2 + 0.32, -l / 2 + 0.26, 0.5, 0.45]]; };
  X('b-a2132', 'BV-A2132 + BV-G44', '烟草褐软床 + 床头柜', '床', 3.0, 2.26, 1.0, 's-18B-bed', '深烟草褐双片软包床头，深色细框；两屉床头柜配浅石纹顶。', function () { return bedBox({ W: 1.83, L: 2.26, H: 1.0, c: 0x6a6259, pad: 0x5a2f22, leg: 0.16, baseH: 0.12, frame: M.plain(0x3a2e28, 0.5), ns: function (g, x, z) { nsBox(g, x, z, M.plain(0x3a2e28, 0.5), M.marbleW()); } }); }, { col: BC(1.83, 2.26), pw: 1.83 });
  X('b-a1311', 'BV-A1311 + MD-GM002', '高竖褶软床 + 圆柱床头柜', '床', 3.0, 2.09, 1.3, 's-18C-bed', '浅砂色高竖褶床头，低床架；竖纹圆柱床头柜。', function () { return bedBox({ W: 1.82, L: 2.09, H: 1.3, c: 0xdcd0bc, hb: 'channel', baseH: 0.3, throwC: 0x8f8f80, ns: function (g, x, z) { nsCyl(g, x, z, M.flat(0xb9aa96), M.oak()); } }); }, { col: BC(1.82, 2.09), pw: 1.82 });
  X('b-a8001', 'BV-A8001 + SD053#', '薄木框床 + 圆弧床头柜', '床', 3.3, 2.2, 0.8, 's-18D-bed', '暖木色薄边框，灰织物双靠垫；深木圆弧床头柜。', function () { return bedBox({ W: 2.1, L: 2.2, H: 0.86, c: 0x9a9084, leg: 0.16, baseH: 0.1, frame: M.walnut(), throwC: 0xa58a6a, ns: function (g, x, z) { nsBox(g, x, z, M.walnut(), M.plain(0xf1ece3, 0.4), true); } }); }, { col: BC(2.1, 2.2), pw: 2.1 });
  X('b-a1821', 'BV-A1821 + SD055#', '高低靠包低台床 + 床头柜', '床', 3.2, 2.3, 0.8, 's-23B-bed', '高低双靠包，薄台座；灰褐筒身床头柜。', function () { return bedBox({ W: 2.0, L: 2.3, H: 0.8, c: 0x8d7f70, leather: 1, hilo: 1, baseH: 0.14, throwC: 0x4a4540, ns: function (g, x, z) { nsCyl(g, x, z, M.plain(0x4a3f36, 0.5), M.plain(0xe6dccb, 0.4)); } }); }, { col: BC(2.0, 2.3), pw: 2.0 });
  X('b-a387', 'MD-A387 + SD026#', '烟褐竖褶软床 + 床头柜', '床', 3.1, 2.1, 1.1, 's-23C-bed', '烟褐竖褶软包床头；烟褐抽屉床头柜配细金属脚。', function () { return bedBox({ W: 1.93, L: 2.1, H: 1.1, c: 0x5c5048, hb: 'channel', baseH: 0.22, throwC: 0xc9bca6, ns: function (g, x, z) { nsBox(g, x, z, M.leather(0xcbb596), M.leather(0xcbb596), true); } }); }, { col: BC(1.93, 2.1), pw: 1.93 });
  X('k-r1170', 'MD-R1170 + BV-RB35', '折脚书桌 + 高背椅', '书桌椅', 2.0, 1.5, 0.75, 's-23B-study', '木色桌面与斜撑，黑色折形底脚；黑色高背办公椅。', function () { return deskRect({ L: 2.0, D: 0.8, kind: 'fold' }); }, { col: [[0, 0, 2.0, 0.8], [0, 0.78, 0.55, 0.55]], pd: 0.8 });
  X('k-r1169', 'BV-R1169 + BV-RB36', '胡桃书桌 + 办公椅', '书桌椅', 1.89, 1.4, 0.76, 's-23D-study', '胡桃色桌面和细斜脚，桌边马鞍色皮带收纳；黑色软包椅。', function () { return deskRect({ L: 1.89, D: 0.65 }); }, { col: [[0, 0, 1.89, 0.65], [0, 0.7, 0.55, 0.55]], pd: 0.65 });
  X('e-dj1865', 'BV-DJ1865', '玄关台', '玄关台', 1.25, 0.31, 0.76, 's-23-entry', '深灰褐与黄铜色分段台面，深色细框架。', consoleFrame);
  X('h-rm008', 'MD-RM008', '圆弧竖板书架', '单椅与配件', 1.2, 0.36, 1.86, 's-23D-study', '暖木色圆弧竖板，深色错层搁板。', shelfUnit);
  Object.keys(C).forEach(function (k) {
    var c = C[k], b = c.build; c.id = k;
    c.build = function () { // 如果 models/ 里放了同名 GLB，就用真实模型替换程序化外形，互动点位保留
      T = root.THREE; var g = b(); if (c.model) { g.traverse(function (o) { if (o.isMesh) o.visible = false; }); g.add(c.model.clone(true)); } return g;
    };
  });
  root.HBT_SDF = { mesh: sdfMesh, cache: softC };

  // 可替换产品：ref 指向实物照片（ref/sw-*.jpg），换款菜单里直接显示照片
  var R = function (id, name, cat, w, d, size, build, extra) { var e = { name: name, cat: cat, w: w, d: d, size: size, desc: '可替换产品，按实物照片建模。', ref: 'sw-' + id, swap: 1, build: build }; if (extra) for (var k in extra) e[k] = extra[k]; C['sw-' + id] = e; };
  [[1, '绗缝矮背沙发', 1.0, 760], [2, '平直扶手沙发', 1.07, 720], [3, '竖纹包边沙发', 1.0, 800], [4, '云朵拉扣沙发', 1.05, 680], [5, '厚垫圆角沙发', 1.02, 770], [6, '圈绒圆扶手沙发', 1.02, 770]].forEach(function (p) { R('sofa' + p[0], p[1], '沙发', 3.2, p[2], S(3200, Math.round(p[2] * 1000), p[3]), function () { return swSofa(p[0]); }); });
  [[1, '双靠包软床', 910], [2, '方格拉扣高背床', 1060], [3, '弧形翼背软床', 1000], [4, '横纹靠背悬浮床', 900], [5, '方正布艺床', 980], [6, '圆角靠背圈绒床', 1040], [8, '蝶翼靠背床', 1160], [9, '高低靠包软床', 1050]].forEach(function (p) { R('bed' + p[0], p[1] + ' + 床头柜', '床', 3.44, 2.5, '床' + S(2100, 2300, p[2]), function () { return swBed(p[0]); }, { col: [[0, -0.05, 2.3, 2.3], [-1.46, -0.9, 0.5, 0.5], [1.46, -0.9, 0.5, 0.5]] }); });
  [[1, '白石纹餐桌（黑漆板脚）'], [2, '黑白纹石餐桌（U 形脚）'], [3, '黑石餐桌（弧形钢脚）'], [4, '白晶石餐桌（镜面钢脚）'], [5, '椭圆花纹石餐桌']].forEach(function (p) { R('dt' + p[0], p[1] + ' + 4 椅', '餐桌椅', 1.8, 2.1, '桌' + S(1800, 900, 750), function () { return swDin(p[0]); }, { col: [[0, 0, 1.8, 0.9]] }); });
  [[1, '翼脚圆石几一组', 1.45, 0.9, '大 Ø800，小 Ø600 mm'], [2, '黑漆藤面几一组', 1.3, 0.85, '大 830 × 330，小 520 × 430 mm'], [3, '紫纹石圆几一组', 1.45, 1.0, '大 Ø900，小 Ø600 mm'], [4, '异形岩板几', 1.45, 0.9, S(1400, 800, 310)], [5, '胡桃蘑菇几一组', 1.3, 0.95, '大 Ø920，小 Ø500 mm'], [6, '圆石几配皮凳边几', 1.75, 0.95, '主几 Ø900 mm'], [7, '椭圆岩板几（C 形脚）', 1.3, 0.7, S(1300, 700, 380)], [8, '云朵形石几一组', 1.95, 0.95, '大 1200 × 850，小 700 × 600 mm'], [9, '方圆石几配红漆边几', 1.55, 0.95, '主几 950 × 950 mm'], [10, '黑框长几配皮凳边几', 1.7, 1.05, '主几 1250 × 620 mm']].forEach(function (p) { R('ct' + p[0], p[1], '茶几', p[2], p[3], p[4], function () { return swCt(p[0]); }); });
  [[1, '原木铜挡板书桌', 1.4, 0.6], [2, '原木椭圆书桌', 1.6, 0.7], [3, '胡桃椭圆书桌（细钢脚）', 1.3, 0.65], [4, '黑檀大班台', 1.6, 0.6]].forEach(function (p) { R('desk' + p[0], p[1] + ' + 椅', '书桌椅', p[2], 1.25, '桌' + S(p[2] * 1000, p[3] * 1000, 750), function () { return swDesk(p[0]); }, { col: [[0, 0, p[2], p[3]], [0, 0.62, 0.5, 0.5]] }); });
  root.HBT_CATALOG = C;
  // ---------- 选面料、选颜色、选木色、选石材 ----------
  M.walnutS = function () { var t = woodTex2('walnutS', '#644a3a', '#2b1a12', 9); return std('walnutS', { map: t, normalMap: imgTex('tex/wood-n.jpg', 1, 1), normalScale: new T.Vector2(0.6, 0.6), roughness: 0.5, side: T.DoubleSide }); }; // 烟熏胡桃：比深胡桃再深一档，不发红
  M.ebony = function () { var t = woodTex2('ebony', '#4b3a30', '#1d1512', 33); return std('ebony', { map: t, normalMap: imgTex('tex/wood-n.jpg', 1, 1), normalScale: new T.Vector2(0.6, 0.6), roughness: 0.48 }); };
  M.ash = function () { var t = woodTex2('ash', '#e3d3b8', '#b89f78', 41); return std('ash', { map: t, normalMap: imgTex('tex/wood-n.jpg', 1, 1), normalScale: new T.Vector2(0.6, 0.6), roughness: 0.5 }); };
  // 餐桌台面（晶微石）：三种洞石纹、三种奢石纹
  M.travW = function () { var t = stoneTex('trW', '#efe8dc', ['#dccfb9', '#f8f3ea', '#cdbfa6'], 51, '#b9a787', 'trav'); return std('travW', { map: t, bumpMap: t, bumpScale: 0.001, roughness: 0.3 }); };
  M.travR = function () { var t = stoneTex('trR', '#b06a52', ['#8f4a36', '#cf9379', '#7c3d2c'], 53, '#6e3526', 'trav'); return std('travR', { map: t, bumpMap: t, bumpScale: 0.001, roughness: 0.3 }); };
  M.travG = function () { var t = stoneTex('trG', '#b7b3ab', ['#9a968e', '#d3cfc8', '#85817a'], 57, '#77736c', 'trav'); return std('travG', { map: t, bumpMap: t, bumpScale: 0.001, roughness: 0.3 }); };
  M.fendi = function () { return std('fendi', { map: imgTex('tex/top-fendi.webp'), roughness: 0.14 }); };
  M.luxBlack = function () { return std('luxBlack', { map: imgTex('tex/top-luxBlack.webp'), roughness: 0.12 }); };
  M.luxBrown = function () { return std('luxBrown', { map: imgTex('tex/top-luxBrown.webp'), roughness: 0.12 }); };
  // ---------- 业主面料册（新嘉辉布艺、龙强纺织）：除了已有的圈绒、棉麻、绒布、科技皮，再补四类 ----------
  function hexCss(c) { return '#' + ('00000' + c.toString(16)).slice(-6); }
  function slubTex() { // 竹节麻：细平纹，横向夹着一段段粗细不匀的竹节纱
    return tex('slub', function () { return canvas(256, function (g, s) { var r = rng(52), i, v, x, y, L; g.fillStyle = '#ebe8e2'; g.fillRect(0, 0, s, s);
      for (i = 0; i < s; i += 3) { v = 214 + Math.floor(r() * 34); g.fillStyle = 'rgba(' + v + ',' + v + ',' + (v - 4) + ',0.8)'; g.fillRect(0, i, s, 2); g.fillStyle = 'rgba(150,142,130,0.3)'; g.fillRect(0, i + 2, s, 1); }
      for (i = 0; i < s; i += 3) { g.fillStyle = 'rgba(120,112,100,0.14)'; g.fillRect(i + 2, 0, 1, s); }
      for (i = 0; i < 150; i++) { x = r() * s; y = Math.floor(r() * s / 3) * 3; L = 18 + r() * 80; g.fillStyle = r() < 0.6 ? 'rgba(255,253,248,0.75)' : 'rgba(168,158,142,0.5)'; g.fillRect(x, y, L, 2 + (r() < 0.3 ? 1 : 0)); if (x + L > s) g.fillRect(x - s, y, L, 2); } }); }, 6);
  }
  function houndTex(c) { // 千鸟格雪尼尔：米白纱和一种彩色纱织成的小方格，每格约 9 毫米
    return tex('hound' + c, function () { return canvas(64, function (g, s) { var r = rng(c % 977 + 3), i, j; for (i = 0; i < 8; i++) for (j = 0; j < 8; j++) { g.fillStyle = (i + j) % 2 ? hexCss(c) : '#eeeae0'; g.fillRect(i * 8, j * 8, 8, 8); g.fillStyle = 'rgba(0,0,0,' + (0.04 + r() * 0.1).toFixed(2) + ')'; g.fillRect(i * 8, j * 8, 8, 8); g.fillStyle = 'rgba(40,34,28,0.28)'; g.fillRect(i * 8, j * 8 + 7, 8, 1); g.fillRect(i * 8 + 7, j * 8, 1, 8); } }); }, 36);
  }
  function stripeTex(c) { // 条纹圈纱：奶白圈纱底，每隔约 5 厘米一道彩色圈纱
    return tex('stripe' + c, function () { return canvas(128, function (g, s) { var r = rng(c % 911 + 5), i, y, v; g.fillStyle = '#ece7db'; g.fillRect(0, 0, s, s);
      for (i = 0; i < 520; i++) { v = 226 + Math.floor(r() * 24); g.fillStyle = 'rgba(' + v + ',' + (v - 3) + ',' + (v - 10) + ',0.8)'; g.beginPath(); g.arc(r() * s, r() * s, 2 + r() * 2.5, 0, 6.3); g.fill(); }
      g.fillStyle = hexCss(c); for (y = 10; y < s; y += 32) for (i = 0; i < 46; i++) { g.globalAlpha = 0.7 + r() * 0.3; g.beginPath(); g.ellipse((i / 46) * s + r() * 3, y + r() * 9, 2.6 + r() * 2, 2 + r() * 1.6, 0, 0, 6.3); g.fill(); } g.globalAlpha = 1; }); }, 9);
  }
  M.milk = function (c) { return cloth(std('mv' + c, { color: c, roughness: 1 }), 0.6); };
  M.slub = function (c) { var t = slubTex(); return cloth(std('sb' + c, { color: c, roughness: 0.95, map: t, bumpMap: t, bumpScale: 0.002 }), 0.3); };
  M.hound = function (c) { var m = cloth(std('hd' + c, { color: 0xffffff, roughness: 1, map: houndTex(c), bumpMap: boucleTex(), bumpScale: 0.014 }), 0.4); m.userData.hex = c; return m; };
  M.stripe = function (c) { var m = cloth(std('sp' + c, { color: 0xffffff, roughness: 1, map: stripeTex(c), bumpMap: boucleTex(), bumpScale: 0.02 }), 0.4); m.userData.hex = c; return m; };
  // 颜色名 → 色值（从面料视频里按色系取的，不是精确色号）；每类面料各有一组
  var CN = { '象牙白': 0xf1ece2, '奶白': 0xe9e1d2, '米白': 0xe6dccb, '燕麦': 0xd3c4ab, '奶油黄': 0xe0cfa6, '卡其': 0xb9a37e, '驼色': 0xb08d68, '焦糖': 0x9a6a44, '咖啡': 0x6b4a35, '深咖': 0x4a372c, '浅灰': 0xb9b9b6, '米灰': 0xcdc8be, '中灰': 0x9a9894, '灰褐': 0x8d8478, '炭灰': 0x4a4846, '黑色': 0x1f1f21, '浅蓝灰': 0xb9c6cc, '雾蓝': 0x8497a6, '蓝灰': 0x6f8296, '藏蓝': 0x35465c, '湖蓝': 0x5fa3a8, '青绿': 0x3f8f8a, '孔雀蓝': 0x1f5f66, '鼠尾草绿': 0x9aa791, '橄榄绿': 0x7d8466, '草绿': 0x7f9a4e, '墨绿': 0x2f4a3c, '柠檬黄': 0xe3c84a, '芥末黄': 0xc9a13a, '橘色': 0xd07a34, '砖红': 0xa8482e, '锈红': 0x8a4a30, '酒红': 0x6a2f33, '正红': 0xb3262e, '玫红': 0xc23a5a, '珊瑚粉': 0xe08a7a, '浅粉': 0xe6b9b4, '藕粉': 0xc9a09a };
  // 每类面料的颜色：鲜艳的也留，只把深浅非常接近、看不出区别的并成一个（业主：工厂没有精确色卡，最终以现场实物样本为准）
  var PAL = {
    tweed: ['奶白', '燕麦', '浅灰', '灰褐', '咖啡', '炭灰', '墨绿', '孔雀蓝', '芥末黄', '橘色'],
    slub: ['象牙白', '燕麦', '中灰', '柠檬黄', '芥末黄', '浅粉', '珊瑚粉', '玫红', '正红', '酒红', '雾蓝', '鼠尾草绿'],
    fabric: ['奶白', '燕麦', '浅灰', '灰褐', '驼色', '咖啡', '炭灰', '蓝灰', '芥末黄'],
    hound: ['黑色', '中灰', '咖啡', '藏蓝', '草绿', '墨绿', '橘色', '正红'],
    stripe: ['中灰', '驼色', '咖啡', '芥末黄'],
    boucle: ['奶白', '燕麦', '驼色', '咖啡', '中灰', '炭灰', '蓝灰', '藏蓝', '鼠尾草绿', '墨绿', '芥末黄', '橘色', '砖红', '酒红'],
    velvet: ['浅灰', '灰褐', '卡其', '咖啡', '湖蓝', '鼠尾草绿', '墨绿', '藕粉', '玫红'],
    milk: ['象牙白', '浅灰', '卡其', '柠檬黄', '橘色', '浅粉', '玫红', '正红', '草绿', '湖蓝', '雾蓝', '藏蓝'],
    leather: ['奶白', '米灰', '灰褐', '卡其', '浅蓝灰']
  };



  var FIN = {
    tops: [['travW', '白洞石'], ['travR', '红洞石'], ['travG', '灰洞石'], ['fendi', '白奢石（芬迪白）'], ['luxBlack', '黑奢石（带纹）'], ['luxBrown', '棕奢石']],
    fabrics: [['tweed', '混色雪尼尔'], ['slub', '竹节麻'], ['fabric', '棉麻'], ['hound', '千鸟格雪尼尔'], ['stripe', '条纹圈纱'], ['boucle', '圈绒'], ['velvet', '绒布'], ['milk', '牛奶绒'], ['leather', '皮革']],
    colors: Object.keys(CN).map(function (n) { return [CN[n], n]; }),
    palette: function (fab) { return (PAL[fab] || PAL.fabric).map(function (n) { return [CN[n], n]; }); },
    woods: [['walnut', '胡桃木'], ['oak', '橡木'], ['oakH', '浅橡木'], ['ash', '白蜡木'], ['ebony', '乌木']],
    stones: [['calacatta', '雅士白'], ['arabesc', '灰云纹'], ['viola', '紫罗红'], ['crema', '米黄'], ['trav', '洞石'], ['emper', '深啡网'], ['nero', '黑金'], ['panda', '熊猫白']],
    // 一块材质属于哪一类：soft＝面料或皮革，wood＝木，stone＝石
    kind: function (m) { var k = m && m.userData && m.userData.mk; if (!k) return null; if (/^(bo|tw|fa|vel|le|leD|mv|sb|hd|sp)[0-9]/.test(k)) return 'soft'; if (/^(walnut|oak|ebony|ash)/.test(k)) return 'wood'; if (/^(calacatta|arabesc|viola|crema|tr|emper|nero|panda|breccia|travW|travR|travG|fendi|luxBlack|luxBrown|patagonia|patagoniaL)$|^pst-/.test(k)) return 'stone'; return null; },
    fabOf: function (m) { var k = (m.userData.mk || ''); return /^bo/.test(k) ? 'boucle' : /^tw/.test(k) ? 'tweed' : /^vel/.test(k) ? 'velvet' : /^le/.test(k) ? 'leather' : /^mv/.test(k) ? 'milk' : /^sb/.test(k) ? 'slub' : /^hd/.test(k) ? 'hound' : /^sp/.test(k) ? 'stripe' : 'fabric'; },
    woodOf: function (m) { var k = m.userData.mk || ''; return /^walnut/.test(k) ? 'walnut' : k === 'oakH' || k === 'oakL' ? 'oakH' : /^oak/.test(k) ? 'oak' : k; },
    stoneOf: function (m) { var k = m.userData.mk || ''; return k === 'tr' ? 'trav' : k; },
    make: function (kind, name, hex, like) { // like：被替换的那块材质，双面的照样做成双面
      var m = kind === 'soft' ? M[name](hex) : M[name](); if (like && like.side !== m.side) { var ck = (m.userData.mk || name) + '|s' + like.side; m = matC[ck] || (matC[ck] = (function () { var c = m.clone(); c.side = like.side; c.userData = { mk: m.userData.mk, hex: m.userData.hex, dt: m.userData.dt }; if (m.onBeforeCompile) { c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; } return c; })()); } return m; }
  };
  root.HBT_MAT = { fin: FIN, init: function () { T = root.THREE; ['tex/grain-leather.webp', 'tex/leather-n.jpg', 'tex/grain-weave.webp', 'tex/weave-n.jpg', 'tex/grain-wool.webp', 'tex/wool-n.jpg'].forEach(function (u) { imgTex(u, 1, /-n\./.test(u)); }); }, tile: function () { return tileTex(); }, deck: function () { return deckTex(); }, M: M, box: box, cyl: cyl, rbox: rbox, add: add, noise: function () { return noiseTex(); }, walnut: function () { return M.walnut(); } };
})(typeof window !== 'undefined' ? window : globalThis);
