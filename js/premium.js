// Shared invitation enhancements, also used by non-wedding events.
window.InviteScene=(()=>{
  function calendar(name,date,venue,interval){
    const found=venue.match(/\b([01]?\d|2[0-3])\s*[:h]\s*([0-5]\d)\b/i);
    const start=new Date(date+"T"+(found?found[1].padStart(2,"0")+":"+found[2]:"00:00")+":00+07:00");
    if(isNaN(start)) return "#";
    const iso=d=>d.toISOString().replace(/[-:]/g,"").slice(0,15)+"Z";
    const dates=interval?.isoStart && interval.isoEnd
      ? interval.isoStart+"/"+interval.isoEnd
      : found?iso(start)+"/"+iso(new Date(+start+2*3600000)):
      date.replaceAll("-","")+"/"+new Date(+start+36*3600000).toISOString().slice(0,10).replaceAll("-","");
    return "https://calendar.google.com/calendar/render?"+new URLSearchParams({action:"TEMPLATE",text:name,dates,location:venue,ctz:"Asia/Ho_Chi_Minh"});
  }
  function swipe(el,open){
    let y;
    el.addEventListener("touchstart",e=>{y=e.touches.length===1&&!e.target.closest("input,textarea,select")?e.touches[0].clientY:null;},{passive:true});
    el.addEventListener("touchend",e=>{
      if(y!=null && y-e.changedTouches[0].clientY>72) open();
      y=null;
    },{passive:true});
  }
  function signatureClock(shop){
    const root=document.documentElement;
    let demo="auto";
    function refresh(){
      const {phase,today}=Folio.signatureTime(shop.weddingDay,shop.mode);
      const next=["morning","sunset","night"].includes(demo)?demo:phase;
      if(root.dataset.daylight!==next)root.dataset.daylight=next;
      root.classList.toggle("evening",next==="night");
      root.classList.toggle("weddingToday",demo==="wedding"||(demo==="auto"&&today));
    }
    refresh();
    if(shop.teaser)return;
    if(shop.sample&&!shop.inviteKey&&!shop.personal&&window!==parent){
      window.addEventListener("message",e=>{
        if(e.source!==parent||e.origin!==location.origin||e.data?.type!=="signature-time")return;
        if(!["auto","morning","sunset","night","wedding"].includes(e.data.phase))return;
        demo=e.data.phase;
        refresh();
      });
    }
    // Refresh on the minute boundary and immediately after a suspended tab returns.
    let timer;
    function schedule(){
      clearTimeout(timer);
      if(document.hidden)return;
      refresh();
      timer=setTimeout(schedule,60000-Date.now()%60000);
    }
    document.addEventListener("visibilitychange",schedule);
    window.addEventListener("pageshow",schedule);
    schedule();
    if(shop.effect==="off")return;
    for(const stage of document.querySelectorAll("#guestGateScreen,#hero")){
      const sky=document.createElement("div");
      sky.className="signatureLight";
      sky.setAttribute("aria-hidden","true");
      for(let n=0;n<30;n++){
        const point=document.createElement("i");
        point.style.cssText="left:"+(n*37%97+1)+"%;top:"+(n*23%93+2)+"%;--delay:-"+(n*.73)+"s;--period:"+(4+n%6)+"s";
        sky.append(point);
      }
      stage.append(sky);
    }
  }
  function atmosphere(shop){
    const {mode,effect,id}=shop;
    if(shop.tier?.liveWedding)signatureClock(shop);
    else{
      function theme(){
        const hour=new Date().getHours();
        document.documentElement.classList.toggle("evening",mode==="night"||(!["day","night"].includes(mode)&&(hour<6||hour>=18)));
      }
      theme();setInterval(theme,60000);
    }
    const fx=["petals","fireflies","snow","fireworks","off"].includes(effect)?effect:
      document.getElementById("petalsCanvas")?"theme":["fireflies","snow","petals","fireworks"][id%4];
    if(fx==="theme") return;
    const base=document.getElementById("petalsCanvas");
    if(base) base.hidden=true;
    if(fx==="off") return;
    const container=document.createElement("div");
    container.className="atmosphere "+fx;
    container.setAttribute("aria-hidden","true");
    const fireworks=fx==="fireworks";
    for(let i=0;i<(fireworks?72:29);i++){
      const part=document.createElement("i"),angle=i*Math.PI/12;
      const radius=44+Math.random()*92;
      const x=fireworks?[22,79,52][Math.floor(i/24)]:Math.random()*100;
      const y=fireworks?[27,54,76][Math.floor(i/24)]:Math.random()*100;
      part.style.cssText=`left:${x}%;top:${y}%;--dx:${Math.cos(angle)*radius}px;--dy:${Math.sin(angle)*radius}px;--delay:-${fireworks?Math.floor(i/24)*2:Math.random()*14}s;--speed:${8+Math.random()*9}s;--s:${.5+Math.random()}`;
      container.append(part);
    }
    document.body.append(container);
    const sync=()=>{container.hidden=window.weddingMotion?.enabled===false;};
    document.addEventListener("motionchange",e=>{container.hidden=!e.detail});
    document.addEventListener("DOMContentLoaded",sync,{once:true});
    sync();
  }
  function movie(src,title,poster,english){
    if(window.weddingMotion?.enabled===false) return;
    const box=document.createElement("div");
    box.className="introFilm";
    const film=!src&&poster instanceof Element?poster.cloneNode(true):document.createElement(src?"video":"img");
    if(src){film.playsInline=true;film.muted=true;film.autoplay=true;}
    if(film.matches("video,img"))film.src=src||poster;
    else film.hidden=false;
    const copy=document.createElement("strong");
    copy.textContent=title;
    const skip=document.createElement("button");
    skip.textContent=english?"Skip intro →":"Bỏ qua →";
    box.append(film,copy,skip);
    document.body.append(box);
    const end=()=>{
      if(!box.isConnected) return;
      document.removeEventListener("motionchange",end);
      film.pause?.();box.remove();
    };
    document.addEventListener("motionchange",end);
    skip.onclick=film.onended=end;
    setTimeout(end,src?9000:4000);
  }
  function album(){
    let pending=false;
    const update=()=>{
      pending=false;
      for(const photo of document.querySelectorAll(".gallery-item img,.eventPhotos img")){
        if(window.weddingMotion?.enabled===false){
          photo.style.translate=photo.style.scale="";
          continue;
        }
        const rect=photo.parentElement.getBoundingClientRect();
        if(rect.bottom<0||rect.top>innerHeight)continue;
        photo.style.translate="0 "+Math.round((.5-rect.top/innerHeight)*12)+"px";
        photo.style.scale="1.1";
      }
    };
    document.addEventListener("motionchange",update);
    addEventListener("scroll",()=>{if(window.weddingMotion?.enabled!==false&&!pending){pending=true;requestAnimationFrame(update);}},{passive:true});
    update();
  }
  // Only a buyer's private review can open on a particular section.
  function reviewSection(key,wedding){
    const sections=wedding?
      {hero:"#hero",letter:"#invitation",events:"#events",story:"#story",contact:"#concierge",gallery:"#gallery",film:"#film",gifts:"#gifts",reply:"#rsvp"}:
      {hero:".eventHero",letter:".eventLetter",gallery:".albumBlock",film:"#eventBody>video",reply:"#eventReply"};
    if(!Object.hasOwn(sections,key))return;
    function jump(){
      const section=document.querySelector(sections[key]);
      if(!section||section.hidden)return;
      const header=document.getElementById("siteHeader");
      const y=scrollY+section.getBoundingClientRect().top-(header?.offsetHeight||0);
      scrollTo({top:Math.max(0,y),behavior:"instant"});
    }
    const ready=()=>document.fonts.ready.then(()=>requestAnimationFrame(jump));
    if(document.readyState==="complete")ready();
    else window.addEventListener("load",ready,{once:true});
  }
  return {calendar,swipe,atmosphere,movie,album,reviewSection};
})();
document.addEventListener("DOMContentLoaded",()=>{
  const cfg=window.DEFAULT_WEDDING_CONFIG;
  if(!cfg?.shop) return;
  const {shop}=cfg;
  const by=id=>document.getElementById(id);
  const en=shop.language==="en";
  InviteScene.atmosphere(shop);
  InviteScene.album();
  const gate=by("guestGateScreen");
  InviteScene.swipe(gate,()=>{
    if(gate.classList.contains("is-hidden")) return;
    if(!gate.classList.contains("withForm")){by("skipGuest").click();return}
    const form=gate.querySelector("form");
    if(form && form.checkValidity()) form.requestSubmit();
    else {
      gate.classList.add("is-hidden");
      by("envelopeScreen").classList.remove("is-hidden");
      by("openEnvelopeBtn").click();
    }
  });
  InviteScene.swipe(by("envelopeScreen"),()=>by("openEnvelopeBtn").click());
  const tip=document.createElement("span");
  tip.className="swipeHint";tip.textContent=en?"↑ Swipe up to open":"↑ Vuốt lên để mở thiệp";
  by("skipGuest").insertAdjacentElement("afterend",tip);
  let introShown=false;
  for(const id of ["skipGuest","openEnvelopeBtn"]) by(id).addEventListener("click",()=>{
    if(!introShown&&shop.intro==="movie"){
      introShown=true;
      setTimeout(()=>InviteScene.movie(shop.film?cfg.film.videoFile:null,cfg.hero.coupleNames,cfg.hero.backgroundImage,en),weddingMotion.enabled?1850:0);
    }
  });
  for(const button of document.querySelectorAll(".add-calendar-btn")){
    const item=cfg.events.items[button.dataset.eventIndex];
    if(!item?.isoStart)continue;
    const date=item.isoStart.slice(0,8).replace(/(\d{4})(\d\d)(\d\d)/,"$1-$2-$3");
    const link=document.createElement("a");
    link.className="btn btn-outline btn-sm calendarOnline";
    link.target="_blank";link.rel="noopener noreferrer";
    link.href=InviteScene.calendar(item.title+" · "+cfg.hero.coupleNames,date,item.location,item);
    link.textContent=en?"Add to Google Calendar":"+ Lưu vào Google Calendar";
    button.after(link);
  }
  const rings=document.createElement("div");
  rings.className="goldRings";
  rings.setAttribute("aria-hidden","true");
  rings.innerHTML="<i></i><i></i>";
  document.querySelector("#gifts .gifts-grid")?.before(rings);
  for(const card of document.querySelectorAll("#gifts .gift-card")){
    if(!card.querySelector("img")&&!card.querySelector(".bank-details")) continue;
    const btn=document.createElement("button");
    btn.className="btn btn-outline btn-sm";
    const label=card.querySelector(".gift-badge")?.textContent||card.firstChild?.textContent||"";
    btn.textContent=(en?"Open gift box":"Mở hộp quà")+" · "+label;
    const box=document.createElement("div");
    box.className="giftFold";
    box.append(...card.childNodes);
    card.append(btn,box);
    box.hidden=true;
    btn.setAttribute("aria-expanded","false");
    btn.onclick=()=>{
      box.hidden=!box.hidden;
      btn.setAttribute("aria-expanded",String(!box.hidden));
      if(!box.hidden) window.weddingMotion?.burst();
    };
  }
});
