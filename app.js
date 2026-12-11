const map=L.map('map').setView([42.6629,21.1655],8);
L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',{maxZoom:19,attribution:'Esri'}).addTo(map);
let pts=[],poly=null,marks=[],areaPlan=0;
map.on('click',e=>{
  pts.push([e.latlng.lat,e.latlng.lng]);
  marks.push(L.circleMarker(e.latlng,{radius:5,color:'#f5a623'}).addTo(map));
  if(poly)map.removeLayer(poly);
  if(pts.length>1)poly=L.polygon(pts,{color:'#f5a623'}).addTo(map);
  areaPlan=polyArea(pts);calc();
});
function polyArea(p){
  if(p.length<3)return 0;
  const lat0=p[0][0]*Math.PI/180,kx=111320*Math.cos(lat0),ky=110540;
  const q=p.map(a=>[a[1]*kx,a[0]*ky]);let s=0;
  for(let i=0;i<q.length;i++){const j=(i+1)%q.length;s+=q[i][0]*q[j][1]-q[j][0]*q[i][1];}
  return Math.abs(s)/2;
}
function clearPoly(){pts=[];areaPlan=0;if(poly)map.removeLayer(poly);poly=null;marks.forEach(m=>map.removeLayer(m));marks=[];calc();}
async function search(){
  const q=document.getElementById('q').value;if(!q)return;
  try{
    const r=await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1&q='+encodeURIComponent(q));
    const d=await r.json();
    if(d[0])map.setView([+d[0].lat,+d[0].lon],19);else alert('Nuk u gjet');
  }catch(e){alert('Gabim në kërkim')}
}
const v=id=>+document.getElementById(id).value||0;
const set=(id,t)=>document.getElementById(id).textContent=t;
function calc(){
  const tilt=v('tilt')*Math.PI/180;
  const area=areaPlan/Math.cos(tilt);
  set('area',area.toFixed(0));
  const annual=(v('sum')+v('win'))*6;
  const pw=v('pw')||450;
  let kw=annual/1250;
  let panels=Math.ceil(kw*1000/pw);
  const maxP=Math.floor(area*0.7/2);
  let warn='';
  if(areaPlan>0&&panels>maxP){
    warn='⚠️ Çatia nuk mjafton. Maksimumi që futet: '+maxP+' panele.';
    panels=maxP;
  }
  kw=panels*pw/1000;
  set('np',panels);
  set('kw',kw.toFixed(1));
  set('prod',Math.round(kw*1250));
  set('need',Math.round(annual));
  set('cost',Math.round(kw*v('price')).toLocaleString('de-DE')+' €');
  set('warn',warn);
}
calc();
