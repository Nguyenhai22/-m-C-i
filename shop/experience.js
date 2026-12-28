// The preview, order review and delivered invitation share the same scene.
// The original palettes are luminous, soft, and romantic — zero black or dark charcoal tones.
const finishes = [
  // Lãng mạn (blush, dusty rose, peach, berry, mauve)
  ["#b86b72", "#c4748a", "#c97a5e", "#b5657d", "#9e6b89", "#be7f62", "#cf7b84", "#a86c82", "#b35f78", "#c87860"],
  // Tối giản (warm taupe, dusty slate-blue, soft sage, sand, driftwood, lavender-grey)
  ["#8c8276", "#7c8ea0", "#7d937e", "#6e8da0", "#9e8875", "#948470", "#788aa6", "#6f928a", "#8a8694", "#7b8fa0"],
  // Hoa lá (sage, eucalyptus, moss, wisteria, mint, fern, honey-leaf, teal-mist)
  ["#5f8c66", "#6a916e", "#9c884d", "#7d79a8", "#558c7e", "#6d9658", "#a8835c", "#5d8d8a", "#8c7a66", "#7b9454"],
  // Cổ điển (terracotta, warm caramel, plum-rose, antique gold, rosewood, cinnamon, honey, olive-gold, copper, dusty-teal)
  ["#b35a52", "#9e7a5c", "#8e6d8a", "#a68552", "#a86470", "#9e684e", "#b89048", "#828258", "#aa6d58", "#5d848a"],
  // Hiện đại (coral, periwinkle, sky-cerulean, orchid, tangerine, flamingo, aqua-mint, cobalt-mist, rose-coral, lilac)
  ["#d46c5c", "#6c6fa8", "#5282b8", "#9e6ca6", "#d98245", "#cf638a", "#529c8e", "#5b79b5", "#c4687c", "#8c73b8"]
];

const accents = [
  ["#e8bfa4", "#f0c8be", "#e8b88a", "#e4b4be", "#dfc4d4", "#e8c6a6", "#f2c6c2", "#e4bcbe", "#e2aec0", "#f0c0a4"],
  ["#d9d2c5", "#cad3dc", "#d0d9c8", "#c5d6e0", "#dfd0c0", "#d8cab8", "#c8d2de", "#c6dad5", "#d4d0da", "#cbd6df"],
  ["#d6be86", "#d4cca0", "#e2c88c", "#cdc6df", "#bdd4ba", "#d6d08e", "#ddb892", "#b5d4ce", "#d4bea4", "#d8cf8e"],
  ["#e8c688", "#e2be94", "#d6beaa", "#ebd08c", "#e4b6a4", "#ddb488", "#edd08a", "#d6caa0", "#e6bc9c", "#d0be98"],
  ["#f5b598", "#eed098", "#f0c894", "#e6bee0", "#f7c488", "#f5b5cc", "#b8e0d4", "#c2d4f0", "#f0bcc0", "#dcc4ee"]
];

const softGrounds = [
  ["#fdf2ef", "#fbf0f4", "#fdf3ec", "#f9eff3", "#f7f1f5", "#fcf3eb", "#fef1f2", "#f8f0f3", "#faedf2", "#fcf2ec"],
  ["#f7f5f0", "#f2f5f7", "#f3f6f2", "#f1f6f9", "#f8f4ef", "#f7f3ee", "#f2f5f9", "#f0f7f5", "#f5f4f8", "#f2f6f9"],
  ["#f2f7f1", "#f4f7f2", "#f9f6ec", "#f4f2f9", "#eff7f4", "#f4f8ee", "#faf4ec", "#eff6f5", "#f6f3ee", "#f5f8ee"],
  ["#fbf2ee", "#f8f3ed", "#f5f0f5", "#faf5eb", "#f9f0f2", "#f8f1eb", "#fbf6ea", "#f5f5ec", "#faf2ed", "#f0f6f7"],
  ["#fff3ef", "#f3f3fc", "#eff5fc", "#f9f1fa", "#fff5ea", "#fef0f6", "#edf8f5", "#f0f4fc", "#fdf0f3", "#f5f0fc"]
];

function finish(t) { return t.palette?.[0] || finishes[t.group][t.variant]; }
function accentFor(t) { return t.palette?.[1] || accents[t.group][t.variant]; }
function groundFor(t) { return t.palette?.[2] || softGrounds[t.group][t.variant]; }
function sampleCode(id) { return "NG–" + String(id).padStart(2, "0"); }

// Load the original wedding page in its own viewport, including its guest gate,
// opening animation, custom section flow, typography, gallery/story layouts & effects.
function weddingFrame(template, personal = {}, edition = "preview") {
  const url = new URL(template.kind==="wedding"?"../index.html":"../shop/event.html", location.href);
  url.searchParams.set("design", template.id);
  url.searchParams.set("v","10");
  const selectedOpening=personal.openingOverride || personal.extra?.opening;
  const fields = new URLSearchParams({
    offer:personal.package_price===null?"legacy":String(personal.package_price??template.price),
    lang:personal.extra?.language || document.documentElement.lang,
    ink: finish(template),
    backdrop: template.backdrop.key,
    accent: accentFor(template),
    ground: groundFor(template),
    layout: template.layout || "arch",
    opening: openingModes.includes(selectedOpening) ? selectedOpening : template.openingMode,
    cover: template.coverMode || "split",
    hero: template.heroMode || "centered",
    flow: template.flowMode || "classic",
    font: template.fontMode || "calligraphy",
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
  if (edition==="review" && personal.token) fields.set("personal",personal.token);
  // Keep private order data and guest information out of frame URLs and history.
  if (edition.startsWith("invite-") || personal.token || personal.extra?.groomAccount || personal.extra?.brideAccount) {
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
