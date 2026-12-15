/* ============================================
   TheReasonable: table Chromebook page
   Shows this table's character for the part of the talk on the
   projector. Tables can browse other parts, vote, and raise a hand.
   ============================================ */
(function () {
  const S = TR.show;
  const app = document.getElementById('app');
  const TABS = [
    { id: 'intro', label: 'Character' },
    { id: 'act1', label: 'Act I' },
    { id: 'act2', label: 'Act II' },
    { id: 'act3', label: 'Act III' },
    { id: 'today', label: 'Today' },
    { id: 'end', label: 'Journey' },
  ];

  let tableNo = +TR.params.get('t') || +localStorage.getItem('tr-table') || 0;
  if (tableNo) localStorage.setItem('tr-table', tableNo);
  let follow = true;
  let view = 'intro';
  let live = null;
  let hostOnline = false;
  let netOnline = 0;
  let manualChar = localStorage.getItem('tr-manual-char') || null;
  let handUp = false;
  const sliderVals = {};
  const sentVotes = {};
  let link = null;
  let lastSig = '';
  const waitStart = Date.now();
  let waitLongShown = false;

  TR.requireRoom((room) => {
    link = TR.follow({
      role: 'table',
      room,
      extra: () => ({ table: tableNo }),
      onState: (st) => {
        live = st;
        handUp = !!(st.hands && st.hands[tableNo]);
        if (follow) view = TR.SLIDES[st.slide] ? TR.SLIDES[st.slide].section : 'intro';
        draw();
      },
      onStatus: (st, on) => { netOnline = st.online; hostOnline = on; draw(); },
    });
    draw(true);
  });

  function myChar() {
    if (live && live.assignment && TR.char(live.assignment[tableNo])) return live.assignment[tableNo];
    if (manualChar && TR.char(manualChar)) return manualChar;
    return null;
  }
  function liveSection() { return live && TR.SLIDES[live.slide] ? TR.SLIDES[live.slide].section : null; }

  function sig() {
    return JSON.stringify([tableNo, view, follow, myChar(), liveSection(), live && live.slide, handUp, hostOnline, netOnline > 0,
      live && live.votes && TR.SECTIONS.map((s) => (live.votes[s.id] || {})[tableNo])]);
  }

  function draw(force) {
    const s = sig();
    if (!force && s === lastSig) return;
    lastSig = s;
    document.body.dataset.section = view === 'intro' || view === 'end' ? 'intro' : view;

    if (!tableNo) return pickTable();
    const id = myChar();
    if (!id) return waiting();
    const c = TR.char(id);
    const ls = liveSection();
    app.innerHTML = `
      <header class="tb" style="--c:${c.color || 'var(--accent)'}">
        <div class="who"><div class="tno">Table ${tableNo} · your character</div><div class="cname">${TR.esc(c.name)}</div></div>
        <button class="hand-btn ${handUp ? 'up' : ''}" id="hand" title="Raise your hand">&#9995;</button>
      </header>
      <nav class="tabs">
        ${TABS.map((t) => `<button class="tab ${t.id === view ? 'on' : ''} ${t.id === ls && hostOnline ? 'live' : ''}" data-v="${t.id}">${t.label}</button>`).join('')}
        ${!follow && hostOnline ? '<button class="btn back-live" id="back-live">Follow the presenters</button>' : ''}
      </nav>
      <main class="tb-body">${body(id, c)}</main>
      <footer class="tb-foot">
        <span><span class="dot ${hostOnline ? 'on' : netOnline ? 'wait' : 'off'}"></span>${TR.statusText({ online: netOnline }, hostOnline)}</span>
        <span>Room ${TR.esc(TR.getRoom() || '')}</span>
        <span class="sp"></span>
        <button id="change-table">Change table</button>
      </footer>`;
    wire(id);
  }

  function body(id, c) {
    if (view === 'intro') {
      return `<div class="intro-card" style="--c:${c.color}">
        <div class="eyebrow">Your table is</div>
        <h1>${TR.esc(c.name)}</h1>
        <div class="who-line">${S(c.who)}</div>
        <div class="quote">${S(c.headlineQuote)}</div>
        <div class="stage">${S(c.onStage)}</div>
      </div>`;
    }
    if (view === 'end') return journey(id, c);
    const d = c[view] || {};
    const fields = view === 'today' ? TR.TODAY_FIELDS : TR.ACT_FIELDS;
    const label = TR.sectionLabel(view);
    const v = voteValue(view);
    const voted = myVote(view) !== undefined;
    const r = TR.rating(d.rating);
    return `
      <div class="sec-title"><h2>${label}</h2><span>${TR.esc(c.name)}</span></div>
      <div class="side">
        <div class="card ask"><div class="lbl">Talk about this at your table</div><div class="val">${S(d.tableQuestion)}</div></div>
        <div class="card vote">
          <div class="lbl">How reasonable is ${TR.esc(c.name)} ${view === 'today' ? 'in this modern version' : 'right now'}?</div>
          <div class="row"><input type="range" min="0" max="10" step="1" value="${v}" id="vote-range"><div class="num" id="vote-num">${v}</div>
            <button class="btn primary" id="vote-send">${voted ? 'Update' : 'Send'}</button></div>
          <div class="ends"><span>0 · fear and feeling</span><span>10 · thinking it through</span></div>
          ${voted ? `<div class="reveal">Your table said <b>${myVote(view)}</b>. The group rated it <b>${r === null ? TR.MISSING : r + ' / 10'}</b>.</div>` : '<div class="reveal">Vote to see how the group rated it.</div>'}
        </div>
      </div>
      <div class="grid">
        ${fields.map(([k, lbl]) => `<div class="card ${k === 'evidence' ? 'quote wide' : ''}"><div class="lbl">${lbl}</div><div class="val">${S(d[k])}</div></div>`).join('')}
      </div>`;
  }

  function journey(id, c) {
    const W = 900, H = 300, L = 50, R = 30, T = 20, B = 45;
    const xs = TR.SECTIONS.map((_, i) => L + (i * (W - L - R)) / (TR.SECTIONS.length - 1));
    const y = (v) => T + (1 - v / 10) * (H - T - B);
    const line = (vals, color, dash) => {
      let d = '', pen = false, dots = '';
      vals.forEach((v, i) => {
        if (v === null || v === undefined) { pen = false; return; }
        d += (pen ? 'L' : 'M') + xs[i] + ' ' + y(v) + ' ';
        pen = true;
        dots += `<circle cx="${xs[i]}" cy="${y(v)}" r="6" fill="${color}"/>`;
      });
      return `<path d="${d}" fill="none" stroke="${color}" stroke-width="4" ${dash ? 'stroke-dasharray="8 8"' : ''} stroke-linecap="round"/>${dots}`;
    };
    const group = TR.SECTIONS.map((s) => TR.rating((c[s.id] || {}).rating));
    const mine = TR.SECTIONS.map((s) => { const v = myVote(s.id); return v === undefined ? null : v; });
    let grid = '';
    for (let v = 0; v <= 10; v += 5) grid += `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="rgba(246,231,216,0.1)"/><text x="${L - 12}" y="${y(v) + 5}" text-anchor="end" font-size="14">${v}</text>`;
    const xl = TR.SECTIONS.map((s, i) => `<text x="${xs[i]}" y="${H - 12}" text-anchor="middle" font-size="16">${s.label}</text>`).join('');
    return `<div class="sec-title"><h2>Journey</h2><span>How ${TR.esc(c.name)}'s reasoning changed</span></div>
      <div class="card journey">
        <svg viewBox="0 0 ${W} ${H}">${grid}${xl}${line(group, c.color || '#f0b464')}${line(mine, 'rgba(246,231,216,0.6)', true)}</svg>
        <div class="reveal" style="text-align:center"><b style="color:${c.color}">Solid</b>: the group's ratings · <b>Dashed</b>: your table's votes
          ${group.every((g) => g === null) ? `<br><span class="missing">${TR.MISSING}</span>` : ''}</div>
      </div>`;
  }

  function myVote(sec) {
    if (live && live.votes && live.votes[sec] && live.votes[sec][tableNo] !== undefined) return live.votes[sec][tableNo];
    return sentVotes[sec];
  }
  function voteValue(sec) {
    if (sliderVals[sec] !== undefined) return sliderVals[sec];
    const m = myVote(sec);
    return m === undefined ? 5 : m;
  }

  function wire(id) {
    app.querySelectorAll('.tab').forEach((b) => (b.onclick = () => {
      view = b.dataset.v;
      follow = hostOnline && view === liveSection();
      draw();
    }));
    const bl = document.getElementById('back-live');
    if (bl) bl.onclick = () => { follow = true; view = liveSection() || view; draw(); };
    document.getElementById('hand').onclick = () => {
      handUp = !handUp;
      link.sync.send('table', { type: 'hand', table: tableNo, up: handUp });
      if (handUp && navigator.vibrate) navigator.vibrate(60);
      draw();
    };
    document.getElementById('change-table').onclick = () => {
      tableNo = 0;
      localStorage.removeItem('tr-table');
      draw(true);
    };
    const range = document.getElementById('vote-range');
    if (range) {
      range.oninput = () => { sliderVals[view] = +range.value; document.getElementById('vote-num').textContent = range.value; };
      document.getElementById('vote-send').onclick = () => {
        const v = +range.value;
        sentVotes[view] = v;
        sliderVals[view] = v;
        link.sync.send('table', { type: 'vote', table: tableNo, section: view, value: v, character: id });
        draw(true);
      };
    }
  }

  function pickTable() {
    const b = (t) => `<button class="btn" data-t="${t}">Table ${t}</button>`;
    app.innerHTML = `<div class="center">
      <div class="eyebrow">TheReasonable</div>
      <h1>Which table is this?</h1>
      <p>The screen is at the front. Two tables sit in front, three in back.</p>
      <div class="pick-room">
        <div class="screen-bar">SCREEN</div>
        <div class="row">${TR.FRONT.map(b).join('')}</div>
        <div class="row">${TR.BACK.map(b).join('')}</div>
      </div></div>`;
    app.querySelectorAll('[data-t]').forEach((el) => (el.onclick = () => {
      tableNo = +el.dataset.t;
      localStorage.setItem('tr-table', tableNo);
      if (link) link.sync.send('presence', { type: 'hello', role: 'table', table: tableNo });
      draw(true);
    }));
  }

  function waiting() {
    const long = Date.now() - waitStart > 10000;
    waitLongShown = long;
    app.innerHTML = `<div class="center">
      <div class="eyebrow">Table ${tableNo} · Room ${TR.esc(TR.getRoom() || '')}</div>
      <h1>Waiting for the presenters</h1>
      <p><span class="dot ${netOnline ? 'wait' : 'off'}"></span>${netOnline ? 'Connected. Your character appears when the projector opens.' : 'Connecting…'}</p>
      ${long ? `<div class="manual"><p>Can't connect? Pick your character and follow along by hand.</p>
        <div class="row">${TR.CHAR_IDS.map((id) => `<button class="btn" data-c="${id}">${TR.esc(TR.char(id).name)}</button>`).join('')}</div></div>` : ''}
      <button class="btn" id="change-table" style="margin-top:20px">Change table</button>
    </div>`;
    app.querySelectorAll('[data-c]').forEach((el) => (el.onclick = () => {
      manualChar = el.dataset.c;
      localStorage.setItem('tr-manual-char', manualChar);
      follow = false;
      draw(true);
    }));
    document.getElementById('change-table').onclick = () => { tableNo = 0; localStorage.removeItem('tr-table'); draw(true); };
  }
  setInterval(() => { if (!myChar() && tableNo && !waitLongShown && Date.now() - waitStart > 10000) draw(true); }, 1000);
})();
