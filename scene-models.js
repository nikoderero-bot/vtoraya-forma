import * as T from './vendor/three.module.mjs';

const PI = Math.PI;
const tau = PI * 2;
const mix = T.MathUtils.lerp;
const palette = {
  cream: 0xe7d8b8,
  navy: 0x26373e,
  orange: 0xd56a26,
  metal: 0xb7bfc4,
  amber: 0xffc689,
  warm: 0xefe2cb
};
const productPoses = {
  orbit: [
    {azimuth: .55, elev: .69, distance: 5.85, x: 0, y: .32, z: 0, open: 0},
    {azimuth: .25, elev: .56, distance: 5.72, x: 0, y: .28, z: .30, open: .92},
    {azimuth: -.10, elev: .86, distance: 5.92, x: 0, y: .25, z: .55, open: 1.16}
  ],
  fold: [
    {azimuth: .38, elev: .16, distance: 6.85, x: 0, y: 1.18, z: 0, twist: 1, glow: 1},
    {azimuth: -.07, elev: .14, distance: 6.8, x: 0, y: 1.25, z: 0, twist: 0, glow: .65},
    {azimuth: -.45, elev: .11, distance: 7.34, x: 0, y: 1.23, z: 0, twist: 1, glow: 1.15}
  ]
};
const material = (color, options = {}) => new T.MeshStandardMaterial({color, roughness: .57, ...options});

function addMesh(parent, geometry, paint, x=0, y=0, z=0) {
  const mesh = new T.Mesh(geometry, paint);
  mesh.position.set(x,y,z);
  parent.add(mesh);
  return mesh;
}
function disc(parent, radius, depth, y, paint, smallRadius=radius) {
  return addMesh(parent,new T.CylinderGeometry(radius,smallRadius,depth,96),paint,0,y,0);
}
function roundedWedge(inner, outer, halfAngle, height, bevel = .012) {
  const shape = new T.Shape();
  for (let ring=0;ring<2;ring++) {
    for(let i=0;i<=24;i++) {
      const a = ring===0 ? mix(-halfAngle,halfAngle,i/24) : mix(halfAngle,-halfAngle,i/24);
      const r = ring===0 ? outer : inner;
      const x = Math.sin(a)*r, y = -Math.cos(a)*r;
      if(ring===0 && i===0) shape.moveTo(x,y); else shape.lineTo(x,y);
    }
  }
  shape.closePath();
  const geometry = new T.ExtrudeGeometry(shape,{depth:height,bevelEnabled:true,bevelThickness:bevel,bevelSize:bevel,bevelSegments:3,steps:1});
  geometry.rotateX(-PI/2);
  return geometry;
}
function label(text) {
  const canvas = document.createElement('canvas');
  canvas.width=256; canvas.height=128;
  const g=canvas.getContext('2d');
  g.fillStyle='#283631';
  g.font='600 64px system-ui, sans-serif';
  g.textAlign='center';g.textBaseline='middle';
  g.fillText(text,128,64);
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;
  return new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
}
function orbit(scene) {
  const body = new T.Group();scene.add(body);
  const navy=material(palette.navy), cream=material(palette.cream), orange=material(palette.orange);
  const deep=material(0x1b262a), inside=material(0x3c4d52), foil=material(palette.metal,{metalness:.6,roughness:.36});
  disc(body,1.235,.10,.058,orange,1.19);
  disc(body,1.215,.065,.132,navy);
  const drawer = new T.Group();body.add(drawer);
  const days=['ПН','ВТ','СР','ЧТ','ПТ','СБ','ВС'];
  for(let i=0;i<7;i++) {
    const angle=i*tau/7;
    const top = new T.Group(); body.add(top);top.rotation.y=angle;
    addMesh(top,roundedWedge(.15,1.21,.435,.082),cream,0,.532,0);
    const tile=addMesh(top,new T.PlaneGeometry(.31,.16),label(days[i]),0,.630,.89);
    tile.rotation.x=-PI/2;
    const cartridge=i===0?drawer:new T.Group();
    if(i>0)body.add(cartridge);
    cartridge.rotation.y=angle;
    addMesh(cartridge,roundedWedge(.205,1.21,.405,.055),navy,0,.177,0);
    addMesh(cartridge,roundedWedge(1.075,1.205,.388,.202,.015),navy,0,.228,0);
    const grab = addMesh(cartridge,new T.SphereGeometry(1,28,12),deep,0,.342,1.218);
    grab.scale.set(.124,.035,.012);
  }
  for(const sign of [-1,1]) {
    const divider=addMesh(drawer,new T.BoxGeometry(.036,.16,.74),inside,sign*.275,.31,.663);
    divider.rotation.y=sign*.31;
  }
  const packet = new T.Group();drawer.add(packet);
  packet.rotation.y=-.12;packet.position.set(0,.27,.68);
  addMesh(packet,new T.BoxGeometry(.32,.021,.52),foil);
  const tabletGeom=new T.SphereGeometry(.052,20,12);
  for (let row=0;row<3;row++) for (let col=0;col<2;col++) {
    const blister=addMesh(packet,tabletGeom,foil,(col-.5)*.136,.014,(row-1)*.142);
    blister.scale.set(.95,.49,1.12);
  }
  disc(body,.145,.05,.579,cream);
  const arrowShape=new T.Shape();
  arrowShape.moveTo(-.055,0);arrowShape.lineTo(.055,0);arrowShape.lineTo(0,.101);arrowShape.closePath();
  addMesh(body,new T.ShapeGeometry(arrowShape),orange,0,.083,1.244);
  return state => { drawer.position.z=state.open; };
}

