// Run locally with node shop/check_catalog.cjs. No live accounts or server required.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const read = file => fs.readFileSync(path.resolve(__dirname, file), "utf8");
const faq = read("index.html").match(/<section id="faq"[^>]*>([\s\S]*?)<\/section>/);
assert.ok(faq && /<details\b/.test(faq[1]), "Missing FAQ");
assert.doesNotMatch(faq[1], /<details\b[^>]*\sopen\b/i, "FAQ must start collapsed");
const context = vm.createContext({
  document: { documentElement: { lang: "vi" } },
  URL, URLSearchParams, location: { href: "http://localhost/shop/" }
});
context.window = context;
for (const file of ["../js/folio.js", "catalog.js", "experience.js", "collections.js"]) {
  vm.runInContext(read(file), context, { filename: file });
}
const { templates, kinds, invitation, layouts, openingModes, weddingFrame } =
  vm.runInContext("({templates,kinds,invitation,layouts,openingModes,weddingFrame})", context);

for(const t of templates){
  const code=context.sampleCode(t.id);
  assert.equal(code,t.id>280?"HN-S"+String(t.id-280).padStart(2,"0"):"HN-"+String(t.id).padStart(2,"0"));
  const aliases=t.id>280?[code,code.toLowerCase().replace("-",""),code.slice(3)]:[code,code.replace("HN-","NG–"),"hn"+t.id,"NG-"+t.id];
  for(const key of aliases){
    assert.equal(context.sampleIdFromQuery(key),t.id);
  }
}
assert.equal(context.sampleIdFromQuery("Hội An"),null);
const listedPrices = JSON.parse(read("design-prices.json"));
const {signatures,signatureScene,signatureTime}=context.Folio;
assert.equal(signatures.length,10);
for(const key of ["opening","photo","form","title","code","effectIndex"]){
  assert.equal(new Set(signatures.map(s=>s[key])).size,10,key);
}
const paintings=signatures.map(s=>{
  const design=templates[s.id-1];
  assert.equal(design.price,399000);
  assert.equal(design.openingMode,s.opening);
  assert.equal(design.paper.signature,s.key);
  const svg=signatureScene(s.id);
  assert.doesNotMatch(svg,/undefined|NaN/);
  assert.ok(svg.includes("sigScene"));
  return svg;
});
assert.equal(new Set(paintings).size,10);
for(const [iso,phase,today] of [
  ["2027-04-17T16:59:59Z","night",false],["2027-04-17T17:00:00Z","night",true],
  ["2027-04-17T22:59:59Z","night",true],["2027-04-17T23:00:00Z","morning",true],
  ["2027-04-18T04:59:59Z","morning",true],["2027-04-18T05:00:00Z","sunset",true],
  ["2027-04-18T10:59:59Z","sunset",true],["2027-04-18T11:00:00Z","night",true],
  ["2027-04-18T17:00:00Z","night",false]
]){
  for(const mode of ["auto","day","night"]){
    const scene=signatureTime("2027-04-18",mode,new Date(iso));
    assert.equal(scene.phase,mode==="day"?"morning":mode==="night"?"night":phase);
    assert.equal(scene.today,today);
  }
}
const tiers=context.Folio.packages;
assert.deepEqual(Array.from(tiers,t=>t[0]),Object.keys(listedPrices).map(Number));
for(const [i,[base]] of tiers.entries()){
  const plan=context.Folio.packageFor(base);
  assert.equal(plan.liveWedding,i===6);
  assert.equal(plan.photos,[4,8,12,16,20,24,24][i]);
  for(const [start,feature] of ["mp3","video","intro","chapters","album","signature"].entries()){
    assert.equal(plan[feature],i>start);
  }
  if(i)assert.equal(context.Folio.packageFor(base-1).level,i-1);
  assert.equal(context.Folio.finish({...templates[0].paper,offer:base}).price,base);
}
assert.equal(context.Folio.packageFor(null).photos,24);
assert.equal(context.Folio.packageFor(null).liveWedding,false);
assert.equal(context.Folio.packageFor(398999).liveWedding,false);
assert.deepEqual(Array.from(templates.filter(t=>context.Folio.packageFor(t.price).liveWedding),t=>t.id),
  [259,280,...Array.from(signatures,s=>s.id)]);
