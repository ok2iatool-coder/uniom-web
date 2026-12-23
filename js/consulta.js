/* formulario de consulta: envia sin salir de la pagina y, si falla, ofrece el correo con el texto ya escrito */
(function(){
  var f=document.getElementById('consulta');if(!f||!window.fetch)return;
  var b=f.querySelector('button'),est=document.getElementById('consulta-estado'),ok=document.getElementById('consulta-ok'),txt=b.firstChild.nodeValue;
  f.addEventListener('submit',function(e){
    e.preventDefault();
    if(b.disabled)return;
    var d={};new FormData(f).forEach(function(v,k){d[k]=v});
    b.disabled=true;b.firstChild.nodeValue=f.dataset.enviando+' ';est.hidden=true;
    var c=window.AbortController?new AbortController():null,t=c&&setTimeout(function(){c.abort()},20000);
    fetch(f.action.replace('formsubmit.co/','formsubmit.co/ajax/'),{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify(d),signal:c?c.signal:undefined})
      .then(function(r){return r.json().then(function(j){if(!r.ok||String(j.success)!=='true')throw new Error(j.message||r.status)})})
      .then(function(){
        ok.querySelector('b').textContent=d.email;f.hidden=true;ok.hidden=false;ok.focus();
      })
      .catch(function(){
        est.querySelector('a').href='mailto:uniomlabs@gmail.com?subject='+encodeURIComponent(d._subject)+'&body='+encodeURIComponent(f.elements.message.value+'\n\n'+f.elements.name.value);
        est.hidden=false;
      })
      .then(function(){clearTimeout(t);b.disabled=false;b.firstChild.nodeValue=txt});
  });
})();