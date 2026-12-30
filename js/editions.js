// Presentation shared between product samples and issued invitations.
window.InviteEditions=(()=>{
  const el=(tag,css,parent,label)=>{
    const node=document.createElement(tag);
    node.className=css;
    if(label!=null)node.textContent=label;
    if(tag==="button")node.type="button";
    parent.append(node);
    return node;
  };
  const get=id=>document.getElementById(id);
  const lang=(vi,en)=>document.documentElement.lang==="en"?en:vi;
  const motion=()=>window.weddingMotion?.enabled??true;
  const ease="cubic-bezier(.22,.74,.24,1)";
  function scatter(origin,type="wax",amount=22){
    if(!motion())return;
    const rect=origin.getBoundingClientRect();
    const layer=el("div","sparkCloud",document.body);
    layer.setAttribute("aria-hidden","true");
    for(let i=0;i<amount;i++){
      const piece=el("i",type,layer),angle=i*2.4;
      const scale=.5+Math.random();
      const distance=60+Math.random()*Math.min(innerWidth*.6,300);
      piece.style.cssText="left:"+(rect.left+rect.width/2)+"px;top:"+(rect.top+rect.height/2)+"px;scale:"+scale;
      piece.animate([{transform:"scale(.3)"},{transform:"translate("+Math.cos(angle)*distance+"px,"+(Math.sin(angle)*distance-60)+"px) rotate("+(i*43)+"deg)",offset:.62},
        {transform:"translate("+Math.cos(angle)*distance*1.23+"px,"+(Math.sin(angle)*distance+80)+"px) rotate("+(i*59)+"deg)",opacity:0}],
        {duration:980+i*13,fill:"both",easing:ease});
    }
    setTimeout(()=>layer.remove(),1800);
  }
  function dragHandle(target,action){
    let y=null;
    target.classList.add("dragSeal");
    target.addEventListener("pointerdown",e=>{
      if(!e.isPrimary||e.button!==0)return;
      y=e.clientY;
      target.setPointerCapture(e.pointerId);
    });
    target.addEventListener("pointermove",e=>{
      if(y===null||!target.hasPointerCapture(e.pointerId))return;
      const d=Math.max(0,Math.min(y-e.clientY,100));
      target.style.translate="0 "+(-d)+"px";
      target.style.rotate=(d*.14)+"deg";
    });
    function reset(){y=null;target.style.translate=target.style.rotate=""}
    target.addEventListener("pointercancel",reset);
    target.addEventListener("pointerup",e=>{
      if(y===null)return;
      const pulled=y-e.clientY>40;
      reset();
      if(pulled)action();
    });
  }
  // Use the image or illustration already visible on this invitation, including uploaded covers.
  const paperModes = new Set(["slip","ribbon","seal","blinds","fan","lantern","trellis","contact","gate","veil","foil"]);
  function paperOpening(host,mode,paper,photos=[]){
    const cover=document.querySelector(".atelierSheet .folioLive");
    if(!cover || !paperModes.has(mode))return false;
    host.querySelector(".paperOpening")?.remove();
    const stage=el("div","paperOpening",host);
    stage.dataset.mode=mode;
    stage.setAttribute("aria-hidden","true");
    const block=el("div","openingPrint",stage);
    const image=cover.querySelector(".miniPicture");
    function mountPrint(parent){
      const frame=el("div","openingArt",parent);
      frame.classList.toggle("illustrated",cover.classList.contains("illustrated"));
      const copy=image.cloneNode(true);
      if(copy.querySelector(".folioImg")&&!cover.classList.contains("illustrated")){
        copy.querySelector(".eventPainting")?.remove();
      }
      frame.append(copy);
    }
    function mark(parent){
      const seal=el("span","stampMark",parent);
      seal.innerHTML=Folio.insignia(paper);
    }
    function pieces(parent,css,count,draw){
      for(let i=0;i<count;i++){
        const part=el("i",css,parent);
        part.style.setProperty("--i",i);
        draw?.(part,i);
      }
    }
    if(mode==="blinds"){
      pieces(block,"pictureSlat",7,(strip,i)=>{
        mountPrint(strip);
        strip.firstChild.style.left=(-100*i)+"%";
      });
    }else if(mode==="contact"){
      // One large frame and two side frames. Fall back to the cover when there is no album.
      const film=el("div","filmRun",block);
      pieces(film,"filmCell",3,(cell,i)=>{
        if(i!==1 && photos.length){
          const img=el("img","",cell);
          img.alt="";
          img.src=photos[i===0?0:photos.length-1];
        }else mountPrint(cell);
      });
    }else{
      mountPrint(block);
    }
    const caption=el("div","openingCaption",block);
    const title=cover.querySelector(".folioName").textContent;
    block.dataset.type=title.length>56?"long":title.length>26?"compact":"regular";
    el("strong","",caption,title);
    el("span","",caption,cover.querySelector("time")?.textContent);
    switch(mode){
      case "slip":
        mark(el("div","paperSleeve",stage));
        break;
      case "ribbon":
        pieces(stage,"silkTie",2);
        mark(el("div","knotCenter",stage));
        break;
      case "seal":
        pieces(stage,"sealPanel",2);
        mark(el("div","peelSeal",stage));
        break;
      case "fan":
        pieces(stage,"fanPleat",13,(pleat,i)=>{
          pleat.style.setProperty("--angle",(i-6)*13+"deg");
          if(i%2===0)mark(pleat);
        });
        break;
      case "lantern":
        pieces(stage,"glowLantern",8,(light,i)=>{
          light.style.left=[3,78,18,88,9,64,29,83][i]+"%";
          light.style.setProperty("--rise",-(58+i*6)+"vh");
        });
        break;
      case "trellis":
        pieces(stage,"gardenDoor",2,door=>{
          pieces(door,"gardenRose",6);
          mark(door);
        });
        break;
      case "gate":
        pieces(stage,"ironGate",2,leaf=>{
          const bars=el("span","gateBars",leaf);
          pieces(bars,"gateBar",5);
          el("i","gateArch",leaf);
          mark(leaf);
        });
        el("div","gateCrest",stage).innerHTML=Folio.insignia(paper);
        break;
      case "veil":
        pieces(stage,"silkVeil",2,drape=>{
          el("i","veilLace",drape);
          el("i","veilSheen",drape);
        });
        el("div","veilHalo",stage);
        break;
      case "foil":
        el("div","foilBackdrop",stage);
        el("div","foilSweep",stage);
        mark(el("div","foilCrest",stage));
        break;
    }
    return true;
  }
  function lens(host,mode,src,caption){
    const layer=el("div","lensScene "+mode,host);
    layer.setAttribute("aria-hidden","true");
    const card=el("div","snapshot",layer);
    if(typeof src==="string")el("img","",card).src=src;
    else if(src){const copy=src.cloneNode(true);copy.hidden=false;card.append(copy)}
    el("span","",card,caption);
    if(mode==="camera"){
      const camera=el("div","cameraBody",layer);
      el("i","",camera);
      el("div","shutterLight",layer);
    }else{
      const page=el("div","leafPage",layer);
      page.append(card.cloneNode(true));
    }
    setTimeout(()=>layer.remove(),2200);
    return layer;
  }
  // Listen for low-frequency accents in locally uploaded music, without recording it.
  function followAudio(audio){
    if(!audio||!window.AudioContext||audio.dataset.followed)return;
    audio.dataset.followed="true";
    let context,analyser,bins,id,average=0,last=0;
    const sample=now=>{
      if(audio.paused)return;
      analyser.getByteFrequencyData(bins);
      const level=(bins[1]+bins[2]+bins[3])/3;
      average=.9*average+.1*level;
      if(level>Math.max(22,average*1.14)&&now-last>300){
        last=now;
        document.dispatchEvent(new Event("albumbeat"));
      }
      id=requestAnimationFrame(sample);
    };
    audio.addEventListener("play",()=>{
      try{
        if(!context){
          context=new AudioContext();
          analyser=context.createAnalyser();
          analyser.fftSize=1024;
          bins=new Uint8Array(analyser.frequencyBinCount);
          const source=context.createMediaElementSource(audio);
          source.connect(context.destination);
          source.connect(analyser);
        }
        context.resume().catch(()=>{});
        cancelAnimationFrame(id);
        id=requestAnimationFrame(sample);
      }catch{}
    });
    audio.addEventListener("pause",()=>cancelAnimationFrame(id));
    addEventListener("pagehide",()=>{cancelAnimationFrame(id);context?.close()},{once:true});
  }
  function chapters(before,sources,notes,style,video){
    if(!before||!sources.length)return;
    if(sources.length<notes.length){
      const all=notes;
      notes=Array.from({length:sources.length},(_,i)=>all[Math.round(i*(all.length-1)/Math.max(1,sources.length-1))]);
    }
    const root=el("section","memoryReel",before.parentNode);
    root.setAttribute("aria-label",lang("Album theo chương","Story album"));
    before.before(root);
    root.dataset.cut=style;
    const stage=el("div","reelStage",root);
    if(video){
      const bg=el("video","reelVideo",stage);
      bg.muted=true;bg.playsInline=true;bg.loop=true;bg.preload="none";bg.src=video;
    }
    const picture=el("div","reelPhoto",stage);
    const legend=el("div","reelLegend",stage);
    const counter=el("small","",legend);
    const heading=el("h2","",legend);
    const controls=el("div","reelTools",stage);
    const prev=el("button","",controls,"←");
    const auto=el("button","autoReel",controls);
    const next=el("button","",controls,"→");
    const full=el("button","",controls,"⛶");
    prev.setAttribute("aria-label",lang("Ảnh trước","Previous photo"));
    next.setAttribute("aria-label",lang("Ảnh sau","Next photo"));
    full.setAttribute("aria-label",lang("Toàn màn hình","Fullscreen"));
    let index=-1,active=false,playing=motion(),last=0,frame=0;
    const navigation=el("div","chapterNav",stage);
    navigation.setAttribute("role","group");
    navigation.setAttribute("aria-label",lang("Chọn chương","Select chapter"));
    const markers=notes.map((title,n)=>{
      const button=el("button","",navigation,String(n+1).padStart(2,"0"));
      button.setAttribute("aria-label",title);
      button.onclick=()=>show(Math.ceil(n*sources.length/notes.length));
      return button;
    });
    function show(n){
      const i=(n+sources.length)%sources.length;
      if(index===i)return;
      index=i;
      const source=sources[i],old=picture.lastElementChild;
      const image=typeof source==="string"?new Image():source.cloneNode(true);
      if(typeof source==="string") {image.src=Folio.fullPhoto(source);image.alt=lang("Ảnh số ","Photo ")+(i+1)}
      image.hidden=false;
      picture.append(image);
      const chapter=Math.floor(index*notes.length/sources.length);
      markers.forEach((button,n)=>button.setAttribute("aria-pressed",String(n===chapter)));
      stage.dataset.shot=String(index%4);
      heading.textContent=notes[chapter].normalize("NFC");
      counter.textContent=lang("CHƯƠNG ","CHAPTER ")+String(chapter+1).padStart(2,"0")+"    /    "+(i+1)+" · "+sources.length;
      if(motion()&&old&&!matchMedia("(prefers-reduced-motion:reduce)").matches){
        const poses={press:"translateX(100%)",orbit:"scale(1.4)",instant:"translateY(105%) rotate(12deg)",silk:"rotateY(78deg)",garden:"scale(.76) rotate(-8deg)",cinema:"translateX(-28%) scale(1.25)"};
        const shot=["inset(48% 0)","circle(0% at 50% 38%)","inset(0 98% 0 0)","inset(0 0 0 98%)"][chapter%4];
        image.animate([{opacity:.1,clipPath:shot,transform:poses[style]||"scale(1.18)"},{opacity:1,clipPath:shot.startsWith("circle")?"circle(105% at 50% 38%)":"inset(0 0 0 0)",transform:"none"}],{duration:900,easing:ease});
        heading.animate([{opacity:0,translate:"0 22px"},{opacity:1,translate:"0 0"}],{duration:760,easing:ease});
        setTimeout(()=>old.remove(),900);
      }else old?.remove();
      last=performance.now();
    }
    function sync(){
      const visible=active&&!document.hidden;
      auto.textContent=playing?lang("Ⅱ  Tạm dừng","Ⅱ  Pause"):lang("▷  Trình chiếu","▷  Play");
      stage.classList.toggle("isPlaying",playing&&visible&&motion());
      const bg=stage.querySelector("video");
      if(bg){if(visible&&playing)bg.play().catch(()=>{});else bg.pause()}
      clearInterval(frame);
      if(playing&&visible)frame=setInterval(()=>{if(performance.now()-last>=5200)show(index+1)},300);
    }
    document.addEventListener("visibilitychange",sync);
    document.addEventListener("albumbeat",()=>{
      if(active&&!document.hidden&&playing&&performance.now()-last>=3200)show(index+1);
    });
    document.addEventListener("motionchange",e=>{playing=e.detail;sync()});
    auto.onclick=()=>{playing=!playing;last=performance.now();sync()};
    prev.onclick=()=>show(index-1);next.onclick=()=>show(index+1);
    full.onclick=async()=>{
      if(document.fullscreenElement)return document.exitFullscreen();
      if(stage.classList.contains("expanded")){stage.classList.remove("expanded");return}
      try{await stage.requestFullscreen()}catch{stage.classList.add("expanded")}
    };
    document.addEventListener("keydown",e=>{if(e.key==="Escape")stage.classList.remove("expanded")});
    let start;
    stage.addEventListener("touchstart",e=>{start=e.touches[0]},{passive:true});
    stage.addEventListener("touchend",e=>{
      if(!start)return;
      const dx=e.changedTouches[0].clientX-start.clientX;
      if(Math.abs(dx)>Math.max(55,Math.abs(e.changedTouches[0].clientY-start.clientY)))show(index-Math.sign(dx));
    });
    new IntersectionObserver(([entry])=>{
      active=entry.isIntersecting;
      root.classList.toggle("onStage",active);
      if(active&&index<0)show(0);
      sync();
    },{threshold:.15}).observe(stage);
    let step=-1,pending=false;
    addEventListener("scroll",()=>{
      if(!active||pending||document.fullscreenElement||stage.classList.contains("expanded"))return;
      pending=true;
      requestAnimationFrame(()=>{
        pending=false;
        const distance=root.offsetHeight-stage.offsetHeight;
        if(distance<=0)return;
        const n=Math.max(0,Math.min(notes.length-1,Math.floor(-root.getBoundingClientRect().top/distance*notes.length)));
        if(step!==n){step=n;show(Math.ceil(n*sources.length/notes.length))}
      });
    },{passive:true});
    sync();
    root.updatePhotos=nextSources=>{
      sources=nextSources;index=-1;
      if(active)show(0);
      else picture.replaceChildren();
    };
    return root;
  }

  function celebrate(kind,before,film){
    const specs={
      birthday:["Ước một điều nào","Make a wish","Thổi nến","Blow out candles","Điều ước đã được gửi đi!","Your wish is on its way!"],
      baby:["Một vòng mặt trời","One year of sunshine","Chạm vào trăng","Touch the moon","Chúc bé hay ăn chóng lớn!","Happy first birthday!"],
      opening:["Giờ khắc khai trương","Opening ceremony","Cắt băng","Cut the ribbon","Khai trương hồng phát!","To a bright beginning!"],
      graduate:["Ngày nhận bằng","Graduation day","Tung mũ","Throw the cap","Chào hành trình mới!","On to the next chapter!"],
      gala:["Đêm hội ánh sáng","A night of lights","Nâng ly","Raise a glass","Chúc mừng năm mới!","Happy New Year!"],
      anniversary:["Thước phim của chúng mình","Our memories","Mở cuộn phim","Roll the film","Vẫn cùng nhau","Still together"]
    };
    const [title,et,call,ec,result,er]=specs[kind];
    const scene=el("section","occasionMoment "+kind,before.parentNode);
    before.before(scene);
    const label=el("h2","",scene,lang(title,et));
    label.setAttribute("aria-live","polite");
    const stage=el("div","momentStage",scene);
    const glyph=el("div","momentGlyph",stage);
    const drawings={
      birthday:'<ellipse cx="80" cy="136" rx="71" ry="10" fill="#e5ba80"/><rect x="19" y="71" width="122" height="62" rx="13" fill="#ea9388"/><path d="M19 94h122v8H19" fill="#fcdbb7"/><path d="M19 87Q29 98 39 87Q50 105 60 87Q69 111 80 87Q92 98 102 87Q114 105 123 87Q130 98 141 87V68Q83 50 19 68Z" fill="#fff5dc"/><ellipse cx="80" cy="68" rx="61" ry="12" fill="#fff9ef"/><path d="M48 65V36M80 65V29M112 65V36" stroke="#cd736c" stroke-width="8"/><g fill="#fcac24" class="lit"><path d="M48 30q-11-3 0-20 10 17 0 20M80 23Q69 20 80 3q11 17 0 20M112 30q-11-3 0-20 10 17 0 20"/></g>',
      baby:'<g fill="#b8835b"><circle cx="46" cy="39" r="22"/><circle cx="114" cy="39" r="22"/><ellipse cx="80" cy="109" rx="36" ry="38"/><ellipse cx="42" cy="104" rx="15" ry="24"/><ellipse cx="118" cy="104" rx="15" ry="24"/></g><g fill="#d9a979"><ellipse cx="80" cy="60" rx="47" ry="40"/><circle cx="44" cy="136" r="20"/><circle cx="116" cy="136" r="20"/></g><ellipse cx="80" cy="72" rx="20" ry="15" fill="#fff1cb"/><g fill="#503025"><circle cx="59" cy="54" r="4"/><circle cx="101" cy="54" r="4"/><ellipse cx="80" cy="66" rx="7" ry="5"/></g><path fill="#58788c" d="M61 92l38 17V92l-38 17Z"/>',
      opening:'<path fill="#9a7770" d="M65 87L144 27 83 94Z"/><path fill="#edd5a6" d="M73 95L103 6 89 98Z"/><path d="M78 87l-21 32M78 87l-38 7" stroke="#c59135" stroke-width="8"/><g fill="none" stroke="#e2b451" stroke-width="9"><ellipse cx="27" cy="96" rx="20" ry="14"/><ellipse cx="49" cy="132" rx="14" ry="20"/></g><circle cx="78" cy="87" r="6" fill="#aa7737"/>',
      graduate:'<path d="M35 72v39q42 34 89 0V72" fill="#263961"/><path d="M0 66l80-36 80 36-80 34Z" fill="#132438"/><path d="M80 62l57 16v34" stroke="#ecbf61" stroke-width="4" fill="none"/><path d="M130 125l7-21 9 21" fill="#dd9e43"/><ellipse cx="80" cy="62" rx="8" ry="4" fill="#e6bc67"/>',
      gala:'<defs><g id="flute"><path d="M38 17h34v53q-17 26-34 0Z" fill="#fffc" stroke="#f8eac5" stroke-width="3"/><path d="M41 36h28v34q-14 19-28 0Z" fill="#eda73c"/><path d="M55 82v53m-16 0h32" stroke="#f5e7c6" stroke-width="4"/></g></defs><use href="#flute" transform="rotate(12 55 73)"/><use href="#flute" transform="translate(50 0) rotate(-12 55 73)"/>',
      anniversary:'<circle cx="80" cy="80" r="68" fill="#dec08b"/><circle cx="80" cy="80" r="62" stroke="#724c37" fill="#edd7b4" stroke-width="2"/><g fill="#38251c"><circle cx="80" cy="80" r="8"/><circle cx="80" cy="41" r="17"/><circle cx="43" cy="69" r="17"/><circle cx="117" cy="69" r="17"/><circle cx="104" cy="112" r="17"/><circle cx="56" cy="112" r="17"/></g>'
    };
    glyph.innerHTML='<svg viewBox="0 0 160 160" width="133" height="133" aria-hidden="true">'+drawings[kind]+'</svg>';
    glyph.setAttribute("aria-hidden","true");
    for(let i=0;i<6;i++){
      const part=el("i","part"+i,stage);
      part.style.setProperty("--n",i);
    }
    const play=el("button","celebrateBtn",scene,lang(call,ec));
    let release;
    play.onclick=()=>{
      release?.();
      scene.classList.remove("celebrated");
      void scene.offsetWidth;
      scene.classList.add("celebrated");
      label.textContent=lang(result,er);
      scatter(glyph,kind==="anniversary"?"heart":"confetti",34);
      if(kind==="anniversary")film?.scrollIntoView({behavior:motion()?"smooth":"instant"});
    };
    if(kind!=="birthday"||!navigator.mediaDevices?.getUserMedia||!window.AudioContext)return;
    const mic=el("button","micWish",scene,lang("Dùng micro để thổi","Blow using microphone"));
    const note=el("small","",scene,lang("Chỉ đo âm lượng trong 8 giây trên máy bạn. Không ghi âm.","Local volume detection for 8 seconds. No recording."));
    let attempt=0;
    mic.onclick=async()=>{
      if(release){release();return}
      const request=++attempt;
      let stream,ctx,timer,raf;
      release=()=>{
        attempt++;
        clearTimeout(timer);cancelAnimationFrame(raf);
        stream?.getTracks().forEach(track=>track.stop());
        ctx?.close().catch(()=>{});
        release=null;
        note.textContent=lang("Micro đã tắt.","Microphone off.");
        mic.textContent=lang("Dùng micro để thổi","Blow using microphone");
      };
      try{
        mic.textContent=lang("Hủy","Cancel");
        stream=await navigator.mediaDevices.getUserMedia({audio:true});
        if(request!==attempt){stream.getTracks().forEach(t=>t.stop());return}
        ctx=new AudioContext();
        const meter=ctx.createAnalyser();
        ctx.createMediaStreamSource(stream).connect(meter);
        const data=new Uint8Array(512);
        let loud=0;
        mic.textContent=lang("Dừng micro","Stop microphone");
        note.textContent=lang("Thổi nhẹ vào micro trong 8 giây tới.","Blow softly into the microphone within 8 seconds.");
        const read=()=>{
          meter.getByteTimeDomainData(data);
          let power=0;
          for(const value of data)power+=(value-128)**2;
          loud=power/data.length>150?loud+1:0;
          if(loud>=5)play.click();else raf=requestAnimationFrame(read);
        };
        timer=setTimeout(()=>release?.(),8000);
        read();
      }catch{
        if(request!==attempt)return;
        release();
        note.textContent=lang("Không dùng được micro. Bạn có thể bấm Thổi nến.","Microphone unavailable. Tap Blow out candles instead.");
      }
    };
    addEventListener("pagehide",()=>release?.());
    document.addEventListener("visibilitychange",()=>{if(document.hidden)release?.()});
  }
  function wedding(){
    const cfg=window.DEFAULT_WEDDING_CONFIG,shop=cfg?.shop;
    if(!shop)return;
    const gate=get("guestGateScreen"),cover=get("coverPhoto");
    const seal=get("openEnvelopeBtn");
    dragHandle(seal,()=>seal.click());
    const series=shop.series;
    const names=cfg.hero.coupleNames;
    if(!shop.inviteKey&&!shop.teaser){
      const repeat=el("button","repeatEdition",document.body,lang("↻ Xem lại","↻ Replay"));
      repeat.onclick=()=>{
        if(!motion())weddingMotion.playPreview();
        get("reopenEnvelopeBtn").click();
        seal.click();
      };
    }
    const paper=Folio.plan(shop.id);
    paper.offer=shop.offer;
    const front=el("div","atelierFront",gate);
    if(shop.tier.liveWedding)el("div","signatureToday",front,lang("Chúc mừng ngày thành hôn","Happy wedding day"));
    const sheet=el("div","atelierSheet",front);
    const title=shop.occasion||lang("Thiệp cưới","Wedding");
    sheet.innerHTML=Folio.design(paper,{name:names,title,date:cfg.envelope.dateText,photo:cfg.hero.backgroundImage,live:true});
    const print=sheet.querySelector(".folioImg");
    const sync=()=>{
      print.src=cover.src||cfg.hero.backgroundImage;
      sheet.querySelector(".folio").classList.toggle("illustrated",paper.painted&&!shop.customPhoto);
    };
    sync();
    document.addEventListener("coverchange",sync);
    new MutationObserver(sync).observe(cover,{attributes:true,attributeFilter:["src"]});
    const actions=el("div","atelierButtons",front);
    const open=el("button","openEdition",actions,lang("Mở thiệp  ↑","Open invitation  ↑"));
    const updateHint=()=>{
      const action=Folio.openingAction(shop.opening);
      open.textContent=motion()?lang(...action)+" ↑":lang("Mở thiệp","Open invitation");
      open.setAttribute("aria-label",lang("Mở thiệp","Open invitation")+" · "+lang(...action));
    };
    updateHint();
    document.addEventListener("motionchange",updateHint);
    new MutationObserver(updateHint).observe(document.documentElement,{attributes:true,attributeFilter:["data-opening"]});
    open.onclick=()=>get("skipGuest").click();
    dragHandle(open,open.onclick);
    const enter=el("button","enterGuest",actions,lang("Nhập tên khách mời","Personalize my invitation"));
    const close=el("button","returnCover",gate.querySelector(".cover-content"),lang("← Trở về bìa","← Back to cover"));
    enter.onclick=()=>{gate.classList.add("withForm");get("gateGuestName").focus()};
    close.onclick=()=>{gate.classList.remove("withForm");enter.focus()};
    if(series){
      const group=paper.sequence;
      const order=[
        ["story","invitation","events","gallery"],["invitation","film","gallery","story"],
        ["gallery","story","invitation","events"],["events","invitation","gallery","film"],
        ["invitation","story","events","gallery"],["film","story","events","invitation"]
      ][group];
      const ids=[...new Set([...order,"invitation","story","events","concierge","film","gallery","rsvp","gifts"])];
      ids.forEach((id,i)=>get(id)?.style.setProperty("order",i*2+4,"important"));
      document.querySelectorAll(".section").forEach((section,i)=>{
        section.style.setProperty("--chapter",'"'+String(ids.indexOf(section.id)+1).padStart(2,"0")+'"');
      });
    }
    seal.addEventListener("click",()=>{
      if(!motion()||shop.objectOpened)return;
      const host=get("envelopeScreen");
      if(paperOpening(host,shop.opening,paper,photos))return;
      if(shop.opening==="camera"){
        lens(host,shop.opening,cfg.hero.backgroundImage,names);
        return;
      }
      if(shop.opening==="bloom")scatter(seal,"petal",50);
      else if(shop.id===1 && shop.opening==="envelope")scatter(seal,"petal",8);
      else scatter(seal,"wax");
    });
    const photos=cfg.gallery.photos.map(p=>p.src);
    // A purchased invitation must never mix its owner's photos with demo couples.
    if((shop.inviteKey||shop.personal)&&!shop.album)photos.length=0;
    if(shop.customPhoto&&!photos.includes(cfg.hero.backgroundImage))photos.unshift(cfg.hero.backgroundImage);
    const reelPhotos=photos.slice();
    if(shop.tier.chapters&&(shop.inviteKey||shop.personal)&&photos.length<3){
      for(const print of [0,1,2,3]){
        if(reelPhotos.length>=4)break;
        const holder=document.createElement("template");
        holder.innerHTML=Folio.journeyPrint(paper.id,print);
        reelPhotos.push(holder.content.firstElementChild);
      }
    }
    const titles=document.documentElement.lang==="en"?["When we met","Together","The proposal","Our wedding"]:cfg.story.milestones.map(m=>m.title);
    const reel=shop.tier.chapters && chapters(get("gallery"),reelPhotos,titles,series||(paper.signature==="film"?"cinema":["press","instant","orbit","garden","cinema"][shop.group]),shop.film?cfg.film.videoFile:null);
    if(reel){
      reel.style.order=series?Number(get("gallery").style.order)-1:6;
      const initial=cfg.gallery.photos.map(p=>p.src);
      if(!shop.inviteKey&&!shop.personal)document.addEventListener("coverchange",()=>{
        const list=shop.customPhoto?[cfg.hero.backgroundImage,...initial]:initial;
        reel.updatePhotos([...new Set(list)]);
      });
    }
    {
      const flowers=el("div","bloomRail",get("hero"));
      flowers.setAttribute("aria-hidden","true");
      for(let i=0;i<12;i++)el("i","",flowers).style.setProperty("--n",i);
    }
    if(!shop.inviteKey&&!shop.teaser){
      const button=el("button","playWedding",gate,lang("▷ Xem chuyển cảnh","▷ Play opening"));
      button.onclick=()=>{
        if(!motion())weddingMotion.playPreview();
        get("skipGuest").click();
      };
    }
  }
  document.addEventListener("DOMContentLoaded",wedding);
  return {scatter,lens,paperOpening,chapters,celebrate,dragHandle,followAudio};
})();
