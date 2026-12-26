/* 烘焙光照：离线用路径追踪（Blender Cycles）算好的天光、太阳反弹光、灯光，在这里贴回墙地顶和家具。
   三种取光方式：lightmap（墙、顶、地这些大平面）、逐顶点（家具和细部）、辐照度体积（人物、挪动过或换过款的家具）。 */
(function () {
  'use strict';
  if (!window.THREE) return; const T = THREE, C = T.ShaderChunk;
  const K = window.HBT_BAKE = { data: {}, on: false, cur: null };
  const one = (() => { const t = new T.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1, T.RGBAFormat); t.needsUpdate = true; return t; })();
  const vol1 = T.DataTexture3D ? (() => { const t = new T.DataTexture3D(new Uint8Array([90, 90, 90, 255]), 1, 1, 1); t.format = T.RGBAFormat; t.needsUpdate = true; return t; })() : null;
  // uBk: x 开关, y 白天, z 灯光, w 贴图最大值；uBx* 反射探针所在房间的盒子
  const UN = K.uniforms = { tBkD: { value: one }, tBkL: { value: one }, tBkVD: { value: vol1 }, tBkVL: { value: vol1 }, uBk: { value: new T.Vector4(0, 1, 0.5, 1) }, uBkDc: { value: new T.Color(1, 1, 1) }, uBkLc: { value: new T.Color(0.5, 0.5, 0.5) }, uBkM: { value: new T.Vector4(1, 1, 1, 1) }, uBkO: { value: new T.Vector3() }, uBkS: { value: new T.Vector3(1, 1, 1) }, uBx0: { value: new T.Vector3() }, uBx1: { value: new T.Vector3() }, uBxP: { value: new T.Vector4(0, 0, 0, 0) }, uAcc: { value: 0 }, tRfl: { value: one }, tRflD: { value: one }, uRfl: { value: new T.Vector4(0, 1, 1, 0) }, uRflM: { value: new T.Matrix4() } };
  // ---- 毫米级细节：每类材料一张细节图（R 高度、G 光泽差异、B 缝隙明暗），离得近才看得出来，远了由 mipmap 自己抹平 ----
  const dtT = {}, dtIm = {}, flat = (() => { const t = new T.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1, T.RGBAFormat); t.needsUpdate = true; return t; })();
  function dtTex(k) { if (dtT[k]) return dtT[k]; const u = dtT[k] = { value: flat }, im = new Image(); im.onload = () => { const t = new T.Texture(im); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; t.needsUpdate = true; u.value = t; if (K.onDetail) K.onDetail(); }; (window.HBT_GATE ? HBT_GATE.p : Promise.resolve()).then(() => { im.src = 'tex/dt-' + k + '.jpg'; }); return u; }
  // d = { k 种类, s 每米重复几次, b 凹凸（毫米）, g 光泽差异, c 缝隙明暗, m 贴图对比, m0 贴图平均亮度, uv 1＝跟着贴图方向走（木纹、洞石） }
  function detail(s, sh) {
    const d = s.userData.dt, uv = d.uv && s.map, rep = s.map ? s.map.repeat.x || 1 : 1; sh.uniforms.tDt = dtTex(d.k); sh.uniforms.uDtA = { value: new T.Vector4(uv ? d.s / rep : d.s, (d.b || 0) * 0.001, d.g || 0, d.c || 0) }; sh.uniforms.uDtB = { value: new T.Vector2(d.m || 0, d.m0 || 0.5) };
    sh.fragmentShader = '#define HBT_DT\n' + sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tDt; uniform vec4 uDtA; uniform vec2 uDtB;')
      .replace('#include <map_fragment>', '#include <map_fragment>\n' + (s.map ? 'if (uDtB.x != 0.0) diffuseColor.rgb *= clamp(pow(max(dot(texelColor.rgb, vec3(0.3, 0.55, 0.15)), 0.004) / uDtB.y, uDtB.x), 0.25, 1.7);\n' : ''))
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
vec2 dtQ, dtX, dtY; { ${uv ? (d.uv === 2 ? 'dtQ = vUv.yx; dtX = dFdx(vUv).yx; dtY = dFdy(vUv).yx;' : 'dtQ = vUv; dtX = dFdx(vUv); dtY = dFdy(vUv);') : 'vec3 an = abs(vBkN), px = dFdx(vBkP), py = dFdy(vBkP); if (an.x > max(an.y, an.z)) { dtQ = vBkP.zy; dtX = px.zy; dtY = py.zy; } else if (an.y > an.z) { dtQ = vBkP.xz; dtX = px.xz; dtY = py.xz; } else { dtQ = vBkP.xy; dtX = px.xy; dtY = py.xy; }'} dtQ *= uDtA.x; dtX *= uDtA.x; dtY *= uDtA.x; }
vec3 dtC = textureGrad(tDt, dtQ, dtX, dtY).rgb; diffuseColor.rgb *= max(1.0 + (dtC.b - 0.5) * 2.0 * uDtA.w, 0.05); roughnessFactor = clamp(roughnessFactor + (dtC.g - 0.5) * uDtA.z, 0.045, 1.0);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ float hx = (textureGrad(tDt, dtQ + dtX, dtX, dtY).r - dtC.r) * uDtA.y, hy = (textureGrad(tDt, dtQ + dtY, dtX, dtY).r - dtC.r) * uDtA.y; vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), dR1 = cross(sy, normal), dR2 = cross(normal, sx); float dDt = dot(sx, dR1); normal = normalize(abs(dDt) * normal - sign(dDt) * (hx * dR1 + hy * dR2)); }`);
  }
  K.install = function (gl2, hi) {
    if (!gl2 || !vol1 || K.ok) return; K.ok = true;
    // 所有标准材质共用一套取光代码；各材质自己写的 onBeforeCompile 照常执行
    const P = T.MeshStandardMaterial.prototype;
    Object.defineProperty(P, 'onBeforeCompile', { configurable: true, get() { const s = this; if (!s._hbtW) { s._hbtW = function (sh, r) { if (s._hbtF) s._hbtF.call(s, sh, r); for (const k in UN) sh.uniforms[k] = UN[k]; if (hi && s.userData.dt) detail(s, sh); }; } return s._hbtW; }, set(f) { if (f !== this._hbtW) { this._hbtF = f; } } });
    P.customProgramCacheKey = function () { return 'hb' + (this._hbtF ? this._hbtF.toString() : '') + (hi && this.userData.dt ? '|dt' + (this.map ? this.userData.dt.uv || 0 : 0) + (this.map ? 1 : 0) : ''); };
    C.envmap_common_pars_fragment = '\n#ifdef STANDARD\ncentroid varying vec3 vBkP;\n#endif\n' + C.envmap_common_pars_fragment;
    C.uv2_pars_vertex += '\n#ifdef STANDARD\nattribute vec4 aBkD; attribute vec4 aBkL; attribute vec3 aBkU; centroid varying vec3 vBkD; centroid varying vec3 vBkL; centroid varying vec3 vBkU; centroid varying vec3 vBkP; centroid varying vec3 vBkN; uniform vec4 uBkM;\n#endif\n';
    C.project_vertex += '\n#ifdef STANDARD\n{ vec4 bkp = vec4(transformed, 1.0); vec3 bkn = objectNormal;\n#ifdef USE_INSTANCING\nbkp = instanceMatrix * bkp; bkn = mat3(instanceMatrix) * bkn;\n#endif\nvBkP = (modelMatrix * bkp).xyz; vBkN = mat3(modelMatrix) * bkn; vBkD = aBkD.rgb * aBkD.rgb * uBkM.x; vBkL = aBkL.rgb * aBkL.rgb * uBkM.y; vBkU = aBkU; }\n#endif\n';
    C.lights_pars_begin += `