// No IDs, titles, palettes, prices, sample photos or animations in these keys.
const coverSets=new Set(),interiorSets=new Set(),marks=new Set(),calendarLayouts=new Set();
const stationery=read("../css/date-card.css");
const frontPhotos=new Set();
for(const t of templates){
  const p=t.paper;
  const {mark,calendar,entrance}=context.Folio.styling(p);
  assert.ok(mark&&calendar&&entrance,t.id);
  const art=context.Folio.engraving(mark);
  assert.doesNotMatch(art,/undefined|NaN/);
  const plate=context.Folio.design(p,{name:"Lan & Minh",title:"Thiệp",date:"18.04",live:true});
  assert.ok(plate.includes(art)&&plate.includes('data-entrance="'+entrance+'"'),t.id);
  assert.ok(stationery.includes("[data-entrance="+entrance+"]"),entrance);
  assert.ok(stationery.includes("[data-date-layout="+calendar+"]"),calendar);
  if(t.id<=100&&!p.painted)frontPhotos.add(p.photo);
  marks.add(art);
  calendarLayouts.add(calendar);
  for(const [set,shape] of [[coverSets,p.form],[interiorSets,context.Folio.interior(p)]]){
    const key=[shape,art,calendar].join("/");
    assert.ok(!set.has(key),"Repeated composition HN-"+t.id);
    set.add(key);
  }
}
assert.equal(marks.size,12);
assert.equal(calendarLayouts.size,8);
assert.ok(frontPhotos.size>=20);
console.log(interiorSets.size+" interior combinations, "+marks.size+" engravings, "+calendarLayouts.size+" date layouts, "+frontPhotos.size+" different photos on the first 100 designs");
const pricedIds = Object.values(listedPrices).flat();
const interiors = new Set(templates.map(t=>context.Folio.interior(t.paper)));
assert.ok(!interiors.has(undefined));
assert.equal(interiors.size,9);
const interiorStyles=read("../css/atelier.css");
for(const interior of interiors){
  assert.ok(interiorStyles.includes("[data-interior="+interior+"]"),"Missing styles for "+interior);
}
assert.equal(pricedIds.length, templates.length);
assert.equal(new Set(pricedIds).size, templates.length);
for(const t of templates){
  const finish=context.Folio.finish(t.paper);
  for(const live of [false,true]){
    const markup=context.Folio.design(t.paper,{name:"Lan & Minh",title:"Thiệp",date:"18.04",live});
    assert.ok(markup.includes('data-surface="'+finish.surface+'"'),"Missing finish for HN-"+t.id);
    assert.ok(markup.includes("paperDetail") || markup.includes("coverFinish"),"Missing detail for HN-"+t.id);
  }
  assert.ok(listedPrices[t.price]?.includes(t.id), "Price mismatch for HN-"+t.id);
  // The same design can be repriced while an older invitation keeps its offer.
  for(const [level,[offer]] of tiers.entries()){
    const paper={...t.paper,offer};
    const surface=context.Folio.finish(paper);
    assert.equal(surface.price,offer,"Wrong price band for HN-"+t.id);
    const markup=context.Folio.design(paper,{name:"Lan & Minh",title:"Thiệp",date:"18.04",live:true});
    const finishName=["inkStroke","foldedCorners","pressedSeal","mountCorners","ornamentalWings","portraitMount","gildedEdge"][level];
    assert.ok(markup.includes("paperDetail "+finishName),"Wrong detail for HN-"+t.id+" at "+offer);
    assert.equal(markup.includes("gildedEdge"),level===6);
  }
}
function luminance(hex) {
  const [r, g, b] = hex.slice(1).match(/../g).map(pair => {
    const x = parseInt(pair, 16) / 255;
    return x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4;
  });
  return .2126*r + .7152*g + .0722*b;
}
const names = new Set(), designs = new Set(), formats = new Set(), assets = new Set();
const ranges = [[100,"wedding"],[130,"birthday"],[150,"baby"],[170,"opening"],
                [185,"graduate"],[200,"gala"],[220,"anniversary"],[290,"wedding"]];
