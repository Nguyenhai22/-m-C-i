// Shared interactive details for wedding and celebration invitations.
window.Atelier=(()=>{
  const $=s=>document.querySelector(s);
  const moving=()=>window.weddingMotion?.enabled;
  function add(parent,tag,cls,text){
    const el=document.createElement(tag);
    el.className=cls;
    if(text)el.textContent=text;
    parent.append(el);
    return el;
  }
  function pictureInput(form,en){
    const wrap=document.createElement("div");
    wrap.className="wishPicture";
    form.querySelector('button[type="submit"],button:not([type])').before(wrap);
    const label=add(wrap,"label","",en?"Add a private photo for the host":"Ảnh kèm lời chúc · chỉ chủ thiệp xem");
    const input=add(label,"input","");
    input.type="file";input.accept="image/jpeg,image/png,image/webp";
    const shot=add(wrap,"img","");shot.alt="";shot.hidden=true;
    const remove=add(wrap,"button","",en?"Remove photo":"Bỏ ảnh");
    remove.type="button";remove.hidden=true;
    const message=add(wrap,"span","pictureNote");message.setAttribute("role","status");
    let version=0;
    function reset(){
      version++;form.wishPicture=null;form.processing=false;
      message.textContent=input.value="";shot.removeAttribute("src");
      remove.hidden=shot.hidden=true;
    }
    form.addEventListener("reset",reset);remove.onclick=reset;
    input.onchange=async()=>{
      const file=input.files[0];
      if(!file){reset();return}
      const id=++version;
      remove.hidden=false;shot.hidden=true;
      form.processing=true;form.wishPicture=null;
      message.textContent=en?"Preparing photo…":"Đang nén ảnh…";
      try{
        if(file.size>16*1024*1024||!["image/jpeg","image/png","image/webp"].includes(file.type))throw Error();
        const img=await createImageBitmap(file);
        const canvas=document.createElement("canvas");
        const factor=Math.min(1,880/Math.max(img.width,img.height));
        canvas.width=Math.max(1,Math.round(img.width*factor));
        canvas.height=Math.max(1,Math.round(img.height*factor));
        const ctx=canvas.getContext("2d");
        ctx.fillStyle="#fff4e5";ctx.fillRect(0,0,canvas.width,canvas.height);
        ctx.drawImage(img,0,0,canvas.width,canvas.height);
        img.close();
        if(id!==version)return;
        let data;
        for(const quality of [.83,.68,.5,.35]){
          data=canvas.toDataURL("image/jpeg",quality);
          if(data.length<380000)break;
        }
        if(data.length>=380000)throw Error();
        form.wishPicture=data.split(",")[1];
        shot.src=data;shot.hidden=false;message.textContent="";
      }catch{
        if(id!==version)return;
        message.textContent=en?"Choose a JPG, PNG or WebP up to 16 MB.":"Chọn lại ảnh JPG, PNG hoặc WebP tối đa 16 MB.";
      }finally{if(id===version)form.processing=false}
    };
  }
  function ready(form,wish){
    const en=document.documentElement.lang==="en";
    if(form.processing||form.querySelector('.wishPicture input')?.files.length&&!form.wishPicture)return false;
    if(form.wishPicture&&!wish){
      form.querySelector(".pictureNote").textContent=en?"Include a message with your photo.":"Nhập lời chúc để gửi cùng ảnh.";
      form.querySelector("textarea").focus();return false;
    }
    return true;
  }
  function burst(x,y,hearts=false){
    if(!moving())return;
    const fx=add(document.body,"div","touchBloom");
    fx.setAttribute("aria-hidden","true");
    fx.style.left=x+"px";fx.style.top=y+"px";
    for(let i=0;i<12;i++){
      const item=add(fx,"i",hearts?"heartFlight":"petalFlight",hearts?"♥":"");
      const a=i*30,d=26+Math.random()*30;
      const from=hearts?"scale(.2)":"rotate("+a+"deg) scale(.01)";
      const to=hearts?"translate("+((Math.random()-.5)*180)+"px,"+(-70-Math.random()*210)+"px) rotate("+(a/4-45)+"deg)":
        "rotate("+a+"deg) translateY(-"+d+"px)";
      item.animate([{transform:from,opacity:0},{opacity:1,offset:.25},{transform:to,opacity:0}],{duration:hearts?1650:1050,delay:i*26,fill:"both",easing:"ease-out"});
    }
    setTimeout(()=>fx.remove(),2100);
  }
  function depth(shop,gate,hero,en){
    if(shop.effect==="off"||document.documentElement.dataset.tier==="0")return;
    const p=Folio.plan(shop.id);
    const scene=p.printedScene??shop.id%10;
    const mode=["gold","water","sun","sun","petal","water","water","cloud","cloud","gold"][scene];
    const layers=[];
    for(const host of [gate.querySelector(".folio"),hero]){
      const layer=add(host,"div","sceneDepth "+mode);
      layers.push(layer);
      layer.setAttribute("aria-hidden","true");
      for(let i=0;i<8;i++){
        const light=add(layer,"i","");
        light.style.setProperty("--i",i);
        light.style.left=(i*41+13)%97+"%";
        light.style.top=(i*29+6)%98+"%";
      }
      for(const type of ["mist","rays","waves"])add(layer,"span",type);
    }
    let last=0,prev=null;
    const lean=(x,y)=>{
      if(!moving()||!Number.isFinite(x+y))return;
      for(const layer of layers){
        layer.style.setProperty("--dx",Math.max(-25,Math.min(25,x))+"px");
        layer.style.setProperty("--dy",Math.max(-22,Math.min(22,y))+"px");
      }
    };
    const tilt=e=>{
      if(e.gamma==null||e.beta==null)return;
      if(prev===null)prev=e.beta;
      lean(e.gamma,e.beta-prev);
    };
    if(window.DeviceOrientationEvent&&matchMedia("(pointer:coarse)").matches&&isSecureContext){
      const button=add(gate,"button","tiltScene",en?"Tilt effect":"Nghiêng 3D");
      button.type="button";
      button.onclick=async()=>{
        try{
          if(DeviceOrientationEvent.requestPermission&&await DeviceOrientationEvent.requestPermission()!=="granted")throw Error();
          window.addEventListener("deviceorientation",tilt);
          button.remove();
        }catch{button.textContent=en?"Swipe instead":"Vuốt để tạo hiệu ứng"}
      };
    }
    document.addEventListener("pointermove",e=>{
      if(performance.now()-last<45)return;
      last=performance.now();
      lean((e.clientX/innerWidth-.5)*48,(e.clientY/innerHeight-.5)*36);
    },{passive:true});
    document.addEventListener("touchmove",e=>{
      const touch=e.touches[0];if(!touch)return;
      lean((touch.clientX/innerWidth-.5)*64,(touch.clientY/innerHeight-.5)*50);
    },{passive:true});
    let touched=-500;
    document.addEventListener("pointerdown",e=>{
      if(e.timeStamp-touched<320||!e.target.closest(".folio,.eventHero,#hero")||e.target.closest("button:not(#seal),a"))return;
      touched=e.timeStamp;
      burst(e.clientX,e.clientY);
    });
  }
  function ceremony(shop,cfg){
    if(!moving())return;
    const mode=shop.opening;
    const host=$("#envelopeScreen");
    if(!["doors","curtain","book","envelope","bloom"].includes(mode))return;
    host.querySelector(".ceremony")?.remove();
    const layer=add(host,"div","ceremony show-"+mode);
    layer.setAttribute("aria-hidden","true");
    const p=Folio.plan(shop.id);
    function mountCover(target){
      if(p.painted&&!shop.customPhoto){
        target.innerHTML=Folio.painting(p);
        return;
      }
      const portrait=add(target,"img","ceremonyPortrait");
      portrait.alt="";
      portrait.src=$("#coverPhoto").src||cfg.hero.backgroundImage;
    }
    if(mode==="doors"||mode==="curtain"||mode==="book"){
      const stage=add(layer,"div","sceneStage");
      mountCover(stage);
      for(const side of ["left","right"]){
        const leaf=add(stage,"div","wing "+side);
        if(mode==="book"){
          if(side==="left")mountCover(leaf);
          else add(leaf,"strong","",cfg.hero.coupleNames);
        }else if(mode==="doors"){
          add(leaf,"span","doorRose","❖");
          add(leaf,"i","doorPull");
        }
      }
      if(mode==="curtain")add(stage,"div","curtainSpotlight");
      if(mode==="doors")add(stage,"div","doorGlow");
    }else if(mode==="bloom"){
      const center=add(layer,"div","bloomCenter");
      for(let i=0;i<14;i++)add(center,"i","").style.setProperty("--n",i);
      burst(innerWidth/2,innerHeight/2);
    }else{
      const env=add(layer,"div","letter3D");
      add(env,"div","envLiner");
      add(env,"div","flap");
      const card=add(env,"div","insert");
      add(card,"strong","",cfg.hero.coupleNames);
      add(card,"span","",cfg.envelope.dateText);
      add(env,"div","pocket");
      const seal=add(env,"i","sealGold","HN");
      for(let i=0;i<30;i++)add(seal,"b","").style.setProperty("--n",i);
    }
  }
  function finishPortrait(picture,paper){
    if(!picture)return;
    const level=Number(document.documentElement.dataset.tier);
    if(!level)return;
    const trim=add(picture,"span","portraitTrim");
    trim.setAttribute("aria-hidden","true");
    if(level===2||level===5){
      const pin=add(trim,"span","portraitPin");
      pin.innerHTML=Folio.insignia(paper);
    }
    if(level===4||level===5||document.documentElement.dataset.surface==="garden"){
      const stem=`<path d="M2 158 Q8 48 179 6 M8 147 Q24 79 77 60" stroke="currentColor" stroke-width="1.2" fill="none"/>`;
      const leaves=[[8,127,-66],[16,108,-105],[29,88,-52],[43,72,-88],[59,59,-31],[78,46,-73],[99,34,-23],[119,24,-56],[140,16,-8],[55,72,12],[21,117,2]];
      const twig=stem+leaves.map(([x,y,angle],i)=>`<g transform="translate(${x} ${y}) rotate(${angle})">
        <path d="M0 0Q10 -13 34 -2Q22 9 0 0Z" fill="currentColor" opacity="${i%2?.88:.58}"/>
        <path d="M0 0Q13 -3 29 -2" stroke="#785529" stroke-width=".6" fill="none"/>
      </g>`).join("")+`<circle cx="50" cy="48" r="4"/><circle cx="34" cy="56" r="2.5"/><circle cx="70" cy="82" r="3"/>`;
      for(const side of ["left","right"]){
        add(trim,"span","giltLeaf "+side).innerHTML=`<svg viewBox="0 0 185 165" fill="currentColor">${twig}</svg>`;
      }
    }
    if(level>=2)add(trim,"span","printGleam");
    if(level>=5)add(trim,"span","tierRibbonFrame");
    if(level===6){
      const crest=add(trim,"span","signatureCrest");
      crest.innerHTML=Folio.insignia(paper);
      add(trim,"span","signatureHalo");
    }
  }

  function arrangeWedding(shop,hero,paper){
    const content=hero.querySelector(".hero-content");
    const picture=add(hero,"div","weddingPortrait");
    hero.prepend(picture);
    for(const prop of [".hero-bg",".hero-video-bg",".hero-grain",".landscapeArt",".sceneDepth"]){
      const part=hero.querySelector(prop);
      if(part)picture.append(part);
    }
    finishPortrait(picture,paper);
    const emblem=Folio.insignia(paper);
    const nav=$("#mainNav");
    const links=[...nav.querySelectorAll("a")];
    const order=new Map(links.map(link=>{
      const target=document.getElementById(link.hash.slice(1));
      return [link,target?Number(getComputedStyle(target).order):Infinity];
    }));
    links.sort((a,b)=>order.get(a)-order.get(b));
    nav.append(...links);
    for(const divider of document.querySelectorAll(".section-divider,.hero-ornament")){
      const holder=divider.querySelector("svg")||divider.querySelector("span");
      if(holder)holder.outerHTML=emblem;
      divider.setAttribute("aria-hidden","true");
    }
    const title=content.querySelector(".hero-names");
    const name=window.DEFAULT_WEDDING_CONFIG.hero.coupleNames;
    title.dataset.length=name.length>42?"long":name.length>25?"medium":"short";
    const quote=content.querySelector(".hero-quote");
    quote.classList.remove("reveal-on-load");
    $("#invitation .letter-card").after(quote);
    const heart=content.querySelector(".sendHeart");
    if(heart)content.querySelector(".hero-actions").append(heart);
    const greeting=content.querySelector(".privateGreeting");
    if(greeting)content.querySelector(".hero-summary").after(greeting);
    if(!shop.teaser){
      const en=shop.language==="en";
      compactTools(en);
      const footer=$(".footer-inner");
      const signature=add(footer,"div","closingNote");
      signature.innerHTML=emblem;
      signature.append(...footer.querySelectorAll(".footer-monogram,.footer-thanks,.footer-signature"));
      const top=add(signature,"a","closingLink",en?"Back to top ↑":"Về đầu thiệp ↑");
      top.href="#hero";
      if(["portrait","garden","editorial"].includes(document.documentElement.dataset.surface)){
        const photo=add(footer,"img","closingPortrait");
        photo.id="closingPortrait";
        photo.alt="";
        photo.loading="lazy";
      }
    }
  }

  function compactTools(en){
    const original=add($(".theme-options"),"button","theme-option",en?"Original colors":"Màu nguyên bản");
    original.type="button";
    original.dataset.setTheme="shop";
    original.insertAdjacentHTML("afterbegin",'<span class="swatch swatch-original"></span>');
    const dock=$("#floatingDock");
    const more=add(dock,"button","dock-btn moreTools","•••");
    more.type="button";
    more.setAttribute("aria-label",en?"Invitation tools":"Công cụ thiệp");
    more.setAttribute("aria-controls","guestTools");
    const options=add(dock,"div","guestTools");
    options.id="guestTools";
    for(const id of ["themePopover","toggleThemeBtn","reopenEnvelopeBtn"]){
      options.append(document.getElementById(id));
    }
    const replay=$(".repeatEdition");
    if(replay)options.append(replay);
    function show(open){
      options.hidden=!open;
      more.setAttribute("aria-expanded",String(open));
      if(!open)$("#themePopover").classList.remove("is-open");
    }
    show(false);
    more.onclick=()=>show(options.hidden);
    options.addEventListener("click",e=>{
      if(e.target.closest(".repeatEdition,#reopenEnvelopeBtn,[data-set-theme]"))show(false);
    });
    document.addEventListener("pointerdown",e=>{if(!dock.contains(e.target))show(false)});
    document.addEventListener("keydown",e=>{
      if(e.key==="Escape"&&!options.hidden){
        show(false);
        more.focus();
      }
    });
  }
  function setup(shop,form){
    if(!form)return;
    if(shop.teaser){
      if(form.id==="rsvpForm"){
        $("#openEnvelopeBtn").addEventListener("click",()=>ceremony(shop,window.DEFAULT_WEDDING_CONFIG));
        arrangeWedding(shop,$("#hero"),Folio.plan(shop.id));
      }
      return;
    }
    const wedding=form.id==="rsvpForm";
    const gate=$(wedding?"#guestGateScreen":"#paperGate");
    const hero=$(wedding?"#hero":".eventHero");
    const en=shop.language==="en";
    if(!wedding)finishPortrait($("#heroPhoto"),Folio.plan(shop.id));
    pictureInput(form,en);
    if(shop.guest){
      const text=(en?"For ":"Kính mời ")+shop.guest;
      const greeting=add(gate.querySelector(wedding?".atelierFront":"#seal"),"span","honouredGuest",text);
      greeting.parentNode.prepend(greeting);
      const note=add($(wedding?"#hero .hero-content":".eventLetter"),"div","privateGreeting");
      add(note,"strong","",text);
      if(shop.note)add(note,"span","",shop.note);
      note.parentNode.prepend(note);
      if(!wedding){
        form.elements.name.value=shop.guest;
        form.elements.name.defaultValue=shop.guest;
      }
    }
    const heart=add($(wedding?"#hero .hero-content":".eventFrame"),"button","sendHeart","♡");
    heart.type="button";heart.title=heart.ariaLabel=en?"Floating hearts":"Thả tim";
    heart.onclick=e=>{
      const r=heart.getBoundingClientRect();
      burst(r.x+r.width/2,r.y,true);
      heart.textContent="♥";
      setTimeout(()=>heart.textContent="♡",1100);
    };
    depth(shop,gate,hero,en);
    if(wedding){
      const cfg=window.DEFAULT_WEDDING_CONFIG;
      $("#openEnvelopeBtn").addEventListener("click",()=>ceremony(shop,cfg));
      const p=Folio.plan(shop.id);
      if(p.painted){
        const frame=add(hero,"div","landscapeArt");
        frame.innerHTML=Folio.painting(p);
        function refresh(){
          frame.hidden=!!shop.customPhoto||!p.painted;
          hero.classList.toggle("paintedHero",!frame.hidden);
        }
        refresh();document.addEventListener("coverchange",refresh);
      }
      arrangeWedding(shop,hero,p);
    }
  }
  document.addEventListener("DOMContentLoaded",()=>{
    const shop=window.DEFAULT_WEDDING_CONFIG?.shop;
    if(shop)setup(shop,$("#rsvpForm"));
  });
  function swipePhotos(surface,turn){
    let touch=null;
    surface.addEventListener("touchstart",event=>{
      touch=event.touches.length===1?event.touches[0]:null;
    },{passive:true});
    surface.addEventListener("touchend",event=>{
      if(!touch)return;
      const dx=event.changedTouches[0].clientX-touch.clientX;
      const dy=event.changedTouches[0].clientY-touch.clientY;
      touch=null;
      if(Math.abs(dx)<45 || Math.abs(dx)<Math.abs(dy)*1.4)return;
      if(event.cancelable)event.preventDefault();
      turn(dx<0?1:-1);
    },{passive:false});
    surface.addEventListener("touchcancel",()=>{touch=null;});
  }

  function renderPrintAlbum(grid,galleryPhotos,openLightbox) {
    document.getElementById("printAlbum")?.remove();
    const surface=document.documentElement.dataset.surface;
    if (!["portrait","garden","editorial"].includes(surface) || !galleryPhotos.length) return;
    const en=document.documentElement.lang==="en";
    const paired=surface==="editorial";
    const stride=paired?2:1;
    const pageCount=Math.ceil(galleryPhotos.length/stride);
    let page=0;
    const album=document.createElement("div");
    album.id="printAlbum";
    album.className="printAlbum";
    album.innerHTML='<div class="albumSpread"></div><div class="albumPaging"><button type="button" class="pageBack">←</button><span aria-live="polite" class="albumPage"></span><button type="button" class="pageNext">→</button></div>';
    const spread=album.querySelector(".albumSpread");
    const back=album.querySelector(".pageBack");
    const next=album.querySelector(".pageNext");
    back.setAttribute("aria-label",en?"Previous page":"Trang trước");
    next.setAttribute("aria-label",en?"Next page":"Trang sau");
    function showPage(index) {
      if(index<0 || index>=pageCount)return;
      page=index;
      const start=page*stride;
      const visible=galleryPhotos.slice(start,start+stride);
      const restoreFocus=spread.contains(document.activeElement);
      spread.replaceChildren();
      spread.classList.toggle("paired",visible.length===2);
      visible.forEach((photo,offset)=>{
        const frame=document.createElement("button");
        frame.type="button";
        frame.setAttribute("aria-label",(en?"Enlarge photo ":"Phóng to ảnh ")+(start+offset+1));
        const img=document.createElement("img");
        img.src=photo.src;
        img.alt=photo.caption||"";
        img.loading="lazy";
        frame.append(img);
        frame.onclick=()=>openLightbox(start+offset);
        spread.append(frame);
      });
      album.querySelector(".albumPage").textContent=(en?"Page ":"Trang ")+(page+1)+" / "+pageCount;
      for(const [i,thumbnail] of [...grid.children].entries()){
        thumbnail.classList.toggle("onSpread",Math.floor(i/stride)===page);
      }
      const current=grid.children[start];
      if(current && grid.scrollWidth>grid.clientWidth){
        const x=current.getBoundingClientRect().left-grid.getBoundingClientRect().left;
        grid.scrollTo({left:grid.scrollLeft+x-(grid.clientWidth-current.clientWidth)/2,
          behavior:weddingMotion.enabled?"smooth":"instant"});
      }
      if(restoreFocus)spread.firstElementChild.focus({preventScroll:true});
      back.disabled=page===0;
      next.disabled=page===pageCount-1;
    }
    back.onclick=()=>showPage(page-1);
    next.onclick=()=>showPage(page+1);
    swipePhotos(spread,step=>showPage(page+step));
    album.addEventListener("keydown",event=>{
      if(event.key==="ArrowLeft")showPage(page-1);
      if(event.key==="ArrowRight")showPage(page+1);
    });
    grid.before(album);
    showPage(0);
  }

  function signatureSpread(grid,galleryPhotos,openLightbox,dateText) {
    $("#signatureSpread")?.remove();
    if(document.documentElement.dataset.tier!=="6" || galleryPhotos.length<3)return;
    const spread=document.createElement("div");
    spread.id="signatureSpread";
    spread.className=grid.closest(".albumBlock")?"is-visible":"reveal";
    const heading=document.createElement("p");
    heading.textContent=dateText;
    const group=document.createElement("div");
    const en=document.documentElement.lang==="en";
    for(const i of [0,Math.floor(galleryPhotos.length/2),galleryPhotos.length-1]){
      const frame=document.createElement("button");
      frame.type="button";
      frame.setAttribute("aria-label",(en?"Enlarge photo ":"Phóng to ảnh ")+(i+1));
      const img=new Image();
      img.alt="";
      img.loading="lazy";
      img.src=galleryPhotos[i].src;
      frame.append(img);
      frame.onclick=()=>openLightbox(i);
      group.append(frame);
    }
    spread.append(group,heading);
    grid.before(spread);
  }

  return {ready,setup,swipePhotos,signatureSpread,renderPrintAlbum};
})();
