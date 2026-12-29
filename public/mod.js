// The mod menu buttons. This file holds no password: the server checks it and ignores everyone else.
export function createMod({ me, send, players }) {
  let key = '', on = false, panel = null, list = null, taps = [], safe = false;
  const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  const btn = (text, fn, cls = '') => el('button', { type: 'button', textContent: text, className: cls, onclick: fn });
  const toggle = (text, get, set) => { const b = btn(text, () => { set(!get()); b.setAttribute('aria-pressed', get()); }); b.setAttribute('aria-pressed', get()); return b; };
  const slider = (text, min, max, step, value, fn) => {
    const out = el('span', { textContent: value }), i = el('input', { type: 'range', min, max, step, value });
    i.oninput = () => { out.textContent = i.value; fn(+i.value); }; return el('label', {}, text + ': ', out, i);
  };
  const act = (what, v) => send({ t: 'do', do: what, v }), onPlayer = what => () => send({ t: 'do', do: what, id: +list.value });

  function close() { panel?.remove(); panel = list = null; }
  function open() {
    close(); document.exitPointerLock?.();
    panel = el('section', { id: 'mod' }, el('header', {}, el('b', { textContent: 'Mod menu' }), btn('Close', close)));
    document.body.append(panel); if (on) controls(); else login();
  }
  function login(msg = '') {
    const box = el('input', { type: 'password', placeholder: 'Password', autocomplete: 'off' }), form = el('form', {}, el('p', { textContent: msg }), box, el('p', {}, el('button', { textContent: 'Unlock' })));
    form.onsubmit = e => { e.preventDefault(); key = box.value; send({ t: 'admin', key }); }; panel.append(form); box.focus();
  }
  function controls() {
    list = el('select', { ariaLabel: 'Player' }); refresh();
    const g = (...k) => el('div', { className: 'g' }, ...k), h = t => el('h2', { textContent: t });
    panel.append(
      h('Me'), g(toggle('Fly', () => !!me.fly, v => { me.fly = v; }), toggle("Can't be tagged", () => safe, v => { safe = v; act('safe', v ? 1 : 0); })),
      slider('Speed', 1, 3, 0.25, me.speed || 1, v => { me.speed = v; }), slider('Jump power', 1, 2.5, 0.25, me.jump || 1, v => { me.jump = v; me.body.jumpMul = v; }),
      h('Pick a player'), list,
      g(btn('Make them glow', onPlayer('it')), btn('Stop their glow', onPlayer('notit')), btn('Go to them', onPlayer('goto')), btn('Bring to me', onPlayer('bring')),
        btn('Giant', () => send({ t: 'do', do: 'size', id: +list.value, v: 2.5 })), btn('Tiny', () => send({ t: 'do', do: 'size', id: +list.value, v: 0.5 })),
        btn('Normal size', () => send({ t: 'do', do: 'size', id: +list.value, v: 1 })), btn('Freeze / unfreeze', onPlayer('freeze')), btn('Reset name', onPlayer('rename')), btn('Kick', onPlayer('kick'), 'bad')),
      h('Whole room'), g(btn('Start Hot Glow', () => act('mode', 'classic')), btn('Start Glow Spread', () => act('mode', 'spread')), btn('+30 seconds', () => act('time', 30)), btn('End round', () => act('end')), btn('Spawn boss', () => send({ t: 'boss' })),
        btn('Low gravity', () => act('grav', 0.35)), btn('Normal gravity', () => act('grav', 1))),
      slider('Fill room with bots up to', 2, 12, 1, 5, v => act('bots', v)));
  }
  function refresh() {
    if (!list) return; const was = list.value; list.replaceChildren(...players().map(p => el('option', { value: p.id, textContent: p.name })));
    if ([...list.options].some(o => o.value === was)) list.value = was;
  }
  function answer(ok) {
    const first = !on; on = ok; if (!ok) key = ''; else if (safe) act('safe', 1);
    if (panel && (first || !ok)) { open(); if (!ok) panel.querySelector('p').textContent = 'Wrong password, or ADMIN_KEY is not set on the server.'; }
  }
  // After a reconnect, quietly unlock again
  function rejoin() { me.body.jumpMul = me.jump || 1; on = false; if (key) send({ t: 'admin', key }); }

  const canOpen = () => !document.getElementById('hud').hidden;
  addEventListener('keydown', e => { if (e.code === 'Backquote' && canOpen()) { e.preventDefault(); panel ? close() : open(); } });
  document.getElementById('clock').addEventListener('pointerup', () => { const n = Date.now(); taps = taps.filter(t => n - t < 5000); taps.push(n); if (taps.length >= 5 && canOpen()) { taps = []; open(); } });
  return { close, refresh, answer, rejoin };
}
