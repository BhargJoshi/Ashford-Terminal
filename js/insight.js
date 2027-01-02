/* Insight first: central bias, next steps, theme. Bias is counted from recorded drivers, never a call. */
'use strict';
(function () {
  const V = MI.views, E = MI.engine, x = V.esc;
  const label = id => id === 'inr' ? 'USD/INR' : (MI.ASSETS.find(a => a.id === id) || { label: id }).label;
  const hits = (devs, id) => devs.flatMap(d => d.impacts.filter(i => i.asset === id).map(i => ({ d, i })));
  const tally = (devs, id) => { const h = hits(devs, id), up = h.filter(q => q.i.dir === 'up').length, dn = h.filter(q => q.i.dir === 'down').length; return { id, h, up, dn, lean: up - dn > h.length - up - dn ? 'Bullish' : dn - up > h.length - up - dn ? 'Bearish' : 'Two-sided' }; };
  const pill = l => `<span class="pill ${l}">${{ Bullish: '▲', Bearish: '▼' }[l] || '↔'} ${l}</span>`;
  const bar = (u, d) => `<div class="split"><i style="flex:${u}">${u || ''}</i><em style="flex:${u + d ? 0 : 1}"></em><u style="flex:${d}">${d || ''}</u></div>`;
  const sig = (d, k) => d && d.scenarios[0] && d.scenarios[0][k][0] ? d.scenarios[0][k][0].text : '';
  const step = (a, b) => `<div class="either"><div class="yes"><b>If it happens</b>${x(a)}</div><div class="no"><b>If it does not</b>${x(b)}</div></div>`;
  const doNow = t => `<p class="step"><b>Your step</b> ${x(t)}</p>`;
  const take = t => `<aside class="take"><b>Key takeaway</b><p>${x(t)}</p></aside>`;

  const brief = V.brief;
  V.brief = ctx => {
    if (!ctx.devs.length) return brief(ctx);
    const devs = [...ctx.devs].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 15);
    const rows = MI.ASSETS.map(a => tally(devs, a.id)).filter(r => r.h.length).sort((a, b) => Math.abs(b.up - b.dn) - Math.abs(a.up - a.dn) || b.h.length - a.h.length).slice(0, 5);
    const clear = rows.filter(r => r.lean !== 'Two-sided').slice(0, 2);
    const head = clear.length ? clear.map(r => `${label(r.id)}: ${r.lean.toLowerCase()} lean`).join(', ') : 'No clear lean yet. Wait for one side to gain evidence.';
    const box = `<section class="insight"><h2>Central insight</h2><p class="headline">${x(head)}</p>${rows.map(r => `<div class="poss"><b>${x(label(r.id))}</b>${pill(r.lean)}${bar(r.up, r.dn)}<span><small>${r.lean === 'Two-sided' ? 'Wait for' : 'Holds if'}</small> ${x(sig(r.h[0].d, 'confirm') || 'your own setup confirms')}<br><small>Drop if</small> ${x(sig(r.h[0].d, 'invalidate') || 'price moves against it')}</span></div>`).join('')}<p class="meta">Lean = count of recorded drivers in the latest ${devs.length} items. It is a bias to test, not a call.</p></section>
      <form class="askbar" id="askBar"><input aria-label="Ask Ashford AI" placeholder="e.g. What does this news mean for gold this week, and what would prove it wrong?" required><button>Ask AI</button></form><h2 class="sect">Core points</h2>`;
    return brief(ctx).replace(/<aside class="take">[\s\S]*?<\/aside>/, box).replace(/<div class="stats">(<div>[\s\S]*?<\/div>)*<\/div>/, '');
  };

  function verdict(t, ctx, a) {
    const o = ctx.data[a.series] || [], move = o.length > 1 ? o[o.length - 1].value - o[o.length - 2].value : 0;
    const want = t.lean === 'Bullish' ? 'up' : 'down', d = (t.h.find(q => q.i.dir === want) || t.h[0] || {}).d;
    const price = !move || t.lean === 'Two-sided' ? '' : (move > 0) === (want === 'up') ? ' The latest reading agrees.' : ' The latest reading disagrees, so wait for it to turn.';
    const text = !t.h.length ? 'No news edge here. Wait for a driver.' : t.lean === 'Two-sided' ? `Wait. Drivers are mixed. Focus on: ${sig(d, 'confirm') || 'which side price accepts'}.` : `Focus on: ${sig(d, 'confirm') || 'price holding that direction'}. Look for your own setup ${want === 'up' ? 'on the upside' : 'on the downside'}; turn neutral if ${sig(d, 'invalidate') || 'price closes the other way'}.${price}`;
    const bias = t.h.length && t.lean !== 'Two-sided' ? t.lean : 'Neutral';
    return `<p class="verdict ${bias}"><b>${bias} bias</b>${x(text)}</p>`;
  }

  V.assets = ctx => `<h1 class="view-title">Cross-asset map</h1>${take('Pick an asset and test your bias against both sides before acting.')}` + MI.ASSETS.map(a => {
    const t = tally(ctx.devs, a.id), last = (ctx.data[a.series] || []).slice(-1)[0];
    const side = (dir, name) => { const h = t.h.filter(q => q.i.dir === dir), d = h[0] && h[0].d; return `<div class="${dir === 'up' ? 'yes' : 'no'}"><b>${name} case</b>${h.length ? `<p>${x(h[0].i.why)}</p><p><small>Needs</small> ${x(sig(d, 'confirm') || 'price holding that direction')}</p><p><small>Wrong if</small> ${x(sig(d, 'invalidate') || 'price closes the other way')}</p>` : '<p>No recorded driver. Do not build this bias from the news here.</p>'}</div>`; };
    return `<article class="asset"><div class="poss"><b>${x(label(a.id))}</b>${pill(t.lean)}${bar(t.up, t.dn)}<span>${last ? 'Latest ' + x(last.value) : ''}</span></div><details class="why"><summary>Build a bias</summary><div class="either">${side('up', 'Bullish')}${side('down', 'Bearish')}</div>${verdict(t, ctx, a)}</details></article>`;
  }).join('');

  V.watch = ctx => `<h1 class="view-title">What to monitor</h1>${take('Decide your response before the event, not during it.')}` + (ctx.devs.filter(d => d.scenarios.length).slice(0, 12).map(d => {
    const names = dir => d.impacts.filter(i => i.dir === dir).map(i => label(i.asset)).join(', ');
    const pressure = [names('up') && 'upside in ' + names('up'), names('down') && 'downside in ' + names('down')].filter(Boolean).join('; ');
    return `<article class="asset"><button class="linkbtn head" data-open="${x(d.id)}">${x(d.title)}</button><p><b>Watch:</b> ${x(sig(d, 'confirm'))}</p>${step(`Look for your own setup${pressure ? ' for ' + pressure : ''}. Set invalidation and risk first.`, `Stand aside and drop this bias.${sig(d, 'invalidate') ? ' Reassess if: ' + sig(d, 'invalidate') : ''}`)}</article>`;
  }).join('') || '<p>Nothing to monitor yet.</p>');

  V.conflicts = ctx => {
    const card = (t, a, b, s) => `<article class="vs"><h3>${x(t)}</h3>${doNow(s)}<div><span>${x(a)}</span><b>VS</b><span>${x(b)}</span></div></article>`;
    const list = [
      ...E.marketConflicts(ctx.data).map(m => card(m.title, m.evidence[0] || '', m.evidence[1] || '', 'Wait. Take no bias from this pair until both move the usual way on a daily close.')),
      ...E.narrativeConflicts(ctx.devs).map(s => card(label(s.asset), '▲ ' + s.up.title, '▼ ' + s.down.title, `Wait. Let ${label(s.asset)} break the range formed since this news, then test your setup in that direction only.`)),
      ...ctx.devs.flatMap(d => d.conflicts.map(c => card(d.title, c.sideA, c.sideB, sig(d, 'confirm') ? 'Monitor this before leaning either way: ' + sig(d, 'confirm') : 'Hold off until new data settles it.'))).slice(0, 10)];
    return `<h1 class="view-title">Conflicting signals</h1>${take(list.length ? 'Signals disagree. Your default step is to wait for the trigger below.' : 'No recorded conflict. Follow your plan and keep watching.')}${list.join('')}`;
  };

  const analysis = V.analysis;
  V.analysis = ctx => {
    const d = ctx.devs.find(q => q.id === ctx.selected) || ctx.devs[0];
    if (!d) return analysis(ctx);
    const reasons = `<h2 class="sect">Why this takeaway</h2><ul class="reasons">${d.impacts.map(i => `<li>${pill(i.dir === 'up' ? 'Bullish' : i.dir === 'down' ? 'Bearish' : 'Two-sided')} <b>${x(label(i.asset))}</b> ${x(i.why)}</li>`).join('') || `<li>${x(d.what)}</li>`}</ul><h2 class="sect">The evidence in charts</h2>`;
    return analysis(ctx).replace('</aside>', '</aside>' + reasons);
  };

  const theme = () => { try { return localStorage.getItem('ashford_mi_v1:theme') || 'dark'; } catch (e) { return 'dark'; } };
  V.settings = () => `<h1 class="view-title">Settings</h1><div class="box"><h3>Appearance</h3><div class="tabs">${['dark', 'light'].map(t => `<button data-theme-set="${t}" aria-pressed="${t === theme()}">${t === 'dark' ? 'Dark' : 'Light'} mode</button>`).join('')}</div></div><div class="box"><p>AI and market data are managed by Ashford. Text you analyse with AI is sent to Groq, so do not submit confidential material.</p></div>`;

  document.addEventListener('click', e => {
    const t = e.target.closest('[data-theme-set]'); if (!t) return;
    try { localStorage.setItem('ashford_mi_v1:theme', t.dataset.themeSet); } catch (err) {}
    document.documentElement.dataset.theme = t.dataset.themeSet;
    document.querySelectorAll('[data-theme-set]').forEach(b => b.setAttribute('aria-pressed', b === t));
  });
  document.addEventListener('submit', e => {
    if (e.target.id !== 'askBar') return;
    e.preventDefault();
    document.querySelector('#chatPanel').classList.remove('hidden');
    document.querySelector('#chatInput').value = e.target.querySelector('input').value;
    document.querySelector('#chatForm').requestSubmit(); e.target.reset();
  });
})();
