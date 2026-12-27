const $=id=>document.getElementById(id), K='cuentas';
const uid=()=>Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8);
const ymd=f=>[f.getFullYear(),String(f.getMonth()+1).padStart(2,'0'),String(f.getDate()).padStart(2,'0')].join('-');
const hoy=()=>ymd(new Date());
function addDias(iso,n){const [y,m,d]=String(iso).split('-').map(Number);return ymd(new Date(y,m-1,d+n))}
function rango(p){const ini=p.inicio||(p.mes||hoy().slice(0,7))+'-01';return [ini,addDias(ini,Math.max(1,Number(p.plazo)||30)-1)]}
let d={mov:[],c:'#000000',bg:'#ffffff',logo:'',orig:''}, editId=null;
try{Object.assign(d,JSON.parse(localStorage.getItem(K)))}catch(e){}
if(d.c==='#1f6f5c'&&(d.bg==='#f4f6f5'||d.bg==='#121417')){const o=d.bg==='#121417';d.c=o?'#ffffff':'#000000';d.bg=o?'#000000':'#ffffff'}
function normalizar(){
d.c=/^#[0-9a-f]{6}$/i.test(d.c)?d.c:'#000000';d.bg=/^#[0-9a-f]{6}$/i.test(d.bg)?d.bg:'#ffffff';
if(!['ARS','USD','EUR'].includes(d.mon))d.mon='ARS';
const ids=new Set();
d.mov=Array.isArray(d.mov)?d.mov.filter(m=>m&&m.f&&m.d!==undefined).map(m=>{let id=m.id||uid();while(ids.has(id))id=uid();ids.add(id);return {...m,id,t:Number(m.t)<0?-1:1,n:Number(m.n)||0,f:String(m.f),d:String(m.d),cat:m.cat||'Otros'}}):[];
d.cats=Array.isArray(d.cats)?d.cats.filter(Boolean).map(String):[];
d.fijos=Array.isArray(d.fijos)?d.fijos.map(f=>({...f,id:f.id||uid(),t:Number(f.t)<0?-1:1,n:Number(f.n)||0,dia:Number(f.dia)||1,hechos:Array.isArray(f.hechos)?f.hechos:[]})):[];
d.deudas=Array.isArray(d.deudas)?d.deudas.filter(x=>x&&x.q!==undefined).map(x=>({...x,t:Number(x.t)<0?-1:1,n:Number(x.n)||0,q:String(x.q)})):[];
d.presus=Array.isArray(d.presus)?d.presus.map(p=>{const ini=/^\d{4}-\d{2}-\d{2}$/.test(p.inicio||'')?p.inicio:(p.mes||hoy().slice(0,7))+'-01',[py,pm]=ini.split('-').map(Number);
return {...p,id:p.id||uid(),nombre:p.nombre||'',inicio:ini,plazo:Number(p.plazo)>0?Number(p.plazo):new Date(py,pm,0).getDate(),mes:ini.slice(0,7),items:Array.isArray(p.items)?p.items:[]}}):[]}
normalizar();
function save(){try{localStorage.setItem(K,JSON.stringify(d))}catch(e){alert('No se pudo guardar: almacenamiento lleno o bloqueado.')}}
function descargar(blob,nombre){const a=el('a');a.href=URL.createObjectURL(blob);a.download=nombre;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
const plata=n=>(Number(n)||0).toLocaleString('es-AR',{style:'currency',currency:d.mon});
// texto blanco o negro según el contraste
function texto(h){if(!/^#[0-9a-f]{6}$/i.test(h))h='#000000';const [r,g,b]=[1,3,5].map(i=>{let v=parseInt(h.substr(i,2),16)/255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4});
return .2126*r+.7152*g+.0722*b>.179?'#000000':'#ffffff'}
function tema(){const s=document.documentElement.style;
s.setProperty('--c',d.c);s.setProperty('--on',texto(d.c));s.setProperty('--bg',d.bg);s.setProperty('--fg',texto(d.bg));s.setProperty('--card',d.bg);
document.querySelector('[name=theme-color]').content=d.bg;const dk=texto(d.bg)==='#ffffff';document.body.classList.toggle('dark',dk);s.colorScheme=dk?'dark':'light';$('c').value=d.c;$('bg').value=d.bg}
const CATS=['Comida','Transporte','Hogar','Servicios','Salud','Ocio','Sueldo','Ventas','Otros'];
const cats=()=>[...CATS,...(d.cats||[])];
function llenar(){$('cat').replaceChildren(...cats().map(c=>new Option(c)))}llenar();
$('fecha').value=hoy();$('mes').value=hoy().slice(0,7);
const suma=(a,t)=>a.reduce((s,m)=>m.t==t?s+(Number(m.n)||0):s,0);
function el(tag,txt){const e=document.createElement(tag);if(txt)e.textContent=txt;return e}
function barra(box,nombre,v,max){const b=el('div'),i=el('i');b.className='bar';i.style.width=(max>0?Math.min(100,Math.max(0,v/max*100)):0)+'%';b.append(i);box.append(el('div',nombre),b);return b}
let previo=0,anim=0;
function contar(fin){const id=++anim,ini=previo,t0=performance.now();previo=fin;
const paso=t=>{if(id!==anim)return;const p=Math.max(0,Math.min(1,(t-t0)/600));$('saldo').textContent=plata(ini+(fin-ini)*p);if(p<1)requestAnimationFrame(paso)};requestAnimationFrame(paso)}
function pinta(){tema();extras();seg();pintaPresus();
const mes=$('mes').value,del=d.mov.filter(m=>!mes||m.f.startsWith(mes)),i=suma(del,1),g=suma(del,-1);
contar(i-g);$('res').replaceChildren(el('span',`Ingresos ${plata(i)}`),el('span',`Gastos ${plata(g)}`));
const propio=d.logo&&d.logo!=='none',src=propio?d.logo:'icon-192.png';$('logo').hidden=d.logo==='none';if($('logo').getAttribute('src')!==src)$('logo').src=src;$('edit').hidden=!propio;$('del').textContent=d.logo==='none'?'Restaurar logo predeterminado':'Eliminar logo';
const q=$('buscar').value.toLowerCase();
const vis=del.filter(m=>!+$('ft').value||m.t==$('ft').value).filter(m=>`${m.d} ${m.cat||'Otros'}`.toLowerCase().includes(q)).sort((a,b)=>b.f.localeCompare(a.f));
$('lista').replaceChildren(...vis.map(fila));
$('rec').replaceChildren(...[...del].sort((a,b)=>b.f.localeCompare(a.f)).slice(0,4).map(fila));
if(!del.length)$('rec').append(el('li','Toca + para anotar tu primer movimiento.'));
if(!vis.length)$('lista').append(el('li','No hay movimientos. Toca + para anotar uno.'));
$('mon').value=d.mon||'ARS';
const meta=+d.meta||0,ah=suma(d.mov,1)-suma(d.mov,-1);$('meta').value=meta||'';$('metabox').replaceChildren();
if(meta)barra($('metabox'),ah>=meta?'¡Meta cumplida!':`Llevas ${plata(Math.max(0,ah))} de ${plata(meta)}`,Math.max(0,ah),meta);
$('fijos').replaceChildren(...(d.fijos||[]).map(f=>{const li=el('li'),b=el('button','Quitar');li.append(el('span',`${f.d}: ${plata(f.n)} (día ${f.dia})`),b);
b.onclick=()=>{d.fijos=d.fijos.filter(x=>x!==f);save();pinta()};return li}));
if(!(d.fijos||[]).length)$('fijos').append(el('li','Marca "Se repite cada mes" al cargar un movimiento.'));
const p=+d.pres||0;$('pres').value=p||'';$('estado').replaceChildren();
if(p){const b=barra($('estado'),g>p?`Te pasaste por ${plata(g-p)}`:`Te quedan ${plata(p-g)}`,g,p);if(g>p)b.classList.add('over')}
const t={};del.filter(m=>m.t<0).forEach(m=>t[m.cat||'Otros']=(t[m.cat||'Otros']||0)+(Number(m.n)||0));
$('cats').replaceChildren();Object.entries(t).sort((a,b)=>b[1]-a[1]).forEach(([c,v])=>barra($('cats'),`${c}: ${plata(v)} (${g?Math.round(v/g*100):0}%)`,v,g));
if(!g)$('cats').textContent='Sin gastos en este mes.';
const [y,mm]=(mes||hoy().slice(0,7)).split('-').map(Number);
const u=[5,4,3,2,1,0].map(n=>{const k=ymd(new Date(y,mm-1-n,1)).slice(0,7);return [k,suma(d.mov.filter(m=>m.f.startsWith(k)),-1)]});
const max=Math.max(...u.map(x=>x[1]));$('meses').replaceChildren();u.forEach(([k,v])=>barra($('meses'),`${k.split('-').reverse().join('/')}: ${plata(v)}`,v,max))}
function ir(p){$('titulo').textContent={p1:'Resumen',p2:'Historial',p3:'Análisis',p4:'Ajustes',p5:'Presupuestos'}[p];$('mas').setAttribute('aria-label',p==='p5'?'Nuevo presupuesto':'Agregar movimiento');document.body.style.setProperty('--dx',indice(p)<indice(document.querySelector('main>div.on').id)?'-60px':'60px');document.querySelectorAll('main>div').forEach(e=>e.classList.toggle('on',e.id===p));document.querySelectorAll('nav button').forEach(e=>e.classList.toggle('on',e.dataset.p===p));scrollTo(0,0)}
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>ir(b.dataset.p));
$('mes').onchange=$('buscar').oninput=pinta;
$('pres').onchange=e=>{d.pres=+e.target.value;save();pinta()};
$('csv').onclick=()=>{const q=s=>'"'+String(s).replace(/^(\s*)([=+\-@\t\r])/,"$1'$2").replace(/"/g,'""')+'"';
const t='\ufeffFecha;Tipo;Categoría;Descripción;Monto\n'+d.mov.map(m=>[m.f,m.t>0?'Ingreso':'Gasto',m.cat||'Otros',m.d,String(m.n).replace('.',',')].map(q).join(';')).join('\n');
descargar(new Blob([t],{type:'text/csv'}),'movimientos.csv')};
$('f').onsubmit=e=>{e.preventDefault();const m={id:editId||uid(),t:+$('tipo').value,d:$('desc').value,n:+$('monto').value,f:$('fecha').value,cat:$('cat').value};
d.mov=d.mov.filter(x=>x.id!==m.id).concat(m);editId=null;
if($('fijo').checked)(d.fijos=d.fijos||[]).push({id:uid(),t:m.t,d:m.d,n:m.n,cat:m.cat,dia:+m.f.slice(8),hechos:[m.f.slice(0,7)]});e.target.reset();$('fecha').value=hoy();$('mes').value=m.f.slice(0,7);save();pinta();
hoja(false)};
let borrados=[],reloj;
function borrar(m){borrados.push(m);d.mov=d.mov.filter(x=>x!==m);save();pinta();$('toast').hidden=false;clearTimeout(reloj);reloj=setTimeout(()=>{$('toast').hidden=true;borrados=[]},6000)}
$('undo').onclick=()=>{const m=borrados.pop();if(m)d.mov.push(m);$('toast').hidden=!!borrados.length;save();pinta();if(!borrados.length)clearTimeout(reloj)};
// carga los movimientos fijos del mes actual cuando llega su día
function repetir(){const h=hoy(),mes=h.slice(0,7),ult=new Date(+h.slice(0,4),+h.slice(5,7),0).getDate();
for(const f of d.fijos||[]){f.hechos=Array.isArray(f.hechos)?f.hechos:[];const dia=Math.min(f.dia,ult);if(f.hechos.includes(mes)||mes<f.hechos[0]||+h.slice(8)<dia)continue;
f.hechos.push(mes);d.mov.push({id:`${f.id}-${mes}`,t:f.t,d:f.d,n:f.n,cat:f.cat,f:`${mes}-${String(dia).padStart(2,'0')}`});save()}}
// genera automáticamente un presupuesto nuevo cada 30 días a partir del activo
function renovarPresus(){const h=hoy(),L=[...(d.presus||[])];let cambio=false;
for(const p of L){if(!p.auto)continue;let prox=p.prox||addDias(p.inicio,30),ult=p,n=0;
while(prox<=h&&n++<24){const copia={...p,id:uid(),inicio:prox,mes:prox.slice(0,7),prox:addDias(prox,30),auto:true,items:p.items.map(i=>({...i}))};
ult.auto=false;p.prox=prox;d.presus.push(copia);ult=copia;prox=copia.prox;cambio=true}}
if(cambio)save()}
let diaUltimo=hoy();
function checarDia(){const h=hoy();if(h!==diaUltimo){diaUltimo=h;repetir();renovarPresus();pinta()}}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)checarDia()});
setInterval(checarDia,60000);
$('meta').onchange=e=>{d.meta=+e.target.value;save();pinta()};
$('mon').onchange=e=>{d.mon=e.target.value;save();pinta()};
$('oscuro').onclick=()=>{const cl=texto(d.bg)==='#ffffff';d.bg=cl?'#ffffff':'#000000';if(d.c===d.bg)d.c=cl?'#000000':'#ffffff';save();tema()};
$('addcat').onclick=()=>{const c=$('ncat').value.trim();if(c&&!cats().includes(c)){(d.cats=d.cats||[]).push(c);save();llenar()}$('ncat').value=''};
repetir();renovarPresus();
for(const k of ['c','bg'])$(k).oninput=e=>{d[k]=e.target.value;save();tema()};
// editor de logo
const cv=$('cv'),x=cv.getContext('2d');let img,px=0,py=0,ang=0,last,pendOrig;
function dib(){x.clearRect(0,0,cv.width,cv.height);x.save();x.translate(cv.width/2+px,cv.height/2+py);x.rotate(ang);
const k=Math.min(300/img.width,300/img.height)*$('z').value;x.drawImage(img,-img.width*k/2,-img.height*k/2,img.width*k,img.height*k);x.restore()}
function abrir(src){img=new Image();img.onload=()=>{px=py=ang=0;$('z').value=1;$('editor').hidden=false;dib()};img.src=src}
$('file').onchange=e=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{
const i=new Image();i.onload=()=>{const k=Math.min(1,800/Math.max(i.width,i.height)),c=document.createElement('canvas');
c.width=i.width*k;c.height=i.height*k;c.getContext('2d').drawImage(i,0,0,c.width,c.height);pendOrig=c.toDataURL();abrir(pendOrig)};i.src=r.result};r.readAsDataURL(f);e.target.value=''};
cv.onpointerdown=e=>{last=e;cv.setPointerCapture(e.pointerId)};cv.onpointerup=cv.onpointercancel=()=>last=null;
cv.onpointermove=e=>{if(!last)return;const k=cv.width/cv.clientWidth;px+=(e.clientX-last.clientX)*k;py+=(e.clientY-last.clientY)*k;last=e;dib()};
$('z').oninput=dib;$('rot').onclick=()=>{ang+=Math.PI/2;dib()};
$('prop').onchange=e=>{cv.height=300/e.target.value;dib()};
$('crop').onclick=()=>{if(pendOrig)d.orig=pendOrig;d.logo=cv.toDataURL();$('editor').hidden=true;save();pinta()};
$('edit').onclick=()=>abrir(d.orig||d.logo);
$('del').onclick=()=>{if(d.logo==='none'){d.logo='';save();pinta();return}if(confirm('¿Eliminar el logo?')){d.logo=d.logo?'':'none';d.orig=pendOrig='';$('editor').hidden=true;save();pinta()}};
$('exp').onclick=()=>descargar(new Blob([JSON.stringify(d)],{type:'application/json'}),'respaldo-cuentas.json');
$('imp').onchange=async e=>{try{const n=JSON.parse(await e.target.files[0].text());if(!Array.isArray(n.mov))throw 0;
if(confirm('Esto reemplaza tus datos actuales. ¿Continuar?')){Object.assign(d,n);normalizar();save();llenar();pinta()}}catch(_){alert('Ese archivo no es un respaldo válido.')}e.target.value=''};
pinta();
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});

