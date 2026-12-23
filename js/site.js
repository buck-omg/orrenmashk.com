/* OrrenMashk site script. Content, navigation and forms all work without it. */
{
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // Menu
  const menu = $('.menu'), nav = $('.top nav');
  if (menu) {
    const set = o => { nav.classList.toggle('open', o); menu.setAttribute('aria-expanded', o); menu.textContent = o ? 'Close' : 'Menu'; };
    menu.addEventListener('click', () => set(!nav.classList.contains('open')));
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { set(false); menu.focus(); } });
    nav.addEventListener('click', e => { if (e.target.closest('a')) set(false); });
  }

  // Hero footage: paused for visitors who ask for less motion, and always pausable
  const film = $('.film video'), hold = $('.film button');
  if (film) {
    const label = () => { hold.textContent = film.paused ? 'Play footage' : 'Pause footage'; hold.classList.toggle('off', film.paused); };
    film.addEventListener('play', label); film.addEventListener('pause', label);
    hold.hidden = false;
    hold.addEventListener('click', () => film.paused ? film.play().catch(() => {}) : film.pause());
    if (!matchMedia('(prefers-reduced-motion:reduce)').matches) film.play().catch(() => {});
    label();
  }

  // Copy buttons for contracting data
  $$('[data-copy]').forEach(b => {
    b.hidden = false;
    b.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = 'Copied'; } catch { b.textContent = 'Select to copy'; }
      setTimeout(() => { b.textContent = 'Copy'; }, 2000);
    });
  });

  // Red cell view: the plan first, then the ways around it
  $$('.gap').forEach(g => {
    const sw = $('.sw', g), list = $('.finds', g);
    const view = v => { g.dataset.view = v; $$('button', sw).forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v)); };
    const pick = k => {
      if (k) g.dataset.on = k; else delete g.dataset.on;
      $$('[data-g]', g).forEach(n => n.classList.toggle('on', n.dataset.g === k));
      $$('button', list).forEach(b => b.setAttribute('aria-expanded', b.closest('li').dataset.g === k));
    };
    $$('li h3', list).forEach(h => { const b = document.createElement('button'); b.type = 'button'; b.textContent = h.textContent; h.replaceChildren(b); });
    list.classList.add('live'); sw.hidden = false; view('plan'); pick();
    sw.addEventListener('click', e => { const v = e.target.dataset.v; if (v) { view(v); pick(); } });
    list.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const k = b.closest('li').dataset.g; view('red'); pick(g.dataset.on === k ? null : k); });
  });

  // National Weather Service alerts: one national read colors the map, then each state is a lookup
  const wx = $('#alerts');
  if (wx) {
    const svg = $('svg', wx), sel = $('#state'), out = $('.out', wx), when = $('.when', wx);
    const names = Object.fromEntries([...sel.options].filter(o => o.value).map(o => [o.value, o.textContent]));
    const el = (t, x, c) => { const n = document.createElement(t); if (x != null) n.textContent = x; if (c) n.className = c; return n; };
    const level = n => /Warning/.test(n) ? 3 : /Watch/.test(n) ? 2 : 1;
    const top = s => Math.max(0, ...Object.keys(states?.[s] || {}).map(level));
    const word = ['No active alerts', 'Advisory in effect', 'Watch in effect', 'Warning in effect'];
    let states = null, saved = false;

    const read = async (query, ms) => {
      const r = await fetch(`https://api.weather.gov/alerts/active?status=actual&${query}`, { headers: { Accept: 'application/geo+json' }, signal: AbortSignal.timeout(ms) });
      if (!r.ok) throw new Error(r.status);
      const by = {};
      for (const { properties: p } of (await r.json()).features) {
        if (p.messageType === 'Cancel') continue;
        for (const s of new Set((p.geocode?.UGC || []).map(u => u.slice(0, 2)))) { by[s] ??= {}; by[s][p.event] = (by[s][p.event] || 0) + 1; }
      }
      return by;
    };
    const list = rows => { const ul = el('ul'); rows.forEach(([n, c, l]) => { const li = el('li'); li.append(el('i', null, 'l' + l), el('span', n), el('b', c)); ul.append(li); }); return ul; };
    const stamp = t => { when.textContent = saved ? `Saved copy from ${t}, shown because live data did not load.` : `Checked ${t}.`; };
    const clock = d => d.toLocaleString([], { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZoneName: 'short' });

    const draw = () => {
      const s = sel.value;
      $$('path', svg).forEach(p => { p.setAttribute('class', (states ? 'l' + top(p.dataset.s) : 'l0') + (p.dataset.s === s ? ' on' : '')); if (p.dataset.s === s) svg.append(p); });
      if (!states) return;
      if (!s) {
        const all = Object.keys(names).map(top), n = l => all.filter(x => x === l).length;
        out.replaceChildren(el('h3', `Warnings are active in ${n(3)} of ${all.length} states and territories`),
          list([['Warning: take action now', n(3), 3], ['Watch: be prepared', n(2), 2], ['Advisory: be aware', n(1), 1], ['No active alerts', n(0), 0]]));
        out.append(el('p', 'Each place is counted once, at its highest alert level.', 'note'));
        return;
      }
      const rows = Object.entries(states[s] || {}).map(([n, c]) => [n, c, level(n)]).sort((a, b) => b[2] - a[2] || b[1] - a[1]);
      out.replaceChildren(el('h3', `${names[s]}: ${word[top(s)].toLowerCase()}`));
      if (rows.length) out.append(list(rows));
      else out.append(el('p', 'The National Weather Service has no active land alerts for this area.'));
    };
    const fail = () => out.replaceChildren(el('p', 'Current alerts are not available right now. Use weather.gov/alerts for the latest.', 'msg'));

    const load = async () => {
      try { states = await read('region_type=land', 30000); stamp(clock(new Date())); }
      catch {
        if (states) return;
        if (!wx.dataset.saved) return sel.value ? one() : fail();
        try { const j = await (await fetch(wx.dataset.saved)).json(); states = j.states; saved = true; stamp(clock(new Date(j.time))); } catch { return fail(); }
      }
      draw();
    };
    // A state chosen before the national read finishes gets its own quick read
    const one = async () => {
      const s = sel.value; if (!s) return;
      out.replaceChildren(el('p', `Checking ${names[s]}.`));
      try { const by = await read(`area=${s}`, 15000); if (states || sel.value !== s) return; states = { [s]: by[s] || {} }; draw(); states = null; stamp(clock(new Date())); }
      catch { if (!states && !wx.dataset.saved) fail(); }
    };
    const choose = () => { draw(); if (!states) one(); };
    sel.addEventListener('change', choose);

    fetch(wx.dataset.map).then(r => r.json()).then(shapes => {
      svg.innerHTML = Object.entries(shapes).map(([s, d]) => `<path data-s="${s}" d="${d}" class="l0"><title>${names[s]}</title></path>`).join('');
      svg.addEventListener('click', e => { const s = e.target.closest('path')?.dataset.s; sel.value = !s || s === sel.value ? '' : s; choose(); });
      draw();
    }).catch(() => { $('.map', wx).hidden = true; });

    // Load when the section is near, then refresh every five minutes while the page is in view
    const near = new IntersectionObserver(e => {
      if (!e.some(x => x.isIntersecting)) return;
      near.disconnect(); load(); setInterval(() => { if (!document.hidden && !saved) load(); }, 300000);
    }, { rootMargin: '600px' });
    near.observe(wx);
  }

  // Readiness check: stays in this browser until the visitor sends the form
  const ready = $('#ready');
  if (ready) {
    const boxes = $$('input[type=checkbox]', ready), KEY = 'om-ready', bar = $('.bar'), sum = $('#ready-summary');
    try { (JSON.parse(localStorage.getItem(KEY)) || []).forEach(id => { const b = document.getElementById(id); if (b) b.checked = true; }); } catch {}
    bar.innerHTML = boxes.map(() => '<i></i>').join('');
    const draw = () => {
      const on = boxes.filter(b => b.checked), stages = $$('.stage', ready);
      stages.forEach(s => { const a = $$('input', s); $('h3 span', s).textContent = `${a.filter(b => b.checked).length} of ${a.length}`; });
      [...bar.children].forEach((i, n) => i.classList.toggle('on', n < on.length));
      const next = stages.find(s => $$('input', s).some(b => !b.checked));
      const gap = next && $$('input', next).find(b => !b.checked);
      $('.score strong').textContent = `${on.length} of ${boxes.length} in place`;
      $('.score p').textContent = gap ? `Next: ${gap.dataset.next}` : 'Everything on this list is in place. Send your details and we will verify them with you.';
      sum.value = on.length ? on.map(b => b.dataset.name).join('; ') : 'Not completed';
      try { localStorage.setItem(KEY, JSON.stringify(on.map(b => b.id))); } catch {}
    };
    ready.addEventListener('change', draw); draw();
  }

  // Contact links such as contact.html#operators choose the inquiry type
  const type = $('#inquiry');
  if (type) { const pick = () => { const o = [...type.options].find(o => o.dataset.k === location.hash.slice(1)); if (o) o.selected = true; }; pick(); addEventListener('hashchange', pick); }

  // Forms send in place; without script they post to the same address
  $$('form[data-send]').forEach(f => f.addEventListener('submit', async e => {
    e.preventDefault();
    const m = $('.msg', f), b = $('button[type=submit]', f), was = b.textContent;
    b.disabled = true; b.textContent = 'Sending';
    try {
      const r = await fetch(f.action, { method: 'POST', body: new FormData(f), headers: { Accept: 'application/json' } });
      if (!r.ok) throw 0;
      f.reset(); m.textContent = f.dataset.send;
    } catch { m.textContent = 'The form did not send. Your entries are still here. Try again, or write to info@orrenmashk.com.'; }
    b.disabled = false; b.textContent = was; m.focus();
  }));
}
