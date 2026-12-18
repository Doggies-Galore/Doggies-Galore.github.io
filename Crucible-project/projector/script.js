// ============================================
//  TheReasonable — Projector (storm from ABSTRACT/ON)
// ============================================

// --- Canvas & Particle System ---
const canvas = document.getElementById('particle-canvas');
const ctx = canvas.getContext('2d');

let particles = [];

function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

class Particle {
    constructor() { this.init(); }
    init() {
        this.x = Math.random() * canvas.width;
        this.y = Math.random() * canvas.height;
        this.size = Math.random() * 2.0 + 0.8;
        this.speedY = Math.random() * 12 + 8;
        this.baseSpeedX = -1.8 + Math.random() * 1;
        this.driftPhase = Math.random() * Math.PI * 2;
        this.driftSpeed = 0.02 + Math.random() * 0.03;
        this.opacity = Math.random() * 0.6 + 0.2;
        this.color = `rgba(180, 200, 230, ${this.opacity})`;
    }
    update() {
        this.driftPhase += this.driftSpeed;
        const drift = Math.sin(this.driftPhase) * 2;
        this.y += this.speedY;
        this.x += this.baseSpeedX + drift;
        if (this.y > canvas.height) { this.y = -10; this.x = Math.random() * canvas.width; }
        if (this.x > canvas.width) this.x = 0;
        if (this.x < 0) this.x = canvas.width;
    }
    draw() {
        ctx.beginPath();
        ctx.strokeStyle = this.color;
        ctx.lineWidth = 1;
        ctx.moveTo(this.x, this.y);
        ctx.lineTo(this.x + (this.baseSpeedX + Math.sin(this.driftPhase) * 2) * 0.8, this.y + this.speedY * 1.2);
        ctx.stroke();
    }
}

class Mist {
    constructor() { this.init(); }
    init() {
        this.x = Math.random() * canvas.width;
        this.y = Math.random() * canvas.height;
        this.size = Math.random() * 250 + 200;
        this.speedX = (Math.random() - 0.5) * 1.5;
        this.speedY = (Math.random() - 0.5) * 0.4;
        this.opacity = Math.random() * 0.08 + 0.02;
    }
    update() {
        this.x += this.speedX;
        this.y += this.speedY;
        if (this.x > canvas.width + this.size) this.x = -this.size;
        if (this.x < -this.size) this.x = canvas.width + this.size;
        if (this.y > canvas.height + this.size) this.y = -this.size;
        if (this.y < -this.size) this.y = canvas.height + this.size;
    }
    draw() {
        ctx.beginPath();
        const gradient = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, this.size);
        gradient.addColorStop(0, `rgba(200, 220, 255, ${this.opacity})`);
        gradient.addColorStop(1, 'rgba(200, 220, 255, 0)');
        ctx.fillStyle = gradient;
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
    }
}

function initParticles() {
    particles = [];
    for (let i = 0; i < 400; i++) particles.push(new Particle());
    for (let i = 0; i < 60; i++) particles.push(new Mist());
}

function animateParticles() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles.forEach(p => { p.update(); p.draw(); });
    requestAnimationFrame(animateParticles);
}

initParticles();
animateParticles();


// ============================================
//  Presentation State
// ============================================
//
// The projector is the host. Reloading it starts over at the title
// screen and gives the tables a new random set of characters.

let currentSlide = -1;
let introIntervals = [];
let clientMonitorHidden = false;
let stormTimeout = null;

const presLayer = document.getElementById('pres-layer');
const titleScreen = document.getElementById('title-screen');
const stormTransition = document.getElementById('storm-transition');
const slideCounter = document.getElementById('slide-counter');
const clientMonitor = document.getElementById('client-monitor');

// Random character for each table: assignment[table - 1] = character index
const assignment = [0, 1, 2, 3, 4];
for (let i = assignment.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [assignment[i], assignment[j]] = [assignment[j], assignment[i]];
}

let hands = [];               // [{ table, name }]
const devices = new Map();    // id -> last seen


// ============================================
//  Slide Rendering
// ============================================

