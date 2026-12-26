// “发户型图给我们”：业主、中介、开发商销售把图或尺寸发给团队，团队做 3D，再把链接发回去
window.SENDER = function (X) {
  'use strict';
  const { $, $$, main, t, S, save, esc, copy, toast } = X, MAX = 10, MB = 15, okF = f => /^image\/|\/pdf$/.test(f.type) || /\.(pdf|jpe?g|png|webp|heic)$/i.test(f.name), size = n => n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB', mailOk = v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()), telOk = v => v.replace(/\D/g, '').length >= 8;
  const ROLE = { owner: 'Owner or tenant', agent: 'Agent', dev: 'Developer sales' }; let files = [];
  function page() {
    const F = S.form, api = !!CFG.api; if (!ROLE[F.role]) F.role = 'agent';
    const fld = (id, l, type, x, w) => `<label class="fd${w ? ' w' : ''}"><span>${l}</span><input id="${id}" type="${type}" value="${esc(F[id] || '')}" ${x || ''}><em id="e-${id}" hidden></em></label>`;
    main.innerHTML = `<div class="wrap snd"><div class="snh"><h1 tabindex="-1">${t('s_t')}</h1><p>${t('s_p')}</p><ol class="stp">${t('s_steps').map(s => `<li>${s}</li>`).join('')}</ol><p class="mut sm">${t('s_self')} <a href="#start-pic">${t('go_pic')}</a></p></div><form id="sf" novalidate>
<fieldset><legend>${t('s_role')}</legend><div class="seg w" role="group">${Object.keys(ROLE).map(r => `<button type="button" data-ro="${r}" aria-pressed="${F.role === r}">${t('r_' + r)}</button>`).join('')}</div></fieldset>
<fieldset><legend>${t('s_plan')}</legend>${fld('building', t('s_bld'), 'text', `autocomplete="off" placeholder="${t('pl_bld_h')}"`)}${fld('units', t('s_units'), 'text', `autocomplete="off" placeholder="${t('s_units_h')}"`)}<div class="w"><label class="drop sm2" id="dz"><b>${t('s_files')}</b><span>${t('s_files_p')}</span><input type="file" id="sfl" multiple accept="image/*,application/pdf,.pdf"></label><ul class="fls" id="fls"></ul><em class="er" id="e-files" role="alert" hidden></em></div><label class="fd w"><span>${t('s_note')}</span><textarea id="sizes" rows="3" placeholder="${t('s_note_h')}">${esc(F.sizes || '')}</textarea></label></fieldset>
<fieldset><legend>${t('o_contact')}</legend>${fld('name', t('o_name'), 'text', 'autocomplete="name"', 1)}${fld('phone', t('s_phone'), 'tel', 'autocomplete="tel" inputmode="tel" placeholder="+971" dir="ltr"')}${fld('email', t('o_email'), 'email', 'autocomplete="email" inputmode="email" dir="ltr"')}</fieldset>
<p class="nt">${t(api ? 's_api' : 's_mail')}</p><button class="btn big" id="sgo">${t(api ? 's_go' : 's_prep')}</button><p class="er" id="ser" role="alert" hidden></p></form></div>`;
    $$('[data-ro]').forEach(b => b.onclick = () => { F.role = b.dataset.ro; save(); $$('[data-ro]').forEach(x => x.setAttribute('aria-pressed', x === b)); });
    ['building', 'units', 'sizes', 'name', 'phone', 'email'].forEach(id => $('#' + id).oninput = e => { F[id] = e.target.value; save(); err(id, ''); });
    const dz = $('#dz'), add = l => { const bad = []; [...l].forEach(f => { if (!okF(f) || f.size > MB * 1048576) bad.push(f.name); else if (files.length < MAX && !files.some(g => g.name === f.name && g.size === f.size)) files.push(f); else if (files.length >= MAX) bad.push(f.name); }); list(); err('files', bad.length ? t('s_badf').replace('{f}', bad.join(', ')) : ''); };
    $('#sfl').onchange = e => { add(e.target.files); e.target.value = ''; }; dz.ondragover = e => { e.preventDefault(); dz.classList.add('ov'); }; dz.ondragleave = () => dz.classList.remove('ov'); dz.ondrop = e => { e.preventDefault(); dz.classList.remove('ov'); add(e.dataTransfer.files); };
    list(); $('#sf').onsubmit = go; scrollTo(0, 0); $('.snd h1').focus({ preventScroll: true });
  }
  const err = (id, m) => { const e = $('#e-' + id); if (!e) return; e.hidden = !m; e.textContent = m; const i = $('#' + id); if (i) i.setAttribute('aria-invalid', !!m); };
  function list() { $('#fls').innerHTML = files.map((f, i) => `<li><span dir="auto">${esc(f.name)}</span><small>${size(f.size)}</small><button type="button" data-x="${i}" aria-label="${t('pl_del')} ${esc(f.name)}">${t('pl_del')}</button></li>`).join(''); $$('#fls [data-x]').forEach(b => b.onclick = () => { files.splice(+b.dataset.x, 1); list(); }); }
  async function go(e) {
    e.preventDefault(); const F = S.form, v = id => (F[id] || '').trim(), bad = []; const need = (id, ok, m) => { err(id, ok ? '' : t(m)); if (!ok) bad.push(id); };
    need('building', v('building').length > 1, 'e_bld'); need('files', files.length || v('sizes').length > 3, 's_need'); need('name', v('name').length > 1, 'e_name'); const ph = telOk(v('phone')), em = mailOk(v('email')); need('phone', ph || !v('phone') && em, v('phone') ? 'e_phone' : 's_reach'); need('email', em || !v('email') && ph, v('email') ? 'e_email' : 's_reach'); if (!v('phone') && !v('email')) err('email', '');
    if (bad.length) { const x = $(bad[0] === 'files' ? '#sfl' : '#' + bad[0]); x.focus(); x.scrollIntoView({ block: 'center' }); return; }
    const ref = 'FP-' + new Date().toISOString().slice(2, 10).replace(/-/g, '') + '-' + Math.random().toString(36).slice(2, 6).toUpperCase(), own = X.own();
    const o = { ref, role: F.role, building: v('building'), units: v('units'), sizes: v('sizes'), name: v('name'), phone: v('phone'), email: v('email'), lang: S.lang, layout: own || '' };
    const txt = [`Floor plan request ${ref}`, `From: ${ROLE[F.role]}`, `Building: ${o.building}`, ...(o.units ? [`Units or types: ${o.units}`] : []), ...(o.sizes ? [`Sizes or notes: ${o.sizes}`] : []), ...(files.length ? ['', 'Files:', ...files.map(f => '- ' + f.name)] : []), ...(own ? ['', `Layout already marked: ${own}`] : []), '', `Name: ${o.name}`, ...(o.phone ? [`Phone: ${o.phone}`] : []), ...(o.email ? [`Email: ${o.email}`] : [])].join('\n');
    if (CFG.api) { const b = $('#sgo'), er = $('#ser'); er.hidden = true; b.disabled = true; b.textContent = t('s_busy'); const D = new FormData(); Object.keys(o).forEach(k => D.append(k, o[k])); files.forEach(f => D.append('file', f, f.name)); try { const r = await fetch(CFG.api.replace(/\/$/, '') + '/plans', { method: 'POST', body: D }); if (!r.ok) throw 0; files = []; done(ref, o); } catch (x) { b.disabled = false; b.textContent = t('s_go'); er.hidden = false; er.innerHTML = `${t('s_fail')} <a href="${esc(mail(ref, o, txt))}">${CFG.email}</a>`; } return; }
    byMail(ref, o, txt);
  }
  const mail = (ref, o, txt) => `mailto:${CFG.email}?subject=${encodeURIComponent('Floor plans: ' + o.building + ' (' + ref + ')')}&body=${encodeURIComponent(txt)}`;
  function done(ref, o) { main.innerHTML = `<div class="wrap dn"><h1 tabindex="-1">${t('s_ok')}</h1><p>${t('s_ok_p').replace('{r}', '<b>' + ref + '</b>').replace('{c}', '<b dir="ltr">' + esc(o.email || o.phone) + '</b>')}</p><a class="btn" href="#home">${t('s_home')}</a></div>`; end(); }
  // 还没接收件接口时：邮件写好，附件由对方自己加；手机上可直接调出分享
  function byMail(ref, o, txt) {
    let sh = false; try { sh = files.length && navigator.canShare && navigator.canShare({ files }) && navigator.maxTouchPoints > 0; } catch (e) { }
    main.innerHTML = `<div class="wrap dn"><h1 tabindex="-1">${t('s_m')}</h1><p>${t('s_m_p')}</p><ol class="stp big"><li><p>${t('s_m1')}</p><a class="btn" href="${esc(mail(ref, o, txt))}">${t('s_open')}</a></li>${files.length ? `<li><p>${t('s_m2')}</p><ul class="fls">${files.map(f => `<li><span dir="auto">${esc(f.name)}</span><small>${size(f.size)}</small></li>`).join('')}</ul></li>` : ''}</ol>${sh ? `<p>${t('s_or')}</p><button class="btn s2" id="shr">${t('s_share')}</button>` : ''}<h2>${t('s_txt')}</h2><pre dir="ltr">${esc('To: ' + CFG.email + '\n\n' + txt)}</pre><div class="ba"><button class="btn s2" id="cp">${t('s_copy')}</button><a class="btn s3" href="#send">${t('s_back')}</a></div></div>`;
    $('#cp').onclick = () => copy('To: ' + CFG.email + '\n\n' + txt).then(() => toast(t('copied2'))); if (sh) $('#shr').onclick = () => navigator.share({ files, text: 'To: ' + CFG.email + '\n\n' + txt }).catch(() => { }); $('.dn .s3').onclick = e => { e.preventDefault(); page(); }; end();
  }
  const end = () => { scrollTo(0, 0); $('.dn h1').focus({ preventScroll: true }); };
  return { page };
};
