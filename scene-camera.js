const poses=[
  {x:.49,y:.475,zoom:1,tilt:0},
  {x:.742,y:.225,zoom:2.08,tilt:-.034},
  {x:.73,y:.28,zoom:2.75,tilt:.025}
];
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
const ease=t=>t*t*(3-2*t);

export async function mountCamera(frame, reducedMotion) {
  const img=frame.querySelector('[data-photo]');
  const source=new Image();
  source.src=img.src;
  await source.decode();
  const canvas=frame.querySelector('canvas');
  const g=canvas.getContext('2d',{alpha:false});
  if(!g)throw Error('Canvas unavailable');
  let view={...poses[0]}, running=0, w=0,h=0;
  let dpr=1;
  function paint() {
    if(!w||!h)return;
    const sw=source.naturalWidth,sh=source.naturalHeight;
    const fit=Math.max(w/sw,h/sh)*view.zoom*(1+Math.abs(view.tilt)*2);
    const dw=sw*fit,dh=sh*fit;
    const x=clamp(w/2-view.x*dw,w-dw,0);
    const y=clamp(h/2-view.y*dh,h-dh,0);
    g.setTransform(dpr,0,0,dpr,0,0);
    g.fillStyle='#172023';g.fillRect(0,0,w,h);
    g.translate(w/2,h/2);g.rotate(view.tilt);g.translate(-w/2,-h/2);
    g.drawImage(source,x,y,dw,dh);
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
  return {change(index,done=()=>{}){
    cancelAnimationFrame(running);
    const previous={...view}, target=poses[index];
    if(reducedMotion.matches){view={...target};paint();done();return;}
    const start=performance.now(),duration=1300;
    function travel(time){
      const t=Math.min(1,(time-start)/duration), e=ease(t);
      for(const field of Object.keys(target))view[field]=previous[field]+(target[field]-previous[field])*e;
      paint();
      if(t<1)running=requestAnimationFrame(travel);else done();
    }
    running=requestAnimationFrame(travel);
  }};
}
