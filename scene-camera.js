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
  // A dedicated still for each shot keeps detail sharp at the end of the move.
  const plates=shots.map(shot=>({...shot}));
  const loaded=plates.map(shot=>preload(shot).then(()=>true,()=>false));
  if(!await loaded[0])throw Error('View unavailable');
  const canvas=frame.querySelector('canvas');
  const g=canvas.getContext('2d',{alpha:false});
  if(!g)throw Error('Canvas unavailable');
  let layers=[{opacity:1,zoom:1,offset:0},{opacity:0,zoom:1.04,offset:1},{opacity:0,zoom:1.04,offset:1}];
  let running=0, revision=0, w=0,h=0,dpr=1;
  function paint() {
    if(!w||!h)return;
    g.setTransform(dpr,0,0,dpr,0,0);
    g.globalAlpha=1;
    g.fillStyle='#192224';g.fillRect(0,0,w,h);
    let sum=0;
    for(let i=0;i<plates.length;i++){
      const layer=layers[i], {image,x,y}=plates[i];
      if(layer.opacity<.001||!image.naturalWidth)continue;
      const scale=Math.max(w/image.naturalWidth,h/image.naturalHeight)*layer.zoom;
      const dw=image.naturalWidth*scale, dh=image.naturalHeight*scale;
      const ox=clamp(w/2-x*dw+layer.offset*w*.018,w-dw,0);
      const oy=clamp(h/2-y*dh,h-dh,0);
      sum+=layer.opacity;
      g.globalAlpha=layer.opacity/sum;
      g.drawImage(image,ox,oy,dw,dh);
    }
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
    const previous=layers.map((layer,i)=>layer.opacity>.001?{...layer}:{...layer,zoom:1.045,offset:1});
    const target=layers.map((_,i)=>({opacity:i===index?1:0,zoom:i===index?1:1.06,offset:i===index?0:-1}));
    if(reducedMotion.matches){layers=target;paint();done();return;}
    const start=performance.now(),duration=1350;
    function travel(time){
      const t=Math.min(1,(time-start)/duration), e=ease(t);
      layers=previous.map((plate,i)=>{
        const next={};
        for(const key of Object.keys(plate))next[key]=plate[key]+(target[i][key]-plate[key])*e;
        return next;
      });
      paint();
      if(t<1)running=requestAnimationFrame(travel);else done();
    }
    running=requestAnimationFrame(travel);
  }};
}
