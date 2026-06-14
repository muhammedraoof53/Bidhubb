// ── BidHub 3D Interaction Effects ──
// Pure presentation layer: adds realistic 3D tilt to product cards
// and a subtle parallax to the hero planet scene. Does not touch app state.
(function () {
  const MAX_TILT = 10; // degrees

  function applyTilt(card, e) {
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const px = x / rect.width;   // 0..1
    const py = y / rect.height;  // 0..1

    const rotateY = (px - 0.5) * MAX_TILT * 2;   // left/right
    const rotateX = (0.5 - py) * MAX_TILT * 2;   // up/down

    card.style.transform = `translateY(-6px) translateZ(20px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
    card.style.setProperty('--glare-x', `${px * 100}%`);
    card.style.setProperty('--glare-y', `${py * 100}%`);
  }

  function resetTilt(card) {
    card.style.transform = '';
  }

  document.addEventListener('mousemove', function (e) {
    const card = e.target.closest && e.target.closest('.product-card');
    if (card) applyTilt(card, e);
  });

  document.addEventListener('mouseleave', function (e) {
    if (e.target && e.target.classList && e.target.classList.contains('product-card')) {
      resetTilt(e.target);
    }
  }, true);

  // Reset any tilted cards on scroll/resize so re-rendered grids don't stick
  window.addEventListener('scroll', () => {
    document.querySelectorAll('.product-card[style*="rotate"]').forEach(resetTilt);
  }, { passive: true });

  // ── Parallax for hero 3D scene based on pointer position ──
  const heroScene = () => document.querySelector('.hero-3d-scene');
  document.addEventListener('mousemove', function (e) {
    const scene = heroScene();
    if (!scene) return;
    const w = window.innerWidth, h = window.innerHeight;
    const px = (e.clientX / w - 0.5) * 2;  // -1..1
    const py = (e.clientY / h - 0.5) * 2;
    scene.style.transform = `rotateY(${px * 8}deg) rotateX(${-py * 8}deg)`;
  });
})();
