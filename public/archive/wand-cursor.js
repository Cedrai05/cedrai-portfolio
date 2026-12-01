(() => {
  const finePointer = matchMedia('(hover:hover) and (pointer:fine)');
  const reducedMotion = matchMedia('(prefers-reduced-motion:reduce)');
  const root = document.documentElement;
  let layer;
  let activePointer = null;
  let previous = null;
  let lastTrail = 0;
  let castCount = 0;
  const spells = ['LUMOS', 'REVELIO', 'APARECIUM', 'ACCIO'];

  function updatePointer() {
    root.classList.toggle('wand-cursor-ready', finePointer.matches);
    if (!finePointer.matches) stopCasting();
  }
  function stopCasting() {
    activePointer = null;
    previous = null;
  }
  function effect(className, x, y) {
    if (!layer) {
      layer = document.createElement('div');
      layer.className = 'wand-spell-layer';
      layer.setAttribute('aria-hidden', 'true');
      document.body.append(layer);
    }
    const node = document.createElement('span');
    node.className = className;
    node.style.left = `${x}px`;
    node.style.top = `${y}px`;
    layer.append(node);
    node.addEventListener('animationend', () => node.remove(), { once: true });
    setTimeout(() => node.remove(), 1000);
    return node;
  }
  function cast(x, y) {
    effect('wand-spell-burst', x, y);
    const word = effect('wand-spell-word', Math.min(x + 17, innerWidth - 95), Math.max(y - 27, 12));
    word.textContent = spells[castCount++ % spells.length];
    for (let i = 0; i < 7; i++) {
      const angle = Math.PI * 2 * i / 7;
      const mote = effect('wand-spell-mote', x, y);
      mote.style.setProperty('--mote-x', `${Math.cos(angle) * 34}px`);
      mote.style.setProperty('--mote-y', `${Math.sin(angle) * 34}px`);
    }
  }
  updatePointer();
  finePointer.addEventListener('change', updatePointer);
  document.addEventListener('pointerdown', event => {
    if (!finePointer.matches || event.button !== 0 || !['mouse', 'pen'].includes(event.pointerType)) return;
    activePointer = event.pointerId;
    previous = { x: event.clientX, y: event.clientY };
    lastTrail = performance.now();
    if (!reducedMotion.matches) cast(event.clientX, event.clientY);
  }, { passive: true });
  document.addEventListener('pointermove', event => {
    if (event.pointerId !== activePointer || !(event.buttons & 1) || reducedMotion.matches || !previous) return;
    const now = performance.now();
    const dx = event.clientX - previous.x, dy = event.clientY - previous.y;
    const distance = Math.hypot(dx, dy);
    if (now - lastTrail < 35 || distance < 7) return;
    const length = Math.min(distance, 70);
    const startX = event.clientX - dx / distance * length;
    const startY = event.clientY - dy / distance * length;
    const stroke = effect('wand-spell-stroke', startX, startY);
    stroke.style.width = `${length}px`;
    stroke.style.transform = `rotate(${Math.atan2(dy, dx)}rad)`;
    const mote = effect('wand-spell-mote', event.clientX, event.clientY);
    mote.style.setProperty('--mote-x', `${Math.random() * 18 - 9}px`);
    mote.style.setProperty('--mote-y', `${Math.random() * 18 - 9}px`);
    previous = { x: event.clientX, y: event.clientY };
    lastTrail = now;
  }, { passive: true });
  document.addEventListener('pointerup', event => { if (event.pointerId === activePointer) stopCasting(); }, { passive: true });
  document.addEventListener('pointercancel', event => { if (event.pointerId === activePointer) stopCasting(); }, { passive: true });
  window.addEventListener('blur', stopCasting);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stopCasting(); });
})();
