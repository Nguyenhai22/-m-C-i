(async()=>{
  const key=document.body.dataset.invite;
  const status=document.querySelector('[role="status"]');
  let frame,timer;
  async function request(path){
    const response=await fetch("/shop/api/"+path+"/"+encodeURIComponent(key),{cache:"no-store"});
    const data=await response.json();
    if(!response.ok)throw Error(data.error||"Không mở được thiệp.");
    return data;
  }
  function stop(error){
    clearTimeout(timer);
    frame?.remove();
    delete window.currentCardFields;
    status.hidden=false;
    status.textContent=error.message;
  }
  function schedule(expires){
    clearTimeout(timer);
    timer=setTimeout(check,Math.min(30000,Math.max(1000,expires*1000-Date.now())));
  }
  async function check(){
    try{schedule((await request("valid")).expires)}catch(e){stop(e)}
  }
  try{
    const data=await request("invite");
    readGreeting(data);
    const host=document.createElement("template");
    host.innerHTML=weddingFrame(templates[data.template-1],data,"invite-"+key);
    frame=host.content.firstElementChild;
    frame.onload=()=>{
      status.hidden=true;
      frame.contentWindow.postMessage({type:"nep-wishes",wishes:data.wishes||[]},location.origin);
    };
    document.body.append(frame);
    schedule(data.expires);
    addEventListener("hashchange",()=>location.reload());
    addEventListener("pageshow",e=>{if(e.persisted)location.reload()});
  }catch(e){stop(e)}
})();