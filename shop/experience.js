// The preview, order review and delivered invitation share the same scene.
function finish(t) { return t.palette[0]; }
function accentFor(t) { return t.palette[1]; }
function groundFor(t) { return t.palette[2]; }
function sampleCode(id) { return Folio.signatureFor(id)?.code || "HN-" + String(id).padStart(2, "0"); }
// Old catalog references remain searchable. Order numbers use a separate format.
function sampleIdFromQuery(text) {
  const special=text.trim().match(/^(?:hn\s*[-–—]?\s*)?s\s*0?(\d{1,2})$/i);
  if(special)return Folio.signatures[Number(special[1])-1]?.id ?? -1;
  const match = text.trim().match(/^(?:hn|ng)\s*[-–—]?\s*(\d{1,3})$/i);
  return match ? Number(match[1]) : null;
}

// Load the original wedding page in its own viewport, including its guest gate,
// opening animation, custom section flow, typography, gallery/story layouts & effects.
const customPalettes={rose:["#92374e","#c88679","#fff2f0"],jade:["#285947","#b59c63","#edf6ee"],
  iris:["#694680","#be939d","#f6f0fc"],honey:["#884325","#cd923f","#fff4df"],sea:["#235775","#ac936a","#ecf7fa"]};
function weddingFrame(template, personal = {}, edition = "preview", section = "") {
  const tier=Folio.packageFor(personal.package_price===null?null:personal.package_price??template.price);
  const palette=tier.level>=1&&Object.hasOwn(customPalettes,personal.extra?.palette)?customPalettes[personal.extra.palette]:null;
  const url = new URL(template.kind==="wedding"?"../index.html":"../shop/event.html", location.href);
  url.searchParams.set("design", template.id);
  url.searchParams.set("v","10");
  const selectedOpening=personal.openingOverride || personal.extra?.opening;
  const fields = new URLSearchParams({
    offer:personal.package_price===null?"legacy":String(personal.package_price??template.price),
    lang:personal.extra?.language || document.documentElement.lang,
    ink: palette?.[0]||finish(template),
    customPalette:palette?"1":"0",
    backdrop: template.backdrop.key,
    accent: palette?.[1]||accentFor(template),
    ground: palette?.[2]||groundFor(template),
    layout: template.layout || "arch",
    opening: openingModes.includes(selectedOpening) ? selectedOpening : template.openingMode,
    cover: template.coverMode || "split",
    hero: template.heroMode || "centered",
    flow: (tier.level>=3&&personal.extra?.flow)||template.flowMode || "classic",
    font: (tier.level>=2&&personal.extra?.font)||template.fontMode || "calligraphy",
    couple: template.coupleMode || "side-by-side",
    events: template.eventsMode || "grid-cards",
    countdown: template.countdownMode || "glass-pills",
    header: template.headerMode || "transparent-top",
    gallery: template.galleryMode || "classic",
    story: template.storyMode || "timeline",
    effect: String(template.effectIndex ?? template.variant),
    edition
  });
  for (const field of ["names", "venue", "date","guest","note","side"]) {
    if (personal[field]) fields.set(field, personal[field]);
  }
  if (personal.extra && typeof personal.extra === "object" && Object.keys(personal.extra).length) {
    try { fields.set("extra", JSON.stringify(personal.extra)); } catch {}
  }
  if (personal.has_cover && edition.startsWith("invite-")) fields.set("photo","1");
  if (personal.slots) fields.set("slots",[...personal.slots,...(personal.has_cover?["cover"]:[])].join(","));
  if(edition==="preview"&&!personal.token&&section&&section!=="cover")fields.set("sampleSection",section);
  if (edition==="review" && personal.token) {
    fields.set("personal",personal.token);
    if(section&&section!=="cover")fields.set("reviewSection",section);
    if(section==="story"&&personal.reviewPage)fields.set("reviewPage",String(personal.reviewPage));
  }
  // Pass the browser-only object URL through same-origin memory, never the invitation URL.
  const trial=tier.mp3&&!personal.token&&["preview","review"].includes(edition)&&
    personal.extra?.music==="localPreview"&&typeof localMusicUrl!=="undefined"&&localMusicUrl;
  if(trial)fields.set("trialAudio",trial);
  // Keep private order data and guest information out of frame URLs and history.
  if (trial || edition.startsWith("invite-") || personal.token || personal.extra?.groomAccount || personal.extra?.brideAccount) {
    window.currentCardFields = fields.toString();
    url.hash = "embedded";
  } else url.hash = fields.toString();
  return `<iframe class="wedding-frame" src="${escapeText(url.href)}"
    title="Thiệp mời ${escapeText(template.name)}" referrerpolicy="no-referrer" allow="autoplay; fullscreen; accelerometer; gyroscope"></iframe>`;
}

function readGreeting(data){
  const params=new URLSearchParams(location.hash.slice(1));
  data.guest=(params.get("guest")||"").trim().slice(0,64);
  data.note=(params.get("note")||"").trim().slice(0,160);
  data.side=["bride","groom"].includes(params.get("side"))?params.get("side"):"both";
}