function renderSlide(index) {
    if (index < 0 || index >= SLIDES.length) return;

    const slide = SLIDES[index];
    currentSlide = index;
    slideCounter.innerText = `${index + 1} / ${SLIDES.length}`;
    clearIntroTimers();

    if (index === 0) {
        titleScreen.style.display = 'flex';
        requestAnimationFrame(() => { titleScreen.style.opacity = '1'; });
        presLayer.classList.remove('active');
        presLayer.innerHTML = '';
        return;
    }

    titleScreen.style.opacity = '0';
    setTimeout(() => { if (currentSlide !== 0) titleScreen.style.display = 'none'; }, 1500);

    // Hide the device count once the talk starts
    if (!clientMonitorHidden) {
        clientMonitorHidden = true;
        clientMonitor.style.opacity = '0';
        setTimeout(() => { clientMonitor.style.display = 'none'; }, 1500);
    }

    if (slide.type === 'section-title') playStorm();

    presLayer.style.transition = 'opacity 0.6s ease-out';
    presLayer.classList.remove('active');

    setTimeout(() => {
        if (currentSlide !== index) return;
        presLayer.innerHTML = '';
        presLayer.style.transition = 'opacity 1s ease-in';

        switch (slide.type) {
            case 'intro':         renderIntro(); break;
            case 'characters':    renderCharacters(); break;
            case 'section-title': renderSectionTitle(slide); break;
            case 'reasoning':     renderReasoning(slide); break;
            case 'summary':       renderSummary(); break;
            case 'answer':        renderAnswer(); break;
            case 'citations':     renderWorksCited(); break;
        }

        requestAnimationFrame(() => presLayer.classList.add('active'));
    }, 300);
}

function el(tag, className, text) {
    const e = document.createElement(tag);
    if (className) e.className = className;
    if (text !== undefined) e.innerText = text;
    return e;
}

function show(...els) {
    requestAnimationFrame(() => els.forEach(e => e.classList.add('visible')));
}

function characterAt(table) {
    return CONTENT.characters[assignment[table - 1]];
}


function renderIntro() {
    const lines = CONTENT.intro.filter(l => l && l.trim());
    const list = lines.length ? lines : [MISSING];
    const e = el('div', 'intro-text');
    presLayer.appendChild(e);

    let i = 0;
    function showNext() {
        if (i >= list.length) return;   // the last line stays up
        e.innerText = list[i];
        setTimeout(() => e.classList.add('visible'), 100);
        if (i === list.length - 1) return;
        const hide = setTimeout(() => {
            e.classList.remove('visible');
            i++;
            introIntervals.push(setTimeout(showNext, 2000));
        }, 4000);
        introIntervals.push(hide);
    }
    showNext();
}


function renderCharacters() {
    const container = el('div', 'slide-book-content single-column');
    container.appendChild(el('div', 'content-section-title', 'THE CHARACTERS'));

    const list = el('ul', 'motif-list');
    for (let t = 1; t <= 5; t++) {
        const c = characterAt(t);
        list.appendChild(el('li', 'motif-item', `Table ${t} · ${c.name} — ${fill(c.who)}`));
    }
    container.appendChild(list);
    presLayer.appendChild(container);
    show(list);
}


function renderSectionTitle(slide) {
    const container = el('div', 'slide-book-title');
    const name = el('div', 'book-name', sectionName(slide.section));
    const sub = el('div', 'presenter-line', fill(CONTENT.sections[slide.section].title));
    container.appendChild(name);
    container.appendChild(sub);
    presLayer.appendChild(container);
    show(name, sub);
}


function renderReasoning(slide) {
    const container = el('div', 'slide-book-content single-column');
    container.appendChild(el('div', 'content-section-title', `${sectionName(slide.section).toUpperCase()} · THE REASONING`));

    const quotes = el('div', 'quote-container');
    for (let t = 1; t <= 5; t++) {
        const c = characterAt(t);
        const block = el('div', 'quote-block');
        block.appendChild(el('div', 'quote-text', fill(c[slide.section].reasoning)));
        const r = c[slide.section].rating;
        const who = el('div', 'quote-analysis', r ? `${c.name} · ${r}` : c.name);
        who.appendChild(el('span', 'table-no', `Table ${t}`));
        block.appendChild(who);
        quotes.appendChild(block);
    }
    container.appendChild(quotes);
    presLayer.appendChild(container);
    show(quotes);
}


