/* Visual dashboard, action plan, search history, notes, search ranking. Draws only real data. */
'use strict';
(function () {
  const V = MI.views, E = MI.engine, S = MI.services, x = V.esc;
  const get = (k, f) => { try { return JSON.parse(localStorage.getItem('ashford_mi_v1:' + k)) || f; } catch (e) { return f; } };
  const put = (k, v) => { try { localStorage.setItem('ashford_mi_v1:' + k, JSON.stringify(v)); } catch (e) {} };
  const num = s => { const n = parseFloat(String(s || '').replace(/[^0-9.\-]/g, '')); return isFinite(n) ? n : null; };
  const panel = (t, body, wide) => `<section class="vz${wide ? ' wide' : ''}"><h3>${t}</h3>${body}</section>`;
  const meter = (a, total, label) => `<div class="meter"><i style="width:${total ? 100 * a / total : 0}%"></i></div><p class="meta">${x(label)}</p>`;

  function spark(o) {
    const v = o.map(p => p.value), lo = Math.min(...v), hi = Math.max(...v);
    const pts = v.map((y, i) => `${(i * 200 / (v.length - 1 || 1)).toFixed(1)},${(44 - (hi === lo ? 20 : 40 * (y - lo) / (hi - lo))).toFixed(1)}`).join(' ');
    return `<svg viewBox="0 0 200 48" preserveAspectRatio="none" role="img" aria-label="Recent readings"><polyline points="${pts}"/></svg>`;
  }
  function bars(d) {
    return d.expectations.map(r => {
      const vals = [['Actual', r.actual], ['Forecast', r.forecast], ['Previous', r.previous]].map(([l, s]) => [l, s, num(s)]).filter(a => a[2] !== null);
      const max = Math.max(...vals.map(a => Math.abs(a[2])), 0) || 1;
      return `<p><b>${x(r.indicator)}</b></p>` + vals.map(([l, s, n]) => `<div class="bar"><span>${l}</span><div><i class="${l}" style="width:${100 * Math.abs(n) / max}%"></i></div><b>${x(s)}</b></div>`).join('');
    }).join('');
  }
  const heat = d => `<div class="heat">${MI.ASSETS.map(a => {
    const dirs = [...new Set(d.impacts.filter(i => i.asset === a.id).map(i => i.dir))];
    const dir = dirs.length > 1 ? 'two-way' : dirs[0] || 'none';
    const mark = { up: '▲', down: '▼', 'two-way': '↔', none: '·' }[dir];
    return `<div class="${dir}" title="${x(d.impacts.filter(i => i.asset === a.id).map(i => i.why).join(' '))}"><b>${mark}</b>${x(a.id === 'inr' ? 'USD/INR' : a.label)}</div>`;
  }).join('')}</div>`;
  const chain = d => `<ol class="chain">${String(d.mechanism || (MI.FRAMEWORKS[d.framework] || {}).mechanism || '').split(/→|->|;|\.\s+/).filter(s => s.trim()).slice(0, 5).map(s => `<li>${x(s.trim())}</li>`).join('')}</ol>`;

  function balance(d, ctx) {
    return d.scenarios.map((s, n) => {
      const seen = (list, side) => list.filter((q, i) => E.signalStatus(q, d, ctx.data).state === 'met' || ctx.marks[`${d.id}:${n}:${side}:${i}`] === 'met').length;
      const a = seen(s.confirm, 'c'), b = seen(s.invalidate, 'x');
      return `<p><b>${x(s.name)}</b></p><div class="tug"><i style="flex:${a}"></i><em style="flex:${a || b ? 0 : 1}"></em><u style="flex:${b}"></u></div><p class="meta">${a} supporting · ${b} against</p>`;
    }).join('') || '<p class="meta">No scenarios available.</p>';
  }

  const HORIZON = {
    intraday: ['Intraday', 'Check at the release, then after the first hour. Let the first spike settle.'],
    swing: ['Days to weeks', 'Check once a day at the close. Headlines alone do not change the reading.'],
    position: ['Months', 'Review weekly and at each related data release.']
  };
  function plan(d) {
    const h = get('horizon', 'swing'), s = d.scenarios[0];
    const list = a => `<ul>${a.map(t => `<li>${x(t)}</li>`).join('') || '<li>Define this yourself before acting.</li>'}</ul>`;
    return panel('Preparation plan', `<div class="tabs">${Object.keys(HORIZON).map(k => `<button data-horizon="${k}" aria-pressed="${k === h}">${HORIZON[k][0]}</button>`).join('')}</div>
      <p>${HORIZON[h][1]}</p><div class="steps">
      <div><h4>1. Watch</h4>${list([...(s ? s.confirm.map(q => q.text) : []), ...d.upcoming.map(u => `${u.what} ${u.when || ''}`)])}</div>
      <div><h4>2. Act only if</h4>${list(s && s.confirm[0] ? [`Your own setup appears and this is observed: ${s.confirm[0].text}`] : [])}</div>
      <div><h4>3. You are wrong if</h4>${list(s ? s.invalidate.map(q => q.text) : [])}</div></div>
      <h4>Your Commit Sheet</h4><textarea data-note="${x(d.id)}" rows="3" placeholder="Thesis, trigger, invalidation, amount at risk">${x(get('notes', {})[d.id] || '')}</textarea>
      <p class="meta">Saved in this browser as you type. Preparation only, not a trade signal.</p>`, true);
  }

  const text = V.analysis;
  V.analysis = function (ctx) {
    const d = ctx.devs.find(q => q.id === ctx.selected) || ctx.devs[0];
    if (!d) return text(ctx);
    const sup = E.support(d), keys = [...new Set(d.impacts.map(i => (MI.ASSETS.find(a => a.id === i.asset) || {}).series))];
    const charts = keys.filter(k => (ctx.data[k] || []).length > 1).slice(0, 4).map(k => { const o = ctx.data[k]; return `<div><b>${x(MI.SERIES.find(s => s.key === k).label)} ${x(o[o.length - 1].value)}</b>${spark(o)}<p class="meta">${x(o[0].date)} to ${x(o[o.length - 1].date)}</p></div>`; }).join('');
    const release = d.expectations.length;
    return `<h1 class="view-title">${x(d.title)}</h1><p class="lead">${x(d.what)}</p><div class="dash">
      ${panel('Priority', `<div class="big">${x(d.priority.level)}</div><p class="meta">${x(d.priority.reasons.join('. '))}</p>`)}
      ${panel('Evidence in source', `<div class="big">${sup.verified}/${sup.total}</div>${meter(sup.verified, sup.total, 'facts matched to your text')}`)}
      ${release ? panel('Expected vs actual', bars(d), true) : panel('How it travels', chain(d), true)}
      ${panel('Asset pressure', heat(d), true)}
      ${panel('Scenario balance', balance(d, ctx))}
      ${panel('Market readings', charts || '<p class="meta">Load readings under <a href="#data">Market data</a> to see charts.</p>')}
      ${plan(d)}</div><details class="full"><summary>Read the full analysis and evidence</summary>${text(ctx)}</details>`;
  };

  V.desk = function (ctx) {
    const notes = Object.entries(get('notes', {})).filter(n => n[1]);
    return `<h1 class="view-title">My desk</h1><p class="lead">Your searches and notes, kept in this browser.</p>
      <div class="box"><h3>Recent searches</h3>${get('hist', []).map(h => `<button class="chip" data-search="${x(h.q)}">${x(h.q)} <small>${x(h.at)}</small></button>`).join('') || '<p>No searches yet.</p>'}</div>
      <div class="box"><h3>Commit Sheets</h3>${notes.map(([id, n]) => { const d = ctx.devs.find(q => q.id === id); return `<p>${d ? `<button class="linkbtn" data-open="${x(id)}">${x(d.title)}</button>` : 'Deleted development'}<br>${x(n)}</p>`; }).join('') || '<p>No notes yet.</p>'}</div>`;
  };

  const ALIAS = { fed: 'Fed OR FOMC OR "Federal Reserve"', oil: 'oil OR crude OR OPEC', gold: 'gold OR bullion', rbi: 'RBI OR "Reserve Bank of India"', rupee: 'rupee OR USDINR', bitcoin: 'bitcoin OR BTC', nifty: 'Nifty OR Sensex' };
  const ANGLES = [['Policy', /rate|central bank|fed|rbi|policy|tariff|regulat/i], ['Geopolitics', /war|sanction|ceasefire|attack|opec|election/i], ['Data', /inflation|cpi|gdp|payroll|unemployment|pmi/i], ['Companies', /shares|earnings|profit|merger|company/i], ['Price action', /price|rall|fall|surge|drop|close/i]];
  const fetchNews = S.fetchNews;
  S.fetchNews = async function (q) {
    put('hist', [{ q, at: new Date().toISOString().slice(0, 10) }, ...get('hist', []).filter(h => h.q !== q)].slice(0, 20));
    const words = q.toLowerCase().split(/\s+/).filter(w => w.length > 1), key = words.join(' ');
    const terms = ALIAS[key] ? ALIAS[key].split(' OR ').map(t => t.replace(/"/g, '').toLowerCase()) : words;
    const res = await fetchNews(ALIAS[key] || (words.length > 1 ? words.join(' AND ') : q));
    const hit = (s, t) => new RegExp('\\b' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i').test(s);
    const seen = new Set();
    return res.map(a => {
      const score = terms.reduce((n, t) => n + (hit(a.title, t) ? 3 : 0) + (hit(a.description, t) ? 1 : 0), 0);
      const angle = (ANGLES.find(g => g[1].test(a.title)) || ['Other'])[0];
      return Object.assign(a, { score, angle });
    }).filter(a => { const k = a.title.toLowerCase().replace(/\W/g, '').slice(0, 60); const ok = a.score > 0 && !seen.has(k); seen.add(k); return ok; })
      .sort((a, b) => b.score - a.score);
  };

  document.addEventListener('input', e => { const id = e.target.dataset.note; if (id) { const n = get('notes', {}); n[id] = e.target.value; put('notes', n); } });
  document.addEventListener('click', e => {
    const t = e.target.closest('button'); if (!t) return;
    if (t.dataset.horizon) { put('horizon', t.dataset.horizon); window.dispatchEvent(new Event('hashchange')); }
    if (t.dataset.search) { document.querySelector('#newsQuery').value = t.dataset.search; document.querySelector('#newsForm').requestSubmit(); }
  });
})();
