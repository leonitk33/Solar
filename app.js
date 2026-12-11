const T1='pk.eyJ1IjoibGVvbml0a3Jhc25pcWk3NzIiLCJhIjoiY214aTlsZHFjMDk0',T2='ejJ4cXI2YjM4eGEyeCJ9.p8INttu-wI2u43oHj6fFig',TOKEN=T1+T2;
const map=L.map('map',{zoomControl:false,attributionControl:false}).setView([42.6629,21.1655],8);
const mb=s=>L.tileLayer('https://api.mapbox.com/styles/v1/mapbox/'+s+'/tiles/512/{z}/{x}/{y}@2x?access_token='+TOKEN,{tileSize:512,zoomOffset:-1,maxZoom:22});
const sat=mb('satellite-streets-v12').addTo(map),str=mb('streets-v12');
let isSat=true,drawing=false,pts=[],poly=null,marks=[],areaPlan=0;
const $=id=>document.getElementById(id);
function toggleLayer(){isSat=!isSat;map.removeLayer(isSat?str:sat);(isSat?sat:str).addTo(map)}
function toggleSheet(){$('sheet').classList.toggle('open')}
function toggleDraw(){
  drawing=!drawing;
  $('dbtn').classList.toggle('on',drawing);
  $('hint').style.display=drawing?'block':'none';
  $('sheet').classList.toggle('open',!drawing);
}
map.on('click',e=>{if(drawing)addPt(e.latlng)});
function addPt(ll){
  pts.push([ll.lat,ll.lng]);
  const m=L.marker(ll,{draggable:true,icon:L.divIcon({className:'pt',iconSize:[18,18]})}).addTo(map);
  m.on('drag',e=>{pts[marks.indexOf(m)]=[e.latlng.lat,e.latlng.lng];draw()});
  marks.push(m);draw();
}
function draw(){
  if(poly)map.removeLayer(poly);
  poly=pts.length>1?L.polygon(pts,{color:'#e11d2a'}).addTo(map):null;
  areaPlan=polyArea(pts);calc();
}
function undo(){if(!pts.length)return;pts.pop();map.removeLayer(marks.pop());draw()}
function clearPoly(){while(pts.length)undo()}
function polyArea(p){
  if(p.length<3)return 0;
  const kx=111320*Math.cos(p[0][0]*Math.PI/180),ky=110540;
  const q=p.map(a=>[a[1]*kx,a[0]*ky]);let s=0;
  for(let i=0;i<q.length;i++){const j=(i+1)%q.length;s+=q[i][0]*q[j][1]-q[j][0]*q[i][1]}
  return Math.abs(s)/2;
}
async function search(){
  const q=$('q').value;if(!q)return;
  try{
    const r=await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1&q='+encodeURIComponent(q));
    const d=await r.json();
    if(d[0])map.setView([+d[0].lat,+d[0].lon],19);else alert('Nuk u gjet');
  }catch(e){alert('Gabim në kërkim')}
}
function locate(){map.locate({setView:true,maxZoom:19})}
const v=id=>+$(id).value||0;
const set=(id,t)=>$(id).textContent=t;
const eur=n=>Math.round(n).toLocaleString('de-DE')+' €';
function calc(){
  const area=areaPlan/Math.cos(v('tilt')*Math.PI/180);
  set('area',area.toFixed(0));
  const annual=(v('sum')+v('win'))*6,pw=v('pw')||450,y=1250*v('ori');
  let kw=annual/y,panels=Math.ceil(kw*1000/pw),warn='';
  const maxP=Math.floor(area*0.7/2);
  if(areaPlan>0&&panels>maxP){warn='⚠️ Çatia nuk mjafton. Maksimumi: '+maxP+' panele.';panels=maxP}
  kw=panels*pw/1000;
  const prod=kw*y,cost=kw*v('price')+v('bat')*350;
  const sav=Math.min(prod,annual)*v('tar');
  set('np',panels);set('kw',kw.toFixed(1));
  set('prod',Math.round(prod));set('need',Math.round(annual));
  set('sav',eur(sav)+'/vit');
  set('pay',sav>0?(cost/sav).toFixed(1)+' vjet':'-');
  set('cost',eur(cost));
  set('co2','🌱 CO₂ e shmangur: ~'+(prod*0.9/1000).toFixed(1)+' ton në vit');
  set('warn',warn);
}
calc();
