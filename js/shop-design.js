(() => {
  const id = Number(new URL(location.href).searchParams.get("design"));
  if (!Number.isInteger(id) || id < 1 || (id > 100 && (id < 221 || id > 280))) return;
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

  const pick = (list, val, fallbackIdx) => list.includes(val) ? val : list[fallbackIdx % list.length];
  const layout = paper.form;
  const opening = openingModes.includes(fields.get("opening")) ? fields.get("opening") : Folio.openingFor(paper);
  const cover = pick(coverModes, fields.get("cover"), group * 2 + variant * 3);
  const hero = pick(heroModes, fields.get("hero"), group * 3 + variant);
  const flow = pick(flowModes, fields.get("flow"), group + variant * 4);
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
    : (group * 2 + variant * 7) % 10;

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
    id, tier, offer:paper.offer, series, group, variant, ink, accent, ground, music:"piano", language:fields.get("lang"),
    layout, opening, cover, hero, flow, font,
    couple, events, countdown, header, gallery, story,
    effectIndex, scope: id + "-" + edition, inviteKey
  };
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
  if(!inviteKey&&!personal){
    const image=n=>"images/hanoi-"+n+"-small.jpg";
    config.story.milestones.forEach((item,i)=>item.image=image([1,4,9,0][i%4]));
    config.gallery.photos.forEach((item,i)=>item.src=image([6,0,3,9,7,5][i%6]));
    document.getElementById("groomPhoto").src=image(2);
    document.getElementById("bridePhoto").src=image(7);
    document.getElementById("groomPhoto").style.objectPosition="76% center";
  }
  if ((inviteKey && fields.get("photo")==="1") || slots.includes("cover")) {
    config.hero.backgroundImage = prefix+"cover";
    config.shop.customPhoto = true;
  }
  const originalCover=config.hero.backgroundImage;
  config.hero.kicker = kickers[(group * 3 + variant * 7) % kickers.length];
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
  const date = new Date(day + "T12:00:00+07:00");
  if (!names || !/^\d{4}-\d{2}-\d{2}$/.test(day) || Number.isNaN(date.getTime())) return;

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

  // Parse optional extended details (parents, phone, custom gift banks, custom greeting)
  let extra = {};
  try {
    const rawExtra = fields.get("extra");
    if (rawExtra) extra = JSON.parse(rawExtra);
  } catch {}

  if (!extra || typeof extra!=="object") extra={};
  photoSettings(extra);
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
  Object.assign(config.shop,{mode:extra.mode,intro:tier.intro?extra.intro:"paper",effect:extra.effect});
  config.shop.music=extra.music||"piano";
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
  const gifts = document.querySelector("#gifts .gifts-grid");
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
      const wish = document.createElement("a");
      wish.href = "#rsvp";
      wish.className = "btn btn-primary";
      wish.textContent = "Gửi lời chúc";
      gifts.replaceChildren(wish);
      config.gifts.subtitle = "Sự hiện diện và lời chúc của bạn là món quà quý giá nhất với hai đứa.";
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