#ifdef STANDARD
uniform sampler2D tBkD; uniform sampler2D tBkL; uniform highp sampler3D tBkVD; uniform highp sampler3D tBkVL; uniform vec4 uBk; uniform vec3 uBkDc; uniform vec3 uBkLc; uniform vec4 uBkM; uniform vec3 uBkO; uniform vec3 uBkS;
centroid varying vec3 vBkD; centroid varying vec3 vBkL; centroid varying vec3 vBkU; centroid varying vec3 vBkN;
#ifdef HBT_REFL
uniform sampler2D tRfl; uniform highp sampler2D tRflD; uniform vec4 uRfl; uniform float uAcc; uniform highp mat4 uRflM;
// 地面倒影：镜像画面 + 命中距离。离地越远的东西倒影越柔，桌脚贴地处清楚；每块砖有一点点不平，倒影在砖缝处会错开
vec4 hbtRefl(vec3 p, float gloss) {
  vec2 id = floor(p.xz / vec2(1.2, 0.6)), tl = (fract(sin(vec2(dot(id, vec2(12.98, 78.2)), dot(id, vec2(39.3, 11.1)))) * 43758.5) - 0.5) * 0.004 * gloss;
  vec2 s = gl_FragCoord.xy * uRfl.yz; s.x = 1.0 - s.x; float dc = length(cameraPosition - p);
  vec4 h = uRflM * vec4(vec3(s, texture2D(tRflD, s).r) * 2.0 - 1.0, 1.0); float d = clamp(length(h.xyz / h.w - p), 0.0, 60.0), k = d / (d + dc);
  s += tl * k + vec2(sin(p.z * 9.0 + p.x * 3.0), sin(p.x * 7.0 - p.z * 4.0)) * 0.0007 * k; float rad = mix(0.030, 0.0065, gloss) * k * uRfl.w, lod = log2(max(rad, 1.0)); vec2 o = uRfl.yz * 2.0 * max(rad * 0.6, 0.5); 
  float a = fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(0.0671, 0.00584))) + uAcc) * 6.2832; vec2 qa = vec2(cos(a), sin(a)) * o, qb = vec2(-qa.y, qa.x); vec3 c = vec3(0.0);
  c += textureLod(tRfl, s + qa, lod).rgb; c += textureLod(tRfl, s - qa, lod).rgb; c += textureLod(tRfl, s + qb, lod).rgb; c += textureLod(tRfl, s - qb, lod).rgb; return vec4(min(c * 0.25, vec3(6.0)), k); }