function fold(scene) {
  const lamp=new T.Group();scene.add(lamp);
  const graphite=material(0x333735,{roughness:.47});
  const hdpe=material(0xeee1c8,{side:T.DoubleSide,roughness:.5,emissive:0xd08b4c,emissiveIntensity:.23});
  const cap=material(0xcf6727,{roughness:.53});
  const diffuser=material(0xffe6bc,{emissive:0xff9c44,roughness:.79,emissiveIntensity:1});
  disc(lamp,.64,.105,.061,graphite,.60);
  disc(lamp,.61,.09,.15,graphite,.63);
  const inner=disc(lamp,.263,1.68,1.03,diffuser,.355);
  const head=new T.Group();lamp.add(head);
  disc(head,.250,.065,.04,hdpe,.32);
  disc(head,.241,.15,.142,cap);
  disc(head,.246,.027,.218,cap);
  const rib=new T.BoxGeometry(.021,.107,.026);
  for(let i=0;i<36;i++) {
    const a=i/36*tau;
    const mesh=addMesh(head,rib,cap,.238*Math.sin(a),.143,.238*Math.cos(a));
    mesh.rotation.y=a;
  }
  disc(lamp,.558,.077,.20,hdpe,.575);
  const ribbons = [];
  const levels=42;
  for(let i=0;i<12;i++){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.BufferAttribute(new Float32Array((levels+1)*6),3));
    const indices=[];
    for(let j=0;j<levels;j++){
      const p=j*2;indices.push(p,p+1,p+2,p+1,p+3,p+2);
    }
    geo.setIndex(indices);
    const strip=addMesh(lamp,geo,hdpe);
    strip.frustumCulled=false;
    ribbons.push(geo);
  }
  function reshape(state) {
    const twist=state.twist;
    const length=mix(2.03,1.82,twist);
    head.position.y=.24+length;
    head.rotation.y=twist*1.52;
    inner.scale.y=mix(1,.94,twist);
    diffuser.emissiveIntensity=state.glow*.9;
    hdpe.emissiveIntensity=state.glow*.22;
    ribbons.forEach((geo,i)=>{
      const pos=geo.attributes.position;
      for(let j=0;j<=levels;j++) {
        const t=j/levels;
        const shoulder=T.MathUtils.smoothstep(t,.72,1);
        const r=mix(.548,.249,shoulder)+Math.sin(t*PI)*.084*twist;
        const a=i*tau/12+1.52*twist*t;
        const width=mix(.188,.220,twist);
        for(let side=0;side<2;side++) {
          const edge=a+(side===0?-width:width);
          pos.setXYZ(2*j+side,r*Math.sin(edge),.235+t*length,r*Math.cos(edge));
        }
      }
      pos.needsUpdate=true;
      geo.computeVertexNormals();
    });
  }
  return reshape;
}
function shadow(scene,width,height,opacity) {
  const c=document.createElement('canvas');c.width=c.height=128;
  const g=c.getContext('2d');
  const gradient=g.createRadialGradient(64,64,5,64,64,63);
  gradient.addColorStop(0,'rgba(0,0,0,.88)');
  gradient.addColorStop(.55,'rgba(0,0,0,.43)');
  gradient.addColorStop(1,'rgba(0,0,0,0)');
  g.fillStyle=gradient;g.fillRect(0,0,128,128);
  const plane=addMesh(scene,new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),opacity,transparent:true,depthWrite:false}),.10,.004,.11);
  plane.rotation.x=-PI/2;
}

