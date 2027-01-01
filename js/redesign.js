/* Visual-first screens: key takeaway, cards, tables, explain-on-demand. */
'use strict';
(function () {
  const V = MI.views, E = MI.engine, x = V.esc, A = MI.ASSETS;
  const name = id => (A.find(a => a.id === id) || { label: id }).label;
  const label = id => id === 'inr' ? 'USD/INR' : name(id);
  const open = d => `<button class="linkbtn head" data-open="${x(d.id)}">${x(d.title)}</button>`;
  const why = (body, t) => `<details class="why"><summary>${t || 'Explain'}</summary><div>${body}</div></details>`;
  const take = (main, care) => `<aside class="take"><b>Key takeaway</b><p>${x(main)}</p><small>Before you act: ${x(care || 'check your own setup, invalidation and risk. This is not a signal.')}</small></aside>`;
  const after = (html, t) => html.replace('</h1>', '</h1>' + t);
  const num = i => `<span class="num">${String(i + 1).padStart(2, '0')}</span>`;
  const chips = d => d.impacts.slice(0, 5).map(i => `<span class="chip2 ${i.dir}">${{ up: '▲', down: '▼' }[i.dir] || '↔'} ${x(label(i.asset))}</span>`).join('');
  const split = (a, b) => `<div class="split" role="img" aria-label="${a} against ${b}"><i style="flex:${a}">${a ? '▲ ' + a : ''}</i><em style="flex:${a + b ? 0 : 1}"></em><u style="flex:${b}">${b ? '▼ ' + b : ''}</u></div>`;
  const pressure = (devs, id) => devs.slice(0, 30).flatMap(d => d.impacts.filter(i => i.asset === id).map(i => ({ d, i })));
  const count = (h, dir) => h.filter(q => q.i.dir === dir).length;
  const first = d => d && d.scenarios[0] && d.scenarios[0].confirm[0];

  V.brief = ctx => {
    const order = ['Major', 'Context', 'Low relevance'];
    const devs = [...ctx.devs].sort((a, b) => order.indexOf(a.priority.level) - order.indexOf(b.priority.level)).slice(0, 24);
    if (!devs.length) return '<h1 class="view-title">Briefing</h1>' + take('Nothing analysed yet. Search the news, paste an article or load the demo.');
    const top = devs[0], n = l => devs.filter(d => d.priority.level === l).length;
    return '<h1 class="view-title">Briefing</h1>' + take(`Start with “${top.title}”.${first(top) ? ' Watch for: ' + first(top).text : ''}`) +
      `<div class="stats">${order.map(l => `<div><b>${n(l)}</b>${l}</div>`).join('')}</div>` +
      devs.map((d, i) => `<article class="card ${d.priority.level === 'Major' ? 'hot' : ''}">${num(i)}<div>${open(d)}<p class="meta">${x(d.priority.level)} · ${x(d.date.slice(0, 10))} · ${x(d.source.label)}</p><div>${chips(d)}</div>${why(`<p>${x(d.what)}</p><p class="meta">${x(d.priority.reasons.join('. '))}</p>`)}</div></article>`).join('');
  };

  V.assets = ctx => {
    const rows = A.map(a => { const h = pressure(ctx.devs, a.id); return { a, h, up: count(h, 'up'), down: count(h, 'down'), r: (ctx.data[a.series] || []).slice(-1)[0] }; });
    const busy = [...rows].sort((p, q) => q.h.length - p.h.length)[0];
    return '<h1 class="view-title">Cross-asset map</h1>' + take(busy.h.length ? `${label(busy.a.id)} has the most recorded drivers (${busy.up} up, ${busy.down} down).` : 'No recorded development affects any asset yet.', 'counts show how many drivers were recorded, not how strong they are.') +
      `<div class="box scroll"><table class="grid"><tr><th>Asset</th><th>Latest</th><th>Up vs down drivers</th><th></th></tr>${rows.map(q => `<tr><td><b>${x(label(q.a.id))}</b></td><td>${q.r ? x(q.r.value) : '—'}</td><td>${split(q.up, q.down)}</td><td>${q.h.length ? why(q.h.slice(0, 5).map(h => `<p>${h.i.dir === 'up' ? '▲' : h.i.dir === 'down' ? '▼' : '↔'} ${x(h.i.why)}<br>${open(h.d)}</p>`).join('')) : ''}</td></tr>`).join('')}</table></div>`;
  };

  V.watch = ctx => {
    const devs = ctx.devs.filter(d => d.scenarios.length).slice(0, 15);
    return '<h1 class="view-title">What to monitor</h1>' + take(first(devs[0]) ? 'First thing to watch: ' + first(devs[0]).text : 'Nothing to monitor yet.', 'one observation does not confirm a scenario.') +
      devs.map((d, i) => `<article class="card">${num(i)}<div>${open(d)}<ol class="checks">${d.scenarios[0].confirm.map(s => `<li>${x(s.text)}</li>`).join('')}${d.upcoming.map(u => `<li>${x(u.what)} <small>${x(u.when)}</small></li>`).join('')}</ol>${why(d.scenarios.map((s, n) => { const seen = (l, k) => l.filter((q, j) => E.signalStatus(q, d, ctx.data).state === 'met' || ctx.marks[`${d.id}:${n}:${k}:${j}`] === 'met').length; return `<p><b>${x(s.name)}</b></p>${split(seen(s.confirm, 'c'), seen(s.invalidate, 'x'))}<p class="meta">Wrong if: ${x(s.invalidate.map(q => q.text).join('; '))}</p>`; }).join(''), 'Scenarios and evidence')}</div></article>`).join('');
  };

  const versus = (title, a, b, body) => `<article class="vs"><h3>${title}</h3><div><span>${a}</span><b>VS</b><span>${b}</span></div>${why(body)}</article>`;
  V.conflicts = ctx => {
    const market = E.marketConflicts(ctx.data), stories = E.narrativeConflicts(ctx.devs), stated = ctx.devs.flatMap(d => d.conflicts.map(c => ({ c, d }))).slice(0, 10);
    const total = market.length + stories.length + stated.length;
    return '<h1 class="view-title">Conflicting signals</h1>' + take(total ? `${total} conflict${total > 1 ? 's' : ''} found. Treat the affected assets as unsettled until price picks a side.` : 'No conflicts found in what has been recorded.', 'no conflict found does not mean none exists.') +
      market.map(m => versus(x(m.title), x(m.evidence[0] || ''), x(m.evidence[1] || ''), `<p>${x(m.usual)}</p><p>Possible reason: ${x(m.reason)}</p>`)).join('') +
      stories.map(s => versus(x(label(s.asset)), '▲ ' + open(s.up), '▼ ' + open(s.down), `<p>Facts matched to source: ${E.support(s.up).verified} up, ${E.support(s.down).verified} down. This measures documentation, not strength.</p>`)).join('') +
      stated.map(({ c, d }) => versus(open(d), x(c.sideA), x(c.sideB), `<p>${x(c.reason)}</p><p>Better supported: ${x(c.stronger)}</p>`)).join('');
  };

  const dash = V.analysis;
  const HELP = { 'Priority': 'How much this is likely to matter, with the reasons shown.', 'Evidence in source': 'How many extracted facts appear word for word in your text. It does not prove they are true.', 'Expected vs actual': 'Markets react to the gap between the result and the forecast.', 'How it travels': 'The usual chain from this news to prices. It can break.', 'Asset pressure': 'Direction of pressure, not a price forecast.', 'Scenario balance': 'Observed signals for and against each scenario.', 'Market readings': 'Recent values from the data you loaded.' };
  V.analysis = ctx => {
    const d = ctx.devs.find(q => q.id === ctx.selected) || ctx.devs[0], html = dash(ctx);
    if (!d) return html;
    const up = d.impacts.filter(i => i.dir === 'up').map(i => label(i.asset)), dn = d.impacts.filter(i => i.dir === 'down').map(i => label(i.asset));
    const msg = [up.length && 'Upward pressure: ' + [...new Set(up)].join(', '), dn.length && 'Downward pressure: ' + [...new Set(dn)].join(', '), first(d) && 'Confirm with: ' + first(d).text].filter(Boolean).join('. ') || d.what;
    return after(html.replace(/<p class="lead">([\s\S]*?)<\/p>/, (m, t) => why(t, 'What happened?')).replace(/<h3>([^<]+)<\/h3>/g, (m, t) => HELP[t] ? m + why(HELP[t]) : m), take(msg, d.scenarios[0] && d.scenarios[0].invalidate[0] ? 'reconsider if ' + d.scenarios[0].invalidate[0].text : ''));
  };

  const wrap = (k, msg) => { const f = V[k]; V[k] = ctx => after(f(ctx), take(...msg(ctx))); };
  wrap('timeline', c => [c.devs.length ? `${c.devs.length} developments recorded. Latest: ${[...c.devs].sort((a, b) => b.date.localeCompare(a.date))[0].title}` : 'Nothing recorded yet.']);
  wrap('data', c => [`${MI.SERIES.filter(s => (c.data[s.key] || []).length).length} of ${MI.SERIES.length} market series loaded.`, 'check each reading’s date. Official data can lag.']);
  wrap('desk', () => ['Review your Commit Sheets before your next decision.', 'judge the process, not only the result.']);
})();
