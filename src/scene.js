/* All scene geometry and surface textures are generated locally. */
window.startIsland = () => {
if(window.islandStarted)return;
window.islandStarted=true;
'use strict';
const T=THREE, stage=document.querySelector('#stage'), canvas=document.querySelector('#scene');
let renderer;
try{renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'})}
catch(error){
 document.querySelector('#fallback').hidden=false;
 document.querySelectorAll('[data-panel]').forEach(b=>b.onclick=()=>window.IslandContent.open(b.dataset.panel));
 window.islandReady=true;window.dispatchEvent(new Event('island-ready'));
 return;
}
renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.14;
const scene=new T.Scene(),camera=new T.PerspectiveCamera(35,1,.1,100);
const V=(x,y,z)=>new T.Vector3(x,y,z),clamp=T.MathUtils.clamp,lerp=T.MathUtils.lerp;
let seed=23847;
function random(){seed=seed*16807%2147483647;return(seed-1)/2147483646}
function smooth(a,b,x){let t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)}
function group(parent=scene){let g=new T.Group();parent.add(g);return g}
const hemi=new T.HemisphereLight(0xfff0dc,0xe7d9cc,1.65);scene.add(hemi);
const sun=new T.DirectionalLight(0xffe4c4,2.65);sun.position.set(-7,13,9);sun.castShadow=true;
sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-13,right:13,top:12,bottom:-12,near:1,far:45});
sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.035;sun.shadow.bias=-.0002;sun.shadow.radius=3;scene.add(sun);
const rim=new T.DirectionalLight(0xd5e8ff,1.15);rim.position.set(5,8,-9);scene.add(rim);
// Two independent maps keep the dyed colour subtle while retaining fine relief.
function woolMaps(){
 const n=512,b=document.createElement('canvas');b.width=b.height=n;
 let c=b.getContext('2d');c.fillStyle='#aaa';c.fillRect(0,0,n,n);
 for(let i=0;i<110000;i++){
  let x=random()*n,y=random()*n,a=random()*Math.PI*2,l=1.5+random()*6;
  c.strokeStyle=['#eeeeee88','#55555565','#dddddd99','#77777755'][i%4];c.lineWidth=.55+random()*.75;
  c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+Math.cos(a)*l*.5+.7,y+Math.sin(a)*l*.5,x+Math.cos(a)*l,y+Math.sin(a)*l);c.stroke();
 }
 // Longer, softly tangled fibers remain visible at miniature viewing distances.
 for(let i=0;i<16000;i++){
  let x=random()*n,y=random()*n,a=random()*6.283,l=5+random()*17;
  c.strokeStyle=i%2?'#ededed50':'#66666646';c.lineWidth=.7+random()*.8;
  c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+Math.cos(a)*l*.5+2,y+Math.sin(a)*l*.5,x+Math.cos(a)*l,y+Math.sin(a)*l);c.stroke();
 }
 let bump=new T.CanvasTexture(b);bump.wrapS=bump.wrapT=T.RepeatWrapping;bump.anisotropy=renderer.capabilities.getMaxAnisotropy();
 const d=document.createElement('canvas');d.width=d.height=n;let dc=d.getContext('2d');dc.fillStyle='#f0eee8';dc.fillRect(0,0,n,n);
 dc.globalAlpha=.32;dc.drawImage(b,0,0);dc.globalAlpha=1;
 let color=new T.CanvasTexture(d);color.colorSpace=T.SRGBColorSpace;color.wrapS=color.wrapT=T.RepeatWrapping;color.anisotropy=bump.anisotropy;
 return {bump,color};
}
const wool=woolMaps(),materials=new Map();
function felt(color,repeat=1){
 let key=color+'_'+repeat;if(materials.has(key))return materials.get(key);
 let map=wool.color.clone(),bump=wool.bump.clone();map.repeat.set(repeat,repeat);bump.repeat.set(repeat,repeat);map.needsUpdate=bump.needsUpdate=true;
 let m=new T.MeshPhysicalMaterial({color,map,bumpMap:bump,bumpScale:.045,roughness:1,metalness:0,
  sheen:.55,sheenRoughness:1,sheenColor:new T.Color(color).lerp(new T.Color(0xfff2de),.38)});
 materials.set(key,m);return m;
}
function mesh(geo,mat,parent=scene){
 let m=new T.Mesh(geo,typeof mat==='number'?felt(mat):mat);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
}
const sphere=new T.SphereGeometry(1,24,18),softCache=new Map();
function softGeo(e){
 if(softCache.has(e))return softCache.get(e);
 let geo=new T.SphereGeometry(1,36,24),p=geo.attributes.position;
 const sp=x=>Math.sign(x)*Math.pow(Math.abs(x),e);
 for(let i=0;i<p.count;i++)p.setXYZ(i,sp(p.getX(i)),sp(p.getY(i)),sp(p.getZ(i)));
 geo.computeVertexNormals();softCache.set(e,geo);return geo;
}
function blob(g,col,x,y,z,a,b,c,e=1){
 let m=mesh(e===1?sphere:softGeo(e),col,g);m.position.set(x,y,z);m.scale.set(a,b,c);return m;
}
function tube(g,col,points,r=.04){
 let curve=new T.CatmullRomCurve3(points.map(p=>Array.isArray(p)?V(...p):p));
 return mesh(new T.TubeGeometry(curve,24,r,8,false),col,g);
}
function taper(g,col,points,r0,r1){
 let curve=new T.CatmullRomCurve3(points.map(p=>V(...p))),n=20,rad=10,frames=curve.computeFrenetFrames(n,false),p=[],uv=[],idx=[];
 for(let i=0;i<=n;i++){
  let c=curve.getPointAt(i/n),r=lerp(r0,r1,i/n);
  for(let j=0;j<=rad;j++){let a=j/rad*Math.PI*2,v=c.clone().addScaledVector(frames.normals[i],r*Math.cos(a)).addScaledVector(frames.binormals[i],r*Math.sin(a));p.push(v.x,v.y,v.z);uv.push(j/rad,i/n);
   if(i<n&&j<rad){let k=i*(rad+1)+j;idx.push(k,k+1,k+rad+1,k+1,k+rad+2,k+rad+1)}
  }
 }
 let geo=new T.BufferGeometry();geo.setIndex(idx);geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals();return mesh(geo,col,g);
}
function roundBox(g,col,x,y,z,w,h,d,e=.36){
 return blob(g,col,x,y,z,w/2,h/2,d/2,e);
}
// A continuous, rounded island. Its underside closes the mesh.
function edgeFactor(a){return 1+.026*Math.sin(3*a+.5)+.018*Math.cos(5*a-.8)+.012*Math.sin(8*a)}
function radius(x,z){let a=Math.atan2(z/5.1,x/7.1);return Math.hypot(x/7.1,z/5.1)/edgeFactor(a)}
function riverX(z){return 1.10*Math.sin(z*.86+.27)-.12}
function riverW(z){return .48+.10*smooth(-4,4,z)+.045*Math.cos(z*1.8)}
function hill(x,z,cx,cz,rx,rz,h){return h*Math.exp(-(((x-cx)/rx)**2+((z-cz)/rz)**2))}
function landY(x,z){
 let r=radius(x,z),d=Math.abs(x-riverX(z)),w=riverW(z);
 let h=hill(x,z,.15,-3.35,2.65,1.65,1.85)+hill(x,z,-4.5,-2.15,1.65,1.65,1.18)+hill(x,z,4.0,-2.55,2.1,1.7,1.28)
  +hill(x,z,-2.0,-.9,1.3,1.2,.38)+hill(x,z,2.4,.1,1.5,1.25,.36);
 let source=smooth(-2.75,-2.1,z);
 h*=1-smooth(.74,.97,r);
 h*=lerp(1,smooth(w+.22,w+1.45,d),source);
 let base=.18+h+.035*Math.sin(2.1*x+.4*z)*Math.cos(1.8*z);
 base=lerp(base,-.18,(1-smooth(w*.69,w+.23,d))*source);
 base=lerp(base,-.04,smooth(.96,1.04,r));
 let t=clamp((r-.88)/.16,0,1);
 return base-.89*(1-Math.sqrt(1-t*t));
}
function place(g,x,z,extra=0){g.position.set(x,landY(x,z)+extra,z);return g}
function terrain(){
 let pos=[],uv=[],col=[],idx=[],rings=160,seg=256;
 let c0=new T.Color(0x91ad53),c1=new T.Color(0xc0c878),c2=new T.Color(0x77984f),soil=new T.Color(0x9daf62);
 for(let j=0;j<=rings+18;j++)for(let i=0;i<=seg;i++){
  let q=(j-rings)/18,a=i/seg*Math.PI*2;
  let r=j<=rings?j/rings*1.04:q<.44?1.04-.07*(1-Math.cos(q/.44*Math.PI/2)):.97*(1-(q-.44)/.56);
  let x=7.1*r*edgeFactor(a)*Math.cos(a),z=5.1*r*edgeFactor(a)*Math.sin(a);
  let rimY=j<=rings?0:landY(7.1*1.04*edgeFactor(a)*Math.cos(a),5.1*1.04*edgeFactor(a)*Math.sin(a));
  let y=j<=rings?landY(x,z):q<.44?rimY-.53*Math.sin(q/.44*Math.PI/2):lerp(rimY-.53,-1.49,smooth(.44,1,q));
  pos.push(x,y,z);uv.push(x/2.0,z/2.0);
  let n=clamp(.5+.20*Math.sin(x*2.7+z*1.2)*Math.cos(z*2.3)+.14*Math.sin(x*7-z*4),0,1);
  let c=c0.clone().lerp(c1,n).lerp(c2,.1+.08*Math.cos(x*1.7-z));
  c.lerp(new T.Color(0xb3bd76),smooth(.90,1.055,r)*.58);
  if(j>rings)c.lerp(soil,.24*smooth(rings,rings+10,j));col.push(c.r,c.g,c.b);
  if(j<rings+18&&i<seg){let k=j*(seg+1)+i;idx.push(k,k+1,k+seg+1,k+1,k+seg+2,k+seg+1)}
 }
 let geo=new T.BufferGeometry();geo.setIndex(idx);geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setAttribute('color',new T.Float32BufferAttribute(col,3));geo.computeVertexNormals();
 let mat=felt(0xffffff).clone();mat.vertexColors=true;mat.side=T.DoubleSide;mat.bumpScale=.11;mesh(geo,mat);
}
terrain();
// Fibers wrap the rounded edge and underside as well as the meadow.
{
 let p=[],c=[],palette=[0x9bb166,0xb7bd78,0x849c53].map(x=>new T.Color(x));
 for(let i=0;i<14000;i++){
  let a=random()*Math.PI*2,t=random()*Math.PI/2,r=1.04-.07*(1-Math.cos(t));
  let x=7.1*r*edgeFactor(a)*Math.cos(a),z=5.1*r*edgeFactor(a)*Math.sin(a);
  let y=landY(7.1*1.04*edgeFactor(a)*Math.cos(a),5.1*1.04*edgeFactor(a)*Math.sin(a))-.53*Math.sin(t);
  let b=a+(random()-.5)*.009;
  p.push(x,y,z,x+Math.cos(b)*.023,y+(random()-.5)*.038,z+Math.sin(b)*.023);
  let col=palette[i%3];c.push(col.r,col.g,col.b,col.r,col.g,col.b);
 }
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));
 scene.add(new T.LineSegments(g,new T.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.32,depthWrite:false})));
}
// Short felt fibers follow the actual terrain surface, including its slopes.
{
 let p=[],colors=[],palette=[0x9eb66a,0xc2c884,0x829e55,0xb1bd72].map(c=>new T.Color(c));
 for(let i=0;i<95000;i++){
  let x=(random()-.5)*15,z=(random()-.5)*11;
  if(radius(x,z)>1.025||Math.abs(x-riverX(z))<riverW(z)+.10)continue;
  let a=random()*6.283,l=.022+random()*.055,xx=x+Math.cos(a)*l,zz=z+Math.sin(a)*l;
  p.push(x,landY(x,z)+.012,z,xx,landY(xx,zz)+.016,zz);
  let c=palette[i%4];colors.push(c.r,c.g,c.b,c.r,c.g,c.b);
 }
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 scene.add(new T.LineSegments(g,new T.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.30,depthWrite:false})));
}
// River is a separate curved surface, recessed into the terrain.
const waterMap=wool.color.clone();waterMap.repeat.set(1,5);waterMap.needsUpdate=true;
const waterBump=wool.bump.clone();waterBump.repeat.set(1,5);waterBump.needsUpdate=true;
const waterMat=new T.MeshPhysicalMaterial({color:0x83c6e4,map:waterMap,bumpMap:waterBump,bumpScale:.038,roughness:.72,sheen:.3,sheenRoughness:1,side:T.DoubleSide});
{
 let p=[],uv=[],idx=[];
 function shoreEnd(u){
  let lo=4,hi=5.7;
  for(let n=0;n<18;n++){let z=(lo+hi)/2,x=riverX(z)+(u-.5)*2*(riverW(z)+.18);if(radius(x,z)<1.039)lo=z;else hi=z}
  return lo;
 }
 let ends=Array.from({length:13},(_,j)=>shoreEnd(j/12));
 for(let i=0;i<=200;i++)for(let j=0;j<=12;j++){
  let u=j/12,z=lerp(-2.65,ends[j],i/200),x=riverX(z)+(u-.5)*2*(riverW(z)+.18)*smooth(-2.65,-2.25,z);
  let y=.055+.006*Math.sin(z*8+x*4)-.89*(1-Math.sqrt(1-clamp((radius(x,z)-.88)/.16,0,1)**2));
  p.push(x,y,z);uv.push(u,i/200);
  if(i<200&&j<12){let k=i*13+j;idx.push(k,k+13,k+1,k+1,k+13,k+14)}
 }
 let g=new T.BufferGeometry();g.setIndex(idx);g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();
 let m=mesh(g,waterMat);m.castShadow=false;
 // Wrap the stream over the rounded felt rim.
 let ep=[],eu=[],ei=[];
 for(let i=0;i<=12;i++)for(let j=0;j<=12;j++){
  let t=i/12,u=j/12,z0=ends[j],x0=riverX(z0)+(u-.5)*2*(riverW(z0)+.18);
  let f=(1.04-.07*(1-Math.cos(t*Math.PI/2)))/1.04,x=x0*f,z=z0*f,r=clamp((radius(x0,z0)-.88)/.16,0,1);
  let y=.055+.006*Math.sin(z0*8+x0*4)-.89*(1-Math.sqrt(1-r*r))-.53*Math.sin(t*Math.PI/2);
  ep.push(x,y,z);eu.push(u,1+t*.05);
  if(i<12&&j<12){let k=i*13+j;ei.push(k,k+13,k+1,k+1,k+13,k+14)}
 }
 let eg=new T.BufferGeometry();eg.setIndex(ei);eg.setAttribute('position',new T.Float32BufferAttribute(ep,3));eg.setAttribute('uv',new T.Float32BufferAttribute(eu,2));eg.computeVertexNormals();mesh(eg,waterMat).castShadow=false;
}
const ripples=[];
for(let i=0;i<25;i++){
 let z=-4.5+random()*9,x=riverX(z)+(random()-.5)*riverW(z);
 let m=mesh(new T.RingGeometry(.06,.068,32),new T.MeshBasicMaterial({color:0xd7f1f6,transparent:true,opacity:.4,depthWrite:false,side:T.DoubleSide}));
 m.rotation.x=-Math.PI/2;m.position.set(x,.071-.96*smooth(.88,1.055,radius(x,z)),z);m.castShadow=false;ripples.push(m);
}
// Short wool-blue highlights travel along the channel with the current.
const currents=[];let currentGeometry;
{
 let positions=new Float32Array(34*7*3),geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.BufferAttribute(positions,3));currentGeometry=geo;
 let index=[];for(let i=0;i<34;i++)for(let j=0;j<6;j++)index.push(i*7+j,i*7+j+1);
 geo.setIndex(index);let lines=new T.LineSegments(geo,new T.LineBasicMaterial({color:0xd3ecf0,transparent:true,opacity:.40,depthWrite:false}));
 lines.frustumCulled=false;scene.add(lines);
 for(let i=0;i<34;i++)currents.push({phase:random()*7.1,side:(random()-.5)*1.05,len:.12+random()*.23});
}
function updateCurrents(time){
 let p=currentGeometry.attributes.position;
 currents.forEach((s,i)=>{
  let z=-2.16+((s.phase+time*.30)%7.05);
  for(let j=0;j<7;j++){
   let zz=z+(j/6-.5)*s.len,xx=riverX(zz)+s.side*riverW(zz)+.018*Math.sin(j/6*Math.PI);
   let r=clamp((radius(xx,zz)-.88)/.16,0,1),yy=.071-.89*(1-Math.sqrt(1-r*r));
   p.setXYZ(i*7+j,xx,yy,zz);
  }
 });p.needsUpdate=true;
}
// Soft, terrain-conforming contact shadows supplement the moving light shadow.
const aoCanvas=document.createElement('canvas');aoCanvas.width=aoCanvas.height=128;
{
 let c=aoCanvas.getContext('2d'),g=c.createRadialGradient(64,64,1,64,64,63);
 g.addColorStop(0,'rgba(62,45,23,.34)');g.addColorStop(.5,'rgba(62,45,23,.16)');g.addColorStop(1,'rgba(62,45,23,0)');c.fillStyle=g;c.fillRect(0,0,128,128);
}
const aoTex=new T.CanvasTexture(aoCanvas);aoTex.colorSpace=T.SRGBColorSpace;
const aoMat=new T.MeshBasicMaterial({map:aoTex,transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2});
function contact(x,z,rx,rz){
 let g=new T.PlaneGeometry(2,2,12,12),p=g.attributes.position;
 for(let i=0;i<p.count;i++){let xx=x+p.getX(i)*rx,zz=z+p.getY(i)*rz;p.setXYZ(i,xx,landY(xx,zz)+.025,zz)}
 g.computeVertexNormals();let m=new T.Mesh(g,aoMat);scene.add(m);
}
function extrude(g,shape,depth,col,bevel=.04){
 let geo=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSize:bevel,bevelThickness:bevel,bevelSegments:4,curveSegments:18,steps:1});
 return mesh(geo,col,g);
}
function archShape(w,h){
 let s=new T.Shape();s.moveTo(-w/2,0);s.lineTo(w/2,0);s.lineTo(w/2,h-w/2);
 s.absarc(0,h-w/2,w/2,0,Math.PI,false);s.lineTo(-w/2,0);return s;
}
const buildingOccluders=[];
function cottage(x,z,scale=1,roof=0xc95549){
 contact(x,z,.95*scale,.75*scale);
 let g=place(group(),x,z,.015);g.scale.setScalar(scale);
 roundBox(g,0xf3dfc0,0,.44,0,1.18,.90,1.0,.30);
 let gable=new T.Shape();gable.moveTo(-.56,.80);gable.lineTo(0,1.20);gable.lineTo(.56,.80);gable.closePath();
 let ga=extrude(g,gable,.96,0xf3dfc0,.035);ga.position.z=-.48;
 let roofShape=new T.Shape();roofShape.moveTo(-.77,.88);roofShape.quadraticCurveTo(-.79,.93,-.71,1.00);
 roofShape.lineTo(-.12,1.41);roofShape.quadraticCurveTo(0,1.50,.12,1.41);
 roofShape.lineTo(.71,1.00);roofShape.quadraticCurveTo(.80,.94,.77,.88);
 roofShape.lineTo(.70,.86);roofShape.lineTo(0,1.29);roofShape.lineTo(-.70,.86);roofShape.closePath();
 let roofMesh=extrude(g,roofShape,1.26,roof,.045);roofMesh.position.z=-.63;
 // Soft stitched seams run down both roof slopes.
 for(let side of [-1,1])for(let zz of [-.43,-.12,.19,.50]){
  tube(g,0xd16a57,[[side*.07,1.465,zz],[side*.39,1.23,zz],[side*.74,.97,zz]],.009);
 }
 roundBox(g,0xe8caa5,.35,1.32,-.27,.19,.42,.20,.35);
 roundBox(g,roof,.35,1.54,-.27,.26,.08,.26,.35);
 let doorFrame=extrude(g,archShape(.34,.60),.038,0xb47b50,.025);doorFrame.position.set(.23,.035,.49);
 let door=extrude(g,archShape(.275,.53),.035,0x9f6345,.018);door.position.set(.23,.045,.535);
 blob(g,0xe7ba67,.32,.29,.596,.027,.027,.024);
 function windowAt(parent,xx,yy,zz){
  roundBox(parent,0xb17a52,xx,yy,zz,.35,.35,.075,.32);
  roundBox(parent,0x94b7b8,xx,yy,zz+.042,.26,.26,.045,.32);
  roundBox(parent,0xf1d3a1,xx,yy,zz+.071,.024,.27,.022,.35);
  roundBox(parent,0xf1d3a1,xx,yy,zz+.071,.27,.024,.022,.35);
 }
 windowAt(g,-.31,.49,.505);
 let side=group(g);side.position.set(.59,0,0);side.rotation.y=Math.PI/2;windowAt(side,0,.49,0);
 let otherSide=group(g);otherSide.position.set(-.59,0,0);otherSide.rotation.y=-Math.PI/2;windowAt(otherSide,0,.49,0);
 let back=group(g);back.position.z=-.50;back.rotation.y=Math.PI;windowAt(back,0,.49,0);
 roundBox(g,0xa6724b,-.31,.29,.57,.39,.09,.17,.35);
 for(let i=0;i<4;i++)blob(g,[0xe8b65c,0xd88e9c][i%2],-.44+i*.09,.36,.61,.04,.045,.04);
 g.traverse(o=>{if(o.isMesh)buildingOccluders.push(o)});
 return g;
}
cottage(-3.85,-1.6,.93);cottage(-2.1,-2.45,.65,0xc96a5d);
cottage(2.65,-3.25,.60,0xb76e74);cottage(4.5,.05,.97);
cottage(-3.35,2.65,.78,0xd46b59);cottage(3.05,-.75,.65,0xb887a2);
// A curved bridge with a planked deck, rails and posts.
{
 let z=1.08,x=riverX(z),g=group();g.position.set(x,.10,z);
 for(let i=-7;i<=7;i++){
  let xx=i*.112,yy=.08+.18*(1-(i/7)**2);
  let p=roundBox(g,0xb97e52,xx,yy,0,.112,.09,.64,.30);p.rotation.z=-i*.013;
 }
 for(let zz of [-.29,.29]){
  tube(g,0x9b5f3a,[[-.81,.09,zz],[0,.23,zz],[.81,.09,zz]],.045);
  tube(g,0xb0784e,[[-.79,.40,zz],[0,.61,zz],[.79,.40,zz]],.042);
  for(let xx of [-.75,-.38,0,.38,.75]){
   let yy=.08+.18*(1-(xx/.8)**2);
   tube(g,0xa66e46,[[xx,yy,zz],[xx,yy+.32,zz]],.03);
  }
 }
}
// Irregular wool crowns use continuous sculpted surfaces, not stacks of spheres.
const crownCache=[];
for(let variant=0;variant<5;variant++){
 let g=new T.SphereGeometry(1,38,28),p=g.attributes.position;
 for(let i=0;i<p.count;i++){
  let x=p.getX(i),y=p.getY(i),z=p.getZ(i);
  let n=1+.065*Math.sin(7*x+variant)*Math.cos(6*z-3*y)+.032*Math.cos(11*y+5*z+variant);
  p.setXYZ(i,x*n,y*n,z*n);
 }
 g.computeVertexNormals();crownCache.push(g);
}
function crown(g,col,x,y,z,a,b,c,v){
 let m=mesh(crownCache[v%5],col,g);m.position.set(x,y,z);m.scale.set(a,b,c);return m;
}
const fuzzGeos=[],fuzzMats=new Map();
for(let v=0;v<5;v++){
 let p=[];
 for(let i=0;i<750;i++){
  let y=random()*2-1,a=random()*6.283,r=Math.sqrt(1-y*y),x=r*Math.cos(a),z=r*Math.sin(a);
  let f=1+.065*Math.sin(7*x+v)*Math.cos(6*z-3*y)+.032*Math.cos(11*y+5*z+v);
  x*=f;y*=f;z*=f;
  p.push(x,y,z,x*1.025+(random()-.5)*.025,y*1.025+(random()-.5)*.025,z*1.025+(random()-.5)*.025);
 }
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));fuzzGeos.push(g);
}
const originalCrown=crown;
// Fuzzy silhouettes are attached to each sculpted crown in local space.
function fuzzyCrown(g,col,x,y,z,a,b,c,v){
 let m=originalCrown(g,col,x,y,z,a,b,c,v);
 if(!fuzzMats.has(col))fuzzMats.set(col,new T.LineBasicMaterial({color:new T.Color(col).lerp(new T.Color(0xffeac1),.36),transparent:true,opacity:.34,depthWrite:false}));
 m.add(new T.LineSegments(fuzzGeos[v%5],fuzzMats.get(col)));return m;
}
const treePalette=[0x709d58,0x92ad5d,0xc7af54,0xd68b47,0x60935c];
const trees=[];
function tree(x,z,size=1,ci=0){
 contact(x,z,.62*size,.46*size);
 let g=place(group(),x,z,.01);g.scale.setScalar(size);
 taper(g,0x88603c,[[0,0,0],[-.04,.42,0],[.03,.88,.01],[.03,1.13,0]],.13,.055);
 taper(g,0x88603c,[[0,.46,0],[-.23,.76,.03],[-.31,1.06,.04]],.065,.025);
 for(let a of [.4,2.1,3.7,5.1]){
  let x=Math.cos(a)*.105,z=Math.sin(a)*.105;
  tube(g,0x9b7049,[[x,.10,z],[x-.02,.37,z],[x+.025,.66,z*.8]],.009);
 }
 let leaves=group(g);leaves.position.y=.83;
 fuzzyCrown(leaves,treePalette[ci%5],0,.38,0,.48,.62,.46,ci);
 fuzzyCrown(leaves,treePalette[ci%5],-.27,.24,.04,.30,.37,.31,ci+1);
 fuzzyCrown(leaves,treePalette[ci%5],.26,.20,-.07,.27,.35,.30,ci+2);
 trees.push(leaves);return g;
}
let treeLocations=[[-6,-.9],[-5.8,-1.8],[-5.4,-2.5],[-4.1,-3.2],[-3.4,-3.7],[-2.7,-4],[-1.8,-4.3],[1.8,-4],[2.7,-3.8],[3.5,-3.4],[5.3,-2.8],[5.9,-2],[6.2,-1.1],[5.8,-.2],[5.5,1.2],[-6,1],[-5.4,2.1],[-4.8,.3],[-3.2,-2.8],[-2.2,-3.1],[2.2,-2.5],[3.3,-2.8],[4.3,-.9]];
treeLocations.forEach(([x,z],i)=>tree(x,z,.68+random()*.43,i%5));
// Smaller trees follow the back slopes, leaving the summit visible.
[[-1.2,-4.15],[-.45,-4.32],[.55,-4.28],[1.25,-4.12],[-4.65,-2.9],[-5.25,-2.65],[4.55,-3.35],[5.15,-2.95]].forEach(([x,z],i)=>tree(x,z,.43+random()*.19,(i+1)%5));
// The swing is attached to a fork of this larger tree.
{
 let x=-2.35,z=.05;contact(x,z,.85,.63);
 let g=place(group(),x,z);
 taper(g,0x80583a,[[0,0,0],[-.10,.65,0],[0,1.35,.05],[.10,1.9,.08]],.19,.085);
 taper(g,0x80583a,[[0,.9,0],[.46,1.46,.4],[.95,1.78,.70]],.11,.055);
 taper(g,0x80583a,[[0,1.02,0],[-.46,1.52,-.08],[-.68,1.83,-.1]],.10,.045);
 let leaves=group(g);leaves.position.y=1.72;
 fuzzyCrown(leaves,0x87a95b,0,.26,0,.87,.64,.74,2);
 fuzzyCrown(leaves,0x91b264,-.58,.12,-.04,.51,.47,.49,3);
 fuzzyCrown(leaves,0x9bb86a,.53,.13,.16,.53,.46,.48,4);trees.push(leaves);
}
const flowers=[];
const meadowBeds=[[-5.6,2.8],[-4.4,3.4],[-2.2,3.7],[-1.7,2.1],[2.9,3.45],[4.8,3.1],[5.6,1.6],[5.8,-.8],[-5.7,-.2],[-3.1,-.7],[2.2,.3],[3.4,-1.5],[-.8,-2.4]];
for(let i=0;i<260;i++){
 let bed=meadowBeds[Math.floor((i-130)/10)];
 let x=bed?bed[0]+(random()-.5)*.85:(random()-.5)*13.8,z=bed?bed[1]+(random()-.5)*.65:(random()-.5)*9.8;
 if(radius(x,z)>.91||Math.abs(x-riverX(z))<riverW(z)+.27)continue;
 let g=place(group(),x,z,.01),s=.72+random()*.72;g.scale.setScalar(s);flowers.push(g);
 let stem=blob(g,0x72914c,0,.11,0,.015,.13,.015);stem.rotation.z=-.10;
 let leaf=blob(g,0x829f54,-.055,.08,0,.07,.023,.04);leaf.rotation.z=-.5;
 let col=[0xf1c36e,0xe895a4,0xf6e4bb,0xcf9cba][i%4];
 for(let j=0;j<5;j++){let a=j/5*Math.PI*2,m=blob(g,col,Math.cos(a)*.06,.22+Math.sin(a)*.045,Math.sin(a)*.035,.052,.047,.04);m.rotation.z=a}
 blob(g,0xe0ad44,0,.23,.035,.039,.04,.038);
}
// Merge repeated meadow details into instanced meshes.
scene.updateMatrixWorld(true);
{
 let bins=new Map();
 for(let g of flowers){
  g.traverse(o=>{
   if(!o.isMesh)return;let key=o.geometry.uuid+'_'+o.material.uuid;
   if(!bins.has(key))bins.set(key,[]);bins.get(key).push(o);
  });
 }
 for(let arr of bins.values()){
  let m=new T.InstancedMesh(arr[0].geometry,arr[0].material,arr.length);
  arr.forEach((o,i)=>{m.setMatrixAt(i,o.matrixWorld);o.removeFromParent()});
  m.castShadow=true;m.receiveShadow=true;scene.add(m);
 }
}
const windTime={value:0};
{
 let p=[],col=[];
 for(let i=0;i<2700;i++){
  let x=(random()-.5)*14,z=(random()-.5)*10;
  if(radius(x,z)>.98||Math.abs(x-riverX(z))<riverW(z)+.20)continue;
  let y=landY(x,z),c=new T.Color([0x91a951,0xa8b65d,0x879f50][i%3]);
  for(let j=0;j<3;j++){
   let dx=(random()-.5)*.13,dz=(random()-.5)*.13,h=.04+random()*.10;
   p.push(x-.014,y,z,x+.014,y,z,x+dx,y+h,z+dz);
   for(let k=0;k<3;k++)col.push(c.r,c.g,c.b);
  }
 }
 let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('color',new T.Float32BufferAttribute(col,3));geo.computeVertexNormals();
 let mat=new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide});
 mat.onBeforeCompile=s=>{
  s.uniforms.uWind=windTime;s.vertexShader='uniform float uWind;\n'+s.vertexShader;
  s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n transformed.x += 0.012 * sin(uWind * 1.4 + position.x * 2.0 + position.z);');
 };
 let m=mesh(geo,mat);m.castShadow=false;
}
function bow(g,x,y,z,color){
 for(let side of [-1,1]){
  let b=blob(g,color,x+side*.125,y,z,.16,.115,.085,.78);b.rotation.z=side*.48;
 }
 blob(g,color,x,y,z+.052,.085,.083,.07);
}
function ear(g,x,y,z,color,side){
 let geo=new T.SphereGeometry(1,28,22),p=geo.attributes.position;
 for(let i=0;i<p.count;i++){let yy=p.getY(i),f=1-.75*Math.max(0,yy);p.setXYZ(i,p.getX(i)*f,yy,p.getZ(i)*f)}
 geo.computeVertexNormals();let m=mesh(geo,color,g);m.position.set(x,y,z);m.scale.set(.19,.28,.17);m.rotation.z=-side*.22;
 let inner=blob(g,0xe8a5a5,x,y+.02,z+.12,.09,.16,.045,.82);inner.rotation.z=-side*.22;
}
// Fine fibers sit on the same sculpted surface as the cat's head.
const catFurGeometry=(()=>{
 let p=[],sp=x=>Math.sign(x)*Math.pow(Math.abs(x),.58);
 for(let i=0;i<3200;i++){
  let y=random()*2-1,a=random()*Math.PI*2,r=Math.sqrt(1-y*y),x=r*Math.cos(a),z=r*Math.sin(a);
  let xx=sp(x)*.55,yy=sp(y)*.36,zz=sp(z)*.335;
  p.push(xx,yy,zz,xx+x*.009+(random()-.5)*.012,yy+y*.009+(random()-.5)*.012,zz+z*.009+(random()-.5)*.012);
 }
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));return g;
})();
const catFurMaterial=new T.LineBasicMaterial({color:0xffedda,transparent:true,opacity:.42,depthWrite:false});
function catModel(kind){
 const white=0xf8eee0,pink=0xe98fae,red=0xd94843,blue=0x79b4d8;
 let g=group(),body=group(g),head=group(g),eyes=[],arms=[],legs=[];
 const clothes=[0x287ca8,blue,pink,red][kind];
 blob(body,white,0,.35,0,.25,.30,.205,.62);
 blob(body,clothes,0,.34,.015,.255,.24,.215,.55);
 let tail=group(body);tail.position.set(0,.23,-.15);
 taper(tail,white,[[0,0,0],[.22,-.02,-.17],[.37,.09,-.22],[.39,.24,-.18]],.075,.055);
 blob(tail,white,.39,.24,-.18,.056,.056,.056);
 for(let side of [-1,1]){
  let leg=group(body);leg.position.set(side*.135,.20,0);legs.push(leg);
  blob(leg,kind===2?pink:kind===3?red:white,0,-.085,0,.095,.13,.10);
  blob(leg,kind===3?red:white,0,-.15,.055,.115,.082,.15,.7);
  let arm=group(body);arm.position.set(side*.235,.43,.01);arms.push(arm);
  blob(arm,kind===0?0xf0be3d:clothes,side*.04,-.10,0,.10,.17,.11);
  blob(arm,white,side*.04,-.23,.035,.098,.11,.105);
 }
 head.position.y=.79;
 blob(head,white,0,0,0,.55,.36,.335,.58);
 head.add(new T.LineSegments(catFurGeometry,catFurMaterial));
 ear(head,-.36,.20,-.015,white,-1);ear(head,.36,.20,-.015,white,1);
 for(let side of [-1,1]){
  let eye=group(head);eye.position.set(side*.205,-.018,.317);eyes.push(eye);
  blob(eye,0x453128,0,0,0,.046,.072,.034);
  blob(eye,0xfff0dc,-.011,.023,.027,.011,.014,.008);
  blob(head,0xeaa0a5,side*.33,-.115,.29,.083,.038,.025);
  for(let j=0;j<3;j++){
   tube(head,0x684638,[[side*.36,.005-j*.06,.322],[side*.45,.015-j*.071,.300],[side*.53,.025-j*.079,.255]],.010);
  }
 }
 blob(head,0xe8b936,0,-.075,.344,.060,.041,.035);
 bow(head,.33,.24,.23,kind===2?pink:red);
 if(kind===0){
  for(let side of [-1,1])roundBox(body,clothes,side*.135,.46,.16,.065,.22,.055);
  roundBox(body,0xd1ad86,0,.42,.29,.36,.24,.14);
  blob(body,0x574438,0,.42,.377,.09,.09,.055);
  blob(body,0x426071,0,.42,.423,.06,.06,.028);
  roundBox(body,0xb39174,-.09,.55,.29,.08,.035,.06);
 }
 if(kind===1){
  let skirt=new T.CylinderGeometry(.19,.34,.22,48,4);
  let p=skirt.attributes.position;
  for(let i=0;i<p.count;i++){let x=p.getX(i),z=p.getZ(i),a=Math.atan2(z,x),f=1+.055*Math.cos(a*12);p.setXYZ(i,x*f,p.getY(i),z*f)}
  skirt.computeVertexNormals();let s=mesh(skirt,blue,body);s.position.y=.19;
  for(let i=0;i<9;i++){let a=i/8*Math.PI;blob(body,0xf8e4c9,.17*Math.cos(a),.49-.03*Math.sin(a),.15*Math.sin(a),.022,.022,.022)}
  tube(head,0xc49858,[[-.19,.34,0],[-.11,.48,0],[0,.38,0],[.09,.52,0],[.18,.35,0]],.019);
  for(let [x,y] of [[-.11,.48],[.09,.52],[0,.38]])blob(head,0xf3e1c2,x,y,0,.037,.037,.037);
  roundBox(body,0xf1d3b5,.35,.20,.16,.22,.22,.19);
  roundBox(body,red,.35,.20,.16,.045,.23,.20);bow(body,.35,.32,.20,red);
 }
 if(kind===3){
  blob(head,0xf8eee0,0,.21,.10,.49,.075,.30,.55);
  blob(head,0xf8eee0,0,.19,.34,.31,.038,.18,.55);
  blob(body,0xf8eee0,0,.46,.17,.115,.07,.04);
  for(let y of [.40,.33])blob(body,red,0,y,.22,.024,.024,.024);
  blob(body,red,0,.22,0,.27,.15,.22,.5);
 }
 return {g,body,head,eyes,arms,legs,tail};
}
// Distinct poses and grounded props.
let workCat=catModel(0);place(workCat.g,-4.15,.63,.015);workCat.g.rotation.y=.80;
workCat.arms.forEach(a=>a.rotation.x=-1.25);
let resumeCat=catModel(2);place(resumeCat.g,1.55,2.65,.015);resumeCat.g.rotation.y=-.25;
resumeCat.body.position.y=-.075;resumeCat.head.position.y-=.075;
resumeCat.legs.forEach(l=>l.rotation.x=-1.05);
let rod=group(resumeCat.g);rod.position.set(-.24,.29,.29);
tube(rod,0xa27446,[[0,0,0],[-.32,.38,.10],[-.78,.59,.28],[-1.05,.54,.45]],.024);
tube(rod,0xe4cfac,[[-1.05,.54,.45],[-1.08,.07,.46],[-1.09,-.40,.47]],.009);
blob(rod,0xd95d4a,-1.09,-.40,.47,.045,.07,.045);
let chair=place(group(),4.45,2.03,.01);chair.rotation.y=-.35;
for(let x of [-.3,.3]){
 tube(chair,0xb17c50,[[x,0,.47],[x,.27,.08],[x,.55,-.42]],.047);
 tube(chair,0xb17c50,[[x,0,-.35],[x,.26,.10]],.047);
}
let seat=roundBox(chair,0xe5c894,0,.29,.08,.65,.10,.9);seat.rotation.x=.12;
let back=roundBox(chair,0xe5c894,0,.50,-.30,.65,.10,.62);back.rotation.x=.83;
let aboutCat=catModel(3);chair.add(aboutCat.g);aboutCat.g.position.set(0,.38,.20);aboutCat.g.rotation.x=-1.22;aboutCat.g.scale.setScalar(.88);
let swingFrame=place(group(),-1.40,.90,.01),swing=group(swingFrame);swing.position.y=1.94;
// A forked bough and crosspiece carry the swing ropes.
let anchor=swingFrame.position.clone().add(V(0,1.94,0));
taper(scene,0x80583a,[[ -2.35,landY(-2.35,.05)+1.35,.05],[-1.80,anchor.y-.17,.55],[anchor.x,anchor.y,anchor.z]],.10,.058);
taper(swingFrame,0x8e6341,[[-.43,1.94,0],[0,1.96,0],[.43,1.94,0]],.057,.045);
for(let x of [-.27,.27])blob(swingFrame,0xd2aa77,x,1.94,0,.044,.065,.052);
for(let x of [-.27,.27])tube(swing,0xac865a,[[x,0,0],[x,-1.38,0]],.021);
roundBox(swing,0xb27d50,0,-1.38,0,.68,.09,.39);
let giftCat=catModel(1);swing.add(giftCat.g);giftCat.g.position.set(0,-1.36,0);giftCat.g.scale.setScalar(.76);
giftCat.legs.forEach(l=>l.rotation.x=-1.1);
contact(-4.15,.63,.42,.32);contact(1.55,2.65,.43,.31);contact(4.45,2.03,.52,.65);
for(let i=0;i<75;i++){
 let x=(random()-.5)*14,z=(random()-.5)*10;
 if(radius(x,z)>.95||Math.abs(x-riverX(z))<riverW(z)+.2)continue;
 let m=blob(scene,[0xa99b79,0xb5a48a,0xc1ac8e][i%3],x,landY(x,z)+.015,z,.06+random()*.10,.035+random()*.05,.06+random()*.08);m.rotation.y=random()*6.28;
}
// Low, clustered felt shrubs soften the open meadow and frame the cottages.
for(let [x,z] of [[-5.1,2.5],[-4.5,3.1],[-2.1,3.3],[-2.4,1.9],[2.9,3.1],[5.3,2.5],[5.8,.9],[3.3,1.2],[-5.6,.4],[-3.0,-1.8],[2.2,-1.5]]){
 let g=place(group(),x,z,.005);contact(x,z,.34,.25);
 for(let j=0;j<3;j++){
  let m=fuzzyCrown(g,[0x86a65b,0x9eb76c,0x779b57][j],(j-1)*.17,.12+(.04*(j===1)),(j%2)*.07,.18,.17+random()*.10,.17,j);
 }
}
const cats=[
 {key:'work',name:'作品集',model:workCat},{key:'gift',name:'新年',model:giftCat},
 {key:'resume',name:'个人简历',model:resumeCat},{key:'about',name:'自我介绍',model:aboutCat}
];
for(let cat of cats)cat.model.g.traverse(o=>{if(o.isMesh)o.userData.cat=cat.key});
function sheep(x,z,size){
 let g=place(group(),x,z,.012);g.scale.setScalar(size);contact(x,z,.42*size,.28*size);
 crown(g,0xf0e4cf,0,.33,0,.32,.22,.22,2);
 for(let i=0;i<9;i++){
  let a=i/9*Math.PI*2;blob(g,0xeaddc7,Math.cos(a)*.22,.34+Math.sin(a)*.10,.11,.13,.13,.13);
 }
 for(let xx of [-.19,.19])for(let zz of [-.12,.12])blob(g,0x51453a,xx,.12,zz,.052,.13,.053);
 let head=group(g);head.position.set(.28,.34,.08);
 blob(head,0x58483e,0,0,0,.14,.16,.13);
 blob(head,0x58483e,-.14,.04,0,.09,.047,.055);blob(head,0x58483e,.14,.04,0,.09,.047,.055);
 blob(head,0xf0dfc7,0,.12,0,.11,.07,.10);
 for(let xx of [-.053,.053])blob(head,0x2e231d,xx,.025,.11,.023,.029,.021);
 return {g,head};
}
const sheepList=[sheep(-3.05,.43,1),sheep(-5.1,-.55,.77),sheep(-4.85,1.7,.76),sheep(-2.8,-1.1,.64)];
const butterflies=[];
for(let i=0;i<5;i++){
 let g=group(),wings=[];blob(g,0x805941,0,0,0,.025,.025,.10);
 for(let side of [-1,1]){
  let w=group(g);w.position.x=side*.012;wings.push(w);
  blob(w,i%2?0xf2b75e:0xe09bb3,side*.09,.015,.02,.11,.025,.095);
  blob(w,i%2?0xf3d397:0xe8b7ce,side*.075,0,-.055,.074,.023,.065);
 }
 butterflies.push({g,wings});
}
let duck=group();
blob(duck,0xf0ce65,0,.09,0,.15,.10,.10);blob(duck,0xf0ce65,.10,.17,0,.075,.08,.075);
blob(duck,0xd68d46,.17,.15,0,.058,.025,.042);blob(duck,0x49382d,.12,.20,.06,.018,.018,.015);
// Soft shadow beneath the rounded underside, on the neutral background.
{
 let b=document.createElement('canvas');b.width=b.height=256;let c=b.getContext('2d'),g=c.createRadialGradient(128,128,20,128,128,126);
 g.addColorStop(0,'rgba(100,70,40,.30)');g.addColorStop(.62,'rgba(100,70,40,.25)');g.addColorStop(.82,'rgba(100,70,40,.10)');g.addColorStop(1,'rgba(100,70,40,0)');c.fillStyle=g;c.fillRect(0,0,256,256);
 let tex=new T.CanvasTexture(b);tex.colorSpace=T.SRGBColorSpace;
 let m=new T.Mesh(new T.PlaneGeometry(17.5,12.7),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}));
 m.rotation.x=-Math.PI/2;m.position.y=-1.51;scene.add(m);
}
const panel=document.querySelector('#panel'),showPanel=window.IslandContent.open;
// Orbit camera uses spherical coordinates with exponential damping.
let orbit={az:.02,el:.48,d:17},goal={...orbit},homeDistance=17,homeEl=.48,initialized=false;
let target=V(0,.20,0),targetGoal=target.clone(),flight=null,active=null,hover=null,paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
const ray=new T.Raycaster(),mouse=new T.Vector2(),catMeshes=[];
for(let c of cats)c.model.g.traverse(o=>{if(o.isMesh)catMeshes.push(o)});
function hit(e){
 let r=canvas.getBoundingClientRect();mouse.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);
 ray.setFromCamera(mouse,camera);let h=ray.intersectObjects(catMeshes,false);return h.length?h[0].object.userData.cat:null;
}
function catPosition(key){let c=cats.find(c=>c.key===key);return c.model.g.getWorldPosition(V(0,0,0)).add(V(0,.55,0))}
function focusCat(key){
 if(!cats.some(c=>c.key===key))return;
 active=key;stage.classList.add('is-focused');let p=catPosition(key);
 let face={work:.8,gift:0,resume:-.25,about:-.35}[key];
 goal.az=orbit.az+Math.atan2(Math.sin(face-orbit.az),Math.cos(face-orbit.az));
 goal.el=.48;goal.d=Math.max(3.5,homeDistance*.34);targetGoal.copy(p);
 flight={key,elapsed:0};
 const pending=flight;
 setTimeout(()=>{if(flight===pending){flight=null;showPanel(key)}},
  matchMedia('(prefers-reduced-motion: reduce)').matches?80:1000);
}
function reset(){
 active=null;flight=null;stage.classList.remove('is-focused');goal.az=.02;goal.el=homeEl;goal.d=homeDistance;targetGoal.set(0,.20,0);
}
panel.addEventListener('island-panel-closing',reset);
document.querySelectorAll('[data-panel]').forEach(b=>b.onclick=()=>focusCat(b.dataset.panel));
document.querySelector('#reset').onclick=reset;
document.querySelector('#zoomIn').onclick=()=>goal.d=clamp(goal.d*.83,3.5,homeDistance*1.8);
document.querySelector('#zoomOut').onclick=()=>goal.d=clamp(goal.d/ .83,3.5,homeDistance*1.8);
let pause=document.querySelector('#pause');
function pauseState(){pause.textContent=paused?'播放动画':'暂停动画';pause.setAttribute('aria-pressed',String(paused))}
pause.onclick=()=>{paused=!paused;pauseState()};pauseState();
let pointers=new Map(),dragged=false,pinch=0;
canvas.addEventListener('pointerdown',e=>{
 pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY});canvas.setPointerCapture(e.pointerId);
 if(pointers.size===1)dragged=false;
 if(pointers.size===2){dragged=true;let [a,b]=[...pointers.values()];pinch=Math.hypot(a.x-b.x,a.y-b.y)}
});
canvas.addEventListener('pointermove',e=>{
 let p=pointers.get(e.pointerId);
 if(!p){hover=hit(e);canvas.style.cursor=hover?'pointer':'grab';return}
 let dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
 if(Math.hypot(p.x-p.sx,p.y-p.sy)>5)dragged=true;
 if(pointers.size===2){
  let [a,b]=[...pointers.values()],d=Math.hypot(a.x-b.x,a.y-b.y);
  if(pinch>0&&d>0)goal.d=clamp(goal.d*pinch/d,3.5,homeDistance*1.8);pinch=d;
 }else if(dragged&&!active){
  goal.az-=dx*.007;goal.el=clamp(goal.el+dy*.005,.25,1.30);hover=null;
 }
 canvas.style.cursor='grabbing';
});
canvas.addEventListener('pointerup',e=>{
 if(pointers.has(e.pointerId)&&!dragged){let key=hit(e);if(key)focusCat(key)}
 pointers.delete(e.pointerId);if(!pointers.size)dragged=false;
});
canvas.addEventListener('pointercancel',e=>pointers.delete(e.pointerId));
canvas.addEventListener('pointerleave',()=>hover=null);
canvas.addEventListener('wheel',e=>{
 e.preventDefault();if(!active)goal.d=clamp(goal.d*Math.exp(e.deltaY*.001),3.5,homeDistance*1.8);
},{passive:false});
const labelLayer=document.querySelector('#labels');
for(let c of cats){
 let b=document.createElement('button');b.className='scene-label';b.textContent=c.name;
 b.setAttribute('aria-label','探索'+c.name);b.onclick=()=>focusCat(c.key);labelLayer.appendChild(b);c.label=b;
}
const labelRay=new T.Raycaster();
function occluded(point,owner){
 // Conservative canopy and terrain checks keep labels from showing through scenery.
 let from=camera.position,dir=point.clone().sub(from),len=dir.length();dir.normalize();
 for(let tree of trees){
  let center=tree.localToWorld(V(0,.35,0)),sc=tree.getWorldScale(V(1,1,1)),rad=.56*Math.max(sc.x,sc.y,sc.z);
  let v=center.clone().sub(from),along=v.dot(dir);
  if(along>0&&along<len-.20&&v.addScaledVector(dir,-along).length()<rad)return true;
 }
 for(let i=1;i<12;i++){
  let p=from.clone().addScaledVector(dir,len*i/12);
  if(radius(p.x,p.z)<1&&p.y<landY(p.x,p.z)-.04)return true;
 }
 labelRay.set(from,dir);labelRay.far=len-.15;
 if(labelRay.intersectObjects(buildingOccluders,false).length)return true;
 if(labelRay.intersectObjects(catMeshes.filter(o=>o.userData.cat!==owner.key),false).length)return true;
 return false;
}
function labelsUpdate(){
 let w=stage.clientWidth,h=stage.clientHeight,used=[];
 let sorted=cats.map(c=>{
  let p=c.model.g.localToWorld(V(0,1.43,0)),q=p.clone().project(camera);
  return {c,p,q,d:camera.position.distanceTo(p)};
 }).sort((a,b)=>a.d-b.d);
 for(let {c,p,q} of sorted){
  let b=c.label,x=(q.x*.5+.5)*w,y=(-q.y*.5+.5)*h-6;
  let bw=b.offsetWidth||72,bh=b.offsetHeight||28;
  let box={l:x-bw/2-5,r:x+bw/2+5,t:y-bh-5,b:y+5};
  let hidden=!!active||q.z>1||box.l<4||box.r>w-4||box.t<3||box.b>h-3||occluded(p,c);
  if(!hidden&&used.some(a=>box.l<a.r&&box.r>a.l&&box.t<a.b&&box.b>a.t))hidden=true;
  b.style.visibility=hidden?'hidden':'visible';
  if(!hidden){b.style.left=x+'px';b.style.top=y+'px';used.push(box)}
 }
}
function cameraAt(d,az,el,at){
 return V(at.x+Math.sin(az)*Math.cos(el)*d,at.y+Math.sin(el)*d,at.z+Math.cos(az)*Math.cos(el)*d);
}
const fitSamples=[];
{
 for(let i=0;i<96;i++){
  let a=i/96*Math.PI*2,x=7.1*edgeFactor(a)*Math.cos(a),z=5.1*edgeFactor(a)*Math.sin(a);
  fitSamples.push(V(x*1.04,-1.49,z*1.04),V(x*1.04,landY(x*1.04,z*1.04),z*1.04));
 }
 for(let x=-6.8;x<=6.8;x+=.55)for(let z=-4.9;z<=4.9;z+=.55){
  if(radius(x,z)<.96)fitSamples.push(V(x,landY(x,z)+1.55,z));
 }
}
function fitDistance(az,el){
 let sa=Math.sin(az),ca=Math.cos(az),se=Math.sin(el),ce=Math.cos(el),t=Math.tan(T.MathUtils.degToRad(camera.fov/2));
 let d=8;
 for(let p of fitSamples){
  let y=p.y-.20,back=(p.x*sa+p.z*ca)*ce+y*se,right=p.x*ca-p.z*sa,up=y*ce-(p.x*sa+p.z*ca)*se;
  d=Math.max(d,back+Math.abs(right)/(t*camera.aspect*.90),back+Math.abs(up)/(t*.91));
 }
 return d;
}
function fitHome(){return fitDistance(.02,homeEl)}
function resize(){
 let r=stage.getBoundingClientRect();if(!r.width||!r.height)return;
 renderer.setSize(r.width,r.height,false);camera.aspect=r.width/r.height;camera.updateProjectionMatrix();
 let atHome=!initialized||Math.abs(goal.el-homeEl)<.01;
 homeEl=camera.aspect<.85?.72:.48;homeDistance=fitHome();
 if(atHome&&!active){goal.el=orbit.el=homeEl}initialized=true;
 if(!active){goal.d=homeDistance;orbit.d=homeDistance}
 else goal.d=clamp(goal.d,3.5,homeDistance*1.8);
}
new ResizeObserver(resize).observe(stage);resize();
let last=performance.now(),time=0,labelClock=0,preRendered=false;
function frame(now){
 if(document.documentElement.classList.contains('intro-active')&&preRendered){last=now;requestAnimationFrame(frame);return}
 let dt=Math.min(.05,(now-last)/1000);last=now;if(!paused)time+=dt;
 let k=1-Math.exp(-dt*7);
 orbit.az=lerp(orbit.az,goal.az,k);orbit.el=lerp(orbit.el,goal.el,k);orbit.d=lerp(orbit.d,goal.d,k);
 target.lerp(targetGoal,k);
 let fitScale=fitDistance(orbit.az,orbit.el)/homeDistance;
 let viewD=orbit.d*lerp(1,fitScale,smooth(homeDistance*.65,homeDistance*.92,orbit.d));
 camera.position.copy(cameraAt(viewD,orbit.az,orbit.el,target));camera.lookAt(target);camera.updateMatrixWorld();
 windTime.value=time;
 waterMap.offset.y=-time*.035;waterBump.offset.y=-time*.035;
 updateCurrents(time);
 ripples.forEach((r,i)=>{let f=(time*.22+i*.139)%1;r.scale.setScalar(.55+f*1.5);r.material.opacity=(1-f)*.42});
 swing.rotation.z=Math.sin(time*1.7)*.20;
 rod.rotation.z=Math.sin(time*1.5)*.027;
 trees.forEach((g,i)=>{g.rotation.z=Math.sin(time*1.1+i*.7)*.014});
 sheepList.forEach(({head},i)=>{head.rotation.z=Math.sin(time*1.35+i)*.23;head.rotation.y=Math.cos(time*.9+i)*.17});
 for(let i=0;i<butterflies.length;i++){
  let {g,wings}=butterflies[i],a=time*.33+i*1.26,x=Math.cos(a)*4.8,z=Math.sin(a)*3.25;
  g.position.set(x,landY(x,z)+.85+Math.sin(time*1.8+i)*.18,z);g.rotation.y=-a;
  wings[0].rotation.z=Math.sin(time*17+i)*.75;wings[1].rotation.z=-Math.sin(time*17+i)*.75;
 }
 let dz=-2.05+((time*.24+2.8)%6.65),dr=clamp((radius(riverX(dz),dz)-.88)/.16,0,1);duck.position.set(riverX(dz),.08-.89*(1-Math.sqrt(1-dr*dr)),dz);
 duck.rotation.y=Math.PI/2-Math.atan(1.10*.86*Math.cos(dz*.86+.27));
 for(let i=0;i<cats.length;i++){
  let c=cats[i],m=c.model,over=hover===c.key||active===c.key;
  m.head.rotation.x=lerp(m.head.rotation.x,over?-.12:0,k);
  m.head.rotation.y=lerp(m.head.rotation.y,over?.13:0,k);
  m.tail.rotation.y=Math.sin(time*1.7+i)*.10;
  m.body.scale.y=1+Math.sin(time*1.8+i)*.006;
  let blink=(time+i*1.37)%5.7,eye=blink>5.52?Math.max(.10,Math.abs(blink-5.61)/.09):1;
  m.eyes.forEach(e=>e.scale.y=eye);
 }
 workCat.arms.forEach(a=>a.rotation.x=-1.25+Math.sin(time*1.8)*.025);
 if(flight){
  flight.elapsed+=dt;
  if(flight.elapsed>(matchMedia('(prefers-reduced-motion: reduce)').matches?.05:.85)){
   let key=flight.key;flight=null;showPanel(key);
  }
 }
 scene.updateMatrixWorld(true);
 labelClock+=dt;if(labelClock>.15){labelsUpdate();labelClock=0}
 renderer.render(scene,camera);
 if(!preRendered){preRendered=true;window.islandReady=true;window.dispatchEvent(new Event('island-ready'))}
 requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
};
