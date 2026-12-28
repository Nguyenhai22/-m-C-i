document.querySelector(".aboutKinds").innerHTML=[1,101,131,151,171,186,201].map(id=>{
  const design=templates[id-1];
  return `<a href="./#sample=${id}">${invitation(design)}<strong>${kinds[design.kind].label}</strong></a>`;
}).join("");
if(!Folio.pages)fetch("api/public").then(res=>res.json()).then(config=>{
  if(config.zalo){
    const link=document.getElementById("zalo");
    link.href="https://zalo.me/"+config.zalo;link.hidden=false;
  }
}).catch(()=>{});