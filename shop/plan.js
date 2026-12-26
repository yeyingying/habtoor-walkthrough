// 平面图：用米为单位的数据直接画 SVG（自己重画，不用开发商原图）
(function () {
  const R = { N: 180, S: 0, E: 270, W: 90 }; // 家具正面默认朝 +y(S)
  const poly = a => { let s = 'M'; for (let i = 0; i < a.length; i += 2) s += (i ? 'L' : '') + a[i] + ' ' + a[i + 1]; return s + 'Z'; };
  const line = a => { let s = 'M'; for (let i = 0; i < a.length; i += 2) s += (i ? 'L' : '') + a[i] + ' ' + a[i + 1]; return s; };
  const rr = (x, y, w, h, r, c, e) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" class="${c}"${e || ''}/>`;
  const piece = { // 以正面朝 S 为基准，原点在家具中心
    sofa: w => rr(-w / 2, -.55, w, 1.1, .28, 'f1') + rr(-w / 2 + .22, -.28, (w - .5) / 2, .76, .12, 'f2') + rr(.03, -.28, (w - .5) / 2, .76, .12, 'f2'),
    tvc: w => rr(-w / 2, -.21, w, .42, .04, 'f3') + rr(-.6, -.16, 1.2, .05, 0, 'f5'),
    coffee: () => `<circle r=".45" class="f3"/>`,
    dining: w => [[-.45, -1], [.45, -1]].map(p => `<g transform="translate(${p[0] * w / 1.8} -.68)">${rr(-.24, -.24, .48, .5, .16, 'f2')}</g><g transform="translate(${p[0] * w / 1.8} .68)">${rr(-.24, -.26, .48, .5, .16, 'f2')}</g>`).join('') + rr(-w / 2, -.45, w, .9, .3, 'f3'),
    bed: w => { const t = (w - 2.05) / 2 - .06; return rr(-w / 2, -1.12, t, Math.min(t, .5), .1, 'f3') + rr(w / 2 - t, -1.12, t, Math.min(t, .5), .1, 'f3') + rr(-1.02, -1.18, 2.04, 2.3, .14, 'f1') + rr(-.86, -.92, .8, .46, .1, 'f2') + rr(.06, -.92, .8, .46, .1, 'f2') + rr(-1.02, -.1, 2.04, 1.22, .12, 'f2'); },
    desk: w => rr(-w / 2, -.3, w, .6, .06, 'f3') + rr(-.26, .28, .52, .5, .2, 'f2'),
    entry: w => rr(-w / 2, -.17, w, .34, .05, 'f3'),
    lounge: () => rr(-.4, -.42, .8, .84, .2, 'f1') + rr(-.26, -.2, .52, .56, .1, 'f2'),
    out: () => `<circle r=".3" class="f3"/><g transform="translate(-.86 .06)">${rr(-.38, -.36, .76, .72, .3, 'f2')}</g><g transform="translate(.86 .06)">${rr(-.38, -.36, .76, .72, .3, 'f2')}</g>`,
    plant: () => `<circle r=".32" class="pl"/><circle r=".14" class="pl2"/>`, rug: w => rr(-w / 2, -1.15, w, 2.3, .03, 'rg')
  };
  window.PLAN = {
    svg(fam, o) {
      o = o || {}; const P = HT.fam[fam], b = P.bb, pad = o.pad == null ? .45 : o.pad, m = o.m ? -1 : 1, w = b[2] - b[0] + pad * 2, h = b[3] - b[1] + pad * 2;
      let g = `<path d="${P.floor.map(poly).join('')}" class="fl"/>` + (P.bal.length ? `<path d="${P.bal.map(poly).join('')}" class="bl"/>` : '') + P.bed.map(a => `<path d="${poly(a)}" class="bd"/>`).join('') + P.clos.map(a => `<path d="${poly(a)}" class="cl"/>`).join('');
      P.fK.forEach(a => g += rr(a[0], a[1], a[2] - a[0], a[3] - a[1], .03, 'kt')); P.fTB.forEach(a => g += rr(a[0], a[1], a[2] - a[0], a[3] - a[1], .12, 'wc'));
      P.fST.forEach(a => g += `<circle cx="${a[0]}" cy="${a[1]}" r=".2" class="kt"/>`);
      P.fWC.forEach(a => g += `<g transform="translate(${a[0]} ${a[1]}) rotate(${R[a[2]]})">${rr(-.19, -.3, .38, .16, .03, 'wc')}<ellipse cx="0" cy=".07" rx=".18" ry=".24" class="wc"/></g>`);
      P.fBS.forEach(a => g += `<g transform="translate(${a[0]} ${a[1]}) rotate(${R[a[2]]})">${rr(-.4, -.25, .8, .5, .03, 'wc')}<ellipse cx="0" cy="0" rx=".22" ry=".14" class="wc"/></g>`);
      g += `<path d="${P.walls.map(a => a.map(poly).join('')).join('')}" class="wl" fill-rule="evenodd"/>` + P.W.concat(P.L).map(a => `<path d="${line(a)}" class="gl"/>`).join('') + P.R.map(a => `<path d="${line(a)}" class="ra"/>`).join('');
      if (P.E.length) g += `<path d="${line(P.E)}" class="en"/>`;
      if (!o.bare) { const n = {}; P.fit.slice().sort((a, b) => (b[0] === 'rug') - (a[0] === 'rug')).forEach(f => { const i = n[f[0]] = (n[f[0]] || 0) + 1, a = f[0] === 'out' ? f[3] : R[f[3]]; g += `<g class="pc" data-k="${f[0]}" data-i="${i - 1}" transform="translate(${f[1]} ${f[2]}) rotate(${a})">${piece[f[0]](f[4])}</g>`; }); }
      return `<svg class="plan" viewBox="${b[0] - pad} ${b[1] - pad} ${w.toFixed(2)} ${h.toFixed(2)}" role="img" aria-label="${o.label || ''}"><g transform="scale(${m} 1)">${g}</g>${o.extra || ''}</svg>`;
    }, R
  };
})();
