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
      engine.change(index);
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

for (const gallery of document.querySelectorAll('[data-gallery]')) {
  const track=gallery.querySelector('[data-track]');
  const back=gallery.querySelector('[data-prev]');
  const forward=gallery.querySelector('[data-next]');
  const count=gallery.querySelector('output');
  const items=Array.from(track.children);
  const position=(item)=>item.offsetLeft-items[0].offsetLeft;
  function current(){
    return items.reduce((best,item,index)=>Math.abs(position(item)-track.scrollLeft) < Math.abs(position(items[best])-track.scrollLeft) ? index : best,0);
  }
  function refresh(){
    const left=track.scrollLeft, right=left+track.clientWidth;
    const first=items.findIndex(item=>position(item)+item.offsetWidth>left+8);
    const visible=items.reduce((last,item,i)=>position(item)+8<right?i:last,first);
    const label=first===visible?String(first+1):`${first+1}–${visible+1}`;
    const next=`${label} / ${items.length}`;
    if(count.value!==next)count.value=next;
    back.disabled=left<=2;
    forward.disabled=right>=track.scrollWidth-2;
  }
  function step(direction){
    const next=Math.max(0,Math.min(items.length-1,current()+direction));
    track.scrollTo({left:position(items[next]),behavior:reducedMotion.matches?'instant':'smooth'});
  }
  back.addEventListener('click',()=>step(-1));
  forward.addEventListener('click',()=>step(1));
  track.addEventListener('scroll',refresh,{passive:true});
  new ResizeObserver(refresh).observe(track);
  refresh();
}
const sections=[...document.querySelectorAll('main>.project')];
const links=[...document.querySelectorAll('.nav-links a')];
if('IntersectionObserver' in window){
  const readNav=new IntersectionObserver(entries=>{
    for(const entry of entries){
      if(!entry.isIntersecting)continue;
      links.forEach(link=>{
        if(link.hash==='#'+entry.target.id)link.setAttribute('aria-current','location');
        else link.removeAttribute('aria-current');
      });
    }
  },{rootMargin:'-20% 0px -65% 0px'});
  sections.forEach(section=>readNav.observe(section));
}
