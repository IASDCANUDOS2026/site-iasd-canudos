// Monta o site a partir dos arquivos da pasta "conteudo" (editados pelo painel).
const TZ = 'America/Sao_Paulo', LAT = -29.6783, LNG = -51.1306;
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const img = p => p ? esc(p.replace(/^\//, '')) : '';
async function load(n) { try { const r = await fetch('conteudo/' + n + '.json', {cache: 'no-cache'}); return await r.json(); } catch (e) { return {}; } }

const APPS = {
  '7me': {android: 'https://play.google.com/store/apps/details?id=com.iatec.acms.me', ios: 'https://apps.apple.com/br/app/7me/id1344775660', web: null, webLabel: 'Dízimos e ofertas pelo navegador'},
  'es': {android: 'https://play.google.com/store/apps/details?id=com.cryart.sabbathschool', ios: 'https://apps.apple.com/br/app/sabbath-school/id895272167', web: 'https://sabbath-school.adventech.io', webLabel: 'Ler a lição no computador'},
  'egw': {android: 'https://play.google.com/store/search?q=EGW%20Writings&c=apps', ios: 'https://apps.apple.com/br/app/egw-writings-2/id994076136', web: 'https://egwwritings.org', webLabel: 'Ler no computador'}
};

// ---------- Pôr do sol (fórmula da NOAA) ----------
function sunsetUTC(y, m, d) {
  const r = Math.PI / 180;
  const N = Math.floor(275 * m / 9) - Math.floor((m + 9) / 12) * (1 + Math.floor((y - 4 * Math.floor(y / 4) + 2) / 3)) + d - 30;
  const lh = LNG / 15, t = N + ((18 - lh) / 24), M = 0.9856 * t - 3.289;
  let L = (M + 1.916 * Math.sin(M * r) + 0.020 * Math.sin(2 * M * r) + 282.634 + 360) % 360;
  let RA = (Math.atan(0.91764 * Math.tan(L * r)) / r + 360) % 360;
  RA = (RA + Math.floor(L / 90) * 90 - Math.floor(RA / 90) * 90) / 15;
  const sd = 0.39782 * Math.sin(L * r), cd = Math.cos(Math.asin(sd));
  const H = Math.acos((Math.cos(90.833 * r) - sd * Math.sin(LAT * r)) / (cd * Math.cos(LAT * r))) / r / 15;
  let UT = (H + RA - 0.06571 * t - 6.622 - lh) % 24; if (UT < 0) UT += 24;
  return new Date(Date.UTC(y, m - 1, d) + UT * 3600e3);
}
const hm = dt => dt.toLocaleTimeString('pt-BR', {timeZone: TZ, hour: '2-digit', minute: '2-digit'}).replace(':', 'h');
const dm = o => String(o.d).padStart(2, '0') + '/' + String(o.m).padStart(2, '0');
function addDays(o, n) { const x = new Date(Date.UTC(o.y, o.m - 1, o.d + n)); return {y: x.getUTCFullYear(), m: x.getUTCMonth() + 1, d: x.getUTCDate()}; }
const ss = o => sunsetUTC(o.y, o.m, o.d);
function today() {
  const p = new Intl.DateTimeFormat('en-CA', {timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', weekday: 'short'}).formatToParts(new Date());
  const g = k => p.find(x => x.type === k).value;
  return {y: +g('year'), m: +g('month'), d: +g('day'), wd: ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].indexOf(g('weekday'))};
}
function renderSun() {
  const t = today(); let off = (5 - t.wd + 7) % 7; if (t.wd === 6) off = -1;
  const fri = addDays(t, off), sat = addDays(fri, 1), f = ss(fri), s = ss(sat);
  $('sunhero').innerHTML = `<div><small>🌅 Pôr do sol sexta ${dm(fri)} • início do sábado</small><b>${hm(f)}</b></div><div><small>🌙 Pôr do sol sábado ${dm(sat)} • fim do sábado</small><b>${hm(s)}</b></div>`;
  $('sunbig').innerHTML = `<div class="card"><span class="tag">Sexta, ${dm(fri)} • abertura do sábado</span><b>${hm(f)}</b><p>Pôr do sol em Novo Hamburgo.</p></div><div class="card"><span class="tag">Sábado, ${dm(sat)} • encerramento do sábado</span><b>${hm(s)}</b><p>Pôr do sol em Novo Hamburgo.</p></div>`;
  let rows = ''; for (let i = 1; i <= 8; i++) { const F = addDays(fri, 7 * i), S = addDays(F, 1); rows += `<tr><td>${dm(F)} e ${dm(S)}</td><td>${hm(ss(F))}</td><td>${hm(ss(S))}</td></tr>`; }
  $('suntab').innerHTML = rows;
}

// ---------- Datas da agenda ----------
const MESES = ['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
const DIAS = ['domingo','segunda','terça','quarta','quinta','sexta','sábado'];
function parseD(s) { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || ''); return m ? {y: +m[1], m: +m[2], d: +m[3]} : null; }
const key = o => o.y * 10000 + o.m * 100 + o.d;

function renderAgenda(a) {
  $('fixos').innerHTML = (a.fixos || []).map(f => `<div class="ag"><div class="d">${esc(f.dia)}<small>toda semana</small></div><div>${esc(f.texto)}</div></div>`).join('');
  const t = today(), tk = key(t), up = [], past = [];
  (a.eventos || []).map(e => ({...e, i: parseD(e.data), f: parseD(e.data_fim)})).filter(e => e.i)
    .sort((x, y) => key(x.i) - key(y.i)).forEach(e => (key(e.f || e.i) >= tk ? up : past).push(e));
  const row = e => {
    const wd = DIAS[new Date(Date.UTC(e.i.y, e.i.m - 1, e.i.d)).getUTCDay()];
    const d = e.f ? `${dm(e.i)} a ${dm(e.f)}` : dm(e.i);
    return `<div class="ag"><div class="d">${d}<small>${e.f ? '' : wd}</small></div><div><b>${esc(e.titulo)}</b>${e.detalhes ? '<br><span class="hint">' + esc(e.detalhes) + '</span>' : ''}</div></div>`;
  };
  const group = list => { let out = '', cur = ''; list.forEach(e => { const g = MESES[e.i.m - 1] + ' de ' + e.i.y; if (g !== cur) { cur = g; out += `<div class="month">${g}</div>`; } out += row(e); }); return out; };
  $('eventos').innerHTML = up.length ? group(up) : '<div class="empty">A agenda do ano vai aparecer aqui. 🗓️</div>';
  renderCal(a);
  if (past.length) { $('verpassados').hidden = false; $('passados').innerHTML = group(past.reverse()); $('verpassados').onclick = () => { $('passados').hidden = !$('passados').hidden; }; }
}

// ---------- Calendário (clique no dia para ver a programação) ----------
function renderCal(a) {
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const WD = ['domingo','segunda','terca','quarta','quinta','sexta','sabado'];
  const fixos = (a.fixos || []).map(f => ({wd: WD.findIndex(w => norm(f.dia).startsWith(w.slice(0, 3))), texto: f.texto})).filter(f => f.wd >= 0);
  const evs = (a.eventos || []).map(e => ({...e, i: parseD(e.data), f: parseD(e.data_fim)})).filter(e => e.i);
  const on = (y, m, d) => { const k = y * 10000 + m * 100 + d; return evs.filter(e => k >= key(e.i) && k <= key(e.f || e.i)); };
  const t = today(); let vy = t.y, vm = t.m, sel = {...t};
  function selInfo() {
    const wd = new Date(Date.UTC(sel.y, sel.m - 1, sel.d)).getUTCDay();
    const list = on(sel.y, sel.m, sel.d), fx = fixos.filter(f => f.wd === wd);
    const tit = `${DIAS[wd]}, ${sel.d} de ${MESES[sel.m - 1]}`;
    const items = list.map(e => `<li><b>${esc(e.titulo)}</b>${e.detalhes ? `<span>${esc(e.detalhes)}</span>` : ''}</li>`).concat(fx.map(f => `<li class="fx">${esc(f.texto)}</li>`));
    $('cal-sel').innerHTML = `<p class="cal-dt">${tit}</p>${items.length ? `<ul>${items.join('')}</ul>` : '<p class="hint">Nenhuma programação neste dia.</p>'}`;
  }
  function draw() {
    $('cal-mes').textContent = `${MESES[vm - 1]} ${vy}`;
    const first = new Date(Date.UTC(vy, vm - 1, 1)).getUTCDay(), n = new Date(Date.UTC(vy, vm, 0)).getUTCDate();
    let html = '<span></span>'.repeat(first);
    for (let d = 1; d <= n; d++) {
      const wd = (first + d - 1) % 7, has = on(vy, vm, d).length, fx = fixos.some(f => f.wd === wd);
      const cls = ['cal-d', has ? 'ev' : '', fx && !has ? 'fx' : '', (vy === t.y && vm === t.m && d === t.d) ? 'hoje' : '', (vy === sel.y && vm === sel.m && d === sel.d) ? 'sel' : ''].filter(Boolean).join(' ');
      html += `<button type="button" class="${cls}" data-d="${d}" aria-label="${d} de ${MESES[vm - 1]}${has ? ', com evento' : ''}">${d}</button>`;
    }
    $('cal-dias').innerHTML = html;
    selInfo();
  }
  $('cal-dias').onclick = e => { const b = e.target.closest('button[data-d]'); if (!b) return; sel = {y: vy, m: vm, d: +b.dataset.d}; draw(); };
  $('cal-prev').onclick = () => { vm--; if (vm < 1) { vm = 12; vy--; } draw(); };
  $('cal-next').onclick = () => { vm++; if (vm > 12) { vm = 1; vy++; } draw(); };
  draw();
}

// ---------- Meditações anteriores: calendário só de sextas-feiras ----------
function renderMedAnt(ant) {
  $('medant').hidden = false;
  const btn = $('medant-btn'), box = $('medlist');
  const toggle = () => { const o = box.hidden; box.hidden = !o; btn.setAttribute('aria-expanded', String(o)); btn.textContent = o ? '📚 Esconder meditações anteriores' : `📚 Ver meditações anteriores${ant.length ? ` (${ant.length})` : ''}`; };
  btn.textContent = `📚 Ver meditações anteriores${ant.length ? ` (${ant.length})` : ''}`;
  btn.onclick = toggle;
  if (!ant.length) { box.innerHTML = '<div class="empty">As meditações das semanas anteriores vão ficar guardadas aqui. 🙏</div>'; return; }
  const pd = s => { const m = /(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(s || ''); return m ? {y: +m[3], m: +m[2], d: +m[1]} : parseD(s); };
  const sexta = p => { const dt = new Date(Date.UTC(p.y, p.m - 1, p.d)); const wd = dt.getUTCDay(); if (wd !== 5) dt.setUTCDate(dt.getUTCDate() - ((wd + 2) % 7)); return {y: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1, d: dt.getUTCDate()}; };
  const meds = {}, semData = [];
  ant.forEach(m => { const p = pd(m.data); if (!p) { semData.push(m); return; } const f = sexta(p); meds[key(f)] = {...m, f}; });
  const ks = Object.keys(meds).map(Number).sort((x, y) => y - x);
  let sel = ks.length ? meds[ks[0]].f : null, vy = sel ? sel.y : today().y, vm = sel ? sel.m : today().m;
  box.innerHTML = `<div class="medcal">${ks.length ? `<p class="hint">Toque numa sexta-feira dourada para ler a meditação daquele pôr do sol.</p>
    <div class="cal-h"><button type="button" class="cal-nav" id="mc-prev" aria-label="Mês anterior">‹</button><b id="mc-mes"></b><button type="button" class="cal-nav" id="mc-next" aria-label="Próximo mês">›</button></div>
    <div class="msx" id="mc-sex"></div><div id="mc-sel"></div>` : ''}${semData.map(m => `<details class="crenca medold"><summary><span>${esc(m.titulo)}</span></summary><p style="white-space:pre-line">${esc(m.texto)}</p></details>`).join('')}</div>`;
  if (!ks.length) return;
  function draw() {
    $('mc-mes').textContent = `${MESES[vm - 1]} ${vy}`;
    const n = new Date(Date.UTC(vy, vm, 0)).getUTCDate(); let html = '';
    for (let d = 1; d <= n; d++) {
      if (new Date(Date.UTC(vy, vm - 1, d)).getUTCDay() !== 5) continue;
      const k = vy * 10000 + vm * 100 + d, has = !!meds[k], isSel = sel && key(sel) === k;
      html += `<button type="button" class="msx-d${has ? ' on' : ''}${isSel ? ' sel' : ''}" data-d="${d}" ${has ? '' : 'disabled'} aria-label="Sexta-feira, ${d} de ${MESES[vm - 1]}${has ? ', com meditação' : ', sem meditação'}"><small>sex</small>${d}</button>`;
    }
    $('mc-sex').innerHTML = html;
    const m = sel && meds[key(sel)];
    $('mc-sel').innerHTML = m && m.f.y === vy && m.f.m === vm
      ? `<article class="medold-card"><span class="tag">🌅 Sexta-feira, ${m.f.d} de ${MESES[m.f.m - 1]} de ${m.f.y}</span><h3>${esc(m.titulo)}</h3>${m.imagem ? `<img src="${img(m.imagem)}" alt="" style="border-radius:14px">` : ''}<p class="texto">${esc(m.texto)}</p></article>`
      : '<p class="hint">Nenhuma meditação guardada neste mês.</p>';
  }
  $('mc-sex').onclick = e => { const b = e.target.closest('button[data-d]:not([disabled])'); if (!b) return; sel = {y: vy, m: vm, d: +b.dataset.d}; draw(); };
  $('mc-prev').onclick = () => { vm--; if (vm < 1) { vm = 12; vy--; } draw(); };
  $('mc-next').onclick = () => { vm++; if (vm > 12) { vm = 1; vy++; } draw(); };
  draw();
}

function renderApps(g) {
  APPS['7me'].web = g.link_dizimo;
  const ua = navigator.userAgent || '';
  const dev = /Android/i.test(ua) ? 'android' : (/iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) ? 'ios' : 'desktop';
  const a = (href, label, cls) => `<a class="btn${cls ? ' ' + cls : ''}" href="${esc(href)}" target="_blank" rel="noopener">${label}</a>`;
  document.querySelectorAll('[data-app]').forEach(box => {
    const A = APPS[box.dataset.app];
    box.innerHTML = dev === 'android' ? a(A.android, 'Abrir ou baixar', 'primary') + a(A.ios, 'Tenho iPhone')
      : dev === 'ios' ? a(A.ios, 'Abrir ou baixar', 'primary') + a(A.android, 'Tenho Android')
      : (A.web ? a(A.web, A.webLabel, 'primary') : '') + a(A.android, 'Google Play') + a(A.ios, 'App Store');
  });
  if (dev === 'desktop') $('devmsg').textContent = 'No computador, use a versão para navegador ou baixe o app pelo celular nas lojas.';
}

const iniciais = n => (n || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('');

function renderClube(c, cls, logo, nome) {
  if (!c) return '';
  return `<article class="club ${cls}"><div class="hd"><img class="em" src="${logo}" alt="Logo ${nome}"><div><span class="age">${esc(c.idade)}</span><h3>${nome}</h3></div></div>
    <p>${esc(c.texto)}</p><ul>${(c.classes || []).map(k => `<li>${esc(k.nome)}</li>`).join('')}</ul>
    <div class="info"><div><b>📍 Reuniões</b>${esc(c.reunioes)}</div><div><b>📝 Matrícula</b>${esc(c.matricula)}</div></div><button type="button" class="btn primary club-cta" data-i="${cls === 'dbv' ? 0 : 1}" hidden>${cls === 'dbv' ? '⛺ Quero ser Desbravador' : '🌟 Quero ser Aventureiro'}</button></article>`;
}

async function main() {
  renderSun();
  const [g, de, pr, ag, me, li, re, asa, cl, no, cx, cr] = await Promise.all(['geral','destaques','pregadores','agenda','meditacao','lideres','receitas','asa','clubes','noticias','conexao','crencas'].map(load));
  setupFormularios();
  setupConexao(cx, g);
  $('cremos-intro').textContent = cr.introducao || '';
  $('cremos-livro').textContent = cr.livro || '';
  $('cremos-link').href = cr.link_oficial || '#'; $('cremos-link').hidden = !cr.link_oficial;
  $('crencas').innerHTML = (cr.grupos || []).map(gr => `<div class="cgrupo"><h3>${esc(gr.nome)}</h3>${(gr.crencas || []).map(c => `<details class="crenca"><summary><span class="cn">${esc(c.numero)}</span>${esc(c.titulo)}</summary><p>${esc(c.texto)}</p>${c.versos ? `<p class="hint">📖 ${esc(c.versos)}</p>` : ''}</details>`).join('')}</div>`).join('');

  // geral
  $('brand').innerHTML = `Igreja Adventista<br>do Sétimo Dia<small>${esc(g.cidade || '')}</small>`;
  $('hero-title').innerHTML = `${esc(g.boas_vindas_titulo)} <span>${esc(g.boas_vindas_destaque)}</span>`;
  $('hero-text').textContent = g.boas_vindas_texto || '';
  $('chips').innerHTML = (g.horarios || []).map(h => `<span class="chip">${esc(h.texto)}</span>`).join('');
  $('wa').href = g.link_whatsapp || '#'; $('wa').hidden = !g.link_whatsapp;
  $('dizimo').href = $('asa-oferta').href = g.link_dizimo || '#';
  $('fotos').href = g.link_fotos || '#';
  const q = encodeURIComponent(g.busca_mapa || g.endereco_mapa || g.endereco || '');
  $('chegar-txt').textContent = g.como_chegar || '';
  $('chegar-end').textContent = g.endereco_mapa || g.endereco || '';
  $('chegar-hor').textContent = (g.horarios || []).map(h => h.texto).join('  |  ');
  const ll = (g.coordenadas || '').replace(/\s/g, '');
  $('mapa').src = `https://maps.google.com/maps?q=${ll || q}&z=16&output=embed`;
  $('gmaps').href = g.link_google_maps || `https://www.google.com/maps/search/?api=1&query=${q}`;
  $('waze').href = ll ? `https://waze.com/ul?ll=${ll}&navigate=yes` : `https://waze.com/ul?q=${q}&navigate=yes`;
  $('uber').href = ll ? `https://m.uber.com/ul/?action=setPickup&pickup=my_location&dropoff[latitude]=${ll.split(',')[0]}&dropoff[longitude]=${ll.split(',')[1]}&dropoff[nickname]=${encodeURIComponent(g.nome || 'Igreja')}` : `https://m.uber.com/ul/?action=setPickup&pickup=my_location&dropoff[formatted_address]=${q}`;
  if (g.aviso) { $('aviso').textContent = g.aviso; $('aviso').hidden = false; }
  $('rodape').innerHTML = `<span><b>${esc(g.nome)}</b> • <a href="#chegar">${esc(g.endereco)}</a></span><span><a href="#cremos">Em que cremos</a></span>` +
    (g.instagram ? `<span><a href="https://instagram.com/${esc(g.instagram)}" target="_blank" rel="noopener">Instagram @${esc(g.instagram)}</a></span>` : '') +
    (g.link_whatsapp ? `<span><a href="${esc(g.link_whatsapp)}" target="_blank" rel="noopener">Grupo de avisos no WhatsApp</a></span>` : '') +
    (g.link_dizimo ? `<span><a href="${esc(g.link_dizimo)}" target="_blank" rel="noopener">Dízimos e ofertas</a></span>` : '');

  // destaques
  $('dest-sub').textContent = de.subtitulo || '';
  $('dest').innerHTML = (de.anuncios || []).map(a => `<article class="ann">${a.imagem ? `<div class="ph${a.arte_inteira ? ' contain' : ''}"><img src="${img(a.imagem)}" alt="${esc(a.titulo)}" loading="lazy"></div>` : ''}<div class="t">${a.quando ? `<span class="when">${esc(a.quando)}</span>` : ''}<h3>${esc(a.titulo)}</h3><p>${esc(a.texto)}</p>${(a.botoes || []).length ? `<div class="btns">${a.botoes.map((b, i) => `<a class="btn${i ? '' : ' primary'}" href="${esc(b.link)}" target="_blank" rel="noopener">${esc(b.texto)}</a>`).join('')}</div>` : ''}</div></article>`).join('') || '<div class="empty">Os destaques da semana vão aparecer aqui.</div>';

  // pregadores
  $('preg').innerHTML = (pr.pregadores || []).map(p => `<div class="pr">${p.foto ? `<img src="${img(p.foto)}" alt="Foto de ${esc(p.nome)}" loading="lazy">` : `<div class="leader"><div class="ini">${iniciais(p.nome)}</div></div>`}<span class="day">${esc(p.dia)}</span><h3>${esc(p.nome)}</h3><span class="role">${esc(p.funcao)}</span><span class="role">${esc(p.horario)}</span></div>`).join('');

  renderAgenda(ag);

  // meditação
  renderMedAnt((me.anteriores || []).filter(m => m.titulo || m.texto));
  $('medit').innerHTML = `<span class="tag">🙏 Meditação do pôr do sol${me.data ? ' • ' + esc(me.data) : ''}</span><h3>${esc(me.titulo)}</h3>${me.imagem ? `<img src="${img(me.imagem)}" alt="" style="border-radius:16px">` : ''}<p class="texto">${esc(me.texto)}</p>`;

  renderApps(g);

  // líderes
  $('lid-intro').textContent = li.introducao || '';
  const deps = li.departamentos || [];
  $('lideres').innerHTML = (li.foto_grupo ? `<figure class="lid-grupo"><img src="${img(li.foto_grupo)}" alt="Líderes da igreja" loading="lazy">${li.legenda_foto ? `<figcaption>${esc(li.legenda_foto)}</figcaption>` : ''}</figure>` : '')
    + (deps.length ? `<div class="depgrid">${deps.map(d => `<div class="card depcard${(d.nomes || []).some(n => (li.fotos || {})[n.replace(/\s*\(.*\)\s*$/, '')]) ? ' hasf' : ''}">${d.foto ? `<img class="depfoto" src="${img(d.foto)}" alt="Foto: ${esc(d.departamento)}" loading="lazy">` : ''}<h3>${esc(d.departamento)}</h3>${d.cargo ? `<span class="cargo">${esc(d.cargo)}</span>` : ''}<ul>${(d.nomes || []).map(n => { const f = (li.fotos || {})[n.replace(/\s*\(.*\)\s*$/, '')]; return `<li${f ? ' class="cf"' : ''}>${f ? `<img src="${img(f)}" alt="" loading="lazy">` : ''}<span>${esc(n)}</span></li>`; }).join('')}</ul></div>`).join('')}</div>`
      : '<div class="empty">Os líderes de cada departamento vão aparecer aqui. 📷</div>');

  // receitas
  $('receitas').innerHTML = (re.receitas || []).map(r => `<div class="card">${r.imagem ? `<img src="${img(r.imagem)}" alt="" style="border-radius:16px">` : ''}<span class="tag">${esc(r.categoria)}</span><h3>${esc(r.titulo)}</h3>${r.indicado ? `<p class="indicado"><b>Indicado para:</b> ${esc(r.indicado)}</p>` : ''}<p style="white-space:pre-line">${esc(r.texto)}</p>${r.fonte ? `<p class="hint">${esc(r.fonte)}</p>` : ''}</div>`).join('');
  $('receitas-aviso').textContent = re.aviso || ''; $('receitas-aviso').hidden = !re.aviso;

  // ASA
  $('asa-oque').textContent = asa.o_que_e || '';
  $('asa-areas').innerHTML = (asa.areas || []).map(a => `<div class="card"><span class="tag">${esc(a.etiqueta)}</span><h3>${esc(a.titulo)}</h3><p>${esc(a.texto)}</p></div>`).join('');
  $('asa-benef').innerHTML = (asa.beneficios || []).map(b => `<li>${esc(b.texto)}</li>`).join('');
  $('asa-ajuda').textContent = asa.como_ajudar || '';
  $('asa-contato').textContent = asa.dias_e_contato || '';

  // clubes
  $('clubes').innerHTML = renderClube(cl.desbravadores, 'dbv', 'imagens/logo-desbravadores.jpg', 'Clube de Desbravadores') + renderClube(cl.aventureiros, 'avt', 'imagens/logo-aventureiros.jpg', 'Clube de Aventureiros');
  setupClubes(cl);

  // notícias
  $('noticias').innerHTML = (no.noticias || []).map(n => `<div class="card">${n.imagem ? `<img src="${img(n.imagem)}" alt="" style="border-radius:16px">` : ''}<span class="tag">${esc(n.data)}</span><h3>${esc(n.titulo)}</h3><p style="white-space:pre-line">${esc(n.texto)}</p>${(n.galeria || []).length ? `<div class="ngal">${n.galeria.map(f => `<a href="${img(f)}" target="_blank" rel="noopener"><img src="${img(f)}" alt="" loading="lazy"></a>`).join('')}</div>` : ''}</div>`).join('') || '<div class="empty">As notícias da igreja vão aparecer aqui. 📰</div>';
}

// ---------- Cartão de conexão (visitantes) ----------
// As respostas vão para um Formulário Google da igreja. As opções abaixo precisam ser
// iguais, letra por letra, às opções do formulário.
const CX = [
  {k: 'nome', q: 'Muito prazer! Como podemos te chamar?', t: 'text', req: true, ph: 'Seu nome'},
  {k: 'como_conheceu', q: 'Como você conheceu a nossa igreja?', t: 'radio', req: true, o: ['Convite de um amigo ou familiar', 'Instagram ou redes sociais', 'Passei em frente', 'Num evento da igreja', 'Outro']},
  {k: 'whatsapp', q: 'Qual o seu WhatsApp?', h: 'Só para a gente poder falar com você. Não passamos para ninguém.', t: 'tel', ph: '(51) 9 0000-0000'},
  {k: 'bairro', q: 'Em que bairro e cidade você mora?', t: 'text', ph: 'Ex.: Canudos, Novo Hamburgo'},
  {k: 'estudo_biblico', q: 'Você já fez algum estudo bíblico?', t: 'radio', o: ['Sim', 'Não', 'Estou fazendo agora']},
  {k: 'contato', q: 'Podemos manter contato com você?', t: 'radio', req: true, o: ['Sim, pode me chamar', 'Agora não, obrigado']},
  {k: 'proximo_passo', q: 'Qual seria um bom próximo passo para você?', h: 'Escolha quantos quiser, ou nenhum. Sem pressa.', t: 'check', o: ['🙏 Gostaria que orassem por mim', '💬 Gostaria de conversar com o pastor', '👥 Gostaria de participar de um Pequeno Grupo', '📖 Gostaria de estudar a Bíblia', '🏠 Gostaria de receber uma visita']},
  {k: 'oracao', q: 'Tem algum pedido de oração no seu coração?', h: 'Opcional. Vamos orar por você com carinho.', t: 'area', ph: 'Escreva aqui…'}
];
const CLUBES_OP = ['Clube de Desbravadores (10 a 15 anos)', 'Clube de Aventureiros (6 a 9 anos)'];
const CLUBE = [
  {k: 'clube', q: 'Em qual clube você quer participar?', t: 'radio', req: true, o: CLUBES_OP},
  {k: 'nome', q: 'Qual o nome da criança ou do adolescente?', t: 'text', req: true, ph: 'Nome completo'},
  {k: 'idade', q: 'Quantos anos ele ou ela tem?', t: 'text', req: true, ph: 'Ex.: 11 anos'},
  {k: 'responsavel', q: 'Qual o nome do pai, da mãe ou do responsável?', t: 'text', req: true, ph: 'Nome do responsável'},
  {k: 'whatsapp', q: 'Qual o WhatsApp do responsável?', h: 'Só a diretoria do clube vai usar, para falar sobre a matrícula.', t: 'tel', req: true, ph: '(51) 9 0000-0000'},
  {k: 'igreja', q: 'A família já frequenta a nossa igreja?', t: 'radio', o: ['Sim, somos membros', 'Frequentamos, mas não somos membros', 'Ainda não']},
  {k: 'duvida', q: 'Tem alguma dúvida sobre o clube?', h: 'Opcional. A diretoria responde quando entrar em contato.', t: 'area', ph: 'Escreva aqui…'}
];

// Motor dos formulários passo a passo (Muito prazer e clubes), que usam a mesma janela.
let cxAbrir = null;
function setupFormularios() {
  const box = $('cx'), form = $('cx-form'), base = form.innerHTML;
  let fl = null, ans = {}, i = 0;
  function step() {
    const S = fl.steps, s = S[i];
    $('cx-n').textContent = `${i + 1} de ${S.length}`;
    $('cx-prog').style.width = `${(i / S.length) * 100}%`;
    $('cx-q').textContent = s.q + (s.req ? ' *' : '');
    $('cx-h').textContent = s.h || ''; $('cx-h').hidden = !s.h;
    $('cx-err').hidden = true; $('cx-back').hidden = i === 0;
    $('cx-ok').textContent = i === S.length - 1 ? 'Enviar 💛' : 'Continuar →';
    const v = ans[s.k];
    if (s.t === 'radio' || s.t === 'check') {
      const type = s.t === 'radio' ? 'radio' : 'checkbox';
      $('cx-a').innerHTML = `<div class="cx-ops">${s.o.map((o, j) => `<label class="cx-op"><input type="${type}" name="op" value="${esc(o)}"${(Array.isArray(v) ? v.includes(o) : v === o) ? ' checked' : ''}><span class="cx-l">${String.fromCharCode(65 + j)}</span><span>${esc(o)}</span></label>`).join('')}</div>`;
    } else if (s.t === 'area') {
      $('cx-a').innerHTML = `<textarea class="cx-in-t" rows="4" placeholder="${esc(s.ph)}">${esc(v || '')}</textarea>`;
    } else {
      $('cx-a').innerHTML = `<input class="cx-in-t" type="${s.t === 'tel' ? 'tel' : 'text'}" placeholder="${esc(s.ph)}" value="${esc(v || '')}" ${s.t === 'tel' ? 'inputmode="tel" autocomplete="tel"' : ''}>`;
    }
    const f = $('cx-a').querySelector('input,textarea'); if (f && s.t !== 'radio' && s.t !== 'check') f.focus();
  }
  function read() {
    const s = fl.steps[i];
    if (s.t === 'radio') { const c = form.querySelector('input:checked'); return c ? c.value : ''; }
    if (s.t === 'check') return [...form.querySelectorAll('input:checked')].map(c => c.value);
    return form.querySelector('.cx-in-t').value.trim();
  }
  async function enviar() {
    const cfg = fl.cfg, ids = cfg.campos_google || {}, fd = new FormData();
    fl.steps.forEach(s => { const v = ans[s.k], id = ids[s.k]; if (!id || v == null || v === '') return; (Array.isArray(v) ? v : [v]).forEach(x => fd.append(id.startsWith('entry.') ? id : 'entry.' + id, x)); });
    if (fl.pronto) { try { await fetch(cfg.link_formulario_google.replace(/\/viewform.*$/, '/formResponse'), {method: 'POST', mode: 'no-cors', body: fd}); } catch (e) {} }
    $('cx-prog').style.width = '100%';
    form.innerHTML = fl.obrigado(ans);
  }
  form.addEventListener('submit', e => {
    e.preventDefault();
    const s = fl.steps[i], v = read();
    if (s.req && (!v || (Array.isArray(v) && !v.length))) { $('cx-err').textContent = 'Essa resposta é importante para nós. 🙂'; $('cx-err').hidden = false; return; }
    ans[s.k] = v;
    if (i < fl.steps.length - 1) { i++; step(); } else enviar();
  });
  form.addEventListener('click', e => { if (e.target.id === 'cx-back') { ans[fl.steps[i].k] = read(); if (i > 0) { i--; step(); } } });
  const fechar = () => { box.hidden = true; document.body.style.overflow = ''; };
  $('cx-x').addEventListener('click', fechar);
  addEventListener('keydown', e => { if (e.key === 'Escape' && !box.hidden) fechar(); });
  cxAbrir = (flow, inicial) => {
    if (fl !== flow || form.querySelector('#cx-q') == null) { ans = {...(inicial || {})}; i = 0; }
    fl = flow; form.innerHTML = base; box.hidden = false; document.body.style.overflow = 'hidden'; step();
  };
}

function setupConexao(cfg, g) {
  const pronto = cfg.ativo && cfg.link_formulario_google;
  const preview = cfg.mostrar_previa || /preview-conexao/.test(location.search);
  if (!pronto && !preview) return;
  $('conexao-tit').textContent = cfg.titulo || 'Muito prazer!';
  $('conexao-cha').textContent = cfg.chamada || 'Primeira vez conosco? Clique aqui';
  $('conexao-btn').hidden = false;
  const flow = {steps: CX, cfg, pronto, obrigado: ans => {
    const nome = (ans.nome || '').split(' ')[0];
    return `<span class="cx-n">Pronto!</span><h2>Obrigado${nome ? ', ' + esc(nome) : ''}! 💛</h2><p class="cx-h">Ficamos muito felizes com a sua visita. ${ans.contato && ans.contato.startsWith('Sim') ? 'Alguém da nossa igreja vai falar com você em breve.' : 'Volte sempre: aqui é a sua casa também.'}</p>${g.link_whatsapp ? `<div class="cx-nav"><a class="btn primary" href="${esc(g.link_whatsapp)}" target="_blank" rel="noopener">Entrar no grupo de avisos</a></div>` : ''}`;
  }};
  $('conexao-btn').addEventListener('click', () => cxAbrir(flow));
}

function setupClubes(cl) {
  const cfg = cl.inscricao || {};
  const pronto = cfg.ativo && cfg.link_formulario_google;
  const preview = cfg.mostrar_previa || /preview-conexao/.test(location.search);
  if (!pronto && !preview) return;
  const flow = {steps: CLUBE, cfg, pronto, obrigado: ans => {
    const nome = (ans.nome || '').split(' ')[0], clube = (ans.clube || '').split(' (')[0];
    return `<span class="cx-n">Inscrição enviada!</span><h2>Que alegria${nome ? ' ter ' + esc(nome) : ''} com a gente! ⛺</h2><p class="cx-h">A diretoria do ${esc(clube || 'clube')} vai chamar no WhatsApp do responsável para combinar a matrícula.</p>`;
  }};
  document.querySelectorAll('.club-cta').forEach(b => { b.hidden = false; b.addEventListener('click', () => cxAbrir(flow, {clube: CLUBES_OP[+b.dataset.i]})); });
}

// ---------- Abas ----------
const views = ['inicio','pregadores','agenda','chegar','pordosol','apps','lideres','receitas','asa','clubes','noticias','fotos','cremos'];
function show() {
  const h = location.hash.slice(1), v = views.includes(h) ? h : 'inicio';
  views.forEach(n => { $('v-' + n).hidden = n !== v; });
  document.querySelectorAll('nav.tabs a').forEach(l => { if (l.getAttribute('href') === '#' + v) { l.setAttribute('aria-current', 'page'); l.scrollIntoView({block: 'nearest', inline: 'nearest'}); } else l.removeAttribute('aria-current'); });
}
addEventListener('hashchange', () => { show(); scrollTo({top: document.querySelector('nav.tabs').offsetTop, behavior: 'smooth'}); });
show();
main();