export function mountProduct(frame, kind, reducedMotion) {
  const canvas=frame.querySelector('canvas');
  const context=canvas.getContext('webgl2',{antialias:true,alpha:false});
  if(!context) throw Error('WebGL 2 unavailable');
  const renderer=new T.WebGLRenderer({canvas,context,antialias:true,alpha:false});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1,1.65));
  renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.27;
  const scene=new T.Scene();
  scene.background=new T.Color(kind==='orbit'?0xc9cdc0:0xc2a08d);
  scene.fog=new T.Fog(scene.background,12,29);
  addMesh(scene,new T.PlaneGeometry(200,200),material(kind==='orbit'?0xc9cdc0:0xc2a08d)).rotation.x=-PI/2;
  scene.add(new T.HemisphereLight(0xfff6e8,0x776b64,2.1));
  const key=new T.DirectionalLight(0xffeddb,2.3);key.position.set(-4,7,3);scene.add(key);
  const rim=new T.DirectionalLight(0xe4eeff,.93);rim.position.set(2,3,-4);scene.add(rim);
  shadow(scene,kind==='orbit'?3.4:2.55,kind==='orbit'?3.05:2.25,.36);
  const animateProduct=kind==='orbit'?orbit(scene):fold(scene);
  const camera=new T.PerspectiveCamera(33,1,.1,110);
  const poses=productPoses[kind];
  let state={...poses[0]}, running=0, width=0, height=0;
  function draw() {
    if(!width||!height)return;
    const distance=state.distance * Math.max(1,1.47/camera.aspect);
    const horizontal=Math.cos(state.elev)*distance;
    camera.position.set(state.x+Math.sin(state.azimuth)*horizontal,state.y+Math.sin(state.elev)*distance,state.z+Math.cos(state.azimuth)*horizontal);
    camera.lookAt(state.x,state.y,state.z);
    animateProduct(state);
    renderer.render(scene,camera);
  }
  const resize=()=>{
    width=frame.clientWidth;height=frame.clientHeight;
    if(!width||!height)return;
    renderer.setSize(width,height,false);
    camera.aspect=width/height;camera.updateProjectionMatrix();draw();
  };
  new ResizeObserver(resize).observe(frame);
  resize();
  frame.classList.add('model-ready');
  canvas.addEventListener('webglcontextlost',event=>{
    event.preventDefault();
    frame.classList.remove('model-ready');
  });
  canvas.addEventListener('webglcontextrestored',()=>{
    draw();
    frame.classList.add('model-ready');
  });
  return {change(index,done=()=>{}){
    cancelAnimationFrame(running);
    const target=poses[index], a={...state};
    if(reducedMotion.matches){state={...target};draw();done();return;}
    const started=performance.now();
    const duration=index===2?1100:960;
    const renderFrame=now=>{
      const t=Math.min(1,(now-started)/duration);
      const eased=t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
      for(const field of Object.keys(target))state[field]=mix(a[field],target[field],eased);
      draw();
      if(t<1)running=requestAnimationFrame(renderFrame);else done();
    };
    running=requestAnimationFrame(renderFrame);
  }};
}
