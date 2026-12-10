(()=>{
const S=448,W=1024,H=512,T=.38,sT=Math.sin(T),cT=Math.cos(T);
let M=null,U0,V,SH,IN,th=1.309,last=0,ok=0,ctx,img;
const im=new Image();
im.onload=()=>{const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');x.drawImage(im,0,0);const d=x.getImageData(0,0,W,H).data;M=new Uint8Array(W*H);for(let i=0;i<W*H;i++)M[i]=d[i*4];prep()};
im.src='/consola/imagenes/mapa_globo.png';
function prep(){
const n=S*S,R=S/2,L=[-.45,.55,.7],ln=Math.hypot(...L);
U0=new Float32Array(n);V=new Float32Array(n);SH=new Float32Array(n);IN=new Uint8Array(n);
for(let j=0;j<S;j++)for(let i=0;i<S;i++){
const x=(i+.5-R)/R,y=(R-j-.5)/R,r2=x*x+y*y,k=j*S+i;if(r2>=1)continue;
const z=Math.sqrt(1-r2),y0=y*cT+z*sT,z0=-y*sT+z*cT;
IN[k]=1;U0[k]=(Math.atan2(x,z0)/(2*Math.PI)+.5)*W;V[k]=(.5-Math.asin(y0)/Math.PI)*H;
SH[k]=.3+.7*Math.max(0,(x*L[0]+y*L[1]+z*L[2])/ln)*(.55+.45*z)}
ok=1}
function mount(svg){
const cg=svg.querySelector('g[clip-path]');if(!cg)return 0;
cg.querySelectorAll(':scope > g[fill="none"]').forEach(g=>g.style.display='none');
cg.insertAdjacentHTML('afterbegin',`<foreignObject id="v6-planet" x="92" y="52" width="256" height="256" aria-hidden="true"><canvas width="${S}" height="${S}" style="width:256px;height:256px;display:block"></canvas></foreignObject>`);
ctx=cg.querySelector('#v6-planet canvas').getContext('2d');img=ctx.createImageData(S,S);
for(let k=0;k<S*S;k++)img.data[k*4+3]=IN[k]?255:0;return 1}
function draw(){
const d=img.data,sh=th/(2*Math.PI)*W;
for(let k=0;k<S*S;k++){if(!IN[k])continue;
let u=(U0[k]-sh)%W;if(u<0)u+=W;
const v=V[k],x0=u|0,y0=Math.min(H-2,v|0),fx=u-x0,fy=v-y0,x1=(x0+1)%W,
a=M[y0*W+x0],b=M[y0*W+x1],c=M[(y0+1)*W+x0],e=M[(y0+1)*W+x1],
m=((a+(b-a)*fx)*(1-fy)+(c+(e-c)*fx)*fy)/255,s=SH[k],ed=4*m*(1-m),o=k*4;
d[o]=(9+37*m+60*ed)*s;d[o+1]=(38+112*m+110*ed)*s;d[o+2]=(60+112*m+110*ed)*s}
ctx.putImageData(img,0,0)}
function loop(t){
requestAnimationFrame(loop);if(!ok)return;
const svg=document.querySelector('#content .soc-globe');if(!svg)return;
if(!ctx||!ctx.canvas.isConnected){if(mount(svg)){draw();last=t}return}
if(t-last<33)return;
const dt=Math.min(100,t-last);last=t;
if(document.getElementById('app').dataset.motion==='dynamic'){th+=dt*.00026;draw()}}
requestAnimationFrame(loop);
})();