#endif
vec3 hbtV1(highp sampler3D t, vec3 q, vec3 n) { // 六向辐照度，沿 z 方向叠成六段
  vec3 n2 = n * n, s = step(vec3(0.0), n); float lz = clamp(q.z, uBk.y, 1.0 - uBk.y);
  vec3 a = texture(t, vec3(q.xy, (lz + 1.0 - s.x) / 6.0)).rgb, b = texture(t, vec3(q.xy, (lz + 3.0 - s.y) / 6.0)).rgb, c = texture(t, vec3(q.xy, (lz + 5.0 - s.z) / 6.0)).rgb;
  return a * a * n2.x + b * b * n2.y + c * c * n2.z; }
vec3 hbtVol(vec3 p, vec3 n) { vec3 q = (p - uBkO) / (uBkS * uBkM.w); q = clamp(q, vec3(0.0), vec3(1.0)); return hbtV1(tBkVD, q, n) * uBkM.x * uBkDc + hbtV1(tBkVL, q, n) * uBkM.y * uBkLc; }
vec3 hbtE(vec3 nW) {
  vec3 g = normalize(vBkN), p = vBkP + g * 0.1;
  if (vBkU.z < 0.25) return hbtVol(p, nW) * (1.0 - 0.80 * min(vBkU.x, 0.85));
  vec3 e; if (vBkU.z < 0.75) e = vBkD * uBkDc + vBkL * uBkLc; else { vec3 d = texture2D(tBkD, vBkU.xy).rgb, l = texture2D(tBkL, vBkU.xy).rgb; e = d * d * uBkM.x * uBkDc + l * l * uBkM.y * uBkLc; }
${hi ? `#if defined(USE_NORMALMAP) || defined(USE_BUMPMAP) || defined(HBT_DT)
  { vec3 a = hbtVol(p, nW), b = hbtVol(p, g), q = (a + 0.02) / (b + 0.02); e *= clamp(q * sqrt(q), 0.35, 2.0); }
#endif` : ''}
  return e; }
#endif
`;
    C.lights_fragment_maps += `
