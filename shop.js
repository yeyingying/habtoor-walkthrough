/* 和家具网站互通：搭配码、价格、下单按钮、风格选择、设置面板 */
(function () {
  'use strict';
  var C = window.HBT_SHOP = Object.assign({ url: 'shop/', price: { u18: 'AED 44,500', u23: 'AED 49,998' } }, window.HBT_SHOP || {}), $ = function (i) { return document.getElementById(i); }, D, q = {};
  location.search.replace(/[?&]([a-z]+)=([\w-]+)/g, function (m, k, v) { q[k] = v; });
  if (q.set) window.HBT_HOLD = true; // 带着搭配进来：换好了再揭开开场画面
  // 搭配码：沙发 茶几 电视柜 单椅 餐桌 床 书桌 玄关 阳台 餐椅，每位一个字符（36 进制）；后面是沙发面料色、床面料色、台面。网站 app.js 用同一套
  var seq = function (p, a) { return a.map(function (k) { return p + k; }); };
  var LIST = { sofa: ['sofa-lobe-18', 'sofa-track-18', 'sofa-arc-18', 'sofa-tuft-23'].concat(seq('sw-sofa', [1, 2, 3, 4, 5, 6])), coffee: ['ct-round-trav', 'ct-dark-oval', 'ct-nest', 'ct-marble-block'].concat(seq('sw-ct', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10])), tvc: ['tvc-float-18', 'tvc-bench', 'tvc-walnut-225'], dining: ['din-rect-trav', 'din-oval-cone', 'din-round', 'din-oval-marble', 'din-oval-wood'].concat(seq('sw-dt', [1, 2, 3, 4, 5])), bed: ['bed-cream', 'bed-tuft', 'bed-cushion', 'bed-wing', 'bed-char'].concat(seq('sw-bed', [1, 2, 3, 4, 5, 6, 8, 9])), desk: ['desk-leather', 'desk-oak'].concat(seq('sw-desk', [1, 2, 3, 4])), entry: ['con-marble', 'con-walnut'] };
  var SAME = { 'sofa-lobe-23': 'sofa-lobe-18', 'tvc-walnut-240': 'tvc-walnut-225', 'tvc-float-240': 'tvc-float-18' }, CH = { 'din-rect-trav': 1, 'din-oval-cone': 2, 'din-round': 3, 'din-oval-marble': 1, 'din-oval-wood': 1 };
  var UNIT = { u18: { no: ['18', '07', '20'], floor: 49, looks: [['奶油 · 洞石', '18s1'], ['灰褐 · 马鞍棕', '18s2'], ['柔和弧线', '18s3']], first: 1, out: 1 }, u23: { no: ['23', '04'], floor: 9, looks: [['白大理石 · 马鞍皮', '23s1'], ['炭灰 · 橡木', '23s2']], first: 4, out: 2 } };
  var b36 = function (n, l) { return ('00' + n.toString(36)).slice(-l); }, FIN = function () { return HBT_MAT.fin; }, slot = function (k) { return D.items().find(function (i) { return i.def.slot === k; }); }, idx = function (k, t) { return Math.max(0, LIST[k].indexOf(SAME[t] || t)) + 1; };
  function scheme() { var u = UNIT[D.unit.key], s = slot('sofa'), t = s && (SAME[s.def.base || s.def.type] || s.def.base || s.def.type), i = D.unit.slots.sofa.options.map(function (o) { return SAME[o] || o; }).indexOf(t); return Math.max(0, Math.min(u.looks.length - 1, i)); }
  function colour(k) { var it = slot(k), d = it && it.def; if (!d || (!d.fab && d.col === undefined)) return '000'; var F = FIN(), m = it.fin && it.fin.soft && it.fin.soft.m0, f = F.fabrics.findIndex(function (x) { return x[0] === (d.fab || (m && F.fabOf(m))); }), h = d.col !== undefined ? d.col : m ? m.userData.hex : 0, best = 0, e = 1e9; F.colors.forEach(function (c, i) { var a = c[0], z = Math.abs((a >> 16) - (h >> 16)) + Math.abs((a >> 8 & 255) - (h >> 8 & 255)) + Math.abs((a & 255) - (h & 255)); if (z < e) { e = z; best = i; } }); return f < 0 ? '000' : b36(f + 1, 1) + b36(best, 2); }
  function code() {
    var u = UNIT[D.unit.key], g = function (k) { var i = slot(k); return i ? idx(k, i.def.type) : 1; }, dn = slot('dining'), dd = dn ? dn.def : {}, F = FIN(), tp = dd.top ? F.tops.findIndex(function (x) { return x[0] === dd.top; }) + 1 : 0, lk = scheme(), dk = D.unit.slots.desk ? g('desk') : [2, 1, 2][lk], en = D.unit.slots.entry ? g('entry') : 2, c0 = CH[dd.base || dd.type] || 1;
    return [g('sofa'), g('coffee'), g('tvc'), 1, g('dining'), g('bed'), dk, en, u.out, dd.chair ? 3 + dd.chair : c0].map(function (n) { return b36(n, 1); }).join('') + '-' + colour('sofa') + colour('bed') + tp;
  }
  function link() { var u = UNIT[D.unit.key], no = u.no.indexOf(q.no) >= 0 ? q.no : u.no[0]; return C.url + '#unit-' + no + '-' + (u.no.indexOf(q.no) >= 0 && +q.floor || u.floor) + '-' + (u.first + scheme()) + '-' + code(); }
  // 从网站带着搭配进来：逐件换上
  async function apply(s) {
    var m = /^([\da-z]{10})-([\da-z]{3})([\da-z]{3})([\da-z])[dn]?$/.exec(s || ''); if (!m) return false; var P = ['sofa', 'coffee', 'tvc', '', 'dining', 'bed', 'desk', 'entry', '', 'chair'], F = FIN(), want = {}; P.forEach(function (k, i) { if (k) want[k] = parseInt(m[1][i], 36); });
    var U = D.unit, ty = {}; Object.keys(LIST).forEach(function (k) { if (!U.slots[k]) return; var t = LIST[k][want[k] - 1]; if (!t) return; ty[k] = U.slots[k].options.find(function (o) { return (SAME[o] || o) === t; }) || t; });
    if (HBT_SOFT.ok && HBT_SOFT.forTypes) { await HBT_SOFT.forTypes(Object.keys(ty).map(function (k) { return ty[k]; })); await Promise.all(Object.keys(ty).filter(function (k) { return /^sw-(sofa|bed)/.test(ty[k]); }).map(function (k) { return HBT_SOFT.need(ty[k]); })); } if (D.unit !== U) return false;
    Object.keys(ty).forEach(function (k) { var it = slot(k), t = ty[k]; if (!it) return; if (U.slots[k].options.indexOf(t) >= 0) { D.swapSlot(k, t); return; } if (it.def.type !== t) D.restyle(it, t); });
    var dn = slot('dining'); if (dn && want.chair > 3) D.setChair(dn, want.chair - 3); else if (dn && want.chair <= 3 && (CH[dn.def.base || dn.def.type] || 1) !== want.chair) { var from = { 1: 'din-rect-trav', 2: 'din-oval-cone', 3: 'din-round' }[want.chair]; void from; }
    [['sofa', m[2]], ['bed', m[3]]].forEach(function (x) { var it = slot(x[0]), f = F.fabrics[parseInt(x[1][0], 36) - 1], c = F.colors[parseInt(x[1].slice(1), 36)]; if (it && f && c) D.finish(it, { fab: f[0], col: c[0] }); });
    var tp = F.tops[parseInt(m[4], 36) - 1]; dn = slot('dining'); if (dn && tp) D.finish(dn, { top: tp[0] }); D.toast('已换成您在网站选的搭配'); return true;
  }
  // ---- 界面 ----
  var looks = $('looks'), sets = $('sets'), lb = $('lookBtn'), sb = $('btnSet');
  function shut(e) { if (e && (looks.contains(e.target) || sets.contains(e.target) || lb.contains(e.target) || sb.contains(e.target))) return; looks.hidden = sets.hidden = true; lb.setAttribute('aria-expanded', 'false'); sb.setAttribute('aria-expanded', 'false'); }
  function sync() { if (!D || !D.unit) return; var u = UNIT[D.unit.key], i = scheme(); $('buyP').textContent = C.price[D.unit.key]; if ($('lookName').dataset.k !== u.looks[i][1]) { $('lookName').dataset.k = u.looks[i][1]; $('lookName').textContent = u.looks[i][0]; $('lookImg').src = 'ref/' + u.looks[i][1] + '-sofa.jpg'; } [].forEach.call(looks.children, function (b, n) { b.setAttribute('aria-pressed', n === i); }); }
  function openLooks() { var on = looks.hidden; shut(); if (!on) return; var u = UNIT[D.unit.key]; looks.innerHTML = ''; u.looks.forEach(function (l, n) { var b = document.createElement('button'); b.innerHTML = '<img src="ref/' + l[1] + '-sofa.jpg" alt="">' + l[0]; b.onclick = function () { document.querySelector('#schemeBtns button[data-scheme="' + n + '"]').click(); setTimeout(sync, 60); if (innerWidth < 721) shut(); }; looks.appendChild(b); }); looks.hidden = false; lb.setAttribute('aria-expanded', 'true'); sync(); }
  lb.onclick = openLooks; sb.onclick = function () { var on = sets.hidden; shut(); if (on) { sets.hidden = false; sb.setAttribute('aria-expanded', 'true'); } }; document.addEventListener('pointerdown', shut); document.addEventListener('keydown', function (e) { if (e.key === 'Escape') shut(); });
  $('btnHelp').addEventListener('click', function () { shut(); });
  // 手机上把语言按钮收进设置里，顶栏才放得下
  var lg = $('langBtns'), lr = $('langRow'), tl = document.querySelector('.tools'); function place() { var m = innerWidth < 721; if (m === (lg.parentNode === lr)) return; if (m) lr.appendChild(lg); else tl.insertBefore(lg, sb); lr.hidden = !m; } place(); addEventListener('resize', place);
  var go = $('buyGo'), home = $('homeLink'); if (self !== top) go.target = home.target = '_blank'; home.href = C.url;
  function fill() { if (!D || !D.unit) return; go.href = link(); try { if (!/^http/.test(C.url)) { var st = JSON.parse(localStorage.getItem('hts2') || '{}'); st.lang = HBT_I18N.lang; localStorage.setItem('hts2', JSON.stringify(st)); } } catch (e) { } }
  ['pointerdown', 'focus', 'click', 'touchstart'].forEach(function (e) { go.addEventListener(e, fill, { passive: true }); });
  var t = setInterval(function () { if (!window.HBT_DEBUG || !HBT_DEBUG.items || HBT_DEBUG.items().length < 6) return; clearInterval(t); D = window.HBT_DEBUG; sync(); if (q.set) apply(q.set).catch(function () { }).then(function () { window.HBT_HOLD = false; sync(); fill(); }); setInterval(sync, 700); }, 120);
  window.HBT_LINK = { code: code, link: link, apply: apply };
})();
