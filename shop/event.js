(()=>{
  const template=templates[+new URL(location.href).searchParams.get("design")-1];
  if(!template||template.kind==="wedding") return;
  const meta=kinds[template.kind],get=id=>document.getElementById(id);
  const fields=new URLSearchParams(location.hash==="#embedded"?parent.currentCardFields:location.hash.slice(1));
  const en=fields.get("lang")==="en", lang=(vi,english)=>en?english:vi;
  document.documentElement.lang=en?"en":"vi";
  const name=fields.get("names")||meta.example;
  const date=fields.get("date")||"2027-04-18";
  const venue=fields.get("venue")||"18:30 · Hà Nội";
  const title=lang(meta.label,meta.en);
  document.title=title+" · "+name;
  const extra=JSON.parse(fields.get("extra")||"{}")||{};
  const invite=!Folio.pages && (fields.get("edition")||"").match(/^invite-([a-zA-Z0-9_-]+)$/)?.[1];
  const owner=Folio.pages?null:fields.get("personal");
  const offer=fields.get("offer");
  template.paper.offer=offer==="legacy"?null:Number(offer)||template.price;
  const tier=Folio.packageFor(template.paper.offer);
  const palette=["ink","accent","ground"].map(k=>fields.get(k));
  if(tier.level>=1&&fields.get("customPalette")==="1"&&palette.every(c=>/^#[0-9a-f]{6}$/i.test(c))){
    template.palette=palette;
    Object.assign(template.paper,{ink:palette[0],metal:palette[1],paper:palette[2],silk:palette[2]});
  }
  const slots=(fields.get("slots")||"").split(",").filter(s=>
    (tier.video||s!=="film") && (tier.mp3||s!=="music"));
  const prefix=invite?"api/media/"+invite+"/":owner&&/^[a-zA-Z0-9_-]+$/.test(owner)?"api/personal/"+owner+"/":"";
  const has=slot=>prefix&&slots.includes(slot);
  const album=[...new Set([...String(extra.album||"").split(","),...slots])].filter(s=>/^photo\d+$/.test(s)&&has(s)).slice(0,tier.photos);
  const cover=has("cover")?prefix+"cover":"";
  const trial=fields.get("trialAudio");
  const local=extra.music==="localPreview"&&tier.mp3&&!invite&&!owner&&trial?.startsWith("blob:"+location.origin+"/");
  const unavailable=extra.music==="localPreview"&&!local||extra.music==="upload"&&!has("music");
  const music=unavailable?"off":extra.music||"piano";
  const esc=escapeText;
  const style=document.documentElement.style;
  style.setProperty("--ink",finish(template));
  style.setProperty("--ground",groundFor(template));
  style.setProperty("--accent",accentFor(template));
  const art=emblem(template);
  Folio.theme(template.paper);
  const scene=eventPainting(template);
  const defaultCopy={
    birthday:["Thêm một tuổi, thêm một điều ước. Cùng mình thổi nến, cắt bánh và dành một buổi thật vui bên nhau nhé!","One more candle, one more wish. Join me for cake and a birthday celebration!"],
    baby:["Một năm đầu đời đầy những lần đầu tiên. Mời cả nhà đến mừng sinh nhật đầu tiên của bé cùng gia đình mình nhé.","A year of firsts! Join our family as we celebrate this little one’s first birthday."],
    opening:["Cánh cửa đã sẵn sàng mở. Trân trọng mời bạn ghé thăm không gian mới và cùng chúng tôi đón ngày khai trương.","Our doors are opening! Come explore our new space and celebrate the very first day with us."],
    graduate:["Sau bao mùa thi, ngày đội mũ tốt nghiệp cũng đã đến. Mời bạn tới chung vui và cùng mình chụp một tấm ảnh kỷ niệm.","It’s time to toss the cap! Please join me for my graduation and a photo together."],
    gala:["Cùng gặp lại nhau vào những ngày cuối năm, nhìn lại chặng đường đã qua và nâng ly đón những khởi đầu mới.","Let’s raise a glass to a year of shared moments and the start of a new chapter."],
    anniversary:["Mỗi mùa đi qua đều để lại một kỷ niệm đẹp. Mời bạn đến chung vui, cùng nhắc lại những câu chuyện chúng mình trân quý.","Every season has brought its own memories. Join us to celebrate the moments we treasure."]
  };
  const links=`<a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(venue)}" target="_blank" rel="noopener noreferrer">${lang("Chỉ đường","Directions")} ↗</a>
    <a href="${esc(InviteScene.calendar(title+" · "+name,date,venue))}" target="_blank" rel="noopener noreferrer">+ Google Calendar</a>`;
  const day=new Date(date+"T12:00:00+07:00").toLocaleDateString(en?"en-GB":"vi-VN",{dateStyle:"full",timeZone:"Asia/Ho_Chi_Minh"});
  const dateLine=formatCardDate(date);
  const phone=String(extra.contactPhone||"").replace(/[^+0-9]/g,"");
  const body=document.body;
  body.classList.add("motif"+template.motif,"party-"+template.kind);
  body.dataset.opening=openingModes.includes(fields.get("opening"))?fields.get("opening"):template.openingMode;
  function effectSettings(options){
    body.dataset.photoFx=Object.hasOwn(photoFx,options.photoFx)?options.photoFx:defaultPhotoFx(template);
    body.dataset.tone=Object.hasOwn(photoTones,options.tone)?options.tone:"natural";
  }
  effectSettings(extra);
  const flakes='<span class="foilStars" aria-hidden="true"><i>✧</i><i>✦</i><i>✧</i><i>✦</i></span>';
  const mainPhoto=()=>`<span class="portrait">${scene}<img class="partyPhoto" hidden alt="${esc(name)}"></span>`;
  get("occasion").innerHTML=`<div id="paperGate">
    <button class="paperCard" id="seal" type="button">
      <span class="atelierSheet">${Folio.design(template.paper,{name,title,date:dateLine,live:true})}</span>
      <span class="atelierButtons">
        <span class="sealBadge" aria-hidden="true">HN</span>
        <span class="breakSeal">${lang("Mở thiệp mời","Open invitation")} ↑</span>
        <span class="upHint"></span>
      </span>
    </button></div>
    <article id="eventBody" hidden>
      <section class="eventHero">
        <div class="eventFrame">
          ${art}<small>${esc(title)}</small><h1>${esc(name)}</h1>
          <p>${esc(day)}</p>
          <a class="rsvpJump" href="#eventReply">${lang("Xác nhận tham dự","RSVP")} ↓</a>
        </div>
        <button class="heroPortrait" id="heroPhoto" type="button" disabled aria-label="${lang("Phóng to ảnh","Enlarge photo")}">${mainPhoto()}${flakes}</button>
      </section>
      <section class="eventLetter"><small>${lang("Trân trọng kính mời","You are invited")}</small>
        <h2>${esc(lang(meta.cue,meta.en))}</h2>
        <p>${esc(extra.customNote||lang(...defaultCopy[template.kind]))}</p>
        <div class="when"><strong>${esc(day)}</strong><p>${esc(venue)}</p></div>
        <div id="countdown" hidden></div>
        <div class="eventLinks">${links}</div>
        ${phone?`<p><a href="tel:${phone}">${lang("Liên hệ","Contact")} · ${esc(extra.contactPhone)}</a></p>`:""}
      </section>
      ${has("film")?`<video controls playsinline preload="metadata" src="${prefix}film"></video>`:""}
      ${album.length?`<section class="albumBlock"><small>${esc(title)} &nbsp; / &nbsp; ${album.length}</small><h2>${lang("Những khoảnh khắc","Our moments")}</h2><div class="eventPhotos">
        ${album.map((slot,i)=>`<button type="button" data-pic="${i}" aria-label="${lang("Xem ảnh","View photo")} ${i+1}"><img src="${prefix+slot}" loading="lazy" alt=""></button>`).join("")}
      </div></section>`:""}
      <dialog id="photoViewer" aria-label="${lang("Xem ảnh","View photo")}">
        <button type="button" id="exitPhoto" aria-label="${lang("Đóng","Close")}">×</button>
        <img id="fullPhoto" alt=""><div>
        <button id="previousPhoto" type="button" aria-label="${lang("Ảnh trước","Previous")}">←</button>
        <span id="photoCount" aria-live="polite"></span>
        <button id="nextPhoto" type="button" aria-label="${lang("Ảnh sau","Next")}">→</button></div>
      </dialog>
      <form id="eventReply"><h2>${lang("Bạn sẽ đến chứ?","Will you join us?")}</h2>
        <label>${lang("Họ tên","Your name")}<input name="name" required maxlength="80"></label>
        <label>${lang("Điện thoại","Phone")}<input name="phone" type="tel" maxlength="30"></label>
        <label>${lang("Số người dự","Number attending")}<select name="guests">
          ${Array.from({length:20},(_,i)=>`<option value="${i+1}">${i+1}</option>`).join("")}
          <option value="0">${lang("Xin phép vắng mặt","Unable to attend")}</option></select></label>
        <label>${lang("Lời chúc công khai","Public message")}<textarea maxlength="500" name="wish"></textarea></label>
        <button>${invite?lang("Gửi xác nhận","Send RSVP"):lang("Thử gửi phản hồi","Preview response")}</button>
        <p id="responseNote" role="status"></p>
      </form>
      <div id="greetings"></div>
      <footer>HN &nbsp; · &nbsp; Hải Nguyễn</footer>
      <button type="button" id="eventSound" ${music==="off"?"hidden":""} aria-label="${lang("Bật hoặc tắt nhạc","Toggle music")}">♫</button>
    </article>
    <button type="button" id="motionToggle" aria-label="${lang("Hiệu ứng","Motion")}">✧<span></span></button>
    <button type="button" id="playOpening" hidden></button>`;
  // Small ornaments move only in the margins of the opening and first spread.
  if(!["off","petals","snow","fireflies","fireworks"].includes(extra.effect)){
    const drawing={
      birthday:'<ellipse cx="20" cy="15" rx="13" ry="15"/><path d="M20 29l-3 5h6Z"/><path d="M20 34c12 6-9 11 2 19" fill="none" stroke="currentColor"/><path d="M12 15q0-7 5-9" fill="none" stroke="#fff9" stroke-width="3"/>',
      baby:'<path d="M19 2a16 16 0 1 0 17 24Q10 31 19 2"/><path d="M30 1l2 7 7 2-7 2-2 7-2-7-7-2 7-2Z"/>',
      opening:'<path d="M6 7Q42 0 19 22T27 49L15 39Q-2 34 16 17T6 7"/><path d="M8 31L34 18 28 26Z" fill="var(--ink)"/>',
      graduate:'<path d="M1 10L39 2 24 35 16 23 10 30 9 18Z"/><path d="M9 18L39 2 16 23 10 30Z" fill="var(--ink)"/>',
      gala:'<path d="M20 0Q21 19 39 21Q21 23 20 42Q18 23 1 21Q18 19 20 0"/><path d="M34 30l1.5 6 5 1-5 1-1.5 6-1-6-6-1 6-1Z"/>',
      anniversary:'<path d="M20 35C-27 8 15-12 20 11 25-12 67 8 20 35Z"/>'
    }[template.kind];
    for(const stage of document.querySelectorAll("#paperGate,.eventHero")){
      const trim=document.createElement("div");
      trim.className="paperTrim";
      trim.setAttribute("aria-hidden","true");
      trim.innerHTML=Array.from({length:6},(_,i)=>`<svg viewBox="0 0 40 55" style="--i:${i}">${drawing}</svg>`).join("");
      stage.prepend(trim);
    }
  }
  const photos=album.map(s=>prefix+s);
  let heroSource="";
  let buildReel;
  function setCover(src){
    heroSource=src||photos[0]||"";
    for(const img of document.querySelectorAll(".partyPhoto")){
      const backdrop=img.previousElementSibling;
      if(!heroSource){
        img.removeAttribute("src");img.hidden=true;backdrop.hidden=false;continue;
      }
      img.onload=()=>{img.hidden=false;backdrop.hidden=true;};
      img.onerror=()=>{img.hidden=true;backdrop.hidden=false;};
      img.src=heroSource;
    }
    get("heroPhoto").disabled=!heroSource;
    document.dispatchEvent(new Event("coverchange"));
    if(openedForReel)buildReel?.();
  }
  let openedForReel=false;
  setCover(cover);
  let reel;
  buildReel=()=>{
    if(!tier.chapters)return;
    const art=Folio.storyArt(template.paper);
    const list=[...new Set([heroSource,...photos].filter(Boolean))];
    const sources=list.length>1?list:list.length?[list[0],art[1],art[2]]:art;
    if(reel){reel.updatePhotos(sources);return}
    const cuts=["instant","orbit","silk","press","cinema","garden"];
    const before=document.querySelector(".albumBlock")||get("eventReply");
    reel=InviteEditions.chapters(before,sources,[title,name,dateLine],cuts[template.paper.sequence],has("film")?prefix+"film":null);
    InviteEditions.celebrate(template.kind,reel,reel);
  };
  let position=0,viewerPhotos=[];
  const viewer=get("photoViewer");
  function slide(index){
    const direction=index<position?-1:1;
    position=(index+viewerPhotos.length)%viewerPhotos.length;
    const photo=get("fullPhoto");
    photo.src=viewerPhotos[position];
    if(viewer.open){
      for(const a of photo.getAnimations())a.cancel();
      animate(photo,[{opacity:.12,transform:"translateX("+direction*20+"%) scale(.9)"},{opacity:1,transform:"none"}],520);
    }
    get("photoCount").textContent=(position+1)+" / "+viewerPhotos.length;
    get("previousPhoto").hidden=get("nextPhoto").hidden=viewerPhotos.length<2;
  }
  function viewPhoto(url){
    viewerPhotos=[...new Set([heroSource,...photos].filter(Boolean))];
    if(!viewerPhotos.length)return;
    slide(viewerPhotos.indexOf(url));
    viewer.showModal();
  }
  if(tier.album&&!tier.legacy&&photos.length){
    const grid=document.querySelector(".eventPhotos");
    grid.id="galleryGrid";
    grid.closest(".albumBlock").id="gallery";
    for(const child of grid.children)child.classList.add("gallery-item");
    const images=photos.map(src=>({src}));
    const enlarge=index=>viewPhoto(photos[index]);
    Atelier.signatureSpread(grid,images,enlarge,day);
    Atelier.renderPrintAlbum(grid,images,enlarge);
    const closing=new Image();
    closing.className="closingPortrait";
    closing.alt="";
    closing.src=photos.at(-1);
    closing.loading="lazy";
    get("eventBody").append(closing);
  }
  get("heroPhoto").onclick=()=>viewPhoto(heroSource);
  document.querySelectorAll("[data-pic]").forEach(btn=>btn.onclick=()=>viewPhoto(photos[+btn.dataset.pic]));
  get("exitPhoto").onclick=()=>viewer.close();
  get("previousPhoto").onclick=()=>slide(position-1);
  get("nextPhoto").onclick=()=>slide(position+1);
  viewer.onkeydown=e=>{
    if(e.key==="ArrowRight")slide(position+1);
    if(e.key==="ArrowLeft")slide(position-1);
  };
  let start;
  viewer.ontouchstart=e=>{start=e.touches[0].clientX;};
  viewer.ontouchend=e=>{
    const dx=e.changedTouches[0].clientX-start;
    if(Math.abs(dx)>55)slide(position-Math.sign(dx));
  };
  let moving=false, opening=false, observer, replayPending=false;
  const clock=venue.match(/\b([01]?\d|2[0-3])\s*[:h]\s*([0-5]\d)\b/i);
  if(clock){
    const end=Date.parse(date+"T"+clock[1].padStart(2,"0")+":"+clock[2]+":00+07:00");
    const labels=lang(["Ngày","Giờ","Phút","Giây"],["Days","Hours","Min","Sec"]);
    const countdown=get("countdown");
    countdown.innerHTML=labels.map(label=>`<span><b></b>${label}</span>`).join("");
    const digits=countdown.querySelectorAll("b");
    function tick(){
      const delta=Math.floor((end-Date.now())/1000);
      if(!(delta>0)){countdown.hidden=true;return;}
      countdown.hidden=false;
      const values=[Math.floor(delta/86400),Math.floor(delta/3600)%24,Math.floor(delta/60)%60,delta%60];
      digits.forEach((digit,i)=>{
        const value=String(values[i]).padStart(2,"0");
        if(digit.textContent===value)return;
        digit.textContent=value;
        if(moving&&opened&&!opening)animate(digit,[{transform:"perspective(300px) rotateX(-80deg)",opacity:.3},{transform:"none",opacity:1}],450);
      });
      setTimeout(tick,1000);
    }
    tick();
  }
  document.querySelector(".rsvpJump").onclick=e=>{
    e.preventDefault();get("eventReply").scrollIntoView({behavior:moving?"smooth":"instant"});
  };
  const audio=local?new Audio(trial):music==="upload"?new Audio(prefix+"music"):null;
  if(audio){audio.loop=true;InviteEditions.followAudio(audio);}
  let playing=false,opened=false;
  function toggle(){
    if(music==="off") return;
    playing=!playing;
    get("eventSound").setAttribute("aria-pressed",String(playing));
    if(audio){
      if(playing) audio.play().catch(()=>{playing=false;get("eventSound").setAttribute("aria-pressed","false");});
      else audio.pause();
    } else if(playing) weddingPlayer.start(music);
    else weddingPlayer.stop();
  }
  const gate=get("paperGate"), seal=get("seal"), content=get("eventBody");
  if(tier.level>=3&&extra.flow==="photo-first"&&content.querySelector(".albumBlock")){
    content.querySelector(".eventLetter").before(content.querySelector(".albumBlock"));
  }
  if(tier.level>=2&&extra.font){
    const families={calligraphy:"'Great Vibes',cursive",editorial:"Georgia,serif",magazine:"'Playfair Display',serif","clean-modern":"system-ui,sans-serif","classic-serif":"Wedding,serif"};
    if(Object.hasOwn(families,extra.font))document.querySelectorAll("h1,h2,.eventHero strong").forEach(el=>el.style.fontFamily=families[extra.font]);
  }
  const motion=get("motionToggle"), replay=get("playOpening");
  const preview=fields.get("edition")==="preview" || fields.get("edition")==="review";
  const ease="cubic-bezier(.22,.76,.2,1)";
  const running=new Set();
  function animate(node,frames,duration,delay=0,options={}){
    if(!moving || !node?.animate) return;
    const a=node.animate(frames,{duration,delay,easing:ease,fill:"backwards",...options});
    running.add(a);
    a.finished.then(()=>running.delete(a),()=>running.delete(a));
    return a;
  }
  function updateControls(){
    gate.querySelector(".breakSeal").textContent=moving?lang(...Folio.openingAction(body.dataset.opening))+" ↑":lang("Mở thiệp mời","Open invitation");
    gate.querySelector(".upHint").textContent=moving?lang("Hoặc vuốt lên để mở ↑","Or swipe up to open ↑"):lang("Đang tắt chuyển động","Motion is off");
    motion.querySelector("span").textContent=moving?"":lang("Bật hiệu ứng","Enable motion");
    replay.hidden=!preview || opening || (!opened && moving);
    replay.textContent=opened?lang("↻  Xem lại chuyển cảnh","↻  Replay opening"):lang("▷  Xem chuyển cảnh","▷  Play opening");
  }
  function setMotion(enabled){
    moving=enabled;
    if(!moving){
      replayPending=false;
      for(const a of running)a.cancel();
      observer?.disconnect();
    }else if(opened&&!opening) revealSections();
    updateControls();
  }
  function revealSections(){
    if(!moving||!window.IntersectionObserver)return;
    observer?.disconnect();
    observer=new IntersectionObserver(entries=>{
      let order=0;
      for(const entry of entries){
        if(!entry.isIntersecting)continue;
        const node=entry.target;
        observer.unobserve(node);
        if(!moving||node.contains(document.activeElement))continue;
        const photo=node.hasAttribute("data-pic");
        const side=(order+template.motif)%2?1:-1;
        const poses=[
          "translateY(52px) scale(.96)",
          "translateX("+side*45+"px) rotate("+side*3+"deg)",
          "perspective(780px) rotateX(-28deg) translateY(40px)",
          "translateY(30px) scale(.8)",
          "translateY(45px) rotate("+side*5+"deg)"
        ];
        const pose=node.matches(".eventLetter>*,#eventReply label")?"translateY(22px)":poses[photo?1:template.motif];
        animate(node,[{opacity:0,transform:pose},{opacity:1,transform:"none"}],850,Math.min(order++,4)*90);
      }
    },{rootMargin:"0px 0px -4% 0px"});
    content.querySelectorAll(".occasionMoment,.eventLetter,.eventLetter>*:not([hidden]),.albumBlock h2,[data-pic],video,#eventReply,#eventReply label,#greetings blockquote").forEach(node=>observer.observe(node));
  }

  // Each panel clips the same card at its current scroll position.
  function splitCard(mode){
    const rect=seal.getBoundingClientRect();
    const count=mode==="fold"?3:2;
    gate.classList.add("split");
    for(let i=0;i<count;i++){
      const panel=document.createElement("div"), copy=seal.cloneNode(true);
      panel.className="gatePanel";
      panel.inert=true;
      copy.removeAttribute("id");
      Object.assign(copy.style,{left:rect.left+"px",top:rect.top+"px",width:rect.width+"px",height:rect.height+"px"});
      panel.append(copy);
      gate.append(panel);
      const side=i?1:-1;
      const a=i*100/count,b=(count-1-i)*100/count;
      panel.style.clipPath=mode==="fold"?"inset("+a+"% 0 "+b+"% 0)":"inset(0 "+b+"% 0 "+a+"%)";
      panel.style.transformOrigin=mode==="fold"?"50% "+a+"%":(i?"100% 50%":"0 50%");
      const paths={
        doors:"rotateY("+(-side*91)+"deg)",
        curtain:"translateX("+side*26+"%) scaleX(.01) skewY("+side*8+"deg)",
        fold:"rotateX(-95deg)"
      };
      animate(panel,[{transform:"none",opacity:1},{opacity:1,offset:.68},{transform:paths[mode],opacity:0}],
        mode==="fold"?820:1320,mode==="fold"?(2-i)*225:45,{fill:"both",easing:"cubic-bezier(.56,.08,.18,1)"});
    }
    gate.scrollTop=0;
  }
  function bloom(){
    // Petals separate from the central cutout as the invitation comes into view.
    for(let i=0;i<12;i++){
      const petal=document.createElement("i");
      petal.className="bloomPetal";
      gate.append(petal);
      const angle="rotate("+i*30+"deg) ";
      animate(petal,[{transform:angle+"scale(.04)"},{transform:angle+"scale(1)",offset:.39},
        {transform:angle+"translateY(-78vmax) rotate(38deg)",opacity:0}],1360,0,{fill:"both",easing:"ease-in-out"});
    }
    gate.classList.add("blossom");
    animate(gate,[{"--aperture":"0%"},{"--aperture":"105%"}],1000,380,{fill:"both",easing:"ease-in-out"});
    animate(gate,[{opacity:1},{opacity:0}],370,1020,{fill:"both"});
  }
  function envelope(){
    const pocket=document.createElement("div");
    pocket.className="paperPocket";
    gate.append(pocket);
    animate(pocket,[{transform:"translateY(100%)"},{transform:"translateY(0)",offset:.32},
      {transform:"translateY(0)",offset:.53},{transform:"translateY(105%)"}],1360,0,{fill:"both",easing:"ease-in-out"});
    animate(seal,[{transform:"none"},{transform:"translateY(9%) scale(.88)",offset:.36},
      {transform:"translateY(-115vh) rotate(-8deg)"}],1260,0,{fill:"both",easing:"ease-in-out"});
    animate(gate,[{opacity:1},{opacity:0}],500,870,{fill:"both"});
  }
  function heroEntrance(){
    if(!moving)return;
    const starts=[
      "translateY(18%) rotate(-8deg) scale(.73)",
      "translateX(-22%) rotate(-10deg)",
      "perspective(1000px) rotateY(65deg)",
      "scale(1.28)",
      "translateY(20%) scale(.78)"
    ];
    animate(get("heroPhoto"),[{opacity:.1,transform:starts[template.motif]},{opacity:1,transform:"none"}],1250,420);
    content.querySelectorAll(".eventFrame>*").forEach((node,i)=>{
      animate(node,[{opacity:0,translate:"0 42px"},{opacity:1,translate:"0 0"}],820,680+i*145);
    });
  }
  function resetGate(){
    gate.querySelectorAll(".gatePanel,.bloomPetal,.paperPocket,.lensScene,.paperOpening").forEach(node=>node.remove());
    gate.classList.remove("split","blossom");
    // Completed fill animations must not mask a subsequent opening of another type.
    for(const a of gate.getAnimations({subtree:true}))if(!a.animationName)a.cancel();
  }
  async function open(demo=false){
    if(opening){
      if(demo)replayPending=true;
      return;
    }
    if(opened&&!demo)return;
    const wasOpen=opened;
    opening=true;
    if(demo&&!moving)window.weddingMotion?.playPreview();
    if(viewer.open)viewer.close();
    if(wasOpen){
      document.querySelector(".introFilm button")?.click();
      observer?.disconnect();
      for(const a of running)a.cancel();
      gate.hidden=false;
    }
    if(!openedForReel){buildReel();openedForReel=true;}
    content.hidden=false;
    gate.inert=true;
    body.classList.add("openingCard");
    scrollTo({top:0,behavior:"instant"});
    updateControls();
    try{
      if(!demo)toggle();
      if(moving&&body.dataset.opening==="envelope")InviteEditions.scatter(gate.querySelector(".sealBadge"));
      if(moving&&gate.animate){
        if(wasOpen){
          await animate(gate,[{opacity:0},{opacity:1}],320).finished.catch(()=>{});
        }
        if(moving){
          const mode=body.dataset.opening;
          if(InviteEditions.paperOpening(gate,mode,template.paper,album.map(slot=>prefix+slot))){
            animate(gate,[{opacity:1},{opacity:0}],330,1520,{fill:"both"});
          }else if(mode==="camera"||mode==="book"){
            InviteEditions.lens(gate,mode,heroSource||gate.querySelector(".eventPainting"),name);
            animate(gate,[{opacity:1},{opacity:0}],480,1300,{fill:"both"});
          }else if(mode==="bloom")bloom();
          else if(mode==="envelope")envelope();
          else splitCard(mode);
          heroEntrance();
          const transitions=[...running].filter(a=>gate.contains(a.effect.target));
          await Promise.allSettled(transitions.map(a=>a.finished));
        }
      }
    }finally{
      gate.hidden=true;
      resetGate();
      body.classList.remove("openingCard");
      opening=false;
      opened=true;
      updateControls();
      if(moving)window.weddingMotion?.burst(innerWidth/2,innerHeight*.37,65);
      if(!demo&&tier.intro&&extra.intro==="movie") InviteScene.movie(has("film")?prefix+"film":null,name,heroSource||document.querySelector("#heroPhoto .eventPainting"),en);
      if(replayPending&&moving){
        replayPending=false;
        open(true);
      }else revealSections();
    }
  }
  seal.onclick=()=>open();
  InviteEditions.dragHandle(gate.querySelector(".sealBadge"),()=>open());
  replay.onclick=()=>open(true);
  get("eventSound").onclick=toggle;
  get("eventSound").setAttribute("aria-pressed","false");
  InviteScene.swipe(gate,()=>open());
  window.eventMotion={preview,effectIndex:template.effectIndex,ink:finish(template),accent:accentFor(template),onChange:setMotion};
  InviteScene.atmosphere({...extra,id:template.id});
  updateControls();
  function greet(r){
    if(!r.wish) return;
    const card=document.createElement("blockquote");
    card.textContent=r.name+" · "+r.wish;
    get("greetings").prepend(card);
  }
  addEventListener("message",e=>{
    if(e.origin!==location.origin||e.source!==parent) return;
    const d=e.data;
    if(d?.type==="nep-wishes") d.wishes.slice().reverse().forEach(greet);
    if(d?.type==="nep-set-opening"&&openingModes.includes(d.opening)){
      body.dataset.opening=d.opening;
      updateControls();
      if(preview&&moving)open(true);
    }
    if(d?.type==="nep-custom-photo"&&typeof d.dataUrl==="string"&&(!d.dataUrl||d.dataUrl.startsWith("data:image/"))){
      setCover(d.dataUrl);
    }
    if(d?.type==="photo-settings") effectSettings(d);
  });
  Atelier.setup({guest:fields.get("guest"),note:fields.get("note"),id:template.id,language:en?"en":"vi",effect:extra.effect,teaser:fields.get("edition")==="teaser",
    letterPhotos:photos,letterDate:dateLine,letterCover:()=>heroSource},get("eventReply"));
  Atelier.dateCard(document.querySelector(".eventLetter .when"),template.paper,date,en);
  const samplePart=fields.get("edition")==="preview"&&!owner&&fields.get("sampleSection");
  const previewPart=owner&&fields.get("edition")==="review"?fields.get("reviewSection"):samplePart;
  if(!invite&&["hero","letter","gallery","film","reply"].includes(previewPart)){
    if(!openedForReel){buildReel();openedForReel=true}
    gate.hidden=true;
    gate.inert=true;
    content.hidden=false;
    opened=true;
    updateControls();
    revealSections();
    InviteScene.reviewSection(previewPart,false);
  }
  get("eventReply").onsubmit=async e=>{
    e.preventDefault();
    const form=e.target, fields=Object.fromEntries(new FormData(form)),button=form.querySelector("button:not([type])");
    if(!fields.name.trim()||button.disabled)return;
    if(!Atelier.ready(form,fields.wish.trim()))return;
    fields.picture=form.wishPicture;
    fields.guests=Number(fields.guests);
    fields.attendance=fields.guests?"Sẽ đến chung vui":"Rất tiếc bận mất rồi";
    fields.side="Bạn chung";
    button.disabled=true;
    try {
      if(invite){
        const res=await fetch("api/rsvp/"+invite,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(fields)});
        if(!res.ok){get("responseNote").textContent=(await res.json()).error;return}
      }
      greet(fields);
      get("responseNote").textContent=invite?lang("Cảm ơn bạn đã phản hồi!","Thank you for replying!"):lang("Đây là bản thử, phản hồi chưa gửi.","Preview only. Your reply was not sent.");
      form.reset();
    } catch {get("responseNote").textContent=lang("Chưa gửi được. Thử lại sau.","Unable to send. Try again later.");}
    finally {button.disabled=false;}
  };
})();
