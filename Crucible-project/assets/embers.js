/* Ember particles: the crucible's fire, rising behind every screen.
   Same idea as the ABSTRACT/ON storm canvas, turned upside down. */
(function () {
  const canvas = document.getElementById('embers');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let w, h, parts = [];
  const dense = canvas.dataset.density ? parseFloat(canvas.dataset.density) : 1;

  function resize() {
    w = canvas.width = canvas.offsetWidth || window.innerWidth;
    h = canvas.height = canvas.offsetHeight || window.innerHeight;
  }
  window.addEventListener('resize', resize);
  resize();

  class Ember {
    constructor(first) { this.reset(first); }
    reset(first) {
      this.x = Math.random() * w;
      this.y = first ? Math.random() * h : h + 10;
      this.r = Math.random() * 1.8 + 0.4;
      this.vy = -(Math.random() * 0.9 + 0.3);
      this.phase = Math.random() * Math.PI * 2;
      this.sway = Math.random() * 0.6 + 0.2;
      this.life = Math.random() * 0.6 + 0.4;
      this.hue = 20 + Math.random() * 25;
    }
    step() {
      this.phase += 0.02;
      this.y += this.vy;
      this.x += Math.sin(this.phase) * this.sway;
      if (this.y < -10) this.reset(false);
    }
    draw() {
      const fade = Math.min(1, this.y / h + 0.15) * this.life;
      ctx.beginPath();
      ctx.fillStyle = `hsla(${this.hue}, 95%, 60%, ${fade})`;
      ctx.shadowColor = `hsla(${this.hue}, 100%, 55%, ${fade})`;
      ctx.shadowBlur = 8;
      ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  class Smoke {
    constructor() { this.reset(true); }
    reset(first) {
      this.x = Math.random() * w;
      this.y = first ? Math.random() * h : h + 200;
      this.size = Math.random() * 220 + 160;
      this.vy = -(Math.random() * 0.25 + 0.05);
      this.vx = (Math.random() - 0.5) * 0.3;
      this.o = Math.random() * 0.05 + 0.015;
    }
    step() {
      this.x += this.vx;
      this.y += this.vy;
      if (this.y < -this.size) this.reset(false);
    }
    draw() {
      const g = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, this.size);
      g.addColorStop(0, `rgba(255, 140, 70, ${this.o})`);
      g.addColorStop(1, 'rgba(255, 140, 70, 0)');
      ctx.shadowBlur = 0;
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const n = Math.round(140 * dense);
  for (let i = 0; i < n; i++) parts.push(new Ember(true));
  for (let i = 0; i < Math.round(18 * dense); i++) parts.unshift(new Smoke());

  function loop() {
    ctx.clearRect(0, 0, w, h);
    for (const p of parts) { p.step(); p.draw(); }
    requestAnimationFrame(loop);
  }
  loop();
})();
