/* ============================================
   TheReasonable: shared helpers, slide list and live sync
   ============================================ */
(function () {
  const TR = (window.TR = {});
  const here = document.currentScript.src;
  TR.root = here.replace(/assets\/common\.js.*$/, '');
  TR.C = window.CONTENT || { characters: {}, slides: {} };

  /* ---------- Content helpers ---------- */
  TR.MISSING = '[Missing Submitted Content]';
  TR.has = (v) => v !== undefined && v !== null && String(v).trim() !== '';
  TR.esc = (s) =>
    String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // Text for the screen: the group's words, or the missing marker.
  TR.show = (v) =>
    TR.has(v) ? TR.esc(String(v).trim()).replace(/\n/g, '<br>') : `<span class="missing">${TR.MISSING}</span>`;
  TR.plain = (v) => (TR.has(v) ? String(v).trim() : TR.MISSING);
  TR.rating = (v) => {
    if (!TR.has(v)) return null;
    const n = parseFloat(v);
    return isFinite(n) ? Math.max(0, Math.min(10, n)) : null;
  };

  TR.CHAR_IDS = Object.keys(TR.C.characters);
  TR.char = (id) => TR.C.characters[id] || null;
  TR.slideContent = (key) => TR.C.slides[key] || {};

  TR.SECTIONS = [
    { id: 'act1', label: 'Act I' },
    { id: 'act2', label: 'Act II' },
    { id: 'act3', label: 'Act III' },
    { id: 'today', label: 'Today' },
  ];
  TR.sectionLabel = (id) => (TR.SECTIONS.find((s) => s.id === id) || {}).label || '';
  TR.sectionData = (charId, sec) => {
    const c = TR.char(charId);
    return (c && c[sec]) || {};
  };

  TR.ACT_FIELDS = [
    ['happening', 'What is happening to them'],
    ['want', 'What they want'],
    ['fear', 'What they fear, or the reputation they protect'],
    ['reasoning', 'Their reasoning'],
    ['privatePublic', 'Private self vs public face'],
    ['choice', 'The moral choice they face'],
    ['evidence', 'Evidence'],
    ['behavior', 'What this shows about human behavior'],
  ];
  TR.TODAY_FIELDS = [
    ['who', 'Who acts like this today'],
    ['matches', 'How their reasoning matches'],
    ['causes', 'What causes it'],
    ['protect', 'How we protect ourselves'],
    ['source', 'Source'],
  ];
  // The one line each character shows on the projector during a round.
  TR.roundLine = (charId, sec) => TR.sectionData(charId, sec)[sec === 'today' ? 'who' : 'reasoning'];

  /* ---------- The slide list (index 0 is the waiting room) ---------- */
  TR.SLIDES = [
    { key: 'lobby', type: 'lobby', section: 'intro', label: 'Waiting room', time: 0 },
    { key: 's1', type: 'title', section: 'intro', label: 'Title', time: 15 },
    { key: 's2', type: 'question', section: 'intro', label: 'The big question and our lens', time: 40 },
    { key: 's3', type: 'room', section: 'intro', label: 'Meet your characters', time: 20 },
    { key: 's4', type: 'setup', section: 'act1', label: 'Act I setup', time: 15 },
    { key: 's5', type: 'round', section: 'act1', label: 'Act I reasoning round', time: 60 },
    { key: 's6', type: 'setup', section: 'act2', label: 'Act II setup', time: 15 },
    { key: 's7', type: 'round', section: 'act2', label: 'Act II reasoning round', time: 60 },
    { key: 's8', type: 'setup', section: 'act3', label: 'Act III setup', time: 15 },
    { key: 's9', type: 'round', section: 'act3', label: 'Act III reasoning round', time: 60 },
    { key: 's10', type: 'setup', section: 'today', label: 'Today setup', time: 15 },
    { key: 's11', type: 'round', section: 'today', label: 'Today reasoning round', time: 60 },
    { key: 's12', type: 'chart', section: 'end', label: 'How the reasoning changed', time: 30 },
    { key: 's13', type: 'answer', section: 'end', label: 'Our answer to the big question', time: 45 },
    { key: 's14', type: 'sources', section: 'end', label: 'Sources', time: 10 },
    { key: 's15', type: 'end', section: 'end', label: 'Thank you', time: 0 },
  ];
  TR.LAST = TR.SLIDES.length - 1;

  /* ---------- Room layout: 2 tables in front, 3 in back ---------- */
  TR.FRONT = [1, 2];
  TR.BACK = [3, 4, 5];
  TR.TABLES = [1, 2, 3, 4, 5];

  TR.shuffle = () => {
    const ids = TR.CHAR_IDS.slice();
    for (let i = ids.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }
    const a = {};
    TR.TABLES.forEach((t, i) => (a[t] = ids[i % ids.length]));
    return a;
  };

  /* ---------- Room code ---------- */
  const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ';
  TR.params = new URLSearchParams(location.search);
  TR.cleanCode = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  TR.newCode = () => Array.from({ length: 4 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join('');
  TR.getRoom = () => {
    const fromUrl = TR.cleanCode(TR.params.get('room'));
    if (fromUrl) {
      localStorage.setItem('tr-room', fromUrl);
      return fromUrl;
    }
    return TR.cleanCode(localStorage.getItem('tr-room')) || null;
  };
  TR.setRoom = (code) => localStorage.setItem('tr-room', TR.cleanCode(code));
  TR.joinUrl = (page, room) => {
    const u = new URL(TR.root + page + '/');
    if (room) u.searchParams.set('room', room);
    return u.toString();
  };
  TR.prettyUrl = (page) => (TR.root + page).replace(/^https?:\/\//, '');

  // Ask for a room code on pages that follow the projector.
  TR.requireRoom = (onRoom) => {
    const room = TR.getRoom();
    if (room) return onRoom(room);
    const box = document.createElement('div');
    box.className = 'room-gate';
    box.innerHTML = `
      <div class="room-gate-card">
        <div class="eyebrow">TheReasonable</div>
        <h2>Enter the room code</h2>
        <p>It's on the projector screen.</p>
        <input id="gate-code" maxlength="6" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABCD">
        <button id="gate-go" class="btn primary">Join</button>
      </div>`;
    document.body.appendChild(box);
    const input = box.querySelector('#gate-code');
    const go = () => {
      const code = TR.cleanCode(input.value);
      if (code.length < 3) return input.focus();
      TR.setRoom(code);
      box.remove();
      onRoom(code);
    };
    box.querySelector('#gate-go').onclick = go;
    input.addEventListener('keydown', (e) => e.key === 'Enter' && go());
    setTimeout(() => input.focus(), 50);
  };

  /* ---------- Live sync ----------
     GitHub Pages can't run a server, so devices talk through free public
     MQTT brokers over secure websockets. Every device joins all of them
     and ignores repeats, so one blocked broker doesn't break the room.
     Tabs in the same browser also talk directly (BroadcastChannel). */
  TR.BROKERS = [
    { url: 'wss://broker.hivemq.com:8884/mqtt' },
    { url: 'wss://broker.emqx.io:8084/mqtt' },
    { url: 'wss://public.cloud.shiftr.io', username: 'public', password: 'public' },
  ];
  const override = TR.params.get('broker');
  if (override) TR.BROKERS = override.split(',').map((url) => ({ url }));
  if (TR.params.get('offline') === '1') TR.BROKERS = [];

  const rid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

  class Sync {
    constructor({ room, role, onMessage, onStatus }) {
      this.room = room;
      this.role = role;
      this.base = `thereasonable/v1/${room}/`;
      this.clientId = `${role}-${rid()}`;
      this.onMessage = onMessage || (() => {});
      this.onStatus = onStatus || (() => {});
      this.seen = new Set();
      this.seenOrder = [];
      this.clients = [];
      try {
        this.bc = new BroadcastChannel('thereasonable-' + room);
        this.bc.onmessage = (e) => e.data && this._recv(e.data.topic, e.data.msg);
      } catch (e) {
        this.bc = null;
      }
      if (window.mqtt) {
        TR.BROKERS.forEach((b) => {
          let c;
          try {
            c = window.mqtt.connect(b.url, {
              clientId: this.clientId.slice(0, 22) + Math.floor(Math.random() * 99),
              username: b.username,
              password: b.password,
              clean: true,
              keepalive: 30,
              connectTimeout: 8000,
              reconnectPeriod: 4000,
              protocolVersion: 4,
              timerVariant: TR.params.get('timers') === 'native' ? 'native' : 'auto',
            });
          } catch (e) {
            return;
          }
          c.on('connect', () => {
            c.subscribe(this.base + '#', { qos: 0 });
            this._status();
            this.onConnect && this.onConnect();
          });
          ['close', 'offline', 'error', 'reconnect'].forEach((ev) => c.on(ev, () => this._status()));
          c.on('message', (topic, payload) => {
            try {
              this._recv(topic.slice(this.base.length), JSON.parse(payload.toString()));
            } catch (e) {}
          });
          this.clients.push(c);
        });
      }
      setTimeout(() => this._status(), 0);
    }
    get online() {
      return this.clients.filter((c) => c.connected).length;
    }
    _status() {
      this.onStatus({ online: this.online, total: this.clients.length, local: !!this.bc });
    }
    _mark(id) {
      this.seen.add(id);
      this.seenOrder.push(id);
      if (this.seenOrder.length > 800) this.seen.delete(this.seenOrder.shift());
    }
    _recv(topic, msg) {
      if (!msg || !msg._id || this.seen.has(msg._id)) return;
      this._mark(msg._id);
      if (msg._from === this.clientId) return;
      this.onMessage(topic, msg);
    }
    send(topic, data, retain = false) {
      const msg = Object.assign({}, data, { _id: rid(), _from: this.clientId, _role: this.role, _t: Date.now() });
      this._mark(msg._id);
      if (this.bc) this.bc.postMessage({ topic, msg });
      const body = JSON.stringify(msg);
      this.clients.forEach((c) => c.connected && c.publish(this.base + topic, body, { qos: 0, retain }));
    }
  }
  TR.Sync = Sync;

  // Small status dot text for followers.
  TR.statusText = (st, hostOnline) => {
    if (!hostOnline && st.online === 0) return 'Not connected';
    if (!hostOnline) return 'Waiting for the projector';
    return 'Live';
  };

  // Follower pages: track the projector's latest state.
  TR.follow = ({ role, room, extra, onState, onStatus }) => {
    let last = 0;
    let st = { online: 0, total: 0 };
    const out = { state: null, hostOnline: false };
    const sync = new TR.Sync({
      room,
      role,
      onMessage: (topic, msg) => {
        if (topic === 'state') {
          // Ignore a leftover state from a projector that closed long ago.
          if (Date.now() - (msg._t || 0) > 5 * 60 * 1000 && out.state) return;
          out.state = msg;
          // A saved copy from a projector that has since closed still carries the
          // characters, but it does not mean the projector is on right now.
          const fresh = Date.now() - (msg._t || 0) < 15000;
          if (fresh) { last = Date.now(); out.hostOnline = true; }
          onState(msg);
          onStatus && onStatus(st, out.hostOnline);
        }
      },
      onStatus: (s) => {
        st = s;
        onStatus && onStatus(st, out.hostOnline);
      },
    });
    out.sync = sync;
    const hello = () => sync.send('presence', Object.assign({ type: 'hello', role }, extra ? extra() : {}));
    sync.onConnect = hello;
    hello();
    setInterval(hello, 5000);
    setInterval(() => {
      const on = Date.now() - last < 15000;
      if (on !== out.hostOnline) {
        out.hostOnline = on;
        onStatus && onStatus(st, on);
      }
    }, 2000);
    out.cmd = (action, extraData) => sync.send('cmd', Object.assign({ type: 'cmd', action }, extraData || {}));
    return out;
  };

  TR.fmtTime = (sec) => {
    sec = Math.max(0, Math.round(sec));
    return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
  };
})();