#if defined(STANDARD) && defined(RE_IndirectDiffuse)
float hbtSO = 1.0;
vec3 hbtQ = (vBkP - uBkO) + 0.7, hbtR = uBkS + 1.4 - hbtQ; if (uBk.x > 0.5 && min(min(hbtQ.x, hbtQ.z), min(hbtR.x, hbtR.z)) > 0.0) { vec3 hbtN = inverseTransformDirection(geometry.normal, viewMatrix); vec3 he = max(hbtE(hbtN), vec3(0.0)); he += vec3(0.04, 0.038, 0.035); { 
vec3 hq = clamp((vBkP + normalize(vBkN) * 0.3 - uBkO) / uBkS, vec3(0.0), vec3(1.0)); hq.z = clamp(hq.z, uBk.y, 1.0 - uBk.y) / 6.0; float hd = texture(tBkVD, hq).a, hl = texture(tBkVL, hq).a; float hy = hd * hd * uBkM.x * dot(uBkDc, vec3(0.3, 0.55, 0.15)) + hl * hl * uBkM.y * dot(uBkLc, vec3(0.3, 0.55, 0.15)) + 0.08; hy = mix(hy, dot(he, vec3(0.3, 0.55, 0.15)), 0.06);
float hx = (hy + 0.03) / 0.75; he *= pow(hx, -0.46) * pow(max(hx, 0.8) / 0.8, -0.30); }
  if (vBkP.y > uBkO.y + uBkS.y + 0.028) reflectedLight.directDiffuse *= 0.0; irradiance = he * PI;
#ifdef HBT_REFL
  if (uRfl.x > 0.5 && vBkN.y > 0.9) { float gl = 1.0 - smoothstep(0.1, 0.45, material.specularRoughness), nv = clamp(dot(geometry.normal, geometry.viewDir), 0.0, 1.0), F = min(mix(0.03, 0.10, gl) + mix(0.30, 0.95, gl) * pow(1.0 - nv, 3.6), 0.85); reflectedLight.indirectSpecular += hbtRefl(vBkP, gl).rgb * F; irradiance *= 1.0 - F; radiance = vec3(0.0); }
#endif
#if defined(USE_ENVMAP)
  iblIrradiance = vec3(0.0);
  hbtSO = clamp(dot(he, vec3(0.3, 0.55, 0.15)) / uBk.w, 0.12, 1.25); radiance *= hbtSO;
#endif
}
#endif
`;
    // 反射按房间的盒子做视差校正，近处的反射才贴得住
    if (C.envmap_physical_pars_fragment.indexOf('reflectVec = inverseTransformDirection( reflectVec, viewMatrix );') >= 0) {
      C.envmap_physical_pars_fragment = '\n#ifdef STANDARD\nuniform vec3 uBx0; uniform vec3 uBx1; uniform vec4 uBxP;\n#endif\n' + C.envmap_physical_pars_fragment.replace('reflectVec = inverseTransformDirection( reflectVec, viewMatrix );', `reflectVec = inverseTransformDirection( reflectVec, viewMatrix );