function deslizar(li,m){let x0=null,dx=0;li.tabIndex=0;li.onclick=()=>{if(dx>-6)editar(m)};li.onkeydown=e=>{if(e.key==='Enter')editar(m)};
li.onpointerdown=e=>{if(e.target.tagName!=='BUTTON'){x0=e.clientX;dx=0;li.setPointerCapture(e.pointerId)}};
li.onpointermove=e=>{if(x0===null)return;dx=Math.min(0,e.clientX-x0);li.style.transform=`translateX(${dx}px)`};
li.onpointerup=li.onpointercancel=e=>{if(x0===null)return;x0=null;if(dx<-110&&e.type==='pointerup'){li.classList.add('fuera');setTimeout(()=>borrar(m),250)}else li.style.transform=''}}
function extras(){const mes=$('mes').value||hoy().slice(0,7),[y,mm]=mes.split('-').map(Number),gs=d.mov.filter(m=>m.t<0&&m.f.startsWith(mes));
const tot=suma(gs,-1),dias=new Date(y,mm,0).getDate(),act=mes===hoy().slice(0,7),prom=tot/(act?+hoy().slice(8):dias),may=[...gs].sort((a,b)=>b.n-a.n)[0];
$('stats').replaceChildren(el('p',`Promedio por día: ${plata(prom)}`),el('p',act?`Proyección a fin de mes: ${plata(prom*dias)}`:`Total gastado: ${plata(tot)}`),el('p',may?`Mayor gasto: ${may.d} (${plata(may.n)})`:'Sin gastos este mes.'));
const por={};gs.forEach(m=>{const n=+m.f.slice(8);por[n]=(por[n]||0)+(Number(m.n)||0)});
const tope=Math.max(1,...Object.values(por)),corto=new Intl.NumberFormat('es-AR',{notation:'compact'});
const celdas=['L','M','M','J','V','S','D'].map(x=>el('b',x));
for(let i=(new Date(y,mm-1,1).getDay()+6)%7;i>0;i--)celdas.push(el('span'));
for(let n=1;n<=dias;n++){const c=el('div',String(n));if(por[n]){c.append(el('small',corto.format(por[n])));c.style.background=`color-mix(in srgb,var(--fg) ${8+22*por[n]/tope}%,transparent)`}celdas.push(c)}
$('cal').replaceChildren(...celdas);
$('deudas').replaceChildren(...(d.deudas||[]).map(x=>{const li=el('li'),b=el('button',x.t>0?'Cobrada':'Pagada');li.append(el('span',`${x.t>0?'Me debe':'Debo a'} ${x.q}: ${plata(x.n)}`),b);
b.onclick=()=>{if(!confirm(`¿Saldar esta deuda? Se anotará como ${x.t>0?'ingreso':'gasto'}.`))return;d.deudas=d.deudas.filter(z=>z!==x);d.mov.push({id:uid(),t:x.t,d:`Deuda: ${x.q}`,n:x.n,cat:'Otros',f:hoy()});save();pinta()};return li}))}
$('fd').onsubmit=e=>{e.preventDefault();(d.deudas=d.deudas||[]).push({t:+$('dt').value,q:$('dq').value,n:+$('dn').value});e.target.reset();save();pinta()};
$('ft').onchange=pinta;
function ocultar(){document.body.classList.toggle('oculto',!!d.oculto);$('ojo').textContent=d.oculto?'Mostrar saldo':'Ocultar saldo'}
$('ojo').onclick=()=>{d.oculto=!d.oculto;save();ocultar()};ocultar();
$('share').onclick=async()=>{const mes=$('mes').value,del=d.mov.filter(m=>!mes||m.f.startsWith(mes)),i=suma(del,1),g=suma(del,-1);
const t=`Mes: ${mes||'todos'}\nSaldo: ${plata(i-g)}\nIngresos ${plata(i)}\nGastos ${plata(g)}`;
try{if(navigator.share)await navigator.share({text:t});else{await navigator.clipboard.writeText(t);alert('Resumen copiado.')}}catch(e){}};
const PASOS=[['p1','Inicio','Toca + para anotar un ingreso o gasto. Activa "Se repite cada mes" para los fijos.'],['p1','Deudas','Anota quién te debe y a quién le debes.'],['p2','Historial','Toca un movimiento para editarlo o repetirlo. Deslízalo a la izquierda para borrarlo.'],['p3','Análisis','Presupuesto, meta, calendario y gráficos de tus gastos.'],['p5','Presupuestos','Toca + para elegir fecha de inicio y plazo, planear ingresos y gastos y compararlos con lo real. Se renueva cada 30 días.'],['p4','Ajustes','Cambia colores, logo y moneda, y descarga tu respaldo.']];
let paso=0;
function tuto(n){paso=n;const s=PASOS[n];$('tuto').hidden=!s;if(!s){d.tuto=1;save();ir('p1');return}
ir(s[0]);if(n===1)$('sdeu').scrollIntoView();$('tt').textContent=`${s[1]} (${n+1}/${PASOS.length})`;$('tp').textContent=s[2];$('tsig').textContent=n<PASOS.length-1?'Siguiente':'Empezar'}
$('tsig').onclick=()=>tuto(paso+1);$('tsalt').onclick=()=>tuto(PASOS.length);$('vertuto').onclick=()=>tuto(0);
document.addEventListener('touchstart',()=>{},{passive:true});
if(!d.tuto)tuto(0);
function fila(m){const li=el('li'),s=el('span',m.d),v=el('b',`${m.t>0?'+':'−'}${plata(m.n)}`);s.append(el('small',`${m.cat||'Otros'} · ${m.f.split('-').reverse().join('/')}`));if(m.t>0)v.className='in';li.append(el('i',(m.cat||'Otros')[0]),s,v);deslizar(li,m);return li}
function seg(){document.querySelectorAll('.seg').forEach(g=>{for(const b of g.children)b.classList.toggle('on',b.dataset.v===$(g.dataset.s).value)})}
document.querySelectorAll('.seg button').forEach(b=>b.onclick=()=>{const s=$(b.parentNode.dataset.s);s.value=b.dataset.v;s.dispatchEvent(new Event('change'));seg()});
function hoja(v,m){$('hoja').hidden=!v;$('extra').hidden=!m;if(v)seg();else editId=null;
if(m){$('dup').onclick=()=>{d.mov.push({...m,id:uid(),f:hoy()});$('mes').value=hoy().slice(0,7);hoja(false);save();pinta()};$('elim').onclick=()=>{hoja(false);borrar(m)}}}
function editar(m){editId=m.id;$('tipo').value=m.t;$('desc').value=m.d;$('monto').value=m.n;$('fecha').value=m.f;$('cat').value=m.cat||'Otros';$('fijo').checked=false;hoja(true,m)}
$('mas').onclick=()=>{editId=null;$('f').reset();$('fecha').value=hoy();hoja(true)};
$('cerrar').onclick=()=>hoja(false);$('hoja').onclick=e=>{if(e.target===$('hoja'))hoja(false)};
seg();

