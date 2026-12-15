/* ============================================
   TheReasonable: projector (the host)
   The projector holds the live state and shares it with every device.
   Reloading it always goes back to the waiting room.
   ============================================ */
(function () {
  const S = TR.show;

  // Room code: keep it across reloads so devices stay joined.
  let room = TR.getRoom();
  if (!room) { room = TR.newCode(); TR.setRoom(room); }

  let assignment = null;
  try { assignment = JSON.parse(localStorage.getItem('tr-assignment')); } catch (e) {}
  const validAssignment = (a) => a && TR.TABLES.every((t) => TR.char(a[t]));
  if (!validAssignment(assignment)) { assignment = TR.shuffle(); saveAssignment(); }
  function saveAssignment() { localStorage.setItem('tr-assignment', JSON.stringify(assignment)); }

  const state = {
    slide: 0,               // reload = back to the waiting room
    votes: { act1: {}, act2: {}, act3: {}, today: {} },
    hands: {},
    startedAt: null,
    slideAt: Date.now(),
  };
  const seen = { tables: {}, clickers: {}, teleprompters: {} };

  /* ---------- Sync ---------- */
  let syncStatus = { online: 0, total: 0 };
  const sync = new TR.Sync({
    room,
    role: 'projector',
    onMessage: handle,
    onStatus: (s) => { syncStatus = s; hud(); },
  });
  sync.onConnect = () => publish();

  function connectedTables() {
    const now = Date.now();
    return TR.TABLES.filter((t) => now - (seen.tables[t] || 0) < 13000);
  }
  function countRecent(map) {
    const now = Date.now();
    return Object.values(map).filter((t) => now - t < 13000).length;
  }

  function publish() {
    sync.send('state', {
      type: 'state',
      room,
      slide: state.slide,
      assignment,
      votes: state.votes,
      hands: state.hands,
      startedAt: state.startedAt,
      slideAt: state.slideAt,
      tables: connectedTables(),
      clickers: countRecent(seen.clickers),
      teleprompters: countRecent(seen.teleprompters),
    }, true);
  }
  setInterval(publish, 4000);

  let helloTimer = null;
  function handle(topic, msg) {
    if (topic === 'presence') {
      const before = connectedTables().join();
      if (msg.role === 'table' && TR.TABLES.includes(+msg.table)) seen.tables[+msg.table] = Date.now();
      if (msg.role === 'clicker') seen.clickers[msg._from] = Date.now();
      if (msg.role === 'teleprompter') seen.teleprompters[msg._from] = Date.now();
      if (before !== connectedTables().join() && state.slide === 0) render(true);
      clearTimeout(helloTimer);
      helloTimer = setTimeout(publish, 150);
      hud();
      return;
    }
    if (topic === 'cmd') {
      const a = msg.action;
      if (a === 'next') go(state.slide + 1);
      else if (a === 'prev') go(state.slide - 1);
      else if (a === 'goto') go(+msg.index);
      else if (a === 'shuffle') shuffle();
      else if (a === 'lowerHands') { state.hands = {}; refreshLive(); }
      else if (a === 'lowerHand') { delete state.hands[msg.table]; refreshLive(); }
      return;
    }
    if (topic === 'table') {
      const t = +msg.table;
      if (!TR.TABLES.includes(t)) return;
      seen.tables[t] = Date.now();
      if (msg.type === 'hand') {
        if (msg.up) state.hands[t] = Date.now(); else delete state.hands[t];
        refreshLive();
      } else if (msg.type === 'vote' && state.votes[msg.section]) {
        const v = TR.rating(msg.value);
        if (v !== null) state.votes[msg.section][t] = v;
        refreshLive();
      }
    }
  }

  function shuffle() {
    if (state.slide !== 0) return; // only before starting
    assignment = TR.shuffle();
    saveAssignment();
    render(true);
    publish();
  }

  function go(i) {
    i = Math.max(0, Math.min(TR.LAST, i | 0));
    if (i === state.slide) return;
    if (state.slide === 0 && i > 0) {
      // Starting the talk: fresh votes and hands, start the clock.
      state.votes = { act1: {}, act2: {}, act3: {}, today: {} };
      state.hands = {};
      state.startedAt = Date.now();
    }
    if (i === 0) state.startedAt = null;
    state.slide = i;
    state.slideAt = Date.now();
    render();
    publish();
  }

  // Redraw live parts (hands, votes) without a fade.
  function refreshLive() {
    const t = TR.SLIDES[state.slide].type;
    if (['lobby', 'room', 'round', 'chart'].includes(t)) render(true);
    hud();
    publish();
  }

  /* ---------- Rendering ---------- */
  const stage = document.getElementById('stage');
  let current = null;

  function render(instant) {
    const slide = TR.SLIDES[state.slide];
    document.body.dataset.section = slide.section;
    const el = document.createElement('section');
    el.className = 'slide ' + slide.type;
    el.innerHTML = (VIEWS[slide.type] || (() => ''))(slide, TR.slideContent(slide.key));
    if (slide.type === 'setup') {
      const img = el.querySelector('img');
      if (img) { el.classList.add('with-img'); img.onerror = () => { el.classList.remove('with-img'); img.remove(); }; }
    }
    stage.appendChild(el);
    if (instant && current) {
      current.remove();
      el.classList.add('in');
      el.style.transition = 'none';
    } else {
      const old = current;
      if (old) { old.classList.remove('in'); old.classList.add('out'); setTimeout(() => old.remove(), 850); }
      requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('in')));
    }
    current = el;
    hud();
  }

  function charName(id) { const c = TR.char(id); return c ? TR.esc(c.name) : ''; }
  function charColor(id) { const c = TR.char(id); return (c && c.color) || 'var(--accent)'; }

  function roomMap(inner) {
    const tile = (t) => {
      const id = assignment[t];
      return `<div class="tile ${state.hands[t] ? 'hand-up' : ''}" style="--c:${charColor(id)}">
        <div class="hand">&#9995;</div>
        <div class="tno">Table ${t}</div>
        <div class="cname">${charName(id)}</div>
        ${inner(t, id)}
      </div>`;
    };
    return `<div class="room">
      <div class="screen-bar">Screen</div>
      <div class="row">${TR.FRONT.map(tile).join('')}</div>
      <div class="row">${TR.BACK.map(tile).join('')}</div>
    </div>`;
  }

  const VIEWS = {
    lobby() {
      const on = connectedTables();
      return `
        <div class="eyebrow">The Crucible · Psychological lens</div>
        <div class="big-title">The<span class="r">Reasonable</span></div>
        <div class="join">
          <div><small>Tables, open</small><div class="url">${TR.esc(TR.prettyUrl('table'))}</div></div>
          <div><small>Room code</small><div class="code">${room}</div></div>
        </div>
        ${roomMap((t) => `<div class="conn"><span class="dot ${on.includes(t) ? 'on' : 'off'}"></span>${on.includes(t) ? 'Connected' : 'Not joined yet'}</div>`)}
        <div class="hint"><b>&#8594;</b> begin &nbsp;·&nbsp; <b>S</b> reshuffle characters &nbsp;·&nbsp; <b>F</b> full screen</div>`;
    },
    title(s, c) {
      return `
        <div class="big-title">${TR.has(c.title) && c.title.trim() !== 'TheReasonable' ? S(c.title) : 'The<span class="r">Reasonable</span>'}</div>
        <div class="sub">${S(c.subtitle)}</div>
        <div class="members">${S(c.members)}</div>`;
    },
    question(s, c) {
      return `
        <div class="eyebrow" style="margin-bottom:3vh">The big question</div>
        <div class="question">${S(c.question)}</div>
        <div class="lens-row">
          <div><div class="eyebrow">Our lens</div><p>${S(c.lens)}</p></div>
          <div><div class="eyebrow">What we're tracking</div><p>${S(c.tracking)}</p></div>
        </div>`;
    },
    room(s, c) {
      return `
        <div class="eyebrow" style="margin-bottom:1vh">Meet your characters</div>
        <div class="sub" style="margin:0 0 3vh">${S(c.instruction)}</div>
        ${roomMap((t, id) => `<div class="conn">${S(TR.char(id) && TR.char(id).who)}</div>`)}`;
    },
    setup(s, c) {
      const label = TR.sectionLabel(s.section);
      const img = TR.has(c.image) ? `<img src="../images/${encodeURIComponent(c.image.trim())}" alt="">` : '';
      return `${img}<div class="txt">
        <div class="act-label">${label}</div>
        <div class="act-title">${S(c.title)}</div>
        <div class="act-happens">${S(c.happens)}</div></div>`;
    },
    round(s, c) {
      const sec = s.section;
      return `
        <div class="round-head"><div class="sec">${TR.sectionLabel(sec)}</div><div class="head">${S(c.heading)}</div></div>
        ${roomMap((t, id) => {
          const r = TR.rating(TR.sectionData(id, sec).rating);
          const v = state.votes[sec][t];
          return `<div class="line">${S(TR.roundLine(id, sec))}</div>
            <div class="scores">
              <span>Group</span><div class="meter ${r === null ? 'empty' : ''}"><i style="width:${(r || 0) * 10}%"></i></div><b>${r === null ? '?' : r}</b>
              <span>Table</span><div class="meter ${v === undefined ? 'empty' : ''}"><i style="width:${(v || 0) * 10}%"></i></div><b>${v === undefined ? '?' : v}</b>
            </div>`;
        })}
        <div class="pattern"><span class="eyebrow">Pattern</span>${S(c.pattern)}</div>`;
    },
    chart(s, c) {
      return `
        <div class="eyebrow" style="margin-bottom:2vh">How the reasoning changed</div>
        ${chartSvg()}
        <div class="takeaway">${S(c.takeaway)}</div>`;
    },
    answer(s, c) {
      return `
        <div class="eyebrow">Our answer</div>
        <div class="ans-row"><div class="eyebrow">History is repeating</div><p>${S(c.repeating)}</p></div>
        <div class="ans-row"><div class="eyebrow">What causes it</div><p>${S(c.causes)}</p></div>
        <div class="ans-row"><div class="eyebrow">How we protect ourselves</div><p>${S(c.protect)}</p></div>`;
    },
    sources(s, c) {
      const lines = TR.has(c.sources) ? String(c.sources).split('\n').filter((l) => l.trim()) : [];
      // Each character's "Today" source is listed too.
      const charSources = TR.CHAR_IDS.map((id) => TR.sectionData(id, 'today').source).filter(TR.has);
      const all = lines.concat(charSources);
      return `<div class="sources"><h2>Sources</h2>
        <p>${S(c.edition)}</p>
        ${all.length ? all.map((l) => `<p>${S(l)}</p>`).join('') : `<p>${S('')}</p>`}</div>`;
    },
    end(s, c) {
      return `<div class="big-title">${TR.has(c.closing) ? S(c.closing) : 'The<span class="r">Reasonable</span>'}</div>
        ${TR.has(c.closing) ? '' : `<div class="sub">${S('')}</div>`}`;
    },
  };

  function chartSvg() {
    const W = 1000, H = 440, L = 60, R = 30, T = 20, B = 50;
    const xs = TR.SECTIONS.map((_, i) => L + (i * (W - L - R)) / (TR.SECTIONS.length - 1));
    const y = (v) => T + (1 - v / 10) * (H - T - B);
    let grid = '';
    for (let v = 0; v <= 10; v += 2) {
      grid += `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="rgba(246,231,216,0.08)"/>
        <text x="${L - 14}" y="${y(v) + 5}" text-anchor="end" font-size="16">${v}</text>`;
    }
    const xl = TR.SECTIONS.map((s, i) => `<text x="${xs[i]}" y="${H - 14}" text-anchor="middle" font-size="20">${s.label}</text>`).join('');
    let lines = '', any = false;
    TR.CHAR_IDS.forEach((id) => {
      const col = charColor(id);
      const pts = TR.SECTIONS.map((s, i) => {
        const r = TR.rating(TR.sectionData(id, s.id).rating);
        return r === null ? null : [xs[i], y(r)];
      });
      let d = '', pen = false;
      pts.forEach((p) => {
        if (!p) { pen = false; return; }
        d += (pen ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1) + ' ';
        pen = true;
        any = true;
      });
      lines += `<path d="${d}" fill="none" stroke="${col}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" style="filter:drop-shadow(0 0 6px ${col})"/>`;
      lines += pts.filter(Boolean).map((p) => `<circle cx="${p[0]}" cy="${p[1]}" r="7" fill="${col}"/>`).join('');
    });
    const legend = TR.CHAR_IDS.map((id) => `<span style="--c:${charColor(id)}">${charName(id)}</span>`).join('');
    return `<div class="chart-wrap">
      <svg viewBox="0 0 ${W} ${H}">
        <text x="${L - 50}" y="${T - 4}" font-size="14">reason</text>${grid}${xl}${lines}
      </svg>
      <div class="legend">${legend}</div>
      ${any ? '' : `<div class="chart-note">${TR.MISSING} (reason ratings)</div>`}
    </div>`;
  }

  /* ---------- HUD ---------- */
  function hud() {
    const sl = TR.SLIDES[state.slide];
    document.getElementById('hud-counter').textContent = state.slide === 0 ? '' : `${state.slide} / ${TR.LAST}`;
    const net = syncStatus.online > 0 ? 'on' : 'wait';
    document.getElementById('hud-room').innerHTML = state.slide === 0
      ? `<span class="dot ${net}"></span>${syncStatus.online > 0 ? 'Online' : 'Connecting'} · clickers ${countRecent(seen.clickers)} · teleprompters ${countRecent(seen.teleprompters)}`
      : `Room <b>${room}</b>`;
    const up = Object.keys(state.hands).map(Number).sort();
    document.getElementById('hud-hands').textContent = up.length ? `✋ Table ${up.join(', ')}` : '';
    document.title = `TheReasonable · ${sl.label}`;
  }
  setInterval(() => { if (state.slide === 0) render(true); else hud(); }, 6000);

  /* ---------- Keyboard, presenter remotes, mouse ---------- */
  document.addEventListener('keydown', (e) => {
    const k = e.key;
    if (['ArrowRight', ' ', 'PageDown', 'Enter', 'ArrowDown'].includes(k)) { e.preventDefault(); go(state.slide + 1); }
    else if (['ArrowLeft', 'PageUp', 'Backspace', 'ArrowUp'].includes(k)) { e.preventDefault(); go(state.slide - 1); }
    else if (k === 'Home') go(0);
    else if (k === 'End') go(TR.LAST);
    else if (k === 's' || k === 'S') shuffle();
    else if (k === 'h' || k === 'H') { state.hands = {}; refreshLive(); }
    else if (k === 'f' || k === 'F') fullscreen();
  });
  function fullscreen() {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen && document.documentElement.requestFullscreen();
  }
  document.getElementById('c-prev').onclick = () => go(state.slide - 1);
  document.getElementById('c-next').onclick = () => go(state.slide + 1);
  document.getElementById('c-full').onclick = fullscreen;
  let mouseT;
  document.addEventListener('mousemove', () => {
    document.body.classList.add('mouse');
    document.body.classList.remove('hide-cursor');
    clearTimeout(mouseT);
    mouseT = setTimeout(() => { document.body.classList.remove('mouse'); document.body.classList.add('hide-cursor'); }, 2500);
  });

  render();
  publish();
  window.__TR_PROJECTOR = { state, go, get assignment() { return assignment; } };
})();
