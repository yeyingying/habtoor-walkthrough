// 窗外的迪拜：按 Al Habtoor City 的实际位置和现场照片搭的城市
// 位置依据：谢赫扎耶德路（SZR）旁、迪拜水运河岸边。现场照片显示：大窗朝西北，脚下就是运河，
// 对岸是沙地和成排的别墅，一直铺到海边；东北方向是酒店楼和沿 SZR 往世贸方向的天际线；东南方向隔着 SZR 是立交和未开发的沙地。
// 坐标：X 朝东，Z 朝南，原点是本楼；(t, n) 是沿 SZR 朝东北的距离 / 朝海一侧的距离，单位米。
(function (root) {
  'use strict';
  var NW = [-0.70711, -0.70711], RD = [0.70711, -0.70711], COAST = 2300, GY = -190, SZR = -170;
  // 运河：从 Business Bay 过来，在本楼东北侧穿过 SZR，贴着本楼西北侧绕过去，再一路弯向海口
  var CANAL = [[1100, -2500], [700, -1300], [440, -520], [335, -170], [330, 50], [255, 185], [60, 232], [-180, 250], [-390, 400], [-470, 780], [-390, 1250], [-300, 1750], [-320, 2300], [-330, 2700]];
  var PARK = { t: -760, n: 215, ht: 380, hn: 300 }, BK = { t: 1900, n: -1000 };
  var LAND = [[[-250, 2290], [-205, 2520], [-20, 2690], [290, 2730], [520, 2610], [610, 2430], [565, 2290]], [[-420, 2290], [-455, 2470], [-405, 2480], [-385, 2290]]]; // 海口两侧的填海地
  function W(t, n) { return [RD[0] * t + NW[0] * n, RD[1] * t + NW[1] * n]; }
  function rng(s) { s = (s % 2147483646) + 1; return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
  function hash(i, j) { return (((i + 4096) * 73856093) ^ ((j + 4096) * 19349663)) >>> 0; }
  function distCanal(t, n) {
    var best = 1e9; for (var i = 0; i < CANAL.length - 1; i++) { var a = CANAL[i], b = CANAL[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], u = Math.max(0, Math.min(1, ((t - a[0]) * dx + (n - a[1]) * dy) / (dx * dx + dy * dy))), d = Math.hypot(t - a[0] - dx * u, n - a[1] - dy * u); if (d < best) best = d; } return best;
  }
  function zone(t, n) {
    if (n > COAST - 50) return 'sea'; var dc = distCanal(t, n); if (dc < 88) return 'canal'; if (n > SZR - 58 && n < SZR + 52) return 'szr';
    if (Math.abs(t - PARK.t) < PARK.ht && Math.abs(n - PARK.n) < PARK.hn) return 'park'; if (t > -100 && t < 400 && n >= SZR + 52 && n < 150) return 'site';
    if (n >= SZR + 52) return dc < 185 && n < 1900 ? 'bank' : 'jum'; if (n < -1700) return 'desert'; if (Math.abs(t) < 650 && n > -1500) return 'lots'; return t < 0 ? 'quoz' : 'bb';
  }

  // 靠海一侧一个街区里的房子：地面贴图和立体的小楼都从这里取，位置才对得上
  var ROOF_J = ['#f6f3ec', '#efe9dc', '#e9e0cf', '#f8f5ef', '#e2d8c6', '#cf9d7c', '#dad6cf', '#efe2cb'], ROOF_Q = ['#e4e2dc', '#cfd4d8', '#c2ccd4', '#ece7db', '#b4babd', '#dcd3c1'];
  function blockJ(i, j) {
    var t0 = i * 120, n0 = SZR + 52 + j * 76, r = rng(hash(i, j)), compound = n0 < 900 && Math.abs(t0) < 900, big = !compound && r() > 0.86, o = { t0: t0, n0: n0, big: big, items: [] }, k;
    if (big) { o.bigCol = ROOF_Q[Math.floor(r() * 6)]; o.bigH = 9 + r() * 6; return o; }
    for (k = 0; k < 8; k++) {
      var px = t0 + 7 + (k % 4) * 27, py = n0 + 7 + Math.floor(k / 4) * 32, w = compound ? 21 : 13 + r() * 6, h = compound ? 13 : 12 + r() * 6;
      o.items.push({ px: px, py: py, w: w, h: h, x: compound ? px + 2 : px + r() * (25 - w), y: compound ? py + 8 : py + r() * (29 - h), col: compound ? (k % 2 ? '#dcbb97' : '#eedfc6') : ROOF_J[Math.floor(r() * ROOF_J.length)], pool: !compound && r() > 0.72, lit: r(), pu: r(), pv: r(), tg: r() > 0.5, tx: r(), ty: r(), tr: r(), ht: (compound ? 7.5 : 6 + r() * 4) });
    }
    return o;
  }

  // ---------- 地面：同一套画法画两张，一张铺到天边，一张只画脚下，近处才不糊 ----------
  // 一张灰度噪点，压在地面贴图上：大片平涂的沙地、草地、水面有了深浅，不再像一块块色卡
  var NZ = null;
  function noiseCv() { if (NZ) return NZ; NZ = document.createElement('canvas'); NZ.width = NZ.height = 256; var g = NZ.getContext('2d'), d = g.createImageData(256, 256), r = rng(4242), i, v; for (i = 0; i < 65536; i++) { v = 196 + Math.floor(r() * 60); d.data[i * 4] = v; d.data[i * 4 + 1] = v - 2; d.data[i * 4 + 2] = v - 5; d.data[i * 4 + 3] = 255; } g.putImageData(d, 0, 0); return NZ; }
  function paint(size, metres, mode, fade) {
    var cv = document.createElement('canvas'); cv.width = cv.height = size; var g = cv.getContext('2d'), s = size / metres, half = metres / 2, R = half * 1.45, em = mode === 'emis', fine = s > 0.45, coarse = s < 0.03;
    var C = function (day, night) { return em ? night : day; }, rect = function (c, t, n, w, h) { g.fillStyle = c; g.fillRect(t, n, w, h); };
    g.fillStyle = mode === 'spec' ? '#000' : C('#d3c2a2', '#000'); g.fillRect(0, 0, size, size);
    g.setTransform(s, 0, 0, s, size / 2, size / 2); g.transform(RD[0], RD[1], NW[0], NW[1], 0, 0); // 之后都按 (t, n) 画
    var canalPath = function () { g.beginPath(); g.moveTo(CANAL[0][0], CANAL[0][1]); for (var i = 1; i < CANAL.length - 1; i++) { var a = CANAL[i], b = CANAL[i + 1]; g.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); } g.lineTo(CANAL[CANAL.length - 1][0], CANAL[CANAL.length - 1][1]); g.lineCap = 'butt'; g.lineJoin = 'round'; };
    var poly = function (pts, c) { g.fillStyle = c; g.beginPath(); pts.forEach(function (p, i) { if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); }); g.closePath(); g.fill(); };
    var seen = function (t, n, m) { var p = W(t, n); return Math.abs(p[0]) < half + m && Math.abs(p[1]) < half + m; };
    if (mode === 'spec') { rect('#fff', -R, COAST, 2 * R, R); LAND.forEach(function (l) { poly(l, '#000'); }); g.fillStyle = '#000'; g.beginPath(); g.ellipse(900, 3080, 380, 120, 0.25, 0, 6.3); g.fill(); canalPath(); g.strokeStyle = '#fff'; g.lineWidth = 92; g.stroke(); return cv; }
    // 分区底色：街道颜色先铺满，地块再压上去，露出来的就是路网
    rect(C('#b9b2a6', '#3a2410'), -R, SZR + 52, 2 * R, COAST - 40 - SZR - 52); rect(C('#8f8a84', '#3c2612'), -R, -1700, 2 * R, 1700 + SZR - 55); rect(C('#d8c8a8', '#000'), -R, -R, 2 * R, R - 1700);
    var roofJ = ROOF_J, roofB = ['#d8d0c4', '#c9c5bd', '#b9bcc0', '#e2dbcf', '#cdbfa9'], roofQ = ROOF_Q;
    var i, j, t0, n0, r, k, z;
    for (j = 0; !coarse && SZR + 52 + j * 76 < COAST - 60; j++) for (i = Math.floor(-R / 120); i * 120 < R; i++) { // 靠海一侧：Jumeirah / Al Wasl 低层别墅
      t0 = i * 120; n0 = SZR + 52 + j * 76; if (!seen(t0 + 60, n0 + 38, 90)) continue; z = zone(t0 + 60, n0 + 38); if (z !== 'jum') continue; var B = blockJ(i, j);
      rect(C('#ddd3c2', '#000'), t0 + 5, n0 + 5, 110, 66);
      if (B.big) { if (em) rect('#b9803f', t0 + 30, n0 + 20, 8, 8); else { rect('rgba(70,52,38,0.42)', t0 + 19, n0 + 12, 82, 46); rect(B.bigCol, t0 + 14, n0 + 14, 82, 46); rect('#7f9462', t0 + 100, n0 + 12, 8, 50); } continue; }
      B.items.forEach(function (v) {
        if (em) { if (v.lit > 0.45) rect(v.lit > 0.8 ? '#ffe0a8' : '#d89a52', v.x + v.w / 2 - 2.5, v.y + v.h / 2 - 2.5, fine ? 3.5 : 6, fine ? 3.5 : 6); return; }
        rect('rgba(70,52,38,0.42)', v.x + 4.6, v.y - 1.9, v.w, v.h); rect(v.col, v.x, v.y, v.w, v.h);
        if (fine && v.pool) rect('#63b9c7', v.px + v.pu * 14, v.py + 22 + v.pv * 4, 7, 3.6);
        g.fillStyle = v.tg ? '#6f7f52' : '#86925f'; g.beginPath(); g.arc(v.px + v.tx * 25, v.py + v.ty * 30, 2.2 + v.tr * 2.6, 0, 6.3); g.fill();
      });
    }
    for (j = Math.floor(-1700 / 110); !coarse && j * 110 < SZR - 160; j++) for (i = Math.floor(-R / 150); i * 150 < R; i++) { // 内陆一侧：Business Bay 塔楼裙房 / Al Quoz 厂房
      t0 = i * 150; n0 = j * 110; if (!seen(t0 + 75, n0 + 55, 110)) continue; z = zone(t0 + 75, n0 + 55); if (z !== 'bb' && z !== 'quoz') continue; r = rng(hash(i + 900, j));
      rect(C(z === 'bb' ? '#bdb1a1' : '#c4b8a4', '#000'), t0 + 8, n0 + 8, 134, 94);
      for (k = 0; k < (z === 'bb' ? 2 : 4); k++) {
        var bw = z === 'bb' ? 50 + r() * 14 : 52 + r() * 10, bh = z === 'bb' ? 56 + r() * 26 : 32 + r() * 8, bx = t0 + 12 + (z === 'bb' ? k * 66 : (k % 2) * 66), by = n0 + 12 + (z === 'bb' ? r() * 8 : Math.floor(k / 2) * 46);
        if (em) { if (r() > 0.4) rect('#b9803f', bx + bw * r(), by + bh * r(), fine ? 4 : 7, fine ? 4 : 7); continue; }
        rect('rgba(60,46,36,0.4)', bx + 7, by - 3, bw, bh); rect((z === 'bb' ? roofB : roofQ)[Math.floor(r() * 5)], bx, by, bw, bh);
        if (fine) { if (z === 'quoz') rect('rgba(255,255,255,0.3)', bx, by + bh / 2 - 0.5, bw, 1); else { rect('rgba(120,130,135,0.5)', bx + 6, by + 6, 8, 8); rect('#7f9462', bx + bw - 16, by + bh - 12, 12, 8); } }
      }
    }
    // SZR 对面还没开发的沙地：几条路、几个沙圈
    rect(C('#d6c6a4', '#000'), -650, -1500, 1300, 1500 + SZR - 58);
    if (!em) { g.strokeStyle = '#c3ae88'; g.lineWidth = 16; [[-250, -640, 150, 70, 0.5], [230, -900, 190, 80, -0.3], [-60, -1180, 130, 60, 0.2]].forEach(function (e) { g.beginPath(); g.ellipse(e[0], e[1], e[2], e[3], e[4], 0, 6.3); g.stroke(); }); r = rng(9); for (k = 0; k < 50; k++) { g.fillStyle = '#8a9a66'; g.beginPath(); g.arc(-600 + r() * 1200, -1450 + r() * 1150, 3 + r() * 6, 0, 6.3); g.fill(); } }
    // Safa 公园
    var pk = PARK; g.fillStyle = C('#7f9462', '#05080a'); g.beginPath(); g.moveTo(pk.t - pk.ht + 80, pk.n - pk.hn); g.arcTo(pk.t + pk.ht, pk.n - pk.hn, pk.t + pk.ht, pk.n + pk.hn, 110); g.arcTo(pk.t + pk.ht, pk.n + pk.hn, pk.t - pk.ht, pk.n + pk.hn, 110); g.arcTo(pk.t - pk.ht, pk.n + pk.hn, pk.t - pk.ht, pk.n - pk.hn, 110); g.arcTo(pk.t - pk.ht, pk.n - pk.hn, pk.t + pk.ht, pk.n - pk.hn, 110); g.fill();
    r = rng(77); if (!em) {
      g.strokeStyle = '#d9cfb8'; g.lineWidth = 4; g.beginPath(); g.ellipse(pk.t, pk.n, pk.ht - 70, pk.hn - 60, 0, 0, 6.3); g.stroke(); g.fillStyle = '#5aa3b0'; g.beginPath(); g.ellipse(pk.t + 120, pk.n - 30, 110, 46, 0.3, 0, 6.3); g.fill(); g.beginPath(); g.ellipse(pk.t - 190, pk.n + 80, 60, 30, -0.4, 0, 6.3); g.fill();
      for (k = 0; k < 520; k++) { var a = r() * 6.3, rr = Math.sqrt(r()); g.fillStyle = k % 3 ? '#5f7648' : '#6f8a55'; g.beginPath(); g.arc(pk.t + Math.cos(a) * rr * (pk.ht - 20), pk.n + Math.sin(a) * rr * (pk.hn - 20), 4 + r() * 5, 0, 6.3); g.fill(); }
    } else for (k = 0; k < 70; k++) rect('#8a6a3a', pk.t + (r() - 0.5) * 2 * (pk.ht - 60), pk.n + (r() - 0.5) * 2 * (pk.hn - 50), 5, 5);
    // 主干道
    var road = function (horiz, pos, w, a, b) { g.fillStyle = C('#6f6c68', '#b87434'); if (horiz) g.fillRect(a, pos - w / 2, b - a, w); else g.fillRect(pos - w / 2, a, w, b - a); if (!em && fine) { g.fillStyle = '#a39c90'; if (horiz) g.fillRect(a, pos - 0.7, b - a, 1.4); else g.fillRect(pos - 0.7, a, 1.4, b - a); } };
    [[1250, 26], [2085, 22], [-900, 30], [-2300, 56]].forEach(function (q) { road(true, q[0], q[1], -R, R); }); [-2500, -1190, 1000, 1900, 2900].forEach(function (t) { road(false, t, 22, -2300, COAST - 60); }); road(false, -70, 26, -1500, SZR);
    g.strokeStyle = C('#6f6c68', '#b87434'); g.lineWidth = 11; [[-150, SZR - 95], [10, SZR - 95]].forEach(function (c) { g.beginPath(); g.arc(c[0], c[1], 42, 0, 6.3); g.stroke(); }); // 立交匝道
    // 运河：两岸是还空着的沙地，然后是步道和水面
    canalPath(); g.strokeStyle = C('#e3d8c0', '#000'); g.lineWidth = 360; g.stroke(); g.strokeStyle = C('#e6dcc6', '#5a3c1a'); g.lineWidth = 122; g.stroke(); g.strokeStyle = C('#34707c', '#03101a'); g.lineWidth = 94; g.stroke(); if (!em) { g.strokeStyle = 'rgba(120,168,180,0.32)'; g.lineWidth = 40; g.stroke(); }
    [[-385, 1250, 26], [-303, 2085, 22]].forEach(function (b) { rect(C('#b9b3a8', '#b87434'), b[0] - 70, b[1] - b[2] / 2, 140, b[2]); }); if (!em) { g.strokeStyle = '#f2efe8'; g.lineWidth = 4; [[-470, 820], [-330, 1560]].forEach(function (b) { g.beginPath(); g.moveTo(b[0] - 60, b[1] - 14); g.quadraticCurveTo(b[0], b[1] + 16, b[0] + 60, b[1] - 14); g.stroke(); }); }
    // Al Habtoor City 地块：铺装、花园、泳池、网球场
    rect(C('#d6cbb8', '#2a1c0e'), -100, SZR + 52, 500, 216);
    r = rng(311); if (!em) {
      [[-90, 70, 150, 60], [90, 95, 130, 40], [300, -100, 90, 60]].forEach(function (q) { rect('#8a9c68', q[0], q[1], q[2], q[3]); for (k = 0; k < 16; k++) { g.fillStyle = '#62794a'; g.beginPath(); g.arc(q[0] + r() * q[2], q[1] + r() * q[3], 3.5 + r() * 3, 0, 6.3); g.fill(); } });
      rect('#e6ddcc', -48, -42, 100, 84); rect('#efe8da', -40, 8, 60, 30); // 本楼裙房与泳池平台
      [[-34, 14, 44, 14], [120, 30, 60, 18], [250, 70, 50, 16]].forEach(function (q) { g.fillStyle = '#55b6c8'; g.beginPath(); g.ellipse(q[0] + q[2] / 2, q[1] + q[3] / 2, q[2] / 2, q[3] / 2, 0, 0, 6.3); g.fill(); });
      [[60, -105], [60, -70]].forEach(function (q) { rect('#3f7f8a', q[0], q[1], 36, 18); g.strokeStyle = '#eef2f0'; g.lineWidth = 0.6; g.strokeRect(q[0] + 3, q[1] + 3, 30, 12); });
    } else { [[-34, 14, 44, 14], [120, 30, 60, 18], [250, 70, 50, 16]].forEach(function (q) { g.fillStyle = '#2f8fa0'; g.beginPath(); g.ellipse(q[0] + q[2] / 2, q[1] + q[3] / 2, q[2] / 2, q[3] / 2, 0, 0, 6.3); g.fill(); }); for (k = 0; k < 60; k++) rect('#c98f4a', -95 + r() * 490, SZR + 56 + r() * 200, 3, 3); }
    // 谢赫扎耶德路：双向各六车道、辅路、地铁高架
    var z0 = SZR - 35; rect(C('#6b6864', '#8a5a2a'), -R, z0 - 22, 2 * R, 12); rect(C('#6b6864', '#8a5a2a'), -R, z0 + 81, 2 * R, 11); rect(C('#5a5754', '#c07a36'), -R, z0, 2 * R, 70);
    if (em) { rect('#ffe6b8', -R, z0 + 14, 2 * R, 9); rect('#ff7a48', -R, z0 + 47, 2 * R, 9); for (k = -40; k < 40; k++) rect('#ffd9a0', k * 110, z0 + 33, 6, 4); }
    else { rect('#a39c90', -R, z0 + 33, 2 * R, 4); if (fine) { g.fillStyle = 'rgba(235,230,220,0.4)'; [8, 15, 22, 48, 55, 62].forEach(function (n) { g.fillRect(-R, z0 + n, 2 * R, 0.5); }); r = rng(5); for (k = 0; k < 420; k++) { var ct = -half * 1.4 + r() * half * 2.8, cn = z0 + [4, 11, 18, 25, 44, 51, 58, 65][Math.floor(r() * 8)]; rect(['#f3f1ec', '#d9d6d0', '#2b2a2a', '#8a1f1f', '#c9c7c2', '#3d4652'][Math.floor(r() * 6)], ct, cn, 4.6, 2); } } }
    rect(C('#cfc8bb', '#33261a'), -R, z0 + 97, 2 * R, 7); for (k = -3; k < 5; k++) { g.fillStyle = C('#c9b27a', '#e0a850'); g.beginPath(); g.ellipse(k * 1150 + 640, z0 + 100.5, 46, 11, 0, 0, 6.3); g.fill(); }
    // 海滩、海、海口的填海地和离岸岛
    rect(C('#ecdfc0', '#1c150c'), -R, COAST - 45, 2 * R, 45);
    if (em) rect('#000', -R, COAST, 2 * R, R); else { var sg = g.createLinearGradient(0, COAST, 0, COAST + 1300); sg.addColorStop(0, '#93d2d2'); sg.addColorStop(0.08, '#5aa9c4'); sg.addColorStop(1, '#2f74a6'); g.fillStyle = sg; g.fillRect(-R, COAST, 2 * R, R); g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(-R, COAST - 1.5, 2 * R, 3); }
    LAND.forEach(function (l) { poly(l, C('#e9dcbc', '#1c150c')); }); g.fillStyle = C('#e9dcbc', '#1c150c'); g.beginPath(); g.ellipse(900, 3080, 380, 120, 0.25, 0, 6.3); g.fill();
    if (!em) { poly([[-150, 2330], [-110, 2500], [40, 2610], [260, 2640], [430, 2560], [500, 2420], [480, 2330]], '#d8caa6'); g.fillStyle = '#93a274'; g.beginPath(); g.ellipse(900, 3080, 300, 70, 0.25, 0, 6.3); g.fill(); r = rng(41); for (k = 0; k < 40; k++) rect(roofJ[Math.floor(r() * 5)], -80 + r() * 480, 2350 + r() * 230, 16, 12); g.fillStyle = 'rgba(233,220,188,0.75)'; g.fillRect(-1900, 4050, 1500, 26); g.fillRect(300, 4250, 1700, 22); }
    canalPath(); g.strokeStyle = C('#34707c', '#03101a'); g.lineWidth = 94; g.stroke(); if (!em) { g.strokeStyle = 'rgba(120,168,180,0.32)'; g.lineWidth = 40; g.stroke(); }
    if (mode === 'day') { g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'multiply'; [[1.6, 0.4], [9, 0.5], [41, 0.42]].forEach(function (q) { g.save(); g.scale(q[0], q[0]); g.globalAlpha = q[1]; g.fillStyle = g.createPattern(noiseCv(), 'repeat'); g.fillRect(0, 0, size / q[0] + 1, size / q[0] + 1); g.restore(); }); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }
    if (fade) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-in'; var rg = g.createRadialGradient(size / 2, size / 2, size * 0.34, size / 2, size / 2, size * 0.5); rg.addColorStop(0, 'rgba(0,0,0,1)'); rg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = rg; g.fillRect(0, 0, size, size); }
    return cv;
  }

  // ---------- 立面贴图：一张 24 m × 26 m 的单元（6 开间 × 8 层），按楼的尺寸重复 ----------
  function facade(glass, emis) {
    var cv = document.createElement('canvas'); cv.width = cv.height = 256; var g = cv.getContext('2d'), r = rng(glass ? 31 : 17), x, y;
    g.fillStyle = emis ? '#000' : glass ? '#dfe6ea' : '#f4f0e8'; g.fillRect(0, 0, 256, 256);
    for (y = 0; y < 8; y++) for (x = 0; x < 6; x++) {
      var px = x * 42.67, py = y * 32, lit = r() < (glass ? 0.22 : 0.3), v = r();
      if (emis) { if (lit) { g.fillStyle = v > 0.7 ? '#fff0c8' : v > 0.3 ? '#ffc878' : '#e89a48'; if (glass) g.fillRect(px + 2, py + 3, 39, 27); else g.fillRect(px + 11, py + 9, 21, 15); } continue; }
      if (glass) { g.fillStyle = 'rgb(' + Math.round(128 + v * 50) + ',' + Math.round(156 + v * 50) + ',' + Math.round(182 + v * 50) + ')'; g.fillRect(px + 1.5, py + 2.5, 40, 28); g.fillStyle = 'rgba(210,228,240,' + (0.1 + r() * 0.2) + ')'; g.fillRect(px + 1.5, py + 2.5, 40, 9); }
      else { g.fillStyle = 'rgb(' + Math.round(104 + v * 40) + ',' + Math.round(122 + v * 40) + ',' + Math.round(142 + v * 40) + ')'; g.fillRect(px + 11, py + 9, 21, 15); g.fillStyle = 'rgba(40,36,34,0.18)'; g.fillRect(px + 11, py + 24, 21, 1.5); if (r() > 0.6) { g.fillStyle = 'rgba(235,228,214,0.8)'; g.fillRect(px + 11, py + 9, 21, 4 + r() * 8); } }
    }
    return cv;
  }

  var fract = function (x) { return x - Math.floor(x); }, coarse = function () { try { return matchMedia('(pointer: coarse)').matches; } catch (e) { return false; } };
  function facadeFS(sh, gi) { sh.fragmentShader = 'varying vec4 vFa; varying vec4 vFs; float fh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float bx(float x, float a, float w) { float hw = w * 0.5 + 1e-4; return clamp((x - a) / hw * 0.5 + 0.5, 0.0, 1.0); }\n' + sh.fragmentShader.replace('#include <map_fragment>', `
        { vec3 wall = mix(vec3(dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15))), diffuseColor.rgb, 0.55); float g = float(GLS); wall *= mix(vec3(0.62, 0.55, 0.46), vec3(0.86, 0.78, 0.68), vFs.x);
          if (vFa.z > 0.5) { float n = fh(floor(vFa.xy / 3.5) + vFs.xy * 91.0), e = fh(floor(vFa.xy / 7.0) + vFs.zw * 57.0); diffuseColor.rgb = mix(vec3(0.42, 0.39, 0.35), wall, 0.4) * (0.72 + 0.35 * n) * (e > 0.8 ? 0.62 : 1.0); }
          else { float bay = mix(2.8, 5.2, vFs.y), fl = 3.4; vec2 c = vec2(vFa.x / bay + 40.0, vFa.y / fl), f = fract(c), id = floor(c), w = fwidth(c);
            float hw = mix(mix(0.22, 0.44, vFs.z), 0.47, g), hh = mix(mix(0.20, 0.32, vFs.w), 0.43, g); if (vFs.w > 0.72 && g < 0.5) hw = 0.5;
            float m = (bx(f.x, 0.5 - hw, w.x) - bx(f.x, 0.5 + hw, w.x)) * (bx(f.y, 0.5 - hh, w.y) - bx(f.y, 0.5 + hh, w.y)); m = mix(m, 4.0 * hw * hh, clamp(max(w.x, w.y) * 1.6 - 0.5, 0.0, 1.0));
            float r1 = mix(fh(id + vFs.xy * 37.0), 0.5, clamp(max(w.x, w.y) * 1.5, 0.0, 1.0)); vec3 gl = mix(vec3(0.045, 0.06, 0.075), vec3(0.20, 0.27, 0.33), r1 * r1) + vec3(0.05, 0.07, 0.09) * clamp(vFa.y / 160.0, 0.0, 1.0); if (r1 > 0.86 && g < 0.5) gl = wall * 0.55;
            float slab = bx(f.y, 0.90, w.y) * (1.0 - clamp(w.y * 2.0, 0.0, 1.0)); wall *= 1.0 - 0.28 * slab * step(0.45, vFs.x); wall *= 0.93 + 0.12 * fh(vec2(id.y, vFs.x * 20.0));
            diffuseColor.rgb = mix(wall, gl, m) * mix(0.55, 1.0, smoothstep(0.0, 9.0, vFa.y)); } }`.replace('GLS', gi ? '1' : '0')); }
  function build(T, lin) {
    var group = new T.Group(), city = new T.Group(); city.position.y = GY; group.add(city);
    var night = [], litBK = [], warm = lin(0xffd9a0), ambU = { value: 0.34 };
    // 城市是逆光看的，只靠半球光会黑成一片；这里给所有楼补一份天光
    var amb = function (mat, extra) { mat.onBeforeCompile = function (sh) { sh.uniforms.cityAmb = ambU; sh.fragmentShader = 'uniform float cityAmb;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * cityAmb;'); if (extra) extra(sh); }; return mat; };
    var tex = function (cv, rep) { var t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 8; if (rep) t.wrapS = t.wrapT = T.RepeatWrapping; return t; };
    // 地面
    var FAR = 9600, NEAR = 1700;
    var gm = new T.MeshPhongMaterial({ map: tex(paint(2048, FAR, 'day')), specularMap: tex(paint(512, FAR, 'spec')), specular: lin(0x8a8f96), shininess: 42, emissiveMap: tex(paint(1024, FAR, 'emis')), emissive: new T.Color(0xffffff), emissiveIntensity: 0 });
    var ground = new T.Mesh(new T.CircleGeometry(FAR / 2, 96), gm); ground.rotation.x = -Math.PI / 2; city.add(ground); night.push([gm, 0.95]);
    var OUT = 34000, om = new T.MeshLambertMaterial({ map: tex(paint(256, OUT, 'day')) }), outer = new T.Mesh(new T.RingGeometry(FAR / 2 - 2, OUT / 2, 96, 1), om); outer.rotation.x = -Math.PI / 2; city.add(outer);
    var nm = new T.MeshLambertMaterial({ map: tex(paint(2048, NEAR, 'day', true)), emissiveMap: tex(paint(1024, NEAR, 'emis', true)), emissive: new T.Color(0xffffff), emissiveIntensity: 0, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
    var nearG = new T.Mesh(new T.PlaneGeometry(NEAR, NEAR), nm); nearG.rotation.x = -Math.PI / 2; nearG.position.y = 0.6; nearG.renderOrder = 1; city.add(nearG); night.push([nm, 0.95]);

    // 楼群：两个实例化网格（石材立面 / 玻璃幕墙），窗格按每栋楼的尺寸重复
    var fac = [[tex(facade(false, false), 1), tex(facade(false, true), 1)], [tex(facade(true, false), 1), tex(facade(true, true), 1)]];
    var lists = [[], []], r = rng(20261127);
    var palM = [0xf1ece2, 0xe6dccb, 0xd9cdbc, 0xefe7da, 0xcfc8c0, 0xd8c8b0, 0xe9e2d6, 0xc9bfae], palG = [0x9fc0d4, 0x86aecb, 0xb9cfd9, 0x7fa3b4, 0xc7b79a, 0x9aa9b6, 0xa9c9c9, 0x6f8fa8, 0xd6dfe4];
    var put = function (t, n, w, h, d, glass, rot, c) { var p = W(t, n); lists[glass ? 1 : 0].push({ x: p[0], z: p[1], w: w, h: h, d: d, rot: Math.PI / 4 + (rot === undefined ? (r() - 0.5) * 0.25 : rot), c: c || (glass ? palG : palM)[Math.floor(r() * (glass ? palG.length : palM.length))] }); };
    var scatter = function (count, t0, t1, n0, n1, zones, f) { for (var i = 0, tries = 0; i < count && tries < count * 8; tries++) { var t = t0 + r() * (t1 - t0), n = n0 + r() * (n1 - n0); if (zones.indexOf(zone(t, n)) < 0) continue; if (f(t, n) !== false) i++; } };
    (function () { // 别墅：和地面贴图上的屋顶一一对应，只做离本楼 1.7 公里以内的
      for (var j = 0; SZR + 52 + j * 76 < 1900; j++) for (var i = -16; i < 17; i++) {
        var B = blockJ(i, j), ct = B.t0 + 60, cn = B.n0 + 38; if (Math.hypot(ct, cn) > 1700 || zone(ct, cn) !== 'jum') continue;
        if (B.big) { put(B.t0 + 55, B.n0 + 37, 82, B.bigH, 46, false, 0, parseInt(B.bigCol.slice(1), 16)); continue; }
        B.items.forEach(function (v) { put(v.x + v.w / 2, v.y + v.h / 2, v.w, v.ht, v.h, false, 0, parseInt(v.col.slice(1), 16)); });
      }
    })();
    scatter(70, -800, 60, 560, 2200, ['jum', 'bank'], function (t, n) { var d = distCanal(t, n); if (d < 100 || d > 230) return false; put(t, n, 34 + r() * 30, 18 + r() * 22, 20 + r() * 8, false, undefined, 0xf4f1ea); }); // 运河口两岸的白色多层
    scatter(150, -2400, 2600, 1190, 1320, ['jum'], function (t, n) { put(t, n, 22 + r() * 16, 14 + r() * 22, 16 + r() * 8, false); });                   // Al Wasl 路沿线多层
    scatter(80, 800, 1900, 150, 1000, ['jum'], function (t, n) { put(t, n, 30 + r() * 20, 18 + r() * 24, 22 + r() * 10, r() > 0.6); });                  // City Walk 一带
    scatter(60, -2600, 1500, SZR + 62, SZR + 130, ['jum'], function (t, n) { put(t, n, 50 + r() * 40, 9 + r() * 10, 30 + r() * 14, r() > 0.75, (r() - 0.5) * 0.06); }); // SZR 靠海一侧的展厅、商业
    var t; for (t = 520; t < 4400; t += 62 + r() * 30) put(t, SZR - 98 - r() * 26, 26 + r() * 12, 110 + r() * r() * 240, 26 + r() * 10, r() > 0.4, (r() - 0.5) * 0.1);   // SZR 内陆一侧的塔楼带
    for (t = 1500; t < 4400; t += 66 + r() * 34) put(t, SZR + 92 + r() * 26, 26 + r() * 12, 130 + r() * r() * 260, 26 + r() * 10, r() > 0.4, (r() - 0.5) * 0.1);      // 靠海一侧，往世贸方向才密起来
    scatter(250, 650, 2600, -1650, SZR - 140, ['bb'], function (t, n) { if (Math.hypot(t - BK.t, n - BK.n) < 200) return false; put(t, n, 24 + r() * 14, 70 + r() * r() * 220, 24 + r() * 12, r() > 0.5); }); // Business Bay
    scatter(26, 430, 1000, -720, SZR - 150, ['bb', 'lots'], function (t, n) { put(t, n, 28 + r() * 12, 150 + r() * 170, 26 + r() * 10, r() > 0.45); });       // 运河对岸最近的一排高楼
    scatter(80, BK.t - 560, BK.t + 560, BK.n - 560, BK.n + 560, ['bb'], function (t, n) { if (Math.hypot(t - BK.t, n - BK.n) < 150) return false; put(t, n, 26 + r() * 14, 150 + r() * 240, 26 + r() * 12, r() > 0.35); }); // Downtown
    scatter(260, -3400, -660, -1650, SZR - 140, ['quoz'], function (t, n) { put(t, n, 40 + r() * 34, 8 + r() * 8, 30 + r() * 20, false); });                // Al Quoz 厂房
    scatter(46, -4400, -3800, 1400, 2230, ['jum'], function (t, n) { put(t, n, 26 + r() * 10, 130 + r() * 190, 26 + r() * 10, r() > 0.3); });              // 远处 Marina 方向的楼群
    var m4 = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), col = new T.Color();
    lists.forEach(function (L, gi) {
      var mat = new T.MeshLambertMaterial({ color: 0xffffff, map: fac[gi][0], emissiveMap: fac[gi][1], emissive: warm, emissiveIntensity: 0 });
      amb(mat, function (sh) { sh.vertexShader = 'varying vec4 vFa; varying vec4 vFs;\n' + sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n#ifdef USE_INSTANCING\n vec3 isc = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));\n float wide = abs(normal.x) > 0.5 ? isc.z : isc.x;\n vUv = abs(normal.y) > 0.5 ? vec2(0.004) : vec2(uv.x * max(1.0, floor(wide / 4.0 + 0.5)) / 6.0, uv.y * max(1.0, floor(isc.y / 3.25 + 0.5)) / 8.0);\n vec3 ip = instanceMatrix[3].xyz; vFs = fract(sin(vec4(dot(ip.xz, vec2(12.98, 78.23)), dot(ip.xz, vec2(39.34, 11.13)), dot(ip.xz, vec2(73.15, 52.23)), dot(ip.xz, vec2(27.61, 94.67)))) * 43758.5453); vFa = vec4((uv.x - 0.5) * wide, position.y * isc.y + isc.y * 0.5, abs(normal.y) > 0.5 ? 1.0 : 0.0, isc.y); if (vFa.z > 0.5) vFa.xy = position.xz * isc.xz;\n#endif');
        // 立面在着色器里现算：每栋楼的开间、窗宽、窗高、横带都不一样，玻璃深浅逐窗变化，远了自动糊成平均色，不再是一片白格子
        facadeFS(sh, gi); });
      mat.customProgramCacheKey = function () { return 'fc' + gi; };
      var im = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), mat, L.length);
      L.forEach(function (b, i) { q.setFromAxisAngle(up, b.rot); m4.compose(new T.Vector3(b.x, b.h / 2, b.z), q, new T.Vector3(b.w, b.h, b.d)); im.setMatrixAt(i, m4); col.setHex(b.c).convertSRGBToLinear(); im.setColorAt(i, col); });
      im.frustumCulled = false; city.add(im); night.push([mat, gi ? 0.9 : 0.75]);
    });

    // 树：别墅院子、运河边、路边。远看是一团团深绿，城市立刻不像沙盘
    (function () { var tr = [], n = coarse() ? 1200 : 6500, i, k = 0; for (i = 0; i < n * 6 && tr.length < n; i++) { var a = r() * 6.283, d = 120 + Math.pow(r(), 0.7) * 1700, tt = Math.cos(a) * d, nn = Math.sin(a) * d, zz = zone(tt, nn); if (zz !== 'jum' && zz !== 'bank' && !(zz === 'lots' && r() < 0.15) && !(zz === 'quoz' && r() < 0.08)) continue; if (distCanal(tt, nn) < 62) continue; if (fract(tt * 0.013) > 0.7 && r() < 0.6) continue; var cl = 1 + Math.floor(r() * 3), c2; for (c2 = 0; c2 < cl; c2++) tr.push([tt + (r() - 0.5) * 9, nn + (r() - 0.5) * 9, 1.5 + r() * 2.3]); }
      var g = new T.IcosahedronGeometry(1, 1), gp = g.attributes.position; for (i = 0; i < gp.count; i++) { var s1 = 0.72 + 0.5 * fract(Math.sin(gp.getX(i) * 12.9 + gp.getY(i) * 78.2 + gp.getZ(i) * 37.7) * 4375.5); gp.setXYZ(i, gp.getX(i) * s1, gp.getY(i) * s1, gp.getZ(i) * s1); } g.computeVertexNormals(); var mat = amb(new T.MeshLambertMaterial({ color: 0xffffff })), im = new T.InstancedMesh(g, mat, tr.length); tr.forEach(function (b, i) { var p = W(b[0], b[1]); q.setFromAxisAngle(up, b[2] * 7); m4.compose(new T.Vector3(p[0], b[2] * 0.75, p[1]), q, new T.Vector3(b[2], b[2] * (0.75 + (i % 5) * 0.1), b[2])); im.setMatrixAt(i, m4); col.setHex([0x4a5a34, 0x3f4f2e, 0x5b6840, 0x66704a, 0x47553a][i % 5]).convertSRGBToLinear(); im.setColorAt(i, col); }); im.frustumCulled = false; city.add(im); })();

    // 单体建筑
    var single = function (geo, glass, tint, fl, bays) { var a = fac[glass ? 1 : 0][0].clone(), b = fac[glass ? 1 : 0][1].clone(); a.needsUpdate = b.needsUpdate = true; a.repeat.set(bays / 6, fl / 8); b.repeat.set(bays / 6, fl / 8); var mat = new T.MeshLambertMaterial({ color: lin(tint), map: a, emissiveMap: b, emissive: warm, emissiveIntensity: 0 }), sd = [fract(tint * 0.137), 0.25 + 0.5 * fract(tint * 0.311), 0.3 + 0.5 * fract(tint * 0.717), 0.2 + 0.5 * fract(tint * 0.537)].map(function (x) { return x.toFixed(4); }).join();
      amb(mat, function (sh) { sh.vertexShader = 'varying vec4 vFa; varying vec4 vFs;\n' + sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n vFs = vec4(' + sd + '); vFa = vec4(dot(position.xz, abs(normal.x) > 0.5 ? vec2(0.0, 1.0) : vec2(1.0, 0.0)), position.y, abs(normal.y) > 0.5 ? 1.0 : 0.0, 100.0); if (vFa.z > 0.5) vFa.xy = position.xz;'); facadeFS(sh, glass ? 1 : 0); }); var ck = 'sg' + sd + (glass ? 1 : 0); mat.customProgramCacheKey = function () { return ck; }; night.push([mat, 0.85]); return new T.Mesh(geo, mat); };
    var pm = {}, plain = function (c) { return pm[c] || (pm[c] = amb(new T.MeshLambertMaterial({ color: lin(c) }))); };
    var at = function (o, t, n, y, rot) { var p = W(t, n); o.position.set(p[0], y || 0, p[1]); o.rotation.y = Math.PI / 4 + (rot || 0); city.add(o); return o; };
    var tower = function (t, n, w, h, d, glass, tint, rot, y) { var g = new T.BoxGeometry(w, h, d); g.translate(0, h / 2, 0); var m = single(g, glass, tint, Math.round(h / 3.25), Math.round(w / 4)); return at(m, t, n, y || 0, rot); };
    var boxAt = function (t, n, y, w, h, d, c, rot) { return at(new T.Mesh(new T.BoxGeometry(w, h, d), plain(c)), t, n, y + h / 2, rot); };
    // Al Habtoor City 的酒店（本楼东北侧）：米色古典立面，屋顶有穹顶和角楼；朝本楼这面是一段矮一些的拱顶楼体
    [[175, -8, 186, 74], [300, 22, 170, 66]].forEach(function (h) {
      var t0 = h[0], n0 = h[1], H = h[2], Wd = h[3];
      tower(t0, n0, Wd, H, 30, false, 0xf0dfbd, Math.PI / 2); boxAt(t0, n0, H, Wd + 3, 3, 33, 0xe2cfa6, Math.PI / 2); boxAt(t0, n0, 0, Wd + 26, 26, 60, 0xe8d9bb, Math.PI / 2);
      [-1, 0, 1].forEach(function (k) { var d = new T.Mesh(new T.SphereGeometry(k ? 7 : 10, 20, 10, 0, 6.3, 0, 1.57), plain(0xd8bf86)); at(d, t0, n0 + k * (Wd / 2 - 9), H + 3 + (k ? 5 : 8)); boxAt(t0, n0 + k * (Wd / 2 - 9), H + 3, k ? 13 : 18, k ? 5 : 8, k ? 13 : 18, 0xecdcb9, Math.PI / 2); var s = new T.Mesh(new T.CylinderGeometry(0.2, 0.5, 7, 6), plain(0xd8bf86)); at(s, t0, n0 + k * (Wd / 2 - 9), H + 3 + (k ? 15 : 21)); });
      var front = t0 - 27; tower(front, n0, Wd * 0.52, H * 0.62, 24, true, 0x8fa9b8, Math.PI / 2); var arch = new T.Mesh(new T.CylinderGeometry(Wd * 0.26, Wd * 0.26, 24, 24, 1, false, 0, Math.PI), plain(0xe6d5b0)); arch.rotation.z = Math.PI / 2; var ag = new T.Group(); ag.add(arch); at(ag, front, n0, H * 0.62, 0); ag.scale.y = 0.45;
    });
    // 酒店朝本楼这面的大屏：深色屏幕、蓝色边框、红色 V 字（实景里 23 户型阳台正对着它）
    (function () { var c = document.createElement('canvas'); c.width = 256; c.height = 224; var g = c.getContext('2d'); g.fillStyle = '#39424a'; g.fillRect(0, 0, 256, 224); g.strokeStyle = '#cdbf9f'; g.lineWidth = 8; g.strokeRect(5, 5, 246, 214);
      g.lineJoin = 'miter'; g.strokeStyle = '#ffffff'; g.lineWidth = 26; g.beginPath(); g.moveTo(78, 62); g.lineTo(128, 168); g.lineTo(178, 62); g.stroke();
      var tx = new T.CanvasTexture(c); tx.encoding = T.sRGBEncoding; var m = new T.Mesh(new T.PlaneGeometry(30, 26), new T.MeshBasicMaterial({ map: tx, fog: false })); at(m, 175 - 15.8, -8, 150); m.rotation.y = -Math.PI / 4; })();
    // 三栋住宅塔楼：竖向线条的米色高楼，顶部逐级收进
    [[120, -90, 300], [215, -98, 300], [310, -92, 216]].forEach(function (h) {
      tower(h[0], h[1], 46, h[2] * 0.8, 32, false, 0xd9cdb8, 0); tower(h[0], h[1], 34, h[2] * 0.12, 24, false, 0xd9cdb8, 0, h[2] * 0.8); tower(h[0], h[1], 22, h[2] * 0.08, 16, false, 0xd9cdb8, 0, h[2] * 0.92);
      [-1, 1].forEach(function (k) { boxAt(h[0] + k * 20, h[1], 0, 5, h[2] * 0.86, 34, 0xc9bca6, 0); }); var sp = new T.Mesh(new T.CylinderGeometry(0.4, 1.6, 26, 6), plain(0xbfb4a0)); at(sp, h[0], h[1], h[2] + 13);
    });
    // 哈利法塔：Y 形平面，三翼螺旋式逐级收进，顶上是塔尖
    (function () {
      var segs = [], H = 600, n = 30, i, k;
      for (i = 0; i < n; i++) for (k = 0; k < 3; k++) { var y0 = i * H / n, hh = y0 + k * 9, len = 76 * Math.pow(Math.max(0, 1 - hh / 640), 0.85) + 4; if (len < 9) continue; segs.push({ a: k * 2.094 + 0.4, len: len, w: 23 - 12 * y0 / H, y: y0, h: H / n + 0.5 }); }
      var mat = new T.MeshLambertMaterial({ color: lin(0xcdd9e2), emissive: lin(0xa9c1e6), emissiveIntensity: 0 }), im = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), mat, segs.length), g = new T.Group();
      segs.forEach(function (s, j) { q.setFromAxisAngle(up, s.a); m4.compose(new T.Vector3(Math.cos(s.a) * s.len / 2, s.y + s.h / 2, -Math.sin(s.a) * s.len / 2), q, new T.Vector3(s.len, s.h, s.w)); im.setMatrixAt(j, m4); }); im.frustumCulled = false; g.add(im);
      var core = new T.Mesh(new T.CylinderGeometry(7, 15, 640, 6), mat); core.position.y = 320; g.add(core); var sp = new T.Mesh(new T.CylinderGeometry(0.5, 6.5, 190, 6), mat); sp.position.y = 640 + 95; g.add(sp);
      at(g, BK.t, BK.n, 0); litBK.push(mat);
    })();
    // 远处海岸线上的帆船酒店：只做一个帆形剪影
    (function () {
      var s = new T.Shape(); s.moveTo(0, 0); s.lineTo(34, 0); s.quadraticCurveTo(40, 70, 4, 118); s.lineTo(0, 118); s.closePath(); var g = new T.ExtrudeGeometry(s, { depth: 16, bevelEnabled: false }); g.translate(-17, 0, -8);
      var m = new T.Mesh(g, new T.MeshLambertMaterial({ color: lin(0xf4f6f8), emissive: lin(0x9fc0ff), emissiveIntensity: 0 })); at(m, -3400, COAST + 60, 0, Math.PI / 2); litBK.push(m.material);
    })();

    // 窗外按“室外曝光”压暗：屋里的曝光是按室内定的，直接照到阳光下的城市会整片发白、像积木；白天把城市整体压一档，晚上不动（灯光要亮）
    var expU = { value: 1 }, snU = { value: new T.Vector4(0, 1, 0, 0) }, hzU = { value: new T.Vector4(0.62, 0.74, 0.92, 0.00024) }, HZN = [0.075, 0.066, 0.095, 0.00022], HZS = [0.62, 0.34, 0.22, 0.00024], HZD = [0.64, 0.75, 0.92, 0.00023];
    city.traverse(function (o) {
      var ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
      ms.forEach(function (m) {
        if (m.userData.cx) return; m.userData.cx = 1; m.fog = false; var prev = m.onBeforeCompile, pk = m.customProgramCacheKey ? m.customProgramCacheKey() : '';
        m.onBeforeCompile = function (sh, r) { if (prev) prev(sh, r); sh.uniforms.cityExp = expU; sh.uniforms.cityHz = hzU; sh.uniforms.citySun = snU; sh.vertexShader = 'varying float vCyD; varying vec3 vCyP;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvCyD = length(mvPosition.xyz); vCyP = transpose(mat3(viewMatrix)) * mvPosition.xyz;');
          sh.fragmentShader = 'uniform float cityExp; uniform vec4 cityHz; uniform vec4 citySun; varying float vCyD; varying vec3 vCyP;\n' + sh.fragmentShader.replace('#include <tonemapping_fragment>', 'vec3 cyC = gl_FragColor.rgb * cityExp; float cyL = dot(cyC, vec3(0.3, 0.55, 0.15)); cyC = max(mix(vec3(cyL), cyC, 1.12), 0.0); float cyH = 1.0 - exp(-vCyD * cityHz.w), cyS = pow(max(dot(normalize(vCyP), citySun.xyz), 0.0), 6.0) * citySun.w; gl_FragColor.rgb = mix(cyC, cityHz.rgb * (1.0 + vec3(1.5, 0.75, 0.25) * cyS), cyH * 0.93);\n#include <tonemapping_fragment>'); };
        m.customProgramCacheKey = function () { return 'cx|' + pk + '|' + (prev ? String(prev) : ''); };
      });
    });
    return {
      group: group,
      // 现场照片对出来的朝向：两个户型的大窗（游戏里的 +z）都朝西北看海，23 户型的阳台（-x）朝东北看 SZR
      face: function (extra) { city.rotation.y = Math.PI * 0.75 + (extra || 0); },
      setSun: function (d, k) { snU.value.set(d.x, d.y, d.z, k); },
      setDay: function (v) { var k = 1 - Math.max(0, Math.min(1, (v - 0.1) / 0.24)); k = k * k * (3 - 2 * k); night.forEach(function (p) { p[0].emissiveIntensity = k * p[1] * 4.5; }); litBK.forEach(function (m) { m.emissiveIntensity = k * 0.55; }); var d = Math.max(0, Math.min(1, (v - 0.03) / 0.27)); d = d * d * (3 - 2 * d); ambU.value = 0.03 + 0.24 * d; expU.value = 1 - 0.38 * d; var q = Math.max(0, Math.min(1, (v - 0.36) / 0.36)); q = q * q * (3 - 2 * q); hzU.value.set.apply(hzU.value, HZN.map(function (a, i) { var s = a + (HZS[i] - a) * d; return s + (HZD[i] - s) * q; })); }
    };
  }
  root.HBT_WORLD = { build: build };
})(window);
