// Offline, fixed-view felt sculpture renderer. No source photographs are used.
const fs=require('fs'),zlib=require('zlib');
const W=1080,H=1166,N=W*H,spanX=2.85,spanY=spanX*H/W;
let seed=78431;
function rnd(){seed=seed*16807%2147483647;return(seed-1)/2147483646}
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const smooth=(a,b,x)=>{let t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
const mix=(a,b,t)=>a+(b-a)*t;
const rgb=h=>[(h>>16)&255,(h>>8)&255,h&255];
const blend=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];
const dark=rgb(0x302a2b),cream=rgb(0xf2e3d2),rose=rgb(0xe5a09d),blue=rgb(0x82b3d2),ink=rgb(0x392b29);
let depth=new Float32Array(N);depth.fill(-100);
let red=new Float32Array(N),green=new Float32Array(N),bl=new Float32Array(N),kind=new Uint8Array(N);
const X=i=>(i/W-.5)*spanX,Y=j=>(.5-j/H)*spanY;
function paint(x0,y0,x1,y1,fn){
 let l=clamp(Math.floor((x0/spanX+.5)*W)-2,0,W-1),r=clamp(Math.ceil((x1/spanX+.5)*W)+2,0,W-1);
 let top=clamp(Math.floor((.5-y1/spanY)*H)-2,0,H-1),bot=clamp(Math.ceil((.5-y0/spanY)*H)+2,0,H-1);
 for(let j=top;j<=bot;j++)for(let i=l;i<=r;i++){
  let v=fn(X(i+.5),Y(j+.5));if(!v)continue;
  let n=j*W+i;if(v[0]<=depth[n])continue;
  depth[n]=v[0];red[n]=v[1][0];green[n]=v[1][1];bl[n]=v[1][2];kind[n]=v[2]||1;
 }
}
function ell(cx,cy,cz,rx,ry,rz,col,p=2.3,angle=0,mat=1){
 let co=Math.cos(angle),si=Math.sin(angle),ext=Math.max(rx,ry)*1.5;
 paint(cx-ext,cy-ext,cx+ext,cy+ext,(x,y)=>{
  let dx=x-cx,dy=y-cy,u=(co*dx+si*dy)/rx,v=(-si*dx+co*dy)/ry;
  let q=1-Math.pow(Math.abs(u),p)-Math.pow(Math.abs(v),p);
  if(q<=0)return null;return[cz+rz*Math.pow(q,1/p),col,mat];
 });
}
// Swept curves are rendered as overlapping circular cross-sections with depth.
function stroke(pts,r,col,mat=1){
 let samples=[];
 for(let k=0;k<=40;k++){
  let t=k/40,a=pts.map(p=>p.slice());
  for(let m=a.length-1;m>0;m--)for(let n=0;n<m;n++)for(let d=0;d<3;d++)a[n][d]=mix(a[n][d],a[n+1][d],t);
  samples.push(a[0]);
 }
 let xs=samples.map(p=>p[0]),ys=samples.map(p=>p[1]);
 paint(Math.min(...xs)-r,Math.min(...ys)-r,Math.max(...xs)+r,Math.max(...ys)+r,(x,y)=>{
  let best=-100;
  for(let k=0;k<40;k++){
   let a=samples[k],b=samples[k+1],dx=b[0]-a[0],dy=b[1]-a[1];
   let t=clamp(((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1));
   let xx=x-mix(a[0],b[0],t),yy=y-mix(a[1],b[1],t),q=r*r-xx*xx-yy*yy;
   if(q>0)best=Math.max(best,mix(a[2],b[2],t)+Math.sqrt(q));
  }
  return best===-100?null:[best,col,mat];
 });
}
// Curled tail, torso and feet, behind the face.
stroke([[.26,-.66,-.21],[.89,-.91,-.23],[1.03,-.53,-.24],[.88,-.39,-.23]],.105,dark);
ell(0,-.52,-.05,.43,.51,.34,dark,2.4);
ell(0,-.55,.235,.26,.37,.12,cream,2.1);
for(let s of [-1,1]){
 ell(s*.26,-.98,.05,.18,.18,.21,dark,2.4);
 ell(s*.26,-1.01,.19,.15,.12,.14,cream,2.5);
}
// Soft triangular ears, with inset pink wool.
for(let s of [-1,1]){
 function ear(cx,cy,z,rx,ry,rz,col){
  paint(cx-rx*1.2,cy-ry,cx+rx*1.2,cy+ry,(x,y)=>{
   let v=(y-cy)/ry;if(Math.abs(v)>=1)return null;
   let w=rx*(1-.70*(v+1)/2),u=(x-cx-s*.035*(v+1)/2)/w;
   let q=1-u*u-v*v;if(q<=0)return null;
   return[z+rz*Math.sqrt(q),col,1];
  });
 }
 ear(s*.57,.89,-.06,.35,.37,.24,dark);
 ear(s*.57,.925,.153,.19,.235,.075,rose);
}
// Continuous head surface with a softly irregular white muzzle.
{
 const rx=.91,ry=.65,cy=.42,rz=.57,p=2.28;
 paint(-rx,cy-ry,rx,cy+ry,(x,y)=>{
  let u=x/rx,v=(y-cy)/ry,q=1-Math.abs(u)**p-Math.abs(v)**p;
  if(q<=0)return null;
  let z=rz*q**(1/p);
  let boundary=-.31+.48*Math.exp(-u*u/.20)+.024*Math.sin(u*37+v*14)+.014*Math.cos(u*67-v*29);
  let white=1-smooth(boundary-.045,boundary+.045,v);
  let col=blend(dark,cream,white);
  let blush=Math.exp(-(((Math.abs(x)-.52)/.19)**2+((y-.20)/.12)**2)*1.25)*.92;
  col=blend(col,rose,blush);
  return[z,col,1];
 });
}
for(let s of [-1,1]){
 ell(s*.27,.70,.50,.061,.094,.055,cream,2.15,-s*.53);
 // Gold-brown felt rims and glossy glass eyes.
 ell(s*.28,.475,.532,.108,.114,.069,rgb(0xb79a6e),2,0,2);
 ell(s*.28,.475,.573,.093,.098,.067,rgb(0x211b1a),2,0,3);
 ell(s*.28-.027,.512,.631,.019,.020,.012,rgb(0xfff2db),2,0,4);
 ell(s*.28+.029,.450,.631,.007,.007,.007,rgb(0xd9c2aa),2,0,4);
 for(let k=0;k<3;k++){
  stroke([[s*.48,.28-k*.055,.49],[s*.73,.29-k*.076,.46],[s*(1.05-k*.025),.31-k*.105,.38]],.009-k*.0006,ink,2);
 }
}
// Nose and embroidered smile.
paint(-.11,.23,.11,.40,(x,y)=>{
 let v=(y-.315)/.071,w=.093*(.86+.22*v),u=x/w,q=1-u*u-v*v;
 return q>0?[.566+.064*Math.sqrt(q),rose,1]:null;
});
stroke([[0,.272,.61],[0,.21,.605],[-.055,.16,.59],[-.12,.18,.57]],.014,ink,2);
stroke([[0,.222,.605],[.045,.165,.59],[.085,.158,.575],[.12,.18,.57]],.014,ink,2);
// Blue fish and its folded tail, held in the paws.
ell(.52,-.72,.48,.21,.087,.10,blue,2.15,.67);
ell(.52,-.72,.48,.21,.087,.10,blue,2.15,-.67);
ell(-.10,-.72,.50,.49,.21,.18,blue,2.35,.035);
ell(-.45,-.705,.636,.050,.050,.035,rgb(0xe6c99b),2,0,2);
ell(-.45,-.705,.658,.034,.036,.025,ink,2,0,3);
for(let k=0;k<4;k++){
 let x=-.28+k*.132;
 let pt=(xx,yy)=>{let u=(xx+.10)/.49,v=(yy+.72)/.21,q=Math.max(0,1-Math.abs(u)**2.35-Math.abs(v)**2.35);return[xx,yy,.50+.18*q**(1/2.35)+.007]};
 stroke([pt(x,-.575),pt(x+.035,-.67),pt(x+.03,-.76),pt(x+.005,-.85)],.011,rgb(0x42697f),2);
}
for(let s of [-1,1]){
 ell(s*.40,-.52,.26,.15,.21,.15,dark,2.4,-s*.25);
 ell(s*.38,-.89,.35,.13,.13,.14,cream,2.4);
}
// Fine, crossing wool strands form a relief field across the sculpture.
let fiber=new Float32Array(N);
function splat(x,y,v){
 let ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy;
 if(ix<0||iy<0||ix>=W-1||iy>=H-1)return;
 let n=iy*W+ix;fiber[n]+=v*(1-fx)*(1-fy);fiber[n+1]+=v*fx*(1-fy);
 fiber[n+W]+=v*(1-fx)*fy;fiber[n+W+1]+=v*fx*fy;
}
for(let k=0;k<440000;k++){
 let x=rnd()*W,y=rnd()*H,a=rnd()*6.283,len=2+rnd()*8,bend=(rnd()-.5)*2.5;
 let val=(rnd()>.30?1:-1)*(.25+rnd()*.65),steps=Math.ceil(len*1.4);
 for(let j=0;j<=steps;j++){
  let t=j/steps,b=Math.sin(t*Math.PI)*bend;
  splat(x+Math.cos(a)*len*t-Math.sin(a)*b,y+Math.sin(a)*len*t+Math.cos(a)*b,val*Math.sin(Math.PI*(.08+.84*t))*.66);
 }
}
// Screen-space soft contact shading and directional lighting.
let pixels=Buffer.alloc(N*4);
for(let j=1;j<H-1;j++)for(let i=1;i<W-1;i++){
 let n=j*W+i,z=depth[n];if(z< -20)continue;
 let sample=(ii,jj)=>{let q=depth[jj*W+ii];return q< -20?z:q};
 let dx=(sample(i+1,j)-sample(i-1,j))/(2*spanX/W);
 let dy=(sample(i,j-1)-sample(i,j+1))/(2*spanY/H);
 dx=clamp(dx,-8,8);dy=clamp(dy,-8,8);
 let f=fiber[n],fx=(fiber[n+1]-fiber[n-1]),fy=(fiber[n-W]-fiber[n+W]);
 let wool=kind[n]===1?1:kind[n]===2?.35:.035;
 let nx=-dx-fx*.18*wool,ny=-dy-fy*.18*wool,nz=1,mag=Math.hypot(nx,ny,nz);
 nx/=mag;ny/=mag;nz/=mag;
 let lit=Math.max(0,nx*(-.46)+ny*.65+nz*.60);
 let fill=Math.max(0,nx*.48+ny*.16+nz*.86);
 let shade=.35+.77*lit+.16*fill;
 let occ=0;
 for(let step of [3,7,14,25]){
  for(let [sx,sy] of [[step,0],[-step,0],[0,step],[0,-step]]){
   let xx=i+sx,yy=j+sy;if(xx<0||xx>=W||yy<0||yy>=H)continue;
   let zz=depth[yy*W+xx];if(zz>z+.018)occ+=Math.min(.085,(zz-z)*.22)/(1+step*.025);
  }
 }
 shade*=1-Math.min(.38,occ);
 // Small fibers catch the light unevenly.
 shade*=1+clamp(f,-2,2)*.075*wool+(rnd()-.5)*.11*wool;
 let spec=kind[n]===3?Math.pow(Math.max(0,nx*(-.23)+ny*.33+nz*.91),35)*48:0;
 let k=n*4;
 pixels[k]=clamp(red[n]*shade+spec,0,255);
 pixels[k+1]=clamp(green[n]*shade*.99+spec,0,255);
 pixels[k+2]=clamp(bl[n]*shade*.97+spec,0,255);
 pixels[k+3]=255;
}
// Individual short strands lie across the shaded wool surface.
for(let k=0;k<185000;k++){
 let x=3+Math.floor(rnd()*(W-6)),y=3+Math.floor(rnd()*(H-6)),n=y*W+x;
 if(kind[n]!==1)continue;
 let a=rnd()*6.283,l=3+rnd()*9,b=(rnd()-.5)*3,delta=(rnd()-.47)*20;
 for(let t=0;t<l;t+=.65){
  let u=t/l,xx=Math.round(x+Math.cos(a)*t-Math.sin(a)*b*Math.sin(u*Math.PI)),yy=Math.round(y+Math.sin(a)*t+Math.cos(a)*b*Math.sin(u*Math.PI));
  if(xx<0||xx>=W||yy<0||yy>=H||kind[yy*W+xx]!==1)continue;
  let p=(yy*W+xx)*4,d=delta*Math.sin(Math.PI*u);
  for(let c=0;c<3;c++)pixels[p+c]=clamp(pixels[p+c]+d,0,255);
 }
}
// A diffused shadow to the right and under the toy.
let mask=new Float32Array(N),tmp=new Float32Array(N);
for(let n=0;n<N;n++)mask[n]=depth[n]>-20?1:0;
function blur(src,dst,r,horiz){
 let len=horiz?W:H,lines=horiz?H:W;
 for(let l=0;l<lines;l++){
  let sum=0;
  const at=k=>horiz?l*W+clamp(k,0,len-1):clamp(k,0,len-1)*W+l;
  for(let k=-r;k<=r;k++)sum+=src[at(k)];
  for(let k=0;k<len;k++){dst[at(k)]=sum/(2*r+1);sum+=src[at(k+r+1)]-src[at(k-r)]}
 }
}
blur(mask,tmp,11,true);blur(tmp,mask,11,false);blur(mask,tmp,8,true);blur(tmp,mask,8,false);
for(let j=0;j<H;j++)for(let i=0;i<W;i++){
 let n=j*W+i,k=n*4;if(pixels[k+3])continue;
 let xx=i-38,yy=j-35;
 if(xx>=0&&yy>=0){
  let a=mask[yy*W+xx]*.24;
  if(a>.001){pixels[k]=91;pixels[k+1]=59;pixels[k+2]=41;pixels[k+3]=Math.round(255*a)}
 }
}
// Hair tips break the outline with short, softly lit fibers.
let edges=[];
for(let j=3;j<H-3;j++)for(let i=3;i<W-3;i++){
 let n=j*W+i;if(depth[n]<-20||kind[n]!==1)continue;
 if(depth[n-2]<-20||depth[n+2]<-20||depth[n-W*2]<-20||depth[n+W*2]<-20)edges.push([i,j]);
}
for(let k=0;k<9500;k++){
 let [i,j]=edges[Math.floor(rnd()*edges.length)],n=j*W+i;
 let a=rnd()*6.283,len=1+rnd()*4,k0=n*4;
 for(let t=0;t<len;t+=.5){
  let x=Math.round(i+Math.cos(a)*t),y=Math.round(j+Math.sin(a)*t);
  if(x<0||x>=W||y<0||y>=H)continue;
  let p=(y*W+x)*4;if(pixels[p+3]>190)continue;
  pixels[p]=pixels[k0];pixels[p+1]=pixels[k0+1];pixels[p+2]=pixels[k0+2];pixels[p+3]=65+Math.floor(rnd()*55);
 }
}
function crc32(buf){
 let c=0xffffffff;
 for(let x of buf){c^=x;for(let k=0;k<8;k++)c=(c>>>1)^((c&1)?0xedb88320:0)}
 return(c^0xffffffff)>>>0;
}
function chunk(name,data){
 let tag=Buffer.from(name),out=Buffer.alloc(data.length+12);out.writeUInt32BE(data.length,0);
 tag.copy(out,4);data.copy(out,8);out.writeUInt32BE(crc32(Buffer.concat([tag,data])),8+data.length);return out;
}
let ihdr=Buffer.alloc(13);ihdr.writeUInt32BE(W,0);ihdr.writeUInt32BE(H,4);ihdr[8]=8;ihdr[9]=6;
let scan=Buffer.alloc((W*4+1)*H);
for(let j=0;j<H;j++)pixels.copy(scan,j*(W*4+1)+1,j*W*4,(j+1)*W*4);
let png=Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',ihdr),chunk('IDAT',zlib.deflateSync(scan,{level:9})),chunk('IEND',Buffer.alloc(0))]);
fs.writeFileSync('src/intro-cat.png',png);
let preview=Buffer.alloc((W*4+1)*H);
for(let j=0;j<H;j++)for(let i=0;i<W;i++){
 let n=j*W+i,k=n*4,o=j*(W*4+1)+1+i*4,a=pixels[k+3]/255;
 for(let c=0;c<3;c++)preview[o+c]=Math.round(pixels[k+c]*a+[250,237,217][c]*(1-a));
 preview[o+3]=255;
}
if(process.argv.includes('--preview'))fs.writeFileSync('intro-preview.png',Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',ihdr),chunk('IDAT',zlib.deflateSync(preview,{level:6})),chunk('IEND',Buffer.alloc(0))]));
console.log('Rendered',W,H,png.length,'bytes');
