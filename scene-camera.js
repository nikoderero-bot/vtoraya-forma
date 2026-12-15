const shots=[
  {file:'pulse-hero', x:.51, y:.48},
  {file:'pulse-route-hd', x:.52, y:.46},
  {file:'pulse-texture-hd', x:.50, y:.50}
];
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
const ease=t=>t*t*(3-2*t);
const preload=shot=>{
  const image=new Image();
  image.src='media/'+shot.file+'.webp';
  shot.image=image;
  return image.decode();
};

export async function mountCamera(frame,reducedMotion) {
  const plates=shots.map(shot=>({...shot}));
  const loaded=plates.map(shot=>preload(shot).then(()=>true,()=>false));
  if(!await loaded[0])throw Error('View unavailable');
  const canvas=frame.querySelector('canvas');
  const g=canvas.getContext('2d',{alpha:false});
  if(!g)throw Error('Canvas unavailable');
  let active=0, exposure=1, scale=1, running=0, revision=0, w=0,h=0,dpr=1;
  function paint() {
    if(!w||!h)return;
    const {image,x,y}=plates[active];
    if(!image.naturalWidth)return;
    const fit=Math.max(w/image.naturalWidth,h/image.naturalHeight)*scale;
    const dw=image.naturalWidth*fit,dh=image.naturalHeight*fit;
    const ox=clamp(w/2-x*dw,w-dw,0);
    const oy=clamp(h/2-y*dh,h-dh,0);
    g.setTransform(dpr,0,0,dpr,0,0);
    g.globalAlpha=1;
    g.fillStyle='#192224';g.fillRect(0,0,w,h);
    g.globalAlpha=exposure;
    g.drawImage(image,ox,oy,dw,dh);
    g.globalAlpha=1;
  }
  const resize=()=>{
    w=frame.clientWidth;h=frame.clientHeight;
    dpr=Math.min(window.devicePixelRatio || 1,1.8);
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    paint();
  };
  new ResizeObserver(resize).observe(frame);
  resize();
  frame.classList.add('model-ready');
  return {async change(index,done=()=>{}){
    const request=++revision;
    if(!await loaded[index]||request!==revision)return;
    cancelAnimationFrame(running);
    if(reducedMotion.matches){active=index;exposure=1;scale=1;paint();done();return;}
    const source=active,fromExposure=exposure,fromScale=scale;
    const start=performance.now(),duration=820,cut=.44;
    function travel(time){
      const t=Math.min(1,(time-start)/duration);
      if(t<cut){
        const e=ease(t/cut);
        active=source; exposure=fromExposure*(1-e);
        scale=fromScale+(1.025-fromScale)*e;
      }else{
        const e=ease((t-cut)/(1-cut));
        active=index;exposure=e;scale=1.018-.018*e;
      }
      paint();
      if(t<1)running=requestAnimationFrame(travel);else done();
    }
    running=requestAnimationFrame(travel);
  }};
}
