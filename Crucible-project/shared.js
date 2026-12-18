// ============================================
//  TheReasonable — shared slide list and sync
// ============================================
//
// GitHub Pages has no server, so devices talk through free public
// message servers (MQTT). The projector plays the server's part: it
// keeps the slide number, the characters and the raised hands, and
// sends them out every few seconds.

const MISSING = '[Missing Submitted Content]';
const fill = (v) => (v && String(v).trim()) ? String(v).trim() : MISSING;

const SECTIONS = [
    { id: 'act1',  name: 'Act I' },
    { id: 'act2',  name: 'Act II' },
    { id: 'act3',  name: 'Act III' },
];

const SLIDES = [
    { type: 'title',      label: 'Title Screen',          script: 'title' },
    { type: 'intro',      label: 'Intro',                 script: 'intro' },
    { type: 'characters', label: 'The Characters',        script: 'characters' },
];
SECTIONS.forEach(s => {
    SLIDES.push({ type: 'section-title', section: s.id, label: `${s.name} — Title`,     script: s.id });
    SLIDES.push({ type: 'reasoning',     section: s.id, label: `${s.name} — Reasoning`, script: s.id + 'Reasoning' });
});
SLIDES.push({ type: 'summary',   label: 'How the Reasoning Changed', script: 'summary' });
// Speakers: opening slides, then one act each, last speaker also closes.
(function () {
    const sp = (typeof CONTENT !== 'undefined' && CONTENT.speakers) || [];
    if (!sp.length) return;
    const ids = SECTIONS.map(s => s.id);
    SLIDES.forEach(sl => {
        let g = 0;
        if (sl.section) g = ids.indexOf(sl.section) + 1;
        else if (sl.type === 'summary') g = ids.length + 1;
        sl.speaker = sp[Math.min(g, sp.length - 1)];
    });
})();

const sectionName = (id) => (SECTIONS.find(s => s.id === id) || {}).name || '';

// Room: everyone uses the same one unless ?room=NAME is added to the address.
const PARAMS = new URLSearchParams(location.search);
const ROOM = (PARAMS.get('room') || 'main').toLowerCase().replace(/[^a-z0-9-]/g, '') || 'main';

let BROKERS = [
    { url: 'wss://broker.hivemq.com:8884/mqtt' },
    { url: 'wss://broker.emqx.io:8084/mqtt' },
    { url: 'wss://public.cloud.shiftr.io', username: 'public', password: 'public' },
];
if (PARAMS.get('broker')) BROKERS = PARAMS.get('broker').split(',').map(url => ({ url }));
if (PARAMS.get('offline') === '1') BROKERS = [];

// A tiny socket.io look-alike: link.on(event, fn) and link.emit(event, data).
function createLink(role) {
    const base = `thereasonable/v2/${ROOM}/`;
    const rid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
    const me = role + '-' + rid();
    const handlers = {};
    const seen = new Set();
    const seenOrder = [];
    const clients = [];
    let bc = null;

    function mark(id) {
        seen.add(id);
        seenOrder.push(id);
        if (seenOrder.length > 500) seen.delete(seenOrder.shift());
    }
    function receive(msg) {
        if (!msg || !msg._id || seen.has(msg._id)) return;
        mark(msg._id);
        if (msg._from === me) return;
        (handlers[msg.ev] || []).forEach(fn => fn(msg));
    }
    function fire(ev) { (handlers[ev] || []).forEach(fn => fn()); }

    try {
        bc = new BroadcastChannel('thereasonable-' + ROOM);
        bc.onmessage = (e) => receive(e.data);
    } catch (e) {}

    if (window.mqtt) {
        BROKERS.forEach(b => {
            let c;
            try {
                c = mqtt.connect(b.url, {
                    clientId: me.slice(0, 20) + Math.floor(Math.random() * 999),
                    username: b.username, password: b.password,
                    clean: true, keepalive: 30, connectTimeout: 8000, reconnectPeriod: 4000,
                    protocolVersion: 4,
                    timerVariant: PARAMS.get('timers') === 'native' ? 'native' : 'auto',
                });
            } catch (e) { return; }
            c.on('connect', () => { c.subscribe(base + '#'); fire('connect'); });
            ['close', 'offline'].forEach(ev => c.on(ev, () => fire('disconnect')));
            c.on('error', () => {});
            c.on('message', (topic, payload) => {
                try { receive(JSON.parse(payload.toString())); } catch (e) {}
            });
            clients.push(c);
        });
    }

    return {
        on(ev, fn) { (handlers[ev] = handlers[ev] || []).push(fn); },
        emit(ev, data, retain) {
            const msg = Object.assign({}, data || {}, { ev, role, _id: rid(), _from: me, _t: Date.now() });
            mark(msg._id);
            if (bc) bc.postMessage(msg);
            const body = JSON.stringify(msg);
            clients.forEach(c => c.connected && c.publish(base + (retain ? 'state' : 'events'), body, { retain: !!retain }));
        },
        get connected() { return clients.some(c => c.connected) || (clients.length === 0 && !!bc); },
    };
}
