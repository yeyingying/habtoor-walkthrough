// 方案单：销售、中介发给客户的一份 A4 方案，可打印、存 PDF、发 WhatsApp
(function () {
  window.SHEET = function (X) {
    const { $, main, t, S, esc, L, copy, toast } = X; let run = 0;
    const load = src => load[src] = load[src] || new Promise((ok, no) => { const e = document.createElement('script'); e.src = src + (window.VER ? '?v=' + VER : ''); e.onload = ok; e.onerror = no; document.head.append(e); });
    const wait = ms => new Promise(r => setTimeout(r, ms));
    // 3D 图：在看不见的地方画好，存成图片放进方案单
    async function shots(u, k, my) {
      const box = document.createElement('div'); box.className = 'offs'; box.innerHTML = '<div></div>'; document.body.append(box); let V = null;
      try {
        await X.lib(); if (!window.DecompressionStream) throw 0; V = new View3D(box.firstChild, {}); await V.show(k, u.m, X.st3(k)); for (let i = 0; i < 80 && V.busy(); i++) await wait(150); await wait(200);
        const has = s => HT.fam[k].fit.some(f => f[0] === s), a = [['ov', 1600, 900], [has('sofa') ? 'sofa' : 'bed:0', 1000, 680], [has('bed') ? 'bed:0' : 'dining', 1000, 680]];
        for (let i = 0; i < a.length; i++) { if (my !== run) break; const src = V.snap(...a[i]), e = $('#s3-' + i); if (e && src) { e.innerHTML = `<img src="${src}" alt="">`; e.classList.add('on'); } await wait(30); }
      } catch (e) { console.log('sheet', e && e.message); document.querySelectorAll('.svw:not(.on)').forEach(x => x.remove()); const p = $('#shpl'); if (p) p.classList.add('big'); }
      if (V) V.destroy(); box.remove(); if (my === run && window.HTsheet) HTsheet();
    }
    function page() {
      const my = ++run, u = S.unit, k = u.fam, F = S.form, own = X.own(u), D = X.DECO[S.look - 1], K = X.LOOKS[S.look - 1], pj = L(X.PROJ[0].n), url = X.url(), short = url.replace(/^https?:\/\//, '').split(/[?#]/)[0].replace(/\/$/, '');
      const name = own ? X.uName(u) : pj + X.cma() + t('unit') + ' ' + u.no, sub = [X.brName(k), X.num(u.tot) + ' ' + t('sqft')].concat(own ? [] : [t('floor1') + ' ' + S.floor]).join(X.cma()), date = new Date().toLocaleDateString({ en: 'en-GB', ar: 'ar-AE', zh: 'zh-CN' }[S.lang], { day: 'numeric', month: 'long', year: 'numeric' });
      const who = () => [['sh_for2', F.cl], ['sh_from2', F.ag]].filter(x => (x[1] || '').trim()).map(x => `<span>${t(x[0])} <b>${esc(x[1].trim())}</b></span>`).join('');
      const top = p => `<header><img class="lg" src="logo.svg" width="937" height="806" alt="Atelier Sélect"><em>${p === 1 ? date : esc(name)}</em></header>`, foot = p => `<footer><span dir="ltr">${CFG.email}</span><span dir="ltr">${esc(short)}</span><i dir="ltr">${p} / 2</i></footer>`;
      main.innerHTML = `<div class="shp"><div class="sht"><a class="lk" href="${X.link()}">${t('sh_back')}</a><div class="shf"><label class="fd"><span>${t('sh_for')}</span><input id="cl" type="text" autocomplete="off" value="${esc(F.cl || '')}"></label><label class="fd"><span>${t('sh_from')}</span><input id="ag" type="text" autocomplete="off" value="${esc(F.ag || '')}"></label></div><p class="mut sm">${t('sh_priv')}</p><div class="ba">${self === top_() ? `<button class="btn" id="shp">${t('sh_print')}</button>` : ''}<a class="btn${self === top_() ? ' s2' : ''}" id="shw" target="_blank" rel="noopener">${t('sh_wa')}</a><button class="btn s2" id="shc">${t('share')}</button></div></div>
<article class="a4">${top(1)}<div class="a1"><small>${t('sh_t')}</small><h1 tabindex="-1">${esc(name)}</h1><p>${sub}</p><p class="who" id="who">${who()}</p></div><div class="svw ov" id="s3-0"><p>${t('sh_load')}</p></div><div class="s2w"><div class="svw" id="s3-1"></div><div class="svw" id="s3-2"></div></div>
<div class="a2"><div><small>${t('look')}</small><b>${L(K.n)}</b><p>${L(K.d)}</p></div><div class="amt"><small>${t('price')}</small><b>${X.money(X.price(k))}</b>${X.firm(k) ? '' : `<em class="est">${t('est')}</em>`}<p>${t('shipinc')}</p></div></div>${foot(1)}</article>
<article class="a4${X.lines().length > 10 || S.deco ? ' many' : ''}">${top(2)}<div class="a3"><div class="shpl" id="shpl"><h2>${t('sh_plan')}</h2>${X.plan(k, u.m, { pad: .15 })}</div><div class="qr"><div id="qr"></div><p>${t('sh_qr')}</p></div></div>
<h2>${t('sh_inc')}</h2><ul class="il">${X.lines().map(x => `<li><img src="${x.img}" width="112" height="70" alt=""><span><b>${x.n}${x.c > 1 ? ' × ' + x.c : ''}</b><small>${x.d}</small></span></li>`).join('')}</ul>
<div class="dl${S.deco ? ' on' : ''}"><h2>${t('d_t')}<em>${S.deco ? X.dPrice() : t('d_opt')}</em></h2><p><b>${X.dT(D.n)}</b>${X.dT(D.d)} ${t('d_n').replace('{n}', X.dN(S.look, k))}</p>${S.deco ? `<p class="mut">${X.dOf(S.look, k).map(x => x.n + (x.c > 1 ? ' × ' + x.c : '')).join(S.lang === 'zh' ? '；' : S.lang === 'ar' ? '؛ ' : '; ')}</p>` : ''}</div>
<h2>${t('sh_next')}</h2><ol class="nx">${t('sh_steps').map(x => `<li>${x}</li>`).join('')}</ol><p class="mut fin">${X.firm(k) ? t('vatnote') : t('estnote')}</p>${foot(2)}</article></div>`;
      const msg = () => t('sh_msg').replace('{p}', name).replace('{m}', X.money(X.price(k)) + (X.firm(k) ? '' : ' (' + t('est') + ')')).replace('{u}', url), wa = () => $('#shw').href = 'https://wa.me/?text=' + encodeURIComponent(msg()); wa();
      [['cl', 0], ['ag', 0]].forEach(([i]) => $('#' + i).oninput = e => { F[i] = e.target.value.slice(0, 80); X.save(); $('#who').innerHTML = who(); });
      if ($('#shp')) $('#shp').onclick = () => { const o = document.title; document.title = ('Atelier Select ' + (own ? X.uName(u) : X.PROJ[0].n.en + ' ' + u.no)).replace(/[\\/:*?"<>|]/g, ' '); print(); setTimeout(() => document.title = o, 800); };
      $('#shc').onclick = () => copy(url).then(() => toast(t('copied')));
      load('qr.js').then(() => { if (my !== run) return; const q = qrcode(0, 'M'); q.addData(url, 'Byte'); q.make(); $('#qr').innerHTML = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); }).catch(() => { const e = $('.qr'); if (e) e.remove(); });
      scrollTo(0, 0); $('.a4 h1').focus({ preventScroll: true }); shots(u, k, my);
    }
    const top_ = () => window.top;
    return { page, stop: () => run++ };
  };
})();
