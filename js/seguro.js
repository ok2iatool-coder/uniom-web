/* quien entra por http pasa a la version segura */
if(location.protocol==='http:'&&/(^|\.)uniomlabs\.com$/.test(location.hostname))location.replace('https:'+location.href.slice(5));
