// ── BidHub Space Canvas ──
(function () {
  const canvas = document.getElementById('space-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  let W, H, stars = [], nebulas = [], shootingStars = [], particles = [];
  let animId;
  let mouseX = 0, mouseY = 0, targetParX = 0, targetParY = 0, parX = 0, parY = 0;

  window.addEventListener('mousemove', (e) => {
    mouseX = (e.clientX / window.innerWidth - 0.5) * 2;   // -1..1
    mouseY = (e.clientY / window.innerHeight - 0.5) * 2;  // -1..1
  });

  function resize() {
    W = canvas.width = window.innerWidth;
    H = canvas.height = window.innerHeight;
  }

  function randRange(min, max) { return Math.random() * (max - min) + min; }

  function initStars() {
    stars = [];
    const count = Math.floor((W * H) / 2200);
    for (let i = 0; i < count; i++) {
      const depth = randRange(0.15, 1); // 0 = far away, 1 = close/foreground
      stars.push({
        x: Math.random() * W,
        y: Math.random() * H,
        depth,
        r: randRange(0.3, 1.6) * (0.5 + depth),
        opacity: randRange(0.2, 1) * (0.4 + depth * 0.6),
        speed: randRange(0.002, 0.008),
        phase: Math.random() * Math.PI * 2,
        color: pickStarColor()
      });
    }
  }

  function pickStarColor() {
    const colors = ['255,255,255', '200,180,255', '160,220,255', '255,220,180', '180,255,220'];
    return colors[Math.floor(Math.random() * colors.length)];
  }

  function initNebulas() {
    nebulas = [
      { x: W * 0.15, y: H * 0.3,  rx: W * 0.25, ry: H * 0.3,  c1: '124,58,237',  c2: '6,182,212',  a: 0.06 },
      { x: W * 0.8,  y: H * 0.15, rx: W * 0.2,  ry: H * 0.25, c1: '236,72,153',  c2: '124,58,237', a: 0.05 },
      { x: W * 0.6,  y: H * 0.75, rx: W * 0.18, ry: H * 0.2,  c1: '6,182,212',   c2: '167,139,250', a: 0.04 },
      { x: W * 0.35, y: H * 0.85, rx: W * 0.15, ry: H * 0.15, c1: '251,191,36',  c2: '249,115,22', a: 0.035 },
    ];
  }

  function spawnShootingStar() {
    const edge = Math.random() < 0.5 ? 0 : 1;
    const sx = edge === 0 ? randRange(0, W * 0.6) : randRange(W * 0.4, W);
    const sy = edge === 0 ? randRange(0, H * 0.3) : randRange(0, H * 0.2);
    shootingStars.push({
      x: sx, y: sy,
      vx: randRange(4, 10) * (Math.random() < 0.5 ? 1 : -0.5),
      vy: randRange(3, 7),
      len: randRange(80, 160),
      opacity: 1,
      fade: randRange(0.015, 0.03),
      width: randRange(1, 2.5),
      color: ['255,255,255', '200,200,255', '180,220,255'][Math.floor(Math.random() * 3)]
    });
  }

  let shootTimer = 0;
  function maybeSpawnStar(dt) {
    shootTimer += dt;
    if (shootTimer > randRange(1800, 4000)) {
      spawnShootingStar();
      shootTimer = 0;
    }
  }

  function drawNebulas() {
    nebulas.forEach(n => {
      const ox = n.x + parX * 18;
      const oy = n.y + parY * 18;
      const grad = ctx.createRadialGradient(ox, oy, 0, ox, oy, Math.max(n.rx, n.ry));
      grad.addColorStop(0,   `rgba(${n.c1},${n.a * 1.2})`);
      grad.addColorStop(0.4, `rgba(${n.c2},${n.a})`);
      grad.addColorStop(1,   `rgba(${n.c1},0)`);
      ctx.save();
      ctx.scale(n.rx / Math.max(n.rx, n.ry), n.ry / Math.max(n.rx, n.ry));
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(
        ox * Math.max(n.rx, n.ry) / n.rx,
        oy * Math.max(n.rx, n.ry) / n.ry,
        Math.max(n.rx, n.ry), 0, Math.PI * 2
      );
      ctx.fill();
      ctx.restore();
    });
  }

  function drawStars(t) {
    stars.forEach(s => {
      const twinkle = 0.5 + 0.5 * Math.sin(t * s.speed + s.phase);
      const alpha = s.opacity * (0.6 + 0.4 * twinkle);
      const px = s.x + parX * s.depth * 35;
      const py = s.y + parY * s.depth * 35;
      ctx.beginPath();
      ctx.arc(px, py, s.r, 0, Math.PI * 2);
      // subtle glow for larger / closer stars
      if (s.r > 1.0) {
        const grd = ctx.createRadialGradient(px, py, 0, px, py, s.r * 4);
        grd.addColorStop(0, `rgba(${s.color},${alpha})`);
        grd.addColorStop(1, `rgba(${s.color},0)`);
        ctx.fillStyle = grd;
        ctx.arc(px, py, s.r * 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(px, py, s.r, 0, Math.PI * 2);
      }
      ctx.fillStyle = `rgba(${s.color},${alpha})`;
      ctx.fill();
    });
  }

  function drawShootingStars() {
    shootingStars = shootingStars.filter(s => s.opacity > 0);
    shootingStars.forEach(s => {
      const dx = -s.vx / Math.hypot(s.vx, s.vy) * s.len;
      const dy = -s.vy / Math.hypot(s.vx, s.vy) * s.len;
      const grad = ctx.createLinearGradient(s.x, s.y, s.x + dx, s.y + dy);
      grad.addColorStop(0, `rgba(${s.color},${s.opacity})`);
      grad.addColorStop(1, `rgba(${s.color},0)`);
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.x + dx, s.y + dy);
      ctx.strokeStyle = grad;
      ctx.lineWidth = s.width;
      ctx.stroke();
      s.x += s.vx;
      s.y += s.vy;
      s.opacity -= s.fade;
    });
  }

  // Constellation dots (small clusters)
  let constellations = [];
  function initConstellations() {
    constellations = [];
    const clusters = 4;
    for (let c = 0; c < clusters; c++) {
      const cx = randRange(W * 0.1, W * 0.9);
      const cy = randRange(H * 0.1, H * 0.9);
      const pts = [];
      const n = Math.floor(randRange(3, 7));
      for (let i = 0; i < n; i++) {
        pts.push({ x: cx + randRange(-100, 100), y: cy + randRange(-60, 60) });
      }
      constellations.push(pts);
    }
  }

  function drawConstellations() {
    constellations.forEach(pts => {
      ctx.strokeStyle = 'rgba(167,139,250,0.07)';
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      pts.forEach((p, i) => {
        i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y);
      });
      ctx.stroke();
    });
  }

  let lastTime = 0;
  function loop(t) {
    animId = requestAnimationFrame(loop);
    const dt = t - lastTime;
    lastTime = t;

    // Smoothly ease parallax towards pointer position
    targetParX = mouseX;
    targetParY = mouseY;
    parX += (targetParX - parX) * 0.04;
    parY += (targetParY - parY) * 0.04;

    ctx.clearRect(0, 0, W, H);

    drawNebulas();
    drawConstellations();
    drawStars(t);
    drawShootingStars();
    maybeSpawnStar(dt);
  }

  function init() {
    resize();
    initStars();
    initNebulas();
    initConstellations();
    if (animId) cancelAnimationFrame(animId);
    requestAnimationFrame(loop);
  }

  window.addEventListener('resize', () => {
    init();
  });

  init();
})();