function renderSummary() {
    const container = el('div', 'slide-theme-summary');
    const title = el('div', 'summary-title', 'How the Reasoning Changed');

    const table = el('table', 'summary-table');
    const head = el('tr');
    ['Character', ...SECTIONS.map(s => s.name)].forEach(h => head.appendChild(el('th', '', h)));
    const thead = el('thead');
    thead.appendChild(head);
    table.appendChild(thead);

    const tbody = el('tbody');
    CONTENT.characters.forEach(c => {
        const tr = el('tr');
        tr.appendChild(el('td', '', c.name));
        SECTIONS.forEach(s => tr.appendChild(el('td', '', fill(c[s.id].short))));
        tbody.appendChild(tr);
    });
    table.appendChild(tbody);

    container.appendChild(title);
    container.appendChild(table);
    presLayer.appendChild(container);
    show(title, table);
}


function renderAnswer() {
    const container = el('div', 'slide-book-content single-column');
    container.appendChild(el('div', 'content-section-title', 'OUR ANSWER'));

    const q = el('div', 'answer-question',
        'How are we seeing history repeating itself (again) in our modern day society? What is causing this to happen, and how can we protect ourselves?');
    container.appendChild(q);

    const parts = [
        ['HISTORY REPEATING', CONTENT.answer.repeating],
        ['THE CAUSE', CONTENT.answer.causes],
        ['PROTECTING OURSELVES', CONTENT.answer.protect],
    ];
    const blocks = parts.map(([label, text]) => {
        const block = el('div', 'answer-block');
        block.appendChild(el('div', 'quote-analysis', label));
        const body = el('div', 'theme-connection', fill(text));
        block.appendChild(body);
        container.appendChild(block);
        return body;
    });

    presLayer.appendChild(container);
    show(q, ...blocks);
}


function renderWorksCited() {
    const container = el('div', 'slide-works-cited');
    const title = el('div', 'works-title', 'Works Cited');
    const list = el('ul', 'citations-list');
    const cites = CONTENT.citations.filter(c => c && c.trim());
    (cites.length ? cites : [MISSING]).forEach(c => list.appendChild(el('li', 'citation-item', c)));
    container.appendChild(title);
    container.appendChild(list);
    presLayer.appendChild(container);
    show(title, list);
}


// ============================================
//  Storm fly-through (plays under each act title)
// ============================================

function playStorm() {
    stormTransition.innerHTML = '';
    stormTransition.style.transition = '';
    stormTransition.classList.add('active');

    const colors = [
        'rgba(80, 110, 160, 0.32)',
        'rgba(60, 85, 140, 0.26)',
        'rgba(100, 130, 180, 0.22)',
        'rgba(50, 70, 130, 0.30)',
        'rgba(120, 150, 200, 0.20)',
    ];

    for (let i = 0; i < 10; i++) {
        const cloud = el('div', 'storm-cloud');
        const size = 100 + Math.random() * 400;
        cloud.style.width = size + 'px';
        cloud.style.height = size + 'px';
        cloud.style.left = (20 + Math.random() * 60) + '%';
        cloud.style.top = (20 + Math.random() * 60) + '%';
        cloud.style.background = `radial-gradient(circle, ${colors[Math.floor(Math.random() * colors.length)]}, transparent 70%)`;
        cloud.style.animation = `cloud-rush ${4 + Math.random() * 3}s ease-in-out ${Math.random() * 1.5}s forwards`;
        stormTransition.appendChild(cloud);
    }

    if (stormTimeout) clearTimeout(stormTimeout);
    stormTimeout = setTimeout(() => {
        stormTransition.style.transition = 'opacity 1.5s ease-out';
        stormTransition.classList.remove('active');
        setTimeout(() => { stormTransition.innerHTML = ''; }, 1500);
    }, 7000);
}


function clearIntroTimers() {
    introIntervals.forEach(t => clearTimeout(t));
    introIntervals = [];
}


// ============================================
//  Connection (the projector is the host)
// ============================================

const link = createLink('projector');

function publish() {
    link.emit('state', { index: currentSlide, total: SLIDES.length, assignment, hands }, true);
}

function go(index) {
    index = Math.max(0, Math.min(SLIDES.length - 1, index));
    if (index === currentSlide) return;
    renderSlide(index);
    publish();
}