let pa;
function indice(p){return [...document.querySelectorAll('nav button')].findIndex(b=>b.dataset.p===p)}
function total(p,t){return p.items.reduce((s,i)=>i.t===t?s+(+i.n||0):s,0)}
function fmes(m){return m.split('-').reverse().join('/')}
function pintaPresus(){const L=d.presus||[];$('plista').replaceChildren(...L.map(p=>{const [ini,fin]=rango(p),li=el('li'),s=el('span',p.nombre||'Sin nombre');s.append(el('small',`${ini} → ${fin}${p.auto?' · cada 30 días':''}`));li.append(s,el('b',plata(total(p,1)-total(p,-1))));li.tabIndex=0;li.onclick=()=>abrirP(p);li.onkeydown=e=>{if(e.key==='Enter')abrirP(p)};return li}));
if(!L.length)$('plista').append(el('li','Toca + para crear tu primer presupuesto.'))}
function filas(p){const [ini,fin]=rango(p),real=t=>suma(d.mov.filter(m=>m.f>=ini&&m.f<=fin),t),L=[[p.nombre||'Presupuesto','',1],[`${ini} → ${fin}`,'']];
for(const [t,n] of [[1,'Ingresos'],[-1,'Gastos']]){L.push([n,'',1]);p.items.filter(i=>i.t===t&&(i.c||i.n)).forEach(i=>L.push([i.c||'Sin concepto',plata(+i.n||0)]));L.push([`Total previsto`,plata(total(p,t)),1],['Real del plazo',plata(real(t))])}
const resto=total(p,-1)-real(-1);L.push([resto<0?'Gastos: te pasaste':'Gastos: te queda',plata(Math.abs(resto))],['Balance previsto',plata(total(p,1)-total(p,-1)),1],['Balance real',plata(real(1)-real(-1)),1]);return L}
function totales(){$('ptot').textContent=`Balance previsto: ${plata(total(pa,1)-total(pa,-1))}`}
function pintaItems(){$('pitems').replaceChildren(...[[1,'Ingresos','ingreso'],[-1,'Gastos','gasto']].flatMap(([t,titulo,uno])=>{
const mas=el('button',`+ Agregar ${uno}`);mas.className='txt';mas.onclick=()=>{pa.items.push({t,c:'',n:''});save();pintaItems()};
return [el('h2',titulo),...pa.items.filter(i=>i.t===t).map(i=>{const r=el('div'),c=el('input'),n=el('input'),q=el('button','✕');r.className='linea';
c.placeholder='Concepto';c.value=i.c||'';c.oninput=()=>{i.c=c.value;save()};
n.type='number';n.inputMode='decimal';n.min=0;n.step='0.01';n.placeholder='Monto';n.value=i.n??'';n.oninput=()=>{i.n=n.value;save();totales()};
q.ariaLabel='Quitar';q.onclick=()=>{pa.items=pa.items.filter(z=>z!==i);save();pintaItems()};r.append(c,n,q);return r}),mas]}));totales()}
function actualizarRango(){const [ini,fin]=rango(pa);$('prango').textContent=`Del ${ini} al ${fin} (${pa.plazo} días)`}
function vista(){const v=$('pv').value==='v';$('pedit').hidden=v;$('papel').hidden=$('pshare').hidden=!v;
if(v)$('papel').replaceChildren(...filas(pa).map(([a,b,n])=>{const r=el('div');if(n)r.className='neg';r.append(el('span',a),el('span',b));return r}))}
function abrirP(p){pa=p;$('pnom').value=p.nombre||'';$('pini').value=p.inicio;
const sel=$('pplazo');if(![...sel.options].some(o=>+o.value===p.plazo))sel.add(new Option(`Personalizado (${p.plazo} días)`,p.plazo));sel.value=String(p.plazo);
$('pauto').checked=!!p.auto;$('pv').value='e';$('ed').hidden=false;actualizarRango();pintaItems();vista();seg()}
function nuevoP(){const h=hoy(),p={id:uid(),nombre:'',inicio:h,mes:h.slice(0,7),plazo:30,auto:true,prox:addDias(h,30),items:[{t:1,c:'',n:''},{t:-1,c:'',n:''}]};(d.presus=d.presus||[]).push(p);abrirP(p)}
function cerrarP(borrarlo){if(borrarlo===true||!pa.nombre&&!pa.items.some(i=>i.c||i.n))d.presus=d.presus.filter(z=>z!==pa);$('ed').hidden=true;save();pinta()}
$('pv').onchange=vista;$('pnuevo').onclick=nuevoP;
$('pcerrar').onclick=()=>cerrarP();$('ed').onclick=e=>{if(e.target===$('ed'))cerrarP()};
$('pdel').onclick=()=>{if(confirm('¿Eliminar este presupuesto?'))cerrarP(true)};
$('pnom').oninput=e=>{pa.nombre=e.target.value;save()};
$('pini').onchange=e=>{if(!e.target.value){e.target.value=pa.inicio;return}pa.inicio=e.target.value;pa.mes=pa.inicio.slice(0,7);if(pa.auto)pa.prox=addDias(hoy(),30);actualizarRango();save();pinta()};
$('pplazo').onchange=e=>{pa.plazo=+e.target.value||30;actualizarRango();save()};
$('pauto').onchange=e=>{pa.auto=e.target.checked;pa.prox=pa.auto?addDias(hoy(),30):null;save();pinta()};
$('ptraer').onclick=()=>{const [ini,fin]=rango(pa),g={};d.mov.filter(m=>m.f>=ini&&m.f<=fin).forEach(m=>{const k=m.t+'|'+(m.cat||'Otros');g[k]=(g[k]||0)+(Number(m.n)||0)});
if(!Object.keys(g).length)return alert('No hay movimientos en ese plazo.');
for(const [k,n] of Object.entries(g)){const [t,...r]=k.split('|'),c=r.join('|');pa.items=pa.items.filter(i=>(i.c||i.n)&&!(i.t===+t&&i.c===c));pa.items.push({t:+t,c,n:+n.toFixed(2)})}save();pintaItems();totales()};
$('pdup').onclick=()=>{const ini=addDias(pa.inicio,pa.plazo),copia={...pa,id:uid(),inicio:ini,mes:ini.slice(0,7),items:pa.items.map(i=>({...i}))};pa.auto=false;copia.prox=copia.auto?addDias(hoy(),30):null;d.presus.push(copia);save();pinta();abrirP(copia);alert('Copia creada desde '+ini)};
$('pshare').onclick=()=>{const L=filas(pa),c=el('canvas'),g=c.getContext('2d');c.width=800;c.height=40+L.length*46;g.fillStyle='#fff';g.fillRect(0,0,800,c.height);g.fillStyle='#000';
L.forEach(([a,b,n],i)=>{g.font=`${n?700:400} 27px -apple-system,sans-serif`;g.textAlign='left';g.fillText(a,40,50+i*46,450);g.textAlign='right';g.fillText(b,760,50+i*46,260)});
const bin=atob(c.toDataURL().split(',')[1]),f=new File([Uint8Array.from(bin,x=>x.charCodeAt(0))],'presupuesto.png',{type:'image/png'});
if(navigator.canShare&&navigator.canShare({files:[f]}))navigator.share({files:[f]}).catch(()=>{});else descargar(f,f.name)};
const masMov=$('mas').onclick;$('mas').onclick=()=>$('p5').classList.contains('on')?nuevoP():masMov();
pintaPresus();
