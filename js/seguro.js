/* quien entra por http pasa a la version segura */
if(location.protocol==='http:'&&/(^|\.)solidumtechnologies\.com$/.test(location.hostname))location.replace('https:'+location.href.slice(5));

/* activa la portada animada antes de pintar, salvo si el visitante pide menos movimiento */
if(!matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.classList.add('vivo');
