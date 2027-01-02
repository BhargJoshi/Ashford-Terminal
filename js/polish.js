/* Icons, ticker strip with clock, wording clean-up. */
'use strict';
(function () {
  const V = MI.views;
  Object.keys(V).filter(k => ['brief', 'analysis', 'assets', 'watch', 'conflicts'].includes(k)).forEach(k => {
    const f = V[k]; V[k] = c => f(c).replace(/([A-Z0-9][^<>;:.]*?): the opposite happens/g, 'the reverse of “$1”');
  });
  const icon = p => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="${p}"/></svg>`;
  const NAV = { brief: 'M4 5h16M4 12h16M4 19h10', analysis: 'M4 20V10M10 20V4M16 20v-7M22 20H2', assets: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z', watch: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 100 6 3 3 0 000-6', conflicts: 'M7 4L3 8l4 4M3 8h14M17 12l4 4-4 4M21 16H7', timeline: 'M12 7v5l3 2M12 3a9 9 0 100 18 9 9 0 000-18', desk: 'M6 3h12v18l-6-4-6 4z', data: 'M4 6c0-4 16-4 16 0s-16 4-16 0v12c0 4 16 4 16 0V6M4 12c0 4 16 4 16 0', settings: 'M4 7h10M18 7h2M4 17h2M10 17h10M16 5v4M8 15v4' };
  document.querySelectorAll('a[href^="#"]').forEach(a => { const p = NAV[a.getAttribute('href').slice(1)]; if (p) a.insertAdjacentHTML('afterbegin', icon(p)); });
  const top = document.querySelector('.top');
  if (!top) return;
  top.insertAdjacentHTML('beforebegin', '<div class="ticker"><div id="tape"></div><time id="clock"></time></div>');
  const tick = () => {
    const devs = MI.services.devs().slice(-15);
    const tape = MI.ASSETS.map(a => { const h = devs.flatMap(d => d.impacts.filter(i => i.asset === a.id)); const n = h.filter(i => i.dir === 'up').length - h.filter(i => i.dir === 'down').length, m = h.length - Math.abs(n); const dir = Math.abs(n) > h.filter(i => i.dir !== 'up' && i.dir !== 'down').length ? (n > 0 ? 'up' : 'down') : 'flat'; return `<span class="${dir}">${MI.views.esc(a.id === 'inr' ? 'USD/INR' : a.label)} ${{ up: '▲', down: '▼', flat: '–' }[dir]}</span>`; }).join('');
    const el = document.querySelector('#tape'); if (el.innerHTML !== tape) el.innerHTML = tape;
    document.querySelector('#clock').textContent = 'NEWS LEAN · ' + new Date().toISOString().slice(11, 19) + ' UTC';
  };
  tick(); setInterval(tick, 1000);
})();
