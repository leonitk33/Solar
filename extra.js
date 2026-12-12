(function(){
  if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
  try{
    const ic=document.querySelector('link[rel="apple-touch-icon"]');
    const m={name:'Solar Kosovë',short_name:'Solar',start_url:location.origin+location.pathname,display:'standalone',background_color:'#0b2a4a',theme_color:'#0b2a4a',icons:ic?[{src:ic.href,sizes:'180x180',type:'image/png'}]:[]};
    const l=document.createElement('link');l.rel='manifest';
    l.href=URL.createObjectURL(new Blob([JSON.stringify(m)],{type:'application/manifest+json'}));
    document.head.appendChild(l);
  }catch(e){}
  const t=document.createElement('meta');t.name='theme-color';t.content='#0b2a4a';document.head.appendChild(t);
  const w=document.getElementById('welcome');
  if(w)w.insertAdjacentHTML('beforeend','<a href="privacy.html" style="color:#fff;opacity:.7;font-size:12px;margin-top:14px">Privatësia dhe kushtet</a>');
})();
