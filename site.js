const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
if ('IntersectionObserver' in window && !reducedMotion.matches) {
  document.documentElement.classList.add('js');
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('is-visible');
      observer.unobserve(entry.target);
    }
  }, { threshold: 0.1 });
  document.querySelectorAll('.reveal').forEach(section => observer.observe(section));
}
const sceneMounts = new Map();
function prepareScene(frame) {
  if (sceneMounts.has(frame)) return sceneMounts.get(frame);
  const scene = frame.dataset.scene;
  const mounted = (scene === 'pulse'
    ? import('./scene-camera.js').then(module => module.mountCamera(frame, reducedMotion))
    : import('./scene-models.js').then(module => module.mountProduct(frame, scene, reducedMotion))
  ).catch(() => null);
  sceneMounts.set(frame, mounted);
  return mounted;
}
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) if (entry.isIntersecting) {
      prepareScene(entry.target);
      observer.unobserve(entry.target);
    }
  }, { rootMargin: '220px' });
  document.querySelectorAll('[data-scene]').forEach(frame => observer.observe(frame));
}
for (const feature of document.querySelectorAll('[data-feature]')) {
  const frame = feature.querySelector('[data-scene]');
  const image = feature.querySelector('[data-photo]');
  const caption = feature.querySelector('[data-caption]');
  const buttons = [...feature.querySelectorAll('[data-view]')];
  let selected = buttons[0];
  let revision = 0;
  buttons.forEach((button,index) => {
    button.addEventListener('click', async () => {
      if (button === selected) return;
      const request = ++revision;
      selected.setAttribute('aria-pressed', 'false');
      selected = button;
      selected.setAttribute('aria-pressed', 'true');
      caption.textContent = button.dataset.label;
      const engine = await prepareScene(frame);
      if (request !== revision) return;
      if (!engine || !frame.classList.contains('model-ready')) {
        const shot = new Image();
        shot.src = 'media/' + button.dataset.view + '.webp';
        await shot.decode().catch(() => {});
        if (request === revision) {
          image.src = shot.src;
          if (frame.dataset.scene === 'fold') frame.style.setProperty('--shot', 'url("' + shot.src + '")');
          image.alt = button.dataset.label;
          frame.classList.add('show-still');
          image.classList.remove('swapped');
          requestAnimationFrame(() => image.classList.add('swapped'));
        }
        return;
      }
      frame.classList.remove('show-still');
      if (index === 2) {
        const shot = new Image();
        shot.src = 'media/' + button.dataset.view + '.webp';
        const ready = shot.decode().catch(() => {});
        engine.change(index,async () => {
          await ready;
          if (request !== revision) return;
          image.src = shot.src;
          if (frame.dataset.scene === 'fold') frame.style.setProperty('--shot', 'url("' + shot.src + '")');
          image.alt = button.dataset.label;
          frame.classList.add('show-still');
        });
      } else {
        engine.change(index);
      }
    });
  });
}
const lightbox = document.querySelector('#lightbox');
const preview = lightbox.querySelector('img');
let trigger;
for (const button of document.querySelectorAll('[data-zoom]')) {
  button.addEventListener('click', () => {
    trigger = button;
    preview.src = 'media/' + button.dataset.zoom + '.webp';
    preview.alt = button.dataset.label;
    lightbox.querySelector('p').textContent = button.dataset.label;
    lightbox.showModal();
  });
}
lightbox.querySelector('button').addEventListener('click', () => lightbox.close());
lightbox.addEventListener('click', event => { if (event.target === lightbox) lightbox.close(); });
lightbox.addEventListener('close', () => trigger?.focus());
const signal = document.querySelector('#signal');
const pulse = document.querySelector('#play-pulse');
const pulseStatus = document.querySelector('#pulse-status');
let timer;
pulse.addEventListener('click', () => {
  clearTimeout(timer);
  signal.classList.remove('is-playing');
  requestAnimationFrame(() => requestAnimationFrame(() => signal.classList.add('is-playing')));
  pulseStatus.textContent = reducedMotion.matches ? 'Два удара, импульс по трассам, отклик панелей' : 'Передача импульса';
  timer = setTimeout(() => {
    signal.classList.remove('is-playing');
    pulseStatus.textContent = 'Удар → импульс → отклик';
  }, reducedMotion.matches ? 1000 : 2680);
});
