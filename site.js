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
for (const feature of document.querySelectorAll('[data-feature]')) {
  const image = feature.querySelector('[data-photo]');
  const caption = feature.querySelector('[data-caption]');
  const buttons = [...feature.querySelectorAll('[data-view]')];
  let selected = buttons[0];
  for (const button of buttons) {
    button.addEventListener('click', () => {
      selected.setAttribute('aria-pressed', 'false');
      selected = button;
      selected.setAttribute('aria-pressed', 'true');
      image.src = 'media/' + button.dataset.view + '.webp';
      image.alt = button.dataset.label;
      caption.textContent = button.dataset.label;
      image.classList.remove('swapped');
      requestAnimationFrame(() => image.classList.add('swapped'));
    });
  }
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
