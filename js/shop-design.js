(() => {
  const id = Number(new URL(location.href).searchParams.get("design"));
  if (!Number.isInteger(id) || id < 1 || (id > 100 && (id < 221 || id > 280+Folio.signatures.length))) return;
  const root = document.documentElement;
  const paper=Folio.plan(id);

  const editionIndex=id-221;
  const series=editionIndex>=0&&id<=250?["press","orbit","instant","silk","garden","cinema"][editionIndex%6]:"";
  if(series)root.dataset.series=series;
  const group = (id - 1) % 5;
  const variant = Math.floor((id - 1) / 5);
  let params = location.hash.slice(1);
  if (params==="embedded") {
    try { params = window.parent.currentCardFields; } catch { params = ""; }
    if (!params) { document.body.replaceChildren(); return; }
  }
  const fields = new URLSearchParams(params);
  const config = window.DEFAULT_WEDDING_CONFIG;
  const offer=fields.get("offer");
  paper.offer=offer==="legacy"?null:Number(offer)||Folio.finish(paper).price;
  const tier=Folio.packageFor(paper.offer);
  Folio.theme(paper);
  if(!tier.video){
    document.getElementById("film").hidden=true;
    document.querySelector('#mainNav a[href="#film"]')?.remove();
  }
  config.gallery.photos=config.gallery.photos.slice(0,tier.photos);

  const openingModes = Object.keys(Folio.openingNames);
  const coverModes = ["split", "reverse", "floating", "stacked", "arched"];
  const heroModes = ["centered", "left-editorial", "right-editorial", "arch-frame", "pastel-card"];
  const flowModes = ["classic", "photo-first", "story-lead", "event-first", "modern-mix"];
  const fontModes = ["calligraphy", "editorial", "magazine", "clean-modern", "classic-serif"];
  const coupleModes = ["side-by-side", "stacked-cards", "arch-duet", "oval-medallion"];
  const eventsModes = ["grid-cards", "vertical-timeline", "pill-bordered", "ticket-cards"];
  const countdownModes = ["glass-pills", "minimal-line", "round-medals", "soft-blocks"];
  const headerModes = ["transparent-top", "glass-pill", "minimal-bar", "centered-brand"];
  const galleryModes = ["classic", "polaroid", "arch-grid", "circle-grid", "mosaic"];
  const storyModes = ["timeline", "grid-two", "horizontal", "scrapbook"];
  const collections = ["romantic", "minimal", "garden", "heritage", "modern"];
  const reveals = ["rise", "turn", "unfold", "swing", "glow", "slide", "arc", "spread", "wave", "spiral"];
  const kickers = [
    "THIỆP THÀNH HÔN",
    "SAVE THE DATE",
    "LỄ VU QUY",
    "TRÂN TRỌNG KÍNH MỜI",
    "HẸN NGÀY CHUNG ĐÔI",
    "THƯ MỜI HÔN LỄ",
    "NGÀY ĐÔI MÌNH",
    "CHUNG ĐÔI",
    "LỜI MỜI YÊU",
    "OUR WEDDING"
  ];

  const isHex = v => /^#[0-9a-f]{6}$/i.test(v || "");
  const ink = isHex(fields.get("ink")) ? fields.get("ink") : paper.ink;
  const accent = isHex(fields.get("accent")) ? fields.get("accent") : paper.metal;
  const ground = isHex(fields.get("ground")) ? fields.get("ground") : paper.paper;
  if(tier.level>=1&&fields.get("customPalette")==="1"){
    Object.assign(paper,{ink,metal:accent,paper:ground,silk:ground});
    Folio.theme(paper);
  }

  const pick = (list, val, fallbackIdx) => list.includes(val) ? val : list[fallbackIdx % list.length];
  const layout = paper.form;
  const opening = openingModes.includes(fields.get("opening")) ? fields.get("opening") : Folio.openingFor(paper);
  const cover = pick(coverModes, fields.get("cover"), group * 2 + variant * 3);
  const hero = pick(heroModes, fields.get("hero"), group * 3 + variant);
  const flow = pick(flowModes, fields.get("flow"), paper.signature?paper.sequence:group + variant * 4);
  const font = pick(fontModes, fields.get("font"), group * 2 + variant);
  const couple = pick(coupleModes, fields.get("couple"), group + variant * 3);
  const events = pick(eventsModes, fields.get("events"), group * 2 + variant);
  const countdown = pick(countdownModes, fields.get("countdown"), group + variant * 2);
  const header = pick(headerModes, fields.get("header"), group * 3 + variant);
  const gallery = pick(galleryModes, fields.get("gallery"), group * 3 + variant * 2);
  const story = pick(storyModes, fields.get("story"), group + variant * 3);
  const rawEff = fields.has("effect") ? Number(fields.get("effect")) : NaN;
  const effectIndex = Number.isInteger(rawEff) && rawEff >= 0 && rawEff < 10
    ? rawEff
    : Folio.signatureFor(id)?.effectIndex ?? (group * 2 + variant * 7) % 10;

  root.dataset.collection = collections[group];
  root.dataset.design = String(id);
  const scenes = ["blossom", "coast", "rose", "lotus", "silk"];
  root.dataset.scene = pick(scenes, fields.get("backdrop"), group + variant * 3);
  root.dataset.layout = layout;
  root.dataset.opening = opening;
  root.dataset.cover = cover;
  root.dataset.hero = hero;
  root.dataset.flow = flow;
  root.dataset.font = font;
  root.dataset.couple = couple;
  root.dataset.events = events;
  root.dataset.countdown = countdown;
  root.dataset.header = header;
  root.dataset.gallery = gallery;
  root.dataset.story = story;
  root.dataset.variant = String(variant);
  root.dataset.effect = String(effectIndex);
  root.dataset.reveal = reveals[variant%reveals.length];
  root.style.setProperty("--design-ink", ink);
  root.style.setProperty("--design-accent", accent);
  root.style.setProperty("--design-ground", ground);

  const edition = (fields.get("edition") || "preview").slice(0, 100);
  const inviteKey = !Folio.pages && /^invite-[A-Za-z0-9_-]+$/.test(edition) ? edition.slice(7) : "";
  const personal = Folio.pages?"":fields.get("personal") || "";
  const prefix = inviteKey ? "/shop/api/media/"+inviteKey+"/" :
      /^[A-Za-z0-9_-]+$/.test(personal) ? "/shop/api/personal/"+personal+"/" : "";
  const slots = prefix ? (fields.get("slots")||"").split(",") : [];
  config.shop = {
    guest:fields.get("guest"),note:fields.get("note"),side:fields.get("side"),
    id, tier, paper, offer:paper.offer, series, group, variant, ink, accent, ground, music:"piano", language:fields.get("lang"),
    layout, opening, cover, hero, flow, font,
    couple, events, countdown, header, gallery, story,
    effectIndex, scope: id + "-" + edition, inviteKey, personal: Boolean(personal)
  };
  if(personal&&edition==="review"){
    config.shop.reviewSection=fields.get("reviewSection");
    config.shop.reviewPage=Number(fields.get("reviewPage"))||0;
  }
  if(edition==="preview"&&!personal&&!inviteKey&&["hero","letter","events","story","gallery","reply"].includes(fields.get("sampleSection"))){
    config.shop.sampleSection=fields.get("sampleSection");
  }
  config.shop.teaser=edition==="teaser";
  if(config.shop.teaser)config.shop.music="off";
  config.theme = "shop";

  function photoSettings(settings){
    const defaults=["zoom","drift","shine","sway"];
    root.dataset.photoFx=[...defaults,"still"].includes(settings.photoFx)?settings.photoFx:defaults[(id-1)%4];
    root.dataset.tone=["warm","film","mono"].includes(settings.tone)?settings.tone:"natural";
  }
  photoSettings({});
  function replayLatest(){
    if(window.weddingMotion.enabled)document.querySelector(".repeatEdition")?.click();
  }
  // Same-origin postMessage bridge: live local cover photo preview + instant opening switcher
  window.addEventListener("message", e => {
    if (e.source !== parent || e.origin !== location.origin || !e.data || typeof e.data !== "object") return;
    if (e.data.type === "photo-settings")photoSettings(e.data);
    if (e.data.type === "nep-custom-photo" && typeof e.data.dataUrl === "string" && (!e.data.dataUrl||e.data.dataUrl.startsWith("data:image/"))) {
      const url = e.data.dataUrl || originalCover;
      const coverImg = document.getElementById("coverPhoto");
      if (coverImg) coverImg.src = url;
      const heroBg = document.getElementById("heroBg");
      if (heroBg) heroBg.style.backgroundImage = `url("${url}")`;
      config.hero.backgroundImage = url;
      config.shop.customPhoto = !!e.data.dataUrl;
      document.dispatchEvent(new Event("coverchange"));
    } else if (e.data.type === "nep-set-opening" && openingModes.includes(e.data.opening)) {
      root.dataset.opening = e.data.opening;
      config.shop.opening = e.data.opening;
      if(!inviteKey && window.weddingMotion?.enabled && !config.shop.teaser){
        const gate=document.getElementById("guestGateScreen");
        if(!gate.classList.contains("is-hidden")) document.getElementById("skipGuest").click();
        else {
          const screen=document.getElementById("envelopeScreen");
          if(screen.classList.contains("is-hidden"))replayLatest();
          else {
            screen.addEventListener("openingfinished",replayLatest,{once:true});
          }
        }
      }
      const envHint = document.querySelector(".envelope-hint");
      if (envHint) envHint.textContent = openHints[e.data.opening];
    }
  });

  const smallCover=config.shop.teaser||navigator.connection?.saveData||navigator.deviceMemory<=2;
  config.hero.backgroundImage="images/"+paper.photo+(smallCover?"-small":"")+".jpg";
  const english = config.shop.language === "en";
  if (id === 1) {
    Object.assign(config.invitation, {
      title: english ? "A LETTER FOR YOU" : "LÁ THƯ GỬI BẠN",
      greeting: english ? "Dear friends and family," : "Gửi những người thương mến,",
      message: english
        ? "We tucked a little spring into this letter. We hope you’ll join us at our wedding, raise a glass and stay for a few more stories."
        : "Chúng mình ép một nhành hoa vào trang thư này, gửi cùng lời mời bạn đến dự lễ cưới. Mong hôm ấy được ngồi gần nhau, cùng nâng ly và kể thêm vài câu chuyện cũ."
    });
    config.hero.quote = english ? "“Let’s bring flowers home on ordinary days, too.”" : "“Sau này, cả những ngày bình thường mình cũng mua hoa về nhà nhé.”";
    config.gallery.title = english ? "OUR DAYS TOGETHER" : "NHỮNG NGÀY BÊN NHAU";
    config.gallery.subtitle = english ? "Tap a print to see it up close." : "Chạm vào từng tấm ảnh để xem trọn khung hình.";
  }
  if(!inviteKey&&!personal){
    // These short narratives belong to the store samples, never to a paid invitation.
    if(!english&&id!==1){
      const stories=[
        [
          ["Mùa cũ bên hiên","Hôm ấy cả nhà bận gói bánh. Hai đứa được giao rửa lá rồi ngồi nói chuyện đến khi nước trong chậu nguội hẳn."],
          ["Một chỗ ngồi quen","Từ Tết ấy, mâm cơm nhà mình thường có thêm một chiếc bát và một đôi đũa."],
          ["Lời thưa","Chúng mình tập nói suốt quãng đường về. Đến cửa, mẹ đã cười hỏi bao giờ cho mẹ ăn cưới."],
          ["Ngày hai họ gặp nhau","Trầu cau đã sẵn, trà vừa pha. Mời bạn về cùng chúng mình trong ngày vui của hai gia đình."]
        ],[
          ["Điệu nhạc đầu tiên","Sàn nhảy đã đông người, còn hai đứa đứng một góc tranh luận xem ai sẽ là người bước chân trái trước."],
          ["Buổi tập tối thứ Sáu","Chúng mình kê bàn ghế gọn vào góc nhà. Chỉ cần một khoảng sàn nhỏ là đủ cho cả buổi tối."],
          ["Điệu valse","Khi bản nhạc dừng, một người vẫn nắm tay người kia. Chiếc nhẫn nhỏ đã nằm sẵn trong túi áo."],
          ["Mở màn","Chúng mình đã tập xong điệu nhảy đầu tiên. Mong bạn ở đó, kể cả khi hai đứa lỡ bước sai nhịp."]
        ],[
          ["Cuộn phim đầu","Cả cuộn phim chỉ có một tấm chụp chung. Hai đứa đứng nép bên cửa kính, cười đến nhắm cả mắt."],
          ["Chuyện ngày thường","Từ đó, cuối tuần nào mình cũng chụp một tấm. Có hôm chỉ là hai cốc cà phê đặt cạnh nhau."],
          ["Bức ảnh lấy liền","Mặt sau tấm ảnh có một dòng chữ viết tay. Mình đã đọc đi đọc lại trước khi gật đầu."],
          ["Khung hình còn thiếu","Lần này, chúng mình mong được chụp một tấm thật đông đủ, có cả bạn đứng bên cạnh."]
        ],[
          ["Mùa hoa năm ấy","Một cơn gió thổi cánh hoa rơi đầy lên chiếc ô. Hai đứa đi chung một đoạn rồi cùng lỡ chuyến xe."],
          ["Cây cầu nhỏ","Mỗi lần trở lại, chúng mình đều dừng giữa cầu và chụp một bức ảnh từ cùng một góc."],
          ["Điều ước","Dưới tán cây cũ, chúng mình hẹn sẽ còn cùng nhau trở lại đây rất nhiều mùa nữa."],
          ["Hoa lại nở","Mùa hoa này, mời bạn đến chung vui và cùng chúng mình lưu lại một kỷ niệm mới."]
        ],[
          ["Chuyến tàu sớm","Hai chiếc vé ngồi cạnh nhau, hai chiếc ba lô cùng màu và cả một buổi sáng để kể chuyện trên đường ra biển."],
          ["Bản đồ gấp tư","Chúng mình đánh dấu những nơi muốn đi. Mỗi lần mở bản đồ lại có thêm một nét bút chì."],
          ["Bên bờ nước","Khi thủy triều rút, chúng mình viết lên cát ngày dự định về chung một nhà."],
          ["Bến hẹn","Ngày ấy đã được in lên tấm thiệp này. Mong bạn cùng đến đón một hành trình mới với chúng mình."]
        ],[
          ["Quán bên đồi","Quán chỉ còn một chỗ trống ở chiếc bàn cạnh cửa sổ. Một lời hỏi ngồi cùng đã mở đầu cho câu chuyện của hai đứa."],
          ["Con dốc nhỏ","Đường về có hai lối. Chúng mình cứ chọn lối vòng qua rặng thông để được đi bên nhau lâu hơn."],
          ["Một sớm mù sương","Cả ngọn đồi khuất sau màn sương. Mình chỉ thấy bàn tay trước mặt và chiếc nhẫn bé xíu."],
          ["Về cùng một nhà","Bàn tiệc đã dành sẵn chỗ cho bạn. Mời bạn đến nghe chúng mình kể tiếp câu chuyện bên đồi."]
        ]
      ];
      const story=stories[Folio.journeyFor(id)];
      config.story.milestones.forEach((item,i)=>{
        if(story[i])[item.title,item.description]=story[i];
      });
    }
    // Preview addresses match the existing map buttons.
    config.events.items[0].location=english?"Bride’s home · Sơn Động, Bắc Giang":"Tư gia nhà gái · Sơn Động, Bắc Giang";
    config.events.items[1].location=english?"Groom’s home · Cầu Giấy, Hà Nội":"Tư gia nhà trai · Cầu Giấy, Hà Nội";
    const image=n=>"images/hanoi-"+n+"-small.jpg";
    // Only samples use these shoots. Customer albums retain the owner's sequence.
    const shoots=[
      ["vow-3","wedding-10","vow-4","wedding-5","hanoi-7","hanoi-9"],
      ["hanoi-5","hanoi-1","hanoi-0","hanoi-9","hanoi-7","hanoi-6"],
      ["hanoi-3","hanoi-7","wedding-10","hanoi-9","wedding-5","hanoi-8"],
      ["wedding-1","wedding-0","wedding-6","wedding-10","wedding-4","wedding-2"],
      ["vow-2","hanoi-8","wedding-9","wedding-5","hanoi-9","vow-1"],
      ["vow-8","vow-1","wedding-7","wedding-3","wedding-2","wedding-8"]
    ];
    const shoot=shoots[Folio.journeyFor(id)];
    const frame=n=>"images/"+shoot[n%shoot.length]+"-small.jpg";
    config.story.milestones.forEach((item,i)=>item.image=id===1?image([1,4,9,0][i%4]):frame([0,1,3,2][i%4]));
    config.gallery.photos.forEach((item,i)=>{
      item.src=id===1?image([6,0,3,9][i%4]):frame(i);
      item.caption=(english?"Moment ":"Khoảnh khắc ")+String(i+1).padStart(2,"0");
    });
    if (id === 1) {
      const captions = english ? ["Side by side", "In bloom", "A kiss", "Under the veil"]
        : ["Sánh đôi", "Dưới vòm hoa", "Nụ hôn", "Dưới khăn voan"];
      config.gallery.photos.forEach((photo,i)=>photo.caption=captions[i] || photo.caption);
      const memories = english ? [
        ["The first spring", "It started with a walk. By the time we said goodbye, we had already planned another."],
        ["A little ritual", "One of us brought flowers on Sundays. The other always had a vase ready."],
        ["Between the pages", "A pressed flower and a small handwritten note were waiting in my book. “Will you marry me?”"],
        ["Our wedding day", "Now we’re writing to you. We’d love to have you with us when we say our vows."]
      ] : [
        ["Mùa xuân đầu tiên", "Lần đầu đi dạo cùng nhau, hai đứa cứ chọn đường xa hơn một chút. Chưa kịp về đến nhà đã hẹn gặp lại."],
        ["Hoa ngày Chủ nhật", "Chẳng nhớ từ bao giờ, cứ cuối tuần là một người mua hoa, một người ở nhà rửa sẵn chiếc bình nhỏ."],
        ["Giữa hai trang sách", "Cạnh nhành hoa ép là một mẩu giấy viết tay, vỏn vẹn một câu hỏi. “Mình cưới nhau nhé?”"],
        ["Ngày mình thành đôi", "Lần này, hai đứa cùng ngồi viết thư. Và lá thư bạn đang đọc là lời mời đến chung vui trong ngày chúng mình thành vợ chồng."]
      ];
      config.story.milestones.forEach((m,i)=>{
        if (memories[i]) [m.title,m.description]=memories[i];
      });
    }
    document.getElementById("groomPhoto").src=image(2);
    document.getElementById("bridePhoto").src=image(7);
    document.getElementById("groomPhoto").style.objectPosition="76% center";
  }
  if ((inviteKey && fields.get("photo")==="1") || slots.includes("cover")) {
    config.hero.backgroundImage = prefix+"cover";
    config.shop.customPhoto = true;
  }
  if(inviteKey || personal){
    const svg=(paper.signature?Folio.signatureScene(id):Folio.landscape(Folio.journeyFor(id))).replace("<svg ",'<svg xmlns="http://www.w3.org/2000/svg" ');
    const illustration="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg);
    if(!config.shop.customPhoto)config.hero.backgroundImage=illustration;
    config.gallery.photos=[];
    config.story.milestones.forEach(m=>m.image=config.hero.backgroundImage);
    for(const side of ["groom","bride"]){
      if(!slots.includes(side))document.getElementById(side+"Photo").src=illustration;
    }
  }
  const originalCover=config.hero.backgroundImage;
  config.hero.kicker = paper.signature?paper.title:kickers[(group * 3 + variant * 7) % kickers.length];
  if(paper.signature&&!inviteKey&&!personal){
    const words=[
      ["Qua bao cánh cửa, điều em mong nhất vẫn là thấy anh ở phía bên kia.","Of all the doors I’ve opened, my favorite is the one you’re behind."],
      ["Mình cùng trồng một khu vườn, để mỗi năm lại có thêm một mùa hoa.","Let’s plant a garden and count our years in flowers."],
      ["Mùa hoa năm ấy, anh đi chậm lại để được qua cầu cùng em.","That spring, I slowed my steps so we could cross the bridge together."],
      ["Mai này, lúc nắm tay nhau, mình sẽ nghe hai chiếc nhẫn khẽ chạm.","From now on, our rings will touch each time we hold hands."],
      ["Hôm ấy mình đi dọc bờ biển, cứ mong con đường dài thêm một chút.","We walked along the shore, wishing the beach would stretch a little farther."],
      ["Hôm nay hai họ chung vui, từ nay hai đứa chung nhà.","Two families gather today as we make a home together."],
      ["Lá thư đầu em viết là lời hẹn. Lá thư này là lời mời đến chung vui.","Our first letter made a date. This one invites you to our wedding."],
      ["Trên chuyến bay ấy, em đã đổi chỗ bên cửa sổ để được ngồi cạnh anh.","On that flight I traded my window seat for the one next to you."],
      ["Nếu được xem lại từ đầu, em vẫn muốn ngồi cạnh anh.","If we could replay it all, I’d still choose the seat next to you."],
      ["Ngày xửa ngày xưa, có hai người tình cờ gặp nhau. Trang tiếp theo, mời bạn cùng viết.","Once upon a time, two strangers met. Come write the next page with us."]
    ];
    config.hero.quote="“"+words[paper.chapter][Number(english)]+"”";
  }
  config.film.poster = config.hero.backgroundImage;

  const coverKicker = document.querySelector(".cover-kicker");
  if (coverKicker) coverKicker.textContent = config.hero.kicker;

  // Customize opening button copy subtly per opening mode
  const openHints = {
    envelope: "Chạm vào dấu sáp để mở phong bì",
    curtain: "Chạm để vén rèm lụa mở thiệp",
    doors: "Chạm để mở cánh cửa đón mừng",
    fold: "Chạm để mở lá thư gấp 3 cánh",
    bloom: "Chạm để đón khoảnh khắc nở hoa",
    camera:"Chạm để in ảnh kỷ niệm",
    book:"Chạm để lật trang đầu tiên",
    slip:"Chạm để rút tấm thiệp khỏi bao giấy",ribbon:"Chạm để tháo dải lụa",
    seal:"Chạm để bóc ấn nổi",blinds:"Chạm để lật từng nan ảnh",
    fan:"Chạm để xòe quạt giấy",lantern:"Chạm để thắp đèn hoa đăng",
    trellis:"Chạm để mở cổng hoa",contact:"Chạm để tráng dải ảnh",
    gate:"Chạm để mở cổng sắt dinh thự",veil:"Chạm để vén mạng voan lụa",
    foil:"Chạm để đón ánh đèn ép kim"
  };
  const envHint = document.querySelector(".envelope-hint");
  if (envHint) envHint.textContent = openHints[opening] || openHints.envelope;
  config.envelope.subtitle = openHints[opening] || openHints.envelope;

  // Hide the "ivory" (Kem Ngà & Đen Than) theme option inside shop designs so no black theme appears
  document.querySelectorAll('[data-set-theme="ivory"]').forEach(el => { el.hidden = true; });

  const names = (fields.get("names") || "").trim().slice(0, 90) || config.hero.coupleNames;
  const day = fields.get("date") || "";
  config.shop.weddingDay=day||config.hero.countdownTarget?.slice(0,10);
  config.shop.sample=edition==="preview";
  // A customer can try a plan's opening before entering a date.
  let extra={};
  try{extra=JSON.parse(fields.get("extra")||"{}")}catch{}
  if(!extra||typeof extra!=="object")extra={};
  config.shop.music=config.shop.teaser?"off":extra.music||"piano";
  if(config.shop.music==="localPreview"){
    const trial=fields.get("trialAudio");
    if(tier.mp3&&!personal&&!inviteKey&&trial?.startsWith("blob:"+location.origin+"/"))config.shop.mp3=trial;
    else config.shop.music="off";
  }
  photoSettings(extra);
  const defaultIntro=paper.signature==="film"?"movie":"paper";
  Object.assign(config.shop,{mode:extra.mode,intro:tier.intro?(extra.intro||defaultIntro):"paper",effect:extra.effect});
  if (names) {
    const partners = names.split(/\s*[&+]\s*|\s+và\s+/i).map(s => s.trim()).filter(Boolean);
    const initials = partners.slice(0, 2).map(s => Array.from(s.split(/\s+/).pop())[0]).join(" & ");
    config.hero.coupleNames = names;
    config.envelope.coupleNames = names;
    config.footer.signature = names;
    config.invitation.groomFamily.fullName = partners[0] || names;
    config.invitation.brideFamily.fullName = partners[1] || "Cô dâu";
    document.querySelectorAll(".brand-monogram,.wax-seal-monogram,.footer-monogram").forEach(el => el.textContent = initials);
  }
  const gifts = document.querySelector("#gifts .gifts-grid");
  function showWishLink() {
    const wish = document.createElement("a");
    wish.href = "#rsvp";
    wish.className = "btn btn-primary";
    wish.textContent = "Gửi lời chúc";
    gifts.replaceChildren(wish);
    config.gifts.subtitle = "Sự hiện diện và lời chúc của bạn là món quà quý giá nhất với hai đứa.";
  }
  const date = new Date(day + "T12:00:00+07:00");
  if (!names || !/^\d{4}-\d{2}-\d{2}$/.test(day) || Number.isNaN(date.getTime())) {
    // Catalog covers have no owner. Skip the standalone wedding's bank and QR placeholders.
    if (gifts && !inviteKey && !personal) showWishLink();
    return;
  }

  const venue = (fields.get("venue") || "").trim().slice(0, 240);
  const dayLabel = date.toLocaleDateString("vi-VN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Ho_Chi_Minh"
  });
  const partners = names.split(/\s*[&+]\s*|\s+và\s+/i).map(s => s.trim()).filter(Boolean);
  const initials = partners.slice(0, 2).map(s => Array.from(s.split(/\s+/).pop())[0]).join(" & ");
  const time = venue.match(/\b([01]?\d|2[0-3])\s*[:h]\s*([0-5]\d)\b/i);
  const hhmm = time ? time[1].padStart(2, "0") + ":" + time[2] : "00:00";

  Object.assign(config.shop, { initials, dayLabel, venue });
  Object.assign(config.hero, {
    coupleNames: names,
    summary: dayLabel,
    countdownTarget: day + "T" + hhmm + ":00+07:00"
  });
  Object.assign(config.envelope, {
    coupleNames: names,
    dateText: day.split("-").reverse().join(" • ")
  });
  config.footer.signature = names;
  config.film.eyebrow = "Wedding Film • " + day.slice(0, 4);
  config.rsvp.initialWishes = [];
  config.rsvp.subtitle = "Mời bạn xác nhận tham dự và gửi lời chúc đến hai đứa.";
  config.invitation.groomFamily.fullName = partners[0];
  config.invitation.brideFamily.fullName = partners[1] || "Cô dâu";

  const dateCode = day.replaceAll("-", "");
  config.events.items = [{
    id: "ceremony",
    badge: "Hôn lễ",
    title: "Lễ thành hôn",
    time: dayLabel,
    location: venue,
    mapUrl: "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(venue),
    buttonText: "Xem bản đồ",
    allDay: !time,
    isoStart: time ? dateCode + "T" + hhmm.replace(":", "") + "00" : dateCode
  }];
  config.concierge.items = [{ title: "Đón khách", detail: venue, meta: dayLabel }];
  config.story.milestones.forEach((m, i) => {
    m.date = i === 3 ? config.envelope.dateText : "";
  });

  if (typeof extra.occasion==="string" && extra.occasion) {
    const occasion = extra.occasion.slice(0,30);
    config.shop.occasion=occasion;
    config.hero.kicker=occasion.toLocaleUpperCase("vi");
    if (coverKicker) coverKicker.textContent="Thiệp mời "+occasion.toLocaleLowerCase("vi");
    config.invitation.subtitle="Trân trọng kính mời bạn đến dự "+occasion.toLocaleLowerCase("vi");
    config.events.title="THỜI GIAN & ĐỊA ĐIỂM";
    config.events.items[0].title=occasion;
    config.events.items[0].badge=occasion==="Lễ vu quy"?"Nhà gái":occasion==="Lễ tân hôn"?"Nhà trai":"Hai gia đình";
  }


  if (tier.mp3 && config.shop.music==="upload" && slots.includes("music")) config.shop.mp3=prefix+"music";
  if (tier.video && slots.includes("film")) {
    config.film.useHeroVideo=true;
    config.shop.film=true;
    config.film.videoFile=prefix+"film";
  }
  for (const side of ["groom","bride"]) {
    if(slots.includes(side)) document.getElementById(side+"Photo").src=prefix+side;
  }
  const album=[...new Set([...String(extra.album||"").split(","),...slots])]
    .filter(slot=>/^photo[0-9]{1,2}$/.test(slot)&&slots.includes(slot)).slice(0,tier.photos);
  if (album.length) {
    config.shop.album=true;
    config.gallery.photos=album.map((slot,i)=>({id:slot,src:prefix+slot,caption:"Khoảnh khắc "+(i+1)}));
    if(!config.shop.customPhoto&&!paper.painted){
      config.hero.backgroundImage=config.gallery.photos[0].src;
      config.film.poster=config.hero.backgroundImage;
    }
  }else if(inviteKey || personal){
    document.getElementById("gallery").hidden=true;
    document.querySelector('#mainNav a[href="#gallery"]')?.remove();
    if(!config.shop.film){
      document.getElementById("film").hidden=true;
      document.querySelector('#mainNav a[href="#film"]')?.remove();
    }
  }
  config.story.milestones.forEach((m,i)=>{
    if (album.length) m.image=prefix+album[i%album.length];
    if (extra["story"+(i+1)]) m.description=extra["story"+(i+1)];
  });

  document.querySelectorAll(".brand-monogram,.wax-seal-monogram,.footer-monogram").forEach(el => el.textContent = initials);
  if (extra.groomParents) {
    const gBox = document.querySelector(".couple-families-grid article:first-of-type .parents-box");
    if (gBox) { gBox.hidden = false; gBox.innerHTML = `<p>${extra.groomParents.replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}</p>`; }
  } else {
    document.querySelectorAll(".couple-families-grid article:first-of-type .parents-box").forEach(el => el.hidden = true);
  }
  if (extra.brideParents) {
    const bBox = document.querySelector(".couple-families-grid article:last-of-type .parents-box");
    if (bBox) { bBox.hidden = false; bBox.innerHTML = `<p>${extra.brideParents.replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}</p>`; }
  } else {
    document.querySelectorAll(".couple-families-grid article:last-of-type .parents-box").forEach(el => el.hidden = true);
  }
  document.querySelectorAll(".person-role").forEach(el => el.hidden = true);
  if (extra.customNote) {
    config.invitation.message = String(extra.customNote).slice(0, 500);
  }
  if (extra.contactPhone) {
    config.concierge.items.push({ title: "Liên hệ", detail: String(extra.contactPhone).slice(0, 40), meta: "Hỗ trợ khách mời" });
  }

  const groomPhoto = document.querySelector("#groomPhoto");
  const bridePhoto = document.querySelector("#bridePhoto");
  if (groomPhoto) groomPhoto.alt = partners[0];
  if (bridePhoto) bridePhoto.alt = partners[1] || "Cô dâu";
  const filmFrame = document.querySelector("#film iframe");
  if (filmFrame) filmFrame.title = "Phim cưới " + names;
  const metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc) metaDesc.content = names + " · " + dayLabel;

  // Never show demonstration bank accounts; show customer's real bank details only if provided!
  const esc = s => String(s || "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  if (gifts) {
    const hasGroomBank = extra.groomAccount && extra.groomBank;
    const hasBrideBank = extra.brideAccount && extra.brideBank;
    if (hasGroomBank || hasBrideBank) {
      const cards = [];
      if (hasGroomBank) {
        cards.push(`<article class="gift-card reveal is-visible"><span class="gift-badge">Chú Rể</span><h3>Mừng cưới ${esc(partners[0])}</h3><div class="bank-details"><p><span>Ngân hàng:</span> <strong>${esc(extra.groomBank)}</strong></p><p><span>Số tài khoản:</span> <strong id="groomStk">${esc(extra.groomAccount)}</strong></p>${extra.groomOwner ? `<p><span>Chủ TK:</span> <strong>${esc(extra.groomOwner)}</strong></p>` : ""}</div><button class="btn btn-outline btn-sm copy-stk-btn" type="button" data-copy-target="groomStk">Sao chép STK</button></article>`);
      }
      if (hasBrideBank) {
        cards.push(`<article class="gift-card reveal is-visible"><span class="gift-badge">Cô Dâu</span><h3>Mừng cưới ${esc(partners[1] || "Cô dâu")}</h3><div class="bank-details"><p><span>Ngân hàng:</span> <strong>${esc(extra.brideBank)}</strong></p><p><span>Số tài khoản:</span> <strong id="brideStk">${esc(extra.brideAccount)}</strong></p>${extra.brideOwner ? `<p><span>Chủ TK:</span> <strong>${esc(extra.brideOwner)}</strong></p>` : ""}</div><button class="btn btn-outline btn-sm copy-stk-btn" type="button" data-copy-target="brideStk">Sao chép STK</button></article>`);
      }
      gifts.innerHTML = cards.join("");
      config.gifts.subtitle = "Sự hiện diện và lời chúc của bạn là món quà quý giá nhất với hai đứa.";
    } else {
      showWishLink();
    }
    for (const side of ["groom","bride"]) {
      if(!slots.includes(side+"QR")) continue;
      let card=document.getElementById(side+"Stk")?.closest("article");
      if(!card) {
        card=document.createElement("article");
        card.className="gift-card reveal is-visible";
        card.textContent=side==="groom"?"Mừng cưới chú rể":"Mừng cưới cô dâu";
        gifts.append(card);
      }
      const qr=document.createElement("img");
      qr.src=prefix+side+"QR";
      qr.alt="Mã QR mừng cưới";
      qr.style.cssText="width:min(100%,240px);display:block;margin:16px auto";
      card.append(qr);
    }
  }
})();
