/* portada: el logo se separa en tres trozos; cada uno pasa al centro con su escena de fondo y al final se vuelven a unir. Todo depende del scroll */
(function(){
  var sec=document.querySelector('.anillos');
  if(!sec||!document.documentElement.classList.contains('vivo'))return;
  var fijo=sec.querySelector('.fijo'),cv=sec.querySelector('canvas'),c=cv.getContext('2d',{alpha:false});
  var marca=sec.querySelector('.marca'),baja=sec.querySelector('.baja'),rot=[].slice.call(sec.querySelectorAll('.rotulo'));
  /* trozo del logo (caja de 40x40), centro visual y escena. fx: punto que no se corta en movil */
  var T=[
    {d:'M1.996 28.709A20 20 0 0 1 18.540 .053L18.540 7.284A12.8 12.8 0 0 0 8.257 25.094Z',bx:9.27,by:14.4,med:210,esc:'edificio',n:160,fx:.45,fija:true,quieto:2.7},
    {d:'M36.544 31.238A20 20 0 0 1 3.456 31.238L9.717 27.623A12.8 12.8 0 0 0 30.283 27.623Z',bx:20,by:33.8,med:90,esc:'puerto',n:189,fx:.5,fija:true,quieto:2},
    {d:'M21.460 .053A20 20 0 0 1 38.004 28.709L31.743 25.094A12.8 12.8 0 0 0 21.460 7.284Z',bx:30.73,by:14.4,med:330,esc:'defensa',n:191,fx:.5,quieto:1.9}
  ];
  /* medidas en pantallas de scroll: abrir, cerrar y pausa a oscuras con los tres trozos */
  var ABRE=1.25,CIERRA=1.1,PAUSA=.5,PASO=.72,t0=1.75;
  T.forEach(function(p){
    p.path=new Path2D(p.d);
    p.ini=t0;p.fin=t0+ABRE+p.quieto+CIERRA;t0=p.fin+PAUSA;p.img=[];p.bm={};p.va={};
  });
  var JUNTA=t0-.2,FIN=JUNTA+1.85;
  sec.style.height='calc('+(FIN*PASO*100).toFixed(0)+'vh + 100vh)';

  /* cada titulo se parte en letras para que entren una a una; los lectores de pantalla leen el texto entero */
  var letras=rot.map(function(r){
    var L=[];r.setAttribute('aria-label',r.textContent.replace('&','& ').replace(/\s+/g,' ').trim());
    [].slice.call(r.childNodes).forEach(function(n){
      if(n.nodeType!==3)return;var f=document.createDocumentFragment();
      n.nodeValue.split('').forEach(function(ch){if(ch===' '){f.appendChild(document.createTextNode(ch));return}var s=document.createElement('span');s.textContent=ch;s.setAttribute('aria-hidden','true');s.className='l';L.push(s);f.appendChild(s)});
      r.replaceChild(f,n);
    });return L;
  });
  var W,H,dpr,ret,s0,fila,medidas,movil=matchMedia('(max-width:760px)').matches;
  function mide(){
    W=fijo.clientWidth;H=fijo.clientHeight;ret=W/H<.9;dpr=Math.min(devicePixelRatio||1,ret?2:1.5);
    cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);
    s0=Math.min(W*.56,H*.4)/40;
    fila=ret?[0,1,2].map(function(i){return{x:W*.24,y:H*(.27+.24*i),k:.62}}):[0,1,2].map(function(i){return{x:W*(.2+.3*i),y:H*.44,k:.72}});
    medidas=rot.map(function(r){return{w:r.offsetWidth,h:r.offsetHeight}});
    marca.style.top=(H*.47+s0*20+H*.045)+'px';
    pide();
  }

  /* fotogramas: primero unos pocos de cada escena y luego el resto, empezando por la que se esta viendo */
  /* en movil se usa uno de cada tres; el detalle fino solo se descarga para la escena actual y la siguiente */
  var activa=0,vivos=0,SALTO=movil?3:1,colas=T.map(function(p){
    var q=[],ya={},ult=Math.floor((p.n-1)/SALTO);p.ult=ult*SALTO;
    [16,8,4,2,1].forEach(function(s){for(var i=0;i<=ult;i+=s)if(!ya[i]){ya[i]=1;q.push(i*SALTO)}});
    p.basta=q.length-Math.ceil((ult+1)/16);return q;
  });
  function sig(){
    var i,k;for(i=0;i<3;i++)if(colas[i].length>T[i].basta)return i;
    for(k=activa;k<Math.min(3,activa+2);k++)if(colas[k].length)return k;
    return -1;
  }
  function carga(){
    while(vivos<6){
      var i=sig();if(i<0)return;
      (function(p,n,i){
        vivos++;
        fetch('/escenas/'+p.esc+'/'+('00'+n).slice(-3)+'.webp?v=5').then(function(r){return r.ok?r.blob():null}).then(function(b){if(!b)throw 0;p.img[n]=b;pide()}).catch(function(){/* si el servidor falla, se vuelve a pedir mas tarde */var f=p.falla=p.falla||{};f[n]=(f[n]||0)+1;if(f[n]<4)setTimeout(function(){colas[i].push(n);carga()},1500*f[n])}).then(function(){vivos--;carga()});
      })(T[i],colas[i].shift(),i);
    }
  }
/* solo se tienen descomprimidos los fotogramas cercanos, y se preparan fuera del hilo principal */
  var MARGEN=10,desc=0;
  function prepara(p,n){
    var d,k,s;
    for(k in p.bm)if(Math.abs(k-n)>MARGEN*2*SALTO&&Object.keys(p.bm).length>4){p.bm[k].close();delete p.bm[k]}
    for(d=0;d<=MARGEN;d++)for(s=1;s>=-1;s-=2){k=n+d*s*SALTO;if(desc<5&&p.img[k]&&!p.bm[k]&&!p.va[k])descomprime(p,k)}
    if(!cuadro(p,n)&&!desc)for(k in p.img){descomprime(p,+k);break}
  }
  function descomprime(p,k){
    p.va[k]=1;desc++;
    createImageBitmap(p.img[k]).then(function(b){p.bm[k]=b},function(){p.img[k]=0}).then(function(){p.va[k]=0;desc--;pide()});
  }
  function cuadro(p,n){for(var d=0;d<p.n;d++){if(p.bm[n-d])return p.bm[n-d];if(p.bm[n+d])return p.bm[n+d]}}

  function lim(x){return x<0?0:x>1?1:x}
  function sua(x){x=lim(x);return x*x*(3-2*x)}
  function tramo(x,a,b){return sua((x-a)/(b-a))}
  function mez(a,b,t){return a+(b-a)*t}

  /* escena a pantalla completa, detras de los trozos */
  var zum=1,px=0,py=0;
  function escena(p,av,ver){
    var q=lim(av)*p.ult/SALTO,n=Math.floor(q),u=q-n,m,m2;n*=SALTO;prepara(p,n);m=cuadro(p,n);if(!m||ver<=0)return;
    c.globalAlpha=ver;c.fillStyle='#000';c.fillRect(0,0,W,H);
    /* entre dos fotogramas se funden; al parar se queda uno solo, nitido */
    var viva=lim(Math.abs(vel)/.3);u=mez(Math.round(u),u,viva);m2=p.bm[n+SALTO];
    if(p.bm[n]&&m2){if(u<.995)foto(p,m,n,ver);if(u>.005)foto(p,m2,n,u<.995?ver*u:ver)}else foto(p,m,n,ver);
    var g=c.createLinearGradient(0,H,0,H*.4);g.addColorStop(0,'rgba(5,5,6,.86)');g.addColorStop(.45,'rgba(5,5,6,.5)');g.addColorStop(1,'rgba(5,5,6,.18)');
    c.globalAlpha=ver;c.fillStyle=g;c.fillRect(0,0,W,H);c.globalAlpha=1;
  }
  function foto(p,m,n,al){
    var z=Math.max(W/m.width,H/m.height)*(fino?1.03:1);
    if(ret&&p.esc==='puerto')z=W/.72/m.width;
    /* en movil el edificio se ve entero y los bordes se funden con el fondo */var marco=ret&&p.esc==='edificio';if(marco)z=W/.5/m.width;
    /* puerto y motor: camara fija, sin zoom ni desplazamiento */var rx=p.fija?0:px,ry=p.fija?0:py;z*=p.fija?1:zum;var w=m.width*z,h=m.height*z,x=W/2-w*p.fx,y=(H-h)/2;if(w>=W)x=Math.min(0,Math.max(W-w,x-rx*W*.012));if(h>=H)y=Math.min(0,Math.max(H-h,y-ry*H*.012));
    if(marco)y=H*.42-h*.5;c.globalAlpha=al;c.drawImage(m,x,y,w,h);
    if(marco)[[y-1,y+h*.24],[y+h+1,y+h*.72]].forEach(function(b){var g=c.createLinearGradient(0,b[0],0,b[1]);g.addColorStop(0,'#000');g.addColorStop(1,'rgba(0,0,0,0)');c.globalAlpha=al;c.fillStyle=g;c.fillRect(0,Math.min(b[0],b[1])-1,W,Math.abs(b[1]-b[0])+2)});
  }

  var TAU=Math.PI*2,rad=Math.PI/180;
  function centro(){return{x:W/2+px*W*.006,y:H*(ret?.42:.46)+py*H*.006}}
  /* sitio, tamano y giro de un trozo en el instante t: el logo da una vuelta y se separa; cada trozo entra en orbita en el centro y vuelve */
  function pose(i,t){
    var p=T[i],f=fila[i],sep=tramo(t,.68,1.5)*(1-tramo(t,JUNTA,JUNTA+.78)),v=t<JUNTA?tramo(t,.04,1):1-tramo(t,JUNTA+.42,JUNTA+1.32),giro=(t<JUNTA?1:-1)*TAU*v,abre=1+.22*Math.sin(Math.PI*v),ce=centro(),h=hov[i];
    var dx=p.bx-20,dy=p.by-20,sr=s0*f.k*(1+.13*h),s=mez(s0,sr,sep),co=Math.cos(giro),se=Math.sin(giro);
    var x=mez(W/2+s0*abre*(dx*co-dy*se),f.x+h*(rx-f.x)*.16,sep),y=mez(H*.47+s0*abre*(dx*se+dy*co),f.y+h*(ry-f.y)*.16,sep),a=giro;
    if(t>p.ini&&t<p.fin){
      var en=t<p.fin-CIERRA,e=en?tramo(t,p.ini,p.ini+ABRE):1-tramo(t,p.fin-CIERRA,p.fin);
      a=en?-TAU*(1-e):TAU*(1-e);
      var gol=en?Math.sin(Math.PI*lim((t-p.ini-ABRE*.62)/(ABRE*.6))):0,sc=s0*(ret?1:.95)*(1+.09*gol);
      s=mez(s,sc,e);co=Math.cos(a);se=Math.sin(a);
      x=mez(x,ce.x+s*(dx*co-dy*se),e);y=mez(y,ce.y+s*(dx*se+dy*co),e);
    }
    return{x:x,y:y,s:s,a:a};
  }
  function trozo(i,q,al,col){
    if(al<=.004)return;var p=T[i];c.save();c.globalAlpha=al;c.translate(q.x,q.y);c.rotate(q.a);c.scale(q.s,q.s);c.translate(-p.bx,-p.by);c.fillStyle=col||'#EDEDEA';c.fill(p.path);c.restore();
  }
  /* onda y chispas cuando un trozo encaja. u: de 0 a 1 */
  function onda(ce,s,u,fz){
    if(u<=0||u>=1)return;var o=1-Math.pow(1-u,3),k,a,r1,r2;
    c.strokeStyle='#EDEDEA';c.lineCap='butt';
    c.globalAlpha=(1-u)*.75*fz;c.lineWidth=1+7*(1-u);c.beginPath();c.arc(ce.x,ce.y,s*(20+44*o),0,TAU);c.stroke();
    c.globalAlpha=(1-u)*.3*fz;c.lineWidth=1;c.beginPath();c.arc(ce.x,ce.y,s*(20+72*o),0,TAU);c.stroke();
    for(k=0;k<36;k++){
      a=k/36*TAU+(k*7%5)*.02;r1=s*(22+(26+k*13%19)*o);r2=r1+s*(1.2+k*5%4)*(1-u)*1.6;
      c.globalAlpha=(1-u)*fz*(k%3?.55:1);c.strokeStyle=k%3?'#EDEDEA':'#FFA24A';c.lineWidth=1.6;
      c.beginPath();c.moveTo(ce.x+Math.cos(a)*r1,ce.y+Math.sin(a)*r1);c.lineTo(ce.x+Math.cos(a)*r2,ce.y+Math.sin(a)*r2);c.stroke();
    }
    c.globalAlpha=1;
  }
  /* el resto del anillo se va completando con el scroll, con marcas que saltan al pasar */
  function anillo(p,ce,s,pr,ver){
    if(ver<=0)return;var a0=(p.med+59)*rad,ar=242*rad,a1=a0+ar*pr,r=s*16.4,k,n=56,a,d,g,l,r1;
    c.lineCap='butt';c.strokeStyle='#EDEDEA';c.lineWidth=1;c.globalAlpha=.22*ver;c.beginPath();c.arc(ce.x,ce.y,r,a0,a0+ar);c.stroke();
    c.globalAlpha=ver;c.lineWidth=Math.max(2.5,s*.42);if(pr>0){c.beginPath();c.arc(ce.x,ce.y,r,a0,a1);c.stroke()}
    for(k=0;k<=n;k++){
      d=pr-k/n;a=a0+ar*k/n;g=d<0?0:Math.exp(-d*16);l=s*(.7+(d>=0?.35:0)+2.1*g);r1=s*19;
      c.globalAlpha=ver*(d>=0?.55+.45*g:.2);c.strokeStyle=g>.35?'#FFA24A':'#EDEDEA';c.lineWidth=g>.35?2:1;
      c.beginPath();c.moveTo(ce.x+Math.cos(a)*r1,ce.y+Math.sin(a)*r1);c.lineTo(ce.x+Math.cos(a)*(r1+l),ce.y+Math.sin(a)*(r1+l));c.stroke();
    }
    if(pr>.002&&pr<.998){
      var hx=ce.x+Math.cos(a1)*r,hy=ce.y+Math.sin(a1)*r;c.fillStyle='#FFA24A';
      c.globalAlpha=.22*ver;c.beginPath();c.arc(hx,hy,s*1.7,0,TAU);c.fill();c.globalAlpha=ver;c.beginPath();c.arc(hx,hy,s*.62,0,TAU);c.fill();
    }
    c.globalAlpha=1;
  }

  function pinta(t){
    var abierta=-1,E=[0,0,0],ce=centro();
    T.forEach(function(p,i){
      if(t>p.ini&&t<p.fin){E[i]=Math.min(tramo(t,p.ini,p.ini+ABRE),1-tramo(t,p.fin-CIERRA,p.fin));abierta=i}
    });
    var antesA=activa;if(abierta>=0)activa=abierta;else activa=t>JUNTA?2:t<T[0].ini?0:t<T[1].ini?1:2;
    if(activa!==antesA)carga();
    libre=abierta<0&&t>1.45&&t<JUNTA;
    var otros=abierta<0?1:1-tramo(E[abierta],0,.5);
    c.setTransform(dpr,0,0,dpr,0,0);c.globalAlpha=1;c.fillStyle='#050506';c.fillRect(0,0,W,H);
    /* la escena se abre en circulo desde el centro y se cierra igual: con los tres trozos juntos, todo oscuro */
    T.forEach(function(p,i){
      if(t>p.ini&&t<p.fin){
        var en=tramo(t,p.ini+ABRE*.38,p.ini+ABRE*1.12),sa=1-tramo(t,p.fin-CIERRA,p.fin-CIERRA*.3),k=Math.min(en,sa),r=Math.hypot(W,H)*.56*k*k+(k>0?s0*20*Math.min(1,k*5):0);
        zum=1+.16*(1-en)+.1*(1-sa);
        if(k<=0){prepara(p,t<p.ini+ABRE?0:p.ult)}
        else{
          c.save();if(k<.999){c.beginPath();c.arc(ce.x,ce.y,r,0,TAU);c.clip()}
          escena(p,(t-p.ini-.5)/(p.fin-p.ini-1),lim(k*5));c.restore();
          if(k<.999){c.globalAlpha=lim(k*8)*(1-k)*.9;c.strokeStyle='#EDEDEA';c.lineWidth=1.5+5*(1-k);c.beginPath();c.arc(ce.x,ce.y,r,0,TAU);c.stroke();c.globalAlpha=1}
        }
      }
      else if(Math.abs(t-p.ini)<1.3)prepara(p,0);else if(Math.abs(t-p.fin)<1.3)prepara(p,p.ult);
    });
    if(abierta>=0){
      var A=T[abierta],s=s0*(ret?1:.95),pr=lim((t-A.ini-ABRE)/A.quieto),va=tramo(t,A.ini+ABRE*.8,A.ini+ABRE*1.1)*(1-tramo(t,A.fin-CIERRA,A.fin-CIERRA*.55));
      anillo(A,ce,s,pr,va);
      onda(ce,s,(t-A.ini-ABRE*.78)/.75,1);onda(ce,s,(t-A.fin+CIERRA+.06)/.7,.8);
    }
    onda({x:W/2,y:H*.47},s0,(t-JUNTA-1.12)/.7,1);
    var algo=Math.max(hov[0],hov[1],hov[2]);
    T.forEach(function(p,i){
      var q=pose(i,t),mov=0,k,g;
      if(i!==abierta&&abierta>=0)q.x+=(i<abierta?-1:1)*(1-otros)*W*.07;
      /* estela mientras gira */
      for(k=5;k>0;k--){g=pose(i,t-k*.028);mov=Math.min(1,Math.abs(g.a-q.a)/(k*.12));if(i===abierta||abierta<0)trozo(i,g,.13*mov*(1-k/7))}
      trozo(i,q,(i===abierta?1:otros)*(1-.55*(algo-hov[i])*(abierta<0?1:0)));
    });
    /* rotulos: junto a su trozo; se apagan y vuelven a salir, grandes, dentro de su escena */
    var ve=tramo(t,1.15,1.6)*(1-tramo(t,JUNTA-.1,JUNTA+.35)),mx=ret?20:Math.max(32,(W-1256)/2);
    rot.forEach(function(r,i){
      var p=T[i],f=fila[i],m=medidas[i],e=E[i],gr=e>.5,k=gr?1:ret?.5:.42,x,y,o;
      if(gr){o=1;x=mx;y=H-m.h-(ret?H*.13:H*.075)}
      else{o=(i===abierta?1-tramo(e,0,.4):otros);x=ret?W*.46:f.x-m.w*k/2;y=ret?f.y-m.h*k/2:H*.44+s0*f.k*16+H*.045;if(i===abierta)y+=(1-o)*14}
      if(!gr)o*=1-.55*(algo-hov[i])*(abierta<0?1:0);
      letra(i,gr?lim((e-.5)/.5):2);
      r.style.textAlign=gr||ret?'left':'center';
      r.style.transform='translate('+x.toFixed(2)+'px,'+y.toFixed(2)+'px) scale('+k+')';
      r.style.opacity=(ve*o).toFixed(3);
    });
    var ini=1-tramo(t,.02,.5),fi=tramo(t,JUNTA+1.1,JUNTA+1.6);
    marca.style.opacity=Math.max(ini,fi).toFixed(3);baja.style.opacity=(1-lim(t/.15)).toFixed(3);
  }

  /* raton: el fondo y el anillo se inclinan un poco; con los tres trozos a la vista, atraen el cursor y se puede pulsar */
  var fino=matchMedia('(hover:hover) and (pointer:fine)').matches,hov=[0,0,0],hm=[0,0,0],rx=0,ry=0,mxr=0,myr=0,libre=false;
  function cual(e){
    var b=fijo.getBoundingClientRect(),x=e.clientX-b.left,y=e.clientY-b.top,j=-1;
    fila.forEach(function(f,i){if(ret?Math.abs(y-f.y)<H*.1:Math.abs(x-f.x)<W*.13&&y>f.y-H*.2&&y<f.y+H*.32)j=i});return libre?j:-1;
  }
  if(fino){
    fijo.addEventListener('pointermove',function(e){
      var b=fijo.getBoundingClientRect(),j=cual(e);rx=e.clientX-b.left;ry=e.clientY-b.top;mxr=rx/W*2-1;myr=ry/H*2-1;
      hm=[0,1,2].map(function(i){return i===j?1:0});fijo.style.cursor=j>=0?'pointer':'';pide();
    });
    fijo.addEventListener('pointerleave',function(){mxr=myr=0;hm=[0,0,0];fijo.style.cursor='';pide()});
  }
  fijo.addEventListener('click',function(e){
    var j=cual(e);if(j<0)return;hm=[0,0,0];fijo.style.cursor='';
    scrollTo({top:scrollY+sec.getBoundingClientRect().top+(T[j].ini+ABRE+.35)*innerHeight*PASO,behavior:'smooth'});
  });
  function raton(dt){
    var k=1-Math.exp(-dt*7),vivo=0;if(!libre)hm=[0,0,0];
    px+=(mxr-px)*k;py+=(myr-py)*k;vivo=Math.abs(mxr-px)+Math.abs(myr-py);
    hov=hov.map(function(h,i){var n=h+(hm[i]-h)*k;vivo+=Math.abs(hm[i]-n);return Math.abs(hm[i]-n)<.002?hm[i]:n});
    return vivo>.004;
  }
  var act=-1,vel=0,quieta=1,pend=0,antes=0,w0=5.2;
  function meta(){return Math.min(FIN,Math.max(0,-sec.getBoundingClientRect().top/(innerHeight*PASO)))}
  var ult=[];
  function letra(i,u){
    if(ult[i]===u)return;ult[i]=u;var L=letras[i],n=L.length;
    L.forEach(function(s,k){var x=u>=2?1:1-Math.pow(1-lim(u*1.9-k/n*.9),3);s.style.opacity=x.toFixed(3);s.style.transform=x>=1?'none':'translateY('+((1-x)*.6).toFixed(3)+'em) rotate('+((1-x)*9).toFixed(2)+'deg)'});
  }
  function pide(){if(!pend){pend=1;requestAnimationFrame(bucle)}}
  /* sigue al scroll como un muelle sin rebote: arranca y frena despacio aunque la rueda vaya a saltos */
  function bucle(ts){
    pend=0;var m=meta(),dt=quieta?.016:Math.min(.25,Math.max(.001,(ts-antes)/1000)),r=sec.getBoundingClientRect();antes=ts;
    if(act<0||r.bottom<0||r.top>innerHeight){act=m;vel=0}
    else{var d=act-m,q=(vel+w0*d)*dt,x=Math.exp(-w0*dt);act=m+(d+q)*x;vel=(vel-w0*q)*x}
    if(Math.abs(m-act)<.0005&&Math.abs(vel)<.004){act=m;vel=0}
    quieta=!raton(dt)&&act===m&&!vel;pinta(act);if(!quieta)pide();
  }
  addEventListener('scroll',pide,{passive:true});
  addEventListener('resize',function(){if(fijo.clientWidth!==W||fijo.clientHeight!==H)mide()});
  mide();carga();
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(mide);
})();