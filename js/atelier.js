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
    if(Number(document.documentElement.dataset.tier)<3)return;
    let last=0,prev=null;
    const lean=(x,y)=>{
      if(!moving()||!Number.isFinite(x+y))return;
      document.documentElement.style.setProperty("--leanX",Math.max(-15,Math.min(15,x*.57))+"px");
      document.documentElement.style.setProperty("--leanY",Math.max(-10,Math.min(10,y*.52))+"px");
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
    if(!moving()||shop.objectOpened)return;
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
      const letterNames=add(card,"strong","",cfg.hero.coupleNames);
      if(shop.id===1 && cfg.hero.coupleNames.length>32)letterNames.dataset.length="long";
      add(card,"span","",cfg.envelope.dateText);
      add(env,"div","pocket");
      const seal=add(env,"i","sealGold",shop.id===1 ? shop.initials || "♡" : "HN");
      if(shop.id!==1)for(let i=0;i<30;i++)add(seal,"b","").style.setProperty("--n",i);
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
      pin.innerHTML=Folio.engraving(Folio.styling(paper).mark);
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
      crest.innerHTML=Folio.engraving(Folio.styling(paper).mark);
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
    const emblem=Folio.engraving(Folio.styling(paper).mark);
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
      if((!shop.inviteKey&&!shop.personal||shop.album)&&["portrait","garden","editorial"].includes(document.documentElement.dataset.surface)){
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
  // Use the same purchased finish as the cover, including when the list price changes.
  function scenicEdition(shop,wedding,gate,hero){
    const root=document.documentElement;
    const level=Number(root.dataset.tier);
    const idx=Folio.journeyFor(shop.id);
    const [,,,sky,ink,transition]=Folio.journeys[idx];
    root.style.setProperty("--placeInk",ink);
    root.style.setProperty("--placeSky",sky);
    const letter=$(wedding?"#invitation .letter-card":".eventLetter");
    const art=Folio.signatureFor(shop.id)?Folio.signatureScene(shop.id):Folio.landscape(idx);
    if(wedding&&shop.tier.liveWedding){
      const note=add(hero.querySelector(".hero-content"),"div","signatureToday",shop.language==="en"?"Today is our wedding day":"Hôm nay là ngày cưới của chúng mình");
      note.parentNode.prepend(note);
    }
    if(wedding){
      const strip=add(letter.parentNode,"div","journeyStrip");
      strip.innerHTML=art;
      letter.before(strip);
    }
    if(!level)return;
    const backdrop=add(gate,"div","journeyGate");
    backdrop.innerHTML=art;
    gate.prepend(backdrop);
    const reduce=matchMedia("(prefers-reduced-motion: reduce)");
    const seen=new IntersectionObserver(entries=>{
      for(const entry of entries)entry.target.classList.toggle("inScene",entry.isIntersecting);
    });
    for(const scene of document.querySelectorAll(".journeyStrip,.journeyGate"))seen.observe(scene);
    if(level>=2){
      root.dataset.wipe=transition;
      const reveal=new IntersectionObserver(entries=>{
        for(const entry of entries){
          if(!entry.isIntersecting)continue;
          if(moving()&&!reduce.matches)entry.target.classList.add("wipeIn");
          reveal.unobserve(entry.target);
        }
      },{rootMargin:"0px 0px -4% 0px"});
      const watch=()=>document.querySelectorAll(".journeyStrip,.letterArt,.timeline-media,.eventPhotos,.albumBlock>h2,.event-card,.printAlbum,.gallery-grid").forEach(node=>reveal.observe(node));
      requestAnimationFrame(watch);
    }
    if(level>=3){
      const scroller=()=> {
        if(!moving()||reduce.matches)return;
        const rect=hero.getBoundingClientRect();
        const y=Math.max(-1,Math.min(1,-rect.top/Math.max(rect.height,1)));
        hero.style.setProperty("--photoY",y*36+"px");
        const strip=$(".journeyStrip");
        if(strip){
          const position=strip.getBoundingClientRect().top/innerHeight;
          strip.style.setProperty("--rise",Math.max(-1,Math.min(1,position-.45))*18+"px");
        }
      };
      let frame;
      addEventListener("scroll",()=>{
        if(frame)return;
        frame=requestAnimationFrame(()=>{frame=0;scroller()});
      },{passive:true});
      root.classList.add("photoDepth");
    }
    if(level>=5)paperObject(shop,gate,wedding,wedding&&!root.dataset.signature?Folio.journeyPrint(shop.id,1):art);
    if(level===6)panorama(shop,letter,wedding,art);
  }

  function paperObject(shop,gate,wedding,art){
    const en=shop.language==="en";
    const props={royal:"seal",eden:"ribbon",sakura:"book",silk:"box",ocean:"ribbon",hy:"seal",paris:"seal",cloud:"box",film:"book",tale:"book"};
    const kind=props[document.documentElement.dataset.signature]||["box","ribbon","seal","book"][Math.floor(shop.id/3)%4];
    const labels={box:["Mở hộp","Lift the lid"],ribbon:["Tháo nơ","Untie the bow"],seal:["Bóc dấu sáp","Peel the seal"],book:["Lật sách","Turn the page"]};
    const start=add(wedding?gate.querySelector(".atelierButtons"):gate,"button","tryObject",labels[kind][+en]+" 3D");
    start.type="button";
    const popup=add(gate,"dialog","objectView");
    popup.setAttribute("aria-label",start.textContent);
    popup.dataset.kind=kind;
    const close=add(popup,"button","objectClose","×");
    close.type="button";
    close.setAttribute("aria-label",en?"Back to cover":"Trở về bìa");
    const field=add(popup,"button","objectField");
    field.type="button";
    field.setAttribute("aria-label",start.textContent);
    const base=add(field,"span","objectBase");
    const inside=add(base,"span","objectInside");
    inside.innerHTML=art;
    add(inside,"b","",gate.querySelector(".folioName")?.textContent);
    const lid=add(base,"span","objectLid");
    lid.innerHTML=Folio.insignia(Folio.plan(shop.id));
    add(lid,"i","objectEdge");
    add(lid,"i","objectSide");
    if(kind==="ribbon"){
      const band=add(base,"span","knotBand");
      for(let i=0;i<2;i++)add(band,"i","");
    }
    if(kind==="seal"){
      const wax=add(base,"span","sealPull");
      wax.innerHTML=Folio.insignia(Folio.plan(shop.id));
    }
    add(popup,"p","objectTip",en?"Tap or drag to open":"Chạm hoặc kéo để mở thiệp");
    let startAt=null,value=0,opening=false,timer;
    const position=n=>{
      value=Math.max(0,Math.min(1,n));
      popup.style.setProperty("--pull",value);
    };
    start.onclick=()=>{
      opening=false;position(0);popup.showModal();field.focus({preventScroll:true});
    };
    close.onclick=()=>popup.close();
    popup.addEventListener("close",()=>{clearTimeout(timer);startAt=null;popup.classList.remove("dragging")});
    document.addEventListener("motionchange",e=>{if(!e.detail&&popup.open)popup.close()});
    new MutationObserver(()=>{if(gate.classList.contains("is-hidden")&&popup.open)popup.close()})
      .observe(gate,{attributes:true,attributeFilter:["class"]});
    const finish=()=>{
      if(opening)return;
      opening=true;
      position(1);
      timer=setTimeout(()=>{
        if(!popup.open)return;
        popup.close();
        if(wedding){
          shop.objectOpened=true;
          $("#skipGuest").click();
          shop.objectOpened=false;
        }else $("#seal").click();
      },matchMedia("(prefers-reduced-motion:reduce)").matches?0:1150);
    };
    field.onpointerdown=e=>{
      if(opening||!e.isPrimary)return;
      field.setPointerCapture(e.pointerId);
      startAt=[e.clientX,e.clientY];
      popup.classList.add("dragging");
    };
    field.onpointermove=e=>{
      if(!startAt||opening)return;
      position(Math.hypot(e.clientX-startAt[0],e.clientY-startAt[1])/Math.max(100,field.offsetWidth*.54));
    };
    field.onpointerup=()=>{
      if(!startAt)return;
      startAt=null;popup.classList.remove("dragging");
      if(value<.05||value>.34)finish();else position(0);
    };
    field.onpointercancel=()=>{startAt=null;popup.classList.remove("dragging");if(!opening)position(0)};
    field.onclick=e=>{if(e.detail===0)finish()};
  }

  function panorama(shop,letter,wedding,art){
    const en=shop.language==="en";
    const stops=en?["Garden gate","Ceremony","Reception stage","Banquet"]:["Cổng hoa","Lễ đường","Sân khấu","Tiệc cưới"];
    const section=add(letter.parentNode,"div","venueTour");
    letter.after(section);
    section.setAttribute("role","region");
    section.setAttribute("aria-label",en?"Explore the venue":"Dạo quanh không gian tiệc");
    const windowBox=add(section,"div","venueWindow");
    const track=add(windowBox,"div","venueTrack");
    const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join("");
    const arch='<path d="M80 189V110a100 94 0 0 1 200 0v79M89 189V110a91 85 0 0 1 182 0v79" stroke="#eed398" stroke-width="3" fill="none"/>';
    const blooms=repeat(43,i=>{
      const angle=i*Math.PI/42;
      return '<g transform="translate('+(180+98*Math.cos(angle))+' '+(110-90*Math.sin(angle))+') rotate('+i*29+')"><ellipse rx="12" ry="4" fill="#557552"/><circle r="'+(4+i%4)+'" fill="'+["#f9ddbe","#fdeddb","#b86765","#f7bd9d"][i%4]+'"/><circle r="2" fill="#c49241"/></g>';
    });
    const runner='<path d="M0 126H360V200H0Z" fill="#6b4e42"/><path d="M155 126H205L266 200H94Z" fill="#f8dbad"/>';
    const stringLights='<path d="M0 6Q180 93 360 6" stroke="#ffdf99" fill="none"/>'+repeat(18,i=>'<circle class="jBulb" style="--n:'+i+'" cx="'+(i*20+10)+'" cy="'+(53-(i-8.5)**2*.53)+'" r="2.5" fill="#fff8d5"/>');
    const seats=repeat(4,row=>repeat(4,col=>{
      const x=112-row*15-col*22,y=128+row*18;
      return [x,360-x].map(cx=>'<path transform="translate('+cx+' '+y+')" d="M-8 7V-6Q0-11 8-6V7ZM-6 8v6M6 8v6" fill="#fff1d2" stroke="#bf8e54" stroke-width="1.5"/>').join("");
    }));
    const table='<path d="M-44 0L-54 32Q0 43 54 32L44 0" fill="#f4d7b6"/><ellipse rx="44" ry="13" fill="#fff6e0"/><path d="M-4 0L-8-20H8L4 0" fill="#965740"/><circle cy="-22" r="11" fill="#f2aa91"/><circle cx="-9" cy="-20" r="8" fill="#fbdebd"/><circle cx="10" cy="-20" r="8" fill="#b85154"/>';
    const curtains='<path d="M0 0H360V200H311Q274 160 308 123Q246 103 223 25Q180 69 137 25Q114 103 52 123Q86 160 49 200H0Z" fill="#802f40" stroke="#e2b772" stroke-width="3"/>';
    const stages=[
      runner+arch+blooms,
      runner+seats+'<g transform="translate(52 18) scale(.71)">'+arch+blooms+'</g>',
      '<rect width="360" height="200" fill="#582c37" opacity=".56"/>'+curtains+stringLights+'<path d="M70 151H290L328 200H32Z" fill="#deb17f"/><path d="M76 151H284V170H76Z" fill="#a26350"/>',
      '<rect width="360" height="200" fill="#673542" opacity=".52"/>'+stringLights+repeat(5,i=>'<g transform="translate('+[109,249,24,181,337][i]+' '+(i<2?118:164)+') scale('+(i<2?.82:1.32)+')">'+table+'</g>')
    ];
    stages.forEach((drawing,i)=>{
      const panel=add(track,"div","venuePanel");
      const usePainting=wedding&&!navigator.connection?.saveData&&(!Folio.signatureFor(shop.id)||i%2);
      const view=usePainting?Folio.journeyPrint(shop.id,i):art;
      panel.innerHTML=view+'<svg viewBox="0 0 360 200" aria-hidden="true">'+drawing+'</svg>';
      if(i===2)add(panel,"strong","venueInitials",wedding?window.DEFAULT_WEDDING_CONFIG.shop.initials||"♡":"♡");
    });
    const controls=add(section,"div","venueStops");
    const buttons=stops.map((name,i)=>{
      const b=add(controls,"button","",name);b.type="button";b.onclick=()=>go(i);return b;
    });
    let current=0;
    function go(i){
      current=(i+4)%4;
      track.style.setProperty("--stop",current);
      buttons.forEach((b,n)=>b.setAttribute("aria-pressed",String(n===current)));
    }
    go(0);
    swipePhotos(windowBox,d=>go(current+d));
    new IntersectionObserver(([e])=>section.classList.toggle("inScene",e.isIntersecting)).observe(section);
  }

  // Unfilled milestones use a different illustration on each page, never another
  // couple's photographs. Existing uploads keep the order chosen in the editor.
  function storyPages(container,shop){
    if(!shop||shop.teaser)return;
    const paper=Folio.plan(shop.id),tier=shop.tier;
    const entries=Array.from(container.querySelectorAll(".timeline-item"));
    const seen=new Set();
    entries.forEach((item,i)=>{
      const media=item.querySelector(".timeline-media");
      const image=media.querySelector("img");
      const source=image.getAttribute("src");
      if((shop.personal||shop.inviteKey)&&(source.startsWith("data:")||seen.has(source))){
        media.innerHTML=Folio.journeyPrint(shop.id,(i+paper.sequence)%4);
      }
      seen.add(source);
      if(tier.video){
        const number=add(media,"span","storyNumber",String(i+1).padStart(2,"0"));
        number.setAttribute("aria-hidden","true");
      }
    });
    if(!tier.album||entries.length<2)return;
    const en=shop.language==="en";
    container.classList.add("boundStory");
    const nav=document.createElement("nav");
    nav.className="storyIndex";
    nav.setAttribute("aria-label",en?"Our story":"Các mốc chuyện tình");
    container.before(nav);
    const buttons=entries.map((item,i)=>{
      const b=add(nav,"button","",String(i+1).padStart(2,"0"));
      b.type="button";b.setAttribute("aria-label",item.querySelector("h3").textContent);
      b.setAttribute("aria-controls",container.id);
      if(tier.signature){
        const initial=add(item.querySelector(".timeline-content"),"span","chapterMark");
        initial.innerHTML=Folio.engraving(Folio.styling(paper).mark);
      }
      b.onclick=()=>go(i);
      return b;
    });
    let active=0;
    function go(page){
      active=(page+entries.length)%entries.length;
      for(const [i,item] of entries.entries()){
        item.hidden=i!==active;
        item.classList.toggle("is-visible",i===active);
        buttons[i].setAttribute("aria-pressed",String(i===active));
      }
    }
    go(Number(shop.reviewPage)||0);
    swipePhotos(container,step=>go(active+step));
  }

  // Keep dates in the local civil calendar even for guests outside Vietnam.
  function monthSheet(y,m,d,en){
    const first=new Date(Date.UTC(y,m-1,1)).getUTCDay();
    const days=new Date(Date.UTC(y,m,0)).getUTCDate();
    const month=new Intl.DateTimeFormat(en?"en-GB":"vi-VN",{month:"long",year:"numeric",timeZone:"UTC"}).format(Date.UTC(y,m-1,1));
    const page=document.createElement("details");
    page.className="monthSheet";
    const summary=add(page,"summary","",en?"View month":"Xem lịch tháng");
    summary.setAttribute("aria-label",summary.textContent+" · "+month);
    add(page,"div","sheetTitle",month);
    const cells=add(page,"div","sheetDays");
    const labels=en?["Mo","Tu","We","Th","Fr","Sa","Su"]:["T2","T3","T4","T5","T6","T7","CN"];
    for(const label of labels)add(cells,"small","",label);
    for(let i=1;i<=days;i++){
      const cell=add(cells,i===d?"mark":"span","",String(i));
      if(i===1)cell.style.gridColumnStart=(first+6)%7+1;
      if(i===d)cell.setAttribute("aria-label",(en?"Event date, ":"Ngày tổ chức, ")+d);
    }
    return page;
  }

  function dateCard(host,p,iso,en){
    const parts=/^(\d{4})-?(\d{2})-?(\d{2})(?:T(\d{2})(\d{2}))?/.exec(iso);
    if(!host||!parts)return;
    const [,year,month,day,hour,minute]=parts;
    const date=new Date(Date.UTC(+year,+month-1,+day));
    if(date.getUTCMonth()!==Number(month)-1)return;
    const tier=Folio.packageFor(Folio.finish(p).price);
    const design=Folio.styling(p);
    const label=host.querySelector(".event-time,strong");
    const location=host.querySelector(".event-location,p:not(.event-time)");
    const clock=location.textContent.match(/^(\d{1,2})\s*[:h]\s*(\d{2})\s*[,·–-]\s*(.+)$/i);
    if(clock)location.textContent=clock[3];
    const time=clock?clock[1].padStart(2,"0")+":"+clock[2]:hour?hour+":"+minute:"";
    const fmt=options=>date.toLocaleDateString(en?"en-GB":"vi-VN",{...options,timeZone:"UTC"});
    host.classList.add("dateCard");
    host.querySelector(".event-icon")?.remove();
    label.replaceChildren();
    label.classList.add("printedDate");
    const value=add(label,"time","dateInk");
    value.dateTime=year+"-"+month+"-"+day+(time?"T"+time+"+07:00":"");
    value.setAttribute("aria-label",fmt({dateStyle:"full"})+(time?", "+time:""));
    add(value,"span","dateWeek",fmt({weekday:"long"}));
    add(value,"span","dateNumber",day);
    add(value,"span","dateMonth",fmt({month:"long"})+" · "+year);
    if(time)add(value,"span","dateHour",time);
    const seal=add(label,"span","dateSeal");
    seal.innerHTML=Folio.engraving(design.mark);
    label.prepend(seal);
    if(tier.intro)location.after(monthSheet(+year,+month,+day,en));
    if(tier.chapters){
      const header=add(host,"div","dateScene");
      header.setAttribute("aria-hidden","true");
      host.prepend(header);
      // Preserve the owner's cover choice, including a live replacement in the editor.
      const cfg=window.DEFAULT_WEDDING_CONFIG;
      const art=p.wedding?Folio.journeyPrint(p.id,(p.sequence+1)%4):Folio.storyArt(p)[1].outerHTML;
      if(tier.signature){
        header.innerHTML=p.signature?Folio.signatureScene(p.id):Folio.landscape(Folio.journeyFor(p.id));
        const initial=cfg?.shop?.initials;
        if(initial)add(header,"span","dateInitials",initial);
      }else if(tier.album){
        const refresh=()=>{
          const src=p.wedding?cfg.hero.backgroundImage:$("#heroPhoto .partyPhoto")?.getAttribute("src");
          header.innerHTML=art;
          if(!src||(p.wedding&&p.painted&&!cfg.shop.customPhoto))return;
          const img=add(header,"img","datePortrait");
          img.loading="lazy";img.alt="";
          img.onerror=()=>img.remove();
          img.src=src;
        };
        refresh();
        document.addEventListener("coverchange",refresh);
      }else header.innerHTML=art;
    }
    const observer=new IntersectionObserver(([entry])=>{
      host.classList.toggle("inScene",entry.isIntersecting);
    });
    observer.observe(host);
  }

  function replySlip(form,p){
    const wedding=form.id==="rsvpForm";
    const panel=wedding?form.closest(".rsvp-form-card"):form;
    if(!panel)return;
    panel.classList.add("replySlip");
    const crest=add(panel,"div","replyCrest");
    crest.setAttribute("aria-hidden","true");
    crest.innerHTML=Folio.engraving(Folio.styling(p).mark);
    panel.prepend(crest);
  }

  function dressLetter(shop,wedding){
    const letter=$(wedding?"#invitation .letter-card":".eventLetter");
    if(!letter || letter.querySelector(".letterArt"))return;
    const {surface,tier}=document.documentElement.dataset;
    const level=Number(tier);
    if(!level)return;
    const cfg=wedding?window.DEFAULT_WEDDING_CONFIG:null;
    const art=add(letter,"div","letterArt");
    art.setAttribute("aria-hidden","true");
    letter.prepend(art);
    const motif=Folio.insignia(Folio.plan(shop.id));
    const date=cfg?.envelope.dateText || shop.letterDate;
    const emblem=where=>{add(where,"span","letterEmblem").innerHTML=motif};
    if(level<=2){
      emblem(art);
      if(level===1)add(art,"span","printDate",date);
      return;
    }
    const available=wedding
      ? (shop.album || (!shop.inviteKey && !shop.personal) ? cfg.gallery.photos.map(p=>p.src) : [])
      : shop.letterPhotos||[];
    const count=level===3?3:level===5?1:surface==="editorial"?2:3;
    const gallery=add(art,"div","letterPrints");
    function print(src,index){
      const frame=add(gallery,"span","letterPrint");
      frame.style.setProperty("--index",index);
      const fallback=()=>{
        if(level===4 && index!==1)frame.classList.add("engravedPane");
        else emblem(frame);
      };
      if(!src){fallback();return}
      const img=add(frame,"img","");
      img.alt="";
      img.loading="lazy";
      img.onerror=()=>{img.remove();fallback()};
      img.src=src;
    }
    function refreshPrints(){
      const demoPortrait=wedding && level===5 && !shop.inviteKey && !shop.personal && !Folio.plan(shop.id).painted;
      const cover=wedding ? (shop.customPhoto || demoPortrait ? cfg.hero.backgroundImage : "") : shop.letterCover();
      const sources=[...new Set([cover,...available].filter(Boolean))];
      gallery.replaceChildren();
      if(level===4){
        // The arch always has an engraved centre panel, even without uploads.
        print(sources[0],0);
        print(null,1);
        print(sources[1],2);
      }else{
        const selection=sources.slice(0,count);
        if(!selection.length)selection.push(null);
        selection.forEach(print);
      }
    }
    refreshPrints();
    document.addEventListener("coverchange",refreshPrints);
    if(level>=5)emblem(art);
    add(art,"span","printDate",date);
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
    dressLetter(shop,wedding);
    scenicEdition(shop,wedding,gate,hero);
    if(!wedding)finishPortrait($("#heroPhoto"),Folio.plan(shop.id));
    replySlip(form,Folio.plan(shop.id));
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

  return {ready,setup,dateCard,storyPages,swipePhotos,signatureSpread,renderPrintAlbum};
})();