link.on('connect', publish);
link.on('next', () => go(currentSlide + 1));
link.on('prev', () => go(currentSlide - 1));

link.on('hello', (m) => {
    devices.set(m._from, Date.now());
    updateClientMonitor();
    if (m.wantState) publish();
});

link.on('raise_hand', (m) => {
    hands = hands.filter(h => h.table !== m.table);
    if (m.up) hands.push({ table: m.table, name: m.name || '' });
    updateRaisedHandsDisplay();
    publish();
});

link.on('lower_all_hands', () => {
    hands = [];
    updateRaisedHandsDisplay();
    publish();
});

setInterval(publish, 3000);
setInterval(updateClientMonitor, 3000);


// Raised hands display on host
function updateRaisedHandsDisplay() {
    let container = document.getElementById('raised-hands-display');
    if (!container) {
        container = document.createElement('div');
        container.id = 'raised-hands-display';
        container.style.cssText = 'position:fixed;top:15px;right:15px;z-index:100;font-family:var(--font);display:flex;flex-direction:column;gap:8px;align-items:flex-end;';
        document.body.appendChild(container);
    }
    container.innerHTML = '';
    if (hands.length === 0) return;

    const header = document.createElement('div');
    header.style.cssText = 'background:rgba(255,193,7,0.15);border:1px solid rgba(255,193,7,0.4);padding:8px 16px;border-radius:8px;color:#ffd93d;font-size:0.8rem;letter-spacing:2px;font-weight:700;backdrop-filter:blur(5px);';
    header.innerText = `✋ RAISED HANDS (${hands.length})`;
    container.appendChild(header);

    hands.forEach(h => {
        const e = document.createElement('div');
        e.style.cssText = 'background:rgba(0,0,0,0.6);border:1px solid rgba(255,193,7,0.3);padding:6px 14px;border-radius:6px;color:#fff;font-size:0.75rem;backdrop-filter:blur(5px);';
        e.innerText = `Table ${h.table}${h.name ? ' · ' + h.name : ''}`;
        container.appendChild(e);
    });

    const lowerBtn = document.createElement('button');
    lowerBtn.style.cssText = 'background:rgba(255,193,7,0.2);border:1px solid rgba(255,193,7,0.4);padding:8px 16px;border-radius:8px;color:#ffd93d;font-size:0.7rem;letter-spacing:2px;cursor:pointer;font-family:var(--font);text-transform:uppercase;';
    lowerBtn.innerText = 'LOWER ALL';
    lowerBtn.addEventListener('click', () => {
        hands = [];
        updateRaisedHandsDisplay();
        publish();
    });
    container.appendChild(lowerBtn);
}


// Client monitor: how many devices are connected
function updateClientMonitor() {
    const now = Date.now();
    for (const [id, t] of devices) if (now - t > 12000) devices.delete(id);
    clientMonitor.innerHTML = '';
    if (devices.size === 0) return;

    const e = document.createElement('div');
    e.style.cssText = 'background:rgba(0,0,0,0.6);border:1px solid rgba(144,202,249,0.4);padding:12px 20px;border-radius:10px;color:#fff;font-size:0.9rem;letter-spacing:2px;font-weight:700;backdrop-filter:blur(5px);box-shadow:0 0 20px rgba(144,202,249,0.2);';
    e.innerText = `DEVICES ONLINE: ${devices.size}`;
    clientMonitor.appendChild(e);
}


// ============================================
//  Keyboard Controls
// ============================================

document.addEventListener('keydown', (e) => {
    if (e.code === 'Space' || e.code === 'ArrowRight') {
        e.preventDefault();
        go(currentSlide + 1);
    }
    if (e.code === 'ArrowLeft') {
        e.preventDefault();
        go(currentSlide - 1);
    }
});


// Mouse hover on title (kept from ABSTRACT/ON)
const mainTitle = document.getElementById('main-title');
mainTitle.addEventListener('mouseover', () => {
    mainTitle.style.textShadow = '0 0 20px rgba(255, 255, 255, 0.8), 0 0 40px rgba(100, 200, 255, 0.5)';
});
mainTitle.addEventListener('mouseout', () => { mainTitle.style.textShadow = ''; });


// ============================================
//  Initial render
// ============================================

renderSlide(0);
publish();
