/* 漫游引擎：场景搭建、角色行走与碰撞、互动、选款与自由摆放。 */
((window.HBT_SOFT && HBT_SOFT.ready) || Promise.resolve()).then(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const fail = msg => { if (msg) $('failText').textContent = msg; $('fail').classList.add('on'); };
  if (!window.THREE) return fail();
  const T = THREE, PI = Math.PI, U = HBT_UNITS, CAT = HBT_CATALOG, MAT = HBT_MAT;
  (window.HBT_PERF = window.HBT_PERF || {}).e0 = performance.now();
  MAT.init(); const BK = window.HBT_BAKE || {};
  const canvas = $('view');
  let renderer;
  try { renderer = new T.WebGLRenderer({ canvas, antialias: true }); } catch (e) { return fail('这个浏览器没有开启 WebGL，换用 Chrome、Edge 或 Safari 打开。'); }
  const coarse = window.matchMedia && matchMedia('(pointer: coarse)').matches;
  const dpr0 = window.devicePixelRatio || 1, prAuto = Math.min(dpr0, coarse ? 1.75 : 2), prFloor = Math.min(prAuto, 1.5);
  renderer.setPixelRatio(prAuto);
  renderer.outputEncoding = T.sRGBEncoding;
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.84;
  renderer.domElement.style.filter = 'contrast(1.1) saturate(1.0)'; // 画面整体偏灰偏平，出图后再提一点对比和饱和
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
  if (BK.install && !/[?&]nobake/.test(location.search)) BK.install(renderer.capabilities.isWebGL2, !coarse); if (BK.ok) { BK.need((/23/.test(location.hash) ? 'u23' : 'u18') + '-0'); BK.tone(); renderer.toneMapping = T.CustomToneMapping; }
  const reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  const lin = c => new T.Color(c).convertSRGBToLinear(); // r128 不会自动把十六进制色转成线性
  const scene = new T.Scene();
  scene.background = lin(0xecd8bc);
  scene.fog = new T.FogExp2(lin(0xe9c8a4), 0.0003);
  const camera = new T.PerspectiveCamera(62, 1, 0.08, 17500);

  // ---------- 环境光照 ----------
  (function env() {
    const s = new T.Scene(), geo = new T.SphereGeometry(50, 32, 16), col = [], p = geo.attributes.position;
    const top = lin(0xf6e2c8).multiplyScalar(0.4), mid = lin(0xffdcb4).multiplyScalar(0.5), bot = lin(0xc9a888).multiplyScalar(0.36), c = new T.Color();
    for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 50; if (y > 0) c.copy(mid).lerp(top, Math.min(1, y * 2)); else c.copy(mid).lerp(bot, Math.min(1, -y * 2)); col.push(c.r, c.g, c.b); }
    geo.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    s.add(new T.Mesh(geo, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide })));
    const win = new T.Mesh(new T.PlaneGeometry(50, 24), new T.MeshBasicMaterial({ color: 0xffffff })); win.position.set(0, 6, -40); win.scale.set(0.6, 0.6, 1); s.add(win);
    const pm = new T.PMREMGenerator(renderer); scene.environment = pm.fromScene(s, 0.04).texture; pm.dispose();
  })();
  const hemi = new T.HemisphereLight(lin(0xffe8cc), lin(0xd6c5ae), 0.3); scene.add(hemi);
  // 室内顶光：垂直向下、带柔和阴影，让每件家具都“落地”
  const topL = new T.DirectionalLight(lin(0xffe9d0), 0.95); topL.castShadow = true; topL.shadow.mapSize.set(coarse ? 1024 : 2048, coarse ? 1024 : 2048); topL.shadow.bias = -0.0006; topL.shadow.normalBias = 0.02; topL.shadow.radius = 3;
  Object.assign(topL.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 0.02, far: 3.4 }); topL.shadow.camera.updateProjectionMatrix(); scene.add(topL); scene.add(topL.target);
  const sun = new T.DirectionalLight(lin(0xffc48a), 1.05); sun.castShadow = true;
  sun.shadow.mapSize.set(coarse ? 2048 : 4096, coarse ? 2048 : 4096); sun.shadow.bias = -0.00008; sun.shadow.normalBias = 0.014;
  Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 22, far: 58 });
  sun.shadow.camera.updateProjectionMatrix(); scene.add(sun); scene.add(sun.target);

  // ---------- 天空与城市 ----------
  const worldG = new T.Group(); scene.add(worldG); const cityT0 = performance.now(), CITY = HBT_WORLD.build(T, lin); window.HBT_PERF.city = performance.now() - cityT0; const bgSky = lin(0xecd8bc), bgStudio = lin(0xd8d0c4); let tableG = null;
  // 黄昏天空：按仰角渐变，带太阳和光晕；远处是低于视线的城市
  const skyU = { sunDir: { value: new T.Vector3(0.3, 0.42, 0.85).normalize() }, uDay: { value: 1 }, uFogC: { value: scene.fog.color } }; let dayV = 1, PANO = null; const sunWarm = new T.Color(0xffb06a).convertSRGBToLinear(), sunNoon = new T.Color(0xfff2de).convertSRGBToLinear(), hemiDay = new T.Color(0xffe8cc).convertSRGBToLinear(), hemiNight = new T.Color(0x8ea0c8).convertSRGBToLinear(), fogNight = new T.Color(0x0b0f1a).convertSRGBToLinear(), fogDusk = new T.Color(0xe9c8a4).convertSRGBToLinear(), fogNoon = new T.Color(0xcfdbe6).convertSRGBToLinear();
  (function world() {
    const sky = new T.Mesh(new T.SphereGeometry(16500, 48, 24), new T.ShaderMaterial({
      uniforms: skyU, side: T.BackSide, depthWrite: false, fog: false,
      vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform vec3 sunDir; uniform vec3 uFogC; uniform float uDay; varying vec3 vDir;
        float sh1(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float sn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(sh1(i), sh1(i + vec2(1.0, 0.0)), f.x), mix(sh1(i + vec2(0.0, 1.0)), sh1(i + vec2(1.0, 1.0)), f.x), f.y); }
        float fb(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++) { s += a * sn(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= 0.5; } return s; }
        vec3 ramp(float h, vec3 a, vec3 b, vec3 c, vec3 d2) { vec3 r = mix(a, b, smoothstep(0.0, 0.10, h)); r = mix(r, c, smoothstep(0.08, 0.32, h)); return mix(r, d2, smoothstep(0.28, 0.9, h)); }
        void main(){ vec3 d = normalize(vDir); float h = max(d.y, 0.0), sd = max(dot(d, normalize(sunDir)), 0.0);
          float noon = smoothstep(0.36, 0.72, uDay), up = smoothstep(0.03, 0.27, uDay);
          vec3 day = ramp(h, vec3(0.68, 0.79, 0.94), vec3(0.50, 0.66, 0.90), vec3(0.25, 0.45, 0.78), vec3(0.10, 0.24, 0.56));
          vec3 set = ramp(h, vec3(0.98, 0.42, 0.16), vec3(0.86, 0.44, 0.27), vec3(0.42, 0.34, 0.48), vec3(0.11, 0.17, 0.40));
          vec3 ngt = ramp(h, vec3(0.085, 0.075, 0.105), vec3(0.030, 0.045, 0.110), vec3(0.014, 0.026, 0.080), vec3(0.006, 0.012, 0.045));
          set = mix(set * vec3(0.55, 0.70, 1.05), set, 0.15 + 0.85 * pow(sd, 3.0));
          vec3 col = mix(mix(ngt, set, up), day, noon);
          // 云：高处一层薄卷云，低处零散的积云；日落时云底被照成橙粉色
          if (d.y > 0.01) { vec2 cp = d.xz / (d.y + 0.10); float c1 = smoothstep(0.50, 0.86, fb(cp * vec2(0.55, 1.5) + 3.1)) * 0.55, c2 = smoothstep(0.56, 0.80, fb(cp * 1.35 + 11.0)) * 0.8; float cv = max(c1, c2) * smoothstep(0.015, 0.14, d.y) * (1.0 - 0.5 * smoothstep(0.5, 1.0, d.y));
            vec3 cd = mix(mix(vec3(0.030, 0.036, 0.065), mix(vec3(0.70, 0.36, 0.36), vec3(1.5, 0.72, 0.34), pow(sd, 1.2)), up), vec3(0.98, 0.98, 1.0), noon); col = mix(col, cd, cv * mix(0.62, 0.55, noon)); }
          col += (mix(vec3(1.0, 0.48, 0.16), vec3(1.0, 0.92, 0.8), noon) * pow(sd, 7.0) * 0.30 + mix(vec3(1.0, 0.62, 0.28), vec3(1.0, 0.86, 0.62), noon) * pow(sd, 70.0) * 0.8 + vec3(1.0, 0.86, 0.62) * smoothstep(0.99972, 0.99990, sd) * 14.0 + mix(vec3(1.0, 0.45, 0.14), vec3(1.0, 0.9, 0.75), noon) * pow(sd, 900.0) * 1.1) * up;
          vec3 gz = mix(mix(vec3(0.085, 0.075, 0.105), mix(vec3(0.42, 0.27, 0.24), vec3(0.98, 0.42, 0.16), pow(sd, 3.0)), up), vec3(0.64, 0.75, 0.92), noon); col = mix(col, gz, smoothstep(0.022, -0.004, d.y)); // 地平线和城市远处的雾同色，看不到接缝
          gl_FragColor = vec4(col * mix(1.0, 0.86, noon), 1.0);
          #include <tonemapping_fragment>
          #include <encodings_fragment>
        }` }));
    worldG.add(sky);
    worldG.add(CITY.group);
    if (window.HBT_PANO && !/[?&]nopano/.test(location.search)) PANO = window.HBT_PANO(T, renderer, worldG, CITY.group, coarse, () => { try { accReset(); shKick(10); } catch (e) { } if (typeof probeSoon === 'function') probeSoon(); });
  })();

  // ---------- 材质 ----------
  const std = o => { ['color', 'emissive'].forEach(k => { if (typeof o[k] === 'number') o[k] = lin(o[k]); }); return new T.MeshStandardMaterial(o); };
  const tileT = MAT.tile(); tileT.repeat.set(1, 1); const deckT = MAT.deck(); deckT.repeat.set(1, 1);
  // 窗帘面料：布帘是带粗节的亚麻，纱帘是细密的竖向纱线
  const linenT = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); let a = 7; const r = () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
    g.fillStyle = '#e9dfcd'; g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 2) { const v = r(); g.fillStyle = v > 0.5 ? 'rgba(255,250,240,' + (0.1 + r() * 0.25) + ')' : 'rgba(120,104,84,' + (0.06 + r() * 0.16) + ')'; g.fillRect(0, y, 256, 1); }
    for (let x = 0; x < 256; x += 2) { const v = r(); g.fillStyle = v > 0.5 ? 'rgba(255,250,240,' + (0.08 + r() * 0.2) + ')' : 'rgba(120,104,84,' + (0.05 + r() * 0.14) + ')'; g.fillRect(x, 0, 1, 256); }
    for (let i = 0; i < 160; i++) { g.fillStyle = 'rgba(140,122,98,' + (0.18 + r() * 0.2) + ')'; g.fillRect(r() * 256, r() * 256, 8 + r() * 30, 1.5); }
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(5, 26); t.encoding = T.sRGBEncoding; t.anisotropy = 8; return t; })();
  const sheerT = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d'); let a = 23; const r = () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
    for (let x = 0; x < 256; x++) { const v = Math.round(150 + r() * 105); g.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'; g.fillRect(x, 0, 1, 64); } for (let y = 0; y < 64; y += 3) { g.fillStyle = 'rgba(255,255,255,' + (0.05 + r() * 0.12) + ')'; g.fillRect(0, y, 256, 1); }
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(5, 40); t.anisotropy = 8; return t; })();
  // ---------- 按 18 户型实景照片做的地面：客餐厅是直纹洞石大砖，卧室和过道是灰橡木人字拼，卫生间是浅色哑光大砖 ----------
  const flTex = (size, draw) => { const c = document.createElement('canvas'); c.width = c.height = size; let a = 7; const r = () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; draw(c.getContext('2d'), size, r); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.encoding = T.sRGBEncoding; t.anisotropy = 8; return t; };
  const travT = flTex(1024, (g, s, r) => { // 1.2 m 见方：两排 1200 × 600 的砖，错缝
    g.fillStyle = '#cdcac3'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 520; i++) { const y = r() * s, w = 80 + r() * 520, x = r() * s, hgt = 0.6 + r() * 2.2; g.fillStyle = r() > 0.5 ? 'rgba(234,232,226,' + (0.1 + r() * 0.28) + ')' : 'rgba(150,146,138,' + (0.08 + r() * 0.2) + ')'; for (const dx of [-s, 0, s]) g.fillRect(x + dx, y, w, hgt); }
    for (let i = 0; i < 26; i++) { const y = r() * s, hgt = 6 + r() * 26; g.fillStyle = r() > 0.5 ? 'rgba(240,235,226,0.10)' : 'rgba(150,140,124,0.07)'; g.fillRect(0, y, s, hgt); }
    g.fillStyle = 'rgba(120,112,98,0.5)'; g.fillRect(0, 0, s, 1.5); g.fillRect(0, s / 2, s, 1.5); g.fillRect(0, 0, 1.5, s / 2); g.fillRect(s / 2, s / 2, 1.5, s / 2);
  });
  const woodT = flTex(1024, (g, s, r) => { // 1.2 m 见方：150 × 600 的木板 90° 人字拼，四方连续
    const a = s / 8, b = s / 2; g.fillStyle = '#a99d8c'; g.fillRect(0, 0, s, s);
    const plank = (x, y, w, h) => { const t = 0.95 + r() * 0.1, c = [184, 173, 158].map(v => Math.min(255, Math.round(v * t))); g.fillStyle = 'rgb(' + c + ')'; g.fillRect(x, y, w, h); const along = w > h; for (let i = 0; i < 46; i++) { g.fillStyle = r() > 0.5 ? 'rgba(255,248,235,' + (0.05 + r() * 0.12) + ')' : 'rgba(90,76,60,' + (0.05 + r() * 0.13) + ')'; if (along) g.fillRect(x + r() * w * 0.5, y + r() * h, w * (0.3 + r() * 0.5), 1); else g.fillRect(x + r() * w, y + r() * h * 0.5, 1, h * (0.3 + r() * 0.5)); } g.strokeStyle = 'rgba(70,58,46,0.42)'; g.lineWidth = 1.4; g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1); };
    for (let k = -10; k < 18; k++) for (let mx = -1; mx <= 1; mx++) for (let my = -1; my <= 1; my++) { const ox = k * a + mx * 2 * b, oy = k * a + my * 2 * b; if (ox < s && ox + b > 0 && oy < s && oy + a > 0) plank(ox, oy, b, a); const vx = ox + b, vy = oy + a - b; if (vx < s && vx + a > 0 && vy < s && vy + b > 0) plank(vx, vy, a, b); }
  });
  const bathT = flTex(512, (g, s, r) => { g.fillStyle = '#dedad2'; g.fillRect(0, 0, s, s); for (let i = 0; i < 900; i++) { g.fillStyle = r() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(150,145,135,0.05)'; const q = 6 + r() * 30; g.fillRect(r() * s, r() * s, q, q * (0.3 + r())); } g.fillStyle = 'rgba(150,144,134,0.75)'; [0, s / 2].forEach(v => { g.fillRect(0, v, s, 1.5); g.fillRect(v, 0, 1.5, s); }); });
  const btileT = flTex(512, (g, s, r) => { // 浴室墙砖：实景是 1.2 × 0.6 的浅灰米大板横铺，贴图一张对应一块砖
    g.fillStyle = '#efede9'; g.fillRect(0, 0, s, s); for (let i = 0; i < 160; i++) { const x = r() * s, y = r() * s, q = 40 + r() * 90, gr = g.createRadialGradient(x, y, 0, x, y, q); gr.addColorStop(0, r() > 0.5 ? 'rgba(255,255,255,0.10)' : 'rgba(170,168,162,0.07)'); gr.addColorStop(1, 'rgba(200,200,200,0)'); g.fillStyle = gr; g.fillRect(x - q, y - q, q * 2, q * 2); }
    g.fillStyle = 'rgba(150,147,140,0.65)'; g.fillRect(0, 0, s, 2.5); g.fillRect(0, 0, 1.3, s); });
  const oakGT = flTex(512, (g, s, r) => { g.fillStyle = '#988c7f'; g.fillRect(0, 0, s, s); for (let i = 0; i < 900; i++) { const x = r() * s, w = 0.6 + r() * 1.8, y = r() * s, h = 60 + r() * 380; g.fillStyle = r() > 0.5 ? 'rgba(196,186,173,' + (0.08 + r() * 0.22) + ')' : 'rgba(66,58,50,' + (0.07 + r() * 0.18) + ')'; for (const dy of [-s, 0, s]) g.fillRect(x, y + dy, w, h); } });
  const oakG = new T.MeshStandardMaterial({ map: oakGT, roughness: 0.62 }); // 灰橡木：实景里的房门、门套、浴室柜、衣柜框都是这个木色
  // 窗光：墙、顶、地这层壳，离落地窗近、朝着窗的面更亮，越往屋里越暗；晚上不起作用。没有这一层时所有墙面一个颜色，画面发平
  const GI = { uWin: { value: [] }, uGi: { value: new T.Vector3(1, 0, 0.3) } }; for (let i = 0; i < 10; i++) GI.uWin.value.push(new T.Vector4(0, 0, 0, 0));
  const giMat = m => { m.onBeforeCompile = sh => { sh.uniforms.uWin = GI.uWin; sh.uniforms.uGi = GI.uGi;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGiP; varying vec3 vGiN;').replace('#include <project_vertex>', '#include <project_vertex>\nvGiP = (modelMatrix * vec4(transformed, 1.0)).xyz; vGiN = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vGiP; varying vec3 vGiN; uniform vec4 uWin[10]; uniform vec3 uGi;').replace('#include <aomap_fragment>', [
      'float giS = 0.0; vec3 giN = normalize(vGiN);',
      'for (int i = 0; i < 10; i++) { vec3 gd = vec3(uWin[i].x, 1.3, uWin[i].y) - vGiP; float g2 = dot(gd, gd); giS += uWin[i].z * clamp(dot(giN, gd) * inversesqrt(g2 + 0.0001) * 0.6 + 0.4, 0.0, 1.0) / (1.0 + g2 / 6.0); }',
      'reflectedLight.indirectDiffuse *= (uGi.x + uGi.y * min(giS, 1.4)) * (1.0 + uGi.z * max(-giN.y, 0.0));',
      '#include <aomap_fragment>'].join('\n')); }; return m; };
  const imgFl = (u, old) => { if (!BK.ok) return old; const t = new T.Texture(); t.wrapS = t.wrapT = T.RepeatWrapping; t.encoding = T.sRGBEncoding; t.anisotropy = 16; t.image = old.image; t.needsUpdate = true; const im = new Image(); im.onload = () => { t.image = im; t.needsUpdate = true; }; im.src = u; return t; }; // 地面用整张石材、木地板贴图；图没到之前先垫旧的
  const WM = {
    wall: std({ color: BK.ok ? 0xe7ddd0 : 0xf4f1ec, roughness: 0.93, bumpMap: MAT.noise(), bumpScale: 0.0005 }), cab: std({ color: 0xcbc3b9, roughness: 0.14, envMapIntensity: 1.25 }), cabw: std({ color: 0xcbc3b9, roughness: 0.14, envMapIntensity: 1.25 }),
    stone: std({ color: 0xf5f4f0, roughness: 0.2 }), skirt: std({ color: 0x9a9084, roughness: 0.42 }), mat: std({ color: 0x8c8274, roughness: 0.95 }), plate: std({ color: 0x7d6349, roughness: 0.34, metalness: 0.85 }), plateD: std({ color: 0x5a4733, roughness: 0.3, metalness: 0.85 }), frost: new T.MeshStandardMaterial({ color: 0xf2f6f6, transparent: true, opacity: 0.62, roughness: 0.55, depthWrite: false }), bathf: std({ map: bathT, roughness: 0.6 }), btile: std({ map: btileT, color: 0xe9ecee, roughness: 0.34, envMapIntensity: 0.9 }), wood: std({ map: imgFl('tex/floor-oak.webp', woodT), roughness: 0.5 }), appl: std({ color: 0x2a2725, roughness: 0.35, metalness: 0.4 }), ceil: std({ color: BK.ok ? 0xefe8dd : 0xf7f2ea, roughness: 0.95, emissive: 0xf3e6d2, emissiveIntensity: 0.16 }),
    frame: std({ color: 0xf2efe9, roughness: 0.45, metalness: 0.08 }), railM: std({ color: 0xc9ccce, roughness: 0.3, metalness: 0.9 }), door: oakG, doorE: oakG,
    tile: std({ map: imgFl('tex/floor-stone.webp', travT), color: 0xdcd2c6, roughness: 0.12, envMapIntensity: 0.6 }), // 实景和效果图的地面是暖米色抛光砖，不是发白的
    deck: std({ map: deckT, roughness: 0.85 }),
    glass: std({ color: 0xd5e6ee, transparent: true, opacity: 0.13, roughness: 0.05, depthWrite: false, envMapIntensity: 1.6 }),
    handle: std({ color: 0xb9a47f, roughness: 0.3, metalness: 1 }),
    base: std({ color: 0xf8f4ec, roughness: 0.45 }), slab: std({ color: 0xe9e0d2, roughness: 0.9 }),
    drape: std({ color: 0xe6d9c4, roughness: 1, side: T.DoubleSide, map: linenT, bumpMap: linenT, bumpScale: 0.004 }),
    sheer: std({ color: 0xfdfaf3, roughness: 1, transparent: true, opacity: 0.78, alphaMap: sheerT, side: T.DoubleSide, depthWrite: false }),
    steel: std({ color: 0xc8c8c6, roughness: 0.3, metalness: 1 }), steelD: std({ color: 0x8e8e8c, roughness: 0.4, metalness: 1 }),
    ring: new T.MeshBasicMaterial({ color: 0x8a8580 }), ghost: new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false })
  };
  if (BK.ok) BK.onDetail = () => { try { accReset(); shKick(2); } catch (e) { } }; window.HBT_ONTEX = () => { try { accReset(); shKick(2); } catch (e) { } };
  const DT = (o, k, s, b, g, c, uv) => { [].concat(o).forEach(m => { if (m) m.userData.dt = { k, s, b, g, c, uv }; }); };
  DT([WM.wall, WM.ceil], 'wall', 3.2, 0.30, 0.10, 0.045); DT([WM.tile, WM.stone], 'stone', 2.2, 0.03, 0.10, 0.10); DT([WM.wood], 'smu', 1.6, 0.05, 0.34, 0.10); DT(oakG, 'wood', 5, 0.25, 0.4, 0.34, 2); DT([WM.cab, WM.cabw, WM.steel, WM.steelD, WM.railM, WM.handle, WM.plate, WM.plateD, WM.appl, WM.btile], 'smu', 2.4, 0.04, 0.16, 0.04); DT([WM.skirt, WM.frame, WM.base], 'smu', 3, 0.08, 0.22, 0.05); DT([WM.drape, WM.mat], 'fib', 18, 0.7, 0, 0.28); DT([WM.deck, WM.slab, WM.bathf], 'cer', 6, 0.35, 0.3, 0.22);
  // 玻璃：透过去的只压暗一点点，照出来的屋里倒影单独加上去（夜里窗上能看到灯光和家具的影子）
  if (BK.ok) WM.glass.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <tonemapping_fragment>', 'vec3 gsp = (reflectedLight.indirectSpecular * 1.25 + reflectedLight.directSpecular) + reflectedLight.indirectDiffuse * 0.02; float gal = clamp(0.07 + max(gsp.r, max(gsp.g, gsp.b)) * 0.5, 0.07, 0.6); gl_FragColor = vec4(gsp / gal, gal);\n#include <tonemapping_fragment>'); };
  ['wall', 'ceil', 'tile', 'wood', 'bathf', 'btile', 'skirt', 'frame', 'base', 'cab', 'cabw'].forEach(k => { if (WM[k]) giMat(WM[k]); });
  const mkTex = (size, draw) => { const c = document.createElement('canvas'); c.width = c.height = size; draw(c.getContext('2d'), size); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t; };
  // 家具和人物脚下的柔和接触阴影
  const blobT = mkTex(128, g => { g.shadowColor = 'rgba(38,26,16,0.95)'; g.shadowBlur = 22; g.shadowOffsetX = 300; g.fillStyle = '#000'; g.fillRect(-270, 30, 68, 68); });
  const blobM = new T.MeshBasicMaterial({ map: blobT, transparent: true, opacity: 0.34, depthWrite: false });
  const blobG = new T.PlaneGeometry(1, 1); blobG.rotateX(-PI / 2); blobG.userData.shared = true;
  const aoM = new T.MeshBasicMaterial({ map: blobT, transparent: true, opacity: 0.3, depthWrite: false });
  const blob = (w, d, x, z) => { const m = new T.Mesh(blobG, blobM); m.scale.set(w, 1, d); m.position.set(x, 0.017, z); m.renderOrder = 1; m.raycast = () => { }; return m; };
  const gridT = mkTex(64, (g, n) => { g.strokeStyle = 'rgba(70,52,34,0.55)'; g.lineWidth = 2; g.strokeRect(0, 0, n, n); }); gridT.wrapS = gridT.wrapT = T.RepeatWrapping;
  WM.grid = new T.MeshBasicMaterial({ map: gridT, transparent: true, opacity: 0.55, depthWrite: false });

  // ---------- 状态 ----------
  const unitG = new T.Group(); scene.add(unitG);
  let unit = null, ceilG = null, labelG = null, colliders = [], circles = [], occluders = [], items = [], fixtures = [], sliders = [];
  const PIT = () => innerHeight > innerWidth * 1.3 ? 0.17 : 0.04; // 竖屏手机：开场视线低一点，少看天花板
  let view = 'first', livePitch = 0.68, liveDist = 12, camYaw = 0, camPitch = 0.2, camDist = 2.5, camD = 2.5, topH = 17, savedYaw = 0, buildPitch = 0.98;
  let tall = [], path = null, pending = null, dragIt = null; const focus = [0, 0], camF = [0, 0]; let ceilMeshes = [], ceilDeco = null, gridG = null, noAO = [], autoDoors = [], shafts = [];
  const orbit = () => view === 'live' || view === 'build';
  // 厨房电器的正面：嵌入式烤箱+微波炉、冰箱、洗衣机，不再是一块看不懂的黑板
  const AM = { steel: std({ color: 0xc8cbd0, roughness: 0.32, metalness: 0.85 }), glass: std({ color: 0x0f1114, roughness: 0.06, metalness: 0.55 }), white: std({ color: 0xf1f1ee, roughness: 0.35 }), dark: std({ color: 0x1b1c1f, roughness: 0.5 }), disp: std({ color: 0x05080a, emissive: 0x9fe8ff, emissiveIntensity: 1.1, roughness: 0.4 }) };
  function appliance(s, y0, h, front, body, kind) {
    const g = new T.Group(), dir = { n: [0, -1], s: [0, 1], w: [-1, 0], e: [1, 0] }[front], dx = s[2] - s[0], dz = s[3] - s[1], w = dir[0] ? dz : dx, dep = dir[0] ? dx : dz;
    g.position.set((s[0] + s[2]) / 2 + dir[0] * dep / 2, y0, (s[1] + s[3]) / 2 + dir[1] * dep / 2); g.rotation.y = Math.atan2(dir[0], dir[1]);
    const P = (bw, bh, bd, mat, x, y, z) => { const b = mesh(new T.BoxGeometry(bw, bh, bd), mat, x, y, z || bd / 2, false); b.raycast = () => { }; g.add(b); return b; };
    const bar = (len, x, y, vertical, to) => { const n0 = g.children.length, b = mesh(new T.CylinderGeometry(0.009, 0.009, len, 12), AM.steel, x, y, 0.038, false); if (!vertical) b.rotation.z = PI / 2; b.raycast = () => { }; g.add(b); [-1, 1].forEach(k => P(0.012, 0.012, 0.036, AM.steel, vertical ? x : x + k * (len / 2 - 0.03), vertical ? y + k * (len / 2 - 0.03) : y, 0.018)); if (to) g.children.slice(n0).forEach(c => { c.position.x -= to.position.x; to.add(c); }); };
    if (kind === 'oven') { // 灶台下面的嵌入式烤箱
      body.material = AM.glass; [0.006, h - 0.006].forEach(y => P(w, 0.012, 0.006, AM.steel, 0, y)); [-1, 1].forEach(k => P(0.012, h, 0.006, AM.steel, k * (w / 2 - 0.006), h / 2));
      P(w - 0.03, 0.085, 0.006, AM.steel, 0, h - 0.06); P(0.1, 0.03, 0.008, AM.disp, 0, h - 0.06); [-0.2, 0.2].forEach(x => { const k = mesh(new T.CylinderGeometry(0.016, 0.016, 0.02, 20), AM.dark, x, h - 0.06, 0.014, false); k.rotation.x = PI / 2; k.raycast = () => { }; g.add(k); });
      bar(w - 0.14, 0, h - 0.15); P(w - 0.18, h - 0.34, 0.003, AM.dark, 0, (h - 0.2) / 2 + 0.02);
    } else if (kind === 'fridgeInt') { // 内嵌冰箱：门板和橱柜同色，只露出门缝和拉手
      body.material = WM.cab; const fx = fridgeUnit(g, w, h, dep, body, bar, [dx, dz]), ax = (s[0] + s[2]) / 2 + dir[0] * dep / 2, az = (s[1] + s[3]) / 2 + dir[1] * dep / 2; fixtures.push({ x: ax + dir[0] * 0.5, z: az + dir[1] * 0.5, r: 0.55, tx: ax, tz: az, act: fx.act, label: fx.label });
    } else if (dep < 0.06) { // 高柜里叠放的烤箱和微波炉
      body.material = AM.glass; const split = h * 0.58;
      [0.006, split, h - 0.006].forEach(y => P(w, 0.012, 0.006, AM.steel, 0, y)); [-1, 1].forEach(k => P(0.012, h, 0.006, AM.steel, k * (w / 2 - 0.006), h / 2));
      P(w - 0.03, 0.07, 0.006, AM.steel, 0, split - 0.05); P(0.1, 0.03, 0.008, AM.disp, 0, split - 0.05); [-0.2, 0.2].forEach(x => { const k = mesh(new T.CylinderGeometry(0.016, 0.016, 0.02, 20), AM.dark, x, split - 0.05, 0.014, false); k.rotation.x = PI / 2; k.raycast = () => { }; g.add(k); });
      bar(w - 0.16, 0, split - 0.13); P(w - 0.2, split - 0.3, 0.003, AM.dark, 0, (split - 0.17) / 2 + 0.02);
      P(0.11, h - split - 0.05, 0.006, AM.dark, w / 2 - 0.075, (h + split) / 2); P(0.075, 0.026, 0.008, AM.disp, w / 2 - 0.075, h - 0.07); for (let i = 0; i < 6; i++) P(0.026, 0.016, 0.008, AM.steel, w / 2 - 0.093 + (i % 2) * 0.036, h - 0.13 - Math.floor(i / 2) * 0.034);
      bar(h - split - 0.1, w / 2 - 0.155, (h + split) / 2, true);
    } else if (h < 1.1) { // 洗衣机
      body.material = AM.white; P(w - 0.02, 0.09, 0.004, AM.steel, 0, h - 0.07); P(0.11, 0.035, 0.006, AM.disp, w / 2 - 0.12, h - 0.07);
      const k = mesh(new T.CylinderGeometry(0.03, 0.03, 0.02, 24), AM.steel, -w / 2 + 0.26, h - 0.07, 0.012, false); k.rotation.x = PI / 2; k.raycast = () => { }; g.add(k); P(0.14, 0.05, 0.003, AM.white, -w / 2 + 0.1, h - 0.07, 0.004);
      const ring = mesh(new T.TorusGeometry(0.2, 0.024, 12, 40), AM.steel, 0, h * 0.44, 0.012, false), door = mesh(new T.CircleGeometry(0.185, 40), AM.glass, 0, h * 0.44, 0.012, false); [ring, door].forEach(o => { o.raycast = () => { }; g.add(o); });
    } else { // 冰箱：不锈钢门，下面是冷冻抽屉
      body.material = AM.steel; P(w, 0.006, 0.004, AM.dark, 0, h * 0.36); P(0.006, h * 0.64 - 0.01, 0.004, AM.dark, 0, h * 0.68);
      bar(h * 0.36, -0.035, h * 0.66, true); bar(h * 0.36, 0.035, h * 0.66, true); bar(w - 0.2, 0, h * 0.31); P(0.07, 0.035, 0.005, AM.disp, -w / 4, h * 0.8);
    }
    return g;
  }
  // 橱柜正面：门缝、拉手、踢脚
  const CD = { seam: std({ color: 0x6f6456, roughness: 0.6 }), kick: std({ color: 0x2c2926, roughness: 0.6 }) };
  // 吊柜下面：白色防溅墙板，加一条柜底灯带把墙板从上往下打亮（实景厨房就是这样）
  const splashT = flTex(64, (g, s) => { const gr = g.createLinearGradient(0, 0, 0, s); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.35, '#9a9a9a'); gr.addColorStop(1, '#3a3a3a'); g.fillStyle = gr; g.fillRect(0, 0, s, s); });
  const splashM = new T.MeshStandardMaterial({ color: 0x49443b, roughness: 0.22, emissive: 0xfff0d8, emissiveMap: splashT, emissiveIntensity: 0.03 }), ledM = new T.MeshBasicMaterial({ color: 0xfff3dd }); splashM.userData.bakeEm = 0.6; // 烘焙时墙面灯按实际亮度发光，画面里压暗，不然一片死白

  function splash(s, y0, face) {
    const g = new T.Group(), dir = { n: [0, -1], s: [0, 1], w: [-1, 0], e: [1, 0] }[face], dx = s[2] - s[0], dz = s[3] - s[1], w = dir[0] ? dz : dx, dep = dir[0] ? dx : dz, bot = 0.92;
    g.position.set((s[0] + s[2]) / 2 + dir[0] * dep / 2, 0, (s[1] + s[3]) / 2 + dir[1] * dep / 2); g.rotation.y = Math.atan2(dir[0], dir[1]);
    const p = new T.Mesh(new T.PlaneGeometry(w, y0 - bot), splashM); p.position.set(0, (y0 + bot) / 2, -dep + 0.004); p.raycast = () => { }; g.add(p);
    const led = mesh(new T.BoxGeometry(w - 0.04, 0.008, 0.02), ledM, 0, y0 - 0.004, -dep + 0.06, false); led.raycast = () => { }; g.add(led);
    return g;
  }
  function cabinetDeco(s, y0, h, face) {
    const g = new T.Group(), dir = { n: [0, -1], s: [0, 1], w: [-1, 0], e: [1, 0] }[face], dx = s[2] - s[0], dz = s[3] - s[1], w = dir[0] ? dz : dx, dep = dir[0] ? dx : dz;
    g.position.set((s[0] + s[2]) / 2 + dir[0] * dep / 2, y0, (s[1] + s[3]) / 2 + dir[1] * dep / 2); g.rotation.y = Math.atan2(dir[0], dir[1]);
    const P = (bw, bh, bd, mat, x, y) => { const b = mesh(new T.BoxGeometry(bw, bh, bd), mat, x, y, bd / 2, false); b.raycast = () => { }; g.add(b); };
    const n = Math.max(1, Math.round(w / 0.5)), cw = w / n, base = y0 < 0.1 && h < 1.2, tall = h > 1.8, k0 = base ? 0.1 : 0;
    for (let i = 1; i < n; i++) P(0.004, h - k0, 0.002, CD.seam, -w / 2 + cw * i, k0 + (h - k0) / 2);
    if (base) P(w, 0.1, 0.003, CD.kick, 0, 0.05); if (tall) P(w, 0.004, 0.002, CD.seam, 0, 1.42);
    if (base) P(w, 0.014, 0.002, CD.kick, 0, h - 0.012); else if (!tall) { const led = mesh(new T.BoxGeometry(w - 0.06, 0.006, 0.03), BM.glow, 0, -0.004, -0.08, false); led.raycast = () => { }; g.add(led); }
    return g;
  }
  // 卫生间洁具：马桶、洗手台（柜体、台盆、龙头、镜子）、浴缸（带淋浴）。占位的方块只留碰撞，不再显示
  const mirT = flTex(256, (g, s) => { // 镜面：冷一点的浅灰渐变加一道斜向高光，免得镜子看着像一块米色板
    const gr = g.createLinearGradient(0, 0, 0, s); gr.addColorStop(0, '#f3f7f9'); gr.addColorStop(0.55, '#dde5e8'); gr.addColorStop(1, '#c9d2d6'); g.fillStyle = gr; g.fillRect(0, 0, s, s);
    const hl = g.createLinearGradient(0, s, s, 0); hl.addColorStop(0.3, 'rgba(255,255,255,0)'); hl.addColorStop(0.46, 'rgba(255,255,255,0.5)'); hl.addColorStop(0.54, 'rgba(255,255,255,0.12)'); hl.addColorStop(0.62, 'rgba(255,255,255,0.38)'); hl.addColorStop(0.72, 'rgba(255,255,255,0)'); g.fillStyle = hl; g.fillRect(0, 0, s, s); });
  // 五金和镜子用半金属：全金属会把米色环境整个映上去，五金发棕、镜子发黄，实景是亮银色
  const BM = { cer: std({ color: 0xf8f8f5, roughness: 0.1, envMapIntensity: 1.2 }), seat: std({ color: 0xf4f4f1, roughness: 0.28 }), chrome: std({ color: 0xeef1f3, roughness: 0.2, metalness: 0.55, envMapIntensity: 1.6 }), mirror: new T.MeshStandardMaterial({ map: mirT, color: 0xe6eef2, roughness: 0.06, metalness: 0.3, envMapIntensity: 1.2, emissive: 0xdfeaf0, emissiveMap: mirT, emissiveIntensity: 0.42 }), glow: new T.MeshBasicMaterial({ color: 0xffe6bf }), towel: std({ color: 0xf3efe8, roughness: 0.95 }), amber: std({ color: 0x6b4a2a, roughness: 0.18, transparent: true, opacity: 0.85 }), bronze: std({ color: 0x9a7b55, roughness: 0.35, metalness: 0.9 }), black: std({ color: 0x1b1b1c, roughness: 0.4 }) }; DT([BM.towel], 'fib', 14, 1.6, 0, 0.4); DT([BM.cer, BM.seat, BM.black], 'smu', 2.4, 0.03, 0.10, 0.02); DT([BM.chrome, BM.bronze], 'smu', 5, 0.01, 0.2, 0.03);
  // ---------- 卫浴互动：淋浴能洗、水龙头能开、马桶能坐能冲 ----------
  const waters = []; let fridgeDoors = [];
  let AC = null, noiseBuf = null; const sounds = {};
  function sfx(id, kind, on) { // 水声用一段白噪声滤出来：淋浴是高频的沙沙声，龙头窄一些，冲水是一阵由亮到闷的水声
    try {
      if (!AC) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; AC = new C(); noiseBuf = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
      if (AC.state === 'suspended') AC.resume();
      const old = sounds[id]; if (old) { old.g.gain.cancelScheduledValues(AC.currentTime); old.g.gain.setTargetAtTime(0, AC.currentTime, 0.12); old.s.stop(AC.currentTime + 0.7); delete sounds[id]; }
      if (!on) return;
      const s = AC.createBufferSource(); s.buffer = noiseBuf; s.loop = true; const fl = AC.createBiquadFilter(), g = AC.createGain(), t = AC.currentTime; g.gain.value = 0;
      if (kind === 'shower') { fl.type = 'highpass'; fl.frequency.value = 1400; g.gain.setTargetAtTime(0.05, t, 0.25); }
      else if (kind === 'tap') { fl.type = 'bandpass'; fl.frequency.value = 3200; fl.Q.value = 0.6; g.gain.setTargetAtTime(0.035, t, 0.1); }
      else if (kind === 'sizzle') { fl.type = 'highpass'; fl.frequency.value = 4200; g.gain.setTargetAtTime(0.032, t, 0.5); const lf = AC.createOscillator(), lg = AC.createGain(); lf.frequency.value = 7.3; lg.gain.value = 0.009; lf.connect(lg); lg.connect(g.gain); lf.start(); s.onended = () => lf.stop(); }
      else if (kind === 'thud' || kind === 'seal') { fl.type = 'lowpass'; fl.frequency.value = kind === 'thud' ? 170 : 520; g.gain.setValueAtTime(kind === 'thud' ? 0.5 : 0.12, t + (kind === 'thud' ? 0.42 : 0)); g.gain.setTargetAtTime(0, t + (kind === 'thud' ? 0.44 : 0.02), 0.05); s.stop(t + 1); s.connect(fl); fl.connect(g); g.connect(AC.destination); s.start(); return; }
      else { fl.type = 'lowpass'; fl.frequency.setValueAtTime(2600, t); fl.frequency.exponentialRampToValueAtTime(280, t + 3.4); g.gain.setTargetAtTime(0.11, t, 0.08); g.gain.setTargetAtTime(0, t + 2.6, 0.5); s.stop(t + 5.5); }
      s.connect(fl); fl.connect(g); g.connect(AC.destination); s.start(); if (kind !== 'flush') sounds[id] = { s, g };
    } catch (e) { }
  }
  const waterM = new T.MeshStandardMaterial({ color: lin(0xd4e9f3), transparent: true, opacity: 0.62, roughness: 0.04, metalness: 0, depthWrite: false, envMapIntensity: 1.6 });
  const steamT = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g2 = c.getContext('2d'), gr = g2.createRadialGradient(32, 32, 2, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g2.fillStyle = gr; g2.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })();
  let fxN = 0;
  // 一股从龙头嘴落到盆底的水 + 盆底一圈荡开的水纹；x、z 是世界坐标或所在组里的坐标
  function tapStream(parent, x, yTop, yBot, z) {
    const h = yTop - yBot, st = new T.Mesh(new T.CylinderGeometry(0.0055, 0.0075, h, 8), waterM); st.position.set(x, (yTop + yBot) / 2, z); st.visible = false; st.castShadow = false; st.raycast = () => { }; parent.add(st); noAO.push(st);
    const rg = new T.Mesh(new T.RingGeometry(0.012, 0.02, 20), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false })); rg.rotation.x = -PI / 2; rg.position.set(x, yBot + 0.003, z); rg.visible = false; rg.raycast = () => { }; parent.add(rg); noAO.push(rg);
    return { st, rg };
  }
  function tapFx(streams, name) {
    const fx = { id: 'fx' + (fxN++), on: false, t: 0 };
    fx.set = on => { fx.on = on; fx.t = 0; streams.forEach(q => { q.st.visible = on; q.rg.visible = on; }); sfx(fx.id, 'tap', on); };
    fx.stop = () => { if (fx.on) fx.set(false); };
    fx.update = dt => { if (!fx.on) return; fx.t += dt; const wob = 1 + Math.sin(fx.t * 41) * 0.14, ph = (fx.t * 2.6) % 1; streams.forEach(q => { q.st.scale.x = q.st.scale.z = wob; q.rg.scale.setScalar(1 + ph * 2.4); q.rg.material.opacity = 0.5 * (1 - ph); }); if (fx.t > 20) fx.set(false); };
    fx.act = () => fx.set(!fx.on); fx.label = () => (fx.on ? '关水龙头' : '开水龙头') + '<small>　' + name + '</small>';
    waters.push(fx); return fx;
  }
  function bathFixture(kind, s, front) {
    const g = new T.Group(), dir = { n: [0, -1], s: [0, 1], w: [-1, 0], e: [1, 0] }[front], dx = s[2] - s[0], dz = s[3] - s[1], w = dir[0] ? dz : dx, dep = dir[0] ? dx : dz, zb = -dep / 2;
    g.position.set((s[0] + s[2]) / 2, 0, (s[1] + s[3]) / 2); g.rotation.y = Math.atan2(dir[0], dir[1]);
    const put = (geo, mat, x, y, z, cast) => { const m = mesh(geo, mat, x || 0, y || 0, z || 0, cast !== false); m.raycast = () => { }; g.add(m); return m; };
    const bx = (bw, bh, bd, mat, x, y, z) => put(new T.BoxGeometry(bw, bh, bd), mat, x, y, z);
    const cy = (r0, r1, hh, mat, x, y, z, seg) => put(new T.CylinderGeometry(r0, r1, hh, seg || 24), mat, x, y, z);
    const sdf = (prims, mat, cell) => { const d = HBT_SDF.mesh(prims, { cell: cell || 0.012 }), geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(d.pos, 3)); geo.setIndex(new T.BufferAttribute(d.idx, 1)); geo.computeVertexNormals(); return put(geo, mat); };
    const pipe = (pts, r, mat) => put(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(p[0], p[1], p[2]))), 20, r, 10), mat);
    const toW = (lx, lz) => { const c = Math.cos(g.rotation.y), sn = Math.sin(g.rotation.y); return [g.position.x + lx * c + lz * sn, g.position.z - lx * sn + lz * c]; };
    const toiletFx = (zSeat, ySeat, btns) => { // 走近按一下坐上去，再按一下冲水起身
      const fx = { id: 'fx' + (fxN++), t: 9, exitLabel: '冲水起身' }, at = toW(0, zSeat + 0.5), seat = toW(0, zSeat);
      fx.leave = () => { fx.t = 0; sfx(fx.id, 'flush', true); };
      fx.stop = () => { }; fx.update = dt => { if (fx.t > 1.2) return; fx.t += dt; const k = fx.t < 0.5 ? 1 : 0; btns.forEach(b => { b.position.z = b.userData.z0 - 0.004 * k; }); };
      fx.act = () => { const go = () => { player.state = 'sit'; player.on = null; player.useFx = fx; player.back = null; player.x = seat[0]; player.z = seat[1]; player.yaw = g.rotation.y; player.seatY = ySeat; camYaw = view === 'first' ? player.yaw : Math.atan2(seat[0] - at[0], seat[1] - at[1]); }; if (Math.hypot(at[0] - player.x, at[1] - player.z) > 1.0) walkTo(at[0], at[1], go); else go(); };
      fx.label = () => '使用马桶<small>　马桶</small>'; btns.forEach(b => { b.userData.z0 = b.position.z; });
      waters.push(fx); fixtures.push({ x: at[0], z: at[1], r: 0.5, tx: seat[0], tz: seat[1], act: fx.act, label: fx.label });
    };
    if (kind === 'toilet') { // 连体坐便器：陶瓷座体、盖板、水箱、顶按冲水键
      sdf([['e', 0, 0.17, zb + 0.4, 0.16, 0.2, 0.235, 0.05], ['e', 0, 0.3, zb + 0.415, 0.182, 0.105, 0.255, 0.05], ['b', 0, 0.2, zb + 0.15, 0.165, 0.2, 0.13, 0.04, 0.05]], BM.cer);
      sdf([['p', 0, 0.39, zb + 0.415, 0.188, 0.007, 0.258, 0.18, 0.006, 0]], BM.seat, 0.008); sdf([['p', 0, 0.409, zb + 0.415, 0.184, 0.011, 0.252, 0.176, 0.01, 0]], BM.seat, 0.008);
      sdf([['b', 0, 0.6, zb + 0.095, 0.188, 0.2, 0.085, 0.035, 0]], BM.cer); sdf([['p', 0, 0.812, zb + 0.095, 0.193, 0.011, 0.09, 0.035, 0.01, 0]], BM.cer, 0.008);
      cy(0.03, 0.03, 0.008, BM.chrome, 0, 0.827, zb + 0.095); bx(0.002, 0.009, 0.05, BM.black, 0, 0.827, zb + 0.095); [-0.08, 0.08].forEach(x => cy(0.012, 0.012, 0.014, BM.chrome, x, 0.402, zb + 0.185));
      toiletFx(zb + 0.42, 0.43, []);
    } else if (kind === 'toiletWH') { // 壁挂马桶：水箱藏在背后的矮墙里，墙上只有冲水面板
      sdf([['e', 0, 0.3, zb + 0.3, 0.165, 0.125, 0.265, 0.05], ['e', 0, 0.225, zb + 0.24, 0.14, 0.1, 0.2, 0.05], ['b', 0, 0.28, zb + 0.06, 0.15, 0.125, 0.06, 0.04, 0.04]], BM.cer);
      sdf([['p', 0, 0.412, zb + 0.29, 0.172, 0.007, 0.262, 0.165, 0.006, 0]], BM.seat, 0.008); sdf([['p', 0, 0.431, zb + 0.29, 0.168, 0.011, 0.256, 0.16, 0.01, 0]], BM.seat, 0.008);
      [-0.08, 0.08].forEach(x => cy(0.012, 0.012, 0.014, BM.chrome, x, 0.424, zb + 0.06)); bx(0.25, 0.165, 0.012, BM.seat, 0, 0.98, zb + 0.006); const fbtn = []; [-0.06, 0.06].forEach((x, i) => { const b = cy(i ? 0.03 : 0.042, i ? 0.03 : 0.042, 0.006, BM.chrome, x - (i ? 0 : 0.01), 0.98, zb + 0.014, 28); b.rotation.x = PI / 2; fbtn.push(b); });
      toiletFx(zb + 0.3, 0.45, fbtn);
      if ((s[4] || {}).roll !== 0) { // 马桶旁的喷枪：墙上一个挂座，手持喷头，软管绕下来接角阀
        const sx = -(w / 2 + 0.02); cy(0.022, 0.022, 0.012, BM.chrome, sx, 0.66, zb + 0.007, 20).rotation.x = PI / 2; cy(0.011, 0.014, 0.12, BM.chrome, sx, 0.635, zb + 0.036, 12).rotation.x = 0.22; cy(0.021, 0.015, 0.032, BM.chrome, sx, 0.705, zb + 0.054, 16).rotation.x = 0.22;
        cy(0.016, 0.016, 0.03, BM.chrome, sx, 0.3, zb + 0.015, 16).rotation.x = PI / 2;
        put(new T.TubeGeometry(new T.CatmullRomCurve3([[sx, 0.575, zb + 0.023], [sx + 0.01, 0.47, zb + 0.05], [sx + 0.03, 0.36, zb + 0.07], [sx + 0.02, 0.28, zb + 0.06], [sx, 0.3, zb + 0.03]].map(q => new T.Vector3(q[0], q[1], q[2]))), 24, 0.006, 6), BM.chrome);
      }
      if ((s[4] || {}).roll !== 0) { // 墙上的卷纸架，另一侧地上一只马桶刷筒；两边贴着别的洁具时在 data 里写 roll: 0 关掉
        bx(0.26, 0.012, 0.11, BM.chrome, w / 2 + 0.22, 0.72, zb + 0.055).castShadow = false; cy(0.055, 0.055, 0.11, BM.towel, w / 2 + 0.22, 0.655, zb + 0.07, 20).rotation.z = PI / 2;
        cy(0.045, 0.04, 0.3, BM.chrome, -(w / 2 + 0.14), 0.15, zb + 0.1, 20); cy(0.008, 0.008, 0.16, BM.chrome, -(w / 2 + 0.14), 0.38, zb + 0.1, 8);
      }
    } else if (kind === 'shower') { // 淋浴间：玻璃隔断带一扇门，里面是浅槽地面、线形地漏、恒温龙头和顶喷
      const D = 0.78, H2 = 2.05, dx0 = 0.2, dw = 0.62;
      const gl = bx(w, H2, 0.01, WM.glass, 0, H2 / 2, 0); gl.castShadow = false; gl.userData.glass = true;
      bx(w, 0.03, 0.03, BM.chrome, 0, H2 + 0.005, 0); bx(w, 0.018, 0.026, BM.chrome, 0, 0.009, 0); [dx0 - dw / 2, dx0 + dw / 2].forEach(x => bx(0.008, H2, 0.014, BM.chrome, x, H2 / 2, 0));
      [-1, 1].forEach(k => { cy(0.011, 0.011, 0.42, BM.chrome, dx0 + dw / 2 - 0.07, 1.05, k * 0.035, 14); [0.87, 1.23].forEach(y => { const st = cy(0.006, 0.006, 0.07, BM.chrome, dx0 + dw / 2 - 0.07, y, 0, 8); st.rotation.x = PI / 2; }); });
      bx(w - 0.02, 0.008, D, std({ color: 0xcdc4b6, roughness: 0.55 }), 0, 0.004, D / 2 + 0.01); bx(0.7, 0.006, 0.07, BM.chrome, 0, 0.009, D - 0.08);
      const xw = -w / 2 + 0.035, zs = 0.4; const mix = cy(0.021, 0.021, 0.28, BM.chrome, xw + 0.02, 1.1, zs); mix.rotation.x = PI / 2; [-0.16, 0.16].forEach(k => { const hd = cy(0.025, 0.025, 0.04, BM.chrome, xw + 0.02, 1.1, zs + k); hd.rotation.x = PI / 2; });
      cy(0.011, 0.011, 1.0, BM.chrome, xw + 0.02, 1.6, zs); pipe([[xw + 0.02, 2.09, zs], [xw + 0.08, 2.13, zs], [xw + 0.3, 2.13, zs], [xw + 0.34, 2.1, zs]], 0.011, BM.chrome); cy(0.125, 0.125, 0.012, BM.chrome, xw + 0.34, 2.09, zs, 40);
      const hs = cy(0.022, 0.03, 0.1, BM.chrome, xw + 0.06, 1.48, zs + 0.09); hs.rotation.z = -0.6; bx(0.03, 0.05, 0.03, BM.chrome, xw + 0.025, 1.45, zs + 0.09);
      bx(0.3, 0.012, 0.1, BM.chrome, xw + 0.06, 1.0, D - 0.12).castShadow = false; cy(0.03, 0.03, 0.13, BM.amber, xw + 0.06, 1.07, D - 0.16); cy(0.03, 0.03, 0.11, std({ color: 0xf1ece2, roughness: 0.3 }), xw + 0.06, 1.06, D - 0.08);
      sdf([['p', dx0, 0.009, -0.34, 0.3, 0.009, 0.2, 0.05, 0.008, 0]], std({ color: 0xb7ab9b, roughness: 0.96 }), 0.012); // 淋浴间门口的地垫
      { // 洗澡：走到门口按一下，人站到顶喷下面，水柱落下来、地上溅水、慢慢起雾、玻璃蒙上水汽；再按一下或走开就关水
        const hx = xw + 0.34, hz = zs, N = 150, wg = new T.Group(); wg.visible = false; g.add(wg);
        const pos = new Float32Array(N * 6), dr = []; for (let i = 0; i < N; i++) dr.push([Math.random() * 6.2832, Math.sqrt(Math.random()), Math.random(), 0.85 + Math.random() * 0.5]);
        const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.BufferAttribute(pos, 3));
        const lines = new T.LineSegments(lg, new T.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.4, depthWrite: false })); lines.frustumCulled = false; lines.raycast = () => { }; wg.add(lines); noAO.push(lines);
        const SP = 46, sp = new Float32Array(SP * 3), sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(sp, 3));
        const drops = new T.Points(sg, new T.PointsMaterial({ color: 0xffffff, size: 0.022, transparent: true, opacity: 0.55, depthWrite: false })); drops.frustumCulled = false; drops.raycast = () => { }; wg.add(drops); noAO.push(drops);
        const steam = []; for (let i = 0; i < 7; i++) { const q = new T.Sprite(new T.SpriteMaterial({ map: steamT, transparent: true, opacity: 0, depthWrite: false })); q.raycast = () => { }; g.add(q); noAO.push(q); steam.push(q); }
        const glM = gl.material = WM.glass.clone(), c0 = glM.color.clone(), cW = new T.Color(1, 1, 1);
        const fx = { id: 'fx' + (fxN++), on: false, t: 0, fog: 0, exitLabel: '关水' }, door = toW(dx0, -0.5), inn = toW(hx + 0.05, hz + 0.02);
        fx.stop = () => { if (!fx.on) return; fx.on = false; wg.visible = false; sfx(fx.id, 'shower', false); };
        fx.pose = 'shower'; fx.camPitch = 0.16; fx.camYaws = [125, 105, 145, 85, 165, 65]; fx.leave = () => { fx.stop(); robe(false); useCamBack(fx); };
        fx.update = dt => {
          if (!fx.on && fx.fog < 0.005) { if (fx.fog) { fx.fog = 0; glM.opacity = 0.13; glM.roughness = 0.05; glM.color.copy(c0); steam.forEach(q => { q.material.opacity = 0; }); } return; }
          fx.t += dt; fx.fog += ((fx.on ? 1 : 0) - fx.fog) * Math.min(1, dt * (fx.on ? 0.45 : 0.3)); shKick(2);
          glM.opacity = 0.13 + 0.34 * fx.fog; glM.roughness = 0.05 + 0.6 * fx.fog; glM.color.copy(c0).lerp(cW, fx.fog);
          steam.forEach((q, i) => { const ph = (fx.t * 0.16 + i / 7) % 1; q.position.set(hx + 0.1 + Math.sin(i * 2.4 + fx.t * 0.3) * 0.28, 0.35 + ph * 1.9, hz + 0.1 + Math.cos(i * 1.7) * 0.2); q.scale.setScalar(0.55 + ph * 0.9); q.material.opacity = Math.sin(ph * PI) * 0.2 * fx.fog; });
          if (!fx.on) return;
          for (let i = 0; i < N; i++) { const d = dr[i], fr = (fx.t * d[3] * 1.2 + d[2]) % 1, y = 2.075 - fr * 2.06, rad = d[1] * (0.1 + 0.17 * fr), x = hx + Math.cos(d[0]) * rad, z = hz + Math.sin(d[0]) * rad, o = i * 6; pos[o] = x; pos[o + 1] = y; pos[o + 2] = z; pos[o + 3] = x; pos[o + 4] = y - 0.11; pos[o + 5] = z; }
          lg.attributes.position.needsUpdate = true;
          for (let i = 0; i < SP; i++) { const a = Math.random() * 6.2832, rr = Math.sqrt(Math.random()) * 0.3; sp[i * 3] = hx + Math.cos(a) * rr; sp[i * 3 + 1] = 0.015 + Math.random() * 0.07; sp[i * 3 + 2] = hz + Math.sin(a) * rr; }
          sg.attributes.position.needsUpdate = true;
        };
        fx.act = () => { if (fx.on) return standUp(); const go = () => { player.state = 'use'; player.on = null; player.useFx = fx; player.back = door; player.x = inn[0]; player.z = inn[1]; player.yaw = g.rotation.y + PI; camYaw = view === 'first' ? player.yaw : Math.atan2(inn[0] - door[0], inn[1] - door[1]); fx.on = true; fx.t = 0; wg.visible = true; sfx(fx.id, 'shower', true); wantAvatar(); robe(true); useCam(fx); }; if (Math.hypot(door[0] - player.x, door[1] - player.z) > 1.0) walkTo(door[0], door[1], go); else go(); };
        fx.label = () => '洗澡<small>　淋浴间</small>';
        waters.push(fx); fixtures.push({ x: door[0], z: door[1], r: 0.6, tx: inn[0], tz: inn[1], act: fx.act, label: fx.label });
      }
    } else if (kind === 'vanity') { // 悬挂浴室柜 + 厚白台面 + 台下盆 + 台面龙头 + 背光镜（按实景：木纹抽屉上面一整块白色厚台面，盆嵌在台面里）
      const n = w >= 1.5 ? 2 : 1, cols = Math.max(2, Math.round(w / 0.56)), cw = w / cols, top = 0.9, W = w + 0.04, zF = dep / 2 + 0.02, hw = Math.min(0.24, w / 2 - 0.14), z0 = zb + 0.15, z1 = dep / 2 - 0.05, zm = (z0 + z1) / 2, xs = [];
      for (let i = 0; i < n; i++) xs.push(n === 1 ? 0 : (i ? 1 : -1) * w / 4);
      bx(w, 0.4, dep - 0.02, oakG, 0, 0.56, -0.01); bx(w - 0.06, 0.006, dep - 0.1, BM.glow, 0, 0.356, 0).castShadow = false;
      for (let i = 0; i < cols; i++) for (let j = 0; j < 2; j++) { const x = -w / 2 + cw * (i + 0.5), y = 0.462 + j * 0.196; bx(cw - 0.006, 0.19, 0.018, oakG, x, y, dep / 2 - 0.009); }
      bx(W, 0.14, z0 - zb, BM.cer, 0, 0.83, (zb + z0) / 2); bx(W, 0.14, zF - z1, BM.cer, 0, 0.83, (z1 + zF) / 2);
      let xl = -W / 2; xs.forEach(x => { bx(x - hw - xl, 0.14, z1 - z0, BM.cer, (xl + x - hw) / 2, 0.83, zm); xl = x + hw; }); bx(W / 2 - xl, 0.14, z1 - z0, BM.cer, (xl + W / 2) / 2, 0.83, zm);
      xs.forEach(x => {
        const zf = zb + 0.085; bx(hw * 2 + 0.01, 0.02, z1 - z0 + 0.01, BM.cer, x, 0.79, zm); cy(0.02, 0.02, 0.004, BM.chrome, x, 0.802, zm - 0.03);
        cy(0.022, 0.025, 0.03, BM.chrome, x, top + 0.015, zf); cy(0.014, 0.015, 0.15, BM.chrome, x, top + 0.09, zf); pipe([[x, top + 0.16, zf], [x, top + 0.182, zf + 0.05], [x, top + 0.168, zf + 0.11], [x, top + 0.138, zf + 0.132]], 0.0095, BM.chrome);
        const lv = cy(0.005, 0.005, 0.06, BM.chrome, x + 0.028, top + 0.178, zf, 10); lv.rotation.z = PI / 2 - 0.35; cy(0.016, 0.016, 0.012, BM.chrome, x, top + 0.172, zf);
      });
      { const zf = zb + 0.085, fx = tapFx(xs.map(x => tapStream(g, x, top + 0.13, 0.802, zf + 0.132)), '洗手台'), at = toW(0, dep / 2 + 0.4), tg = toW(0, 0); xs.forEach(x => { const q = toW(x, zf + 0.132 + 0.012), st = toW(x, dep / 2 + 0.17), bk = toW(x, dep / 2 + 0.42), wx = washStation(fx, { pose: 'wash', exit: '关水', at: st, back: bk, yaw: Math.atan2(q[0] - st[0], q[1] - st[1]), hand: new T.Vector3(q[0], 0.945, q[1]), F: [(q[0] - st[0]) / Math.hypot(q[0] - st[0], q[1] - st[1]), (q[1] - st[1]) / Math.hypot(q[0] - st[0], q[1] - st[1])], bot: 0.805, label: () => '洗手<small>　洗手台</small>' }); fixtures.push({ x: bk[0], z: bk[1], r: 0.55, tx: q[0], tz: q[1], act: wx.begin, label: wx.label }); }); }
      const mw = Math.min(w - 0.12, n * 0.82), mx = 0; bx(mw + 0.05, 0.85, 0.006, BM.glow, mx, 1.55, zb + 0.012).castShadow = false; bx(mw, 0.8, 0.014, BM.mirror, mx, 1.55, zb + 0.022);
      const ax = n === 1 ? w / 2 - 0.1 : 0; cy(0.027, 0.03, 0.12, BM.amber, ax, top + 0.06, zb + 0.09); cy(0.007, 0.007, 0.045, BM.black, ax, top + 0.142, zb + 0.09, 10); bx(0.008, 0.008, 0.04, BM.black, ax, top + 0.165, zb + 0.108);
      if (n === 2 || w >= 1.0) { const tx = n === 1 ? -(w / 2 - 0.16) : 0; [0, 1, 2].forEach(k => sdf([['b', tx, top + 0.022 + k * 0.04, 0.05, 0.115 - k * 0.004, 0.018, 0.08, 0.016, 0]], BM.towel, 0.01)); }
    } else if (kind === 'tub') { // 嵌入式浴缸：圆角缸体，墙上是龙头、升降杆和顶喷，外侧一片固定玻璃
      const rr = (ww, dd, r) => { const sh = new T.Shape(), x = -ww / 2, y = -dd / 2; sh.moveTo(x + r, y); sh.lineTo(x + ww - r, y); sh.absarc(x + ww - r, y + r, r, -PI / 2, 0, false); sh.lineTo(x + ww, y + dd - r); sh.absarc(x + ww - r, y + dd - r, r, 0, PI / 2, false); sh.lineTo(x + r, y + dd); sh.absarc(x + r, y + dd - r, r, PI / 2, PI, false); sh.lineTo(x, y + r); sh.absarc(x + r, y + r, r, PI, 1.5 * PI, false); return sh; };
      const H = 0.56, outer = rr(w, dep, 0.06), inner = rr(w - 0.12, dep - 0.12, 0.09); outer.holes.push(inner);
      const shell = put(new T.ExtrudeGeometry(outer, { depth: H - 0.012, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 3, curveSegments: 16 }), BM.cer); shell.rotation.x = -PI / 2;
      const floor = put(new T.ShapeGeometry(rr(w - 0.1, dep - 0.1, 0.09), 16), BM.cer, 0, 0.12, 0); floor.rotation.x = -PI / 2;
      const xe = -w / 2 + 0.3; cy(0.02, 0.02, 0.004, BM.chrome, xe, 0.123, 0); const ov = cy(0.025, 0.025, 0.006, BM.chrome, -w / 2 + 0.064, 0.4, 0); ov.rotation.z = PI / 2;
      const mix = cy(0.021, 0.021, 0.2, BM.chrome, xe, 0.78, zb + 0.045); mix.rotation.z = PI / 2; [-0.115, 0.115].forEach(k => { const hd = cy(0.024, 0.024, 0.03, BM.chrome, xe + k, 0.78, zb + 0.045); hd.rotation.z = PI / 2; const l = cy(0.006, 0.006, 0.06, BM.chrome, xe + k, 0.81, zb + 0.05, 10); });
      pipe([[xe, 0.77, zb + 0.05], [xe, 0.76, zb + 0.13], [xe, 0.72, zb + 0.16]], 0.013, BM.chrome);
      cy(0.011, 0.011, 1.3, BM.chrome, xe, 1.45, zb + 0.045); pipe([[xe, 2.09, zb + 0.045], [xe, 2.13, zb + 0.1], [xe, 2.13, zb + 0.3], [xe, 2.1, zb + 0.33]], 0.011, BM.chrome); cy(0.115, 0.115, 0.012, BM.chrome, xe, 2.09, zb + 0.33, 40);
      cy(0.022, 0.03, 0.09, BM.chrome, xe + 0.07, 1.33, zb + 0.07).rotation.x = 0.5; bx(0.03, 0.05, 0.03, BM.chrome, xe + 0.035, 1.3, zb + 0.045);
      const gl = bx(0.85, 1.45, 0.01, WM.glass, -w / 2 + 0.425, H + 0.725, dep / 2 - 0.04); gl.castShadow = false; gl.userData.glass = true; bx(0.85, 0.02, 0.022, BM.chrome, -w / 2 + 0.425, H + 0.01, dep / 2 - 0.04); bx(0.02, 1.45, 0.022, BM.chrome, -w / 2 + 0.012, H + 0.725, dep / 2 - 0.04);
      [0, 1].forEach(k => sdf([['b', w / 2 - 0.22, H + 0.022 + k * 0.04, 0, 0.1, 0.018, 0.14, 0.016, 0]], BM.towel, 0.01));
    }
    return g;
  }
  const vBox = new T.Vector3(); let frameN = 0, firstFrame = false; const LIB = false; if ($('btnHelp')) $('btnHelp').addEventListener('click', () => $('hint').classList.toggle('gone')); // 只按方案卖：家具库入口关掉
  const player = { x: 0, z: 0, yaw: 0, state: 'walk', seatY: 0, phase: 0, moving: 0, on: null };
  let selected = null, near = null, placing = null, panelMode = null;
  const keys = {}; const joy = { x: 0, y: 0 };
  const LS = 'hbt-walk-v18-';
  const store = { get(k) { try { return JSON.parse(localStorage.getItem(LS + k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(LS + k, JSON.stringify(v)); } catch (e) { } }, del(k) { try { localStorage.removeItem(LS + k); } catch (e) { } } };

  // ---------- 小工具 ----------
  function mesh(geo, mat, x, y, z, cast) { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = cast !== false; m.receiveShadow = true; return m; }
  function boxAt(x0, z0, x1, z1, y0, h, mat, cast) { return mesh(new T.BoxGeometry(x1 - x0, h, z1 - z0), mat, (x0 + x1) / 2, y0 + h / 2, (z0 + z1) / 2, cast); }
  function flat(x0, z0, x1, z1, y, mat, tile) {
    const g = new T.PlaneGeometry(x1 - x0, z1 - z0); g.rotateX(-PI / 2); g.translate((x0 + x1) / 2, y, (z0 + z1) / 2);
    const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / tile, p.getZ(i) / tile);
    const m = new T.Mesh(g, mat); m.receiveShadow = true; m.userData.floor = true; return m;
  }
  const wdesc = (x0, z0, x1, z1) => { const w = x1 - x0, d = z1 - z0; return { cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, along: Math.max(w, d) / Math.max(0.01, Math.min(w, d)) > 3 ? (w > d ? 'x' : 'z') : 'b' }; };
  const reg = (m, y0, h, desc, o) => { tall.push(Object.assign({ m, y0, h, desc, py: m.position.y, cutH: 0.28, t: 0, done: 0 }, o || {})); return m; };
  // 模拟人生式的“墙体剖切”：挡在镜头和人物之间的墙自动降成矮墙
  function updateCut(dt, snap) {
    const on = orbit(), f = on ? focus : camF, cdx = -Math.sin(camYaw), cdz = -Math.cos(camYaw), all = on && (view === 'build' ? buildPitch : livePitch) > 1.3;
    for (let i = 0; i < tall.length; i++) {
      const e = tall[i], d = e.desc; let tg = 0;
      if (on) { const v = d.along === 'x' ? (d.cz - f[1]) * cdz : d.along === 'z' ? (d.cx - f[0]) * cdx : (d.cx - f[0]) * cdx + (d.cz - f[1]) * cdz, face = d.along === 'x' ? Math.abs(cdz) : d.along === 'z' ? Math.abs(cdx) : 1; tg = all || !(v < -0.3 && face > 0.42) ? 1 : 0; }
      if (e.t === tg && e.done) continue;
      e.t = snap ? tg : e.t + (tg - e.t) * Math.min(1, dt * 9); if (Math.abs(e.t - tg) < 0.004) e.t = tg; e.done = e.t === tg ? 1 : 0;
      if (e.hide || e.y0 >= e.cutH) { e.m.visible = e.t < 0.5; continue; }
      const nh = e.h + (e.cutH - e.y0 - e.h) * e.t; e.m.scale.y = nh / e.h; if (!e.base) e.m.position.y = e.y0 + nh / 2;
    }
    for (let i = 0; i < items.length; i++) { const it = items[i]; if (it.cat.wall) it.g.visible = !(on && (all || Math.sin(it.g.rotation.y) * cdx + Math.cos(it.g.rotation.y) * cdz < 0.42 || ((it.g.position.x - f[0]) * cdx + (it.g.position.z - f[1]) * cdz) > -0.1)); }
  }
  function setCeil() { const real = !orbit(); worldG.visible = real; shafts.forEach(m => { m.visible = real; }); scene.background = real ? bgSky : bgStudio; if (tableG) tableG.visible = !real; ceilMeshes.forEach(m => { m.material = real ? WM.ceil : WM.ghost; }); if (ceilDeco) ceilDeco.visible = real; if (ceilG) ceilG.traverse(o => { if (o.userData.bulk) o.visible = real; }); if (gridG) gridG.visible = view === 'build'; if (labelG) labelG.visible = view === 'build'; }
  function label(text) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 192; const g = c.getContext('2d'); g.scale(2, 2);
    g.font = '500 40px "Inter Tight","PingFang SC","Noto Sans SC","Noto Sans Arabic",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#fff6ea'; const w = Math.min(248, g.measureText(text).width + 48), x = 128 - w / 2; g.beginPath(); g.moveTo(x + 32, 16); g.arcTo(x + w, 16, x + w, 80, 32); g.arcTo(x + w, 80, x, 80, 32); g.arcTo(x, 80, x, 16, 32); g.arcTo(x, 16, x + w, 16, 32); g.fill(); g.fillStyle = '#1a1816'; g.fillText(text, 128, 50, 226);
    const s = new T.Sprite(new T.SpriteMaterial({ map: (t => { t.encoding = T.sRGBEncoding; return t; })(new T.CanvasTexture(c)), depthTest: false, fog: false, toneMapped: false })); { const k = innerHeight > innerWidth * 1.3 ? 1.75 : 1.15; s.scale.set(1.5 * k, 0.56 * k, 1); }; s.renderOrder = 10; return s;
  }
  function disposeTree(o) { o.traverse(m => { if (m.geometry && !(m.geometry.userData && m.geometry.userData.shared)) m.geometry.dispose(); }); }

  // ---------- 合并小零件 ----------
  // 橱柜、衣柜、洁具、家具大多由几十上百个小方块小圆柱拼成，每块都要单独画一次，手机和旧电脑主要卡在这里。
  // 这里把同一组里材质相同、自己不会单独动的小零件并成一个网格：画面不变，绘制次数少一大半。
  // 顶点多的曲面（靠垫、陶瓷洁具）本来就是一件画一次，不并，免得多占内存。网址带 ?nopack 可以关掉，对比用。
  const PACK_MAX = 2000, packOn = !/[?&]nopack/.test(location.search);
  function pack(root, deep, held) {
    if (!packOn) return 0;
    const buckets = new Map();
    const ok = o => {
      if (o.isInstancedMesh || o.isSkinnedMesh || !o.visible || o.children.length || o.renderOrder || held.has(o) || !o.frustumCulled) return false;
      const m = o.material, ge = o.geometry, at = ge && ge.attributes; if (!m || Array.isArray(m) || m.transparent || m.vertexColors || m.blending !== T.NormalBlending) return false;
      if (!at || !at.position || !at.normal || at.position.count > PACK_MAX || at.position.count < 3 || (ge.morphAttributes && ge.morphAttributes.position) || ge.drawRange.count !== Infinity) return false;
      for (const k in o.userData) if (k !== 'item') return false;
      if (BK.ok && root === unitG && /^(Box|Plane|Shape)Geometry$/.test(ge.type) && (m === WM.wall || m === WM.ceil || m === WM.tile || m === WM.wood || m === WM.bathf || m === WM.btile || m === WM.deck)) { if (!ge.boundingBox) ge.computeBoundingBox(); const s = ge.boundingBox.getSize(new T.Vector3()); if (Math.max(s.x * s.y, s.y * s.z, s.x * s.z) > 0.3) return false; } // 大墙面各留一块，光照贴图才能一面墙一张
      return true;
    };
    const walk = (node, mat, scope) => {
      node.children.slice().forEach(ch => {
        ch.updateMatrix();
        if (ch.isMesh) {
          if (!ok(ch)) return; const own = Object.prototype.hasOwnProperty.call(ch, 'raycast'), key = scope.uuid + '|' + ch.material.uuid + '|' + (ch.castShadow ? 1 : 0) + (ch.receiveShadow ? 1 : 0) + (own ? 1 : 0) + (ch.geometry.attributes.uv ? 1 : 0);
          let b = buckets.get(key); if (!b) buckets.set(key, b = { scope, list: [], own }); b.list.push({ o: ch, m: mat ? mat.clone().multiply(ch.matrix) : ch.matrix.clone() }); return;
        }
        if (!ch.visible || !(ch.type === 'Group' || ch.type === 'Object3D') || ch === labelG || ch === gridG || ch === tableG) return;
        if (deep && !held.has(ch)) walk(ch, mat ? mat.clone().multiply(ch.matrix) : ch.matrix.clone(), scope); else walk(ch, null, ch);
      });
    };
    walk(root, null, root);
    let saved = 0; const v = new T.Vector3(), nm = new T.Matrix3();
    buckets.forEach(b => {
      if (b.list.length < 2) return; let nv = 0, ni = 0; b.list.forEach(e => { const ge = e.o.geometry; nv += ge.attributes.position.count; ni += ge.index ? ge.index.count : ge.attributes.position.count; });
      const o0 = b.list[0].o, hasUv = !!o0.geometry.attributes.uv, P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), UV = hasUv ? new Float32Array(nv * 2) : null, I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let vo = 0, io = 0;
      b.list.forEach(e => {
        const ge = e.o.geometry, p = ge.attributes.position, n = ge.attributes.normal, u = ge.attributes.uv, c = p.count, flip = e.m.determinant() < 0; nm.getNormalMatrix(e.m);
        for (let i = 0; i < c; i++) {
          v.set(p.getX(i), p.getY(i), p.getZ(i)).applyMatrix4(e.m); P[(vo + i) * 3] = v.x; P[(vo + i) * 3 + 1] = v.y; P[(vo + i) * 3 + 2] = v.z;
          v.set(n.getX(i), n.getY(i), n.getZ(i)).applyMatrix3(nm).normalize(); N[(vo + i) * 3] = v.x; N[(vo + i) * 3 + 1] = v.y; N[(vo + i) * 3 + 2] = v.z;
          if (UV) { UV[(vo + i) * 2] = u.getX(i); UV[(vo + i) * 2 + 1] = u.getY(i); }
        }
        const ix = ge.index, k = ix ? ix.count : c; for (let i = 0; i + 2 < k; i += 3) { const a = ix ? ix.getX(i) : i, bb = ix ? ix.getX(i + 1) : i + 1, cc = ix ? ix.getX(i + 2) : i + 2; I[io + i] = vo + a; I[io + i + 1] = vo + (flip ? cc : bb); I[io + i + 2] = vo + (flip ? bb : cc); }
        vo += c; io += k - k % 3;
      });
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); if (UV) g.setAttribute('uv', new T.BufferAttribute(UV, 2)); g.setIndex(new T.BufferAttribute(io < ni ? I.slice(0, io) : I, 1));
      const m = new T.Mesh(g, o0.material); m.castShadow = o0.castShadow; m.receiveShadow = o0.receiveShadow; if (b.own) m.raycast = () => { }; if (o0.userData.item) m.userData.item = o0.userData.item;
      b.list.forEach(e => { e.o.parent.remove(e.o); }); b.scope.add(m); saved += b.list.length - 1;
    });
    return saved;
  }
  // 一件家具整件并：会开合的柜门、电视屏幕、可以单独换面的餐桌台面留着不并
  function packItem(it) {
    const held = new Set(), P = it.parts, F = it.fin; (P.doors || []).forEach(d => held.add(d.pivot)); if (P.spin) held.add(P.spin); if (P.screen) held.add(P.screen.mesh); if (F && F.top) F.top.ms.forEach(o => held.add(o));
    if (!pack(it.g, true, held) || !F) return;
    const by = m0 => { const a = []; it.g.traverse(o => { if (o.isMesh && o.material === m0) a.push(o); }); return a; };
    ['soft', 'wood', 'stone'].forEach(k => { if (F[k]) F[k].ms = by(F[k].m0); });
  }
  // 户型里固定的东西（橱柜门缝拉手、电器面板、衣柜、洁具、吊顶灯、踢脚线）：每一组各自并；墙、玻璃、天花、会动的门都不碰
  function packShell() {
    // 墙体只投影不显示的那一层（每面墙一块）也并成一块；它们登记在 noAO 里，并完把名单换成新的
    const gh = new Set(noAO.filter(m => m.isMesh && m.material === WM.ghost && m.parent === unitG));
    const held = new Set([].concat(noAO.filter(m => !gh.has(m)), ceilMeshes, occluders, shafts, tall.map(e => e.m), sliders.map(s => s.pane), autoDoors.map(d => d.pv), fridgeDoors)); if (refl) held.add(refl);
    perf.packed = pack(unitG, false, held);
    noAO = noAO.filter(m => m.parent); unitG.children.forEach(c => { if (c.isMesh && c.material === WM.ghost && noAO.indexOf(c) < 0) noAO.push(c); });
  }

  // ---------- 搭建户型 ----------
  let bakeShell = [];
  function buildUnit(key, fresh) {
    shKick(90); perf.skip = 120; perf.n = perf.t = 0; waters.forEach(w => w.stop()); waters.length = 0; fridgeDoors = []; tvIt = null; UP.fx = null; UP.w = 0; if (player) { player.useFx = null; player.back = null; }
    if (placing) endPlace(false);
    while (unitG.children.length) { const c = unitG.children[0]; unitG.remove(c); disposeTree(c); }
    unit = U[key]; tall = []; path = null; pending = null; dragIt = null; focus[0] = (unit.focus || unit.center)[0]; focus[1] = (unit.focus || unit.center)[1]; topH = Math.min(44, unit.span * 1.4 * Math.max(1, 0.95 / (window.innerWidth / Math.max(1, window.innerHeight)))); liveDist = (unit.camDist || 12) * Math.max(1, 1.25 / (window.innerWidth / Math.max(1, window.innerHeight))); // 竖屏手机视野窄，俯瞰要拉远才能看全整套房
    ceilMeshes = []; noAO = []; shafts = []; hideMenu(); colliders = []; circles = []; occluders = []; items = []; fixtures = []; sliders = []; selected = null; near = null;
    const H = unit.ceil;
    gridG = new T.Group(); unitG.add(gridG);
    tableG = new T.Group(); unitG.add(tableG);
    { const tp = new T.Mesh(new T.CircleGeometry(60, 48), new T.MeshBasicMaterial({ color: bgStudio, fog: false })); tp.rotation.x = -PI / 2; tp.position.set(unit.center[0], -0.52, unit.center[1]); tp.raycast = () => { }; tableG.add(tp);
      const sh = blob(unit.span * 1.25, unit.span * 1.5, unit.center[0], unit.center[1]); sh.position.y = -0.51; sh.material = aoM; tableG.add(sh); }
    unit.floors.forEach(f => {
      unitG.add(flat(f[0], f[1], f[2], f[3], f[4] === 'deck' ? -0.02 : f[4] === 'bathf' || f[4] === 'wood' ? 0.003 : 0, WM[f[4]], f[4] === 'deck' ? 0.6 : 1.2));
      unitG.add(boxAt(f[0], f[1], f[2], f[3], -0.5, 0.47, WM.slab, false));
      if (f[4] === 'tile') gridG.add(flat(f[0], f[1], f[2], f[3], 0.005, WM.grid, 0.5));
    });
    ceilG = new T.Group(); unitG.add(ceilG); ceilDeco = new T.Group(); unitG.add(ceilDeco);
    unit.ceils.forEach(c => { const m = boxAt(c[0], c[1], c[2], c[3], H, 0.2, WM.ceil); ceilG.add(m); ceilMeshes.push(m); noAO.push(m); occluders.push(m); });
    // 吊顶：四周跌级 + 灯槽 + 筒灯 + 空调出风口
    unit.ceils.forEach(c => { const w = c[2] - c[0], d = c[3] - c[1]; if (Math.min(w, d) < 2.4 || BK.ok) return; const bw = 0.34, th = 0.07, y = H - th, glow = new T.MeshBasicMaterial({ color: 0xffe6bf });
      [[c[0], c[1], c[2], c[1] + bw], [c[0], c[3] - bw, c[2], c[3]], [c[0], c[1] + bw, c[0] + bw, c[3] - bw], [c[2] - bw, c[1] + bw, c[2], c[3] - bw]].forEach(r => ceilDeco.add(boxAt(r[0], r[1], r[2], r[3], y, th, WM.ceil, false)));
      [[c[0] + bw, c[1] + bw, c[2] - bw, c[1] + bw + 0.02], [c[0] + bw, c[3] - bw - 0.02, c[2] - bw, c[3] - bw], [c[0] + bw, c[1] + bw, c[0] + bw + 0.02, c[3] - bw], [c[2] - bw - 0.02, c[1] + bw, c[2] - bw, c[3] - bw]].forEach(r => ceilDeco.add(boxAt(r[0], r[1], r[2], r[3], H - 0.03, 0.012, glow, false)));
      const nx = Math.max(1, Math.round((w - 2 * bw - 0.6) / 1.5)), nz = Math.max(1, Math.round((d - 2 * bw - 0.6) / 1.5));
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const x = c[0] + bw + 0.5 + (w - 2 * bw - 1.0) * (nx === 1 ? 0.5 : i / (nx - 1)), z = c[1] + bw + 0.5 + (d - 2 * bw - 1.0) * (nz === 1 ? 0.5 : j / (nz - 1)); ceilDeco.add(mesh(new T.CylinderGeometry(0.038, 0.038, 0.006, 20), glow, x, H - 0.003, z, false)); const ring = mesh(new T.TorusGeometry(0.046, 0.007, 8, 24), WM.ceil, x, H - 0.002, z, false); ring.rotation.x = PI / 2; ceilDeco.add(ring); }
      const gx = (c[0] + c[2]) / 2, grille = new T.MeshStandardMaterial({ color: 0x2a2826, roughness: 0.6 }); ceilDeco.add(boxAt(gx - 0.55, c[1] + 0.1, gx + 0.55, c[1] + 0.25, y - 0.004, 0.004, grille, false)); for (let k = 0; k < 6; k++) ceilDeco.add(boxAt(gx - 0.55, c[1] + 0.106 + k * 0.024, gx + 0.55, c[1] + 0.114 + k * 0.024, y - 0.009, 0.005, WM.ceil, false));
    });
    // 室内门：在墙上开洞，门扇走近自动打开
    let solids = unit.solids.slice(); autoDoors = [];
    const bathZ = (unit.zones || []).filter(z => /卫/.test(z[0]));
    const bathTile = (m, s, y0, h) => { // 卫生间里朝内的墙面贴一层大板砖；挂在墙体下面，俯瞰时跟着墙一起降下去
      const cx = (s[0] + s[2]) / 2, cz = (s[1] + s[3]) / 2;
      bathZ.forEach(z => [['z', s[1], -1], ['z', s[3], 1], ['x', s[0], -1], ['x', s[2], 1]].forEach(f => {
        const ax = f[0] === 'z', a0 = Math.max(ax ? s[0] : s[1], ax ? z[1] : z[2]), a1 = Math.min(ax ? s[2] : s[3], ax ? z[3] : z[4]); if (a1 - a0 < 0.08) return;
        const pc = f[1] + f[2] * 0.1, lo = ax ? z[2] : z[1], hi = ax ? z[4] : z[3]; if (pc < lo - 0.05 || pc > hi + 0.05) return;
        const g = new T.PlaneGeometry(a1 - a0, h), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (a0 + uv.getX(i) * (a1 - a0)) / 1.2, (y0 + uv.getY(i) * h) / 0.6);
        const p = new T.Mesh(g, WM.btile); if (ax) { p.position.set((a0 + a1) / 2 - cx, 0, f[1] + f[2] * 0.003 - cz); p.rotation.y = f[2] > 0 ? 0 : PI; } else { p.position.set(f[1] + f[2] * 0.003 - cx, 0, (a0 + a1) / 2 - cz); p.rotation.y = f[2] > 0 ? PI / 2 : -PI / 2; }
        p.receiveShadow = true; p.raycast = () => { }; m.add(p);
      }));
    };
    const lineSteps = (a, b, h, skip) => { const len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(len / 0.09); for (let i = 0; i <= n; i++) { const t = i / n; if (skip && t > skip[0] && t < skip[1]) continue; const x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; solids.push([x - 0.05, z - 0.05, x + 0.05, z + 0.05, { h, mat: 'wall', fx: 'hide' }]); } };
    (unit.slants || []).forEach(s => lineSteps(s.a, s.b, 2.4, s.door));
    (unit.arcs || []).forEach(a => { const rm = a.r - (a.t || 0.12) / 2, n = Math.ceil((a.a1 - a.a0) * rm / 0.09); for (let i = 0; i <= n; i++) { const th = a.a0 + (a.a1 - a.a0) * i / n, x = a.cx + rm * Math.cos(th), z = a.cz + rm * Math.sin(th); solids.push([x - 0.06, z - 0.06, x + 0.06, z + 0.06, { h: 2.4, mat: 'wall', fx: 'hide' }]); } }); // 栏杆不需要碰撞体：地面范围本身就把人挡在阳台里
    (unit.doors || []).forEach(d => {
      if (d[4]) return; const ns = d[3] === 's' || d[3] === 'n', sg = (d[3] === 's' || d[3] === 'e') ? 1 : -1, px = d[0] - (ns ? 0 : sg * 0.06), pz = d[1] - (ns ? sg * 0.06 : 0), a0 = (ns ? d[0] : d[1]) - d[2] / 2, a1 = a0 + d[2];
      const i = solids.findIndex(w => !(w[4] && (w[4].mat || w[4].y0 || w[4].h)) && px > w[0] && px < w[2] && pz > w[1] && pz < w[3] && (ns ? w[0] <= a0 + 0.01 && w[2] >= a1 - 0.01 : w[1] <= a0 + 0.01 && w[3] >= a1 - 0.01)); if (i < 0) return;
      const w = solids[i], parts = ns ? [[w[0], w[1], a0, w[3]], [a1, w[1], w[2], w[3]], [a0, w[1], a1, w[3], { y0: 2.1 }]] : [[w[0], w[1], w[2], a0], [w[0], a1, w[2], w[3]], [w[0], a0, w[2], a1, { y0: 2.1 }]];
      solids.splice(i, 1, ...parts.filter(p => p[2] - p[0] > 0.02 && p[3] - p[1] > 0.02)); d.cut = { mid: ns ? (w[1] + w[3]) / 2 : (w[0] + w[2]) / 2, a0, w: w.slice(0, 4) };
    });
    // 水槽开孔：台面在盆口四周拆成四块，下面的柜体顶上让出盆的深度
    const KS = unit.kitchen && sinkRect(unit.kitchen); if (KS) solids = [].concat(...solids.map(s => { const o = s[4] || {}; if (o.mat !== 'stone' || KS[0] < s[0] || KS[1] < s[1] || KS[2] > s[2] || KS[3] > s[3]) return [s]; return [[s[0], s[1], s[2], KS[1], o], [s[0], KS[3], s[2], s[3], o], [s[0], KS[1], KS[0], KS[3], o], [KS[2], KS[1], s[2], KS[3], o]].filter(q => q[2] - q[0] > 0.001 && q[3] - q[1] > 0.001); }));
    solids.forEach(s => {
      const o = s[4] || {}, y0 = o.y0 || 0, h = o.h || (H - y0), m = boxAt(s[0], s[1], s[2], s[3], y0, h, WM[o.mat || 'wall']);
      if (KS && o.mat === 'cabw' && !y0 && KS[0] >= s[0] && KS[1] >= s[1] && KS[2] <= s[2] && KS[3] <= s[3]) { const lo = 0.655, w = [s[2] - s[0], s[3] - s[1]]; m.geometry.dispose(); m.geometry = new T.BoxGeometry(w[0], lo, w[1]); m.position.y = lo / 2; const t = 0.02; [[s[0], s[1], s[2], s[1] + t], [s[0], s[3] - t, s[2], s[3]], [s[0], s[1] + t, s[0] + t, s[3] - t], [s[2] - t, s[1] + t, s[2], s[3] - t]].forEach(q => unitG.add(boxAt(q[0], q[1], q[2], q[3], lo, h - lo, WM[o.mat]))); }
      const ds = o.g ? { cx: o.g[0], cz: o.g[1], along: 'b' } : wdesc(s[0], s[1], s[2], s[3]); unitG.add(m); if (!s[4] && s[2] - s[0] > 0.05 && s[3] - s[1] > 0.05) { const wx = (s[0] + s[2]) / 2, wz = (s[1] + s[3]) / 2, inWood = unit.floors.some(f => f[4] === 'wood' && wx > f[0] - 0.3 && wx < f[2] + 0.3 && wz > f[1] - 0.3 && wz < f[3] + 0.3), sk = boxAt(s[0] - 0.011, s[1] - 0.011, s[2] + 0.011, s[3] + 0.011, 0, 0.09, inWood ? oakG : WM.skirt); sk.castShadow = false; sk.raycast = () => { }; unitG.add(sk); } if (o.mat === 'appl' && o.front) unitG.add(appliance(s, y0, h, o.front, m, o.kind)); if (o.df) unitG.add(cabinetDeco(s, y0, h, o.df)); if (o.mat === 'cab' && y0 >= 1.3 && o.df) { const sp = splash(s, y0, o.df); unitG.add(sp); noAO.push(sp.children[1]); } if (o.fx) { m.visible = false; if (o.fx !== 'hide') unitG.add(bathFixture(o.fx, s, o.front)); }
      if (!o.nc && (!o.mat || h > 1.5)) { m.castShadow = false; const gh = boxAt(s[0], s[1], s[2], s[3], y0, h, WM.ghost); gh.receiveShadow = false; gh.raycast = () => { }; unitG.add(gh); noAO.push(gh); }
      if (!o.mat) {
        reg(m, y0, h, ds); if (bathZ.length) bathTile(m, s, y0, h);
        if (!y0 && h > 2) {
          unitG.add(boxAt(s[0] - 0.012, s[1] - 0.012, s[2] + 0.012, s[3] + 0.012, 0, 0.09, WM.base, false));
          const e = 0.3, mx = (s[0] + s[2]) / 2, mz = (s[1] + s[3]) / 2, x0 = s[0] - (onFloor(s[0] - e, mz) ? e : 0), x1 = s[2] + (onFloor(s[2] + e, mz) ? e : 0), z0 = s[1] - (onFloor(mx, s[1] - e) ? e : 0), z1 = s[3] + (onFloor(mx, s[3] + e) ? e : 0);
          const ao = blob(x1 - x0, z1 - z0, (x0 + x1) / 2, (z0 + z1) / 2); ao.material = aoM; ao.position.y = 0.007; ao.userData.glass = true; if (!BK.ok) unitG.add(ao);
        }
      }
      else if ((y0 >= 1 || h > 1.5) && o.kind !== 'fridgeInt') reg(m, y0, h, ds, { cutH: 0.9 });
      if (!o.nc && y0 < 1) colliders.push({ x: (s[0] + s[2]) / 2, z: (s[1] + s[3]) / 2, w: s[2] - s[0], d: s[3] - s[1], rot: 0 });
      if (h > 1.8 && !o.nc) occluders.push(m);
    });
    (unit.arcs || []).forEach(a => { const t = a.t || 0.12, ring = (ro, ri, h) => { const sh = new T.Shape(); sh.absarc(0, 0, ro, a.a0, a.a1, false); sh.absarc(0, 0, ri, a.a1, a.a0, true); const g = new T.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false, curveSegments: 32 }); g.rotateX(PI / 2); g.translate(a.cx, h / 2, a.cz); return g; }; // 几何体上下居中，和其它墙体一样由 reg 按中心点升降
      const am = (a.a0 + a.a1) / 2, ds = { cx: a.cx + a.r * 0.7 * Math.cos(am), cz: a.cz + a.r * 0.7 * Math.sin(am), along: 'b' }, m = mesh(ring(a.r, a.r - t, H), WM.wall, 0, H / 2, 0, true); unitG.add(reg(m, 0, H, ds)); occluders.push(m);
      const sk = mesh(ring(a.r + 0.012, a.r - 0.002, 0.09), oakG, 0, 0.045, 0, false); sk.raycast = () => { }; unitG.add(sk); });
    unit.cyls.forEach(c => { const m = mesh(new T.CylinderGeometry(c[2], c[2], H, 32), WM.wall, c[0], H / 2, c[1]); unitG.add(reg(m, 0, H, { cx: (c[3] || c)[0], cz: (c[3] || c)[1], along: 'b' })); circles.push({ x: c[0], z: c[1], r: c[2] }); occluders.push(m); });
    unit.glass.forEach(g => addGlass(g[0], g[1], g[2], g[3], g[4] || {}, H));
    { const W = []; unit.glass.forEach(g => { if (g[4] && g[4].rail) return; const dx = g[2] - g[0], dz = g[3] - g[1], len = Math.hypot(dx, dz); if (len < 0.8) return; const n = Math.max(1, Math.round(len / 2.6)); for (let i = 0; i < n; i++) W.push([g[0] + dx * (i + 0.5) / n, g[1] + dz * (i + 0.5) / n, len / n / 2.4]); });
      W.sort((a, b) => b[2] - a[2]); GI.uWin.value.forEach((v, i) => { const w = W[i]; if (w) v.set(w[0], w[1], w[2], 0); else v.set(0, 0, 0, 0); }); }
    (unit.polys || []).forEach(p => { // 不规则的地面（斜墙里的三角地、折线形阳台）和它上面的天花
      const fg = new T.ShapeGeometry(new T.Shape(p.pts.map(q => new T.Vector2(q[0], -q[1])))); fg.rotateX(-PI / 2); const ps = fg.attributes.position, uv = fg.attributes.uv; for (let i = 0; i < ps.count; i++) uv.setXY(i, ps.getX(i) / 1.2, ps.getZ(i) / 1.2);
      const fm = new T.Mesh(fg, WM[p.mat]); fm.position.y = p.mat === 'deck' ? -0.02 : 0.003; fm.receiveShadow = true; fm.userData.floor = true; unitG.add(fm);
      const cg = new T.ShapeGeometry(new T.Shape(p.pts.map(q => new T.Vector2(q[0], q[1])))); cg.rotateX(PI / 2); const cm = new T.Mesh(cg, WM.ceil); cm.position.y = H; ceilG.add(cm); ceilMeshes.push(cm); noAO.push(cm); });
    const lineGroup = (a, b) => { const g = new T.Group(), dx = b[0] - a[0], dz = b[1] - a[1]; g.position.set(a[0], 0, a[1]); g.rotation.y = -Math.atan2(dz, dx); g.userData.len = Math.hypot(dx, dz); unitG.add(g); return g; };
    (unit.slants || []).forEach(s => { // 斜向的落地玻璃墙：固定玻璃 + 一扇平开门（按实景，门开着）
      const g = lineGroup(s.a, s.b), len = g.userData.len, B = (w, h, d, x, y, mat) => { const m = mesh(new T.BoxGeometry(w, h, d), mat, x, y, 0, false); g.add(m); return m; };
      (s.door ? [[0, s.door[0] * len], [s.door[1] * len, len]] : [[0, len]]).forEach(q => { const w = q[1] - q[0]; if (w < 0.08) return; const pane = B(w, 2.28, 0.03, q[0] + w / 2, 1.26, WM.glass); pane.userData.glass = true; pane.renderOrder = 2; noAO.push(pane); B(w, 0.12, 0.15, q[0] + w / 2, 0.06, WM.frame); const n = Math.max(1, Math.round(w / 1.5)); for (let i = 0; i <= n; i++) B(0.06, 2.4, 0.09, q[0] + w * i / n, 1.2, WM.frame); });
      B(len, H - 2.4, 0.14, len / 2, 2.4 + (H - 2.4) / 2, WM.wall); B(len, 0.06, 0.1, len / 2, 2.37, WM.frame);
      if (s.door) { const d0 = s.door[0] * len, d1 = s.door[1] * len, dw = d1 - d0, lf = new T.Group(); lf.position.set(d0, 0, 0); lf.rotation.y = -1.35; const fr = (w, h, x, y) => lf.add(mesh(new T.BoxGeometry(w, h, 0.05), WM.frame, x, y, 0, false)); fr(dw, 0.07, dw / 2, 2.3); fr(dw, 0.07, dw / 2, 0.035); fr(0.07, 2.33, 0.035, 1.17); fr(0.07, 2.33, dw - 0.035, 1.17); const gl = mesh(new T.BoxGeometry(dw - 0.14, 2.2, 0.02), WM.glass, dw / 2, 1.17, 0, false); gl.renderOrder = 2; noAO.push(gl); lf.add(gl); g.add(lf); } });
    (unit.rails || []).forEach(r => { const g = lineGroup(r[0], r[1]), len = g.userData.len, pane = mesh(new T.BoxGeometry(len, 1.1, 0.02), WM.glass, len / 2, 0.55, 0, false); pane.renderOrder = 2; noAO.push(pane); g.add(pane); g.add(mesh(new T.BoxGeometry(len, 0.035, 0.06), WM.railM, len / 2, 1.115, 0, false)); });
    sliders = []; if (unit.slider) addSlider(unit.slider, H); (unit.sliders || []).forEach(sl => addSlider(sl, H)); (unit.swings || []).forEach(sw => addSwing(sw, H));
    if (unit.balcony) {
      const b = unit.balcony, mk = (h, y, mat, open, side) => { const m = new T.Mesh(new T.CylinderGeometry(1, 1, h, 48, 1, !!open, -PI / 2, PI), mat); m.scale.set(b.rx, 1, b.rz); m.position.set(b.cx, y, b.z); m.receiveShadow = true; if (side) m.material = Object.assign(mat.clone(), { side: T.DoubleSide }); return m; };
      { const dk = mk(0.1, -0.07, WM.deck); dk.userData.floor = true; unitG.add(dk); } const bc = mk(0.2, H + 0.1, WM.ceil); ceilG.add(bc); ceilMeshes.push(bc); noAO.push(bc); unitG.add(mk(1.1, 0.55, WM.glass, true, true)); unitG.add(mk(0.035, 1.115, WM.railM, true, true));
    }
    { // 开关和插座面板：实景每扇门旁、床头和主墙上都是古铜色金属面板
      const plate = (x, y, z, face, n) => { const g = new T.Group(), k = n || 1; for (let i = 0; i < k; i++) { const ox = (i - (k - 1) / 2) * 0.093, a = mesh(new T.BoxGeometry(0.086, 0.086, 0.008), WM.plate, ox, 0, 0.004, false), b = mesh(new T.BoxGeometry(0.032, 0.046, 0.004), WM.plateD, ox, 0, 0.0085, false); a.raycast = b.raycast = () => { }; g.add(a); g.add(b); }
        g.position.set(x, y, z); g.rotation.y = face === 's' ? 0 : face === 'n' ? PI : face === 'e' ? PI / 2 : -PI / 2; unitG.add(reg(g, y - 0.05, 0.1, { cx: x, cz: z, along: face === 's' || face === 'n' ? 'x' : 'z' }, { hide: true })); };
      (unit.doors || []).forEach(d => { const c = d.cut; if (!c || !c.w) return; const ns = d[3] === 's' || d[3] === 'n', w = c.w, a0 = c.a0, a1 = a0 + d[2], lo = ns ? w[0] : w[1], hi = ns ? w[2] : w[3], t = hi - a1 >= 0.3 ? a1 + 0.17 : a0 - lo >= 0.3 ? a0 - 0.17 : null; if (t == null) return;
        if (ns) { plate(t, 1.2, w[1] - 0.001, 'n'); plate(t, 1.2, w[3] + 0.001, 's'); } else { plate(w[0] - 0.001, 1.2, t, 'w'); plate(w[2] + 0.001, 1.2, t, 'e'); } });
      (unit.plates || []).forEach(p => plate(p[0], p[3] || 0.3, p[1], p[2], p[4]));
    }
    (unit.doors || []).forEach(d => {
      const ns = d[3] === 's' || d[3] === 'n', sg = (d[3] === 's' || d[3] === 'e') ? 1 : -1, g = new T.Group();
      if (d.cut) {
        const pv = new T.Group(), base = ns ? 0 : -PI / 2; pv.position.set(ns ? d.cut.a0 : d.cut.mid, 0, ns ? d.cut.mid : d.cut.a0); pv.rotation.y = base;
        pv.add(mesh(new T.BoxGeometry(d[2] - 0.02, 2.08, 0.045), WM.door, d[2] / 2, 1.04, 0)); [-1, 1].forEach(k => pv.add(mesh(new T.BoxGeometry(0.025, 0.14, 0.03), WM.handle, d[2] - 0.09, 1.02, k * 0.04, false)));
        unitG.add(reg(pv, 0, 2.08, { cx: d[0], cz: d[1], along: ns ? 'x' : 'z' }, { base: true })); autoDoors.push({ pv, base, ang: (ns ? -sg : sg) * PI * 0.47, x: d[0], z: d[1], t: 0 }); return;
      }
      g.add(mesh(new T.BoxGeometry(d[2], 2.08, 0.04), d[4] ? WM.doorE : WM.door, 0, 1.04, 0, false));
      [-1, 1].forEach(k => { const rose = mesh(new T.CylinderGeometry(0.026, 0.026, 0.012, 24), WM.handle, d[2] / 2 - 0.08, 1.02, k * 0.026, false); rose.rotation.x = PI / 2; g.add(rose); g.add(mesh(new T.BoxGeometry(0.018, 0.018, 0.05), WM.handle, d[2] / 2 - 0.08, 1.02, k * 0.05, false)); g.add(mesh(new T.BoxGeometry(0.12, 0.016, 0.016), WM.handle, d[2] / 2 - 0.13, 1.02, k * 0.068, false)); });
      g.add(mesh(new T.BoxGeometry(d[2] + 0.12, 2.14, 0.02), WM.frame, 0, 1.07, -0.012, false));
      g.position.set(d[0] + (ns ? 0 : sg * 0.02), 0, d[1] + (ns ? sg * 0.02 : 0)); g.rotation.y = d[3] === 's' ? 0 : d[3] === 'n' ? PI : d[3] === 'e' ? PI / 2 : -PI / 2; unitG.add(reg(g, 0, 2.14, { cx: d[0], cz: d[1], along: ns ? 'x' : 'z' }, { base: true }));
    });
    (unit.leaves || []).forEach(l => { const m = mesh(new T.BoxGeometry(l[2], 2.08, 0.04), WM.door, l[0], 1.04, l[1]); m.rotation.y = l[3]; unitG.add(reg(m, 0, 2.08, { cx: l[0], cz: l[1], along: 'b' })); });
    unit.lights.forEach(l => {
      if (BK.ok) return; const p = new T.PointLight(0xffdcae, 0.3, 9, 2); p.position.set(l[0], H - 0.3, l[1]); unitG.add(p);
    });
    { // 天花：方形嵌入筒灯；厨房上方的吊顶包梁，侧面带空调出风口（按实景）
      const bulks = unit.bulk || [], trim = new T.MeshBasicMaterial({ color: 0xdcd8d0 }), glow = new T.MeshBasicMaterial({ color: new T.Color(2.6, 1.95, 1.25) }), under = (x, z) => bulks.some(b => x > b[0] && x < b[2] && z > b[1] && z < b[3]) ? H - 0.3 : H;
      (unit.lights || []).concat(unit.spots || []).forEach(l => { const y = under(l[0], l[1]) - 0.004, big = bathZ.some(z => l[0] > z[1] && l[0] < z[3] && l[1] > z[2] && l[1] < z[4]), a = big ? 0.3 : 0.13, b = big ? 0.25 : 0.085; // 卫生间实景是方形面板灯，其余是小筒灯
        ceilDeco.add(mesh(new T.BoxGeometry(a, 0.006, a), trim, l[0], y, l[1], false)); ceilDeco.add(mesh(new T.BoxGeometry(b, 0.008, b), glow, l[0], y - 0.002, l[1], false)); });
      // 筒灯打在墙上的光斑：离墙近的筒灯在墙面上留一片上亮下淡的弧形光，墙面不再是一整片平的颜色
      const scT = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g3 = c.getContext('2d'); g3.fillStyle = '#000'; g3.fillRect(0, 0, 128, 128); g3.save(); g3.translate(64, 6); g3.scale(1, 1.75); const gr = g3.createRadialGradient(0, 0, 2, 0, 0, 64); gr.addColorStop(0, 'rgba(255,236,205,1)'); gr.addColorStop(0.35, 'rgba(255,232,198,0.5)'); gr.addColorStop(1, 'rgba(255,230,195,0)'); g3.fillStyle = gr; g3.fillRect(-64, -4, 128, 80); g3.restore(); const t3 = new T.CanvasTexture(c); t3.encoding = T.sRGBEncoding; return t3; })();
      (unit.spots || []).forEach(l => { if (bathZ.some(z => l[0] > z[1] && l[0] < z[3] && l[1] > z[2] && l[1] < z[4])) return; const top = under(l[0], l[1]) - 0.02;
        if (BK.ok) return; solids.forEach(s => { const o = s[4]; if (o && (o.h || o.y0 || (o.mat && o.mat !== 'wall') || o.fx)) return; const cx = Math.max(s[0], Math.min(s[2], l[0])), cz = Math.max(s[1], Math.min(s[3], l[1])), dx = l[0] - cx, dz = l[1] - cz, dist = Math.hypot(dx, dz); if (dist < 0.15 || dist > 0.9 || (dx && dz)) return;
          const half = dz ? Math.min(cx - s[0], s[2] - cx, 0.65) : Math.min(cz - s[1], s[3] - cz, 0.65); if (half < 0.3) return;
          const pm = new T.Mesh(new T.PlaneGeometry(half * 2, 1.55), new T.MeshBasicMaterial({ map: scT, transparent: true, blending: T.AdditiveBlending, opacity: 0.34 * Math.pow(1 - dist / 0.9, 0.7), depthWrite: false })); pm.position.set(cx + dx / dist * 0.006, top - 0.775, cz + dz / dist * 0.006); pm.rotation.y = Math.atan2(dx, dz); pm.raycast = () => { }; ceilDeco.add(pm); noAO.push(pm); }); });
      const gc = document.createElement('canvas'); gc.width = 256; gc.height = 64; const g2 = gc.getContext('2d'); g2.fillStyle = '#e9e6e0'; g2.fillRect(0, 0, 256, 64); g2.fillStyle = '#3a3835'; g2.fillRect(4, 6, 248, 52); g2.fillStyle = '#d8d5cf'; for (let i = 0; i < 9; i++) g2.fillRect(4, 9 + i * 5.6, 248, 2.6); for (let i = 1; i < 6; i++) g2.fillRect(4 + i * 41.3 - 1, 6, 2.5, 52);
      const gt = new T.CanvasTexture(gc); gt.encoding = T.sRGBEncoding; const gm = new T.MeshBasicMaterial({ map: gt });
      bulks.forEach(b => { const m = boxAt(b[0], b[1], b[2], b[3], H - 0.3, 0.3, WM.ceil); m.castShadow = false; m.userData.bulk = 1; ceilG.add(m); noAO.push(m);
        const grille = (x, z, ry, len) => [-0.26, 0.26].forEach(k => { const gw = Math.min(1.0, len * 0.36), p = new T.Mesh(new T.PlaneGeometry(gw, 0.16), gm); p.position.set(x + (ry ? 0 : k * len), H - 0.15, z + (ry ? k * len : 0)); p.rotation.y = ry; p.userData.bulk = 1; ceilG.add(p); });
        if (/s/.test(b[4])) grille((b[0] + b[2]) / 2, b[3] + 0.004, 0, b[2] - b[0]); if (/w/.test(b[4])) grille(b[0] - 0.004, (b[1] + b[3]) / 2, -PI / 2, b[3] - b[1]); if (/e/.test(b[4])) grille(b[2] + 0.004, (b[1] + b[3]) / 2, PI / 2, b[3] - b[1]); });
    }
    addKitchen(unit.kitchen); (unit.wardrobes || []).forEach(addWardrobe);
    labelG = new T.Group(); unitG.add(labelG);
    unit.rooms.forEach(r => { const s = label(HBT_T(r[0])); s.position.set(r[1], 1.7, r[2]); labelG.add(s); });
    const d = sunDirFor(dayV);
    sun.target.position.set(unit.center[0], 0, unit.center[1]); sun.position.copy(sun.target.position).addScaledVector(d, 40);
    skyU.sunDir.value.copy(d); CITY.face(unit.cityRot); CITY.group.position.y = unit.cityY || 0; if (PANO) PANO.unit(unit.key); // 楼层不同，窗外地面的高度也不同
    addReflector(); if (!BK.ok) addShafts(d, H); setDaylight(dayV); crisp(scene); // 这三句之前被上面那句注释吞掉了：地面倒影、窗边光束、换户型后重设日光都没生效
    topL.target.position.set(unit.center[0], 0, unit.center[1]); topL.position.set(unit.center[0] + 0.02, H - 0.12, unit.center[1] + 0.02);
    if (BK.ok) { let wi = 0; const wb = []; unitG.traverse(o => { if (!o.isMesh || o.geometry.type !== 'BoxGeometry' || (o.material !== WM.wall && o.material !== WM.ceil && o.material !== WM.skirt)) return; const p = o.geometry.parameters, k = 0.0004 * (1 + wi++ % 4) * (o.material === WM.skirt ? 0.5 : 1); if (p.width > 0.05 && p.depth > 0.05) { o.scale.set(1 - k / p.width, 1, 1 - k / p.depth); if (o.material === WM.wall && !o.rotation.y && !o.rotation.x && !o.rotation.z) wb.push(o); } });
      // 让开之后墙块之间会露出一条不到一毫米的缝（远看是一串黑点）：对着缝的那一头伸长两毫米半，搭进隔壁那块
      unitG.updateMatrixWorld(true); const bx = wb.map(o => new T.Box3().setFromObject(o)), G = 0.0022, E = 0.0025; wb.forEach((o, i) => { const A = bx[i], ps = o.geometry.parameters; ['x', 'z'].forEach(u => { const v = u === 'x' ? 'z' : 'x'; let lo = 0, hi = 0; bx.forEach((B, j) => { if (j === i || Math.min(A.max[v], B.max[v]) - Math.max(A.min[v], B.min[v]) < 0.02 || Math.min(A.max.y, B.max.y) - Math.max(A.min.y, B.min.y) < 0.05) return; if ((A.max[v] - A.min[v]) * (A.max.y - A.min.y) > (B.max[v] - B.min[v]) * (B.max.y - B.min.y) * 1.01) return; if (Math.abs(B.min[u] - A.max[u]) < G) hi = E; if (Math.abs(A.min[u] - B.max[u]) < G) lo = E; }); if (lo || hi) { const L = u === 'x' ? ps.width : ps.depth; (o.userData.ext = o.userData.ext || {})[u] = [lo > 0, hi > 0, L]; o.scale[u] += (lo + hi) / L; o.position[u] += (hi - lo) / 2; } }); }); } // 墙块互相搭接处的面是重合的，各让开零点几毫米，免得两张光照贴图打架
    packShell(); bakeShell = BK.ok ? BK.prep(BK.collect(unitG, true, o => o === labelG || o === gridG || o === tableG || (o.isMesh && o.material === WM.slab)), 0.1851) : [];
    // 家具
    const saved = fresh ? null : store.get(key);
    (saved && saved.length ? saved : defaults(unit, 0)).forEach(def => addItem(def));
    const sp = orbit() ? unit.spawn : unit.entry || unit.spawn; player.x = sp[0]; player.z = sp[1]; player.yaw = sp[2]; player.state = 'walk'; player.on = null; camYaw = orbit() ? unit.camYaw : sp[2]; camPitch = view === 'first' ? PIT() : 0.2; camF[0] = player.x; camF[1] = player.z;
    setCeil(); updateCut(0, true);
    document.querySelectorAll('#unitTabs button').forEach(b => b.setAttribute('aria-pressed', b.dataset.unit === key));
    syncScheme(); if (panelMode) openPanel(panelMode === 'item' ? 'picks' : panelMode);
    try { history.replaceState(null, '', key === 'u23' ? '#unit-23' : '#unit-18'); } catch (e) { location.hash = key === 'u23' ? 'unit-23' : 'unit-18'; }
  }
  function addGlass(x0, z0, x1, z1, o, H) {
    const alongX = (x1 - x0) > (z1 - z0), len = alongX ? x1 - x0 : z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, hh = o.rail ? 1.1 : 2.4;
    const ds = wdesc(x0, z0, x1, z1); ds.along = alongX ? 'x' : 'z';
    const pane = boxAt(x0, z0, x1, z1, 0, hh, WM.glass, false); pane.userData.glass = true; pane.renderOrder = 2; noAO.push(pane); unitG.add(o.rail ? pane : reg(pane, 0, hh, ds));
    const bar = (w, h, d, x, y, z) => { const b = mesh(new T.BoxGeometry(alongX ? w : d, h, alongX ? d : w), o.rail ? WM.railM : WM.frame, x, y, z, !o.rail); unitG.add(o.rail ? b : reg(b, y - h / 2, h, ds)); };
    if (o.rail) bar(len, 0.035, 0.06, cx, 1.115, cz);
    else {
      bar(len, 0.12, 0.15, cx, 0.06, cz); // 窗下的白色矮台（实景窗框落在一道白色窗台上）
      const head = boxAt(alongX ? x0 : cx - 0.07, alongX ? cz - 0.07 : z0, alongX ? x1 : cx + 0.07, alongX ? cz + 0.07 : z1, 2.4, H - 2.4, WM.wall); unitG.add(reg(head, 2.4, H - 2.4, ds));
      bar(len, 0.06, 0.1, cx, 0.03, cz); bar(len, 0.06, 0.1, cx, 2.37, cz);
      const n = o.n || Math.max(1, Math.round(len / 1.15));
      for (let i = 0; i <= n; i++) { const t = -len / 2 + len * i / n; bar(0.06, 2.4, 0.1, alongX ? cx + t : cx, 1.2, alongX ? cz : cz + t); }
      occluders.push(pane);
      if (!BK.ok && len >= 1.6 && !o.nc) { // 两侧的纱帘
        const inw = o.in || (alongX ? Math.sign(unit.center[1] - cz) : Math.sign(unit.center[0] - cx)) || 1, cw = Math.min(0.8, len * 0.22);
        { const tr = mesh(new T.BoxGeometry(alongX ? len : 0.16, 0.03, alongX ? 0.16 : len), WM.frame, alongX ? cx : cx + inw * 0.2, H - 0.015, alongX ? cz + inw * 0.2 : cz, false); unitG.add(reg(tr, H - 0.03, 0.03, ds, { hide: true })); }
        [-1, 1].forEach(sd => {
          const g = new T.PlaneGeometry(cw, 2.46, 18, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 36) * 0.035); g.computeVertexNormals();
          const c = new T.Mesh(g, WM.sheer), t = sd * (len / 2 - cw / 2 - 0.08); c.position.set(alongX ? cx + t : cx + inw * 0.15, 1.25, alongX ? cz + inw * 0.15 : cz + t); if (!alongX) c.rotation.y = PI / 2; c.receiveShadow = true; c.userData.glass = true; noAO.push(c);
          unitG.add(reg(c, 0, 2.46, ds, { hide: true }));
          // 纱帘外侧再挂一幅收拢的布帘，深褶
          const dg = new T.PlaneGeometry(0.42, H - 0.1, 28, 1), dp = dg.attributes.position; for (let i = 0; i < dp.count; i++) dp.setZ(i, Math.sin(dp.getX(i) * 62) * 0.03 + Math.sin(dp.getX(i) * 23) * 0.012); dg.computeVertexNormals();
          const dr = new T.Mesh(dg, WM.drape), td = sd * (len / 2 - 0.2); dr.position.set(alongX ? cx + td : cx + inw * 0.24, (H - 0.1) / 2, alongX ? cz + inw * 0.24 : cz + td); if (!alongX) dr.rotation.y = PI / 2; dr.castShadow = true; dr.receiveShadow = true; unitG.add(reg(dr, 0, H - 0.1, ds, { hide: true }));
        });
      }
    }
    colliders.push({ x: cx, z: cz, w: Math.max(x1 - x0, 0.1), d: Math.max(z1 - z0, 0.1), rot: 0 });
  }
  function addSlider(s, H) { // 推拉门：走近自动滑开。s.x 有值时门面沿 z 方向，否则沿 x 方向
    const ax = s.x != null, a0 = ax ? s.z0 : s.x0, a1 = ax ? s.z1 : s.x1, w = a1 - a0, mid = (a0 + a1) / 2, fx = ax ? s.x : s.z;
    const pane = mesh(new T.BoxGeometry(w, 2.4, 0.05), WM.glass, ax ? fx : mid, 1.2, ax ? mid : fx, false); pane.userData.glass = true; pane.renderOrder = 2; if (ax) pane.rotation.y = PI / 2;
    [[-w / 2, 0], [w / 2, 0]].forEach(p => pane.add(mesh(new T.BoxGeometry(0.06, 2.4, 0.07), WM.frame, p[0], 0, 0, false)));
    pane.add(mesh(new T.BoxGeometry(w, 0.06, 0.07), WM.frame, 0, 1.17, 0, false)); pane.add(mesh(new T.BoxGeometry(w, 0.06, 0.07), WM.frame, 0, -1.17, 0, false));
    pane.add(mesh(new T.BoxGeometry(0.03, 0.3, 0.1), WM.handle, w / 2 - 0.1, -0.15, 0, false));
    const ds = { cx: ax ? fx : mid, cz: ax ? mid : fx, along: ax ? 'z' : 'x' }; unitG.add(reg(pane, 0, 2.4, ds));
    unitG.add(reg(ax ? boxAt(fx - 0.07, a0, fx + 0.07, a1, 2.4, H - 2.4, WM.wall) : boxAt(a0, fx - 0.07, a1, fx + 0.07, 2.4, H - 2.4, WM.wall), 2.4, H - 2.4, ds)); occluders.push(pane);
    sliders.push({ pane, ax, fx, p0: mid, p1: mid - w + 0.08, t: 0, cx: ds.cx, cz: ds.cz });
  }
  function addSwing(s, H) { // 平开玻璃门：走近自动打开。s.x 有值时门面沿 z 方向；hinge 0 / 1 = 合页在小坐标 / 大坐标一端；out = 开向（沿门面法线 +1 / -1）
    const ax = s.x != null, a0 = ax ? s.z0 : s.x0, a1 = ax ? s.z1 : s.x1, w = a1 - a0, mid = (a0 + a1) / 2, fx = ax ? s.x : s.z, dir = s.hinge ? -1 : 1, J = 0.05, lw = w - 2 * J, hp = (s.hinge ? a1 : a0) + dir * J;
    const ds = { cx: ax ? fx : mid, cz: ax ? mid : fx, along: ax ? 'z' : 'x' }, fb = (p0, p1, y0, h) => { const m = ax ? boxAt(fx - 0.05, p0, fx + 0.05, p1, y0, h, WM.frame, false) : boxAt(p0, fx - 0.05, p1, fx + 0.05, y0, h, WM.frame, false); unitG.add(reg(m, y0, h, ds)); };
    fb(a0, a0 + J, 0, 2.4); fb(a1 - J, a1, 0, 2.4); fb(a0, a1, 2.34, 0.06); fb(a0, a1, 0, 0.025); // 门框：两根边梃、上槛、门槛
    unitG.add(reg(ax ? boxAt(fx - 0.07, a0, fx + 0.07, a1, 2.4, H - 2.4, WM.wall) : boxAt(a0, fx - 0.07, a1, fx + 0.07, 2.4, H - 2.4, WM.wall), 2.4, H - 2.4, ds));
    const pv = new T.Group(), base = ax ? -dir * PI / 2 : (dir > 0 ? 0 : PI), end = ax ? (s.out > 0 ? 0 : PI) : -s.out * PI / 2; let dl = end - base; while (dl > PI) dl -= 2 * PI; while (dl < -PI) dl += 2 * PI;
    pv.position.set(ax ? fx : hp, 0, ax ? hp : fx); pv.rotation.y = base;
    const lf = (bw, bh, x, y) => pv.add(mesh(new T.BoxGeometry(bw, bh, 0.045), WM.frame, x, y, 0, false));
    lf(0.07, 2.29, 0.035, 1.185); lf(0.07, 2.29, lw - 0.035, 1.185); lf(lw - 0.14, 0.07, lw / 2, 2.295); lf(lw - 0.14, 0.1, lw / 2, 0.09);
    const gl = mesh(new T.BoxGeometry(lw - 0.14, 2.12, 0.02), WM.glass, lw / 2, 1.2, 0, false); gl.userData.glass = true; gl.renderOrder = 2; noAO.push(gl); pv.add(gl);
    [-1, 1].forEach(k => { pv.add(mesh(new T.BoxGeometry(0.03, 0.16, 0.012), WM.handle, lw - 0.035, 1.04, k * 0.029, false)); pv.add(mesh(new T.BoxGeometry(0.13, 0.02, 0.02), WM.handle, lw - 0.085, 1.06, k * 0.05, false)); }); // 执手在开启边
    unitG.add(reg(pv, 0, 2.4, ds, { base: true })); autoDoors.push({ pv, base, ang: dl * 0.94, x: ds.cx, z: ds.cz, r: 1.5, t: 0 });
  }
  // 地砖倒影：把场景镜像渲染一遍，按视角强弱叠在地砖上（手机上不开）
  let refl = null;
  // 新做法（有烘焙光照时）：镜像画面在地砖自己的材质里按菲涅尔混合，不再是叠一层半透明片。亮度走线性，窗户在地上照得出来
  const PR = { rt: null, cam: new T.PerspectiveCamera(), on: false, k: 0.5, M: new T.Matrix4().makeScale(1, -1, 1), X: new T.Matrix4().makeScale(-1, 1, 1), pl: new T.Plane(), v4: new T.Vector4(), q: new T.Vector4(), nil: BK.uniforms ? BK.uniforms.tRfl.value : null }; PR.cam.matrixAutoUpdate = false;
  if (BK.ok && !coarse) ['tile', 'wood'].forEach(k => { WM[k].defines = Object.assign({}, WM[k].defines, { HBT_REFL: '' }); });
  function planar() {
    const U = BK.uniforms; U.uRfl.value.x = 0; U.tRfl.value = PR.nil; U.tRflD.value = PR.nil; if (!BK.on || coarse || !PR.on || camera.position.y < 0.05) return;
    const cv = renderer.domElement, W = Math.max(4, Math.round(cv.width * PR.k)), H = Math.max(4, Math.round(cv.height * PR.k));
    if (!PR.rt) { PR.rt = new T.WebGLRenderTarget(W, H, { format: T.RGBAFormat, type: T.HalfFloatType, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, generateMipmaps: true }); PR.rt.depthTexture = new T.DepthTexture(W, H, T.UnsignedIntType); PR.rt.texture.encoding = T.sRGBEncoding; }
    if (PR.rt.width !== W || PR.rt.height !== H) PR.rt.setSize(W, H);
    camera.updateMatrixWorld(); const c = PR.cam; c.matrix.copy(PR.M).multiply(camera.matrixWorld).multiply(PR.X); c.matrixWorld.copy(c.matrix); c.matrixWorldInverse.copy(c.matrix).invert(); c.projectionMatrix.copy(camera.projectionMatrix); c.near = camera.near; c.far = camera.far;
    // 斜近裁剪面：地面以下的东西一概不画
    PR.pl.set(new T.Vector3(0, 1, 0), -0.004).applyMatrix4(c.matrixWorldInverse); const p = c.projectionMatrix.elements, v = PR.v4.set(PR.pl.normal.x, PR.pl.normal.y, PR.pl.normal.z, PR.pl.constant), s = PR.q;
    s.set((Math.sign(v.x) + p[8]) / p[0], (Math.sign(v.y) + p[9]) / p[5], -1, (1 + p[10]) / p[14]); v.multiplyScalar(2 / v.dot(s)); p[2] = v.x; p[6] = v.y; p[10] = v.z + 1; p[14] = v.w; c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    U.uRflM.value.copy(c.matrixWorld).multiply(c.projectionMatrixInverse);
    const hid = [labelG, tableG].concat(shafts).filter(o => o && o.visible), ex = renderer.toneMappingExposure, ort = renderer.getRenderTarget(); hid.forEach(o => { o.visible = false; }); renderer.toneMappingExposure = -1;
    renderer.setRenderTarget(PR.rt); renderer.clear(); renderer.render(scene, c); renderer.setRenderTarget(ort); renderer.toneMappingExposure = ex; hid.forEach(o => { o.visible = true; });
    U.tRfl.value = PR.rt.texture; U.tRflD.value = PR.rt.depthTexture; U.uRfl.value.set(1, 1 / cv.width, 1 / cv.height, H);
  }
  function addReflector() {
    refl = null; PR.on = false; if (coarse) return; if (BK.ok) { PR.on = true; return; } if (!T.Reflector) return;
    try {
      const pos = [], idx = []; unit.floors.forEach(f => { if (f[4] !== 'tile') return; const b = pos.length / 3; pos.push(f[0], -f[3], 0, f[2], -f[3], 0, f[2], -f[1], 0, f[0], -f[1], 0); idx.push(b, b + 1, b + 2, b, b + 2, b + 3); });
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
      refl = new T.Reflector(g, { textureWidth: 1024, textureHeight: 1024, clipBias: 0.002, shader: {
        uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null } },
        vertexShader: 'uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vW; void main(){ vUv = textureMatrix * vec4(position, 1.0); vW = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `uniform sampler2D tDiffuse; varying vec4 vUv; varying vec3 vW;
          void main(){ vec2 uv = vUv.xy / vUv.w; float dist = length(cameraPosition - vW), k = 0.0016 + 0.0009 * min(dist, 8.0);
            vec3 c = texture2D(tDiffuse, uv).rgb * 0.36 + (texture2D(tDiffuse, uv + vec2(k, 0.0)).rgb + texture2D(tDiffuse, uv - vec2(k, 0.0)).rgb + texture2D(tDiffuse, uv + vec2(0.0, k)).rgb + texture2D(tDiffuse, uv - vec2(0.0, k)).rgb) * 0.16;
            vec3 V = normalize(cameraPosition - vW); float f = pow(1.0 - clamp(V.y, 0.0, 1.0), 2.2);
            gl_FragColor = vec4(c, mix(0.15, 0.72, f));
            #include <encodings_fragment>
          }` } });
      refl.material.transparent = true; refl.material.depthWrite = false; refl.rotation.x = -PI / 2; refl.position.y = 0.003; refl.renderOrder = 0; refl.raycast = () => { }; refl.userData.glass = true;
      unitG.add(refl); noAO.push(refl);
    } catch (e) { refl = null; }
  }
  // 窗口射进来的光束：从每扇迎光的落地窗沿阳光方向拉一个淡淡的光柱
  function addShafts(d, H) {
    const hx = -d.x, hz = -d.z, hl = Math.hypot(hx, hz) || 1, reach = 2.4 * hl / Math.max(d.y, 0.2);
    const mat = new T.MeshBasicMaterial({ color: 0xffd9a0, transparent: true, opacity: 0.012, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, vertexColors: true, fog: false });
    unit.glass.forEach(g => {
      if (g[4] && g[4].rail) return; const ax = (g[2] - g[0]) > (g[3] - g[1]), len = ax ? g[2] - g[0] : g[3] - g[1]; if (len < 1.2) return;
      const inw = (g[4] && g[4].in) || (ax ? Math.sign(unit.center[1] - (g[1] + g[3]) / 2) : Math.sign(unit.center[0] - (g[0] + g[2]) / 2)) || 1, facing = ax ? hz / hl * inw : hx / hl * inw; if (facing < 0.3) return;
      const cx = (g[0] + g[2]) / 2, cz = (g[1] + g[3]) / 2, n = Math.max(1, Math.round(len / 1.15)), ox = hx / hl * reach, oz = hz / hl * reach;
      for (let i = 0; i < n; i++) {
        const t0 = -len / 2 + len * i / n + 0.09, t1 = -len / 2 + len * (i + 1) / n - 0.09, p = t => ax ? [cx + t, cz] : [cx, cz + t], a = p(t0), b = p(t1);
        const v = [a[0], 2.34, a[1], b[0], 2.34, b[1], b[0], 0.06, b[1], a[0], 0.06, a[1], a[0] + ox, 0.02, a[1] + oz, b[0] + ox, 0.02, b[1] + oz];
        const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(v, 3)); geo.setAttribute('color', new T.Float32BufferAttribute([1, 1, 1, 1, 1, 1, .5, .5, .5, .5, .5, .5, 0, 0, 0, 0, 0, 0], 3));
        geo.setIndex([0, 1, 5, 0, 5, 4, 0, 4, 3, 1, 2, 5, 3, 2, 5, 3, 5, 4]);
        const m = new T.Mesh(geo, mat); m.raycast = () => { }; m.userData.glass = true; m.renderOrder = 3; unitG.add(m); noAO.push(m); shafts.push(m);
      }
    });
  }
  // 开放式衣柜：柜体、挂杆、衣服、叠放的织物、鞋和收纳盒
  function addWardrobe(w) {
    const face = w[4], ew = face === 'e' || face === 'w', W = ew ? w[3] - w[1] : w[2] - w[0], D = ew ? w[2] - w[0] : w[3] - w[1], Hh = 2.4, g = new T.Group(), M = MAT.M, add = MAT.add, box = MAT.box, rbox = MAT.rbox, cyl = MAT.cyl;
    g.position.set((w[0] + w[2]) / 2, 0, (w[1] + w[3]) / 2); g.rotation.y = face === 's' ? 0 : face === 'n' ? PI : face === 'e' ? PI / 2 : -PI / 2;
    const wood = oakG, inner = M.plain(0xe6dac6, 0.7), chrome = M.metal(0xcfc8bc, 0.25), z0 = -D / 2; let sd = 77 + Math.round(w[0] * 31 + w[1] * 17); const r = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
    add(g, box(W, Hh, 0.02), inner, 0, 0, z0 + 0.01); add(g, box(W, 0.04, D), wood, 0, Hh - 0.04, 0); add(g, box(W, 0.08, D), wood, 0, 0, 0);
    { const sg = new T.MeshStandardMaterial({ color: 0x23252b, transparent: true, opacity: 0.7, roughness: 0.08, metalness: 0.3, depthWrite: false }), fr = M.plain(0x1c1b1a, 0.4), n = Math.max(2, Math.round(W / 0.55)), pw = W / n, pane = new T.Mesh(new T.BoxGeometry(W - 0.02, Hh - 0.14, 0.008), sg); pane.position.set(0, 0.08 + (Hh - 0.14) / 2, D / 2 - 0.012); pane.renderOrder = 3; pane.raycast = () => { }; g.add(pane); for (let i = 0; i <= n; i++) add(g, box(0.012, Hh - 0.12, 0.016), fr, Math.max(-W / 2 + 0.006, Math.min(W / 2 - 0.006, -W / 2 + i * pw)), 0.08, D / 2 - 0.012); }
    const nb = Math.max(1, Math.round(W / 0.95)), bw = W / nb, cloth = [0xf1ebe0, 0xcdbfa9, 0x8a7a66, 0x2f3542, 0x3c3a38, 0xb98a5e, 0x93a08a, 0xd9b4a8, 0xffffff, 0x6e3a1a, 0x5d6b7a];
    for (let i = 0; i <= nb; i++) add(g, box(0.025, Hh - 0.12, D), wood, -W / 2 + bw * i + (i === 0 ? 0.0125 : i === nb ? -0.0125 : 0), 0.08, 0);
    for (let b = 0; b < nb; b++) {
      const cx = -W / 2 + bw * (b + 0.5), iw = bw - 0.05, long = r() > 0.55;
      add(g, box(iw, 0.022, D - 0.04), wood, cx, 1.98, 0); add(g, box(iw, 0.012, 0.02), M.glow(0xffe2b0), cx, 1.965, D / 2 - 0.06).castShadow = false;
      const rod = add(g, cyl(0.011, 0.011, iw, 10), chrome, cx - iw / 2, 1.86, 0.02, 0, 0, -PI / 2);
      const n = Math.floor(iw / 0.075); for (let k = 0; k < n; k++) {
        const x = cx - iw / 2 + 0.05 + k * (iw - 0.1) / Math.max(1, n - 1), len = long ? 0.95 + r() * 0.35 : 0.55 + r() * 0.2, c = cloth[Math.floor(r() * cloth.length)], wd = 0.36 + r() * 0.1;
        add(g, box(0.006, 0.05, 0.3), chrome, x, 1.81, 0.02); add(g, rbox(0.045 + r() * 0.02, len, wd, 0.02, 0.012), M.fabric(c), x, 1.8 - len, 0.02, 0, (r() - 0.5) * 0.12);
      }
      [0, 1].forEach(q => { const bx = cx - iw / 4 + q * iw / 2; add(g, rbox(iw / 2 - 0.08, 0.2 + r() * 0.12, D * 0.6, 0.02, 0.01), M.plain([0xd9cdb8, 0xb9a384, 0xf1ebe0][Math.floor(r() * 3)], 0.8), bx, 2.0, -0.02); });
      if (!long) {
        add(g, box(iw, 0.022, D - 0.04), wood, cx, 0.62, 0); add(g, box(iw, 0.022, D - 0.04), wood, cx, 0.34, 0);
        [0.642, 0.362].forEach(y => { for (let k = 0; k < 2; k++) { const st = 2 + Math.floor(r() * 3); for (let j = 0; j < st; j++) add(g, rbox(0.3, 0.042, 0.26, 0.03, 0.012), M.fabric(cloth[Math.floor(r() * cloth.length)]), cx - iw / 4 + k * iw / 2, y + j * 0.043, 0.02); } });
      }
      const ns = Math.floor(iw / 0.24); for (let k = 0; k < ns; k++) { const x = cx - iw / 2 + 0.14 + k * 0.24, c = [0x2a2420, 0xf1ebe0, 0x8a5a3a, 0xb9a384][Math.floor(r() * 4)]; [-0.05, 0.05].forEach(o => add(g, rbox(0.085, 0.07, 0.25, 0.035, 0.02), M.leather(c), x + o, 0.08, D / 2 - 0.19)); }
    }
    g.traverse(o => { if (o.isMesh && o.castShadow !== false) { o.castShadow = true; o.receiveShadow = true; } });
    unitG.add(g); colliders.push({ x: g.position.x, z: g.position.z, w: w[2] - w[0], d: w[3] - w[1], rot: 0 });
  }
  // 台面上的日常小物：水壶、咖啡机、调料罐、砧板、果盘、小盆栽、洗手液
  const KP = { steel: std({ color: 0xd9dcde, roughness: 0.22, metalness: 1 }), dark: std({ color: 0x24211f, roughness: 0.4 }), wood: std({ color: 0xb58a58, roughness: 0.6 }), board: std({ color: 0xb98f5e, roughness: 0.55 }), cer: std({ color: 0xf2efe9, roughness: 0.3 }), glass: std({ color: 0xe9efe9, roughness: 0.08, transparent: true, opacity: 0.45 }), green: std({ color: 0x5f7d4a, roughness: 0.8 }), lemon: std({ color: 0xe6c64a, roughness: 0.6 }), orange: std({ color: 0xd9822f, roughness: 0.6 }), apple: std({ color: 0x8fae4c, roughness: 0.5 }), amber: std({ color: 0x6b4a2a, roughness: 0.2 }), terra: std({ color: 0xcdb49a, roughness: 0.8 }), stem: std({ color: 0x4a3420, roughness: 0.8 }), leaf: std({ color: 0x4f7a35, roughness: 0.42, side: T.DoubleSide }), leaf2: std({ color: 0x6f9447, roughness: 0.45, side: T.DoubleSide }), soil: std({ color: 0x3a2b20, roughness: 0.95 }) };
  DT(KP.board, 'wood', 7, 0.18, 0.3, 0.45, 2); DT([KP.terra], 'cer', 6, 0.12, 0.2, 0.2, 2);
  function kitchenProp(kind, x, z, ry) {
    const g = new T.Group(), y = 0.921; g.position.set(x, y, z); g.rotation.y = ry || 0;
    const P = (geo, mat, px, py, pz) => { const m = mesh(geo, mat, px || 0, py || 0, pz || 0, true); m.raycast = () => { }; g.add(m); return m; }, C = (r0, r1, h, mat, px, py, pz) => P(new T.CylinderGeometry(r0, r1, h, 24), mat, px, py + h / 2, pz), S = (r, mat, px, py, pz) => P(new T.SphereGeometry(r, 16, 12), mat, px, py, pz);
    if (kind === 'kettle') { C(0.06, 0.078, 0.16, KP.steel, 0, 0, 0); C(0.05, 0.06, 0.012, KP.dark, 0, 0.16, 0); S(0.012, KP.dark, 0, 0.184, 0); const sp = P(new T.CylinderGeometry(0.012, 0.02, 0.09, 12), KP.steel, 0.085, 0.115, 0); sp.rotation.z = -0.9; const hd = P(new T.TorusGeometry(0.055, 0.009, 8, 20, PI), KP.dark, -0.07, 0.1, 0); hd.rotation.z = PI / 2; C(0.085, 0.085, 0.012, KP.dark, 0, -0.001, 0); }
    else if (kind === 'coffee') { P(new T.BoxGeometry(0.2, 0.3, 0.26), KP.dark, 0, 0.15, 0); P(new T.BoxGeometry(0.2, 0.02, 0.14), KP.steel, 0, 0.012, 0.19); P(new T.BoxGeometry(0.14, 0.06, 0.06), KP.steel, 0, 0.2, 0.15); C(0.028, 0.024, 0.05, KP.cer, 0, 0.022, 0.19); }
    else if (kind === 'jars') { [[-0.11, 0.07, 0.15], [0, 0.058, 0.12], [0.1, 0.05, 0.095]].forEach((q, i) => { C(q[1] * 0.8, q[1] * 0.8, q[2], i === 1 ? KP.cer : KP.glass, q[0], 0, 0); C(q[1] * 0.84, q[1] * 0.84, 0.018, KP.wood, q[0], q[2], 0); if (i !== 1) C(q[1] * 0.72, q[1] * 0.72, q[2] * 0.6, i ? KP.terra : KP.wood, q[0], 0.004, 0); }); }
    else if (kind === 'board') { // 圆角木砧板、两只柠檬、一把真有刀刃和木柄的刀
      const sh = new T.Shape(), a = 0.18, b = 0.12, R = 0.022; sh.moveTo(-a + R, -b); sh.lineTo(a - R, -b); sh.absarc(a - R, -b + R, R, -PI / 2, 0); sh.lineTo(a, b - R); sh.absarc(a - R, b - R, R, 0, PI / 2); sh.lineTo(-a + R, b); sh.absarc(-a + R, b - R, R, PI / 2, PI); sh.lineTo(-a, -b + R); sh.absarc(-a + R, -b + R, R, PI, PI * 1.5); const hl = new T.Path(); hl.absarc(a - 0.028, b - 0.028, 0.009, 0, PI * 2, true); sh.holes.push(hl); const bg = new T.ExtrudeGeometry(sh, { depth: 0.014, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.003, bevelSegments: 3, curveSegments: 10 }); bg.rotateX(-PI / 2); const bd = P(bg, KP.board, 0, 0.0035, 0); bd.rotation.y = 0.2;
      [[-0.075, 0.03, 0.6], [-0.01, -0.045, -0.5]].forEach(q => { const l = fruit('lemon'); l.position.set(q[0], 0.049, q[1]); l.rotation.set(0, q[2], PI / 2 - 0.1); g.add(l); });
      const kn = new T.Group(); kn.position.set(0.075, 0.0215, 0.045); kn.rotation.y = -0.5; g.add(kn); const ks = new T.Shape(); ks.moveTo(0, 0); ks.lineTo(0, 0.026); ks.quadraticCurveTo(-0.09, 0.027, -0.135, 0.002); ks.quadraticCurveTo(-0.07, -0.003, 0, 0); const kg = new T.ExtrudeGeometry(ks, { depth: 0.0014, bevelEnabled: false, curveSegments: 18 }); kg.rotateX(-PI / 2); const K = (geo, m, x, y, z) => { const q = mesh(geo, m, x, y, z, true); q.raycast = () => { }; kn.add(q); return q; }; K(kg, KP.steel, 0, 0, 0); const hd = K(new T.CylinderGeometry(0.0095, 0.0085, 0.105, 16), KP.stem, 0.055, 0.004, -0.013); hd.rotation.z = PI / 2; hd.scale.set(0.62, 1, 1.15); [0.025, 0.055, 0.085].forEach(x => K(new T.CylinderGeometry(0.0022, 0.0022, 0.0132, 10), KP.steel, x, 0.004, -0.013)); }
    else if (kind === 'bowl') { // 手拉胚浅碗：碗沿有厚度，盛苹果、橙子、柠檬
      P(new T.LatheGeometry([[0.0005, 0], [0.052, 0], [0.056, 0.004], [0.056, 0.008], [0.09, 0.022], [0.128, 0.052], [0.147, 0.086], [0.1475, 0.0895], [0.145, 0.0905], [0.1425, 0.089], [0.1235, 0.057], [0.088, 0.029], [0.05, 0.016], [0.0005, 0.0135]].map(q => new T.Vector2(q[0], q[1])), 64), KP.cer, 0, 0, 0);
      [['orange', 0, 0.053, 0.002, 0], ['apple', 0.076, 0.069, 0.022, 0.25], ['orange', -0.058, 0.066, 0.047, 0.2], ['lemon', 0.012, 0.064, -0.078, 1.45], ['green', -0.066, 0.071, -0.036, -0.2], ['apple', 0.012, 0.118, 0.016, 0.35], ['orange', 0.024, 0.066, 0.076, 0.1]].forEach((q, i) => { const o = fruit(q[0]); o.position.set(q[1], q[2], q[3]); o.rotation.set(q[4] * 0.6, i * 1.9, q[4]); g.add(o); }); }
    else if (kind === 'plant') { // 罗勒：陶盆、泥土、对生的弧形叶片，中脉折起、叶尖下垂
      P(new T.LatheGeometry([[0.0005, 0], [0.042, 0], [0.045, 0.004], [0.056, 0.076], [0.061, 0.078], [0.063, 0.082], [0.063, 0.096], [0.061, 0.099], [0.056, 0.098], [0.054, 0.082], [0.0005, 0.081]].map(q => new T.Vector2(q[0], q[1])), 48), KP.terra, 0, 0, 0);
      const so = P(new T.CircleGeometry(0.0545, 32), KP.soil, 0, 0.086, 0); so.rotation.x = -PI / 2; let s = 5; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }, LP = [[], []], LI = [[], []];
      const leaf = (k, x, y, z, yaw, pit, len) => { const P0 = LP[k], I0 = LI[k], b0 = P0.length / 3, nU = 8, nV = 4, wd = len * 0.30, cy = Math.cos(yaw), sy = Math.sin(yaw); for (let i = 0; i <= nU; i++) { const u = i / nU, w = wd * Math.pow(Math.sin(PI * Math.pow(u, 0.72)), 0.85) * (1 - 0.2 * u) + 0.0006, an = pit - u * 1.25, lx = len * (Math.sin(pit) - Math.sin(an) + u * Math.cos(pit) * 0.9) * 0.75, ly = len * (Math.sin(pit) * u - u * u * 0.42); for (let j = -nV; j <= nV; j++) { const v = j / nV, zz = v * w, yy = ly + Math.abs(v) * w * 0.55 - v * v * w * 0.32 + Math.sin(u * 14 + Math.abs(v) * 2) * 0.0009 * Math.abs(v); P0.push(x + cy * (u * len * 0.86) - sy * zz, y + yy, z + sy * (u * len * 0.86) + cy * zz); } } const m = nV * 2 + 1; for (let i = 0; i < nU; i++) for (let j = 0; j < m - 1; j++) { const p = b0 + i * m + j; I0.push(p, p + 1, p + m, p + 1, p + m + 1, p + m); } };
      for (let q = 0; q < 11; q++) { const a = q * 2.4, r0 = 0.034 * Math.sqrt((q + 0.3) / 11), hh = 0.085 + r() * 0.07, tx = Math.cos(a) * (r0 * 1.9), tz = Math.sin(a) * (r0 * 1.9), x0 = Math.cos(a) * r0, z0 = Math.sin(a) * r0, c = new T.CatmullRomCurve3([new T.Vector3(x0, 0.082, z0), new T.Vector3((x0 + tx) / 2 * 0.98, 0.086 + hh * 0.55, (z0 + tz) / 2), new T.Vector3(tx, 0.086 + hh, tz)]); P(new T.TubeGeometry(c, 8, 0.0015, 6), KP.leaf2, 0, 0, 0).castShadow = false; const n = 3 + Math.floor(hh / 0.045); for (let i = 1; i <= n; i++) { const t = 0.32 + 0.68 * i / n, p = c.getPoint(t), top = i === n, ya = a + i * PI / 2; (top ? [0, PI / 2, PI, PI * 1.5] : [0, PI]).forEach(d => leaf(top ? 1 : (r() > 0.4 ? 0 : 1), p.x, p.y, p.z, ya + d + (r() - 0.5) * 0.4, top ? 0.95 : 0.55 + r() * 0.25, top ? 0.022 + r() * 0.008 : 0.034 + r() * 0.016)); } }
      [KP.leaf, KP.leaf2].forEach((m, k) => { const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(LP[k], 3)); q.setIndex(LI[k]); q.computeVertexNormals(); P(q, m, 0, 0, 0); }); }
    else if (kind === 'soap') { C(0.026, 0.028, 0.12, KP.amber, 0, 0, 0); C(0.008, 0.008, 0.04, KP.dark, 0, 0.12, 0); P(new T.BoxGeometry(0.04, 0.008, 0.012), KP.dark, 0.015, 0.165, 0); P(new T.BoxGeometry(0.1, 0.012, 0.07), KP.cer, 0.09, 0.007, 0); P(new T.BoxGeometry(0.08, 0.02, 0.05), KP.green, 0.09, 0.022, 0); }
    return g;
  }
  function sinkRect(k) { const z = k.sinkAlong === 'z', a = z ? 0.185 : 0.25, b = z ? 0.245 : 0.185; return [k.sink[0] - a, k.sink[1] - b, k.sink[0] + a, k.sink[1] + b]; }
  function basinGeo(w, d, h, r) { // 朝里的盆：直壁 → 圆角 → 微微往中间低的盆底
    const pf = [[0, 0], [0.001, -h * 0.5], [0.003, -(h - r)]]; for (let i = 1; i <= 6; i++) { const t = i / 6 * PI / 2; pf.push([0.003 + r * (1 - Math.cos(t)), -(h - r) - r * Math.sin(t)]); } const ring = q => { const o = [], a = w / 2 - q, b = d / 2 - q, R = Math.max(0.006, 0.03 - q * 0.3); [[a - R, b - R, 0], [-(a - R), b - R, 1], [-(a - R), -(b - R), 2], [a - R, -(b - R), 3]].forEach(c => { for (let i = 0; i <= 6; i++) { const t = (c[2] + i / 6) * PI / 2; o.push([c[0] + Math.cos(t) * R, c[1] + Math.sin(t) * R]); } }); return o; };
    const P = [], I = [], U = [], L = pf.map(p => ring(p[0]).map(q => [q[0], p[1], q[1]])); { const b = L[L.length - 1]; [0.6, 0.25, 0.02].forEach(k => L.push(b.map(q => [q[0] * k, q[1] - 0.004 * (1 - k), q[2] * k]))); } const n = L[0].length; L.forEach(l => l.forEach(q => { P.push(q[0], q[1], q[2]); U.push(q[0] + q[1], q[2] + q[1]); })); for (let j = 0; j < L.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; I.push(a, b, a + n, b, b + n, a + n); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g; }
  function addKitchen(k) {
    if (!k) return; (k.props || []).forEach(p => unitG.add(kitchenProp(p[2], p[0], p[1], p[3]))); const y = 0.921, a = (x0, z0, x1, z1, yy, h, m) => unitG.add(boxAt(x0, z0, x1, z1, yy, h, m, false));
    a(k.hob[0] - 0.28, k.hob[1] - 0.23, k.hob[0] + 0.28, k.hob[1] + 0.23, y, 0.008, WM.appl);
    [[-0.13, -0.1], [0.13, -0.1], [-0.13, 0.1], [0.13, 0.1]].forEach(p => { const r = new T.Mesh(new T.RingGeometry(0.05, 0.062, 24), WM.ring); r.rotation.x = -PI / 2; r.position.set(k.hob[0] + p[0], y + 0.0095, k.hob[1] + p[1]); unitG.add(r); });
    const sz = k.sinkAlong === 'z', sw = sz ? 0.2 : 0.27, sdp = sz ? 0.27 : 0.2, td = k.tapDir || [0, k.tap], tx0 = k.sink[0] + td[0] * 0.25, tz0 = k.sink[1] + td[1] * 0.25;
{ const R = sinkRect(k), bw = R[2] - R[0], bd = R[3] - R[1], cx = (R[0] + R[2]) / 2, cz = (R[1] + R[3]) / 2, st = std({ color: 0xc9ccce, roughness: 0.34, metalness: 0.75, side: T.DoubleSide }); DT(st, 'smu', 5, 0.03, 0.3, 0.05);
      const b = new T.Mesh(basinGeo(bw - 0.001, bd - 0.001, 0.2, 0.028), st); b.position.set(cx, 0.881, cz); b.receiveShadow = true; b.raycast = () => { }; unitG.add(b); // 台下盆：四壁和盆底倒圆角
      unitG.add(mesh(new T.CylinderGeometry(0.042, 0.042, 0.004, 32), WM.steel, cx, 0.6835, cz, false)); unitG.add(mesh(new T.CylinderGeometry(0.030, 0.030, 0.004, 32), WM.steelD, cx, 0.6855, cz, false)); for (let i = 0; i < 9; i++) { const q = i ? i * PI / 4 : 0, rr = i ? 0.018 : 0; unitG.add(mesh(new T.CylinderGeometry(0.0032, 0.0032, 0.001, 8), AM.dark, cx + Math.cos(q) * rr, 0.6879, cz + Math.sin(q) * rr, false)); } }
    unitG.add(mesh(new T.CylinderGeometry(0.022, 0.025, 0.03, 20), WM.steel, tx0, y + 0.015, tz0, false)); unitG.add(mesh(new T.TubeGeometry(new T.CatmullRomCurve3([[0, 0], [0, 0.26], [0.05, 0.345], [0.13, 0.35], [0.18, 0.3], [0.185, 0.24]].map(p => new T.Vector3(tx0 - td[0] * p[0], y + p[1], tz0 - td[1] * p[0]))), 24, 0.012, 10), WM.steel, 0, 0, 0, false));
    { const lv = mesh(new T.CylinderGeometry(0.006, 0.006, 0.08, 10), WM.steel, tx0 + Math.abs(td[1]) * 0.045, y + 0.06, tz0 + Math.abs(td[0]) * 0.045, false); if (td[1]) lv.rotation.z = PI / 2 - 0.5; else lv.rotation.x = PI / 2 - 0.5; unitG.add(lv); }
    { const fx = tapFx([tapStream(unitG, tx0 - td[0] * 0.185, y + 0.232, 0.686, tz0 - td[1] * 0.185)], '厨房水槽'); const ed = k.edge, hx = tx0 - td[0] * 0.185, hz = tz0 - td[1] * 0.185, st = td[0] ? [ed[0] - td[0] * 0.17, hz] : [hx, ed[0] - td[1] * 0.17], bk = [st[0] - td[0] * 0.25, st[1] - td[1] * 0.25], yw = Math.atan2(td[0], td[1]), hand = new T.Vector3(hx - td[0] * 0.012, 0.985, hz - td[1] * 0.012), o = { exit: '关水', at: st, back: bk, yaw: yw, hand, F: [td[0], td[1]], bot: 0.69 }, w1 = washStation(fx, Object.assign({ pose: 'wash', label: () => '洗手<small>　厨房水槽</small>' }, o)), w2 = washStation(fx, Object.assign({ pose: 'item', kinds: ['apple', 'plate', 'lemon'], label: () => '洗水果、洗盘子' }, o)); fixtures.push({ x: bk[0], z: bk[1], r: 0.6, tx: k.sink[0], tz: k.sink[1], act: w1.begin, label: w1.label, alt: w2.begin, altLabel: w2.label });
      const cs = [k.hob[0], ed[1] + 0.17], ck = cookStation(k, { pose: 'cook', exit: '关火', at: cs, back: [cs[0], cs[1] + 0.25], yaw: PI, label: () => '做饭<small>　灶台</small>' }); fixtures.push({ x: cs[0], z: cs[1] + 0.2, r: 0.55, tx: k.hob[0], tz: k.hob[1], act: ck.begin, label: ck.label }); }
    if (k.hood) { a(k.hood[0] - 0.3, k.hood[1] - 0.2, k.hood[0] + 0.3, k.hood[1] + 0.16, 1.44, 0.06, WM.steel); a(k.hood[0] - 0.26, k.hood[1] - 0.14, k.hood[0] + 0.26, k.hood[1] + 0.12, 1.436, 0.004, WM.steelD); }
  }
  function slotPos(s, type) { return (s.by && s.by[type]) || s.pos; } // 同一个位置上的几款长短不同时，可以各给一个摆位
  function defaults(u, scheme) {
    const out = [];
    Object.keys(u.slots).forEach(k => { const s = u.slots[k], t = s.options[Math.min(scheme, s.options.length - 1)], p = slotPos(s, t); out.push({ type: t, x: p[0], z: p[1], rot: p[2], slot: k }); });
    u.extras.forEach(e => out.push(e.on ? { type: e.type, x: e.x, z: e.z, rot: e.rot, on: 1 } : { type: e.type, x: e.x, z: e.z, rot: e.rot }));
    return out;
  }

  // ---------- 家具条目 ----------
  // ---------- 换款、换面料、换颜色 ----------
  const FIN = MAT.fin, STYLE_CATS = ['沙发', '茶几', '电视柜', '餐桌椅', '书桌椅', '床', '玄关台'];
  const dims3 = c => { const m = (c.size || '').match(/(\d{3,4})\D+(\d{3,4})\D+(\d{3,4})/); return m ? [+m[1] / 1000, +m[2] / 1000, +m[3] / 1000] : null; };
  // 换成别的款式时，把新款按原来那件的长、深、高缩放，占的地方不变（比例最多调 25%～30%，免得变形）
  function fitScale(c, B) { const a = dims3(c), b = dims3(B), cl = v => Math.max(0.75, Math.min(1.3, v)); return a && b ? [cl(b[0] / a[0]), cl(b[2] / a[2]), cl(b[1] / a[1])] : [cl(B.w / c.w), 1, cl(B.d / c.d)]; }
  function finScan(it) { // 这件家具上面积最大的面料（或皮）、木、石各认一种，换的就是它
    const acc = { soft: new Map(), wood: new Map(), stone: new Map() };
    it.g.traverse(o => { if (!o.isMesh || Array.isArray(o.material)) return; const k = FIN.kind(o.material); if (!k) return; const ge = o.geometry; if (!ge.boundingBox) ge.computeBoundingBox(); const b = ge.boundingBox, x = (b.max.x - b.min.x) * o.scale.x, y = (b.max.y - b.min.y) * o.scale.y, z = (b.max.z - b.min.z) * o.scale.z, e = acc[k].get(o.material) || { a: 0, ms: [] }; e.a += x * y + y * z + x * z; e.ms.push(o); acc[k].set(o.material, e); });
    it.fin = {}; ['soft', 'wood', 'stone'].forEach(k => { let best = null; acc[k].forEach((e, m) => { if (!best || e.a > best.a) best = { a: e.a, ms: e.ms, m0: m }; }); if (best) it.fin[k] = best; });
    // 餐桌台面：高度在 0.66～0.84 米之间、又薄又平、占地最大的那一块。台面原本是石材时，同一种石材的桌脚跟着一起换；原本是木面的只换台面
    if (it.cat.cat === '餐桌椅') {
      const bx = new T.Box3(), sy = it.g.scale.y; let top = null, ta = 0; it.g.updateMatrixWorld(true);
      it.g.traverse(o => { if (!o.isMesh || Array.isArray(o.material) || !o.material.userData.mk) return; bx.setFromObject(o); const h = (bx.max.y - bx.min.y) / sy, y = bx.max.y / sy, a = (bx.max.x - bx.min.x) * (bx.max.z - bx.min.z); if (y > 0.66 && y < 0.84 && h < 0.16 && a > ta) { ta = a; top = o; } });
      if (top) { const m0 = top.material, ms = []; if (FIN.kind(m0) === 'stone') it.g.traverse(o => { if (o.isMesh && o.material === m0) ms.push(o); }); else ms.push(top); it.fin.top = { ms, m0 }; if (it.fin.stone && it.fin.stone.m0 === m0) delete it.fin.stone; }
    }
  }
  function finApply(it) {
    const d = it.def, F = it.fin || {}, set = (e, m) => { e.ms.forEach(o => { o.material = m; }); };
    if (F.soft) { const m0 = F.soft.m0; set(F.soft, d.fab || d.col !== undefined ? FIN.make('soft', d.fab || FIN.fabOf(m0), d.col !== undefined ? d.col : m0.userData.hex, m0) : m0); }
    if (F.wood) set(F.wood, d.wood ? FIN.make('wood', d.wood, 0, F.wood.m0) : F.wood.m0);
    if (F.stone) set(F.stone, d.stone ? FIN.make('stone', d.stone, 0, F.stone.m0) : F.stone.m0);
    if (F.top) set(F.top, d.top ? FIN.make('stone', d.top, 0, F.top.m0) : F.top.m0);
  }
  function restyle(it, type) { // 换款：位置、朝向、已选的面料和颜色都留着
    const base = it.def.base || it.def.type, def = { type, x: it.def.x, z: it.def.z, rot: it.def.rot }; if (it.def.slot) def.slot = it.def.slot; if (type !== base) def.base = base;
    if (it.def.fab) def.fab = it.def.fab; if (it.def.col !== undefined) def.col = it.def.col; if (it.def.top) def.top = it.def.top; if (it.def.chair) def.chair = it.def.chair;
    removeItem(it); const n = addItem(def); save(); syncScheme(); collide(); shKick(30); return n;
  }
  const custom = d => !!(d.base || d.fab || d.col !== undefined || d.wood || d.stone || d.top || d.chair);
  const CHAIRS = [[1, '圆枕靠背木椅'], [2, '皮面实木椅'], [3, '圆环靠背木椅'], [4, '钢管圆座椅'], [5, '全包皮椅']];
  // 换餐椅：餐桌这一件里，每个座位上的椅子换成选定的那款，位置和朝向不动
  function swapChairs(g, k) { const P = g.userData.parts; if (!P || !P.seats || !window.HBT_SWCHAIR) return; P.seats.forEach(s => { const old = g.children.find(o => !o.isMesh && Math.abs(o.position.x - s.x) < 0.02 && Math.abs(o.position.z - s.z) < 0.02); if (!old) return; const c = window.HBT_SWCHAIR(k); c.position.copy(old.position); c.rotation.y = old.rotation.y; g.remove(old); g.add(c); }); }
  function custNote(d) { // 清单里的一行说明，各段用全角空格隔开（翻译时逐段翻）
    const a = [], nm = (list, v) => { const h = list.find(x => x[0] === v); return h ? h[1] : ''; };
    if (d.base && CAT[d.base]) a.push(CAT[d.base].cat === '茶几' ? '换款' : '同尺寸换款'); if (d.fab) a.push(nm(FIN.fabrics, d.fab)); if (d.col !== undefined) a.push(nm(FIN.colors, d.col)); if (d.wood) a.push(nm(FIN.woods, d.wood)); if (d.stone) a.push(nm(FIN.stones, d.stone)); if (d.top) a.push('桌面' + nm(FIN.tops, d.top)); if (d.chair) a.push(nm(CHAIRS, d.chair));
    return a.filter(Boolean).join('　');
  }
  // 可替换产品换上去以后，主体的长、深、高要和方案里原来那件完全一样：量出新模型主体的实际外框，三个方向分别缩放到原尺寸。
  // 主体不算床头柜和台灯、餐椅和书椅、桌面上的摆件；沙发的高按款式自己的标称高度换算（靠包会高出靠背）
  function exactScale(g, c0, B) {
    const cat = c0.cat, bx = new T.Box3(), box = new T.Box3(), col = c0.col && c0.col[0]; let any = false; g.updateMatrixWorld(true);
    g.traverse(o => { if (!o.isMesh || o.isInstancedMesh) return; bx.setFromObject(o); const cx = (bx.min.x + bx.max.x) / 2, cz = (bx.min.z + bx.max.z) / 2;
      if (cat === '床' && Math.abs(cx) > 1.25) return;
      if ((cat === '餐桌椅' || cat === '书桌椅') && (bx.min.y > 0.74 || bx.max.y > 0.8 || (col && (Math.abs(cx - col[0]) > col[2] / 2 || Math.abs(cz - col[1]) > col[3] / 2)))) return;
      box.union(bx); any = true; });
    if (!any) return fitScale(c0, B);
    const t = dims3(B), n = dims3(c0), bc = B.col && B.col[0], cl = v => Math.max(0.6, Math.min(1.7, v));
    let tx = t ? t[0] : bc ? bc[2] : B.w, tz = t ? t[1] : bc ? bc[3] : B.d; const my = cat === '沙发' && n ? n[2] : box.max.y;
    if (cat === '沙发' && bc) { tx = bc[2]; tz = bc[3]; } // 带贵妃位的原款：清单上的深度含贵妃位，直排沙发按主体那一段的深度
    // 茶几多是一大一小的组合，和原来那件形状不同：按实物尺寸摆，整组超过 1500 × 1000 才等比缩（两边过道、单椅都让得开）
    if (cat === '茶几') { const u = Math.max(0.6, Math.min(1, 1.5 / (box.max.x - box.min.x), 1.0 / (box.max.z - box.min.z))); return [u, u, u]; }
    return [cl(tx / (box.max.x - box.min.x)), t && my > 0.05 ? cl(t[2] / my) : 1, cl(tz / (box.max.z - box.min.z))];
  }
  function addItem(def) {
    const c0 = CAT[def.type]; if (!c0) return null; let c = c0; const SP = window.HBT_SOFT;
    if (SP && SP.isLazy && SP.isLazy(def.type) && !SP.has(def.type)) SP.need(def.type).then(ok => { const old = ok && items.find(x => x.def === def); if (!old) return; const sel = selected === old; removeItem(old); const n = addItem(def); collide(); shKick(30); if (sel && n) select(n, true); }); // 精细模型还没下载完：先用简模顶上，到了原位换
    const g = c.build(); if (def.chair && c0.cat === '餐桌椅') swapChairs(g, def.chair); crisp(g);
    const B = def.base && def.base !== def.type && CAT[def.base], sEx = B && c0.swap ? exactScale(g, c0, B) : null;
    g.position.set(def.x, 0, def.z); g.rotation.y = def.rot || 0; unitG.add(g);
    if (B) { const s = sEx || fitScale(c0, B); g.scale.set(s[0], s[1], s[2]); c = Object.create(c0); c.w = c0.w * s[0]; c.d = c0.d * s[2]; if (c0.col) c.col = c0.col.map(q => [q[0] * s[0], q[1] * s[2], q[2] * s[0], q[3] * s[2]]); c.size = B.size; if (sEx && c0.cat === '茶几') { const bb = new T.Box3().setFromObject(g), q = v => Math.round(v * 100) * 10, sz = (bb.max.x - bb.min.x) > (bb.max.z - bb.min.z) ? ['x', 'z'] : ['z', 'x']; c.size = s[0] > 0.985 ? c0.size : '约 ' + q(bb.max[sz[0]] - bb.min[sz[0]]) + ' × ' + q(bb.max[sz[1]] - bb.min[sz[1]]) + ' × ' + q(Math.min(c0.h || 9, (c0.hh || 0.46) * s[0])) + ' mm'; } const bd = dims3(B); if (sEx && c0.cat === '沙发' && B.col && bd) c.size = '约 ' + Math.round(B.col[0][2] * 1000) + ' × ' + Math.round(B.col[0][3] * 1000) + ' × ' + Math.round(bd[2] * 1000) + ' mm'; } // 原款带贵妃位、换成直排款时：尺寸写主体那一段，不写含贵妃位的深度
    if (def.chair && c0.cat === '餐桌椅') { const nm = CHAIRS.find(x => x[0] === def.chair); if (nm) { if (c === c0) c = Object.create(c0); c.name = c0.name.split(' + 4')[0] + ' + 4 把' + nm[1]; } }
    const it = { def, cat: c, g, parts: g.userData.parts || { seats: [], doors: [], lights: [] }, open: false, lit: false, tvOn: false, t: 0 };
    if (def.on && it.parts.screen) { it.tvOn = true; it.parts.screen.mesh.material = it.parts.screen.on; }
    lampSet(it, dayV < 0.4); // 天色暗时台灯、落地灯自动点亮
    if (!c0.flat && !c0.wall) (c0.col || [[0, 0, c0.w, c0.d]]).forEach(r => g.add(blob(r[2] + 0.2, r[3] + 0.2, r[0], r[1])));
    g.traverse(o => { o.userData.item = it; }); items.push(it);
    if (!c0.fixed) finScan(it);
    packItem(it);
    if (!c0.fixed && custom(def)) finApply(it);
    it.bake = BK.ok ? BK.prep(BK.collect(g, false), /地毯/.test(c0.name) ? 0.1101 : 0.0751) : [];
    if (bkEmpty) setTimeout(bkBlobs, 0);
    return it;
  }
  // ---------- 烘焙光照：按现在摆的是哪一套方案取对应的数据；挪过、换过款的家具改用体积取光 ----------
  let bkSig = '', bkN = 0, bkEmpty = false;
  // 换款、挪动之后地面用的是空房间的光：按每件家具的真实外形现算一张落地遮蔽图（桌脚、床裙、沙发底各是各的形状），铺在它脚下
  const ctG = blobG.clone(); ctG.boundingBox = new T.Box3(new T.Vector3(-0.01, 0, -0.01), new T.Vector3(0.01, 0, 0.01)); ctG.userData = { shared: true }; { const u = ctG.attributes.uv; for (let i = 0; i < u.count; i++) u.setY(i, 1 - u.getY(i)); } // 不参与量尺寸、选框
  const ctM = {}, ctTab = (() => { const C = 0.04, t = []; for (let d = 0; d < 26; d++) { const D = Math.max(d - 0.25, 0.25) * C, a = []; for (let k = 0; k < 32; k++) { const f = y => y * y / (y * y + D * D), l = Math.floor(f(k * C) * 32), h = Math.max(l + 1, Math.round(f((k + 1) * C) * 32)); let m = 0; for (let b = l; b < Math.min(h, 32); b++) m |= 1 << b; a.push(m); } t.push(a); } return t; })();
  function contactMap(it) {
    const C = 0.04, R = 24, inv = new T.Matrix4(), M4 = new T.Matrix4(), L = []; it.g.updateMatrixWorld(true); inv.copy(it.g.matrixWorld).invert(); let x0 = 9, x1 = -9, z0 = 9, z1 = -9;
    it.g.traverse(o => { if (!o.isMesh || o.isInstancedMesh || o.geometry === blobG || o.userData.contact || !o.geometry.attributes.position || !o.visible) return; if (o.material && o.material.transparent) return; const p = o.geometry.attributes.position, q = new Float32Array(p.count * 3), e = M4.multiplyMatrices(inv, o.matrixWorld).elements; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), X = e[0] * x + e[4] * y + e[8] * z + e[12], Z = e[2] * x + e[6] * y + e[10] * z + e[14]; q[i * 3] = X; q[i * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; q[i * 3 + 2] = Z; if (X < x0) x0 = X; if (X > x1) x1 = X; if (Z < z0) z0 = Z; if (Z > z1) z1 = Z; } L.push([q, o.geometry.index ? o.geometry.index.array : null]); });
    if (!L.length || x1 - x0 > 5 || z1 - z0 > 5) return null; x0 -= 0.8; z0 -= 0.8; x1 += 0.8; z1 += 0.8; const W = Math.ceil((x1 - x0) / C), H = Math.ceil((z1 - z0) / C), V = new Int32Array(W * H), put = (x, y, z) => { if (y < 1.28 && y > -0.05) V[((z - z0) / C | 0) * W + ((x - x0) / C | 0)] |= 1 << Math.max(0, y / C | 0); };
    L.forEach(([q, I]) => { const n = I ? I.length : q.length / 3; for (let i = 0; i + 2 < n; i += 3) { const a = (I ? I[i] : i) * 3, b = (I ? I[i + 1] : i + 1) * 3, c = (I ? I[i + 2] : i + 2) * 3, ux = q[b] - q[a], uy = q[b + 1] - q[a + 1], uz = q[b + 2] - q[a + 2], vx = q[c] - q[a], vy = q[c + 1] - q[a + 1], vz = q[c + 2] - q[a + 2], m = Math.min(160, Math.ceil(Math.sqrt(Math.max(ux * ux + uy * uy + uz * uz, vx * vx + vy * vy + vz * vz, (ux - vx) ** 2 + (uy - vy) ** 2 + (uz - vz) ** 2)) / 0.03)); for (let s = 0; s < m; s++) for (let t = 0; s + t < m; t++) { const g = (s + 0.33) / m, h = (t + 0.33) / m; put(q[a] + ux * g + vx * h, q[a + 1] + uy * g + vy * h, q[a + 2] + uz * g + vz * h); } } });
    const px = new Uint8Array(W * H * 4), A = 20, dir = []; for (let a = 0; a < A; a++) dir.push([Math.cos((a + 0.5) * 6.28318 / A), Math.sin((a + 0.5) * 6.28318 / A)]);
    for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) { let s = 0; for (let a = 0; a < A; a++) { const dx = dir[a][0], dz = dir[a][1]; let m = 0; for (let k = 0; k < R; k++) { const X = Math.round(x + dx * k), Z = Math.round(z + dz * k); if (X < 0 || Z < 0 || X >= W || Z >= H) break; let v = V[Z * W + X]; const t = ctTab[k]; while (v) { const b = 31 - Math.clz32(v & -v); m |= t[b]; v &= v - 1; } if (m === -1) break; } m -= (m >>> 1) & 0x55555555; m = (m & 0x33333333) + ((m >>> 2) & 0x33333333); s += Math.imul((m + (m >>> 4)) & 0x0F0F0F0F, 0x01010101) >>> 24; }
      const e = Math.min(x, z, W - 1 - x, H - 1 - z) / 8, o = Math.pow(s / (A * 32), 1.12) * Math.min(1, e); const j = (z * W + x) * 4; px[j] = px[j + 1] = px[j + 2] = 255; px[j + 3] = Math.round(o * 255); }
    const tx = new T.DataTexture(px, W, H, T.RGBAFormat); tx.magFilter = tx.minFilter = T.LinearFilter; tx.needsUpdate = true; return { m: new T.MeshBasicMaterial({ map: tx, color: 0x2a1b0f, transparent: true, opacity: 0.84, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -30 }), x: x0 + W * C / 2, z: z0 + H * C / 2, w: W * C, d: H * C };
  }
  function contactOf(it) { // 同一款只算一次；一次只算一件，不卡画面
    if (it.ct !== undefined || it.cat.flat || it.cat.wall) return false; const k = it.def.type + '|' + it.g.scale.toArray().map(v => v.toFixed(3)) + '|' + (it.def.chair || '') + '|' + (window.HBT_SOFT && HBT_SOFT.has(it.def.type) ? 1 : 0); if (ctM[k] === undefined) ctM[k] = contactMap(it); const c = it.ct = ctM[k]; if (!c) return true;
    const m = new T.Mesh(ctG, c.m); m.frustumCulled = false; m.scale.set(c.w, 1, c.d); m.position.set(c.x, 0.0035, c.z); m.renderOrder = 1; m.raycast = () => { }; m.userData.contact = true; it.g.add(m); return true;
  }
  // 压在地毯上的那一块另铺一片，贴着毯面；铺在石材上的贴着石材，家具脚不会被盖住一截
  const ctRug = () => { const rugs = items.filter(i => i.cat.flat && /rug/.test(i.def.type)).map(i => new T.Box3().setFromObject(i.g)), v = new T.Vector3(), inv = new T.Matrix4();
    items.forEach(it => { it.g.children.filter(o => o.userData.rugct).forEach(o => { it.g.remove(o); o.geometry.dispose(); }); if (!it.ct || !bkEmpty) return; const c = it.ct; it.g.updateMatrixWorld(true); inv.copy(it.g.matrixWorld).invert(); const w = new T.Box3(); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(q => w.expandByPoint(v.set(c.x + q[0] * c.w / 2, 0, c.z + q[1] * c.d / 2).applyMatrix4(it.g.matrixWorld)));
      rugs.forEach(b => { const x0 = Math.max(w.min.x, b.min.x), x1 = Math.min(w.max.x, b.max.x), z0 = Math.max(w.min.z, b.min.z), z1 = Math.min(w.max.z, b.max.z); if (x1 - x0 < 0.02 || z1 - z0 < 0.02) return; const P = [], U = []; [[x0, z0], [x0, z1], [x1, z1], [x1, z0]].forEach(q => { v.set(q[0], b.max.y + 0.0016, q[1]).applyMatrix4(inv); P.push(v.x, v.y, v.z); U.push((v.x - c.x) / c.w + 0.5, (v.z - c.z) / c.d + 0.5); });
        const ge = new T.BufferGeometry(); ge.setAttribute('position', new T.Float32BufferAttribute(P, 3)); ge.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); ge.setAttribute('normal', new T.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); ge.setIndex([0, 1, 2, 0, 2, 3]); ge.boundingBox = ctG.boundingBox.clone(); const m = new T.Mesh(ge, c.m); m.frustumCulled = false; m.renderOrder = 1; m.raycast = () => { }; m.userData.contact = m.userData.rugct = true; it.g.add(m); }); }); };
  window.addEventListener('pointerup', () => setTimeout(() => { if (bkEmpty) { ctRug(); shKick(2); } }, 60));
  let ctT = 0; const contacts = () => { ctT = 0; if (!bkEmpty) return; const it = items.find(i => i.ct === undefined && !i.cat.flat && !i.cat.wall); if (!it) return; contactOf(it); bkBlobs(); shKick(2); if (!ctT) ctT = setTimeout(contacts, 24); };
  const bkBlobs = () => { ctRug(); items.forEach(it => it.g.children.forEach(o => { if (o.userData.contact) o.visible = bkEmpty; else if (o.geometry === blobG) o.visible = !(it.ct && bkEmpty) && (!(it.bk >= 0) || bkEmpty); })); if (bkEmpty && !ctT && items.some(i => i.ct === undefined && !i.cat.flat && !i.cat.wall)) ctT = setTimeout(contacts, 24); };
  function bakeSync(force) {
    if (!BK.ok || !unit) return; if (!force && ++bkN % 12) return;
    items.forEach(it => { if (it.bk >= 0) { const r = BK.cur.m.items[it.bk]; if (Math.abs(it.g.position.x - r.x) > 0.012 || Math.abs(it.g.position.z - r.z) > 0.012 || Math.abs(Math.sin((it.g.rotation.y - r.rot) / 2)) > 0.004) { BK.release(it); } } });
    if (BK.on && !bkEmpty && unit.key === BK.cur.key.split('-')[0]) { const st = items.filter(it => it.bk >= 0 && !it.cat.wall).length; if (st < bkBase) { bkEmpty = true; items.forEach(it => { if (it.cat.flat) BK.release(it); }); const u1 = unit, s1 = bakeShell; BK.need(unit.key + '-e').then(D => { if (D && unit === u1 && bakeShell === s1) { BK.shell(D, bakeShell); } bkBlobs(); }); } }
    const sl = unit.slots || {}, n = []; for (const k in sl) sl[k].options.forEach((id, i) => { n[i] = (n[i] || 0) + (items.some(it => it.def.type === id || it.def.base === id) ? 1 : 0); }); if (!n.length) return;
    const key = unit.key + '-' + n.indexOf(Math.max.apply(null, n)), sig = key + '|' + bakeShell.length; if (sig === bkSig) return; bkSig = sig; bkEmpty = false; const u0 = unit, sh0 = bakeShell;
    BK.need(key).then(D => { if (unit !== u0 || bakeShell !== sh0 || bkSig !== sig) return; if (!D) { BK.failed = true; if (BK.on) BK.off(); setDaylight(dayV); return; } BK.apply(D, bakeShell, items); topL.visible = false; bkBase = D.m.items.filter(r => !(CAT[r.type] || {}).wall).length; bkBlobs(); setDaylight(dayV); shKick(20); probeDirty = 3; });
  }
  // ---------- 房间反射探针：在客餐厅、卧室正中各拍一张全景，预滤波后当反射源；人在哪个房间就用哪张 ----------
  function probeSoon() { if (BK.on) probeDirty = 3; } let probes = [], probeCur = null, probeDirty = 0; const env0 = scene.environment;
  let bkBase = 0;
  function probeRooms() { // 相连的分区合成一间
    const z = unit.zones || [], pick = re => { const a = z.filter(r => re.test(r[0])); return a.length ? [Math.min(...a.map(r => r[1])), Math.min(...a.map(r => r[2])), Math.max(...a.map(r => r[3])), Math.max(...a.map(r => r[4]))] : null; };
    return [[/客厅|餐区|厨房|书房|书桌|书区/, 1.25], [/卧/, 1.2], [/入户|走廊|过道|玄关/, 1.3]].map(p => ({ b: pick(p[0]), y: p[1] })).filter(p => p.b);
  }
  function probeBake() {
    probes.forEach(p => p.rt && p.rt.dispose()); probes = []; probeCur = null; scene.environment = env0; if (!BK.on) return;
    const cube = new T.WebGLCubeRenderTarget(coarse ? 128 : 256, { format: T.RGBAFormat, type: T.HalfFloatType, generateMipmaps: false, encoding: T.sRGBEncoding }), cc = new T.CubeCamera(0.05, 400, cube), pm = new T.PMREMGenerator(renderer), exp = renderer.toneMappingExposure, H = unit.ceil;
    const hid = [labelG, tableG, avatar && avatar.mesh].concat(shafts, refl ? [refl] : []).filter(o => o && o.visible); hid.forEach(o => { o.visible = false; }); const cv = ceilG.visible, dv = ceilDeco.visible; ceilG.visible = ceilDeco.visible = true;
    try { probeRooms().forEach(r => { const b = r.b, x = (b[0] + b[2]) / 2, z = (b[1] + b[3]) / 2; let px = x, pz = z; items.some(it => { if (it.cat.flat || it.cat.wall) return false; if (Math.hypot(it.g.position.x - px, it.g.position.z - pz) < 0.7) { pz += 0.9; return true; } return false; });
      cc.position.set(px, r.y + 0.15, pz); BK.uniforms.uRfl.value.x = 0; renderer.toneMappingExposure = -1; cc.update(renderer, scene); renderer.toneMappingExposure = exp; const rt = pm.fromCubemap(cube.texture); probes.push({ rt, b, p: cc.position.clone(), H }); }); } catch (err) { if (window.console) console.warn('probe', err.message); }
    renderer.toneMappingExposure = exp; hid.forEach(o => { o.visible = true; }); ceilG.visible = cv; ceilDeco.visible = dv; cube.dispose(); pm.dispose();
    let s = 0, n = 0; BK.uniforms.uBk.value.w = 0.42;
  }
  function probeAt(x, z) { if (!probes.length) return; let best = probes[0], bd = 1e9; probes.forEach(p => { const b = p.b, d = Math.hypot(Math.max(b[0] - x, 0, x - b[2]), Math.max(b[1] - z, 0, z - b[3])); if (d < bd - 1e-4) { bd = d; best = p; } }); if (best === probeCur) return; probeCur = best; scene.environment = best.rt.texture; const U = BK.uniforms, b = best.b; U.uBx0.value.set(b[0], 0, b[1]); U.uBx1.value.set(b[2], best.H, b[3]); U.uBxP.value.set(best.p.x, best.p.y, best.p.z, 1); }
  function removeItem(it) { if (player.on === it) standUp(); unitG.remove(it.g); disposeTree(it.g); items.splice(items.indexOf(it), 1); if (selected === it) selected = null; if (near === it) near = null; }
  function save() { store.set(unit.key, items.filter(i => i !== (placing && placing.isNew ? placing.it : null)).map(i => i.def)); }
  function l2w(it, lx, lz) { lx *= it.g.scale.x; lz *= it.g.scale.z; const c = Math.cos(it.g.rotation.y), s = Math.sin(it.g.rotation.y); return [it.g.position.x + lx * c + lz * s, it.g.position.z - lx * s + lz * c]; }
  function itemCols(it) {
    if (it.cat.flat || it.cat.wall || (placing && placing.it === it) || (dragIt && dragIt.it === it && dragIt.live)) return [];
    return (it.cat.col || [[0, 0, it.cat.w, it.cat.d]]).map(c => { const p = l2w(it, c[0], c[1]); return { x: p[0], z: p[1], w: c[2], d: c[3], rot: it.g.rotation.y }; });
  }
  function distToItem(it, px, pz) {
    const dx = px - it.g.position.x, dz = pz - it.g.position.z, c = Math.cos(it.g.rotation.y), s = Math.sin(it.g.rotation.y), lx = dx * c - dz * s, lz = dx * s + dz * c;
    const ex = Math.max(Math.abs(lx) - it.cat.w / 2, 0), ez = Math.max(Math.abs(lz) - it.cat.d / 2, 0); return Math.hypot(ex, ez);
  }
  function actionsOf(it) {
    const a = [], p = it.parts;
    if (p.lie) a.push({ k: 'lie', label: '躺下' });
    if (p.seats && p.seats.length) a.push({ k: 'sit', label: '坐下' });
    if (p.screen) a.push({ k: 'tv', label: it.tvOn ? '关闭电视' : '打开电视' });
    if (p.doors && p.doors.length) a.push({ k: 'door', label: it.open ? '关上柜门' : '打开柜门' });
    if (p.spin) a.push({ k: 'spin', label: '转动书架' });
    if (p.lights && p.lights.length) a.push({ k: 'light', label: it.lit ? '关灯' : '开灯' });
    return a;
  }
  function doAction(it, k) {
    const p = it.parts;
    if (k === 'tv') { it.tvOn = !it.tvOn; if (it.tvOn) tvPlay(it, true); else { tvPlay(it, false); p.screen.mesh.material = p.screen.off; } accReset(); }
    else if (k === 'spin') { it.spinTo = (it.spinTo || 0) + PI * 2; }
    else if (k === 'door') it.open = !it.open;
    else if (k === 'light') { it.lit = !it.lit; p.lights.forEach(l => { l.light.intensity = it.lit ? l.power : 0; l.glow.emissiveIntensity = it.lit ? 1.6 : 0.15; }); }
    else if (k === 'sit') {
      let best = null, bd = 1e9; p.seats.forEach(s => { const w = l2w(it, s.x, s.z), d = Math.hypot(w[0] - player.x, w[1] - player.z); if (d < bd) { bd = d; best = { s, w }; } });
      const go = () => { if (!it.g.parent) return; player.state = 'sit'; player.on = it; player.x = best.w[0]; player.z = best.w[1]; player.yaw = it.g.rotation.y + best.s.face; player.seatY = best.s.y * it.g.scale.y; if (view === 'first') camYaw = player.yaw; if (it.cat.cat === '沙发' || it.cat.cat === '单椅') watch(); else player.tv = null; };
      if (player.state !== 'walk') standUp(); if (Math.hypot(best.w[0] - player.x, best.w[1] - player.z) > 1.1) walkTo(best.w[0], best.w[1], go); else go();
    } else if (k === 'lie') {
      const w = l2w(it, p.lie.x, p.lie.z), go = () => { if (!it.g.parent) return; player.state = 'lie'; player.on = it; player.x = w[0]; player.z = w[1]; player.yaw = it.g.rotation.y; player.seatY = p.lie.y * it.g.scale.y; };
      if (player.state !== 'walk') standUp(); if (distToItem(it, player.x, player.z) > 0.9) walkTo(it.g.position.x, it.g.position.z, go); else go();
    }
    if (selected === it && panelMode === 'item') showItem(it);
  }
  function standUp() {
    if (player.state === 'walk') return;
    if (player.useFx) { const fx = player.useFx, bk = player.back; player.useFx = null; player.back = null; if (fx.leave) fx.leave(); if (bk) { player.x = bk[0]; player.z = bk[1]; player.state = 'walk'; player.on = null; return; } }
    const it = player.on, f = player.state === 'lie' ? it.g.rotation.y : player.yaw;
    if (player.state === 'lie' && it) { const w = l2w(it, 0, it.cat.d / 2 + 0.35); player.x = w[0]; player.z = w[1]; }
    else { player.x += Math.sin(f) * 0.55; player.z += Math.cos(f) * 0.55; }
    player.state = 'walk'; player.on = null;
  }

  // ---------- 角色 ----------
  const fig = (function () { // 人物：用软体网格把躯干、头、四肢做成连贯的曲面，不再是球和圆柱拼接
    const root = new T.Group(), inner = new T.Group(); root.add(inner); root.add(blob(0.62, 0.62, 0, 0));
    const m = (c, r) => std({ color: c, roughness: r || 0.8 });
    // 衣服、皮肤、头发各有一张细纹理：针织的 V 形线圈、斜纹布、皮肤上的细微色差、一根根的发丝
    const ftex = (size, rep, draw) => { const c = document.createElement('canvas'); c.width = c.height = size; let a = 11; const r = () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; draw(c.getContext('2d'), size, r); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep, rep); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
    const knitT = ftex(128, 14, (g, s) => { g.fillStyle = '#d2cbbd'; g.fillRect(0, 0, s, s); g.lineCap = 'round'; g.lineWidth = 3; for (let y = -8; y < s + 8; y += 8) for (let x = 0; x < s; x += 8) { g.strokeStyle = '#fbf8f1'; g.beginPath(); g.moveTo(x + 0.5, y); g.lineTo(x + 3.5, y + 7); g.stroke(); g.strokeStyle = '#ebe6dc'; g.beginPath(); g.moveTo(x + 7.5, y); g.lineTo(x + 4.5, y + 7); g.stroke(); } });
    const twillT = ftex(64, 55, (g, s) => { g.fillStyle = '#d9d2c8'; g.fillRect(0, 0, s, s); g.lineWidth = 1.3; for (let i = -s; i < s * 2; i += 4) { g.strokeStyle = 'rgba(255,255,255,0.5)'; g.beginPath(); g.moveTo(i, 0); g.lineTo(i + s, s); g.stroke(); g.strokeStyle = 'rgba(60,50,40,0.35)'; g.beginPath(); g.moveTo(i + 2, 0); g.lineTo(i + 2 + s, s); g.stroke(); } });
    const skinT = ftex(256, 9, (g, s, r) => { g.fillStyle = '#f4ebe3'; g.fillRect(0, 0, s, s); for (let i = 0; i < 6000; i++) { g.fillStyle = r() > 0.5 ? 'rgba(255,255,255,0.10)' : 'rgba(170,100,80,0.09)'; g.fillRect(r() * s, r() * s, 1.4, 1.4); } for (let i = 0; i < 50; i++) { const x = r() * s, y = r() * s, rad = 10 + r() * 30, gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, r() > 0.5 ? 'rgba(255,190,170,0.10)' : 'rgba(255,255,255,0.08)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2); } });
    const hairT = ftex(128, 22, (g, s, r) => { g.fillStyle = '#b9a28e'; g.fillRect(0, 0, s, s); for (let x = 0; x < s; x++) { g.fillStyle = r() > 0.55 ? 'rgba(255,236,210,' + (0.08 + r() * 0.2) + ')' : 'rgba(25,12,6,' + (0.1 + r() * 0.28) + ')'; g.fillRect(x, 0, 1, s); } });
    const skin = std({ color: 0xf6dccb, roughness: 0.55, map: skinT, bumpMap: skinT, bumpScale: 0.0007, emissive: 0x5a2414, emissiveIntensity: 0.035 }), top = std({ color: 0xf6efe3, roughness: 0.96, map: knitT, bumpMap: knitT, bumpScale: 0.014 }), pants = std({ color: 0x9c8a78, roughness: 0.9, map: twillT, bumpMap: twillT, bumpScale: 0.003 });
    const shoe = m(0xcdb59a, 0.35), belt = m(0x4a342a, 0.45), hair = std({ color: 0x4d3323, roughness: 0.4, map: hairT, bumpMap: hairT, bumpScale: 0.003 }), dark = m(0x241a15, 0.35), lip = m(0xc9736f, 0.32), white = m(0xf6f2ec, 0.3), iris = m(0x4a2f1c, 0.25), gold = std({ color: 0xd9b56a, roughness: 0.25, metalness: 1 }), blush = new T.MeshBasicMaterial({ color: 0xe89a8a, transparent: true, opacity: 0.2, depthWrite: false });
    const figUV = geo => { const g2 = geo.toNonIndexed(), p = g2.attributes.position.array, n = p.length / 9, uv = new Float32Array(n * 6); for (let i = 0; i < n; i++) { const o = i * 9, ax = p[o + 3] - p[o], ay = p[o + 4] - p[o + 1], az = p[o + 5] - p[o + 2], bx = p[o + 6] - p[o], by = p[o + 7] - p[o + 1], bz = p[o + 8] - p[o + 2], nx = Math.abs(ay * bz - az * by), ny = Math.abs(az * bx - ax * bz), nz = Math.abs(ax * by - ay * bx), k = nx >= ny && nx >= nz ? 0 : ny >= nz ? 1 : 2; for (let j = 0; j < 3; j++) { const q = o + j * 3; uv[i * 6 + j * 2] = k === 0 ? p[q + 2] : p[q]; uv[i * 6 + j * 2 + 1] = k === 1 ? p[q + 2] : p[q + 1]; } } g2.setAttribute('uv', new T.BufferAttribute(uv, 2)); g2.computeVertexNormals(); return g2; };
    const add = (p, geo, mat, x, y, z) => { const o = new T.Mesh(geo, mat); o.position.set(x || 0, y || 0, z || 0); o.castShadow = true; p.add(o); return o; };
    const sph = (rx, ry, rz) => { const g = new T.SphereGeometry(1, 20, 14); g.scale(rx, ry, rz); return g; };
    // clipY：把网格在这个高度以下的部分压平，裤脚和鞋底因此是平口而不是圆球
    const soft = (p, prims, mat, cell, clipY) => { const d = HBT_SDF.mesh(prims, { cell: cell || 0.011 }), g = new T.BufferGeometry(); if (clipY != null) for (let i = 1; i < d.pos.length; i += 3) if (d.pos[i] < clipY) d.pos[i] = clipY; g.setAttribute('position', new T.BufferAttribute(d.pos, 3)); g.setIndex(new T.BufferAttribute(d.idx, 1)); g.computeVertexNormals(); if (!mat.map) return add(p, g, mat); const u = figUV(g); smoothN(g, u); return add(p, u, mat); };
    // 贴图用的是拆开的三角面，法线会变成一块一块的；这里把连续曲面上算好的平滑法线搬过去
    function smoothN(src, dst) { const sp = src.attributes.position.array, sn = src.attributes.normal.array, ix = src.index.array, dn = dst.attributes.normal.array; for (let i = 0; i < ix.length; i++) { const a = ix[i] * 3; dn[i * 3] = sn[a]; dn[i * 3 + 1] = sn[a + 1]; dn[i * 3 + 2] = sn[a + 2]; } dst.attributes.normal.needsUpdate = true; return 1; }
    // 高腰阔腿裤：胯、臀、腰头连成一体，上衣下摆收进腰里，腰上一条细皮带
    soft(inner, [['e', 0, 0.935, 0, 0.154, 0.115, 0.106, 0.05], ['e', 0, 0.875, -0.03, 0.134, 0.09, 0.09, 0.05], ['b', 0, 0.995, 0, 0.123, 0.068, 0.091, 0.055, 0.04], ['c', -0.084, 0.84, 0, 0.0848, 0.165, 0.0898, 1, 0.05], ['c', 0.084, 0.84, 0, 0.0848, 0.165, 0.0898, 1, 0.05]], pants);
    const body = new T.Group(); body.position.y = 0.92; inner.add(body);
    { const bl = add(inner, new T.TorusGeometry(0.1235, 0.0105, 10, 44), belt, 0, 1.058, 0); bl.rotation.x = PI / 2; bl.scale.set(1, 0.745, 1.35); add(inner, new T.BoxGeometry(0.03, 0.024, 0.006), gold, 0, 1.058, 0.104); add(inner, new T.BoxGeometry(0.018, 0.012, 0.007), belt, 0, 1.058, 0.105); }
    soft(body, [['e', 0, 0.165, 0, 0.117, 0.14, 0.087, 0.06], ['e', 0, 0.215, 0.006, 0.127, 0.06, 0.097, 0.05], ['e', 0, 0.345, 0.002, 0.136, 0.145, 0.097, 0.07], ['e', -0.057, 0.352, 0.064, 0.055, 0.05, 0.045, 0.05], ['e', 0.057, 0.352, 0.064, 0.055, 0.05, 0.045, 0.05],
      ['e', -0.126, 0.452, -0.004, 0.066, 0.04, 0.055, 0.07], ['e', 0.126, 0.452, -0.004, 0.066, 0.04, 0.055, 0.07], ['e', 0, 0.468, -0.012, 0.112, 0.05, 0.066, 0.06]], top);
    soft(body, [['e', 0, 0.61, 0, 0.04, 0.1, 0.041, 0.02], ['e', 0, 0.518, 0.008, 0.055, 0.03, 0.044, 0.04]], skin, 0.007);
    { const col = add(body, new T.TorusGeometry(0.058, 0.0105, 10, 36), top, 0, 0.52, 0.005); col.rotation.x = PI / 2; col.scale.set(1, 0.8, 1); const ch = add(body, new T.TorusGeometry(0.052, 0.0012, 5, 40), gold, 0, 0.53, 0.012); ch.rotation.x = PI / 2 - 0.5; ch.castShadow = false; add(body, sph(0.0045, 0.0045, 0.003), gold, 0, 0.503, 0.057).castShadow = false; }
    const head = new T.Group(); head.position.y = 0.695; head.scale.setScalar(0.9); body.add(head);
    soft(head, [['e', 0, 0.022, -0.008, 0.093, 0.116, 0.105, 0.04], ['e', 0, -0.052, 0.02, 0.059, 0.064, 0.069, 0.05], ['e', -0.04, -0.026, 0.05, 0.031, 0.04, 0.033, 0.04], ['e', 0.04, -0.026, 0.05, 0.031, 0.04, 0.033, 0.04], ['e', 0, -0.103, 0.05, 0.026, 0.02, 0.026, 0.03],
      ['e', 0, -0.008, 0.098, 0.009, 0.026, 0.014, 0.02], ['e', 0, -0.03, 0.105, 0.0125, 0.01, 0.012, 0.012], ['e', 0, 0.036, 0.083, 0.062, 0.012, 0.018, 0.03], ['e', -0.097, -0.004, -0.008, 0.01, 0.026, 0.016, 0.01], ['e', 0.097, -0.004, -0.008, 0.01, 0.026, 0.016, 0.01]], skin, 0.006);
    const eyes = []; [-1, 1].forEach(s => { const e = new T.Group(); e.position.set(s * 0.034, 0.012, 0.0965); head.add(e); const nc = o => { o.castShadow = false; return o; };
      nc(add(e, sph(0.0158, 0.0094, 0.0062), white)); nc(add(e, sph(0.0082, 0.0086, 0.004), iris, -s * 0.0006, 0, 0.0044)); nc(add(e, sph(0.0037, 0.0037, 0.003), dark, -s * 0.0006, 0, 0.0068)); nc(add(e, sph(0.0018, 0.0018, 0.0014), white, 0.0028, 0.003, 0.0088));
      nc(add(e, sph(0.0168, 0.0036, 0.0068), skin, 0, 0.0118, 0.0008)); nc(add(e, sph(0.0166, 0.0012, 0.0062), dark, 0, 0.0088, 0.0026)); nc(add(e, sph(0.004, 0.0012, 0.003), dark, s * 0.0172, 0.0086, 0.0005)).rotation.z = s * 0.5; eyes.push(e);
      const br = nc(add(head, sph(0.0178, 0.0021, 0.0035), hair, s * 0.036, 0.042, 0.1025)); br.rotation.z = -s * 0.07; br.rotation.y = s * 0.3; });
    [-1, 1].forEach(s => { add(head, sph(0.0095, 0.0042, 0.0058), lip, s * 0.0072, -0.0585, 0.0975).castShadow = false; }); add(head, sph(0.0155, 0.0058, 0.0068), lip, 0, -0.0668, 0.0958).castShadow = false; add(head, sph(0.017, 0.0011, 0.004), dark, 0, -0.0622, 0.0985).castShadow = false;
    // 头发：中分、向后梳拢，脑后一个低发髻；耳朵和耳钉露在外面
    soft(head, [['e', 0, 0.066, -0.034, 0.098, 0.09, 0.108, 0.03], ['e', 0, 0.104, -0.04, 0.078, 0.052, 0.088, 0.04], ['e', -0.05, 0.09, 0.022, 0.046, 0.026, 0.042, 0.03], ['e', 0.05, 0.09, 0.022, 0.046, 0.026, 0.042, 0.03], ['e', -0.084, 0.04, -0.046, 0.026, 0.062, 0.07, 0.03], ['e', 0.084, 0.04, -0.046, 0.026, 0.062, 0.07, 0.03],
      ['e', 0, -0.012, -0.07, 0.085, 0.085, 0.058, 0.04], ['e', 0, -0.115, -0.07, 0.083, 0.14, 0.044, 0.04], ['e', -0.09, -0.035, -0.036, 0.021, 0.085, 0.048, 0.03], ['e', 0.09, -0.035, -0.036, 0.021, 0.085, 0.048, 0.03]], hair, 0.007);
    [-1, 1].forEach(s => { const b = add(head, sph(0.024, 0.017, 0.006), blush, s * 0.054, -0.026, 0.0815); b.castShadow = false; b.rotation.y = s * 0.5; add(head, sph(0.005, 0.005, 0.005), gold, s * 0.1, -0.031, -0.006); });
    const legs = [], arms = [];
    [-1, 1].forEach(s => {
      const th = new T.Group(); th.position.set(s * 0.084, 0.9, 0); inner.add(th); soft(th, [['c', 0, -0.21, 0, 0.083, 0.298, 0.088, 0.94, 0.03]], pants);
      const kn = new T.Group(); kn.position.y = -0.42; th.add(kn); soft(kn, [['c', 0, -0.24, 0, 0.078, 0.323, 0.083, 1.04, 0.02]], pants, 0.011, -0.432);
      soft(kn, [['e', 0, -0.452, 0.062, 0.039, 0.027, 0.112, 0.02], ['e', 0, -0.448, -0.02, 0.035, 0.032, 0.046, 0.02]], shoe, 0.007, -0.476);
      legs.push({ th, kn, s });
      const ar = new T.Group(); ar.position.set(s * 0.176, 1.375, 0); inner.add(ar); soft(ar, [['c', 0, -0.135, 0, 0.041, 0.178, 0.043, 0.86, 0.03]], top, 0.009);
      const fa = new T.Group(); fa.position.y = -0.27; ar.add(fa); soft(fa, [['c', 0, -0.113, 0, 0.036, 0.15, 0.037, 0.74, 0.03]], top, 0.009);
      soft(fa, [['e', 0, -0.262, 0, 0.017, 0.03, 0.021, 0.02], ['e', -s * 0.002, -0.312, 0.003, 0.0125, 0.036, 0.027, 0.015], ['e', -s * 0.004, -0.298, 0.028, 0.011, 0.022, 0.012, 0.012]], skin, 0.005);
      const seg = (p, L, r) => { add(p, new T.CylinderGeometry(r, r * 0.93, L, 8), skin, 0, -L / 2, 0).castShadow = false; add(p, new T.SphereGeometry(r * 0.95, 8, 6), skin, 0, -L, 0).castShadow = false; };
      [[0.016, 0.034, 0.027], [0.005, 0.037, 0.03], [-0.006, 0.034, 0.027], [-0.017, 0.028, 0.022]].forEach(q => { const g1 = new T.Group(); g1.position.set(-s * 0.002, -0.337, q[0]); g1.rotation.z = -s * 0.16; fa.add(g1); seg(g1, q[1], 0.0057); const g2 = new T.Group(); g2.position.y = -q[1]; g2.rotation.z = -s * 0.32; g1.add(g2); seg(g2, q[2], 0.0053); });
      { const t1 = new T.Group(); t1.position.set(-s * 0.005, -0.303, 0.034); t1.rotation.x = -0.4; t1.rotation.z = -s * 0.1; fa.add(t1); seg(t1, 0.03, 0.0066); const t2 = new T.Group(); t2.position.y = -0.03; t2.rotation.x = 0.25; t1.add(t2); seg(t2, 0.024, 0.006); }
      { const cuff = add(fa, new T.TorusGeometry(0.0275, 0.008, 8, 20), top, 0, -0.238, 0); cuff.rotation.x = PI / 2; if (s > 0) { const br = add(fa, new T.TorusGeometry(0.0225, 0.002, 6, 24), gold, 0, -0.262, 0); br.rotation.x = PI / 2 + 0.2; } }
      ar.rotation.z = s * 0.06; arms.push({ ar, fa, s });
    });
    scene.add(root); return { root, inner, legs, arms, head, body, eyes, t: 0, blink: 2.5 };
  })();
  // ---------- 真人模型：Microsoft Rocketbox Avatar Library（MIT）的写实人物和动作捕捉动画 ----------
  // 加载成功就接到 fig.inner 下面、把程序化人物藏起来；加载失败（断网、文件缺失）就继续用原来的人物
  const avatar = { ready: false, w: { idle: 1, walk: 0, sit: 0 } };
  // 人物模型和它的解析库加起来 1 MB 多，开场是第一人称、看不到人物，所以等第一帧画面出来之后再去取
  const figOld = fig.inner.children.slice(); figOld.forEach(c => { c.visible = false; }); let avatarAsked = false;
  function wantAvatar() { if (avatarAsked) return; avatarAsked = true; const s = document.createElement('script'); s.src = 'avatar-pack.js'; s.async = true; s.onload = loadAvatar; s.onerror = () => { figOld.forEach(c => { c.visible = true; }); }; document.head.appendChild(s); }
  function loadAvatar() {
    const AN = window.HBT_AVATAR_ANIM, B64 = window.HBT_AVATAR_FBX; if (!T.FBXLoader || !AN || !B64) { figOld.forEach(c => { c.visible = true; }); return; }
    const base = 'models/avatar/', TL = new T.TextureLoader(), tx = u => { const t = TL.load(base + u); t.encoding = T.sRGBEncoding; t.anisotropy = 8; return t; };
    const mgr = new T.LoadingManager(); mgr.onError = () => { }; // FBX 里引用的 tga 贴图不随包发布，这里换成转好的 jpg / png
    const warn = console.warn; console.warn = function (m) { if (!/FBXLoader|TGA/.test(String(m))) warn.apply(console, arguments); };
    const old = figOld;
    setTimeout(() => { // 模型以 base64 随脚本一起发布（发布平台不托管 .fbx 文件），页面先出画面再解析
      let o = null; try { const bin = atob(B64), buf = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i); o = new T.FBXLoader(mgr).parse(buf.buffer, base); } catch (err) { o = null; }
      console.warn = warn; if (!o) { old.forEach(c => { c.visible = true; }); return; } const bones = {}; avatar.bones = bones;
      o.traverse(c => {
        if (c.isBone) bones[c.name] = c; if (c.isLight) c.visible = false;
        if (c.isSkinnedMesh) {
          c.frustumCulled = false; c.castShadow = true; c.receiveShadow = false; c.raycast = () => { }; avatar.mesh = c;
          c.material = [].concat(c.material).map(m => { const s = new T.MeshStandardMaterial({ name: m.name, skinning: true, roughness: 0.8, metalness: 0, envMapIntensity: 0.45 }); if (/body/.test(m.name)) s.map = tx('body.jpg'); else if (/head/.test(m.name)) { s.map = tx('head.jpg'); s.roughness = 0.62; } else { s.map = tx('hair.png'); s.transparent = true; s.alphaTest = 0.4; s.side = T.DoubleSide; } return s; });
        }
      });
      Object.keys(AN.fingers).forEach(n => { if (bones[n]) bones[n].quaternion.fromArray(AN.fingers[n]); });
      const clip = k => { const d = AN[k], ts = []; for (let i = 0; i <= d.n; i++) ts.push(i / d.n * d.dur); // 末尾补一帧首帧，循环时不跳
        const tr = [new T.VectorKeyframeTrack('Bip01.position', ts, d.p.concat(d.p.slice(0, 3)))]; Object.keys(d.q).forEach(b => { if (bones[b]) tr.push(new T.QuaternionKeyframeTrack(b + '.quaternion', ts, d.q[b].concat(d.q[b].slice(0, 4)))); }); return new T.AnimationClip(k, d.dur, tr); };
      o.scale.setScalar(0.01); avatar.obj = o; avatar.mixer = new T.AnimationMixer(o); avatar.act = {};
      ['idle', 'walk', 'sit'].forEach(k => { const a = avatar.mixer.clipAction(clip(k)); a.play(); a.setEffectiveWeight(avatar.w[k]); avatar.act[k] = a; });
      fig.inner.add(o); avatar.ready = true;
    }, 400);
  }
  // 坐下时的腿：动作里的椅面高 50 厘米左右，沙发、床沿高低不一。人按座面高度放好以后，用两段骨骼的反解把脚踝拉回原来的高度，脚始终踩在地上
  const ikA = new T.Vector3(), ikB = new T.Vector3(), ikC = new T.Vector3(), ikT = new T.Vector3(), ikN = new T.Vector3(), ikV = new T.Vector3(), ikW = new T.Vector3(), ikQ = new T.Quaternion(), ikP = new T.Quaternion(), ikF = new T.Quaternion(), ikR = new T.Quaternion();
  const ikTurn = (bone, R) => { bone.parent.getWorldQuaternion(ikP); ikQ.copy(ikP).invert().multiply(R).multiply(ikP); bone.quaternion.premultiply(ikQ); bone.updateMatrixWorld(true); };
  function legIK(raise) {
    ['L', 'R'].forEach(s => {
      const th = avatar.bones['Bip01_' + s + '_Thigh'], ca = avatar.bones['Bip01_' + s + '_Calf'], ft = avatar.bones['Bip01_' + s + '_Foot']; if (!th || !ca || !ft) return;
      th.getWorldPosition(ikA); ca.getWorldPosition(ikB); ft.getWorldPosition(ikC); ft.getWorldQuaternion(ikF);
      const l1 = ikA.distanceTo(ikB), l2 = ikB.distanceTo(ikC); ikT.copy(ikC); ikT.y += raise;
      const d = Math.min(l1 + l2 - 0.004, Math.max(Math.abs(l1 - l2) + 0.004, ikA.distanceTo(ikT)));
      ikV.copy(ikA).sub(ikB).normalize(); ikW.copy(ikC).sub(ikB).normalize(); const a0 = Math.acos(Math.max(-1, Math.min(1, ikV.dot(ikW)))), a1 = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2))));
      ikN.crossVectors(ikV, ikW); if (ikN.lengthSq() < 1e-8) return; ikN.normalize(); ikR.setFromAxisAngle(ikN, a1 - a0); ikTurn(ca, ikR); // 先把膝盖弯到新的角度
      ft.getWorldPosition(ikC); ikV.copy(ikC).sub(ikA).normalize(); ikW.copy(ikT).sub(ikA).normalize(); ikR.setFromUnitVectors(ikV, ikW); ikTurn(th, ikR); // 再转大腿，让脚踝落到目标点
      ca.getWorldQuaternion(ikP); ft.quaternion.copy(ikP.invert().multiply(ikF)); // 脚掌保持原来的朝向
    });
  }
  function poseAvatar(dt, st, mv) {
    const AN = window.HBT_AVATAR_ANIM, tgt = st === 'sit' ? 'sit' : (st === 'walk' && mv > 0.08 ? 'walk' : 'idle'), k = reduced ? 1 : Math.min(1, dt * 7);
    ['idle', 'walk', 'sit'].forEach(n => { avatar.w[n] += ((n === tgt ? 1 : 0) - avatar.w[n]) * k; avatar.act[n].setEffectiveWeight(avatar.w[n]); });
    avatar.act.walk.setEffectiveTimeScale(Math.min(1.5, Math.max(0.6, (player.sp || 1.3) / AN.walk.speed))); // 步频跟着移动速度走，脚不打滑
    useUndo(); avatar.mixer.update(reduced ? 0 : (st === 'lie' ? dt * 0.25 : dt));
    // 眨眼：每隔 2.5～6 秒合一下上眼睑，躺下时闭着眼。上眼睑骨头沿自身 x 轴下移约 1.15 厘米正好合上
    if (!avatar.lids) { avatar.lids = ['Bip01_LEyeBlinkTop', 'Bip01_REyeBlinkTop'].map(n => avatar.obj.getObjectByName(n)).filter(Boolean); avatar.lids.forEach(b => { b.userData.x0 = b.position.x; }); avatar.blinkT = 2; avatar.blinkK = 0; }
    avatar.blinkT -= dt; if (avatar.blinkT < -0.16) avatar.blinkT = 2.5 + Math.random() * 3.5;
    const bk = st === 'lie' ? 1 : (reduced ? 0 : (avatar.blinkT < 0 ? Math.sin(Math.min(1, -avatar.blinkT / 0.16) * Math.PI) : 0));
    avatar.blinkK += (bk - avatar.blinkK) * Math.min(1, dt * 30);
    avatar.lids.forEach(b => { b.position.x = b.userData.x0 - 1.15 * avatar.blinkK; });
    // 坐下：动作里髋关节离地 sitHip，椅面按"髋关节高出座面 9 厘米"对齐，腿由 legIK 补偿
    const sy = st === 'sit' ? player.seatY + 0.09 - AN.sitHip - (player.seatY - 0.86) : 0;
    avatar.obj.position.y += (sy - avatar.obj.position.y) * k;
    if (avatar.w.sit > 0.02) { const raise = -(fig.inner.position.y + avatar.obj.position.y) * avatar.w.sit; if (Math.abs(raise) > 0.004) { fig.root.updateMatrixWorld(true); legIK(raise); } }
    usePose(dt);
  }
  // 贴图各向异性过滤开到显卡上限：地砖、地毯、木纹在斜着看的时候不糊
  const maxAniso = renderer.capabilities.getMaxAnisotropy ? renderer.capabilities.getMaxAnisotropy() : 4;
  function crisp(root) { if (coarse) return; root.traverse(o => { if (!o.material) return; [].concat(o.material).forEach(m => { ['map', 'bumpMap', 'normalMap', 'roughnessMap', 'alphaMap'].forEach(k => { const t = m[k]; if (t && t.anisotropy < maxAniso) { t.anisotropy = maxAniso; t.needsUpdate = true; } }); }); }); }
  // ---------- 使用：洗手、洗水果、做饭、洗澡、开冰箱、看电视 ----------
  // 手臂两段骨骼反解：手腕落到目标点，肘部朝 pole 方向；再把手掌转到指定朝向（手指方向 + 掌心方向），手指按 curl 弯曲
  const UP = { w: 0, t: 0, fx: null, touched: new Map() }, uA = new T.Vector3(), uB = new T.Vector3(), uC = new T.Vector3(), uT = new T.Vector3(), u1 = new T.Vector3(), u2 = new T.Vector3(), u3 = new T.Vector3(), uQ = new T.Quaternion(), uI = new T.Quaternion(), uM = new T.Matrix4(), uM2 = new T.Matrix4();
  const touch = b => { if (!UP.touched.has(b)) UP.touched.set(b, b.quaternion.clone()); }, uTurn = (b, q) => { touch(b); ikTurn(b, q); }, BN = n => avatar.bones['Bip01_' + n] || avatar.obj.getObjectByName('Bip01_' + n);
  function armIK(s, tgt, pole, w) {
    const a = BN(s + '_UpperArm'), f = BN(s + '_Forearm'), h = BN(s + '_Hand'); if (!a || !f || !h) return; a.getWorldPosition(uA); f.getWorldPosition(uB); h.getWorldPosition(uC); uT.copy(uC).lerp(tgt, w);
    const l1 = uA.distanceTo(uB), l2 = uB.distanceTo(uC), d = Math.min(l1 + l2 - 0.006, Math.max(Math.abs(l1 - l2) + 0.02, uA.distanceTo(uT))), cl = v => Math.max(-1, Math.min(1, v));
    u1.copy(uA).sub(uB).normalize(); u2.copy(uC).sub(uB).normalize(); const a0 = Math.acos(cl(u1.dot(u2))), a1 = Math.acos(cl((l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2))); u3.crossVectors(u1, u2); if (u3.lengthSq() < 1e-6) u3.crossVectors(u1, pole); u3.normalize(); uTurn(f, uQ.setFromAxisAngle(u3, a1 - a0));
    h.getWorldPosition(uC); u1.copy(uC).sub(uA).normalize(); u2.copy(uT).sub(uA).normalize(); uTurn(a, uQ.setFromUnitVectors(u1, u2));
    f.getWorldPosition(uB); u3.copy(uB).sub(uA); u3.addScaledVector(u2, -u3.dot(u2)); u1.copy(pole); u1.addScaledVector(u2, -u1.dot(u2)); if (u3.lengthSq() < 1e-6 || u1.lengthSq() < 1e-6) return; u3.normalize(); u1.normalize(); let an = Math.acos(cl(u3.dot(u1))); if (u3.cross(u1).dot(u2) < 0) an = -an; uTurn(a, uQ.setFromAxisAngle(u2, an * w));
  }
  const basis = (m, f, n) => { u1.copy(f).normalize(); u2.copy(n).addScaledVector(u1, -n.dot(u1)).normalize(); u3.crossVectors(u1, u2); return m.makeBasis(u1, u2, u3); };
  function handAim(s, f, n, w, curl) {
    const h = BN(s + '_Hand'), m = BN(s + '_Finger2'), i = BN(s + '_Finger1'), k = BN(s + '_Finger4'); if (!h || !m || !i || !k) return; h.updateMatrixWorld(true); h.getWorldPosition(uA); m.getWorldPosition(uB).sub(uA); i.getWorldPosition(uC); k.getWorldPosition(uT); uC.sub(uT); // 食指根 − 小指根
    const pn = new T.Vector3().crossVectors(uB, uC).multiplyScalar(s === 'L' ? -1 : 1); // 掌心朝外的方向
    basis(uM, uB.clone(), pn); basis(uM2, f, n); uM2.multiply(uM.transpose()); uQ.setFromRotationMatrix(uM2); uI.identity().slerp(uQ, w); uTurn(h, uI);
    if (curl) { u3.copy(f).cross(n).normalize(); for (let q = 1; q < 5; q++) ['', '1', '2'].forEach(j => { const b = BN(s + '_Finger' + q + j); if (b) uTurn(b, uQ.setFromAxisAngle(u3, curl * w * (j ? 0.9 : 0.7))); }); }
  }
  const vv = (x, y, z) => new T.Vector3(x, y, z);
  function frameOf() { const F = vv(Math.sin(player.yaw), 0, Math.cos(player.yaw)), R = vv(-F.z, 0, F.x), V = (r, u, f) => vv(R.x * r + F.x * f, u, R.z * r + F.z * f); return { F, R, V, P: (r, u, f) => V(r, u, f).add(vv(player.x, 0, player.z)) }; }
  const POSE = {
    // 洗手：两手掌心相对，在水柱下来回搓；中间一段打出泡沫
    wash(o, t, fx) { const { V } = o, c = fx.hand, out = {}, rub = Math.sin(t * 5.6) * 0.030, tw = Math.sin(t * 1.3) * 0.35; [['L', -1], ['R', 1]].forEach(q => { const k = q[1], f = V(-k * 0.42, -0.30, 0.86), p = c.clone().add(V(k * (0.030 + 0.012 * tw), 0.012 * k * tw, k * rub - 0.01)).addScaledVector(f.clone().normalize(), -0.095); out[q[0]] = { p, f, n: V(-k, 0.25 * k * tw, -0.1), pole: V(k * 0.8, -0.7, -0.35), curl: 0.28 }; }); out.lean = 0.24; out.head = 0.30; return out; },
    // 洗水果、洗盘子：左手托着，右手绕着擦
    item(o, t, fx) { const { V } = o, c = fx.hand, r = fx.itemR || 0.04, pl = fx.kind === 'plate', a = t * 3.2; const fl = V(0.55, -0.12, 0.8), fr = pl ? V(-0.75, -0.1, 0.55) : V(-0.55, -0.2, 0.8); return { L: { p: c.clone().add(V(-r * (pl ? 0.92 : 0.7), pl ? 0 : -r * 0.75, 0)).addScaledVector(fl.clone().normalize(), -0.085), f: fl, n: pl ? V(0.35, 0.5, -0.4) : V(0.35, 0.9, 0), pole: V(-0.8, -0.7, -0.3), curl: pl ? 0.75 : 0.5 }, R: { p: c.clone().add(pl ? V(Math.cos(a) * r * 0.42 + 0.02, 0.028, Math.sin(a) * r * 0.42) : V(r * 0.72 + Math.cos(a) * 0.010, r * 0.05 + Math.sin(a) * 0.012, Math.sin(a) * 0.016)).addScaledVector(fr.clone().normalize(), -0.085), f: fr, n: pl ? V(0, -1, 0.15) : V(-0.6, -0.75, 0), pole: V(0.85, -0.6, -0.3), curl: 0.42 }, lean: 0.24, head: 0.32 }; },
    // 做饭：左手扶锅柄，右手拿锅铲在锅里推
    cook(o, t, fx) { const { V } = o, a = t * 2.1, tip = fx.panC.clone().add(V(Math.cos(a) * 0.045 + 0.02, 0.022 + 0.008 * Math.sin(t * 4.2), Math.sin(a) * 0.035)), grip = tip.clone().add(V(0.15, 0.165, -0.175)); fx.tip = tip; fx.grip = grip; const fr = V(-0.72, -0.2, 0.62), fl = V(0.10, -0.30, 0.95).normalize(); return { L: { p: fx.handleEnd.clone().addScaledVector(fx.handleDir, -0.02).add(vv(0, 0.022, 0)).addScaledVector(fl, -0.082), f: fl, n: V(0, -1, -0.25), pole: V(-0.75, -0.6, -0.5), curl: 1.15 }, R: { p: grip.clone().add(V(0.062, 0.012, -0.045)), f: fr, n: V(-0.35, -0.85, -0.3), pole: V(0.9, -0.5, -0.3), curl: 1.1 }, lean: 0.15, head: 0.34 }; },
    // 洗澡：搓头发 → 冲脸 → 擦手臂，循环
    shower(o, t) {
      const { V, P } = o, hd = new T.Vector3(); BN('Head').getWorldPosition(hd); const c = t % 18, ph = c < 8 ? 0 : c < 12 ? 1 : 2, nx = (ph + 1) % 3, end = [8, 12, 18][ph], b = Math.max(0, Math.min(1, (c - end + 1) / 1)), sm = b * b * (3 - 2 * b);
      const mk = i => { const out = {}; [['L', -1], ['R', 1]].forEach(q => { const k = q[1], a = t * 6.5 + (k > 0 ? PI : 0);
        if (i === 0) { const f = V(-k * 0.62, 0.62, -0.18); out[q[0]] = { p: hd.clone().add(V(k * (0.105 + 0.012 * Math.cos(a)), 0.085 + 0.018 * Math.sin(a), 0.03 + 0.028 * Math.cos(a))).addScaledVector(f.clone().normalize(), -0.07), f, n: V(-k * 0.75, -0.55, 0), pole: V(k * 1, 0.05, 0.45), curl: 0.42 }; }
        else if (i === 1) { const f = V(-k * 0.12, 1, 0.05), s = Math.sin(t * 4.4) * 0.022; out[q[0]] = { p: hd.clone().add(V(k * 0.048, 0.035 + s, 0.125)).addScaledVector(f.clone().normalize(), -0.10), f, n: V(-k * 0.2, 0, -1), pole: V(k * 0.75, -0.55, 0.45), curl: 0.2 }; }
        else { const s = 0.5 - 0.5 * Math.cos(t * 2.3); out[q[0]] = k > 0 ? { p: P(-0.055 - 0.03 * s, 1.36 - 0.17 * s, 0.215), f: V(-1, 0.18, -0.25), n: V(0.1, 0, -1), pole: V(0.8, -0.6, 0.4), curl: 0.25 } : { p: P(0.0, 1.07 + 0.05 * Math.sin(t * 2.3), 0.225), f: V(0.95, 0.1, -0.1), n: V(0.1, 0, -1), pole: V(-0.8, -0.6, 0.2), curl: 0.25 }; } }); out.lean = i === 0 ? -0.02 : 0.04; out.head = i === 0 ? 0.12 : i === 1 ? -0.16 : 0.1; return out; };
      const A = mk(ph); if (sm > 0) { const B = mk(nx); ['L', 'R'].forEach(s => { A[s].p.lerp(B[s].p, sm); ['f', 'n', 'pole'].forEach(k => A[s][k].normalize().lerp(B[s][k].normalize(), sm).add(vv(1e-4, 1e-4, 1e-4))); A[s].curl += (B[s].curl - A[s].curl) * sm; }); A.lean += (B.lean - A.lean) * sm; A.head += (B.head - A.head) * sm; } return A;
    }
  };
  function useUndo() { UP.touched.forEach((q, b) => b.quaternion.copy(q)); UP.touched.clear(); }
  function usePose(dt) {
    const fx = player.state === 'use' && player.useFx && player.useFx.pose ? player.useFx : null; if (fx && fx !== UP.fx) { UP.fx = fx; UP.t = 0; } UP.t += dt; UP.w += ((fx ? 1 : 0) - UP.w) * Math.min(1, dt * 6); if (!fx && UP.w < 0.02) { UP.w = 0; UP.fx = null; return; } if (!UP.fx || !avatar.ready) return;
    const o = frameOf(), w = UP.w * UP.w * (3 - 2 * UP.w), p0 = POSE[UP.fx.pose](o, UP.t, UP.fx); fig.root.updateMatrixWorld(true); // 先弯腰低头，再放手
    const turn = (n, a) => { const b = BN(n); if (b) uTurn(b, uQ.setFromAxisAngle(o.R, -a * w)); }; turn('Spine', p0.lean * 0.4); turn('Spine1', p0.lean * 0.6); turn('Neck', p0.head * 0.4); turn('Head', p0.head * 0.6);
    const p = UP.fx.pose === 'shower' ? POSE.shower(o, UP.t) : p0; ['L', 'R'].forEach(s => { const q = p[s]; armIK(s, q.p, q.pole, w); handAim(s, q.f, q.n, w, q.curl); }); shKick(2);
  }
  const ROBE = { m: null };
  function robe(on) { // 西装贴图里又深又灰的部分改成白色毛巾布，手和脸不动
    if (!avatar.ready) return; if (!ROBE.m) { ROBE.m = []; avatar.obj.traverse(o => { if (o.isMesh) [].concat(o.material).forEach(m => { if (!m || !m.map || !m.map.image || !/body/i.test(m.name || '') || ROBE.m.some(q => q.m === m)) return; const im = m.map.image, w = Math.min(1024, im.width), h = Math.round(w * im.height / im.width), c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); try { g.drawImage(im, 0, 0, w, h); const d = g.getImageData(0, 0, w, h), a = d.data; for (let i = 0; i < a.length; i += 4) { const R = a[i], G = a[i + 1], B = a[i + 2], L = (R + G + B) / 3, sat = (Math.max(R, G, B) - Math.min(R, G, B)) / (Math.max(R, G, B) + 1), k = Math.max(0, Math.min(1, (118 - L) / 26)) * Math.max(0, Math.min(1, (0.42 - sat) / 0.1)); if (k > 0) { const n = ((i * 2654435761) >>> 24) / 255 - 0.5, v = Math.min(246, 196 + L * 0.72 + n * 16); a[i] += (v - R) * k; a[i + 1] += (v * 0.985 - G) * k; a[i + 2] += (v * 0.955 - B) * k; } } g.putImageData(d, 0, 0); } catch (e) { return; } const t = m.map.clone(); t.image = c; t.needsUpdate = true; ROBE.m.push({ m, a: m.map, b: t }); }); }); } ROBE.m.forEach(q => { q.m.map = on ? q.b : q.a; });
  }
  // 镜头：开始用的时候切到旁边看得见人的角度（先挑不被墙和柜子挡住的一侧），结束后回到原来的视角
  function rayClear(x, y, z, dx, dy, dz, far, bare) { let best = far; const box = (x0, y0, z0, x1, y1, z1) => { let a = 0, b = best; const ax = (o, d, l, h) => { if (Math.abs(d) < 1e-6) { if (o < l || o > h) b = -1; return; } let p = (l - o) / d, q = (h - o) / d; if (p > q) { const s = p; p = q; q = s; } if (p > a) a = p; if (q < b) b = q; }; ax(x, dx, x0, x1); ax(y, dy, y0, y1); ax(z, dz, z0, z1); if (b >= a && a < best && a > 0.02) best = a; }; unit.solids.forEach(s => { const o = s[4] || {}, y0 = o.y0 || 0; box(s[0], y0, s[1], s[2], y0 + (o.h || unit.ceil), s[3]); }); if (!bare) items.forEach(it => { if (it._bb) box(it._bb.min.x, it._bb.min.y, it._bb.min.z, it._bb.max.x, it._bb.max.y, it._bb.max.z); }); return best; }
  function useCam(fx) { fx.viewWas = null; if (orbit() || TR.on) return; fx.viewWas = [view, camDist]; const far = 1.9, pt = fx.camPitch === undefined ? 0.26 : fx.camPitch; let bs = -1, by = 0, bd = far; (fx.camYaws || [62, 78, 48, 95, 112, 35, 128]).forEach((a, i) => (fx.camSign ? [fx.camSign] : [1, -1]).forEach(k => { const yw = player.yaw + k * a * PI / 180, d = rayClear(player.x, 1.55, player.z, -Math.sin(yw) * Math.cos(pt), Math.sin(pt), -Math.cos(yw) * Math.cos(pt), far), D = Math.max(1.0, Math.min(1.75, d - 0.22)), cx = player.x - Math.sin(yw) * Math.cos(pt) * D, cz = player.z - Math.cos(yw) * Math.cos(pt) * D, blk = [-0.55, -0.36, -0.2, 0.2, 0.36, 0.55].reduce((q, o) => q + Math.max(0, 1 - rayClear(cx, 1.5 + Math.sin(pt) * D * 0.6, cz, Math.sin(yw + o), -0.12, Math.cos(yw + o), 0.95) / 0.95), 0), sc = Math.min(d, 1.6) - i * 0.07 - blk * 0.32; if (sc > bs) { bs = sc; by = yw; bd = d; } })); if (view !== 'follow') setView('follow'); camYaw = by; camPitch = pt; camDist = Math.max(1.0, Math.min(1.75, bd - 0.22)); camD = camDist * 0.8; fx.camLook = 1; }
  function useCamBack(fx) { if (!fx.viewWas || orbit()) return; const v = fx.viewWas; fx.viewWas = null; camDist = v[1]; if (v[0] === 'first') { setView('first'); camYaw = player.yaw; camPitch = 0.12; } else { camYaw = player.yaw; camPitch = 0.2; } }
  // 站到 at、面向 yaw，开始用；再按一下或走开就结束
  function station(fx, o) {
    fx.pose = o.pose; fx.exitLabel = o.exit; fx.leave = () => { fx.end && fx.end(); useCamBack(fx); };
    fx.begin = () => { if (player.state === 'use') return standUp(); const go = () => { player.state = 'use'; player.on = null; player.useFx = fx; player.back = o.back; player.x = o.at[0]; player.z = o.at[1]; player.yaw = o.yaw; camYaw = o.yaw; wantAvatar(); waters.forEach(w => { if (w.ds && w.open) w.act(); }); fx.start && fx.start(); useCam(fx); }; if (Math.hypot(o.at[0] - player.x, o.at[1] - player.z) > 0.8) walkTo(o.back[0], o.back[1], go); else go(); };
    waters.push(fx); return fx;
  }
  // 水槽、洗手台：水柱 + 洗手（或洗水果、盘子），手上有泡沫，水花往下掉
  const foamM = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55, transparent: true, opacity: 0.92, emissive: 0x33353a, emissiveIntensity: 0.5 });
  function washStation(tap, o) {
    const fx = station({ id: 'fx' + (fxN++), on: false, t: 0, hand: o.hand, camAim: o.hand }, o), G = new T.Group(); let foam = null, item = null, dr = null; fx.kind = o.kind || 'hands';
    const mk = () => { unitG.add(G); foam = []; for (let i = 0; i < 26; i++) { const s = new T.Mesh(new T.SphereGeometry(0.0045 + (i % 5) * 0.0021, 10, 8), foamM), a = i * 2.4; s.userData.o = [Math.cos(a) * (0.012 + (i % 4) * 0.011), 0.012 + (i % 6) * 0.007 - 0.01, Math.sin(a * 1.7) * 0.045]; s.raycast = () => { }; G.add(s); foam.push(s); } const n = 40, g = new T.BufferGeometry(); dr = { p: new Float32Array(n * 3), s: [] }; for (let i = 0; i < n; i++) dr.s.push([Math.random() * 6.28, 0.02 + Math.random() * 0.05, Math.random(), 1.4 + Math.random()]); g.setAttribute('position', new T.BufferAttribute(dr.p, 3)); dr.m = new T.Points(g, new T.PointsMaterial({ color: 0xffffff, size: 0.008, transparent: true, opacity: 0.6, depthWrite: false })); dr.m.frustumCulled = false; dr.m.raycast = () => { }; G.add(dr.m); };
    fx.start = () => { if (!foam) mk(); G.visible = true; fx.on = true; fx.t = 0; if (!tap.on) tap.set(true); tap.t = -600; if (o.kinds) { fx.kind = o.kinds[fx.n = ((fx.n === undefined ? -1 : fx.n) + 1) % o.kinds.length]; if (item) G.remove(item); item = washItem(fx.kind); fx.itemR = fx.kind === 'plate' ? 0.105 : 0.038; G.add(item); } };
    fx.end = fx.stop = () => { if (!fx.on) return; fx.on = false; G.visible = false; if (tap.on) tap.set(false); };
    fx.update = dt => { if (!fx.on) return; fx.t += dt; const c = o.hand, t = fx.t, fk = fx.kind === 'hands' ? Math.max(0, Math.min(1, (t % 14 - 1.5) / 2)) * Math.max(0, Math.min(1, (10.5 - t % 14) / 1.5)) : fx.kind === 'plate' ? Math.max(0, Math.min(1, (t - 1) / 2)) * Math.max(0, Math.min(1, (9 - t % 12) / 1.5)) : 0, rub = Math.sin((UP.t || t) * 5.6) * 0.030; foam.forEach((s, i) => { const q = s.userData.o, e = fk * (0.8 + 0.3 * Math.sin(t * 3 + i)), sp = fx.kind === 'plate' ? 1.5 : 1; s.visible = e > 0.03; s.scale.setScalar(Math.max(0.01, e)); const l = i % 2 ? 1 : -1; s.position.set(c.x + q[0] * sp + o.F[0] * l * rub * 0.8, c.y + q[1] + 0.008 + (sp > 1 ? 0.008 : 0), c.z + q[2] * sp + o.F[1] * l * rub * 0.8); });
      for (let i = 0; i < dr.s.length; i++) { const q = dr.s[i], f = (t * q[3] + q[2]) % 1; dr.p[i * 3] = c.x + Math.cos(q[0]) * q[1] * (0.4 + f); dr.p[i * 3 + 1] = c.y - 0.01 + 0.03 * f - (c.y - o.bot) * f * f; dr.p[i * 3 + 2] = c.z + Math.sin(q[0]) * q[1] * (0.4 + f); } dr.m.geometry.attributes.position.needsUpdate = true;
      if (item) { item.position.copy(c); if (fx.kind === 'plate') { item.rotation.set(0, 0, 0); item.rotateY(player.yaw); item.rotateX(0.42 + Math.sin(t * 1.1) * 0.06); item.rotateY(t * 0.7); } else { item.rotation.set(Math.sin(t * 1.6) * 0.5, t * 1.5, Math.sin(t * 1.1) * 0.4); } } };
    fx.label = o.label; return fx;
  }
  // 水果：苹果上下凹、带果柄；柠檬两头尖；橙子皮上有细孔
  function fruitGeo(kind) {
    const pf = kind === 'apple' ? [[0.001, 0.010], [0.008, 0.004], [0.018, 0.001], [0.028, 0.008], [0.034, 0.020], [0.0385, 0.036], [0.0385, 0.048], [0.034, 0.061], [0.026, 0.069], [0.016, 0.071], [0.008, 0.066], [0.001, 0.059]] : kind === 'lemon' ? [[0.001, 0], [0.005, 0.002], [0.008, 0.006], [0.018, 0.014], [0.026, 0.026], [0.0285, 0.040], [0.026, 0.054], [0.018, 0.066], [0.009, 0.073], [0.006, 0.078], [0.001, 0.081]] : [[0.001, 0], [0.012, 0.0022], [0.024, 0.0095], [0.033, 0.021], [0.0375, 0.0375], [0.033, 0.054], [0.024, 0.0655], [0.012, 0.0725], [0.001, 0.073]];
    const c = new T.CatmullRomCurve3(pf.map(p => new T.Vector3(p[0], p[1], 0))).getPoints(28).map(p => new T.Vector2(Math.max(0.0005, p.x), p.y)), g = new T.LatheGeometry(c, 32), h = pf[pf.length - 1][1] / 2; g.translate(0, -(kind === 'apple' ? 0.036 : h), 0);
    const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), a = Math.atan2(z, x), k = kind === 'apple' ? 1 + 0.022 * Math.cos(a * 5) * (0.5 - y * 9) + 0.012 * Math.sin(a * 2 + 1) : 1 + 0.01 * Math.sin(a * 3); P.setX(i, x * k); P.setZ(i, z * k); } g.computeVertexNormals(); { const N = g.attributes.normal, seg = 32, m = c.length; for (let j = 0; j < m; j++) { const a = j, b = seg * m + j; const x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b), l = Math.hypot(x, y, z) || 1; [a, b].forEach(q => N.setXYZ(q, x / l, y / l, z / l)); } } return g;
  }
  let fruitT = null; const fruitMs = {};
  function fruitMat(kind) { // 苹果：红底带黄绿的竖向细丝；橙子、柠檬：带毛孔的皮
    if (fruitMs[kind]) return fruitMs[kind]; const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'); let s = 7; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; const base = { apple: '#a3241c', green: '#8fa63c', lemon: '#e8c22c', orange: '#de7a1c' }[kind]; g.fillStyle = base; g.fillRect(0, 0, 256, 128);
    if (kind === 'apple' || kind === 'green') { const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, kind === 'apple' ? 'rgba(214,170,70,0.75)' : 'rgba(200,200,90,.5)'); gr.addColorStop(0.3, 'rgba(200,120,60,0.05)'); gr.addColorStop(0.82, 'rgba(200,120,60,0)'); gr.addColorStop(1, 'rgba(206,180,80,0.8)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 128); for (let i = 0; i < 420; i++) { g.strokeStyle = kind === 'apple' ? (r() > 0.45 ? 'rgba(120,14,16,0.25)' : 'rgba(228,150,74,0.20)') : 'rgba(225,225,140,0.14)'; g.lineWidth = 0.5 + r(); const x = r() * 256, y = r() * 128; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 3, y + 14 + r() * 40); g.stroke(); } for (let i = 0; i < 260; i++) { g.fillStyle = 'rgba(240,214,160,0.45)'; g.fillRect(r() * 256, r() * 128, 1, 1); } }
    else for (let i = 0; i < 2600; i++) { g.fillStyle = r() > 0.5 ? 'rgba(255,230,140,0.16)' : 'rgba(120,60,0,0.14)'; g.beginPath(); g.arc(r() * 256, r() * 128, 0.6 + r() * 0.9, 0, 6.3); g.fill(); }
    const t = new T.CanvasTexture(c); t.wrapS = T.RepeatWrapping; t.encoding = T.sRGBEncoding; t.anisotropy = 4; const m = std({ color: 0xffffff, roughness: kind === 'apple' || kind === 'green' ? 0.28 : 0.46 }); m.map = t; if (kind === 'lemon' || kind === 'orange') { m.bumpMap = t; m.bumpScale = 0.0009; } m.userData.mk = 'fruit-' + kind; return fruitMs[kind] = m;
  }
  const FG = {}; function fruit(kind) { const gk = kind === 'green' ? 'apple' : kind, G = new T.Group(), b = new T.Mesh(FG[gk] = FG[gk] || (g => { g.userData.shared = true; return g; })(fruitGeo(gk)), fruitMat(kind)); b.castShadow = b.receiveShadow = true; b.raycast = () => { }; G.add(b); if (gk === 'apple') { const s = new T.Mesh(new T.CylinderGeometry(0.0011, 0.0016, 0.022, 6), KP.stem); s.position.set(0.002, 0.034, 0); s.rotation.z = -0.25; s.raycast = () => { }; G.add(s); } return G; }
  function washItem(kind) { if (kind !== 'plate') return fruit(kind); const G = new T.Group(), m = new T.Mesh(new T.LatheGeometry([[0.0005, 0], [0.055, 0], [0.066, 0.003], [0.092, 0.012], [0.108, 0.016], [0.1085, 0.018], [0.09, 0.015], [0.064, 0.006], [0.054, 0.0035], [0.0005, 0.0035]].map(q => new T.Vector2(q[0], q[1])), 56), std({ color: 0xf4f1ea, roughness: 0.16, side: T.DoubleSide })); m.position.y = -0.006; m.castShadow = true; G.add(m); return G; }
  // 做饭：平底锅、两只煎蛋、小番茄、锅铲；灶圈烧红、冒热气、滋滋响
  function cookStation(k, o) {
    const fx = station({ id: 'fx' + (fxN++), on: false, t: 0, heat: 0, camYaws: [64, 72, 54, 44], camSign: -1, camPitch: 0.42 }, o), y = 0.931, C = fx.panC = vv(k.hob[0] - 0.115, y, k.hob[1] + 0.09), hd = fx.handleDir = vv(-0.95, 0, 0.30).normalize(); fx.camAim = C; fx.handleEnd = C.clone().addScaledVector(hd, 0.235).add(vv(0, 0.058, 0)); let G = null, glow, steam, sp, spat, whites, yolks;
    const mk = () => {
      G = new T.Group(); unitG.add(G); const A = (geo, m, x, yy, z) => { const q = new T.Mesh(geo, m); q.position.set(x || 0, yy || 0, z || 0); q.castShadow = q.receiveShadow = true; q.raycast = () => { }; pan.add(q); return q; }, pan = new T.Group(); pan.position.copy(C); G.add(pan);
      const iron = std({ color: 0x1b1b1c, roughness: 0.42, metalness: 0.35, side: T.DoubleSide }), wood = std({ color: 0x8a5c34, roughness: 0.55 }), st = KP.steel;
      A(new T.LatheGeometry([[0.0005, 0], [0.095, 0], [0.104, 0.004], [0.128, 0.042], [0.1305, 0.044], [0.126, 0.043], [0.1005, 0.0075], [0.092, 0.004], [0.0005, 0.004]].map(q => new T.Vector2(q[0], q[1])), 56), iron);
      const a = Math.atan2(-hd.z, hd.x), h = new T.Group(); h.rotation.y = a; pan.add(h); const B = (geo, m, x, yy, rz) => { const q = new T.Mesh(geo, m); q.position.set(x, yy, 0); q.rotation.z = rz; q.castShadow = true; q.raycast = () => { }; h.add(q); }; B(new T.CylinderGeometry(0.007, 0.010, 0.05, 12), st, 0.148, 0.042, -PI / 2 + 0.2); { const pf = [[0.0005, -0.064], [0.007, -0.062], [0.0105, -0.056], [0.0112, -0.03], [0.0125, 0.02], [0.0122, 0.05], [0.0085, 0.062], [0.0005, 0.066]]; B(new T.LatheGeometry(pf.map(q => new T.Vector2(q[0], q[1])), 20), wood, 0.232, 0.057, -PI / 2 + 0.16); }
      const oil = A(new T.CircleGeometry(0.09, 40), new T.MeshStandardMaterial({ color: lin(0xc79a3c), roughness: 0.06, transparent: true, opacity: 0.3, depthWrite: false }), 0, 0.0052, 0); oil.rotation.x = -PI / 2; oil.castShadow = false;
      whites = []; yolks = []; [[-0.036, 0.018, 1.0, 3], [0.036, -0.026, 0.94, 11]].forEach(e => { const n = 72, rs = 10, P = [], U = [], I = [], cl = []; for (let j = 0; j <= rs; j++) for (let i = 0; i < n; i++) { const an = i / n * 2 * PI, q = j / rs, R = 0.042 * e[2] * (1 + 0.10 * Math.sin(an * 2 + e[3]) + 0.07 * Math.sin(an * 3 + e[3] * 2) + 0.028 * Math.sin(an * 7 + e[3] * 1.7) + 0.014 * Math.sin(an * 13 + e[3])); P.push(Math.cos(an) * R * q, 0.0052 + 0.0052 * Math.pow(1 - Math.pow(q, 3), 0.6) + (q > 0.75 && q < 1 ? 0.0011 * Math.sin(an * 17 + e[3]) : 0), Math.sin(an) * R * q); const ed = Math.max(0, (q - 0.86) / 0.14), br = 0.35 + 0.65 * Math.max(0, Math.sin(an * 5 + e[3])); cl.push(0.93 - 0.42 * ed * br, 0.92 - 0.58 * ed * br, 0.87 - 0.76 * ed * br); } for (let j = 0; j < rs; j++) for (let i = 0; i < n; i++) { const p = j * n + i, q = j * n + (i + 1) % n; I.push(p, p + n, q, q, p + n, q + n); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(cl, 3)); g.setIndex(I); g.computeVertexNormals(); { const N = g.attributes.normal; let ny = 0; for (let i = 0; i < N.count; i++) ny += N.getY(i); if (ny < 0) { const ar = g.index.array; for (let i = 0; i < ar.length; i += 3) { const t = ar[i]; ar[i] = ar[i + 2]; ar[i + 2] = t; } g.computeVertexNormals(); } }
        const w = A(g, new T.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.24, transparent: true, side: T.DoubleSide }), e[0], 0, e[1]); whites.push(w); const yk = A(new T.SphereGeometry(0.0155, 28, 18), std({ color: 0xf0a01c, roughness: 0.12 }), e[0] + 0.003, 0.0105, e[1] - 0.002); yk.scale.set(1, 0.62, 1); yolks.push(yk); });
      [[0.062, 0.045], [-0.02, 0.066], [0.02, 0.05], [-0.068, -0.036], [-0.045, -0.055]].forEach((q, i) => { const m = A(new T.SphereGeometry(0.0125, 20, 16), std({ color: i % 2 ? 0xc22d1a : 0xd23c1e, roughness: 0.16 }), q[0], 0.0165, q[1]); m.rotation.set(i, i * 2, 0); });
      spat = new T.Group(); G.add(spat); { const s1 = new T.Mesh(new T.CylinderGeometry(0.0055, 0.0045, 0.30, 12), wood), s2 = new T.Mesh(new T.BoxGeometry(0.052, 0.075, 0.0035), wood); s1.position.y = 0.20; s2.position.y = 0.028; [s1, s2].forEach(q => { q.castShadow = true; q.raycast = () => { }; spat.add(q); }); }
      const gc = document.createElement('canvas'); gc.width = gc.height = 128; const cx = gc.getContext('2d'), gr = cx.createRadialGradient(64, 64, 4, 64, 64, 64); gr.addColorStop(0, 'rgba(255,70,16,0.9)'); gr.addColorStop(0.55, 'rgba(255,58,12,0.8)'); gr.addColorStop(0.8, 'rgba(255,36,6,0.42)'); gr.addColorStop(1, 'rgba(255,20,0,0)'); cx.fillStyle = gr; cx.fillRect(0, 0, 128, 128); cx.globalCompositeOperation = 'destination-out'; for (let r = 8; r < 60; r += 7) { cx.strokeStyle = 'rgba(0,0,0,0.5)'; cx.lineWidth = 1.6; cx.beginPath(); cx.arc(64, 64, r, 0, 6.3); cx.stroke(); }
      glow = new T.Mesh(new T.CircleGeometry(0.128, 48), new T.MeshBasicMaterial({ map: new T.CanvasTexture(gc), transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: 0 })); glow.rotation.x = -PI / 2; glow.position.set(C.x, y - 0.0003, C.z); glow.raycast = () => { }; G.add(glow);
      steam = []; for (let i = 0; i < 8; i++) { const q = new T.Sprite(new T.SpriteMaterial({ map: steamT, transparent: true, opacity: 0, depthWrite: false })); q.raycast = () => { }; G.add(q); steam.push(q); }
      const n = 60, g = new T.BufferGeometry(); sp = { p: new Float32Array(n * 3), s: [] }; for (let i = 0; i < n; i++) sp.s.push([Math.random() * 6.28, 0.03 + 0.058 * Math.sqrt(Math.random()), Math.random(), 1.8 + Math.random() * 2.4]); g.setAttribute('position', new T.BufferAttribute(sp.p, 3)); sp.m = new T.Points(g, new T.PointsMaterial({ color: 0xfff2cf, size: 0.0035, transparent: true, opacity: 0.7, depthWrite: false })); sp.m.frustumCulled = false; sp.m.raycast = () => { }; G.add(sp.m);
    };
    fx.start = () => { if (!G) mk(); fx.on = true; fx.t = 0; spat.visible = true; sfx(fx.id, 'sizzle', true); }; fx.end = fx.stop = () => { if (!fx.on) return; fx.on = false; spat.visible = false; sfx(fx.id, 'sizzle', false); };
    fx.update = dt => {
      if (!G || (!fx.on && fx.heat < 0.004)) { if (G) { glow.material.opacity = 0; steam.forEach(q => { q.material.opacity = 0; }); sp.m.visible = false; } return; } fx.t += dt; fx.heat += ((fx.on ? 1 : 0) - fx.heat) * Math.min(1, dt * (fx.on ? 0.9 : 0.35)); shKick(2); const H = fx.heat, t = fx.t; glow.material.opacity = H * (0.92 + 0.08 * Math.sin(t * 5));
      steam.forEach((q, i) => { const ph = (t * 0.24 + i / 8) % 1; q.position.set(C.x + Math.sin(i * 2.4 + t * 0.7) * (0.03 + 0.05 * ph), C.y + 0.05 + ph * 0.52, C.z + Math.cos(i * 1.7 + t * 0.4) * (0.03 + 0.03 * ph)); q.scale.setScalar(0.09 + ph * 0.30); q.material.opacity = Math.sin(ph * PI) * 0.17 * H; q.material.rotation = i + t * 0.2; }); if (fx.on) whites.forEach(w => { w.material.opacity = 0.45 + 0.55 * Math.min(1, t / 7); });
      sp.m.visible = H > 0.4; for (let i = 0; i < sp.s.length; i++) { const q = sp.s[i], f = (t * q[3] + q[2]) % 1; sp.p[i * 3] = C.x + Math.cos(q[0]) * (q[1] + 0.012 * f); sp.p[i * 3 + 1] = C.y + 0.006 + 0.05 * f * (1 - f) * (i % 5 ? 0.5 : 2); sp.p[i * 3 + 2] = C.z + Math.sin(q[0]) * (q[1] + 0.012 * f); if (f < dt * q[3]) q[0] = Math.random() * 6.28; } sp.m.geometry.attributes.position.needsUpdate = true;
      if (fx.tip && spat.visible) { spat.position.copy(fx.tip); u1.copy(fx.grip).sub(fx.tip).normalize(); spat.quaternion.setFromUnitVectors(vv(0, 1, 0), u1); }
    };
    fx.label = o.label; return fx;
  }
  // ---------- 冰箱 ----------
  // 里面的东西第一次开门才生成：按顶灯和层板的位置算好明暗写进顶点颜色，整套只画一次
  function fridgeInside(k) {
    const { w, y0, y1, dep, seed } = k, G = new T.Group(), P = [], N = [], C = []; let s = seed; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }, W = w - 0.05, H = y1 - y0 - 0.04, D = dep - 0.10, yb = y0 + 0.02, z1 = -0.052, z0 = z1 - D, sh = [0.0, 0.235, 0.47, 0.70, 0.90].map(q => yb + 0.0 + q * H * 1.0), Lp = vv(0, yb + H - 0.02, z1 - D * 0.45), n = new T.Vector3(), p = new T.Vector3(), l = new T.Vector3(), M3 = new T.Matrix3(), lc = h => { const c = new T.Color(h); return [Math.pow(c.r, 2.2), Math.pow(c.g, 2.2), Math.pow(c.b, 2.2)]; };
    const put = (g, hex, m, o) => { o = o || {}; const gg = g.index ? g.toNonIndexed() : g, a = gg.attributes.position, b = gg.attributes.normal, col = lc(hex); M3.getNormalMatrix(m); for (let i = 0; i < a.count; i++) { p.fromBufferAttribute(a, i).applyMatrix4(m); n.fromBufferAttribute(b, i).applyMatrix3(M3).normalize(); l.copy(Lp).sub(p); const d = l.length(); l.divideScalar(d); const nl = Math.max(0, n.dot(l) * 0.75 + 0.25), fr = Math.max(0, n.z) * 0.20, base = o.door ? 0.62 : 0.40; let e = base + 0.62 * nl / (0.72 + d * d * 1.1) + fr; if (!o.door) { let ys = yb; sh.forEach(q => { if (p.y > q - 0.001) ys = q; }); e *= 1 - 0.42 * Math.exp(-(p.y - ys) / 0.028) * (o.wall ? 0.6 : 1); e *= 1 - 0.22 * Math.exp(-(p.z - z0) / 0.06); }
        if (o.door) { e *= 0.70 + 0.36 * Math.max(0, -n.z) + 0.10 * Math.max(0, n.y); l.set(-0.42, 0.35, -0.84); } else l.z += 0.9; l.normalize(); const sp = o.gloss ? Math.pow(Math.max(0, n.dot(l)), o.pw || 40) * o.gloss : 0; P.push(p.x, p.y, p.z); N.push(n.x, n.y, n.z); const v = o.cf ? o.cf(p, col) : col; C.push(v[0] * e + sp, v[1] * e + sp, v[2] * e + sp); } };
    const at = (x, y, z, ry, sx, sy, sz, rx, rz) => new T.Matrix4().compose(vv(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx || 0, ry || 0, rz || 0)), vv(sx || 1, sy || sx || 1, sz || sx || 1)), box = (bw, bh, bd, hex, x, y, z, o, ry) => put(new T.BoxGeometry(bw, bh, bd, Math.max(1, Math.round(bw / 0.05)), Math.max(1, Math.round(bh / 0.04)), Math.max(1, Math.round(bd / 0.05))), hex, at(x, y, z, ry), o), lathe = (pf, hex, x, y, z, o, sc) => put(new T.LatheGeometry(pf.map(q => new T.Vector2(Math.max(0.0004, q[0]), q[1])), 40), hex, at(x, y, z, 0, sc || 1), o);
    // 内胆
    const wl = { wall: 1 }; box(W, H, 0.004, 0xf1f4f6, 0, yb + H / 2, z0, wl); [-1, 1].forEach(q => box(0.004, H, D, 0xeef2f4, q * W / 2, yb + H / 2, (z0 + z1) / 2, wl)); box(W, 0.004, D, 0xf4f6f7, 0, yb, (z0 + z1) / 2, wl); box(W, 0.004, D, 0xf4f6f7, 0, yb + H, (z0 + z1) / 2, wl);
    [-1, 1].forEach(q => box(0.012, 0.012, 0.012, 0xf4f6f7, 0, yb, z1, wl)); { const g = new T.PlaneGeometry(W * 0.5, 0.05); const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: 0xffffff })); m.rotation.x = PI / 2; m.position.set(0, yb + H - 0.004, z1 - D * 0.45); G.add(m); }
    // 抽屉（最下面两格）、玻璃层板
    const gM = new T.MeshBasicMaterial({ color: 0xdfeef2, transparent: true, opacity: 0.22, depthWrite: false }), eM = new T.MeshBasicMaterial({ color: 0xf3fbfc }); sh.slice(1).forEach(y => { const a = new T.Mesh(new T.BoxGeometry(W - 0.008, 0.005, D - 0.04), gM), b = new T.Mesh(new T.BoxGeometry(W - 0.008, 0.011, 0.007), eM); a.position.set(0, y - 0.003, (z0 + z1) / 2 - 0.01); b.position.set(0, y - 0.003, z1 - 0.03); G.add(a, b); }); { const dw = W / 2 - 0.012, dh = 0.235 * H - 0.05; [-1, 1].forEach(q => { const m = new T.Mesh(new T.BoxGeometry(dw, dh, 0.006), new T.MeshBasicMaterial({ color: 0xe3edf1, transparent: true, opacity: 0.42, depthWrite: false })); m.position.set(q * W / 4, yb + dh / 2 + 0.012, z1 - 0.045); G.add(m); const e = new T.Mesh(new T.BoxGeometry(dw, 0.014, 0.012), eM); e.position.set(q * W / 4, yb + dh + 0.016, z1 - 0.042); G.add(e); }); }
    const fg = kd => { FG[kd] = FG[kd] || (g => { g.userData.shared = true; return g; })(fruitGeo(kd)); return FG[kd]; }, fr = (kd, hex, x, y, z, sc) => put(fg(kd), hex, at(x, y + (kd === 'lemon' ? 0.029 : 0.036) * (sc || 1), z, r() * 6, sc || 1, 0, 0, kd === 'lemon' ? 0 : (r() - 0.5) * 0.5, kd === 'lemon' ? PI / 2 : 0), { gloss: 0.5, pw: 60, cf: kd === 'apple' ? (q, c) => { const k = 0.75 + 0.45 * Math.sin(q.x * 330 + q.z * 270); return [c[0], c[1] * (0.7 + k * 0.6), c[2]]; } : null }), pad = (x, m) => Math.max(-W / 2 + m, Math.min(W / 2 - m, x));
    const leafy = (hex, x, y, z, R, fz) => { const g = new T.SphereGeometry(R, 40, 28), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const v = vv(a.getX(i), a.getY(i), a.getZ(i)), th = Math.atan2(v.z, v.x), q = 1 + fz * (Math.sin(th * 9 + v.y * 130) * 0.5 + Math.sin(th * 17 - v.y * 210) * 0.35 + Math.sin(v.y * 340 + th * 5) * 0.3); a.setXYZ(i, v.x * q, v.y * q * 0.86, v.z * q); } g.computeVertexNormals(); put(g, hex, at(x, y + R * 0.8, z, r() * 6), { gloss: 0.12, pw: 20, cf: (q, c) => { const d = Math.hypot(q.x - x, q.y - y - R * 0.8, q.z - z) / R, k = Math.max(0.35, Math.min(1.45, 1 + (d - 1) * 5)); return [c[0] * k, c[1] * k, c[2] * k * 0.9]; } }); };
    const bottle = (x, y, z, R, h, liq, cap, o) => { o = o || {}; const nk = o.nk || 0.42; lathe([[0, 0], [R * 0.88, 0], [R * 0.97, 0.003], [R, 0.009], [R, h * 0.2], [R, h * 0.4], [R, h * 0.58], [R * 0.985, h * 0.63], [R * 0.93, h * 0.68], [R * 0.82, h * 0.73], [R * (nk + 0.18), h * 0.78], [R * (nk + 0.05), h * 0.83], [R * nk, h * 0.87], [R * nk, h * 0.93], [0, h * 0.93]], liq, x, y, z, { gloss: 0.75, pw: 70, door: o.door, cf: (q, c) => { const f = (q.y - y) / h; return o.lab && f > o.lab[0] && f < o.lab[1] ? lc(o.lab[2]) : o.full && f > o.full ? [0.75, 0.82, 0.84] : c; } }); lathe([[0, 0], [R * nk * 1.2, 0], [R * nk * 1.2, h * 0.085], [0, h * 0.088]], cap, x, y + h * 0.915, z, { gloss: 0.3, door: o.door }); };
    const carton = (x, z, y, bw, h, hex, h2, o) => { box(bw, h, bw, hex, x, y + h / 2, z, Object.assign({ cf: (q, c) => { const f = (q.y - y) / h; return f > 0.36 && f < 0.66 ? lc(h2) : c; }, gloss: 0.1 }, o || {})); const g = new T.CylinderGeometry(0.001, bw * 0.707, h * 0.2, 4); g.rotateY(PI / 4); g.scale(1, 1, 0.55); put(g, hex, at(x, y + h * 1.1, z), o || {}); }, jar = (x, y, z, R, h, hex, lid) => { lathe([[0, 0], [R, 0.003], [R, h], [0, h]], hex, x, y, z, { gloss: 0.6, pw: 60 }); lathe([[0, 0], [R * 1.05, 0], [R * 1.05, 0.014], [R, 0.017], [0, 0.017]], lid, x, y + h, z, { gloss: 0.35 }); };
    const tub = (x, y, z, bw, bh, bd, hex, lid) => { box(bw, bh, bd, hex, x, y + bh / 2, z, { gloss: 0.25 }); box(bw + 0.008, 0.012, bd + 0.008, lid, x, y + bh + 0.006, z, { gloss: 0.3 }); };
    const zf = z1 - 0.12, zm = z1 - D * 0.52, L = W / 2;
    // 抽屉里：蔬菜、水果
    for (let i = 0; i < 7; i++) fr(i % 3 ? 'orange' : 'lemon', i % 3 ? 0xe0801e : 0xe8c52e, -L * 0.75 + (i % 4) * L * 0.17, yb + 0.012 + (i > 3 ? 0.055 : 0), zf - 0.02 - (i % 2) * 0.06); leafy(0x5f8f34, L * 0.30, yb + 0.01, zf - 0.03, 0.062, 0.05); leafy(0x3f7630, L * 0.68, yb + 0.01, zf - 0.05, 0.055, 0.10);
    // 第二层：苹果、番茄、草莓盒、奶酪
    { const y = sh[1]; if (seed % 2) { for (let i = 0; i < 6; i++) fr('apple', i % 3 === 2 ? 0x9caf3e : 0xb02a1e, -L * 0.72 + (i % 3) * 0.078, y, zf + 0.02 - Math.floor(i / 3) * 0.085); tub(L * 0.22, y, zm + 0.02, 0.15, 0.065, 0.12, 0xdfe9ea, 0x9fb7c0); tub(L * 0.22, y + 0.079, zm + 0.02, 0.14, 0.055, 0.11, 0xe9e2d2, 0xb9c7c2); { const g = new T.CylinderGeometry(0.085, 0.085, 0.05, 24, 1, false, 0, 0.9); put(g, 0xf0c456, at(L * 0.66, y + 0.025, zf - 0.06, 2.5), { gloss: 0.12 }); } } else { box(0.24, 0.012, 0.17, 0xf6f4ef, -L * 0.45, y + 0.006, zf - 0.03, { gloss: 0.3 }); for (let i = 0; i < 3; i++) put(new T.SphereGeometry(0.04, 28, 18), [0xe88a5e, 0xe58458, 0xea9168][i], at(-L * 0.45 + (i - 1) * 0.07, y + 0.022, zf - 0.03, 0.35, 0.62, 0.32, 1.7), { gloss: 0.35, cf: (q, c) => { const k = Math.sin((q.z + q.x * 0.4) * 520) > 0.72 ? 1 : 0; return [c[0] + k * 0.18, c[1] + k * 0.25, c[2] + k * 0.25]; } }); tub(L * 0.45, y, zm + 0.04, 0.2, 0.09, 0.14, 0xe4edee, 0x6f8f98); } }
    // 第三层：酸奶、果酱、剩菜盒
    { const y = sh[2]; [0, 1, 2].forEach(i => jar(-L * 0.76 + i * 0.075, y, zf + 0.015, 0.031, 0.07, 0xf5f1e8, [0xc94f4f, 0x5b79b0, 0xd7a03a][i])); [0, 1].forEach(i => jar(-L * 0.70 + i * 0.09, y, zm - 0.03, 0.036, 0.105, [0x8c1f24, 0xd98a24][i], 0xe9e4d8)); if (seed % 2) { for (let i = 0; i < 5; i++) { const a = i * 1.2566; put(new T.SphereGeometry(0.029, 22, 16), 0xc93522, at(L * 0.42 + Math.cos(a) * 0.045, y + 0.026, zf - 0.05 + Math.sin(a) * 0.045, 0, 1, 0.9, 1), { gloss: 0.6, pw: 70 }); put(new T.ConeGeometry(0.011, 0.007, 5), 0x4f7a2c, at(L * 0.42 + Math.cos(a) * 0.045, y + 0.053, zf - 0.05 + Math.sin(a) * 0.045), {}); } } else { lathe([[0, 0], [0.05, 0], [0.085, 0.05], [0.088, 0.052], [0.082, 0.052], [0.05, 0.02], [0, 0.018]], 0xf3efe6, L * 0.42, y, zf - 0.06, { gloss: 0.4 }); for (let i = 0; i < 42; i++) { const a = i * 2.4, q = 0.062 * Math.sqrt((i % 21) / 21); put(new T.SphereGeometry(0.0085, 12, 9), i % 7 ? 0x3a4170 : 0x5a2f50, at(L * 0.42 + Math.cos(a) * q, y + 0.045 + (i > 20 ? 0.012 : 0), zf - 0.06 + Math.sin(a) * q), { gloss: 0.18 }); } } }
    // 第四层、顶层：饮料、牛奶、蛋糕盒
    { const y = sh[3], h = Math.min(0.2, (sh[4] - sh[3]) - 0.02); [0, 1, 2, 3].forEach(i => lathe([[0, 0], [0.026, 0], [0.032, 0.007], [0.032, h * 0.6 - 0.008], [0.027, h * 0.6], [0, h * 0.6]], [0xd8dde0, 0xb7342c, 0xd8dde0, 0x2f6f58][i], -L * 0.78 + i * 0.07, y, zf + 0.02, { gloss: 0.7, pw: 30, cf: (q, c) => { const f = (q.y - y) / (h * 0.6); return f > 0.25 && f < 0.7 && i % 2 === 0 ? lc([0xe7a03a, 0, 0x4d84b5][i]) : c; } })); bottle(L * 0.36, y, zm + 0.05, 0.036, Math.min(0.27, sh[4] - y - 0.02), 0xe88c1c, 0xffffff, { full: 0.78 }); bottle(L * 0.66, y, zm + 0.05, 0.036, Math.min(0.27, sh[4] - y - 0.02), 0x5f8f3a, 0xffffff, { full: 0.78 }); }
    { const y = sh[4]; tub(-L * 0.4, y, zm + 0.05, 0.22, Math.min(0.06, yb + H - y - 0.05), 0.16, 0xf0e6d4, 0xd8c6a8); }
    const mesh1 = () => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P.splice(0), 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N.splice(0), 3)); g.setAttribute('color', new T.Float32BufferAttribute(C.splice(0), 3)); return new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })); }; G.add(mesh1());
    // 门内侧：白色内衬、三层瓶架（坐标以门轴为原点，门关着时在 x 正方向）
    const dG = new T.Group(), q = k.hinge, X = x => q * x, dr = { door: 1 }, dz = -0.045; box(w - 0.04, H - 0.01, 0.006, 0xf1f4f5, X(w / 2), yb + H / 2, dz - 0.002, dr); const by = [yb + 0.03, yb + H * 0.36, yb + H * 0.66]; by.forEach((y, i) => { box(w - 0.09, 0.008, 0.085, 0xeef3f5, X(w / 2), y, dz - 0.047, dr); box(w - 0.09, i ? 0.05 : 0.075, 0.005, 0xe4ecef, X(w / 2), y + (i ? 0.028 : 0.04), dz - 0.089, dr); [-1, 1].forEach(s1 => box(0.005, 0.06, 0.085, 0xe9eff1, X(w / 2 + s1 * (w - 0.09) / 2), y + 0.03, dz - 0.047, dr)); });
    { const u = (w - 0.14), y = by[0] + 0.004, x = f => X(0.07 + u * f), z = dz - 0.047, o = { door: 1 }; carton(x(0.10), z, y, 0.066, 0.20, 0xf4f3ee, 0x3f77a8, o); bottle(x(0.34), y, z, 0.034, 0.27, 0xf6f3ea, 0x3f77a8, o); bottle(x(0.56), y, z, 0.033, 0.28, 0xe58a1e, 0xe5e0d6, o); bottle(x(0.78), y, z, 0.031, 0.29, 0xbfdbe4, 0x3b6ea0, { door: 1, lab: [0.3, 0.5, 0x3b7fb4] }); const y2 = by[1] + 0.004; bottle(x(0.12), y2, z, 0.027, 0.17, 0x9c2a1c, 0xe9e4d8, { door: 1, lab: [0.2, 0.5, 0xefe3cf] }); bottle(x(0.30), y2, z, 0.025, 0.18, 0xd2a52a, 0x2d2d2b, { door: 1 }); bottle(x(0.47), y2, z, 0.024, 0.20, 0x4f5a20, 0x20201e, { door: 1, lab: [0.22, 0.5, 0xe9dfc3] }); bottle(x(0.66), y2, z, 0.028, 0.16, 0x3a2016, 0xc9a24a, { door: 1, lab: [0.2, 0.52, 0xe6d6b4] }); const y3 = by[2] + 0.004; for (let i = 0; i < 10; i++) put(new T.SphereGeometry(0.0205, 18, 14), i % 3 ? 0xe2bd96 : 0xefdcc2, at(x(0.1 + (i % 5) * 0.115), y3 + 0.024, z + (i < 5 ? 0.02 : -0.022), 0, 1, 1.24, 1), { door: 1, gloss: 0.1 }); box(0.09, 0.035, 0.055, 0xf0dfa0, x(0.86), y3 + 0.018, z, { door: 1, gloss: 0.2 }); }
    dG.add(mesh1()); [G, dG].forEach(g => g.traverse(o => { if (o.isMesh) o.raycast = () => { }; })); return { G, dG };
  }
  function fridgeUnit(g, w, h, dep, body, bar, mv) { // 柜体留空 + 真门板：门板厚 45 毫米，和柜体之间是真的门缝；宽的做对开门
    const Q = (bw, bh, bd, x, y, z, m) => { const b = mesh(new T.BoxGeometry(bw, bh, bd), m || WM.cab, x, y, z); b.raycast = () => { }; (Q.to || g).add(b); return b; }, ya = h * 0.34, yb = h * 0.87, T0 = 0.047, gp = 0.0025, n = w > 0.9 ? 2 : 1, cw = w / n, ds = [];
    body.geometry.dispose(); body.geometry = new T.BoxGeometry(mv[0], h - yb, mv[1]); body.position.y += (yb + h) / 2 - h / 2; // 原来的整块柜体改成最上面的封板，正面贴一块门板
    body.scale.set(1, 1, 1); Q(w - 0.002, h - yb, dep - T0 - 0.004, 0, (yb + h) / 2, -T0 - (dep - T0) / 2, AM.dark); body.visible = true;
    [-1, 1].forEach(k => Q(0.018, yb, dep - T0, k * (w / 2 - 0.009), yb / 2, -T0 - (dep - T0) / 2)); Q(w, yb, 0.018, 0, yb / 2, -dep + 0.009); Q(w - 0.036, 0.02, dep - T0, 0, ya, -T0 - (dep - T0) / 2, AM.dark); Q(w - 0.036, ya - 0.01, 0.01, 0, ya / 2, -T0 - 0.012, AM.dark); if (n > 1) Q(0.03, yb - ya, dep - T0, 0, (ya + yb) / 2, -T0 - (dep - T0) / 2);
    for (let i = 0; i < n; i++) { const cx = -w / 2 + cw * (i + 0.5), hs = i ? -1 : 1, hx = i ? w / 2 : -w / 2; // 下面冷冻抽屉的门板
      Q(cw - gp * 2, ya - gp * 2, T0 - 0.002, cx, ya / 2, -T0 / 2); bar(0.3, cx + hs * (cw / 2 - 0.07), h * 0.2, true);
      const pv = new T.Group(); pv.position.set(hx, 0, 0); g.add(pv); Q.to = pv; Q(cw - gp * 2, yb - ya - gp * 2, T0 - 0.002, hs * cw / 2, (ya + yb) / 2, -T0 / 2); Q.to = null; bar(0.5, hs * (cw - 0.07), h * 0.6, true, pv); ds.push({ pv, hs, cx, w: cw, y0: ya, y1: yb, dep, seed: 7 + i, t: 0 }); }
    const fx = { id: 'fx' + (fxN++), on: false, open: false, t: 0, ds, stop() { }, act() { fx.open = !fx.open; if (fx.open) ds.forEach(d => { if (!d.in) { d.in = fridgeInside({ w: d.w - (n > 1 ? 0.02 : 0), y0: d.y0, y1: d.y1, dep: d.dep, seed: d.seed, hinge: d.hs }); d.in.G.position.x = d.cx; g.add(d.in.G); d.pv.add(d.in.dG); } }); sfx(fx.id, fx.open ? 'seal' : 'thud', true); shKick(60); },
      update(dt) { const tg = fx.open ? 1 : 0; fx.on = Math.abs(fx.t - tg) > 0.002; if (!fx.on) { if (fx.t !== tg) { fx.t = tg; ds.forEach(d => { d.pv.rotation.y = -d.hs * 1.78 * tg; if (d.in) d.in.G.visible = d.in.dG.visible = !!tg; }); accReset(); } return; } fx.t += (tg - fx.t) * Math.min(1, dt * 4.2); ds.forEach(d => { if (d.in) d.in.G.visible = d.in.dG.visible = true; d.pv.rotation.y = -d.hs * 1.78 * fx.t; }); accReset(); shKick(2); },
      label: () => (fx.open ? '关上冰箱' : '打开冰箱') }; waters.push(fx); fridgeDoors.push(...ds.map(d => d.pv)); return fx;
  }
  // ---------- 看电视：画面会动，可以换台 ----------
  const TVU = { t: { value: 0 }, a: { value: null }, b: { value: null }, k: { value: 0 }, m: { value: 0 }, asp: { value: 1.6 } }, tvM = new T.MeshBasicMaterial({ color: 0xffffff }); let tvIt = null, tvCh = 0, tvSrc = [], tvN = -1; const tvTx = {};
  tvM.onBeforeCompile = s => { Object.keys(TVU).forEach(k => { s.uniforms['tv' + k] = TVU[k]; }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 tvUv;').replace('#include <begin_vertex>', '#include <begin_vertex>\ntvUv = uv;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 tvUv; uniform sampler2D tva, tvb; uniform float tvt, tvk, tvm, tvasp;\nvec3 tvL(vec3 c){ return pow(c, vec3(2.2)); }\nvec2 tvZ(vec2 u, float z, vec2 d){ return (u - .5) / z + .5 + d; }').replace('#include <map_fragment>', `vec2 u = tvUv; vec3 c;
    if (tvm < .5) { float d = clamp((.44 - u.y) / .44, 0., 1.); vec2 w = vec2(sin(u.y * 260. - tvt * 2.2 + sin(u.x * 18. + tvt) * 1.5), sin(u.y * 140. + u.x * 30. - tvt * 1.4)) * vec2(.0022, .0016) * d * (1. + 2. * d); c = tvL(texture2D(tva, tvZ(u, 1.03 + .02 * sin(tvt * .1), vec2(0.)) + w).rgb); c *= 1. + .16 * d * sin(u.y * 420. + sin(u.x * 60. + tvt * 1.7) * 3. - tvt * 3.); }
    else { float z = fract(tvt / 7.); vec2 q = tvZ(u, 1.04 + .09 * z, vec2(.02 * (z - .5), .012 * (.5 - z))), q2 = tvZ(u, 1.04, vec2(-.01, .006)); c = tvL(mix(texture2D(tva, q).rgb, texture2D(tvb, q2).rgb, smoothstep(.86, 1., z))); }
    vec2 e = smoothstep(vec2(0.), vec2(.004, .007), u) * smoothstep(vec2(0.), vec2(.004, .007), 1. - u); diffuseColor.rgb = c * e.x * e.y * 1.05;`); };
  const tvTex = f => tvTx[f] || (tvTx[f] = (() => { const t = new T.TextureLoader().load(f, () => { accReset(); }); t.wrapS = t.wrapT = T.ClampToEdgeWrapping; t.minFilter = T.LinearFilter; t.generateMipmaps = false; return t; })());
  function tvChannel(n) { const C = [['tex/tv-lake.webp'], (unit.tvShow || []), (unit.key === 'u18' ? ['city/tv-1.webp', 'city/tv-2.webp', 'city/tv-3.webp'] : ['city/tv-3.webp', 'city/tv-1.webp', 'city/tv-2.webp'])].filter(a => a.length); tvCh = (n + C.length) % C.length; tvSrc = C[tvCh]; tvN = -1; TVU.m.value = tvSrc.length > 1 ? 1 : 0; TVU.a.value = TVU.b.value = tvTex(tvSrc[0]); }
  function tvPlay(it, on) { if (!on) { if (tvIt === it) tvIt = null; return; } if (tvIt !== it) { tvIt = it; TVU.t.value = 0; tvChannel(tvCh); } it.parts.screen.mesh.material = tvM; }
  function tvStep(dt) { if (!tvIt) return; if (!tvIt.g.parent || !tvIt.tvOn) { tvIt = null; return; } TVU.t.value += dt; if (tvSrc.length > 1) { const n = Math.floor(TVU.t.value / 7); if (n !== tvN) { tvN = n; TVU.a.value = tvTex(tvSrc[n % tvSrc.length]); TVU.b.value = tvTex(tvSrc[(n + 1) % tvSrc.length]); } } }
  const tvSeen = () => { if (!tvIt) return false; const p = tvIt.g.position, dx = p.x - camera.position.x, dz = p.z - camera.position.z, d = Math.hypot(dx, dz) || 1; camera.getWorldDirection(u1); return (dx * u1.x + dz * u1.z) / d > 0.35; };
  function tvFor(x, z, yaw) { let b = null, bd = 6.5; items.forEach(it => { if (!it.parts.screen) return; const dx = it.g.position.x - x, dz = it.g.position.z - z, d = Math.hypot(dx, dz); if (d < bd && (dx * Math.sin(yaw) + dz * Math.cos(yaw)) / d > 0.2) { bd = d; b = it; } }); return b; }
  function watch() { const it = tvFor(player.x, player.z, player.yaw); player.tv = it; if (!it) return; if (!it.tvOn) doAction(it, 'tv'); else tvPlay(it, true); if (view === 'first') { it.parts.screen.mesh.getWorldPosition(u1); camYaw = Math.atan2(u1.x - player.x, u1.z - player.z); camPitch = -Math.atan2(u1.y - (player.seatY + 0.75), Math.hypot(u1.x - player.x, u1.z - player.z)) * 0.8; } }
  function poseFigure(dt) {
    // 站着淋浴（use）时按站立来摆姿势
    const st = player.state === 'use' ? 'walk' : player.state, L = fig.legs, A = fig.arms; let k = Math.min(1, dt * 12); if (reduced) k = 1;
    const lerp = (o, p, v) => { o[p] += (v - o[p]) * k; };
    fig.root.position.set(player.x, 0, player.z); fig.root.rotation.y = player.yaw; fig.t += dt;
    const idle = st === 'walk' ? 1 - player.moving : 1, t = fig.t, mv = st === 'walk' ? player.moving : 0, live = reduced ? 0 : 1;
    // 呼吸、眨眼、重心在两脚之间慢慢换、头随意张望
    fig.body.scale.y = 1 + Math.sin(t * 1.7) * 0.007 * live; fig.body.scale.z = 1 + Math.sin(t * 1.7) * 0.02 * live;
    fig.blink -= dt; if (fig.blink < 0) fig.blink = 2.2 + Math.random() * 3.5; const bl = fig.blink < 0.12 && live ? 0.12 : 1; fig.eyes.forEach(e => { e.scale.y = bl; });
    const sway = st === 'walk' ? Math.sin(t * 0.42) * 0.03 * idle * live : 0, tw = Math.sin(player.phase) * 0.09 * mv;
    lerp(fig.inner.rotation, 'z', sway + Math.sin(player.phase) * 0.022 * mv); lerp(fig.inner.position, 'x', sway * 0.5);
    lerp(fig.body.rotation, 'z', -sway * 0.7 - Math.sin(player.phase) * 0.03 * mv); lerp(fig.body.rotation, 'y', -tw);
    fig.head.rotation.y = (Math.sin(t * 0.37) * 0.24 + Math.sin(t * 0.13 + 1) * 0.14) * idle * live + tw * 0.8; fig.head.rotation.x = Math.sin(t * 0.29 + 2) * 0.05 * idle * live; fig.head.rotation.z = sway * 0.4;
    if (st === 'walk') {
      const ph = player.phase, sw = Math.sin(ph) * 0.52 * mv;
      L.forEach(l => { lerp(l.th.rotation, 'x', -l.s * sw + 0.04 * mv); lerp(l.kn.rotation, 'x', (Math.max(0, l.s * Math.cos(ph)) * 0.95 + 0.06) * mv); lerp(l.th.rotation, 'z', -sway); });
      A.forEach(a => { const ax = a.s * sw * 0.62 + Math.sin(t * 0.8 + a.s) * 0.025 * idle * live; lerp(a.ar.rotation, 'x', ax); lerp(a.fa.rotation, 'x', -0.16 - Math.max(0, -ax) * 0.75 - 0.1 * mv); });
      lerp(fig.inner.rotation, 'x', 0.035 * mv); lerp(fig.inner.position, 'y', (0.5 - 0.5 * Math.cos(ph * 2)) * 0.022 * mv - 0.006 * mv); lerp(fig.inner.position, 'z', 0);
    } else if (st === 'sit') {
      L.forEach(l => { lerp(l.th.rotation, 'x', -PI / 2 + 0.06); lerp(l.kn.rotation, 'x', PI / 2 - 0.1); lerp(l.th.rotation, 'z', 0); }); A.forEach(a => { lerp(a.ar.rotation, 'x', -0.2); lerp(a.fa.rotation, 'x', -1.08); });
      lerp(fig.inner.rotation, 'x', -0.08); lerp(fig.inner.position, 'y', player.seatY - 0.86); lerp(fig.inner.position, 'z', 0);
    } else {
      L.forEach(l => { lerp(l.th.rotation, 'x', 0); lerp(l.kn.rotation, 'x', 0); lerp(l.th.rotation, 'z', 0); }); A.forEach(a => { lerp(a.ar.rotation, 'x', 0); lerp(a.fa.rotation, 'x', -0.1); });
      lerp(fig.inner.rotation, 'x', -PI / 2); lerp(fig.inner.position, 'y', player.seatY + 0.1); lerp(fig.inner.position, 'z', 0);
    }
    if (avatar.ready) poseAvatar(dt, st, mv);
  }

  // ---------- 碰撞 ----------
  function pushOut(c, r) {
    const dx = player.x - c.x, dz = player.z - c.z, co = Math.cos(c.rot), si = Math.sin(c.rot), lx = dx * co - dz * si, lz = dx * si + dz * co;
    const hx = c.w / 2, hz = c.d / 2, qx = Math.max(-hx, Math.min(hx, lx)), qz = Math.max(-hz, Math.min(hz, lz)); let ex = lx - qx, ez = lz - qz; const d2 = ex * ex + ez * ez;
    if (d2 >= r * r) return; let px, pz;
    if (d2 > 1e-8) { const d = Math.sqrt(d2), k = (r - d) / d; px = ex * k; pz = ez * k; }
    else { const ox = hx - Math.abs(lx), oz = hz - Math.abs(lz); if (ox < oz) { px = (lx < 0 ? -1 : 1) * (ox + r); pz = 0; } else { px = 0; pz = (lz < 0 ? -1 : 1) * (oz + r); } }
    player.x += px * co + pz * si; player.z += -px * si + pz * co;
  }
  function allCols() { let all = colliders.filter(c => !c.off); items.forEach(it => { all = all.concat(itemCols(it)); }); return all; }
  function blockedAt(x, z, cols, r) {
    if (!onFloor(x, z)) return true;
    for (let i = 0; i < cols.length; i++) { const c = cols[i], dx = x - c.x, dz = z - c.z, co = Math.cos(c.rot), si = Math.sin(c.rot); if (Math.abs(dx * co - dz * si) < c.w / 2 + r && Math.abs(dx * si + dz * co) < c.d / 2 + r) return true; }
    for (let i = 0; i < circles.length; i++) if (Math.hypot(x - circles[i].x, z - circles[i].z) < circles[i].r + r) return true;
    return false;
  }
  // 点地走路：网格洪泛找到离目标最近的可达点，再拉直路径
  function findPath(gx, gz) {
    const c = 0.15, R = 0.25; let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; unit.floors.forEach(f => { x0 = Math.min(x0, f[0]); z0 = Math.min(z0, f[1]); x1 = Math.max(x1, f[2]); z1 = Math.max(z1, f[3]); }); (unit.polys || []).forEach(p => p.pts.forEach(q => { x0 = Math.min(x0, q[0]); z0 = Math.min(z0, q[1]); x1 = Math.max(x1, q[0]); z1 = Math.max(z1, q[1]); })); if (unit.balcony) { x0 = Math.min(x0, unit.balcony.cx - unit.balcony.rx); x1 = Math.max(x1, unit.balcony.cx + unit.balcony.rx); z1 = Math.max(z1, unit.balcony.z + unit.balcony.rz); }
    const nx = Math.ceil((x1 - x0) / c), nz = Math.ceil((z1 - z0) / c), N = nx * nz, free = new Uint8Array(N), prev = new Int32Array(N).fill(-1), q = new Int32Array(N), cols = allCols();
    const cx = i => x0 + (i % nx + 0.5) * c, cz = i => z0 + (Math.floor(i / nx) + 0.5) * c;
    for (let i = 0; i < N; i++) free[i] = blockedAt(cx(i), cz(i), cols, R) ? 0 : 1;
    const at = (x, z) => { const ix = Math.floor((x - x0) / c), iz = Math.floor((z - z0) / c); return ix < 0 || iz < 0 || ix >= nx || iz >= nz ? -1 : iz * nx + ix; };
    const si = at(player.x, player.z); if (si < 0) return []; free[si] = 1;
    let head = 0, tail = 0, best = si, bd = 1e9; q[tail++] = si; prev[si] = si;
    while (head < tail) {
      const cur = q[head++], d = Math.hypot(cx(cur) - gx, cz(cur) - gz); if (d < bd) { bd = d; best = cur; }
      const ix = cur % nx, iz = Math.floor(cur / nx);
      for (let k = 0; k < 8; k++) {
        const ax = [1, -1, 0, 0, 1, 1, -1, -1][k], az = [0, 0, 1, -1, 1, -1, 1, -1][k], jx = ix + ax, jz = iz + az; if (jx < 0 || jz < 0 || jx >= nx || jz >= nz) continue;
        const j = jz * nx + jx; if (!free[j] || prev[j] >= 0) continue; if (k > 3 && (!free[iz * nx + jx] || !free[jz * nx + ix])) continue; prev[j] = cur; q[tail++] = j;
      }
    }
    const pts = []; for (let i = best; i !== si; i = prev[i]) pts.push([cx(i), cz(i)]); pts.reverse();
    if (bd < c && !blockedAt(gx, gz, cols, R)) pts.push([gx, gz]);
    const los = (a, b) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.07); for (let i = 1; i < n; i++) { const j = at(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n); if (j < 0 || !free[j]) return false; } return true; };
    const out = []; let a = [player.x, player.z], k = 0;
    while (k < pts.length) { let j = pts.length - 1; while (j > k && !los(a, pts[j])) j--; out.push(pts[j]); a = pts[j]; k = j + 1; }
    return out;
  }
  function walkTo(x, z, then) {
    if (player.state !== 'walk') standUp(); const p = findPath(x, z);
    if (!p.length) { path = null; pending = null; if (then) then(); return; }
    path = p; path.t = 0; pending = then || null; marker.position.set(p[p.length - 1][0], 0.02, p[p.length - 1][1]); marker.visible = !then;
  }
  function collide() {
    const r = 0.22; const all = allCols();
    for (let n = 0; n < 3; n++) {
      all.forEach(c => pushOut(c, r));
      circles.forEach(c => { const dx = player.x - c.x, dz = player.z - c.z, d = Math.hypot(dx, dz) || 1e-4; if (d < c.r + r) { player.x = c.x + dx / d * (c.r + r); player.z = c.z + dz / d * (c.r + r); } });
    }
  }
  function inPoly(x, z, pts) { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const a = pts[i], b = pts[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
  function onFloor(x, z) { return unit.floors.some(f => x >= f[0] && x <= f[2] && z >= f[1] && z <= f[3]) || (unit.polys || []).some(p => inPoly(x, z, p.pts)) || inBalcony(x, z); }
  function inBalcony(x, z) { const b = unit.balcony; if (!b || z < b.z - 0.05) return false; const u = (x - b.cx) / (b.rx - 0.12), v = (z - b.z) / (b.rz - 0.12); return u * u + v * v <= 1; } // 半圆阳台也算可以走的地面

  // ---------- 相机 ----------
  const ray = new T.Raycaster(), v1 = new T.Vector3(), v2 = new T.Vector3(), vS = new T.Vector3();
  // 视野：横屏 66°；竖屏按宽度反推，保证左右至少看得到约 88° 的范围（手机竖着拿时原来只有 30° 出头，像从门缝里看）
  function baseFov() { const a = camera.aspect || 1.6; return a >= 1.25 ? 66 : Math.max(66, Math.min(96, 2 * Math.atan(0.9657 / a) * 180 / PI)); }
  function easeFov(f, dt) { const nf = camera.fov + (f - camera.fov) * Math.min(1, dt * 6); if (Math.abs(nf - camera.fov) > 0.05) { camera.fov = nf; camera.updateProjectionMatrix(); } }
  // 人物淡出：镜头被墙顶到人物背后时，人物渐渐变透明，不再挡住半个画面
  let figA = 1, figMats = null;
  function figAlpha(a) {
    a = a > 0.97 ? 1 : a < 0.03 ? 0 : a; if (a === figA && figMats && figMats.n === avatar.ready) return; figA = a;
    if (!figMats || figMats.n !== avatar.ready) { figMats = []; figMats.n = avatar.ready; fig.root.traverse(o => { if (o.material) [].concat(o.material).forEach(m => { if (figMats.indexOf(m) < 0) { if (m.userData.t0 === undefined) m.userData.t0 = !!m.transparent; figMats.push(m); } }); }); }
    figMats.forEach(m => { m.transparent = a < 1 || m.userData.t0; m.opacity = a; });
  }
  // ---------- 电影漫游：自动运镜走一遍，从白天走到日落再到夜景。按任意键、点一下画面就退出 ----------
  // 每个镜头：[房间名, 秒数, 机位起, 机位止, 看向起, 看向止, 视角, 光线起, 光线止]
  const TOURS = {
    u18: [
      ['客厅', 8, [2.95, 1.58, 3.55], [2.1, 1.5, 5.9], [1.75, 1.0, 11], [1.8, 1.0, 11], 60, 1, 1],
      ['客厅', 7, [0.75, 1.05, 6.2], [0.95, 1.0, 8.4], [3.3, 0.72, 7.6], [3.3, 0.72, 7.6], 52, 1, 1],
      ['客厅', 6, [0.75, 0.95, 9.7], [1.9, 0.9, 10.1], [2.1, 0.42, 7.9], [2.05, 0.42, 7.9], 34, 0.95, 0.95],
      ['餐区', 6, [3.3, 1.35, 6.3], [2.7, 1.3, 6.75], [1.7, 0.85, 3.6], [1.7, 0.85, 3.6], 48, 0.9, 0.9],
      ['客厅', 9, [2.9, 1.35, 5.3], [2.35, 1.25, 7.2], [1.55, 1.15, 13], [1.65, 1.2, 13], 54, 0.42, 0.2],
      ['阳台', 7, [3.35, 1.55, 11.75], [2.5, 1.6, 12.3], [1.9, 1.0, 18], [1.6, 1.05, 18], 56, 0.22, 0.17],
      ['主卧', 7, [4.55, 1.45, 7.1], [4.85, 1.35, 7.9], [6.7, 0.75, 10.6], [6.75, 0.75, 10.4], 60, 0.14, 0.14],
      ['主卧', 6, [4.75, 1.0, 10.9], [4.75, 1.05, 10.1], [7.1, 0.72, 9.2], [7.1, 0.72, 9.3], 46, 0, 0],
      ['客厅', 8, [2.05, 1.45, 8.3], [2.1, 1.5, 10.7], [1.85, 1.0, 2.5], [1.85, 1.0, 2.5], 58, 0, 0]],
    u23: [
      ['客厅', 8, [5.0, 1.55, 3.6], [4.75, 1.48, 5.7], [1.9, 0.95, 9.4], [1.9, 0.95, 9.0], 60, 1, 1],
      ['客厅', 7, [5.0, 1.1, 8.7], [4.8, 1.05, 6.6], [2.2, 0.62, 7.3], [2.2, 0.62, 7.4], 52, 1, 1],
      ['客厅', 6, [4.7, 0.98, 6.1], [4.5, 0.92, 7.1], [3.4, 0.42, 7.5], [3.4, 0.42, 7.5], 36, 0.95, 0.95],
      ['餐区', 6, [5.3, 1.35, 5.6], [4.7, 1.3, 5.9], [3.6, 0.8, 3.4], [3.6, 0.8, 3.4], 50, 0.9, 0.9],
      ['书房', 7, [3.3, 1.45, 3.3], [2.7, 1.38, 2.8], [0.7, 0.95, 0.5], [0.7, 0.95, 0.5], 58, 0.4, 0.26],
      ['客厅', 8, [5.1, 1.35, 5.2], [4.6, 1.3, 6.3], [2.4, 1.05, 12], [2.3, 1.05, 12], 56, 0.3, 0.18],
      ['主卧', 7, [6.05, 1.5, 9.5], [6.35, 1.4, 9.9], [8.7, 0.8, 12.6], [8.7, 0.8, 12.4], 60, 0.15, 0.15],
      ['主卧', 6, [6.2, 1.02, 12.2], [6.2, 1.06, 11.5], [8.7, 0.72, 10.5], [8.7, 0.72, 10.6], 46, 0, 0],
      ['客厅', 8, [2.4, 1.5, 5.4], [2.0, 1.5, 4.9], [5.2, 0.9, 8.6], [5.0, 0.9, 8.6], 60, 0, 0]] };
  const TR = { on: false, i: 0, t: 0, L: null, sav: null, loop: false };
  function tourCap() { const s = TR.L[TR.i], c = $('tourCap'); c.querySelector('b').textContent = s[0]; c.classList.remove('in'); void c.offsetWidth; c.classList.add('in'); }
  function tourStart(loop) {
    if (TR.on) return; if (placing) endPlace(false); closePanel(); hideMenu(); if (player.state !== 'walk') standUp(); path = null; pending = null; TR.sav = [view, dayV, camYaw, camPitch, camera.fov]; TR.loop = !!loop; TR.L = TOURS[unit.key]; if (!TR.L) return;
    if (view !== 'first') setView('first'); TR.on = true; TR.i = 0; TR.t = 0; TR.k = -1; document.body.classList.add('tour'); $('tourFade').style.opacity = 1; near = null; perf.skip = 60;
  }
  function tourStop() { if (!TR.on) return; TR.on = false; document.body.classList.remove('tour'); $('tourFade').style.opacity = 0; const s = TR.sav; setDaylight(s[1]); probeDirty = 2; camYaw = s[2]; camPitch = s[3]; if (s[0] !== 'first') setView(s[0]); canvas.focus(); }
  function tourStep(dt) {
    const s = TR.L[TR.i]; if (TR.k !== TR.i) { TR.k = TR.i; if (Math.abs(dayV - s[7]) > 0.001) { setDaylight(s[7]); probeBake(); } tourCap(); shKick(40); }
    TR.t += dt; const u = Math.min(1, TR.t / s[1]), k = u + (u * u * (3 - 2 * u) - u) * 0.45, m = (a, b, i) => a[i] + (b[i] - a[i]) * k;
    if (s[7] !== s[8]) setDaylight(s[7] + (s[8] - s[7]) * k);
    camera.up.set(0, 1, 0); camera.position.set(m(s[2], s[3], 0), m(s[2], s[3], 1), m(s[2], s[3], 2)); camera.lookAt(m(s[4], s[5], 0), m(s[4], s[5], 1), m(s[4], s[5], 2)); fig.root.visible = false;
    const f = camera.aspect < 1 ? Math.min(78, s[6] * 1.3) : s[6]; if (Math.abs(camera.fov - f) > 0.01) { camera.fov = f; camera.updateProjectionMatrix(); }
    $('tourFade').style.opacity = TR.t < 0.12 || TR.t > s[1] - 0.55 ? 1 : 0;
    if (u >= 1) { TR.t = 0; TR.i++; if (TR.i >= TR.L.length) { if (TR.loop) { TR.i = 0; TR.k = -1; } else { TR.i = 0; tourStop(); } } }
  }
  if ($('btnTour')) $('btnTour').addEventListener('click', e => { e.stopPropagation(); tourStart(false); });
  window.addEventListener('pointerdown', e => { if (TR.on && TR.t + TR.i > 0.3) { e.stopPropagation(); e.preventDefault(); tourStop(); } }, true);
  window.addEventListener('keydown', e => { if (TR.on) { e.stopImmediatePropagation(); e.preventDefault(); tourStop(); } }, true);
  function updateCamera(dt) {
    if (TR.on) { tourStep(dt); return; }
    { const F = window.HBT_DEBUG && window.HBT_DEBUG.free; if (F) { camera.up.set(0, 1, 0); camera.position.set(F[0], F[1], F[2]); camera.lookAt(F[3], F[4], F[5]); fig.root.visible = true; figAlpha(1); return; } }
    const headY = player.state === 'walk' || player.state === 'use' ? 1.52 : player.state === 'sit' ? player.seatY + 0.72 : player.seatY + 0.35;
    const fx = Math.sin(camYaw), fz = Math.cos(camYaw);
    if (orbit()) {
      const k = Math.min(1, dt * 5); camF[0] += (player.x - camF[0]) * k; camF[1] += (player.z - camF[1]) * k;
      const b = view === 'build', f = focus, pt = b ? buildPitch : livePitch, ds = b ? topH : liveDist, bp = Math.cos(pt), bs = Math.sin(pt), ty = b ? 0 : 0.8;
      camera.up.set(fx, 0.001, fz).normalize(); camera.position.set(f[0] - fx * bp * ds, ty + bs * ds, f[1] - fz * bp * ds); camera.lookAt(f[0], ty, f[1]); fig.root.visible = true; figAlpha(1); return;
    }
    camera.up.set(0, 1, 0);
    const cp = Math.cos(camPitch), sp = Math.sin(camPitch);
    if (view === 'first') {
      camera.position.set(player.x + fx * 0.08, headY + 0.03, player.z + fz * 0.08); camera.lookAt(player.x + fx * cp * 5, headY + 0.03 - sp * 5, player.z + fz * cp * 5); fig.root.visible = false; easeFov(baseFov(), dt); return;
    }
    v1.set(player.x, headY + 0.1, player.z); v2.set(-fx * cp, sp, -fz * cp).normalize();
    ray.set(v1, v2); ray.far = camDist; const hit = ray.intersectObjects(occluders, false)[0];
    let hd = hit ? hit.distance : Infinity; const usC = player.state === 'use' && player.useFx && player.useFx.camLook; if (usC) { const q = rayClear(v1.x, v1.y, v1.z, v2.x, v2.y, v2.z, camDist + 0.3); hd = q > camDist + 0.25 ? Infinity : q; } else hd = Math.min(hd, (q => q > camDist + 0.25 ? Infinity : q)(rayClear(v1.x, v1.y, v1.z, v2.x, v2.y, v2.z, camDist + 0.3, true))); // 高柜也算遮挡，跟随镜头不会钻进柜子里
    for (let i = 0; i < items.length; i++) { const it = items[i]; if (usC || it === player.on || !it.g.parent) continue; const bk = it.g.position.x.toFixed(2) + ',' + it.g.position.z.toFixed(2) + ',' + it.g.rotation.y.toFixed(2); if (it._bk !== bk) { it._bk = bk; it._bb = (it._bb || new T.Box3()).setFromObject(it.g); it._bb.min.x -= 0.2; it._bb.min.z -= 0.2; it._bb.max.x += 0.2; it._bb.max.z += 0.2; }
      const bb = it._bb; if (bb.max.y < 0.3 || bb.containsPoint(v1)) continue; const p = ray.ray.intersectBox(bb, vBox); if (p) { const d = p.distanceTo(v1); if (d < camDist && d < hd) hd = d; } }
    const want = hd < Infinity ? Math.max(0.2, hd - 0.22) : camDist; camD += (want - camD) * Math.min(1, dt * (want < camD ? 30 : 6));
    camera.position.copy(v1).addScaledVector(v2, camD);
    // 越肩取景：镜头往右肩外偏一点，人物落在画面左下方，正前方留给房间；贴着侧墙时自动收回来
    const aim = usC && player.useFx.camAim; let sh = aim ? 0 : 0.32 * Math.min(1, camD / 1.6);
    vS.set(-fz, 0, fx); ray.set(camera.position, vS); ray.far = sh + 0.16; const h2 = ray.intersectObjects(occluders, false)[0]; if (h2) sh = Math.max(0, h2.distance - 0.16); sh = Math.min(sh, Math.max(0, rayClear(camera.position.x, camera.position.y, camera.position.z, vS.x, 0, vS.z, sh + 0.16, true) - 0.16));
    camera.position.addScaledVector(vS, sh); if (camera.position.y < 0.2) camera.position.y = 0.2;
    if (aim) camera.lookAt((v1.x + aim.x) / 2, (headY + aim.y) / 2 + 0.03, (v1.z + aim.z) / 2); // 用东西时对准人和手上的活儿
    else camera.lookAt(v1.x + fx * 0.9 + vS.x * sh * 0.75, headY - 0.02, v1.z + fz * 0.9 + vS.z * sh * 0.75);
    { const us = player.state === 'use' && player.useFx && player.useFx.pose; figAlpha(us ? 1 : Math.max(0, Math.min(1, (camD - 0.8) / 0.7))); fig.root.visible = camD > (us ? 0.45 : 0.8); }
    // 镜头被顶近时把视野放宽一点，房间不会因为镜头贴近而显得更挤
    easeFov(player.state === 'use' && player.useFx && player.useFx.pose ? baseFov() * 0.74 : Math.min(98, baseFov() + 9 * (1 - Math.max(0, Math.min(1, (camD - 0.7) / 1.5)))), dt);
  }
  function setView(v) {
    if (v === view) return; shKick(40); if (v !== 'first') wantAvatar(); const was = orbit(); view = v; const now = orbit();
    if (now && !was) { camYaw = unit.camYaw; if (innerHeight > innerWidth * 1.3) { camYaw = unit.key === 'u23' ? -2.9 : -3.05; liveDist = unit.camDist * (unit.key === 'u23' ? 2.25 : 1.95); livePitch = 0.86; } } else if (!now && was) { camYaw = player.yaw; camPitch = v === 'first' ? PIT() : 0.2; }
    camera.fov = now ? 38 : baseFov(); camera.near = now ? 0.6 : 0.08; camera.far = now ? 260 : 17500; camera.updateProjectionMatrix(); setCeil(); updateCut(0, true); hideMenu(); if (LIB && v === 'build') openDock();
    document.querySelectorAll('#viewBtns button').forEach(b => b.setAttribute('aria-pressed', b.dataset.view === v));
  }

  // ---------- 输入 ----------
  const moveKeys = { KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
  window.addEventListener('keydown', e => {
    if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    if (moveKeys[e.code]) { keys[e.code] = true; e.preventDefault(); return; }
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') keys.run = true;
    else if (e.code === 'KeyE') { if (!e.repeat) primary(); }
    else if (e.code === 'KeyQ') { if (!e.repeat) secondary(); }
    else if (e.code === 'KeyV') setView(view === 'live' ? 'build' : view === 'build' ? 'follow' : view === 'follow' ? 'first' : 'live');
    else if (e.code === 'KeyR' && placing) rotatePlace(e.shiftKey ? -1 : 1);
    else if (e.code === 'KeyR' && selected && !selected.cat.fixed) { selected.g.rotation.y += (e.shiftKey ? -1 : 1) * PI / 4; selected.def.rot = +selected.g.rotation.y.toFixed(4); save(); }
    else if (e.code === 'Escape') { if ($('lightbox').classList.contains('on')) $('lightbox').classList.remove('on'); else if ($('menu').classList.contains('on')) hideMenu(); else if (placing) endPlace(false); else if (player.state !== 'walk') standUp(); else closePanel(); }
    else if (LIB && e.code === 'Delete' && selected && !selected.cat.fixed && !placing) { removeItem(selected); save(); closePanel(); }
  });
  window.addEventListener('keyup', e => { if (moveKeys[e.code]) keys[e.code] = false; if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') keys.run = false; });
  window.addEventListener('blur', () => { Object.keys(keys).forEach(k => keys[k] = false); });
  let drag = null, pinch = 0; const ptr = { x: 0, y: 0, has: false, touch: false }, pts = new Map();
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('pointerdown', e => {
    canvas.focus({ preventScroll: true }); hideMenu(); drag = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, id: e.pointerId, moved: false, pan: e.button === 2 || e.shiftKey };
    ptr.x = e.clientX; ptr.y = e.clientY; ptr.has = true; ptr.touch = e.pointerType === 'touch';
    if (e.isPrimary || e.pointerType !== 'touch') pts.clear(); pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size > 2) { pts.clear(); pts.set(e.pointerId, [e.clientX, e.clientY]); } if (pts.size === 2) { drag.moved = true; dragIt = null; pinch = 0; }
    if (orbit() && !placing && !drag.pan && pts.size === 1) { const it = pickItem(); if (it && !it.cat.fixed && (view === 'build' ? !it.cat.flat || it === selected : it === selected)) { const p = floorPoint(); if (p) dragIt = { it, ox: it.g.position.x - p[0], oz: it.g.position.z - p[1], live: false }; } }
    try { canvas.setPointerCapture(e.pointerId); } catch (x) { } canvas.classList.add('drag');
  });
  canvas.addEventListener('pointermove', e => {
    ptr.x = e.clientX; ptr.y = e.clientY; ptr.has = true; ptr.touch = e.pointerType === 'touch';
    if (pts.has(e.pointerId)) pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 2) { // 双指捏合缩放
      const a = [...pts.values()], d = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]);
      if (pinch) { const k = pinch / Math.max(d, 1); if (view === 'build') topH = Math.max(5, Math.min(48, topH * k)); else if (view === 'live') liveDist = Math.max(3.5, Math.min(48, liveDist * k)); else camDist = Math.max(1.2, Math.min(4.6, camDist * k)); }
      pinch = d; if (drag) drag.moved = true; return;
    }
    if (!drag || drag.id !== e.pointerId) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY;
    if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 6) drag.moved = true;
    if (!drag.moved) return;
    if (dragIt) { if (!dragIt.live) { dragIt.live = true; if (player.on === dragIt.it) standUp(); selected = dragIt.it; } const p = floorPoint(); if (p) { dragIt.it.g.position.x = p[0] + dragIt.ox; dragIt.it.g.position.z = p[1] + dragIt.oz; } return; }
    if (view === 'build' && drag.pan) { const k = topH * 0.0017, fx = Math.sin(camYaw), fz = Math.cos(camYaw); focus[0] += (fz * dx + fx * dy) * k; focus[1] += (-fx * dx + fz * dy) * k; return; }
    camYaw -= dx * 0.005; if (view === 'build') buildPitch = Math.max(0.45, Math.min(1.5, buildPitch + dy * 0.004)); else if (view === 'live') livePitch = Math.max(0.3, Math.min(1.5, livePitch + dy * 0.004)); else camPitch = Math.max(-0.45, Math.min(1.25, camPitch + dy * 0.004));
  });
  const endDrag = e => {
    pts.delete(e.pointerId); pinch = 0;
    if (!drag || drag.id !== e.pointerId) return; const d = drag; drag = null; canvas.classList.remove('drag');
    if (dragIt) {
      const di = dragIt, it = di.it; dragIt = null;
      if (di.live) { if (onFloor(it.g.position.x, it.g.position.z)) { it.def.x = +it.g.position.x.toFixed(3); it.def.z = +it.g.position.z.toFixed(3); save(); } else { it.g.position.set(it.def.x, 0, it.def.z); toast('这里在户型外面，放不下'); } collide(); selected = it; return; }
    }
    if (!d.moved && e.type === 'pointerup') { ptr.x = e.clientX; ptr.y = e.clientY; ptr.has = true; ptr.touch = e.pointerType === 'touch'; click(); }
  };
  canvas.addEventListener('pointerup', endDrag); canvas.addEventListener('pointercancel', endDrag);
  // 手指滑出画面时可能收不到抬起事件，这里兜底清掉，避免一直被当成双指缩放而转不了镜头
  ['pointerup', 'pointercancel'].forEach(t => window.addEventListener(t, e => { pts.delete(e.pointerId); if (!pts.size) pinch = 0; }));
  canvas.addEventListener('lostpointercapture', e => { pts.delete(e.pointerId); pinch = 0; if (drag && drag.id === e.pointerId && !dragIt) { drag = null; canvas.classList.remove('drag'); } });
  window.addEventListener('blur', () => { pts.clear(); pinch = 0; });
  canvas.addEventListener('wheel', e => {
    e.preventDefault(); const s = e.deltaY > 0 ? 1 : -1;
    if (view === 'build') topH = Math.max(5, Math.min(40, topH + s * 1.4));
    else if (view === 'live') liveDist = Math.max(3.5, Math.min(48, liveDist + s * 0.9));
    else if (view === 'first') { if (s > 0) { setView('follow'); camDist = 1.4; } }
    else { camDist += s * 0.3; if (camDist < 1.0) { camDist = 1.2; setView('first'); } camDist = Math.min(4.6, camDist); }
  }, { passive: false });
  (function joystick() {
    const el = $('joy'), knob = el.firstElementChild; let id = null;
    const set = e => { const r = el.getBoundingClientRect(), x = (e.clientX - r.left - r.width / 2) / (r.width / 2), y = (e.clientY - r.top - r.height / 2) / (r.height / 2), m = Math.max(1, Math.hypot(x, y)); joy.x = x / m; joy.y = -y / m; knob.style.transform = `translate(${joy.x * 34}px,${-joy.y * 34}px)`; };
    el.addEventListener('pointerdown', e => { id = e.pointerId; el.setPointerCapture(id); set(e); e.preventDefault(); });
    el.addEventListener('pointermove', e => { if (e.pointerId === id) set(e); });
    const up = e => { if (e.pointerId === id) { id = null; joy.x = joy.y = 0; knob.style.transform = ''; } }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  })();
  function pickRay() { const r = canvas.getBoundingClientRect(); v1.set((ptr.x - r.left) / r.width * 2 - 1, -((ptr.y - r.top) / r.height) * 2 + 1, 0.5); ray.setFromCamera(v1, camera); ray.far = 200; }
  function floorPoint() { pickRay(); const o = ray.ray.origin, d = ray.ray.direction; if (d.y > -0.02) return null; const t = -o.y / d.y; if (t > 60) return null; return [o.x + d.x * t, o.z + d.z * t]; }
  const skipHit = o => o.userData.glass || o.isSprite || !o.visible || o.parent === ceilDeco || (o.parent === ceilG && o.material === WM.ghost) || (o.userData.item && !o.userData.item.g.visible);
  function click() {
    if (placing) { const p = floorPoint(); if (p) { placing.it.g.position.x = p[0]; placing.it.g.position.z = p[1]; } if (!ptr.touch) endPlace(true); return; }
    pickRay(); const hits = ray.intersectObjects(unitG.children, true);
    for (let i = 0; i < hits.length; i++) {
      const o = hits[i].object; if (skipHit(o)) continue; if (o.parent === ceilG) break;
      const it = o.userData.item;
      if (it && (!it.cat.flat || view === 'build')) { if (panelMode === 'item') closePanel(); showMenu(it); return; }
      if (it || o.userData.floor) { if (panelMode === 'item') closePanel(); selected = null; walkTo(hits[i].point.x, hits[i].point.z); return; }
      break;
    }
    selected = null; if (panelMode === 'item') closePanel();
  }
  function pickItem() {
    pickRay(); const hits = ray.intersectObjects(unitG.children, true);
    for (let i = 0; i < hits.length; i++) { const o = hits[i].object; if (skipHit(o)) continue; return o.userData.item || null; }
    return null;
  }
  // 点家具弹出的动作菜单
  function hideMenu() { const m = $('menu'); if (m) m.classList.remove('on'); }
  function showMenu(it) {
    selected = it; const m = $('menu'); m.innerHTML = ''; m.appendChild(el('div', 'mt', it.cat.name));
    const add = (label, fn, cls) => { const b = el('button', 'mi' + (cls ? ' ' + cls : ''), label); b.addEventListener('click', () => { hideMenu(); fn(); }); m.appendChild(b); };
    actionsOf(it).forEach((a, i) => add(a.label, () => doAction(it, a.k), i ? '' : 'pri'));
    if (LIB && !it.cat.fixed && CATS.indexOf(it.cat.cat) >= 0) add('换一款', () => openDock(it.cat.cat));
    if (!it.cat.fixed && (STYLE_CATS.indexOf(it.cat.cat) >= 0 || (it.fin && (it.fin.soft || it.fin.wood || it.fin.stone || it.fin.top)))) add('换款 · 换色', () => showItem(it));
    add('详情', () => showItem(it));
    if (!it.cat.fixed) { add('移动', () => startPlace(it, false)); add('转 90°', () => { it.g.rotation.y += PI / 2; it.def.rot = +it.g.rotation.y.toFixed(4); save(); collide(); showMenu(it); }); if (LIB) add('移除', () => { removeItem(it); save(); syncScheme(); }, 'warn'); }
    m.classList.add('on'); const r = m.getBoundingClientRect();
    m.style.left = Math.max(8, Math.min(ptr.x + 14, window.innerWidth - r.width - 8)) + 'px'; m.style.top = Math.max(8, Math.min(ptr.y + 10, window.innerHeight - r.height - 8)) + 'px';
  }

  // ---------- 互动 ----------
  function findNear() {
    let best = null, bd = 0.95;
    if (player.state === 'walk' && !placing) {
      items.forEach(it => { if (it.cat.flat) return; let d = distToItem(it, player.x, player.z); if (it.cat.wall) d -= 0.6; if (!actionsOf(it).length) d += 0.35; if (d < bd) { bd = d; best = it; } });
      // 卫生间小，几样洁具挨得近：除了距离，还看人面朝哪一样
      const fa = view === 'first' ? camYaw : player.yaw; fixtures.forEach(f => { let d = Math.hypot(f.x - player.x, f.z - player.z) - f.r + 0.6; if (d < 0.95 && f.tx !== undefined) { const ux = f.tx - player.x, uz = f.tz - player.z, ul = Math.hypot(ux, uz) || 1; d += (1 - (ux * Math.sin(fa) + uz * Math.cos(fa)) / ul) * 0.9; } if (d < bd) { bd = d; best = f; } });
    }
    near = best;
    const el = $('prompt'); let text = '', alt = '';
    if (placing) text = '';
    else if (player.state !== 'walk') { text = (player.useFx && player.useFx.exitLabel) || '起身'; if (player.state === 'sit' && player.tv && player.tv.g.parent) alt = player.tv.tvOn ? '换台' : '打开电视'; }
    else if (best) { if (best.act) { text = best.label(); if (best.alt) alt = best.altLabel(); } else { const a = actionsOf(best)[0]; text = (a ? a.label : '查看') + '<small>　' + best.cat.name + '</small>'; } }
    el.classList.toggle('on', !!text); if (text && $('promptText').dataset.src !== text) { $('promptText').dataset.src = text; $('promptText').innerHTML = text; }
    const e2 = $('prompt2'); if (e2) { if (alt && $('promptText2').dataset.src !== alt) { $('promptText2').dataset.src = alt; $('promptText2').innerHTML = alt; } e2.classList.toggle('on', !!alt && !!text); }
  }
  function secondary() { if (placing) return; if (player.state === 'sit' && player.tv) { const it = player.tv; if (!it.tvOn) doAction(it, 'tv'); else tvChannel(tvCh + 1); accReset(); return; } if (player.state === 'walk' && near && near.alt) near.alt(); }
  function primary() {
    if (placing) return; if (player.state !== 'walk') return standUp(); if (!near) return;
    if (near.act) return near.act(); const a = actionsOf(near)[0]; if (a) doAction(near, a.k); else select(near);
  }
  $('prompt').addEventListener('click', primary); if ($('prompt2')) $('prompt2').addEventListener('click', secondary);

  // ---------- 选中与高亮 ----------
  const ring = new T.LineLoop(new T.BufferGeometry().setFromPoints([[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]].map(p => new T.Vector3(p[0], 0, p[1]))), new T.LineBasicMaterial({ color: 0xd6b98c, depthTest: false, transparent: true })); ring.renderOrder = 9; ring.visible = false; scene.add(ring);
  const marker = new T.Mesh(new T.RingGeometry(0.12, 0.17, 32), new T.MeshBasicMaterial({ color: 0xffe2ad, transparent: true, opacity: 0.9, depthTest: false })); marker.rotation.x = -PI / 2; marker.renderOrder = 9; marker.visible = false; scene.add(marker);
  function updateRing() {
    const it = placing ? placing.it : selected || (near && !near.act && orbit() ? near : null);
    if (!it || !it.g.parent || (composer && outline && orbit() && !placing)) { ring.visible = false; return; }
    ring.visible = true; ring.position.set(it.g.position.x, 0.03, it.g.position.z); ring.rotation.y = it.g.rotation.y; ring.scale.set(it.cat.w + 0.1, 1, it.cat.d + 0.1);
    ring.material.color.setHex(placing ? (onFloor(it.g.position.x, it.g.position.z) ? 0x9fd6a0 : 0xe59a78) : it === selected ? 0xffe2ad : 0xd6b98c); ring.material.opacity = it === selected || placing ? 1 : 0.6;
  }
  function select(it) { selected = it; showItem(it); }

  // ---------- 摆放 ----------
  function startPlace(it, isNew) {
    if (placing) endPlace(false); if (player.on === it) standUp();
    placing = { it, isNew, prev: { x: it.def.x, z: it.def.z, rot: it.def.rot } }; selected = it; $('placeBar').classList.add('on'); closePanel(true);
    $('placeText').textContent = (ptr.touch ? '点地面定位，再点“放在这里”' : '移动鼠标定位，点击放下 · R 旋转 · Esc 取消') + '　' + it.cat.name;
    if (view !== 'build') toast('在“装修模式”里可以直接拖动家具');
  }
  function rotatePlace(s) { if (placing) placing.it.g.rotation.y += s * PI / 4; }
  function endPlace(ok) {
    if (!placing) return; const p = placing, it = p.it;
    if (ok && !onFloor(it.g.position.x, it.g.position.z)) { toast('这里在户型外面，放不下'); return; }
    placing = null; $('placeBar').classList.remove('on');
    if (ok) { it.def.x = +it.g.position.x.toFixed(3); it.def.z = +it.g.position.z.toFixed(3); it.def.rot = +it.g.rotation.y.toFixed(4); save(); select(it); }
    else if (p.isNew) removeItem(it); else { it.g.position.set(p.prev.x, 0, p.prev.z); it.g.rotation.y = p.prev.rot; }
    collide();
  }
  $('placeBar').addEventListener('click', e => { const a = e.target.dataset && e.target.dataset.act; if (a === 'rotl') rotatePlace(1); else if (a === 'rotr') rotatePlace(-1); else if (a === 'ok') endPlace(true); else if (a === 'cancel') endPlace(false); });
  let toastT = 0; function toast(t) { const el = $('toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 2600); }

  // ---------- 面板 ----------
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
  const refSrc = k => 'ref/' + k + '.jpg';
  // 卡片上的图统一用照片（可替换产品的实物照，或方案效果图）；只有没有照片的小配件才画 3D 缩略图
  const pic = k => (CAT[k] && CAT[k].ref ? refSrc(CAT[k].ref) : thumb(k));
  function openPanel(mode) { panelMode = mode; $('panel').classList.add('open'); if (mode === 'picks') showPicks(); else if (mode === 'lib') showLib(); else if (mode === 'list') showList(); }
  function closePanel(keepSel) { panelMode = null; $('panel').classList.remove('open'); if (!keepSel) selected = null; }
  $('panelClose').addEventListener('click', () => closePanel());
  if ($('btnPicks')) $('btnPicks').addEventListener('click', () => panelMode === 'picks' ? closePanel() : openPanel('picks'));
  if ($('btnLib')) $('btnLib').addEventListener('click', () => dockOn ? closeDock() : openDock());
  $('btnList').addEventListener('click', () => panelMode === 'list' ? closePanel() : openPanel('list'));
  function slotItem(k) { return items.find(i => i.def.slot === k); }
  function swapSlot(k, type) {
    const s = unit.slots[k], cur = slotItem(k); let def;
    if (cur) { if (cur.def.type === type && !custom(cur.def)) return cur; const p0 = slotPos(s, cur.def.base || cur.def.type), p1 = slotPos(s, type), home = Math.abs(cur.def.x - p0[0]) + Math.abs(cur.def.z - p0[1]) < 0.01; // 没被挪动过的，换款时落到新款自己的摆位
      def = { type, x: home ? p1[0] : cur.def.x, z: home ? p1[1] : cur.def.z, rot: cur.def.rot, slot: k }; removeItem(cur); }
    else { const p = slotPos(s, type); def = { type, x: p[0], z: p[1], rot: p[2], slot: k }; }
    const it = addItem(def); save(); syncScheme(); collide(); return it;
  }
  function replaceItem(it, type) { const def = { type, x: it.def.x, z: it.def.z, rot: it.def.rot }; if (it.def.slot) def.slot = it.def.slot; removeItem(it); const n = addItem(def); save(); syncScheme(); collide(); return n; }
  function syncScheme() {
    const ks = Object.keys(unit.slots), idx = ks.map(k => { const it = slotItem(k); return it ? unit.slots[k].options.indexOf(it.def.base || it.def.type) : -1; });
    const maxO = Math.max.apply(null, ks.map(k => unit.slots[k].options.length));
    document.querySelectorAll('#schemeBtns button').forEach(b => { const n = +b.dataset.scheme; b.style.display = n < maxO ? '' : 'none'; b.setAttribute('aria-pressed', ks.every((k, i) => idx[i] === Math.min(n, unit.slots[k].options.length - 1))); });
  }
  function showPicks() {
    $('panelTitle').textContent = unit.label + ' 选款'; const body = $('panelBody'); body.innerHTML = ''; selected = null;
    body.appendChild(el('p', 'note', unit.note + ' 每个位置点一下就换款，位置和朝向保留。'));
    Object.keys(unit.slots).forEach(k => {
      const s = unit.slots[k], box = el('div', 'slot'), cur = slotItem(k); box.appendChild(el('h3', '', s.label + (s.options.length < 2 ? '（目前只有 1 款）' : '')));
      const row = el('div', 'opts');
      s.options.forEach((t, i) => {
        const c = CAT[t], b = el('button', 'card'); b.setAttribute('aria-pressed', !!cur && cur.def.type === t);
        b.innerHTML = `<img src="${refSrc(c.ref)}" alt="${c.name}效果图" loading="lazy"><span><em>第 ${i + 1} 款</em><br>${c.name}<small>${c.size}</small></span>`;
        b.addEventListener('click', () => { swapSlot(k, t); showPicks(); }); row.appendChild(b);
      });
      box.appendChild(row); body.appendChild(box);
    });
    const acts = el('div', 'acts'), r = el('button', 'btn warn', '恢复默认摆位'); r.addEventListener('click', () => { store.del(unit.key); buildUnit(unit.key, true); toast('已恢复方案一的默认摆位'); }); acts.appendChild(r); body.appendChild(acts);
  }
  const thumbC = {}, rigs = {};
  function thumb(k, big) { // big：核对家具用的大图
    const ck = big ? k + '@big' : k; if (thumbC[ck]) return thumbC[ck];
    const W = big ? 720 : 240, H = big ? 540 : 180; let rig = rigs[W];
    if (!rig) {
      const rt = new T.WebGLRenderTarget(W, H); rt.texture.encoding = T.sRGBEncoding;
      const sc = new T.Scene(); sc.environment = env0; sc.background = lin(0xf1e9dd).multiplyScalar(2.1);
      sc.add(new T.HemisphereLight(0xffffff, lin(0xb9a890), 0.32)); const dl = new T.DirectionalLight(0xfff0dc, 0.95); dl.position.set(2.5, 3.2, 3); sc.add(dl);
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
      rig = rigs[W] = { rt, sc, cam: new T.PerspectiveCamera(32, W / H, 0.05, 50), buf: new Uint8Array(W * H * 4), cv, g, id: g.createImageData(W, H), bx: new T.Box3(), ce: new T.Vector3(), sz: new T.Vector3() };
    }
    const r = rig, o = CAT[k].build(); r.sc.add(o); r.bx.setFromObject(o); r.bx.getCenter(r.ce); r.bx.getSize(r.sz); const rad = Math.max(r.sz.x, r.sz.y, r.sz.z) * 0.5 + 0.1;
    r.cam.position.set(r.ce.x + rad * 1.7, r.ce.y + rad * 1.5 + 0.2, r.ce.z + rad * 2.6); r.cam.lookAt(r.ce);
    const bx = BK.on ? BK.uniforms.uBk.value.x : 0, bw = BK.ok ? BK.uniforms.uBxP.value.w : 0, xp = renderer.toneMappingExposure; if (BK.ok) { BK.uniforms.uBk.value.x = 0; BK.uniforms.uBxP.value.w = 0; BK.uniforms.uRfl.value.x = 0; renderer.toneMappingExposure = 0.92; } // 缩略图用自己的摄影棚光，不吃房间的烘焙光
    renderer.setRenderTarget(r.rt); renderer.render(r.sc, r.cam); if (BK.ok) { BK.uniforms.uBk.value.x = bx; BK.uniforms.uBxP.value.w = bw; renderer.toneMappingExposure = xp; } renderer.readRenderTargetPixels(r.rt, 0, 0, W, H, r.buf); renderer.setRenderTarget(null);
    for (let y = 0; y < H; y++) r.id.data.set(r.buf.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4);
    r.g.putImageData(r.id, 0, 0); r.sc.remove(o); return (thumbC[ck] = r.cv.toDataURL('image/jpeg', big ? 0.9 : 0.84));
  }
  // ---------- 底部家具目录：选中房间里的家具就原位替换，没选中就新增摆放 ----------
  const CATS = ['沙发', '茶几', '电视柜', '餐桌椅', '书桌椅', '床', '玄关台', '单椅与配件']; let dockCat = '沙发', dockSel = null, dockOn = false;
  function openDock(cat) { if (cat && CATS.indexOf(cat) >= 0) dockCat = cat; dockOn = true; document.body.classList.add('dock'); $('dock').classList.add('on'); if (panelMode === 'lib') closePanel(true); renderDock(); }
  function closeDock() { dockOn = false; document.body.classList.remove('dock'); $('dock').classList.remove('on'); }
  function renderDock() {
    dockSel = selected; const tgt = selected && !selected.cat.fixed && selected.cat.cat === dockCat && items.indexOf(selected) >= 0 ? selected : null;
    const cats = $('dockCats'); cats.innerHTML = ''; CATS.forEach(c => { const b = el('button', '', c === '单椅与配件' ? '单椅配件' : c); b.setAttribute('aria-pressed', c === dockCat); b.addEventListener('click', () => { dockCat = c; renderDock(); }); cats.appendChild(b); });
    $('dockHint').textContent = tgt ? '点一款，原位替换选中的「' + tgt.cat.name + '」' : '点一款，再点地面摆进房间；先点房间里的家具可以原位替换';
    const row = $('dockRow'); row.innerHTML = '';
    Object.keys(CAT).filter(k => CAT[k].cat === dockCat && !CAT[k].fixed).forEach(k => {
      const c = CAT[k], b = el('button', 'card dk'); b.setAttribute('aria-pressed', !!tgt && tgt.def.type === k);
      b.innerHTML = `<img src="${pic(k)}" alt="${c.name}" loading="lazy"><span>${c.name}<small>${c.swap ? '可替换产品' : c.code ? '业主供货册' : c.ref ? '效果图款' : '配件'}</small></span>`;
      b.addEventListener('click', () => { if (tgt && items.indexOf(tgt) >= 0) { if (tgt.def.type !== k) { selected = replaceItem(tgt, k); toast('已换成 ' + c.name); } renderDock(); } else addFromLib(k); });
      row.appendChild(b);
    });
    row.scrollLeft = 0;
  }
  $('dockClose').addEventListener('click', closeDock);
  function showLib() {
    $('panelTitle').textContent = '家具库'; const body = $('panelBody'); body.innerHTML = ''; selected = null; const th = new Proxy({}, { get: (t, k) => pic(k) });
    body.appendChild(el('p', 'note', '点一件家具，再在地面上选位置放下。你选的效果图款和业主供货册里的款都在这里，可以混搭。'));
    const groups = {}; Object.keys(CAT).forEach(k => { const c = CAT[k]; if (c.fixed) return; (groups[c.cat] = groups[c.cat] || []).push(c); });
    Object.keys(groups).forEach(gn => {
      const box = el('div', 'group'); box.appendChild(el('h3', '', gn)); const row = el('div', 'opts');
      groups[gn].forEach(c => { const b = el('button', 'card'); b.innerHTML = `<img src="${th[c.id]}" alt="${c.name}"><span>${c.code ? '<em>业主供货册</em><br>' : ''}${c.name}<small>${c.size}</small></span>`; b.addEventListener('click', () => addFromLib(c.id)); row.appendChild(b); });
      box.appendChild(row); body.appendChild(box);
    });
  }
  function addFromLib(type) {
    const f = [player.x + Math.sin(player.yaw) * 1.4, player.z + Math.cos(player.yaw) * 1.4], it = addItem({ type, x: f[0], z: f[1], rot: player.yaw + PI });
    startPlace(it, true);
  }
  function listRows() { const m = {}; items.forEach(it => { if (it.cat.fixed || (placing && placing.it === it)) return; const note = custNote(it.def), k = it.def.type + '|' + note; (m[k] = m[k] || { c: it.cat, n: 0, k: it.def.type, note: note }).n++; }); return Object.keys(m).map(k => m[k]).sort((a, b) => a.c.cat.localeCompare(b.c.cat, 'zh')); }
  function listText() { return [HBT_T('哈布图尔塔 ' + unit.label + ' 软装选配清单')].concat(listRows().map(r => [HBT_T(r.c.cat), HBT_T(r.c.name), HBT_T(r.c.size), '× ' + r.n].concat(r.note ? [HBT_T(r.note)] : []).join(' | '))).join('\n'); }
  function showList() {
    $('panelTitle').textContent = unit.label + ' 选配清单'; const body = $('panelBody'); body.innerHTML = ''; selected = null; const rows = listRows();
    body.appendChild(el('p', 'note', unit.sub + '。下面是现在摆在房间里的全部家具，共 ' + rows.reduce((a, r) => a + r.n, 0) + ' 件（套）。'));
    const ul = el('div'); ul.style.cssText = 'display:flex;flex-direction:column;gap:8px';
    rows.forEach(r => { const li = el('div', 'card'); li.style.cssText = 'flex-direction:row;align-items:stretch;gap:0'; let src = ''; try { src = pic(r.k); } catch (err) { }
      li.innerHTML = (src ? `<img src="${src}" alt="${r.c.name}" style="width:104px;flex:0 0 104px;aspect-ratio:4/3;object-fit:cover">` : '') + `<div style="flex:1;min-width:0;padding:8px 10px;display:flex;flex-direction:column;justify-content:center;gap:3px"><div style="display:flex;justify-content:space-between;gap:10px"><b style="font-weight:500">${r.c.name}</b><span style="color:var(--accent);white-space:nowrap">× ${r.n}</span></div><small style="color:var(--mute)">${r.c.cat}　${r.c.size}</small>${r.note ? `<small style="color:var(--accent)">${r.note}</small>` : ''}</div>`; ul.appendChild(li); });
    body.appendChild(ul);
    const acts = el('div', 'acts'), cp = el('button', 'btn solid', '复制清单'), ta = el('textarea'); ta.id = 'listText'; ta.readOnly = true; ta.value = listText(); ta.style.cssText = 'width:100%;min-height:120px;background:rgba(26,24,22,.05);color:var(--paper);border:1px solid var(--line);border-radius:8px;padding:8px;font:12px/1.5 var(--body);display:none';
    cp.addEventListener('click', () => { const done = () => toast('清单已复制，可以粘贴给客户或供应商'), fb = () => { ta.style.display = 'block'; ta.focus(); ta.select(); toast('没能自动复制，请手动复制下面的文字'); }; try { navigator.clipboard.writeText(ta.value).then(done, fb); } catch (e) { fb(); } });
    acts.appendChild(cp); body.appendChild(acts); body.appendChild(ta);
  }
  const thumbQ = []; let thumbBusy = false;
  function thumbLater(k, im, fn) { // 缩略图一张张排着画，面板先出来，不卡；fn 给了就用它出图
    if (!fn && thumbC[k]) { im.src = thumbC[k]; return; } thumbQ.push([k, im, fn]); if (thumbBusy) return; thumbBusy = true;
    const pump = () => { const q = thumbQ.shift(); if (!q) { thumbBusy = false; return; } try { q[1].src = q[2] ? q[2]() : thumb(q[0]); } catch (e) { } setTimeout(pump, 30); }; setTimeout(pump, 60);
  }
  // 面料小样：一只包着这种面料的圆球，让人按样子挑，不用看懂“雪尼尔”“竹节麻”这些名字
  const fabC = {};
  function fabThumb(fab, hex) { const k = fab + ':' + hex; if (fabC[k]) return fabC[k]; const key = '__fab'; CAT[key] = { build: () => { const g = new T.Group(), geo = new T.SphereGeometry(0.3, 48, 32), uv = geo.attributes.uv, k = fab === 'hound' ? 0.125 : fab === 'stripe' ? 0.3 : 0.5; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * k * 2, uv.getY(i) * k); const m = new T.Mesh(geo, FIN.make('soft', fab, hex)); m.position.y = 0.3; g.add(m); return g; } }; delete thumbC[key]; let u = ''; try { u = thumb(key); } finally { delete CAT[key]; delete thumbC[key]; } return (fabC[k] = u); }
  let custTab = '款式';
  function custUI(it, d) {
    if (it.cat.fixed) return;
    const base = CAT[it.def.base || it.def.type], F = it.fin || {}, def = it.def;
    const now = []; // 面板顶上那一行“现在选的是什么”：[面料名, 颜色名, 色值]，或 [说明]
    const grp = title => { const box = el('div', 'group'); box.dataset.t = title; box.appendChild(el('h3', '', title)); d.appendChild(box); return box; };
    const redo = () => { finApply(it); save(); shKick(20); showItem(it); };
    const chips = (box, list, cur, pick) => { const row = el('div', 'chips'); list.forEach(x => { const b = el('button', 'chip', x[1]); b.setAttribute('aria-pressed', x[0] === cur); b.addEventListener('click', () => { pick(x[0]); redo(); }); row.appendChild(b); }); box.appendChild(row); };
    if (F.top) { const box = grp('桌面'); box.appendChild(el('p', 'note', '晶微石台面，洞石纹和奢石纹各三种。')); chips(box, FIN.tops, def.top || '', v => { def.top = v; }); }
    if (F.soft && (base.cat === '沙发' || base.cat === '床')) {
      const m0 = F.soft.m0, curFab = def.fab || FIN.fabOf(m0), curCol = def.col !== undefined ? def.col : m0.userData.hex, pal = FIN.palette(curFab);
      const near = (list, c) => { let b = list[0][0], bd = 1e9; if (typeof c !== 'number') return b; list.forEach(x => { const q = Math.pow((x[0] >> 16) - (c >> 16), 2) + Math.pow(((x[0] >> 8) & 255) - ((c >> 8) & 255), 2) + Math.pow((x[0] & 255) - (c & 255), 2); if (q < bd) { bd = q; b = x[0]; } }); return b; };
      { const fn = FIN.fabrics.find(x => x[0] === curFab), cc = pal.find(x => x[0] === curCol) || pal.find(x => x[0] === near(pal, curCol)); if (fn && cc) now.push([fn[1], cc[1], typeof curCol === 'number' ? curCol : cc[0]]); }
      const fb = grp('面料'), fr = el('div', 'opts opts3'); fb.appendChild(el('p', 'note', '九类面料价格相同。选好面料，再到“颜色”页选颜色。'));
      FIN.fabrics.forEach(x => { const b = el('button', 'card'), im = document.createElement('img'), c = near(FIN.palette(x[0]), curCol); im.alt = ''; b.appendChild(im); b.appendChild(el('span', '', x[1])); b.setAttribute('aria-pressed', x[0] === curFab);
        if (fabC[x[0] + ':' + c]) im.src = fabC[x[0] + ':' + c]; else thumbLater('', im, () => fabThumb(x[0], c));
        b.addEventListener('click', () => { def.fab = x[0]; def.col = c; custTab = '颜色'; redo(); }); fr.appendChild(b); });
      fb.appendChild(fr);
      const box = grp('颜色'), row = el('div', 'chips'), hit = pal.find(x => x[0] === curCol); box.appendChild(el('p', 'note', '屏幕上的颜色仅供参考，以现场实物样本为准。'));
      pal.forEach(x => { const b = el('button', 'sw'); b.style.background = '#' + ('00000' + x[0].toString(16)).slice(-6); b.setAttribute('aria-label', x[1]); b.setAttribute('title', x[1]); b.setAttribute('aria-pressed', x[0] === curCol); b.addEventListener('click', () => { def.col = x[0]; redo(); }); row.appendChild(b); });
      box.appendChild(row); if (hit) box.appendChild(el('small', 'swn', hit[1]));
    }
    if (F.wood) chips(grp('木色'), FIN.woods, def.wood || FIN.woodOf(F.wood.m0), v => { def.wood = v; });
    if (F.stone) chips(grp('石材'), FIN.stones, def.stone || FIN.stoneOf(F.stone.m0), v => { def.stone = v; });
    if (STYLE_CATS.indexOf(base.cat) >= 0) {
      let ks = Object.keys(CAT).filter(k => CAT[k].cat === base.cat && !CAT[k].fixed && !/^out-/.test(k));
      // 有业主给的可替换产品时，只列这些（带实物照片），最前面留一张方案原款；没有的品类照旧列同类家具
      { const sw = ks.filter(k => CAT[k].swap), b0 = def.base || def.type; if (sw.length) ks = (CAT[b0] && !CAT[b0].swap ? [b0] : []).concat(sw); }
      if (ks.length > 1) {
        const box = grp('款式'), row = el('div', 'opts');
        ks.forEach(k => { const c = CAT[k], b = el('button', 'card'), im = el('img'); b.setAttribute('aria-pressed', k === def.type); im.alt = ''; b.appendChild(im); b.appendChild(el('span', '', c.name)); if (c.ref) { im.src = refSrc(c.ref); im.loading = 'lazy'; const z = el('span', 'zoom', '⤢'); z.setAttribute('data-noi18n', ''); z.addEventListener('click', e => { e.stopPropagation(); $('lightbox').firstElementChild.src = im.src; $('lightbox').classList.add('on'); }); b.appendChild(z); } else thumbLater(k, im); b.addEventListener('click', () => { if (k !== def.type) select(restyle(it, k)); }); row.appendChild(b); });
        box.appendChild(row);
      }
    }
    if (base.cat === '餐桌椅') { // 餐椅：报价清单里的 5 款，带实物照片
      const box = grp('餐椅'), row = el('div', 'opts');
      CHAIRS.forEach(x => { const b = el('button', 'card'), im = document.createElement('img'); im.alt = ''; im.loading = 'lazy'; im.src = refSrc('sw-chair' + x[0]); b.appendChild(im); b.appendChild(el('span', '', x[1])); b.setAttribute('aria-pressed', def.chair === x[0]); { const z = el('span', 'zoom', '⤢'); z.addEventListener('click', e => { e.stopPropagation(); $('lightbox').firstElementChild.src = im.src; $('lightbox').classList.add('on'); }); b.appendChild(z); }
        b.addEventListener('click', () => { if (def.chair === x[0]) return; const dd = Object.assign({}, def, { chair: x[0] }); removeItem(it); const n = addItem(dd); save(); syncScheme(); collide(); shKick(30); select(n); }); row.appendChild(b); });
      box.appendChild(row);
    }
    if (base.cat === '餐桌椅') { if (def.top) { const t = FIN.tops.find(x => x[0] === def.top); if (t) now.push(['桌面' + t[1]]); } if (def.chair) { const c = CHAIRS.find(x => x[0] === def.chair); if (c) now.push([c[1]]); } }
    if (now.length) { const line = el('div', 'now'); now.forEach((x, i) => { if (i) line.appendChild(document.createTextNode(' · ')); if (x.length > 1) { const dot = el('i'); dot.style.background = '#' + ('00000' + x[2].toString(16)).slice(-6); line.appendChild(dot); line.appendChild(el('span', '', x[0])); line.appendChild(document.createTextNode(' · ')); line.appendChild(el('span', '', x[1])); } else line.appendChild(el('span', '', x[0])); }); const mt = d.querySelector('.meta'); if (mt && mt.nextSibling) d.insertBefore(line, mt.nextSibling); else d.appendChild(line); }
    // 一次只看一步：款式、面料、颜色各占一页，上面一排页签
    { const gs = [].slice.call(d.children).filter(x => x.classList && x.classList.contains('group'));
      if (gs.length > 1) {
        const ord = ['款式', '桌面', '餐椅', '面料', '颜色', '木色', '石材'], bar = el('div', 'tabs'); gs.sort((a, b) => ord.indexOf(a.dataset.t) - ord.indexOf(b.dataset.t));
        if (!gs.some(g => g.dataset.t === custTab)) custTab = gs[0].dataset.t;
        gs.forEach(g => d.removeChild(g)); d.appendChild(bar);
        gs.forEach((g, i) => { const b = el('button', 'tab'); b.appendChild(el('i', '', String(i + 1))); b.appendChild(el('span', '', g.dataset.t)); b.setAttribute('aria-pressed', g.dataset.t === custTab); g.style.display = g.dataset.t === custTab ? '' : 'none'; if (g.firstElementChild && g.firstElementChild.tagName === 'H3') g.firstElementChild.style.display = 'none';
          b.addEventListener('click', () => { custTab = g.dataset.t; gs.forEach(x => { x.style.display = x === g ? '' : 'none'; }); [].forEach.call(bar.children, x => x.setAttribute('aria-pressed', x === b)); }); bar.appendChild(b); d.appendChild(g); });
      } }
    if (custom(def)) { const a = el('div', 'acts'), b = el('button', 'btn', '恢复原款原色'); b.addEventListener('click', () => { const dd = { type: def.base || def.type, x: def.x, z: def.z, rot: def.rot }; if (def.slot) dd.slot = def.slot; removeItem(it); const n = addItem(dd); save(); syncScheme(); collide(); shKick(30); select(n); }); a.appendChild(b); d.appendChild(a); }
  }
  function showItem(it) {
    panelMode = 'item'; $('panel').classList.add('open'); $('panelTitle').textContent = it.cat.cat === '固定' ? '固定件' : it.cat.cat; const body = $('panelBody'); body.innerHTML = '';
    const d = el('div', 'detail'); d.style.cssText = 'display:flex;flex-direction:column;gap:10px';
    // 能换款换面料的家具，面板只留名字和尺寸，下面直接是页签；说明文字和大图省掉，款式卡片上就有照片
    const cz = !it.cat.fixed && STYLE_CATS.indexOf(it.cat.cat) >= 0;
    d.appendChild(el('h3', '', it.cat.name)); d.appendChild(el('div', 'meta', it.cat.size));
    if (!cz) d.appendChild(el('p', '', it.cat.desc));
    if (it.cat.ref && !cz) { const im = el('img'); im.src = refSrc(it.cat.ref); im.alt = it.cat.name + '所在的效果图'; im.addEventListener('click', () => { $('lightbox').firstElementChild.src = im.src; $('lightbox').classList.add('on'); }); d.appendChild(im); if (!it.cat.swap) d.appendChild(el('p', 'note', '你选的效果图，点图放大。')); }
    const a1 = el('div', 'acts');
    actionsOf(it).forEach(a => { const b = el('button', 'btn solid', a.label); b.addEventListener('click', () => doAction(it, a.k)); a1.appendChild(b); });
    if (a1.children.length && !cz) d.appendChild(a1);
    custUI(it, d);
    if (a1.children.length && cz) d.appendChild(a1);
    const s = it.def.slot && unit.slots[it.def.slot];
    if (LIB && s && s.options.length > 1) { const a2 = el('div', 'acts'); s.options.forEach((t, i) => { if (t === it.def.type) return; const b = el('button', 'btn', '换成第 ' + (i + 1) + ' 款：' + CAT[t].name); b.addEventListener('click', () => select(swapSlot(it.def.slot, t))); a2.appendChild(b); }); d.appendChild(a2); }
    if (!it.cat.fixed) {
      const same = LIB ? Object.keys(CAT).filter(k => CAT[k].cat === it.cat.cat && k !== it.def.type && !(s && s.options.indexOf(k) >= 0)) : [];
      if (same.length) {
        const th = new Proxy({}, { get: (t, k) => pic(k) }), box = el('div', 'group'), row = el('div', 'opts'); box.appendChild(el('h3', '', '换成家具库里的同类'));
        same.forEach(k => { const c = CAT[k], b = el('button', 'card'); b.innerHTML = `<img src="${th[k]}" alt="${c.name}"><span>${c.name}<small>${c.size}</small></span>`; b.addEventListener('click', () => select(replaceItem(it, k))); row.appendChild(b); });
        box.appendChild(row); d.appendChild(box);
      }
      const a3 = el('div', 'acts'), mv = el('button', 'btn', '移动'), ro = el('button', 'btn', '转 90°'), rm = el('button', 'btn warn', '移除');
      mv.addEventListener('click', () => startPlace(it, false)); ro.addEventListener('click', () => { it.g.rotation.y += PI / 2; it.def.rot = +it.g.rotation.y.toFixed(4); save(); collide(); });
      rm.addEventListener('click', () => { removeItem(it); save(); syncScheme(); closePanel(); }); a3.appendChild(mv); a3.appendChild(ro); if (LIB) a3.appendChild(rm); d.appendChild(a3);
    }
    body.appendChild(d);
  }
  $('lightbox').addEventListener('click', () => $('lightbox').classList.remove('on'));
  const softOf = t => { const S = window.HBT_SOFT; return S && S.ok && S.forTypes ? S.forTypes(t) : Promise.resolve(); }, goUnit = k => { const S = window.HBT_SOFT; (S && S.ok && S.boot ? S.boot(k) : Promise.resolve()).then(() => { if (k !== unit.key) buildUnit(k); }); };
  $('unitTabs').addEventListener('click', e => { const k = e.target.dataset && e.target.dataset.unit; if (k && k !== unit.key) goUnit(k); });
  $('viewBtns').addEventListener('click', e => { const v = e.target.dataset && e.target.dataset.view; if (v) { if (v === 'follow') camDist = Math.max(camDist, 2.4); setView(v); } });
  $('schemeBtns').addEventListener('click', e => {
    const n = e.target.dataset && e.target.dataset.scheme; if (n === undefined) return; const u0 = unit;
    softOf(Object.keys(unit.slots).map(k => { const o = unit.slots[k].options; return o[Math.min(+n, o.length - 1)]; })).then(() => { if (unit !== u0) return;
    Object.keys(unit.slots).forEach(k => { const o = unit.slots[k].options; swapSlot(k, o[Math.min(+n, o.length - 1)]); });
    if (panelMode === 'picks') showPicks(); else if (panelMode === 'item') closePanel(); else if (panelMode === 'list') showList();
    const single = Object.keys(unit.slots).filter(k => unit.slots[k].options.length < 2).map(k => unit.slots[k].label);
    toast('已换成方案' + ['一', '二', '三'][+n] + (single.length && +n ? '；' + single.join('、') + '只有 1 款，保持不变' : '')); });
  });
  window.addEventListener('hashchange', () => { const k = location.hash === '#unit-23' ? 'u23' : 'u18'; if (unit && k !== unit.key) goUnit(k); });

  // ---------- 主循环 ----------
  // ---------- 后期：环境光遮蔽、选中描边、抗锯齿（只在俯瞰视角开启；脚本没加载到就退回普通渲染）----------
  // ---------- 成片调色：锐化、对比曲线、高光偏暖暗部偏冷、暗角、细颗粒。放在所有后期的最后一步 ----------
  const GradeShader = {
    uniforms: { tDiffuse: { value: null }, res: { value: new T.Vector2(1, 1) }, time: { value: 0 }, sharp: { value: 0.38 }, wb: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: [
      'uniform sampler2D tDiffuse; uniform vec2 res; uniform float time; uniform float sharp; uniform float wb; varying vec2 vUv;',
      'float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }',
      'void main() {',
      '  vec2 px = 1.0 / res; vec4 c = texture2D(tDiffuse, vUv);',
      '  vec3 n = (texture2D(tDiffuse, vUv + vec2(px.x, 0.0)).rgb + texture2D(tDiffuse, vUv - vec2(px.x, 0.0)).rgb + texture2D(tDiffuse, vUv + vec2(0.0, px.y)).rgb + texture2D(tDiffuse, vUv - vec2(0.0, px.y)).rgb) * 0.25;',
      '  vec3 col = clamp(c.rgb + (c.rgb - n) * sharp, 0.0, 1.0);',
      '  col = mix(col, col * col * (3.0 - 2.0 * col), ' + (BK.ok ? '0.42' : '0.26') + ');',
      '  float l = dot(col, vec3(0.2126, 0.7152, 0.0722));',
      '  col += mix(vec3(0.012, 0.005, -0.010), vec3(-0.016, 0.006, 0.026), wb) * smoothstep(0.5, 1.0, l) + vec3(-0.006, 0.0, 0.010) * (1.0 - smoothstep(0.0, 0.4, l));',
      '  col = mix(vec3(l), col, ' + (BK.ok ? '0.92' : '1.05') + ');',
      '  col *= ' + (BK.ok ? 'mix(vec3(1.0), vec3(0.985, 1.003, 1.026), wb)' : 'vec3(1.02, 0.995, 0.978)') + ';',
      '  vec2 d = vUv - 0.5; col *= mix(0.93, 1.0, smoothstep(0.80, 0.18, dot(d, d) * 1.9));',
      '  col += (h(vUv * res + time * 61.0) - 0.5) * 0.014;',
      '  gl_FragColor = vec4(col, c.a);',
      '}'].join('\n')
  };
  const cl01 = v => Math.max(0, Math.min(1, v));
  const grades = [], mkGrade = () => { const g = new T.ShaderPass(GradeShader); grades.push(g); return g; };
  // 环境光遮蔽那一遍用的是覆盖材质：玻璃、天花、带蒙皮的人物不参与
  const aoWrap = s => { const ro = s.renderOverride.bind(s); s.renderOverride = function (a, b, c, d, e) { const vis = noAO.map(m => m.visible), am = avatar.mesh, av = am && am.visible; noAO.forEach(m => { m.visible = false; }); if (am) am.visible = false; labelG.visible = false; ro(a, b, c, d, e); noAO.forEach((m, i) => { m.visible = vis[i]; }); if (am) am.visible = av; labelG.visible = view === 'build'; }; };
  // 接触阴影：书压在桌面上、花瓶底、椅脚、靠垫缝这些几厘米内的暗部。烘焙的光照网格有 5～7 厘米，细处由这一遍补上
  const ACU = BK.ok ? BK.uniforms.uAcc : { value: 0 };
  const contactAO = (p, far) => { const m = p.ssaoMaterial, s = m.fragmentShader, i = s.indexOf('void main()'); if (i < 0) return;
    m.uniforms.uAcc = ACU; m.fragmentShader = s.slice(0, i) + `float ign(vec2 q) { return fract(52.9829189 * fract(dot(q, vec2(0.06711056, 0.00583715)))); } uniform float uAcc;
void main() {
  float dp = getDepth(vUv); if (dp > 0.99999) { gl_FragColor = vec4(1.0); return; }
  float z = getViewZ(dp); if (z < -14.0) { gl_FragColor = vec4(1.0); return; }
  vec3 P = getViewPosition(vUv, dp, z), N = normalize(getViewNormal(vUv)); float fw = 1.0 - smoothstep(9.0, 14.0, -z);
  { vec2 px = 1.5 / resolution; vec3 a1 = normalize(getViewNormal(vUv + vec2(px.x, 0.0))), a2 = normalize(getViewNormal(vUv - vec2(px.x, 0.0))); if (dot(a1, a2) > 0.97 && dot(N, a1) < 0.9) N = a1; a1 = normalize(getViewNormal(vUv + vec2(0.0, px.y))); a2 = normalize(getViewNormal(vUv - vec2(0.0, px.y))); if (dot(a1, a2) > 0.97 && dot(N, a1) < 0.9) N = a1; } // 两块墙接缝处露出的半毫米侧边不算
  vec2 pr = vec2(cameraProjectionMatrix[0][0], cameraProjectionMatrix[1][1]) * 0.5 / -z; float a0 = (ign(gl_FragCoord.xy) + uAcc) * 6.2831853, sA = 0.0, sB = 0.0;
  for (int i = 0; i < 14; i++) { float f = (float(i) + 0.5) / 14.0, r = 0.004 + 0.24 * f * f, a = a0 + float(i) * 2.3999632; vec2 u = vUv + vec2(cos(a), sin(a)) * r * pr; if (u.x < 0.0 || u.y < 0.0 || u.x > 1.0 || u.y > 1.0) continue;
    float d2 = getDepth(u); vec3 v = getViewPosition(u, d2, getViewZ(d2)) - P; float vv = dot(v, v), vn = dot(v, N) - 0.0016 * -z, l = sqrt(vv) + 1e-4;
    float k = max(vn / l, 0.0); sA += k * max(1.0 - vv / 0.0049, 0.0); sB += k * max(1.0 - vv / 0.0625, 0.0); }
  float o = clamp(sA / 14.0 * 1.7 + sB / 14.0 * 0.75, 0.0, 0.85); gl_FragColor = vec4(vec3(1.0 - o * fw), 1.0);
}`; if (far) m.fragmentShader = m.fragmentShader.replace('z < -14.0', 'z < -80.0').replace('smoothstep(9.0, 14.0, -z)', 'smoothstep(50.0, 80.0, -z)').replace('0.004 + 0.24 * f * f', '0.02 + 0.8 * f * f').replace('vv / 0.0049', 'vv / 0.09').replace('vv / 0.0625', 'vv / 0.70'); m.needsUpdate = true; };
  let composer = null, ssao = null, outline = null, fxaa = null;
  (function post() {
    try {
      if (coarse || !T.EffectComposer || !T.SSAOPass || !T.ShaderPass || !T.CopyShader) return;
      composer = new T.EffectComposer(renderer);
      ssao = new T.SSAOPass(scene, camera, 4, 4); ssao.kernelRadius = 0.26; ssao.minDistance = 0.00012; ssao.maxDistance = 0.0016; ssao.beautyRenderTarget.texture.encoding = T.sRGBEncoding;
      contactAO(ssao, true); aoWrap(ssao);
      composer.addPass(ssao);
      if (T.OutlinePass) { outline = new T.OutlinePass(new T.Vector2(4, 4), scene, camera); outline.edgeStrength = 3.2; outline.edgeGlow = 0.35; outline.edgeThickness = 1.4; outline.pulsePeriod = 0; outline.visibleEdgeColor.set(0xfff2d6); outline.hiddenEdgeColor.set(0x8a7a62); composer.addPass(outline); }
      if (T.FXAAShader) { fxaa = new T.ShaderPass(T.FXAAShader); composer.addPass(fxaa); }
      composer.addPass(mkGrade());
    } catch (e) { composer = null; }
  })();
  let walkC = null, fxaa2 = null, walkHQ = null, fxaa3 = null, hq = true, shN = 0, shBoost = 90, prDirty = false, hqBeauty = null, hqChk = 0; const perf = { n: 0, t: 0, skip: 120 }, ACC = { n: -1, still: 0, max: 72, a: null, b: null, k: '', m: null, sc: null, cam: null }, accReset = () => { ACC.n = -1; ACC.still = 0; }, shKick = n => { accReset(); shBoost = Math.max(shBoost, n || 30); };
  // 走动视角的画面直接用多重采样渲染（真的抗锯齿，边缘清楚）；以前靠后期抹边，整幅画面会跟着发糊。不支持的浏览器才退回后期抹边
  const msaa = !!(renderer.capabilities.isWebGL2 && T.WebGLMultisampleRenderTarget), smpN = () => (renderer.getPixelRatio() > 1.6 ? 2 : 4);
  const mkRT = (ms, extra) => { const o = Object.assign({ minFilter: T.LinearFilter, magFilter: T.LinearFilter, format: T.RGBAFormat }, extra || {}); const r = ms ? new T.WebGLMultisampleRenderTarget(4, 4, o) : new T.WebGLRenderTarget(4, 4, o); if (ms) r.samples = smpN(); r.texture.encoding = T.sRGBEncoding; return r; };
  (function cine() {
    try {
      if (coarse || !T.EffectComposer || !T.RenderPass || !T.UnrealBloomPass || !T.ShaderPass) return;
      walkC = new T.EffectComposer(renderer, mkRT(msaa)); walkC.addPass(new T.RenderPass(scene, camera));
      walkC.addPass(new T.UnrealBloomPass(new T.Vector2(4, 4), 0.15, 0.55, 0.98));
      if (!msaa && T.FXAAShader) { fxaa2 = new T.ShaderPass(T.FXAAShader); walkC.addPass(fxaa2); }
      walkC.addPass(mkGrade()); renderer.domElement.style.filter = 'none';
      // 高画质：走动视角也加环境光遮蔽，墙角、家具底下、靠垫之间有接触阴影。机器带不动时自动退回上面那条
      if (T.SSAOPass) {
        walkHQ = new T.EffectComposer(renderer, mkRT(false)); const s2 = new T.SSAOPass(scene, camera, 4, 4); s2.kernelRadius = 0.2; s2.minDistance = 0.00012; s2.maxDistance = 0.0014;
        contactAO(s2);
        if (msaa) { const old = s2.beautyRenderTarget, dt = old.depthTexture; old.depthTexture = null; old.dispose(); hqBeauty = s2.beautyRenderTarget = mkRT(true, { depthTexture: dt, depthBuffer: true }); hqChk = 3; }
        s2.beautyRenderTarget.texture.encoding = T.sRGBEncoding; aoWrap(s2);
        // 遮蔽那几张中间图用半幅分辨率算（高分屏）：省下来的显卡时间留给整幅画面的清晰度
        s2.setSize = function (w, h) { const k = renderer.getPixelRatio() >= 1.5 ? 0.5 : 0.75, hw = Math.max(2, Math.round(w * k)), hh = Math.max(2, Math.round(h * k)); this.width = w; this.height = h; this.beautyRenderTarget.setSize(w, h); this.ssaoRenderTarget.setSize(hw, hh); this.normalRenderTarget.setSize(hw, hh); this.blurRenderTarget.setSize(hw, hh); this.ssaoMaterial.uniforms.resolution.value.set(hw, hh); this.ssaoMaterial.uniforms.cameraProjectionMatrix.value.copy(this.camera.projectionMatrix); this.ssaoMaterial.uniforms.cameraInverseProjectionMatrix.value.copy(this.camera.projectionMatrixInverse); this.blurMaterial.uniforms.resolution.value.set(hw, hh); };
        walkHQ.addPass(s2); walkHQ.addPass(new T.UnrealBloomPass(new T.Vector2(4, 4), 0.26, 0.62, 0.95));
        if (!msaa && T.FXAAShader) { fxaa3 = new T.ShaderPass(T.FXAAShader); walkHQ.addPass(fxaa3); } walkHQ.addPass(mkGrade());
      }
      if (msaa) grades.forEach(g => { g.uniforms.sharp.value = 0.2; });
    } catch (e) { walkC = null; walkHQ = null; }
  })();
  const setSmp = () => { if (!msaa) return; const n = smpN(), L = []; if (walkC) L.push(walkC.renderTarget1, walkC.renderTarget2); if (hqBeauty) L.push(hqBeauty); L.forEach(r => { if (r.samples !== n) { r.samples = n; r.dispose(); } }); };
  // ---------- 停下来就越看越细：人一站定，把几十帧（每帧错开不到一个像素、太阳也挪一点点）叠成一张 ----------
  // 叠完以后锯齿、阴影边、倒影和角落暗部里的颗粒全部磨平，然后停止重画，显卡也歇着；一动就立刻回到实时画面
  function accOK() {
    if (!walkHQ || !hq || orbit() || view !== 'first' || TR.on || placing || path || player.moving > 0.01 || drag || !BK.on || probeDirty || shBoost > 0 || tvSeen() || waters.some(w => w.on === undefined ? w.t <= 1.2 : w.on)) return false;
    const c = camera.matrixWorld.elements, s = c.map(v => v.toFixed(5)).join() + camera.fov.toFixed(3) + canvas.width + 'x' + canvas.height + dayV + (ring.visible ? ring.position.x.toFixed(3) + ring.position.z.toFixed(3) + ring.material.opacity + ring.material.color.getHex() : '') + items.length + (marker.visible ? 1 : 0); if (s !== ACC.k) { ACC.k = s; accReset(); return false; } return ++ACC.still > 5;
  }
  const hal = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
  function accInit(W, H) {
    if (!ACC.m) { ACC.m = new T.ShaderMaterial({ uniforms: { a: { value: null }, b: { value: null }, w: { value: 1 }, o: { value: 0 } }, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'uniform sampler2D a, b; uniform float w, o; varying vec2 v; void main() { vec4 c = texture2D(a, v); if (o > 0.5) { float n = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); gl_FragColor = vec4(c.rgb + (n - 0.5) / 255.0, 1.0); } else gl_FragColor = vec4(mix(texture2D(b, v).rgb, c.rgb, w), 1.0); }' }); ACC.m.toneMapped = false; ACC.sc = new T.Scene(); const q = new T.Mesh(new T.PlaneGeometry(2, 2), ACC.m); q.frustumCulled = false; ACC.sc.add(q); ACC.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); }
    if (!ACC.a) { const o = { type: T.FloatType, format: T.RGBAFormat, minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthBuffer: false, stencilBuffer: false }; ACC.a = new T.WebGLRenderTarget(W, H, o); ACC.b = new T.WebGLRenderTarget(W, H, o); }
    if (ACC.a.width !== W || ACC.a.height !== H) { ACC.a.setSize(W, H); ACC.b.setSize(W, H); }
  }
  function accShow() { const oe = renderer.outputEncoding, sh = renderer.shadowMap.autoUpdate; ACC.m.uniforms.a.value = ACC.a.texture; ACC.m.uniforms.o.value = 1; renderer.setRenderTarget(null); renderer.render(ACC.sc, ACC.cam); }
  function accStep() {
    const W = canvas.width, H = canvas.height; accInit(W, H); if (ACC.n < 0) ACC.n = 0;
    if (ACC.n >= ACC.max) { if (++ACC.idle % 30 === 0) accShow(); renderer.shadowMap.needsUpdate = false; return; }
    const i = ACC.n, sp = sun.position.clone(), st = sun.target ? sun.target.position : null; ACC.idle = 0;
    if (i > 0) { camera.setViewOffset(W, H, hal(i, 2) - 0.5, hal(i, 3) - 0.5, W, H); const an = i * 2.3999632, r = Math.sqrt((i % 24 + 0.5) / 24) * 0.0085 * (st ? sp.distanceTo(st) : sp.length()); const d = st ? sp.clone().sub(st).normalize() : sp.clone().normalize(), u = new T.Vector3(-d.z, 0, d.x).normalize(), v = new T.Vector3().crossVectors(d, u); sun.position.addScaledVector(u, Math.cos(an) * r).addScaledVector(v, Math.sin(an) * r); sun.updateMatrixWorld(true); }
    ACU.value = (i * 0.61803399) % 1; renderer.shadowMap.needsUpdate = true;
    try { planar(); walkHQ.renderToScreen = false; walkHQ.render(); } finally { walkHQ.renderToScreen = true; if (i > 0) { camera.clearViewOffset(); sun.position.copy(sp); sun.updateMatrixWorld(true); } ACU.value = 0; }
    const M = ACC.m.uniforms; M.a.value = walkHQ.readBuffer.texture; M.b.value = ACC.a.texture; M.w.value = 1 / (i + 1); M.o.value = 0; renderer.setRenderTarget(ACC.b); renderer.render(ACC.sc, ACC.cam); const t = ACC.a; ACC.a = ACC.b; ACC.b = t; ACC.n++; accShow();
  }
  function render() {
    if (BK.ok && walkHQ) { try { if (ACC.force || accOK()) { grades.forEach(g => { g.uniforms.time.value = (ACC.n % 40) / 40; g.uniforms.wb.value = cl01(dayV * 1.6 - 0.5); }); accStep(); return; } } catch (err) { ACC.max = 0; ACC.force = false; if (window.console) console.warn('acc', err.message); } }
    if (BK.ok) { if (!orbit()) planar(); else BK.uniforms.uRfl.value.x = 0; }
    const tm = (performance.now() % 4000) / 4000; grades.forEach(g => { g.uniforms.time.value = tm; g.uniforms.wb.value = BK.ok ? cl01(dayV * 1.6 - 0.5) : 0; });
    if (walkHQ && hq && !orbit()) { try { const gl = hqChk > 0 ? renderer.getContext() : null; if (gl && hqChk === 3) gl.getError(); walkHQ.render(); if (gl && --hqChk === 0 && gl.getError()) { walkHQ = null; hqBeauty = null; } return; } catch (e) { walkHQ = null; } }
    if (walkC && !orbit()) { try { walkC.render(); return; } catch (e) { walkC = null; } }
    if (composer && orbit()) {
      try { if (outline) { const it = placing ? placing.it : selected; outline.selectedObjects = it && it.g.parent && it.g.visible ? [it.g] : []; outline.enabled = outline.selectedObjects.length > 0; } composer.render(); return; } catch (e) { composer = null; }
    }
    renderer.render(scene, camera);
  }
  function resize() { const w = canvas.clientWidth, h = canvas.clientHeight; if (prDirty || canvas.width !== Math.floor(w * renderer.getPixelRatio()) || canvas.height !== Math.floor(h * renderer.getPixelRatio())) { prDirty = false; setSmp(); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); if (composer) { const pr = renderer.getPixelRatio(); composer.setPixelRatio(pr); composer.setSize(w, h); if (fxaa) fxaa.material.uniforms.resolution.value.set(1 / (w * pr), 1 / (h * pr)); } if (walkC) { const pr = renderer.getPixelRatio(); walkC.setPixelRatio(pr); walkC.setSize(w, h); if (fxaa2) fxaa2.material.uniforms.resolution.value.set(1 / (w * pr), 1 / (h * pr)); } if (walkHQ) { const pr = renderer.getPixelRatio(); walkHQ.setPixelRatio(pr); walkHQ.setSize(w, h); if (fxaa3) fxaa3.material.uniforms.resolution.value.set(1 / (w * pr), 1 / (h * pr)); } grades.forEach(g => { g.uniforms.res.value.set(w * renderer.getPixelRatio(), h * renderer.getPixelRatio()); }); } }
  let last = performance.now();
  // ---------- 左下角的小户型图：人走到哪、看向哪，哪里就亮 ----------
  const MINI = { c: $('miniC'), base: document.createElement('canvas'), key: '', n: 0, room: '' };
  function miniBase() {
    const u = unit, fl = u.floors, pad = 0.35; let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
    fl.forEach(f => { x0 = Math.min(x0, f[0]); z0 = Math.min(z0, f[1]); x1 = Math.max(x1, f[2]); z1 = Math.max(z1, f[3]); });
    (u.polys || []).forEach(p => p.pts.forEach(q => { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); z0 = Math.min(z0, q[1]); z1 = Math.max(z1, q[1]); }));
    if (u.balcony) { x0 = Math.min(x0, u.balcony.cx - u.balcony.rx); x1 = Math.max(x1, u.balcony.cx + u.balcony.rx); z1 = Math.max(z1, u.balcony.z + u.balcony.rz); }
    x0 -= pad; z0 -= pad; x1 += pad; z1 += pad;
    const dpr = Math.min(2, window.devicePixelRatio || 1), cw = MINI.c.clientWidth || 190, s = cw * dpr / (x1 - x0), W = Math.round(cw * dpr), H = Math.round((z1 - z0) * s);
    [MINI.c, MINI.base].forEach(c => { c.width = W; c.height = H; }); MINI.c.style.height = (H / dpr) + 'px'; Object.assign(MINI, { x0, z0, s, dpr });
    const g = MINI.base.getContext('2d'), X = x => (x - x0) * s, Z = z => (z - z0) * s, R = (a, col) => { g.fillStyle = col; g.fillRect(X(a[0]), Z(a[1]), (a[2] - a[0]) * s, (a[3] - a[1]) * s); };
    g.clearRect(0, 0, W, H);
    fl.forEach(f => R(f, f[4] === 'deck' ? '#cdbb9d' : f[4] === 'wood' ? '#e2cfb1' : f[4] === 'bathf' ? '#e6e3dc' : '#f4ecdf'));
    (u.polys || []).forEach(p => { g.fillStyle = p.mat === 'deck' ? '#cdbb9d' : '#e2cfb1'; g.beginPath(); p.pts.forEach((q, i) => i ? g.lineTo(X(q[0]), Z(q[1])) : g.moveTo(X(q[0]), Z(q[1]))); g.closePath(); g.fill(); });
    if (u.balcony) { g.fillStyle = '#cdbb9d'; g.beginPath(); g.ellipse(X(u.balcony.cx), Z(u.balcony.z), u.balcony.rx * s, u.balcony.rz * s, 0, 0, PI); g.fill(); }
    items.forEach(it => { if (!it.g.parent || !it.cat.w) return; const rug = /地毯/.test(it.cat.name); g.save(); g.translate(X(it.g.position.x), Z(it.g.position.z)); g.rotate(-it.g.rotation.y); const w = it.cat.w * s, d = it.cat.d * s;
      g.fillStyle = rug ? 'rgba(190,160,120,.28)' : '#d9c3a0'; g.strokeStyle = 'rgba(90,66,44,.75)'; g.lineWidth = dpr * 0.8; g.beginPath(); if (g.roundRect) g.roundRect(-w / 2, -d / 2, w, d, Math.min(w, d) * 0.18); else g.rect(-w / 2, -d / 2, w, d); g.fill(); if (!rug) g.stroke(); g.restore(); });
    (u.solids || []).forEach(o => { const p = o[4] || {}; if (p.y0 > 0.5) return; if (p.h && p.h < 2) R(o, p.fx || p.mat === 'appl' ? '#b9ad9c' : '#c9bca6'); });
    (u.solids || []).forEach(o => { const p = o[4] || {}; if (p.y0 > 0.5 || (p.h && p.h < 2)) return; R(o, '#3a312a'); });
    (u.arcs || []).forEach(a => { const t = a.t || 0.12; g.strokeStyle = '#3a312a'; g.lineWidth = Math.max(t * s, dpr * 1.2); g.beginPath(); g.arc(X(a.cx), Z(a.cz), (a.r - t / 2) * s, a.a0, a.a1); g.stroke(); });
    (u.glass || []).forEach(o => { const w = Math.max((o[2] - o[0]) * s, dpr * 1.6), h = Math.max((o[3] - o[1]) * s, dpr * 1.6); g.fillStyle = (o[4] || {}).rail ? '#8d8172' : '#6fb7c4'; g.fillRect(X(o[0]), Z(o[1]), w, h); });
    (u.slants || []).forEach(sl => { g.strokeStyle = '#6fb7c4'; g.lineWidth = dpr * 1.6; g.beginPath(); g.moveTo(X(sl.a[0]), Z(sl.a[1])); g.lineTo(X(sl.b[0]), Z(sl.b[1])); g.stroke(); }); (u.rails || []).forEach(rl => { g.strokeStyle = '#8d8172'; g.lineWidth = dpr * 1.4; g.beginPath(); g.moveTo(X(rl[0][0]), Z(rl[0][1])); g.lineTo(X(rl[1][0]), Z(rl[1][1])); g.stroke(); });
    g.font = `500 ${Math.round(9.5 * dpr)}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    if (!matchMedia('(max-width:720px),(pointer:coarse)').matches) // 手机上的小地图只有一百来像素宽，房间名会挤成一团，只保留下方那行“当前所在房间”
    (u.rooms || []).forEach(r => { g.lineWidth = dpr * 2.4; g.strokeStyle = 'rgba(244,236,223,.9)'; const nm = HBT_T(r[0]); g.strokeText(nm, X(r[1]), Z(r[2])); g.fillStyle = '#4a3a2c'; g.fillText(nm, X(r[1]), Z(r[2])); });
  }
  function miniDraw() {
    if (!MINI.c || !unit) return; const key = unit.key + '|' + items.length + '|' + (MINI.c.clientWidth | 0) + '|' + HBT_I18N.lang;
    if (key !== MINI.key || MINI.n++ % 40 === 0) { MINI.key = key; miniBase(); }
    const g = MINI.c.getContext('2d'), W = MINI.c.width, H = MINI.c.height, s = MINI.s, px = (player.x - MINI.x0) * s, pz = (player.z - MINI.z0) * s, yaw = orbit() ? player.yaw : camYaw, a = Math.atan2(Math.cos(yaw), Math.sin(yaw)), half = 0.6, len = 4.6 * s;
    g.clearRect(0, 0, W, H); g.globalAlpha = 0.5; g.drawImage(MINI.base, 0, 0); g.globalAlpha = 1;
    g.save(); g.beginPath(); g.arc(px, pz, 1.25 * s, 0, PI * 2); g.moveTo(px, pz); g.arc(px, pz, len, a - half, a + half); g.closePath(); g.clip();
    g.drawImage(MINI.base, 0, 0); const gr = g.createRadialGradient(px, pz, 0, px, pz, len); gr.addColorStop(0, 'rgba(255,214,140,.5)'); gr.addColorStop(0.55, 'rgba(255,214,140,.2)'); gr.addColorStop(1, 'rgba(255,214,140,0)'); g.globalCompositeOperation = 'source-atop'; g.fillStyle = gr; g.fillRect(0, 0, W, H); g.restore();
    g.fillStyle = '#e0892f'; g.strokeStyle = '#fff7ea'; g.lineWidth = MINI.dpr * 1.4; g.beginPath(); g.arc(px, pz, 3.4 * MINI.dpr, 0, PI * 2); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(px + Math.cos(a) * 8 * MINI.dpr, pz + Math.sin(a) * 8 * MINI.dpr); g.lineTo(px + Math.cos(a + 2.5) * 4.6 * MINI.dpr, pz + Math.sin(a + 2.5) * 4.6 * MINI.dpr); g.lineTo(px + Math.cos(a - 2.5) * 4.6 * MINI.dpr, pz + Math.sin(a - 2.5) * 4.6 * MINI.dpr); g.closePath(); g.fillStyle = '#e0892f'; g.fill();
    let best = '', bd = 1e9; const zn = (unit.zones || []).find(r => player.x >= r[1] && player.x <= r[3] && player.z >= r[2] && player.z <= r[4]); // 先按房间范围判断，没有划范围的户型再退回“离哪个房间名最近”
    if (zn) best = zn[0]; else (unit.rooms || []).forEach(r => { const d = Math.hypot(r[1] - player.x, r[2] - player.z); if (d < bd) { bd = d; best = r[0]; } });
    const lab = unit.label + ' · ' + best; if (lab !== MINI.room) { MINI.room = lab; $('miniL').textContent = lab; }
  }
  window.addEventListener('hbt-lang', () => { if (!unit || !labelG) return; const vis = labelG.children.length ? labelG.children[0].visible : true; labelG.children.slice().forEach(c => labelG.remove(c)); unit.rooms.forEach(r => { const s = label(HBT_T(r[0])); s.position.set(r[1], 1.7, r[2]); s.visible = vis; labelG.add(s); }); if (panelMode === 'list') showList(); });
  { const setMini = on => { $('mini').classList.toggle('off', !on); if ($('btnMap')) $('btnMap').setAttribute('aria-pressed', on ? 'true' : 'false'); try { localStorage.setItem('hbt-mini', on ? '1' : '0'); } catch (err) { } };
    let on = true; try { on = localStorage.getItem('hbt-mini') !== '0'; } catch (err) { } setMini(on);
    if ($('btnMap')) $('btnMap').addEventListener('click', () => setMini($('mini').classList.contains('off'))); if ($('miniX')) $('miniX').addEventListener('click', () => setMini(false)); }
  // 画质档：自动（掉帧才让步）、高清（锁最高，不自动降）、流畅（锁最省）
  const QN = { auto: '画质 自动', high: '画质 高清', fast: '画质 流畅' }; let qMode = 'auto';
  function setQ(m, quiet) {
    qMode = QN[m] ? m : 'auto'; const pr = qMode === 'high' ? Math.max(1.5, Math.min(dpr0, 2)) : qMode === 'fast' ? Math.min(dpr0, 1.25) : prAuto;
    renderer.setPixelRatio(pr); prDirty = true; hq = qMode !== 'fast'; perf.lock = qMode !== 'auto'; perf.n = perf.t = 0; perf.skip = 60; shKick(30);
    const b = $('btnQ'); if (b) b.textContent = QN[qMode];
    if (!quiet) { try { localStorage.setItem('hbt-q', qMode); } catch (err) { } }
  }
  if ($('btnMore')) $('btnMore').addEventListener('click', () => { const t = $('btnMore').parentNode, on = !t.classList.contains('more'); t.classList.toggle('more', on); $('btnMore').setAttribute('aria-expanded', on); });
  { let m = 'auto'; try { m = localStorage.getItem('hbt-q') || 'auto'; } catch (err) { } setQ(m, true);
    if ($('btnQ')) $('btnQ').addEventListener('click', () => setQ(qMode === 'auto' ? 'high' : qMode === 'high' ? 'fast' : 'auto')); }
  function frame(now) {
    bakeSync(!firstFrame); if (probeDirty && --probeDirty === 0) probeBake(); if (probes.length) { if (orbit()) { if (probeCur) { probeCur = null; scene.environment = env0; BK.uniforms.uBxP.value.w = 0; } } else probeAt(camera.position.x, camera.position.z); }
    if (BK.on) { const ob = orbit() ? 0 : 1; if (BK.uniforms.uBk.value.x !== ob) { BK.uniforms.uBk.value.x = ob; setDaylight(dayV); } } // 俯瞰是掀了顶看的，室内烘焙光不适用，换回均匀的展示光
    const raw = (now - last) / 1000, dt = Math.min(0.05, raw); last = now; resize();
    // 自动保流畅，但清晰度优先：连续 90 帧平均不到约 34 帧/秒才动手，先把渲染分辨率降一小档（高分屏最低只降到 1.5 倍）；还不够关掉环境光遮蔽；跌到 22 帧/秒以下才继续降分辨率
    if (!orbit() && raw < 0.5 && !perf.lock) {
      if (perf.skip > 0) perf.skip--; else { perf.n++; perf.t += raw; }
      if (perf.n >= 90) { const avg = perf.t / perf.n, pr = renderer.getPixelRatio(), down = v => { renderer.setPixelRatio(v); prDirty = true; perf.skip = 30; }; perf.n = perf.t = 0;
        if (avg > 0.029 && BK.ok && PR.on && PR.k > 0.3) { PR.k = 0.3; perf.skip = 30; } // 先把倒影那张图缩小，肉眼几乎看不出
        else if (avg > 0.029 && pr > prFloor + 0.01) down(Math.max(prFloor, pr - 0.25));
        else if (avg > 0.033 && hq && walkHQ) { hq = false; perf.skip = 30; }
        else if (avg > 0.040 && BK.ok && PR.on) { PR.on = false; perf.skip = 30; }
        else if (avg > 0.045 && pr > 1.01) down(Math.max(1, pr - 0.25));
        else if (avg > 0.062 && pr > 0.81) down(0.8); }
    }
    let ix = joy.x, iz = joy.y; Object.keys(moveKeys).forEach(k => { if (keys[k]) { ix += moveKeys[k][0]; iz += moveKeys[k][1]; } });
    const mag = Math.hypot(ix, iz); let mx = 0, mz = 0, sp = 0;
    if (mag > 0.12) {
      if (player.state !== 'walk') standUp(); path = null; pending = null;
      const n = Math.min(1, mag), fx = Math.sin(camYaw), fz = Math.cos(camYaw); mx = (fx * iz - fz * ix) / mag; mz = (fz * iz + fx * ix) / mag; sp = (keys.run ? 3.3 : 1.9) * n;
    } else if (path) {
      const w = path[0], dx = w[0] - player.x, dz = w[1] - player.z, d = Math.hypot(dx, dz); path.t += dt;
      if (d < 0.1 || path.t > 14) { const t = path.t; path.shift(); path.t = 0; if (!path.length || t > 14) { path = null; const f = pending; pending = null; if (f) f(); } }
      else { mx = dx / d; mz = dz / d; sp = Math.min(2.1, d / dt); }
    }
    marker.visible = marker.visible && !!path;
    if (sp > 0) {
      player.x += mx * sp * dt; player.z += mz * sp * dt;
      if (view === 'first' && !path) player.yaw = camYaw; else { let d = Math.atan2(mx, mz) - player.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); player.yaw += d * Math.min(1, dt * 10); }
      player.sp = sp; player.phase += dt * sp * 4.4; player.moving += (1 - player.moving) * Math.min(1, dt * 10);
    } else { player.moving += (0 - player.moving) * Math.min(1, dt * 8); if (view === 'first' && player.state === 'walk') player.yaw = camYaw; }
    if (player.state === 'walk') collide();
    if (placing && ptr.has && !ptr.touch && !drag) { const p = floorPoint(); if (p) { placing.it.g.position.x = p[0]; placing.it.g.position.z = p[1]; } }
    const k = reduced ? 1 : Math.min(1, dt * 6);
    items.forEach(it => { if (!it.parts.doors || !it.parts.doors.length) return; const tgt = it.open ? 1 : 0; if (Math.abs(it.t - tgt) < 0.001) return; accReset(); it.t += (tgt - it.t) * k; it.parts.doors.forEach(d => { d.pivot.rotation[d.axis] = d.open * it.t; }); });
    items.forEach(it => { if (!it.spinTo) return; it.spinA0 = it.spinA0 || 0; const left = it.spinTo - it.spinA0; it.spinV = (it.spinV || 0) + (Math.min(2.6, left * 1.1) - (it.spinV || 0)) * Math.min(1, dt * 2.2); it.spinA0 += Math.min(left, it.spinV * dt); if (left < 0.004) { it.spinA0 = it.spinTo = 0; it.spinV = 0; } it.parts.spin.rotation.y = it.spinA0; accReset(); shKick(2); }); tvStep(dt);
    sliders.forEach(sd => { const tg = Math.hypot(player.x - sd.cx, player.z - sd.cz) < 1.6 ? 1 : 0; if (Math.abs(sd.t - tg) < 0.001) return; accReset(); sd.t += (tg - sd.t) * k; const p = sd.p0 + (sd.p1 - sd.p0) * sd.t, off = 0.06 * Math.min(1, sd.t * 4); if (sd.ax) { sd.pane.position.z = p; sd.pane.position.x = sd.fx + off; } else { sd.pane.position.x = p; sd.pane.position.z = sd.fx + off; } });
    autoDoors.forEach(a => { const tg = Math.hypot(player.x - a.x, player.z - a.z) < (a.r || 1.3) ? 1 : 0; if (a.t !== tg) { accReset(); a.t += (tg - a.t) * Math.min(1, dt * 7); if (Math.abs(a.t - tg) < 0.01) a.t = tg; a.pv.rotation.y = a.base + a.ang * a.t; } });
    for (let i = 0; i < waters.length; i++) waters[i].update(dt);
    poseFigure(dt); if (TR.on) { near = null; $('prompt').style.display = 'none'; if ($('prompt2')) $('prompt2').classList.remove('on'); } else findNear(); updateRing(); updateCamera(dt); updateCut(dt); if (dockOn && dockSel !== selected) { if (selected && !selected.cat.fixed && CATS.indexOf(selected.cat.cat) >= 0) dockCat = selected.cat.cat; renderDock(); }
    // 影子：屋里的东西基本不动，不必每帧重画两张大阴影图。摆放和俯视、跟随视角里人物在走时每帧画；其余每 8 帧画一次
    shN = (shN + 1) % 8; renderer.shadowMap.needsUpdate = shBoost > 0 || orbit() || shN === 0 || (view === 'follow' && (sp > 0 || player.moving > 0.02 || shN % 3 === 0)); if (shBoost > 0) shBoost--;
    render(); if (!firstFrame && !(window.HBT_HOLD && performance.now() < 14000) && (!BK.ok || BK.on || BK.failed || performance.now() > 12000)) { firstFrame = true; (window.HBT_PERF || {}).first = performance.now(); if (window.HBT_GATE) HBT_GATE.open(); setTimeout(wantAvatar, 1500); const L = $('loading'); if (L) { L.classList.add('done'); setTimeout(() => L.remove(), 700); } setTimeout(() => $('hint').classList.add('gone'), 16000); } if ((frameN = (frameN + 1) % 3) === 0) { try { miniDraw(); } catch (err) { } } requestAnimationFrame(frame);
  }

  window.addEventListener('pointerup', () => shKick(40)); window.addEventListener('keydown', e => { if (/^(Key[EF]|Enter|Space)$/.test(e.code)) shKick(40); });
  { const P = window.HBT_PERF = window.HBT_PERF || {}, b0 = performance.now(); buildUnit(location.hash === '#unit-23' ? 'u23' : 'u18'); P.unit = performance.now() - b0; P.built = performance.now(); }
  // models/ 里放了 GLB 就替换程序化外形（清单见 models/manifest.json）
  (function models() {
    if (!T.GLTFLoader || !window.fetch || location.protocol === 'file:') return;
    fetch('models/manifest.json').then(r => r.ok ? r.json() : {}).then(man => {
      const L = new T.GLTFLoader();
      Object.keys(man || {}).forEach(k => {
        const c = CAT[k]; if (!c) return;
        L.load('models/' + man[k], g => {
          const o = g.scene, bx = new T.Box3().setFromObject(o), sz = bx.getSize(new T.Vector3()), fw = c.col ? c.col[0][2] : c.w, fd = c.col ? c.col[0][3] : c.d;
          o.scale.multiplyScalar(Math.min(fw / Math.max(sz.x, 0.01), fd / Math.max(sz.z, 0.01))); bx.setFromObject(o); const ce = bx.getCenter(new T.Vector3());
          o.position.x -= ce.x; o.position.z -= ce.z; o.position.y -= bx.min.y; o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
          const w = new T.Group(); w.add(o); c.model = w; delete thumbC[k]; items.filter(i => i.def.type === k).forEach(i => replaceItem(i, k)); if (dockOn) renderDock();
        }, undefined, () => { });
      });
    }).catch(() => { });
  })();
  // ---- 自然光线：0 夜晚 → 0.3 黄昏 → 1 正午 ----
  function sunDirFor(v) { const sx = unit.sun[0], sz = unit.sun[2], hl = Math.hypot(sx, sz) || 1; let x = sx / hl, z = sz / hl; if (BK.ok) { const w = Math.max(0, Math.min(1, (0.62 - v) / 0.34)), az = Math.atan2(x, z), a = az * (1 - 0.72 * w); x = Math.sin(a); z = Math.cos(a); return new T.Vector3(x, 0.015 + 0.40 * v + 0.135 * v * v, z).normalize(); } return new T.Vector3(x, 0.05 + 0.5 * v, z).normalize(); } // 傍晚太阳往窗口正前方落，坐在沙发上看得到海上日落
  // // 太阳压低到 29° 左右：之前 40° 的日光被阳台顶板挡在窗外，一点都照不进屋
  function lampSet(it, on) { const ls = it.parts && it.parts.lights; if (!ls || !ls.length) return; it.lit = on; ls.forEach(l => { l.light.intensity = on ? l.power : 0; l.glow.emissiveIntensity = on ? 1.6 : 0.15; }); }
  const BKWB = coarse ? new T.Color(0.93, 1.03, 1.1) : new T.Color(1, 0.972, 1.0); // 手机没有后期调色那一步，白平衡直接在光色里补
  function setDaylight(v) {
    shKick(20);
    v = Math.max(0, Math.min(1, v)); const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, wasDark = dayV < 0.4, dark = v < 0.4; dayV = v; skyU.uDay.value = v;
    if (unit) { const d = sunDirFor(v); sun.position.copy(sun.target.position).addScaledVector(d, 40); skyU.sunDir.value.copy(d); }
    sun.intensity = sm(0.04, 0.2, v) * (0.95 + 0.3 * v); sun.color.copy(sunWarm).lerp(sunNoon, sm(0.22, 0.9, v));
    { const gd = sm(0.1, 0.6, v); GI.uGi.value.set(1 - 0.2 * gd, 0.2 * gd, 0.3); }
    if (BK.on) { // 烘焙光照：日光随滑杆走色温和强弱，筒灯白天只留一点暖意、天黑后全开
      GI.uGi.value.set(1, 0, 0); const dk = sm(0.02, 0.75, v), U = BK.uniforms; U.uBkDc.value.setRGB(0.10, 0.13, 0.24).lerp(new T.Color(1.20, 0.80, 0.56), sm(0.02, 0.30, v)).lerp(new T.Color(1, 1, 1), sm(0.34, 0.85, v)).multiplyScalar((0.06 + 0.94 * dk) * 1.55).multiply(BKWB);
      const lk = 3.3 - 0.95 * (1 - sm(0.3, 0.62, v)); U.uBkLc.value.setRGB(lk, lk * 0.97, lk * (coarse ? 1.26 : 1.12)); BK.exp = 0.90 + 0.22 * sm(0.3, 0.7, v); items.forEach(it => { const ls = it.parts && it.parts.lights; if (ls && !dark) ls.forEach(l => { l.glow.emissiveIntensity = 1.5; }); }); sun.intensity = sm(0.05, 0.24, v) * (3.0 - 0.8 * sm(0.3, 0.8, v)); sun.color.setRGB(1.0, 0.47, 0.17).lerp(sunNoon, sm(0.28, 0.8, v)); }
    hemi.intensity = BK.on ? 0.14 + 1.16 * sm(0, 0.6, v) : 0.07 + 0.37 * sm(0, 0.65, v); if (BK.on && orbit()) { hemi.intensity = 0.85 + 0.3 * sm(0, 0.6, v); renderer.toneMappingExposure = 0.64; } hemi.color.copy(hemiNight).lerp(hemiDay, sm(0.02, 0.3, v));
    topL.intensity = BK.on ? 0 : 0.12 + 0.68 * sm(0, 0.55, v); renderer.toneMappingExposure = BK.on ? BK.exp * ((unit && unit.expoB) || 1) : (0.86 + 0.09 * (1 - sm(0, 0.25, v))) * ((unit && unit.expo) || 1); if (BK.on && orbit()) renderer.toneMappingExposure = coarse ? 0.74 : 0.96; // 23 户型三面落地窗，白天进光多，单独压一点曝光
    shafts.forEach(m => { m.visible = v > 0.12; }); if (scene.fog) { scene.fog.color.copy(fogNight).lerp(fogDusk, sm(0.02, 0.25, v)).lerp(fogNoon, sm(0.38, 0.9, v)); } CITY.setDay(v); if (PANO) PANO.day(v); if (CITY.setSun && unit) CITY.setSun(sunDirFor(v), sm(0.03, 0.2, v) * (1 - 0.85 * sm(0.36, 0.72, v)));
    if (unitG) unitG.traverse(o => { if (o.isPointLight && o.distance === 9) o.intensity = dark ? 0.3 + (0.4 - v) * 0.9 : 0.12; });
    if (dark !== wasDark || v === 0) items.forEach(it => lampSet(it, dark));
    const r = document.getElementById('dayRange'); if (r && +r.value !== Math.round(v * 100)) r.value = Math.round(v * 100);
  }
  (function () { const r = document.getElementById('dayRange'); if (r) r.addEventListener('input', e => { setDaylight(+e.target.value / 100); if (BK.on) probeDirty = 25; }); })();
  if (/[?&]tour\b/.test(location.search)) { const w = setInterval(() => { if (firstFrame) { clearInterval(w); setTimeout(() => tourStart(true), 1200); } }, 200); }
  window.HBT_DEBUG = { swapSlot: (k, t) => swapSlot(k, t), toast: m => toast(m), get PANO() { return PANO; }, setChair: (it, k) => { const dd = Object.assign({}, it.def, { chair: k }); removeItem(it); return addItem(dd); }, BK, PR, ACC, still: n => { accReset(); ACC.force = true; for (let i = 0; i < n; i++) render(); ACC.force = false; accReset(); }, TR, TOURS, tourStart, tourStop, probes: () => { renderer.shadowMap.needsUpdate = true; probeBake(); }, probeAt, get probeN() { return probes.length; }, render: () => render(), resize: () => resize(), bakeSync, orbitOff: () => setView("first"), get bakeShell() { return bakeShell; }, get unitG() { return unitG; }, get unit() { return unit; }, select: it => select(it), restyle: (it, k) => restyle(it, k), finish: (it, o) => { Object.assign(it.def, o); finApply(it); save(); }, get hq() { return hq; }, set hq(v) { hq = !!v; perf.n = perf.t = 0; perf.lock = true; }, setQ, q: () => ({ mode: qMode, pr: renderer.getPixelRatio(), hq: hq && !!walkHQ, msaa, smp: msaa ? smpN() : 0, lock: !!perf.lock }), setDaylight, three: { scene, sun, topL, hemi, renderer, camera, get ssao() { return ssao; }, get composer() { return composer; } }, openDock, closeDock, thumb, showMenu, tall: () => tall,walkTo, findPath, primary, state: () => ({ yaw: +camYaw.toFixed(3), pitch: +livePitch.toFixed(3), dist: +liveDist.toFixed(2), view, n: items.length, path: path && path.length, sel: selected && selected.def.type, near: near && (near.cat ? near.cat.name : 'fixture') }), player, setView, buildUnit, select, items: () => items, cam: (y, p, d) => { camYaw = y; camPitch = p; if (d) camDist = d; }, act: doAction, startPlace, endPlace, openPanel, get fixtures() { return fixtures; }, avatar, secondary, waters, UP, TVU, tvM, ray: rayClear, useCam };
  requestAnimationFrame(frame);
});
