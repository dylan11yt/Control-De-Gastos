const $=id=>document.getElementById(id), K='cuentas';
let d={mov:[],c:'#1f6f5c',bg:'#f4f6f5',logo:'',orig:''}, editId=null;
try{Object.assign(d,JSON.parse(localStorage.getItem(K)))}catch(e){}
function save(){try{localStorage.setItem(K,JSON.stringify(d))}catch(e){alert('No se pudo guardar: almacenamiento lleno o bloqueado.')}}
const plata=n=>n.toLocaleString('es-AR',{style:'currency',currency:'ARS'});
// texto blanco o negro según el contraste
function texto(h){const [r,g,b]=[1,3,5].map(i=>{let v=parseInt(h.substr(i,2),16)/255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4});
return .2126*r+.7152*g+.0722*b>.179?'#000000':'#ffffff'}
function tema(){const s=document.documentElement.style;
s.setProperty('--c',d.c);s.setProperty('--on',texto(d.c));s.setProperty('--bg',d.bg);s.setProperty('--fg',texto(d.bg));s.setProperty('--card',d.bg);
document.querySelector('[name=theme-color]').content=d.c;$('c').value=d.c;$('bg').value=d.bg}
function pinta(){tema();
let i=0,g=0;d.mov.forEach(m=>m.t>0?i+=m.n:g+=m.n);
$('saldo').textContent=plata(i-g);$('res').textContent=`Ingresos ${plata(i)} | Gastos ${plata(g)}`;
$('logo').hidden=!d.logo;if(d.logo)$('logo').src=d.logo;$('edit').hidden=$('del').hidden=!d.logo;
$('lista').replaceChildren(...[...d.mov].sort((a,b)=>b.f.localeCompare(a.f)).map(m=>{
const li=document.createElement('li'),s=document.createElement('span');
s.textContent=`${m.f} ${m.d}: ${m.t>0?'+':'-'}${plata(m.n)}`;li.append(s);
for(const [l,fn] of [['Editar',()=>{editId=m.id;$('tipo').value=m.t;$('desc').value=m.d;$('monto').value=m.n;$('fecha').value=m.f;$('desc').focus()}],
['Borrar',()=>{if(confirm('¿Borrar este movimiento?')){d.mov=d.mov.filter(x=>x!==m);save();pinta()}}]]){
const b=document.createElement('button');b.textContent=l;b.onclick=fn;li.append(b)}
return li}))}
const hoy=()=>new Date().toLocaleDateString('sv');
$('fecha').value=hoy();
$('f').onsubmit=e=>{e.preventDefault();const m={id:editId||Date.now(),t:+$('tipo').value,d:$('desc').value,n:+$('monto').value,f:$('fecha').value};
d.mov=d.mov.filter(x=>x.id!==m.id).concat(m);editId=null;e.target.reset();$('fecha').value=hoy();save();pinta()};
for(const k of ['c','bg'])$(k).oninput=e=>{d[k]=e.target.value;save();tema()};
// editor de logo
const cv=$('cv'),x=cv.getContext('2d');let img,px=0,py=0,ang=0,last;
function dib(){x.clearRect(0,0,cv.width,cv.height);x.save();x.translate(cv.width/2+px,cv.height/2+py);x.rotate(ang);
const k=Math.min(300/img.width,300/img.height)*$('z').value;x.drawImage(img,-img.width*k/2,-img.height*k/2,img.width*k,img.height*k);x.restore()}
function abrir(src){img=new Image();img.onload=()=>{px=py=ang=0;$('z').value=1;$('editor').hidden=false;dib()};img.src=src}
$('file').onchange=e=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{
const i=new Image();i.onload=()=>{const k=Math.min(1,800/Math.max(i.width,i.height)),c=document.createElement('canvas');
c.width=i.width*k;c.height=i.height*k;c.getContext('2d').drawImage(i,0,0,c.width,c.height);d.orig=c.toDataURL();abrir(d.orig)};i.src=r.result};r.readAsDataURL(f);e.target.value=''};
cv.onpointerdown=e=>{last=e;cv.setPointerCapture(e.pointerId)};cv.onpointerup=cv.onpointercancel=()=>last=null;
cv.onpointermove=e=>{if(!last)return;const k=cv.width/cv.clientWidth;px+=(e.clientX-last.clientX)*k;py+=(e.clientY-last.clientY)*k;last=e;dib()};
$('z').oninput=dib;$('rot').onclick=()=>{ang+=Math.PI/2;dib()};
$('prop').onchange=e=>{cv.height=300/e.target.value;dib()};
$('crop').onclick=()=>{d.logo=cv.toDataURL();$('editor').hidden=true;save();pinta()};
$('edit').onclick=()=>abrir(d.orig||d.logo);
$('del').onclick=()=>{if(confirm('¿Eliminar el logo?')){d.logo=d.orig='';$('editor').hidden=true;save();pinta()}};
$('exp').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(d)],{type:'application/json'}));a.download='respaldo-cuentas.json';a.click()};
$('imp').onchange=async e=>{try{const n=JSON.parse(await e.target.files[0].text());if(!Array.isArray(n.mov))throw 0;
if(confirm('Esto reemplaza tus datos actuales. ¿Continuar?')){Object.assign(d,n);save();pinta()}}catch(_){alert('Ese archivo no es un respaldo válido.')}e.target.value=''};
pinta();
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');
