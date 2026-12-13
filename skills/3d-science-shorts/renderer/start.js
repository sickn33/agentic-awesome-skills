// A direct file open in a restricted browser can block all ES module loading.
(() => {
 const base=document.currentScript.src;
 if(window.STORY?.subject==='blocks'){
   window.READY=false;
   import(new URL('blocks/stage.js',base).href).catch(error=>{
     window.ERR='The block renderer needs local Three r160 modules. '+String(error);
     console.error(error);
   });
   return;
 }
 function classic(file){
   return new Promise((resolve,reject)=>{
     const script=document.createElement('script');
     script.src=new URL(file,base).href;script.onload=resolve;script.onerror=reject;document.head.appendChild(script);
   });
 }
 import(new URL('stage.js',base).href).catch(async err=>{
   if(window.OPTICS_REVISION){window.ERR=String(err);return}
   window.OPTICS_REVISION='128-local';
   console.warn('Using the classic offline renderer.',err);
   try{for(const f of ['three.min.js','optics.js','engine.js','boot.js'])await classic(f)}
   catch(error){window.ERR=String(error)}
 });
})();