const styles = read("../css/folio.css");
assert.equal(templates.length, 290);
for (const [i, t] of templates.entries()) {
  const p = t.paper, label = "HN-" + t.id;
  assert.equal(t.id, i + 1);
  assert.equal(t.kind, ranges.find(([last]) => t.id <= last)[1], label);
  assert.equal(t.layout, p.form, label);
  assert.ok(t.layoutLabel && layouts.includes(p.form) && styles.includes("data-cutout="+p.form), label);
  assert.ok(t.openingLabel && openingModes.includes(t.openingMode), label);
  assert.ok(!names.has(t.name), label+" duplicate title");
  names.add(t.name);
  formats.add(p.form);
  const visual = p.media === "photo" ? p.photo : p.print < 0 ? "occasion-"+p.kind : p.print;
  const key = [p.form,p.ink,visual].join("/");
  assert.ok(!designs.has(key), label+" duplicate design "+key);
  designs.add(key);
  for (const hex of [p.silk,p.paper]) {
    assert.match(hex, /^#[a-f0-9]{6}$/i);
    assert.ok(new Set(hex.slice(1).match(/../g)).size > 1, label+" neutral paper");
  }
  assert.ok((luminance(p.paper)+.05)/(luminance(p.ink)+.05) >= 4.5, label+" contrast");
  assert.ok(p.print >= -1 && p.print < 36, label);
  const details = {names:"Mai <tag> & Hùng",date:"2031-11-25"};
  const tile = invitation(t,details);
  assert.ok(tile.includes("&lt;tag&gt;") && tile.includes("25 · 11 · 2031"), label);
  assert.ok(!tile.includes("undefined") && !tile.includes("grayscale"), label);
  assert.equal(tile.includes('class="miniPicture"><span class="eventPainting'),p.media==="art",label);
  const personal = {...details,photo:"blob:local-preview"};
  const tryOn = invitation(t,personal);
  assert.ok(tryOn.includes('src="blob:local-preview"') && !tryOn.includes("folioMini illustrated"),label+" preview photo");
  assert.ok(tryOn.includes("&lt;tag&gt;") && tryOn.includes("25 · 11 · 2031"),label+" preview details");
  assert.equal(invitation(t,details),tile,label+" original restored");
  assert.equal(weddingFrame(t,personal),weddingFrame(t,details),label+" local photo excluded from URL");
  if(p.wedding){
    assets.add(p.photo+".jpg");
    assets.add(p.photo+"-small.jpg");
  }
  const frame = weddingFrame(t,details);
  const src = new URL(frame.match(/src="([^"]+)"/)[1].replaceAll("&amp;","&"));
  assert.equal(src.pathname,p.wedding?"/index.html":"/shop/event.html",label);
  assert.equal(src.searchParams.get("design"),String(t.id),label);
  const fields = new URLSearchParams(src.hash.slice(1));
  assert.equal(fields.get("offer"),String(t.price),label+" preview price");
  for (const [key,value] of Object.entries({...details,layout:t.layout,opening:t.openingMode,ground:p.paper,ink:p.ink})) {
    assert.equal(fields.get(key),value,label+" "+key);
  }
}
for(const [kind,meta] of Object.entries(kinds)) {
  assert.equal(templates.filter(t=>t.kind===kind).length,meta.count,kind);
}
assert.equal(formats.size,16);
const scenes=context.Folio.journeys;
assert.equal(scenes.length,6);
assert.equal(new Set(scenes.map(s=>s[5])).size,6);
for(const [i,[key]] of scenes.entries()){
  const line=templates.filter(t=>t.kind==="wedding" && context.Folio.journeyFor(t.id)===i);
  const illustration=context.Folio.landscape(i);
  assert.ok(illustration.includes("jFar")&&illustration.includes("jNear")&&!/undefined|NaN/.test(illustration),key);
  const art=Array.from({length:4},(_,frame)=>context.Folio.journeyPrint(line[0].id,frame));
  assert.equal(new Set(art).size,4,key+" repeats a printed chapter");
  for(const item of art)assert.match(item,/placePainting.*(atelierPrint|gardenPrint|silkPrint)/,key);
  for(const price of [99000,149000,199000,249000,299000,349000]){
    assert.ok(line.some(t=>t.price===price),key+" missing price "+price);
  }
}
for(const t of templates)assert.ok(scenes[context.Folio.journeyFor(t.id)],"Missing backdrop HN-"+t.id);
assert.equal(context.Folio.fullPhoto("images/hanoi-3-small.jpg"),"images/hanoi-3.jpg");
assert.equal(context.Folio.fullPhoto("/shop/api/media/sample/photo1"),"/shop/api/media/sample/photo1");
const houses = new Set(templates.filter(t=>t.collection).map(t=>t.collection));
assert.equal(houses.size,10);
for(let i=0;i<houses.size;i++)assets.add("collection-"+i+".jpg");
for (const house of houses) {
  const line=templates.filter(t=>t.collection===house);
  assert.equal(line.length,3);
  assert.equal(new Set(line.map(t=>t.layout)).size,3);
  assert.equal(new Set(line.map(t=>t.openingMode)).size,3,house+" repeated opening");
  assert.equal(new Set(line.map(t=>t.paper.media)).size,2);
}
assert.equal(new Set(templates.map(t=>t.openingMode)).size,openingModes.length);
for(const t of templates){
  assert.equal(t.openingMode,context.Folio.openingFor(t.paper));
  assert.equal(t.openingLabel,context.Folio.openingNames[t.openingMode][0]);
}
for(const [id,mode] of [[1,"envelope"],[256,"fan"],[259,"trellis"],[268,"lantern"],[280,"contact"]]){
  assert.equal(templates[id-1].openingMode,mode);
}
const home=context.location.href;
context.location.href="https://example.github.io/-m-C-i/shop/";
for (const t of templates) {
  const preview=new URL(weddingFrame(t).match(/src="([^"]+)"/)[1].replaceAll("&amp;","&"));
  const file=t.kind==="wedding"?"index.html":"shop/event.html";
  assert.equal(preview.pathname,"/-m-C-i/"+file,"Project path for HN-"+t.id);
}
context.location.href=home;
// Jump to the edited section only in a private preview. Guest links keep their opening.
for (const template of [templates.find(t=>t.kind==="wedding"),templates.find(t=>t.kind!=="wedding")]) {
  const jump=weddingFrame(template,{},"preview","reply");
  const previewURL=new URL(jump.match(/src="([^"]+)"/)[1].replaceAll("&amp;","&"));
  assert.equal(new URLSearchParams(previewURL.hash.slice(1)).get("sampleSection"),"reply");
  const ownerFrame=weddingFrame(template,{token:"private-test"},"review","gallery");
  assert.ok(ownerFrame.includes("#embedded") && !ownerFrame.includes("private-test"));
  assert.equal(new URLSearchParams(context.currentCardFields).get("reviewSection"),"gallery");
  weddingFrame(template,{token:"private-test"},"review","cover");
  assert.equal(new URLSearchParams(context.currentCardFields).has("reviewSection"),false);
  weddingFrame(template,{},"invite-test","gallery");
  assert.equal(new URLSearchParams(context.currentCardFields).has("reviewSection"),false);
  assert.equal(new URLSearchParams(context.currentCardFields).has("sampleSection"),false);
}
const savedOpening = weddingFrame(templates[258],{extra:{opening:"book"}},"review");
assert.equal(new URLSearchParams(new URL(savedOpening.match(/src="([^"]+)"/)[1].replaceAll("&amp;","&")).hash.slice(1)).get("opening"),"book");
const personalized = weddingFrame(templates[250],{guest:"Mỹ & Anh",side:"bride",note:"Hẹn gặp"},"invite-test");
assert.ok(personalized.includes("#embedded") && !personalized.includes("Mỹ"));
const invitationFields = new URLSearchParams(context.currentCardFields);
assert.equal(invitationFields.get("guest"),"Mỹ & Anh");
assert.equal(invitationFields.get("note"),"Hẹn gặp");
assert.equal(invitationFields.get("side"),"bride");
const reveals = new Set();
for (const form of formats) {
  const reveal = styles.split(".folioLive[data-cutout="+form+"]{--reveal:")[1]?.split("}")[0];
  assert.ok(reveal && styles.includes("@keyframes "+reveal+"{"),form+" missing animation");
  reveals.add(reveal);
}
assert.equal(reveals.size,formats.size);
for (const match of styles.matchAll(/images\/([\w.-]+)/g)) assets.add(match[1]);
for (const file of assets) assert.ok(fs.statSync(path.resolve(__dirname,"../images",file)).size > 0,file);
for (const page of ["index.html","admin.html","about.html","event.html","../index.html"]) {
  const html = read(page);
  assert.ok(html.includes("css/folio.css") && html.includes("js/folio.js"),page);
  assert.ok(html.indexOf("js/folio.js") < html.indexOf(page.startsWith("../") ? "shop-design.js" : "catalog.js"),page);
}
console.log(designs.size+" designs, "+formats.size+" layouts, "+assets.size+" image files OK");

// A guest who disabled effects on one visit still sees the next invitation animate.
function motionView(reduced, isEvent) {
  const events = [], attrs = {}, callbacks = {};
  const button = {
    setAttribute(name,value){ attrs[name]=String(value); },
    addEventListener(name,fn){ callbacks[name]=fn; }
  };
  const canvas = {getContext:()=>null};
  const document = {
    getElementById:id=>({motionToggle:button, petalsCanvas:canvas})[id],
    documentElement:{lang:"vi",classList:{toggle(name,off){attrs[name]=off;}}},
    addEventListener(){}, dispatchEvent(event){events.push([event.type,event.detail]);}
  };
  const storage={getItem:key=>key==="hn-light"?"yes":"off"};
  const view = {
    document, localStorage:storage, sessionStorage:storage,
    innerWidth:390,innerHeight:844,devicePixelRatio:2,
    navigator:{hardwareConcurrency:reduced?2:8},
    matchMedia:()=>({matches:reduced}),
    CustomEvent:class {constructor(type,options){this.type=type;this.detail=options.detail;}},
    Path2D:class {},addEventListener(){},cancelAnimationFrame(){}
  };
  if(isEvent)view.eventMotion={variant:1,onChange:on=>{attrs.eventEnabled=on;}};
  view.window=view;
  vm.runInNewContext(read("../js/motion.js"),view);
  function check(on){
    assert.equal(view.weddingMotion.enabled,on);
    assert.equal(attrs["aria-pressed"],String(on));
    assert.equal(attrs["aria-label"],on?"Tắt hiệu ứng":"Bật hiệu ứng");
    assert.equal(attrs["motion-off"],!on);
    if(isEvent)assert.equal(attrs.eventEnabled,on);
    assert.deepEqual(events.at(-1),["motionchange",on]);
  }
  check(true);
  for (const on of [false,true,false]){callbacks.click();check(on);}
}
for(const reduced of [false,true]){
  motionView(reduced,false);
  motionView(reduced,true);
}
console.log("Default motion and manual controls OK");
// Keep every selectable music ID compatible with the order API.
vm.runInContext(read("../js/playlist.js"),context);
const tracks=context.weddingPlayer.library;
assert.equal(tracks.length,50);
assert.equal(new Set(tracks.map(s=>s.title)).size,50);
assert.equal(new Set(tracks.map(s=>s.melody.join("/"))).size,50);
for(const [index,song] of tracks.entries()){
  const id=["piano","box","acoustic"][index]??"hn"+String(index+1).padStart(2,"0");
  assert.equal(song.id,id);
  assert.ok(context.weddingPlayer.styles[song.style]);
  assert.match(song.chords,/^[1-7]{8}$/);
  assert.equal(song.melody.length,8);
  for(const bar of song.melody){
    assert.equal(bar.length,song.beats);
    assert.match(bar,/^[1-9][1-9.]+$/);
  }
}
context.localMusicUrl="blob:http://localhost/music-test";
const trialFile={extra:{music:"localPreview"}};
const audioTrial=weddingFrame(templates[280],trialFile,"preview");
assert.ok(audioTrial.includes("#embedded"));
assert.ok(context.currentCardFields.includes("trialAudio="));
assert.ok(!audioTrial.includes("music-test"));
weddingFrame(templates[280],trialFile,"invite-test");
assert.ok(!context.currentCardFields.includes("trialAudio="));
assert.ok(!weddingFrame(templates[0],trialFile,"preview").includes("#embedded"));
console.log("50 music scores and private file previews OK");