#ifdef STANDARD
if (uBxP.w > 0.5) { vec3 rd = reflectVec + vec3(1e-5), pc = clamp(vBkP, uBx0 + 0.01, uBx1 - 0.01), h = max((uBx1 - pc) / rd, (uBx0 - pc) / rd); float th = min(min(h.x, h.y), h.z); reflectVec = normalize(pc + rd * th - uBxP.xyz); }
#endif`);
    }
  };

  // ---------- 细分：长边超过 L 的三角形一分为二、三、四，邻边取舍一致，不会裂缝 ----------
  function tess(g, L, sx, sy, sz) {
    const at = g.attributes, n0 = at.position.count, P = Array.from(at.position.array), N = Array.from(at.normal.array), UV = at.uv ? Array.from(at.uv.array) : null, ao = g.userData.ao, AO = ao && ao.count === n0 ? Array.from({ length: n0 }, (_, i) => ao.array[i * 4]) : null; let I = g.index ? Array.from(g.index.array) : null; if (!I) { I = []; for (let i = 0; i < n0; i++) I.push(i); }
    const L2 = Math.round(L * L * 1e6); let changed = false;
    const el = (a, b) => { const x = (P[a * 3] - P[b * 3]) * sx, y = (P[a * 3 + 1] - P[b * 3 + 1]) * sy, z = (P[a * 3 + 2] - P[b * 3 + 2]) * sz; return Math.round((x * x + y * y + z * z) * 1e6); };
    for (let pass = 0; pass < 9; pass++) {
      const mids = new Map(); let any = false; const out = [];
      const mid = (a, b) => { const k = a < b ? a * 4194304 + b : b * 4194304 + a; let m = mids.get(k); if (m !== undefined) return m; m = P.length / 3; for (let c = 0; c < 3; c++) P.push((P[a * 3 + c] + P[b * 3 + c]) / 2); let x = N[a * 3] + N[b * 3], y = N[a * 3 + 1] + N[b * 3 + 1], z = N[a * 3 + 2] + N[b * 3 + 2]; const l = Math.hypot(x, y, z) || 1; N.push(x / l, y / l, z / l); if (UV) UV.push((UV[a * 2] + UV[b * 2]) / 2, (UV[a * 2 + 1] + UV[b * 2 + 1]) / 2); if (AO) AO.push((AO[a] + AO[b]) / 2); mids.set(k, m); return m; };
      for (let i = 0; i + 2 < I.length; i += 3) {
        const a = I[i], b = I[i + 1], c = I[i + 2], ab = el(a, b) > L2, bc = el(b, c) > L2, ca = el(c, a) > L2, k = ab + bc + ca;
        if (!k) { out.push(a, b, c); continue; } any = true;
        if (k === 3) { const x = mid(a, b), y = mid(b, c), z = mid(c, a); out.push(a, x, z, x, b, y, z, y, c, x, y, z); }
        else if (k === 1) { if (ab) { const x = mid(a, b); out.push(a, x, c, x, b, c); } else if (bc) { const x = mid(b, c); out.push(a, b, x, a, x, c); } else { const x = mid(c, a); out.push(a, b, x, x, b, c); } }
        else { let p = a, q = b, r = c; if (!ab) { p = c; q = a; r = b; } else if (!ca) { p = b; q = c; r = a; } /* 长边是 pq 和 rp */ if (ab && bc) { p = b; q = c; r = a; } else if (bc && ca) { p = c; q = a; r = b; } else { p = a; q = b; r = c; } const x = mid(p, q), z = mid(r, p); out.push(p, x, z, x, q, r, x, r, z); }
      }
      I = out; if (!any) break; changed = true; if (P.length / 3 > 160000) break;
    }
    if (!changed) return g;
    const o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); if (UV) o.setAttribute('uv', new T.Float32BufferAttribute(UV, 2)); o.setIndex(P.length / 3 > 65535 ? new T.Uint32BufferAttribute(I, 1) : new T.Uint16BufferAttribute(I, 1)); o.userData = Object.assign({}, g.userData, { shared: false }); delete o.userData.ao; if (AO) { const a = new Uint8Array(AO.length * 4); AO.forEach((v, i) => { a[i * 4] = v; }); o.userData.ao = new T.BufferAttribute(a, 4, true); o.setAttribute('aBkU', o.userData.ao); } return o; // 细分出来的点，遮蔽值取两头平均
  }
  // 没有索引的网格先把完全相同的顶点并掉，烘焙数据才不会重复存
  function weld(g) {
    if (g.index) return g; const A = g.attributes, p = A.position, n = A.normal, u = A.uv, c = p.count, map = new Map(), P = [], N = [], UV = u ? [] : null, I = c > 65535 ? new Uint32Array(c) : new Uint16Array(c);
    for (let i = 0; i < c; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i), n.getX(i) * 0.05, n.getY(i) * 0.05, n.getZ(i) * 0.05].map(v => Math.round(v * 2000)).join() + (u ? ',' + Math.round(u.getX(i) * 500) + ',' + Math.round(u.getY(i) * 500) : ''); let j = map.get(k); if (j === undefined) { j = P.length / 3; map.set(k, j); P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); if (u) UV.push(u.getX(i), u.getY(i)); } I[i] = j; }
    for (const k in A) if (k !== 'position' && k !== 'normal' && k !== 'uv') return g;
    const o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); if (u) o.setAttribute('uv', new T.Float32BufferAttribute(UV, 2)); o.setIndex(new T.BufferAttribute(I, 1)); o.userData = Object.assign({}, g.userData, { shared: false }); return o;
  }
  const std = m => m && !Array.isArray(m) && m.isMeshStandardMaterial && !m.transparent;
  // 这一组里哪些网格要烘、怎么烘。顺序就是遍历顺序，离线和运行时必须一致
  K.collect = function (root, shell, skip) {
    const out = []; root.updateMatrixWorld(true);
    const walk = o => {
      if (skip && skip(o)) return;
      if (o.isMesh && o.geometry && o.geometry.attributes.position && o.geometry.attributes.normal && !o.isInstancedMesh && !o.isSkinnedMesh && !o.isReflector && std(o.material)) {
        const g = o.geometry, ty = g.type, big = shell && (ty === 'BoxGeometry' || ty === 'PlaneGeometry' || ty === 'ShapeGeometry'); if (big && !g.boundingBox) g.computeBoundingBox();
        let mode = 'v'; if (big) { const s = g.boundingBox.getSize(new T.Vector3()), a = [s.x * s.y, s.y * s.z, s.x * s.z]; if (Math.max(a[0], a[1], a[2]) > 0.3) mode = 'l'; }
        out.push({ o, mode });
      }
      const ch = o.children; for (let i = 0; i < ch.length; i++) walk(ch[i]);
    };
    walk(root); return out;
  };
  // 双面薄壳有的绕向是反的：屏幕上看不出来，烘焙时却会从壳里往外算成全黑。按有向体积判断，反了就翻过来
  function orient(g) { const p = g.attributes.position, n = g.attributes.normal, I = g.index; let v = 0; const N = I ? I.count : p.count, at = i => I ? I.getX(i) : i; for (let i = 0; i + 2 < N; i += 3) { const a = at(i), b = at(i + 1), c = at(i + 2); v += p.getX(a) * (p.getY(b) * p.getZ(c) - p.getZ(b) * p.getY(c)) - p.getY(a) * (p.getX(b) * p.getZ(c) - p.getZ(b) * p.getX(c)) + p.getZ(a) * (p.getX(b) * p.getY(c) - p.getY(b) * p.getX(c)); } if (v >= 0) return g; g = g.userData.shared ? Object.assign(g.clone(), { userData: {} }) : g; const A = g.index ? g.index.array : null; if (A) for (let i = 0; i + 2 < A.length; i += 3) { const t = A[i]; A[i] = A[i + 2]; A[i + 2] = t; } const m = g.attributes.normal.array; for (let i = 0; i < m.length; i++) m[i] = -m[i]; return g; }
  const sv = new T.Vector3();
  K.prep = function (list, L) { list.forEach(e => { if (e.mode === 'v') { e.o.getWorldScale(sv); const mk = e.o.material.userData.mk || '', g0 = weld(e.o.geometry), g = tess(e.o.material.side === 2 && mk && !/^lf/.test(mk) ? orient(g0) : g0, e.L || L || 0.0751, Math.abs(sv.x), Math.abs(sv.y), Math.abs(sv.z)); if (g !== e.o.geometry) { if (!(e.o.geometry.userData && e.o.geometry.userData.shared)) e.o.geometry.dispose(); e.o.geometry = g; } } e.n = e.o.geometry.attributes.position.count; }); return list; };

  // ---------- 数据：每套方案一个 js，解压后按网格切开贴上去 ----------
  const wait = {}, mkTex = (src) => new Promise((ok, no) => { const im = new Image(); im.onload = () => { const t = new T.Texture(im); t.flipY = false; t.encoding = T.LinearEncoding; t.minFilter = t.magFilter = T.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true; ok(t); }; im.onerror = no; im.src = src; });
  const vol3 = (u8, m, lf) => { const [x, y, z] = m.vol, n = x * y * z * 6, d = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { d[i * 4] = u8[i * 3]; d[i * 4 + 1] = u8[i * 3 + 1]; d[i * 4 + 2] = u8[i * 3 + 2]; d[i * 4 + 3] = lf ? lf[i % (n / 6)] : 255; } const t = new T.DataTexture3D(d, x, y, z * 6); t.format = T.RGBAFormat; t.type = T.UnsignedByteType; t.minFilter = t.magFilter = T.LinearFilter; t.unpackAlignment = 4; t.needsUpdate = true; return t; };
  K.put = async (key, o) => {
    try {
      const raw = Uint8Array.from(atob(o.v), c => c.charCodeAt(0)), buf = new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
      const m = o.m, nv = m.vn.reduce((a, b) => a + b, 0), nx = m.vol[0] * m.vol[1] * m.vol[2] * 18, [d, l] = await Promise.all([mkTex(o.d), mkTex(o.l)]);
      K.data[key] = { key, m, nv, v: buf.subarray(0, nv * 6), d, l, vd: vol3(buf.subarray(nv * 6, nv * 6 + nx), m, buf.subarray(nv * 6 + nx * 2, nv * 6 + nx * 2 + nx / 18)), vl: vol3(buf.subarray(nv * 6 + nx, nv * 6 + nx * 2), m, buf.subarray(nv * 6 + nx * 2 + nx / 18, nv * 6 + nx * 2 + nx / 9)) };
    } catch (e) { K.data[key] = null; if (window.console) console.warn('light', key, e && e.message); }
    (wait[key] || []).forEach(f => f(K.data[key])); delete wait[key];
  };
  K.need = key => new Promise(ok => {
    if (K.data[key] !== undefined) return ok(K.data[key]); if (wait[key]) return wait[key].push(ok);
    wait[key] = [ok]; const s = document.createElement('script'); s.src = 'light/' + key + '.js?v=2'; s.onerror = () => { K.data[key] = null; (wait[key] || []).forEach(f => f(null)); delete wait[key]; }; document.head.appendChild(s);
  });
  const strip = o => { const g = o.geometry; ['aBkD', 'aBkL', 'aBkU'].forEach(k => g.deleteAttribute(k)); if (g.userData.ao) g.setAttribute('aBkU', g.userData.ao); o.userData.bkOn = false; };
  const konst = (g, z) => { const n = g.attributes.position.count, a = new Uint8Array(n * 4); for (let i = 0; i < n; i++) a[i * 4 + 2] = z; g.setAttribute('aBkU', new T.BufferAttribute(a, 4, true)); };
  const setV = (o, D, at, n) => { let g = o.geometry; if (g.userData.shared) { const ao = g.userData.ao; g = o.geometry = g.clone(); g.userData = ao ? { ao } : {}; } const a = new Uint8Array(n * 4), b = new Uint8Array(n * 4), q = D.v, nv = D.nv; for (let i = 0; i < n; i++) { const k = at + i, j = i * 4; a[j] = q[k]; a[j + 1] = q[nv + k]; a[j + 2] = q[nv * 2 + k]; a[j + 3] = 255; b[j] = q[nv * 3 + k]; b[j + 1] = q[nv * 4 + k]; b[j + 2] = q[nv * 5 + k]; b[j + 3] = 255; } g.setAttribute('aBkD', new T.BufferAttribute(a, 4, true)); g.setAttribute('aBkL', new T.BufferAttribute(b, 4, true)); konst(g, 128); o.userData.bkOn = true; };
  // 家具：类型、位置、朝向都和烘焙时一样才用逐顶点的；挪过、换过款的改从体积里取光
  const same = (it, r) => it.def.type === r.type && Math.abs(it.g.position.x - r.x) < 0.012 && Math.abs(it.g.position.z - r.z) < 0.012 && Math.abs(Math.sin((it.g.rotation.y - r.rot) / 2)) < 0.004;
  K.match = (D, items) => { let n = 0; D.m.items.forEach(r => { if (items.some(i => same(i, r))) n++; }); return n / D.m.items.length; };
  // 两段墙对接的地方，贴图最边上那一格取到了墙体里面的黑，会露出一条竖缝：端头的取样点往里收 6 厘米
  function tuck(g, a, ext) {
    const p = g.attributes.position, q = g.attributes.normal, n = p.count; ['x', 'z'].forEach(u => { const E = ext[u]; if (!E) return; const k = u === 'x' ? 0 : 2, mv = [], H = E[2] / 2, d = Math.min(0.45, 0.06 / E[2]);
      for (let i = 0; i < n; i++) { const c = p.array[i * 3 + k]; if (Math.abs(q.array[i * 3 + k]) > 0.5 || !((c < -H + 0.004 && E[0]) || (c > H - 0.004 && E[1]))) continue;
        let b = -1; for (let j = 0; j < n; j++) if (j !== i && Math.abs(p.array[j * 3 + k] - c) > 0.5 * E[2] && Math.abs(p.array[j * 3 + 1] - p.array[i * 3 + 1]) < 1e-4 && Math.abs(p.array[j * 3 + 2 - k] - p.array[i * 3 + 2 - k]) < 1e-4 && q.array[i * 3] * q.array[j * 3] + q.array[i * 3 + 1] * q.array[j * 3 + 1] + q.array[i * 3 + 2] * q.array[j * 3 + 2] > 0.9) { b = j; break; }
        if (b >= 0) mv.push([i, a[i * 3] + (a[b * 3] - a[i * 3]) * d, a[i * 3 + 1] + (a[b * 3 + 1] - a[i * 3 + 1]) * d]); }
      mv.forEach(m => { a[m[0] * 3] = m[1]; a[m[0] * 3 + 1] = m[2]; }); });
  }
  function shellTo(D, shell) {
    const m = D.m; let at = 0, vi = 0, li = 0, miss = 0;
    shell.forEach(e => {
      const n = e.o.geometry.attributes.position.count;
      if (e.mode === 'l') { const uv = m.uv[li], ok = m.ln[li] === n && uv && uv.length === n * 2; li++; let g = e.o.geometry; if (g.userData.shared) { g = e.o.geometry = g.clone(); g.userData = {}; } if (!ok) { miss++; konst(g, 0); return; } const a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = uv[i * 2]; a[i * 3 + 1] = uv[i * 2 + 1]; a[i * 3 + 2] = 1; } if (e.o.userData.ext) tuck(g, a, e.o.userData.ext); g.setAttribute('aBkU', new T.BufferAttribute(a, 3)); return; }
      const w = m.vn[vi]; if (m.vs[vi] === 'shell' && w === n) setV(e.o, D, at, n); else miss++; at += w; vi++;
    });
    return [at, vi, miss];
  }
  // 只换墙地顶这一层
  K.shell = (D, shell) => { shellTo(D, shell); K.uniforms.tBkD.value = D.d; K.uniforms.tBkL.value = D.l; const m = D.m, U = K.uniforms; U.tBkVD.value = D.vd; U.tBkVL.value = D.vl; U.uBkM.value.set(m.dm, m.lm, 1, 1); U.uBkO.value.fromArray(m.o); U.uBkS.value.fromArray(m.s); U.uBk.value.y = 0.5 / m.vol[2]; }; // 空气里的光也换成空房间那份：不然新换的沙发会带着旧沙发肚子里的黑影
  K.apply = function (D, shell, items) {
    const m = D.m, U = K.uniforms; let [at, vi, miss] = shellTo(D, shell);
    const seg = {}; for (; vi < m.vn.length; vi++) { const k = m.vs[vi]; (seg[k] = seg[k] || []).push([at, m.vn[vi]]); at += m.vn[vi]; }
    items.forEach(it => { it.bk = -1; }); m.items.forEach((r, k) => { const it = items.find(i => i.bk < 0 && same(i, r) && !i.def.fin && !i.def.color), s = seg[k]; if (!it || !it.bake) return; if ((s || []).length !== it.bake.length || it.bake.some((e, j) => e.o.geometry.attributes.position.count !== s[j][1])) { miss++; return; } it.bk = k; it.bake.forEach((e, j) => setV(e.o, D, s[j][0], s[j][1])); });
    U.tBkD.value = D.d; U.tBkL.value = D.l; U.tBkVD.value = D.vd; U.tBkVL.value = D.vl; U.uBkM.value.set(m.dm, m.lm, 1, 1); U.uBkO.value.fromArray(m.o); U.uBkS.value.fromArray(m.s); U.uBk.value.y = 0.5 / m.vol[2]; K.cur = D; K.on = true; U.uBk.value.x = 1; K.miss = miss; return miss;
  };
  K.release = it => { if (it.bk >= 0) { it.bk = -1; it.bake.forEach(e => strip(e.o)); } };
  K.off = () => { K.on = false; K.cur = null; K.uniforms.uBk.value.x = 0; };
  // 色调：中间调保持原色，高光柔和收住，不像默认那条那样把米色压灰、把白色压脏
  K.tone = () => { C.tonemapping_pars_fragment = C.tonemapping_pars_fragment.replace(/vec3 CustomToneMapping\([^}]*\}/, `vec3 CustomToneMapping( vec3 color ) {
  if (toneMappingExposure < 0.0) return color; color = max(color * toneMappingExposure, vec3(0.0));
  float pk = max(color.r, max(color.g, color.b)); if (pk < 1e-5) return color; const float a = 0.62; float np = pk < a ? pk : a + (1.0 - a) * (1.0 - exp(-(pk - a) / (1.0 - a)));
  float t = np < 0.09 ? np * np * (3.0 * 0.09 - np) / (2.0 * 0.09 * 0.09) * 0.55 + np * 0.45 : np; color *= t / pk; float g = 1.0 - 1.0 / (0.28 * max(pk - np, 0.0) + 1.0); return mix(color, vec3(t), g); }`); };
})();
