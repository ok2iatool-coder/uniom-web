/* portada: videos encadenados, barra y aparicion de los servicios */
(function(){
  var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  var nav=document.getElementById('nav'),hv=document.querySelector('.hero-video');
  if(reduce&&hv){hv.removeAttribute('autoplay');hv.pause()}
  /* la casa, el motor y el puerto, encadenados con un fundido; despues vuelve a la casa */
  var vm=document.getElementById('v-motor'),vp=document.getElementById('v-puerto');
  if(!reduce&&hv&&vm&&vp){
    var movil=matchMedia('(max-aspect-ratio:11/10)').matches;
    vm.src=movil?vm.dataset.movil:vm.dataset.src;vp.src=movil?vp.dataset.movil:vp.dataset.src;hv.loop=false;
    var carga=function(v){if(v._carga)return;v._carga=1;v.preload='auto';v.load()};
    var listo=function(){carga(vm)};
    if(hv.readyState>=3)setTimeout(listo,1500);else hv.addEventListener('canplaythrough',function(){setTimeout(listo,1500)},{once:true});
    var aCasa=function(){vm.classList.remove('dentro');vp.classList.remove('dentro')};
    /* va de un video al otro: el siguiente arranca y aparece con el fundido cuando ya se esta viendo */
    var pasa=function(de,a){
      if(a._va)return;a._va=1;if(a!==hv)carga(a);a.currentTime=0;
      var ve=function(){
        if(a===hv)aCasa();else a.classList.add('dentro');
        if(a===vm)setTimeout(function(){carga(vp)},1500);
        setTimeout(function(){de.pause();de._va=0;if(de!==hv&&a!==hv)de.classList.remove('dentro')},1000);
      };
      var p=a.play();if(p&&p.then)p.then(ve,function(){a._va=0;if(a!==hv){aCasa();hv._va=0;hv.currentTime=0;hv.play()}});else ve();
    };
    var vigila=function(v,otro){v.addEventListener('timeupdate',function(){if(v.duration&&v.currentTime>v.duration-1)pasa(v,otro)})};
    vigila(hv,vm);vigila(vm,vp);vigila(vp,hv);
    hv.addEventListener('ended',function(){setTimeout(function(){if(!vm.classList.contains('dentro')){vm._va=0;hv.currentTime=0;hv.play()}},1500)});
    vm.addEventListener('ended',function(){setTimeout(function(){if(!vp.classList.contains('dentro')){vp._va=0;hv._va=0;pasa(vm,hv)}},1500)});
    vp.addEventListener('ended',function(){vp.pause()});
  }
  function sc(){nav.classList.toggle('scrolled',scrollY>10)}addEventListener('scroll',sc,{passive:true});sc();

  document.documentElement.classList.add('js');
  var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{threshold:.2});
  document.querySelectorAll('.serv').forEach(function(x){io.observe(x)});
})();
