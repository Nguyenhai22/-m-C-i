const byId = id => document.getElementById(id);
const dialog = byId("modal");
let favorites = [];
try { favorites = JSON.parse(localStorage.getItem("nep-saved") || "[]").filter(Number.isInteger); } catch {}
let compareIds = [];
let category = -1, openingFilter = "", layoutFilter = "", effectFilter = "", priceFilter = "", savedOnly = false, limit = 12, online = false, previewMobile = false;
let rentalDays = 30;
let teaserTimer,teaserHost,teaserFrame;
let chosen, details = {}, liveDetails = {}, customPhotoDataUrl = "";
const normalize = text => text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replaceAll("đ", "d");

let toastTimer;
function toast(msg) {
  const el = byId("toast");
  if (!el) return;
  const host = dialog.open ? dialog : document.body;
  if (el.parentElement !== host) host.append(el);
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 2600);
}

// Populate opening, layout & effect filter options once
const openingSelect = byId("openingFilter");
if (openingSelect && typeof openingModes !== "undefined") {
  openingModes.forEach(key => {
    const opt = document.createElement("option");
    opt.value = key;
    opt.textContent = openingLabels[key] || key;
    openingSelect.append(opt);
  });
}
const layoutSelect = byId("layoutFilter");
if (layoutSelect && typeof layouts !== "undefined") {
  layouts.forEach(key => {
    const opt = document.createElement("option");
    opt.value = key;
    opt.textContent = layoutLabels[key] || key;
    layoutSelect.append(opt);
  });
}
const effectSelect = byId("effectFilter");
if (effectSelect && typeof effectNames !== "undefined") {
  effectNames.forEach((label, idx) => {
    const opt = document.createElement("option");
    opt.value = String(idx);
    opt.textContent = label;
    effectSelect.append(opt);
  });
}
const priceSelect = byId("priceFilter");

async function request(path, body) {
  const response = await fetch("api/" + path, body ? {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  } : {});
  if (!response.headers.get("content-type")?.includes("application/json")) {
    throw Error("Cửa hàng đang tạm dừng nhận đơn.");
  }
  const data = await response.json();
  if (!response.ok) throw Object.assign(Error(data.error || "Vui lòng thử lại."),{status:response.status});
  return data;
}

function renderCompareBar() {
  const bar = byId("compareBar");
  if (!bar) return;
  bar.hidden = compareIds.length === 0;
  byId("compareText").textContent = `Đã chọn ${compareIds.length}/3 mẫu để so sánh`;
}

function matchPrice(price) {
  return !priceFilter || Folio.packageFor(price).base===Number(priceFilter);
}

function planText(vi,en){return document.documentElement.lang==="en"?en:vi}
function planFeatures(tier){
  return [
    tier.photos+planText(" ảnh"," photos"),
    tier.mp3?planText("MP3 riêng","Custom MP3"):planText("Nhạc có sẵn","Built-in music"),
    tier.intro?planText("MP4 + phim mở đầu","MP4 + intro"):tier.video?"MP4":planText("Không video","No video"),
    tier.chapters?planText("Album theo chương","Story chapters"):"",
    tier.album&&!tier.legacy?planText("Lật trang","Flip album"):"",
    tier.signature&&!tier.legacy?planText("Bộ ba ảnh & ép kim","Triptych & foil"):""
  ].filter(Boolean).join(" · ");
}
function planChip(label,on){
  return `<span class="tierChip ${on?"is-on":"is-off"}">${on?"✓":"—"} ${label}</span>`;
}
function planNote(tier){
  const next = tier.level < Folio.packages.length - 1 ? Folio.packageFor(Folio.packages[tier.level+1][0]) : null;
  const pct = Math.min(100, Math.round(tier.photos / 24 * 100));
  return `<div class="planNote" data-level="${tier.level}">
    <div class="planNoteHead"><b>${tier.name}</b> · ${tier.detail}</div>
    <div class="planChips">
      <span class="tierChip is-on">${tier.photos}/24 ${planText("ảnh","photos")}</span>
      ${planChip("MP3",tier.mp3)}
      ${planChip("MP4",tier.video)}
      ${planChip(planText("Phim mở đầu","Film intro"),tier.intro)}
      ${planChip(planText("Theo chương","Chapters"),tier.chapters)}
      ${planChip(planText("Lật trang","Flip album"),tier.album&&!tier.legacy)}
      ${planChip(planText("Dấu ấn","Signature"),tier.signature&&!tier.legacy)}
    </div>
    <div class="planMeter" aria-hidden="true"><i style="width:${pct}%"></i></div>
    ${next&&!tier.legacy?`<small class="planUpgrade">${planText("Lên gói","Next tier")} <strong>${next.name} (${money(next.base)})</strong>: ${next.detail}</small>`:""}
  </div>`;
}
function selectTier(value){
  priceSelect.value=value;
  priceFilter=value;
  limit=12;
  render();
}
function renderPlans(){
  const all=planText("Tất cả","All");
  const tiers=Folio.packages.map(([price])=>Folio.packageFor(price));
  priceSelect.innerHTML=`<option value="">${planText("Tất cả mức giá","All prices")}</option>`+
    tiers.map(t=>`<option value="${t.base}">${t.base/1000}k · ${t.name}</option>`).join("");
  priceSelect.value=priceFilter;
  byId("planTabs").innerHTML=`<button type="button" data-price="" aria-pressed="${!priceFilter}">${all}</button>`+
    tiers.map(t=>`<button type="button" data-price="${t.base}" data-level="${t.level}" aria-pressed="${Number(priceFilter)===t.base}"><b>${t.base/1000}k</b><span>${t.name}</span></button>`).join("");
  byId("planSummary").innerHTML=priceFilter?planNote(Folio.packageFor(priceFilter)):
    planText("Mọi gói đều có hiệu ứng, nhạc nền và quản lý khách mời. Video từ 199.000đ.","All plans include motion, music and RSVPs. Video starts at ₫199,000.");
}
byId("planTabs").onclick=e=>{
  const button=e.target.closest("[data-price]");
  if(button){
    selectTier(button.dataset.price);
    byId("planTabs").querySelector('[aria-pressed="true"]').focus({preventScroll:true});
  }
};
byId("heroPlans").onclick=byId("comparePlans").onclick=()=>{
  const mark=on=>on?`<span class="cmpYes" aria-label="${planText("Có","Yes")}">✓</span>`:`<span class="cmpNo" aria-label="${planText("Không","No")}">—</span>`;
  show(`<div class="planCompare"><h2>${planText("So sánh 7 gói thiệp","Compare all seven plans")}</h2>
    <p>${planText("Mỗi gói cao hơn bao gồm toàn bộ quyền lợi của gói trước và khác biệt rõ cả về giao diện, hiệu ứng lẫn dung lượng ảnh/video. Bấm vào gói bất kỳ để lọc mẫu.","Each higher tier includes all previous benefits with clearer visual finishes, effects and media limits. Select any tier to filter designs.")}</p>
    <div class="planMatrixWrap">
      <table class="planMatrix">
        <thead><tr>
          <th>${planText("Gói & giá","Tier & price")}</th>
          <th>${planText("Ảnh album","Album")}</th>
          <th>MP3</th>
          <th>MP4</th>
          <th>${planText("Phim mở đầu","Film intro")}</th>
          <th>${planText("Theo chương","Chapters")}</th>
          <th>${planText("Lật trang","Flip album")}</th>
          <th>${planText("Dấu ấn","Signature")}</th>
        </tr></thead>
        <tbody>
        ${Folio.packages.map(([price])=>{
          const tier=Folio.packageFor(price);
          return `<tr data-price="${price}" data-level="${tier.level}" tabindex="0" role="button">
            <td><strong>${tier.name}</strong><small>${money(price)}</small><em>${tier.detail}</em></td>
            <td><b>${tier.photos}</b> ${planText("ảnh","photos")}</td>
            <td>${mark(tier.mp3)}</td>
            <td>${mark(tier.video)}</td>
            <td>${mark(tier.intro)}</td>
            <td>${mark(tier.chapters)}</td>
            <td>${mark(tier.album)}</td>
            <td>${mark(tier.signature)}</td>
          </tr>`;
        }).join("")}
        </tbody>
      </table>
    </div>
    <p class="planMatrixHint">${planText("Tất cả gói đều dễ dàng chỉnh sửa, đổi ảnh, đổi/xóa video và nhạc nền bất kỳ lúc nào sau khi kích hoạt.","Every plan lets you easily replace photos, swap or remove videos and music anytime after activation.")}</p>
    </div>`);
  const matrix=dialog.querySelector(".planCompare");
  const choose=tr=>{
    if(!tr)return;
    dialog.close();
    clearFilters();
    savedOnly=false;
    selectTier(tr.dataset.price);
    byId("priceGuide").scrollIntoView({block:"start"});
  };
  matrix.onclick=e=>choose(e.target.closest("tr[data-price]"));
  matrix.onkeydown=e=>{if(e.key==="Enter"||e.key===" ")choose(e.target.closest("tr[data-price]"));};
};

let quiet=false;
function updateMotion(){
  document.documentElement.classList.toggle("softMode",!!quiet);
  byId("quietMode").setAttribute("aria-pressed",String(!quiet));
  byId("quietMode").textContent=quiet?"Bật hiệu ứng":"Tắt hiệu ứng";
}
updateMotion();
function headerTone(){document.body.classList.toggle("pastCover",scrollY>36)}
headerTone();
addEventListener("scroll",headerTone,{passive:true});
let best=[],recent=[];
try{
  const ids=JSON.parse(localStorage.getItem("hn-recent"));
  if(Array.isArray(ids)) recent=[...new Set(ids.filter(n=>Number.isInteger(n)&&templates[n-1]))].slice(0,12);
}catch{}
const trail=byId("recentDesigns");
trail.hidden=!recent.length;
function rememberDesign(id){
  recent=[id,...recent.filter(n=>n!==id)].slice(0,12);
  trail.hidden=false;
  try{localStorage.setItem("hn-recent",JSON.stringify(recent))}catch{}
}
const featured=[259,280,256];
const galleryRail=byId("galleryRail");
galleryRail.innerHTML=Folio.atelier.map(([name],i)=>
  '<button type="button" data-house="'+i+'" aria-pressed="false"><span><img loading="lazy" decoding="async" src="../images/collection-'+i+'.jpg" alt=""></span><b>'+escapeText(name)+'</b><small>'+String(i+1).padStart(2,'0')+' &nbsp; / &nbsp; 03 mẫu</small></button>'
).join("");
for(const [id,direction] of [["railLeft",-1],["railRight",1]]){
  byId(id).onclick=()=>galleryRail.scrollBy({left:direction*(galleryRail.children[1].offsetLeft-galleryRail.children[0].offsetLeft)*2,behavior:quiet?"instant":"smooth"});
}
galleryRail.onclick=e=>{
  const card=e.target.closest("[data-house]");
  if(!card)return;
  const index=Number(card.dataset.house),active=house!==index;
  clearFilters();savedOnly=false;
  kindFilter="wedding";
  if(active)house=index;
  render();
  if(active)byId("grid").scrollIntoView({block:"start"});
};
let house=-1;
const seasonalGroups={
  luxe:t=>!!t.collection,
  best:t=>best.includes(t.id),
  recent:t=>recent.includes(t.id),
  new:t=>!!(t.collection||t.series),
  spring:t=>["blossom","rose"].includes(t.backdrop.key)||t.series==="garden",
  summer:t=>t.backdrop.key==="coast"||t.series==="instant",
  autumn:t=>t.group===3||t.series==="press",
  winter:t=>t.kind==="gala"||t.series==="orbit"||t.backdrop.key==="silk",
  film:t=>t.series==="cinema"||["camera","contact","blinds"].includes(t.openingMode)||t.layout==="polaroid"
};
let kindFilter = "wedding",seasonFilter="";
document.querySelector(".seasons").onclick=e=>{
  const key=e.target.dataset.season;
  if(!seasonalGroups[key])return;
  const selected=key!==seasonFilter;
  clearFilters();savedOnly=false;
  if(selected)seasonFilter=key;
  kindFilter=["new","luxe"].includes(key)?"wedding":"all";
  render();
};
(()=>{
  const photos=[...document.querySelectorAll(".featurePhotos img")];
  const look=byId("lookName"),pause=byId("featurePause");
  let index=0,timer,playing=!quiet;
  const paper=byId("heroPaper");
  function settle(){
    paper.style.removeProperty("--rx");
    paper.style.removeProperty("--ry");
  }
  paper.onpointermove=e=>{
    if(!playing||e.pointerType==="touch")return;
    const box=paper.getBoundingClientRect();
    paper.style.setProperty("--ry",((e.clientX-box.x)/box.width-.5)*32+"deg");
    paper.style.setProperty("--rx",(.5-(e.clientY-box.y)/box.height)*26+"deg");
  };
  paper.onpointerleave=settle;
  byId("quietMode").onclick=()=>{
    quiet=!quiet;
    if(quiet)removeTeaser();
    updateMotion();settle();playing=!quiet;schedule();
  };
  const magazine=document.querySelector(".magazine");
  const motes=document.createElement("div");
  motes.className="sunMotes";
  motes.setAttribute("aria-hidden","true");
  for(let i=0;i<32;i++){
    const dot=document.createElement("i");
    dot.style.cssText="left:"+(i*37%100)+"%;top:"+(10+i*29%100)+"%;--spark:"+(2+i%4)+"px;--speed:"+(6+i%7)+"s;--shift:-"+(i%13)+"s";
    motes.append(dot);
  }
  magazine.querySelector(".featurePhotos").after(motes);
  function schedule(){
    magazine.classList.toggle("paused",!playing||dialog.open);
    clearInterval(timer);
    if(playing&&!document.hidden&&!dialog.open)timer=setInterval(()=>showImage(index+1),8800);
    pause.textContent=playing?"Ⅱ":"▷";
    pause.setAttribute("aria-label",playing?"Tạm dừng":"Phát trình chiếu");
  }
  function showImage(i){
    index=(i+photos.length)%photos.length;
    magazine.dataset.photo=String(index);
    photos.forEach((photo,j)=>photo.classList.toggle("current",j===index));
    look.querySelector("span").textContent="0"+(index+1)+" / 03";
    const product=templates[featured[index]-1];
    look.querySelector("b").textContent=product.name;
    byId("heroPaper").innerHTML=invitation(product);
    byId("heroPaper").setAttribute("aria-label",product.name);
    schedule();
  }
  byId("featurePrev").onclick=()=>showImage(index-1);
  byId("featureNext").onclick=()=>showImage(index+1);
  pause.onclick=()=>{
    if(quiet){byId("quietMode").click();return}
    playing=!playing;
    settle();
    schedule();
  };
  byId("heroPaper").onclick=look.onclick=()=>{clearInterval(timer);preview(featured[index])};
  document.addEventListener("visibilitychange",schedule);
  new MutationObserver(schedule).observe(dialog,{attributes:true,attributeFilter:["open"]});
  showImage(0);
})();
let backdropFilter = "";
byId("kinds").onclick=e=>{
  const btn=e.target.closest("button");
  if(!btn) return;
  clearFilters();
  kindFilter=btn.dataset.kind;
  savedOnly=false;
  render();
};
let matchingIds = [];
byId("landscapes").innerHTML = scenery.map(item => `
  <button class="landscape scene-${item.key}" data-backdrop="${item.key}" aria-pressed="false">
    <span>${item.name}</span>
  </button>`).join("");
byId("landscapes").onclick = event => {
  const button = event.target.closest("[data-backdrop]");
  if (!button) return;
  backdropFilter = backdropFilter === button.dataset.backdrop ? "" : button.dataset.backdrop;
  limit = 12;
  render();
};
const paperFilter=byId("paperFilter");
const paperCount=paperFilter.querySelector("summary b");
function resetPaper(){
  for(const radio of paperFilter.querySelectorAll("input"))radio.checked=radio.defaultChecked;
}
function closePaper(){
  paperFilter.open=false;
  paperFilter.querySelector("summary").focus({preventScroll:true});
}
paperFilter.onchange=()=>{limit=12;render()};
byId("paperReset").onclick=()=>{resetPaper();limit=12;render()};
byId("paperDone").onclick=()=>{
  closePaper();
  byId("grid").scrollIntoView({block:"start",behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});
};
paperFilter.addEventListener("keydown",e=>{if(e.key==="Escape")closePaper()});
for(const event of ["pointerdown","focusin"]){
  document.addEventListener(event,e=>{
    if(paperFilter.open&&!paperFilter.contains(e.target))paperFilter.open=false;
  });
}
function clearFilters() {
  house=-1;
  resetPaper();
  category = -1; kindFilter="all";
  backdropFilter = openingFilter = layoutFilter = effectFilter = priceFilter = "";
  seasonFilter="";
  for (const control of [openingSelect,layoutSelect,effectSelect,priceSelect,byId("query")]) control.value = "";
  limit = 12;
}
byId("clearAll").onclick = () => { clearFilters(); savedOnly = false; render(); };
function render() {
  renderPlans();
  byId("kinds").innerHTML=Object.entries({all:{label:"Tất cả"},...kinds}).map(([key,k])=>
    `<button type="button" data-kind="${key}" aria-pressed="${key===kindFilter}">${k.label} <small>${key==="all"?templates.length:templates.filter(t=>t.kind===key).length}</small></button>`).join("");
  const celebration=kindFilter!=="all"&&kindFilter!=="wedding";
  document.querySelector(".live-title strong").textContent=celebration?"Thử tên trên thiệp":"Thử tên hai bạn";
  byId("liveNames").placeholder=celebration?kinds[kindFilter].example:"Ví dụ: Minh Anh & Đức Huy";
  byId("landscapes").hidden=kindFilter!=="wedding"&&kindFilter!=="all";
  for (const button of byId("landscapes").children) {
    button.setAttribute("aria-pressed",button.dataset.backdrop === backdropFilter);
  }
  const query = normalize(byId("query").value.trim());
  paperFilter.querySelector("[name=paperImage]").closest("fieldset").hidden=celebration;
  const hue=paperFilter.querySelector("[name=paperHue]:checked").value;
  const image=paperFilter.querySelector("[name=paperImage]:checked").value;
  const active=[hue,image].filter(Boolean).length;
  paperCount.hidden=!active;
  paperCount.textContent=active;
  for(const b of galleryRail.children)b.setAttribute("aria-pressed",Number(b.dataset.house)===house);
  const matchesPaper=t=>(house<0||t.collection===Folio.atelier[house][0])&&(!hue||t.paper.hue===hue)&&(!image||t.paper.media===image);
  const list = templates.filter(t =>
    matchesPaper(t) && (kindFilter==="all"||t.kind===kindFilter) &&
    (!seasonFilter || seasonalGroups[seasonFilter](t)) &&
    (!backdropFilter || t.backdrop.key === backdropFilter) &&
    (category < 0 || t.group === category) &&
    (!openingFilter || t.openingMode === openingFilter) &&
    (!layoutFilter || t.layout === layoutFilter) &&
    (effectFilter === "" || String(t.effectIndex) === effectFilter) &&
    matchPrice(t.price) &&
    (!savedOnly || favorites.includes(t.id)) &&
    normalize(kinds[t.kind].label+" "+sampleCode(t.id).replace("–","-") + " " + t.backdrop.name + " " + t.name + " " + t.effect + " " + (t.layoutLabel || "") + " " + (t.openingLabel || "") + " " + groups[t.group]).includes(query)
  );
  if(byId("sort").value==="default"){
    const rank=seasonFilter==="best"?best:seasonFilter==="recent"?recent:null;
    if(rank)list.sort((a,b)=>rank.indexOf(a.id)-rank.indexOf(b.id));
    else if(kindFilter==="wedding"&&house<0){
      const displayOrder=[1,256,259,280];
      const priority=t=>{
        const index=displayOrder.indexOf(t.id);
        if(index>=0)return index-displayOrder.length;
        if(t.collection)return t.paper.media==="photo"?0:2;
        return t.id>=221&&t.id<=226?1:3;
      };
      list.sort((a,b)=>priority(a)-priority(b));
    }
  }
  if (byId("sort").value !== "default") {
    list.sort((a, b) => (a.price - b.price) * (byId("sort").value === "low" ? 1 : -1));
  }

  matchingIds = list.map(t => t.id);
  byId("paperDone").textContent=list.length+(document.documentElement.lang==="en"?" designs":" mẫu thiệp");
  for(const b of document.querySelectorAll("[data-season]"))b.setAttribute("aria-pressed",String(b.dataset.season===seasonFilter));
  byId("clearAll").hidden = ![house>=0,hue,image,seasonFilter,backdropFilter, query, openingFilter, layoutFilter, effectFilter, priceFilter, savedOnly, category >= 0].some(Boolean);
  byId("filters").innerHTML = ["Tất cả", ...groups].map((g, i) => {
    const count = templates.filter(t => matchPrice(t.price)&&matchesPaper(t)&&(kindFilter==="all"||kindFilter===t.kind)&&(!seasonFilter||seasonalGroups[seasonFilter](t))&&(i===0||t.group===i-1)).length;
    return `<button type="button" data-cat="${i - 1}" aria-pressed="${category === i - 1}">${g} <em>${count}</em></button>`;
  }).join("");

  byId("saveCount").textContent = favorites.length;
  byId("saved").setAttribute("aria-pressed", savedOnly);
  const parts = [list.length + " mẫu" + (savedOnly ? " đã lưu" : " thiệp")];
  if(house>=0)parts.push(Folio.atelier[house][0]);
  if (category >= 0) parts.push(groups[category]);
  if (openingFilter && typeof openingLabels !== "undefined") parts.push(openingLabels[openingFilter] || openingFilter);
  if (layoutFilter) parts.push(layoutLabels[layoutFilter] || layoutFilter);
  if (effectFilter !== "" && typeof effectNames !== "undefined") parts.push(effectNames[Number(effectFilter)]);
  if (priceFilter) parts.push(priceSelect.selectedOptions[0].textContent);
  byId("count").textContent = parts.join(" · ");

  removeTeaser();
  byId("grid").innerHTML = list.slice(0, limit).map(t => {
    const ink = finish(t);
    const accent = accentFor(t);
    const ground = groundFor(t);
    const compared = compareIds.includes(t.id);
    const tier=Folio.packageFor(t.price);
    return `<article class="tile" data-cut="${t.openingMode}">
      <button type="button" class="open" data-id="${t.id}" aria-label="Xem mẫu ${escapeText(t.name)}">
        ${invitation(t, liveDetails,true)}
        <span class="card-badges">
          <span class="card-tag">${sampleCode(t.id)} · ${t.kind==="wedding"?t.backdrop.name:kinds[t.kind].label}</span>
          <span class="swatches" aria-hidden="true">
            <i style="background:${ink}"></i>
            <i style="background:${accent}"></i>
            <i style="background:${ground}"></i>
          </span>
        </span>
        <span class="row"><strong>${escapeText(t.name)}</strong><b>${money(t.price)}</b></span>
        <span class="planLine" data-level="${tier.level}"><b>${tier.name}</b> ${tier.photos} ${planText("ảnh","photos")} · ${tier.signature?planText("Bộ ba ảnh & ép kim","Triptych & foil"):tier.album?planText("Lật trang","Flip album"):tier.chapters?planText("Theo chương","Chapters"):tier.intro?planText("Phim mở đầu","Film intro"):tier.video?planText("Video MP4","MP4 video"):tier.mp3?planText("MP3 riêng","Custom MP3"):planText("Nhạc có sẵn","Built-in music")}</span>
        <span class="card-recipe" aria-label="Thông số mẫu">
          <i>${escapeText(Folio.finish(t.paper).label)}</i>
          <i>${escapeText(t.openingLabel || "")}</i>
          <i>${escapeText(t.effect)}</i>
        </span>
      </button>
      <div class="tile-actions">
        <button type="button" class="sample-cta" data-id="${t.id}">Trải nghiệm ↗</button>
        <div class="tile-actions-left">
          <button type="button" class="compare-btn" data-compare="${t.id}" aria-pressed="${compared}" aria-label="So sánh mẫu ${escapeText(t.name)}">${compared ? "✓ Đã chọn" : "+ So sánh"}</button>
          <button type="button" class="heart" aria-label="Lưu mẫu ${escapeText(t.name)}" aria-pressed="${favorites.includes(t.id)}" data-save="${t.id}">${favorites.includes(t.id) ? "♥" : "♡"}</button>
        </div>
      </div>
    </article>`;
  }).join("") || `<div><p>Chưa tìm thấy mẫu phù hợp.</p><button type="button" class="textBtn" id="reset">Xem tất cả mẫu</button>${savedOnly && favorites.length ? "" : ""}</div>`;

  byId("more").hidden = list.length <= limit;
  renderCompareBar();
}

// Only one silent live sample is mounted, after the cursor settles.

function removeTeaser(){
  clearTimeout(teaserTimer);
  teaserFrame?.remove();
  teaserFrame=teaserHost=null;
}
byId("grid").addEventListener("pointerover",e=>{
  if(quiet||e.pointerType!=="mouse")return;
  const host=e.target.closest(".open .art");
  if(!host||host===teaserHost)return;
  removeTeaser();
  teaserHost=host;
  teaserTimer=setTimeout(()=>{
    if(!host.isConnected||dialog.open||document.hidden||!host.matches(":hover"))return;
    const product=templates[Number(host.closest(".open").dataset.id)-1];
    const tmp=document.createElement("template");
    tmp.innerHTML=weddingFrame(product,{...liveDetails,extra:{music:"off"}},"teaser");
    const frame=tmp.content.firstElementChild;
    frame.className="tileTeaser";
    frame.inert=true;
    frame.setAttribute("aria-hidden","true");
    frame.removeAttribute("allow");
    const scale=host.clientWidth/520;
    frame.style.height=Math.ceil(host.clientHeight/scale)+"px";
    frame.style.transform="scale("+scale+")";
    frame.onload=()=>{
      if(frame!==teaserFrame)return;
      frame.classList.add("loaded");
      teaserTimer=setTimeout(()=>{
        if(frame!==teaserFrame)return;
        const page=frame.contentDocument;
        page.querySelector("#skipGuest,#seal")?.click();
      },900);
    };
    teaserFrame=frame;
    host.append(frame);
  },540);
});
byId("grid").addEventListener("pointerout",e=>{
  if(teaserHost&&!teaserHost.contains(e.relatedTarget))removeTeaser();
});
addEventListener("resize",removeTeaser);
document.addEventListener("visibilitychange",removeTeaser);

function show(content) {
  removeTeaser();
  stopSampleMusic();
  byId("panel").innerHTML = content;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}

async function shareListIds(ids, label = "danh sách mẫu") {
  const clean = ids.filter(id => Number.isInteger(id) && id >= 1 && id <= templates.length).slice(0, 6);
  if (!clean.length) return;
  const shareUrl = location.origin + location.pathname + "#list=" + clean.join(",");
  try {
    await navigator.clipboard.writeText(shareUrl);
    toast(`Đã sao chép link ${label}! Gửi qua Zalo để chọn cùng nhé.`);
  } catch {
    toast("Link chia sẻ: " + shareUrl);
  }
}

function openCompare(idsToShow = compareIds, titleText = "") {
  const picked = idsToShow.map(id => templates.find(t => t.id === id)).filter(Boolean);
  if (!picked.length) return;
  const heading = titleText || `So sánh ${picked.length} mẫu thiệp`;
  show(`<h2>${escapeText(heading)}</h2>
    <div class="actions" style="margin-top:6px">
      <button type="button" class="textBtn" id="shareCompareList">Sao chép link chia sẻ danh sách ↗</button>
    </div>
    <div class="compare-grid">
      ${picked.map(t => `<div class="compare-col">
        ${invitation(t, liveDetails)}
        <h3>${escapeText(t.name)}</h3>
        ${planNote(Folio.packageFor(t.price))}
        <div class="compare-meta">
          <div><span>Giá</span><strong>${money(t.price)}</strong></div>
          <div><span>${document.documentElement.lang==="en"?"Finish":"Chất liệu & chi tiết"}</span><strong>${escapeText(Folio.finish(t.paper).label)}</strong></div>
          <div><span>Phong cách</span><strong>${escapeText(groups[t.group])}</strong></div>
          <div><span>Kiểu mở đầu</span><strong>${escapeText(t.openingLabel || "")}</strong></div>
          <div><span>Bố cục thẻ</span><strong>${escapeText(t.layoutLabel || "")}</strong></div>
          ${t.kind!=="wedding"?`<div><span>Dịp</span><strong>${escapeText(kinds[t.kind].label)}</strong></div>
          `:`<div><span>Màn chào</span><strong>${escapeText(t.layoutLabel || "")}</strong></div>
          <div><span>Hero</span><strong>${escapeText(heroLabels[t.heroMode] || t.heroMode)}</strong></div>
          <div><span>Trình tự xem</span><strong>${escapeText(flowLabels[t.flowMode] || t.flowMode)}</strong></div>
          <div><span>Font chữ</span><strong>${escapeText(fontLabels[t.fontMode] || t.fontMode)}</strong></div>
          <div><span>Lịch trình</span><strong>${escapeText(eventsLabels[t.eventsMode] || t.eventsMode)}</strong></div>
          <div><span>Album</span><strong>${escapeText(galleryLabels[t.galleryMode] || t.galleryMode)}</strong></div>
          <div><span>Chuyện tình</span><strong>${escapeText(storyLabels[t.storyMode] || t.storyMode)}</strong></div>`}
          <div><span>Hiệu ứng</span><strong>${escapeText(t.effect)}</strong></div>
        </div>
        <button type="button" class="primary" data-pick-compare="${t.id}">Xem thử mẫu này ↗</button>
      </div>`).join("")}
    </div>`);
  byId("shareCompareList").onclick = () => shareListIds(picked.map(t => t.id), `${picked.length} mẫu đã chọn`);
  byId("panel").querySelectorAll("[data-pick-compare]").forEach(btn => {
    btn.onclick = () => preview(Number(btn.dataset.pickCompare));
  });
}

function sendToIframe(payload) {
  const frame = byId("frameWrap")?.querySelector("iframe");
  if (frame?.contentWindow) {
    frame.contentWindow.postMessage(payload, location.origin);
  }
}

async function prepareCover(file) {
  if (!["image/jpeg","image/png","image/webp"].includes(file.type) || file.size > 8*1024*1024) {
    throw Error("Chọn ảnh JPG, PNG hoặc WebP tối đa 8 MB.");
  }
  const image = await createImageBitmap(file);
  const scale = Math.min(1, 1800 / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  const context = canvas.getContext("2d");
  context.fillStyle = "#fffaf5";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  for (const quality of [.88,.75,.6]) {
    const jpeg = canvas.toDataURL("image/jpeg", quality);
    if (jpeg.length < 2000000) return jpeg;
  }
  throw Error("Ảnh quá lớn. Bạn thử ảnh có độ phân giải thấp hơn nhé.");
}

function preview(id) {
  rememberDesign(id);
  if (chosen && chosen.kind!==templates[id-1].kind) { details={}; customPhotoDataUrl=""; }
  if (chosen?.id !== id) {
    details = { ...liveDetails, ...details };
    delete details.openingOverride;
  }
  chosen = templates.find(t => t.id === id);
  const isEvent=chosen.kind!=="wedding";
  const currentOpening = details.openingOverride || chosen.openingMode;
  const openingOpts = openingModes.map(k =>
    `<option value="${k}" ${k === currentOpening ? "selected" : ""}>${escapeText(openingLabels[k])}</option>`
  ).join("");

  const en=document.documentElement.lang==="en";
  const say=(vi,english)=>en?english:vi;
  const ico=key=>`<svg aria-hidden="true" focusable="false" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${{
    prev:'<path d="m15 5-7 7 7 7"/>',next:'<path d="m9 5 7 7-7 7"/>',
    desktop:'<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M12 17v4m-5 0h10"/>',
    mobile:'<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/>',
    share:'<path d="M10 13a5 5 0 0 0 7.6.6l3-3a5 5 0 0 0-7-7L12 5m2 6a5 5 0 0 0-7.6-.6l-3 3a5 5 0 0 0 7 7L12 19"/>',
    upload:'<rect x="3" y="5" width="18" height="15" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 15-4-4-8 9"/>',
    open:'<rect x="2" y="4" width="20" height="16" rx="3"/><path d="m3 6 9 7 9-7"/>',
    arrow:'<path d="M4 12h16m-6-6 6 6-6 6"/>',
    info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.5"/>',
    settings:'<path d="M4 7h4m4 0h8M4 17h8m4 0h4"/><circle cx="10" cy="7" r="2"/><circle cx="14" cy="17" r="2"/>'
  }[key]}</svg>`;
  show(`<div class="wedding-view sampleStudio">
    <div class="studioTop">
      <div class="studioIdentity">
        <div class="stepDesign">
          <button type="button" id="prevSample" aria-label="${say("Mẫu trước","Previous design")}" title="←">${ico("prev")}</button>
          <button type="button" id="nextSample" aria-label="${say("Mẫu kế tiếp","Next design")}" title="→">${ico("next")}</button>
        </div>
        <div class="studioTitle">
          <strong title="${escapeText(chosen.name)}">${escapeText(chosen.name).replace(" · ","&nbsp;· ")}</strong>
          <div><span>${sampleCode(id)}</span> <i></i> <b>${money(chosen.price)}</b></div>
        </div>
      </div>
      <div class="deviceTabs" role="group" aria-label="${say("Chế độ xem","Device preview")}">
        <button type="button" id="viewDesk" aria-pressed="${!previewMobile}" aria-label="${say("Máy tính","Desktop")}">${ico("desktop")}<span>Máy tính</span></button>
        <button type="button" id="viewMob" aria-pressed="${previewMobile}" aria-label="${say("Điện thoại","Phone")}">${ico("mobile")}<span>Điện thoại</span></button>
      </div>
      <button type="button" id="shareSample" class="studioShare" aria-label="${say("Sao chép link mẫu","Copy preview link")}" title="${say("Sao chép link mẫu","Copy preview link")}">${ico("share")}<span>Sao chép link</span></button>
      <button type="button" class="studioPick" id="customize"><span>${Folio.pages?say("Thử nội dung","Try details"):"Chọn mẫu này"}</span>${ico("arrow")}</button>
      <div class="studioTools">
        <div class="designMeta"><span>${escapeText(groups[chosen.group])} · ${escapeText(chosen.effect)}</span></div>
        <label class="coverTrigger" title="${say("Ảnh thử chỉ được xử lý trên thiết bị của bạn","This preview stays on your device")}">
          ${ico("upload")}<span>+ Tải ảnh bìa</span><input type="file" id="tryPhotoInput" accept="image/jpeg,image/png,image/webp">
        </label>
        <label class="studioSelect">${ico("open")}<select id="openingSwitch" aria-label="${say("Kiểu mở thiệp","Opening style")}">${openingOpts}</select></label>
        <button type="button" class="fxSwitch" id="fxSwitch" aria-expanded="false" aria-controls="photoSettings">${ico("settings")} ${say("Ảnh","Photo")}</button>
        ${photoChoices(chosen,details.extra||{},true)}
        <button type="button" id="specToggle" aria-label="${say("Thông tin mẫu","Design details")}" aria-expanded="false" aria-controls="specDrawer">${ico("info")}<span>Thông tin</span></button>
      </div>
    </div>
    <div class="frame-wrap ${previewMobile ? "is-mobile" : ""}" id="frameWrap">
      <aside class="spec-drawer" id="specDrawer" hidden>
        <h4>Thiết kế ${sampleCode(id)}</h4>
        ${planNote(Folio.packageFor(chosen.price))}
        <div class="spec-list">
          <div><span>Phong cách</span><strong>${escapeText(groups[chosen.group])}</strong></div>
          <div><span>${say("Chất liệu & chi tiết","Finish")}</span><strong>${escapeText(Folio.finish(chosen.paper).label)}</strong></div>
          <div><span>Kiểu mở đầu</span><strong id="specOpening">${escapeText(openingLabels[currentOpening] || "")}</strong></div>
          ${isEvent?`<div><span>${say("Dịp","Occasion")}</span><strong>${en?kinds[chosen.kind].en:kinds[chosen.kind].label}</strong></div>
          `:`<div><span>Màn chào</span><strong>${escapeText(chosen.layoutLabel || "")}</strong></div>
          <div><span>Kiểu Hero</span><strong>${escapeText(heroLabels[chosen.heroMode] || "")}</strong></div>
          <div><span>Trình tự xem</span><strong>${escapeText(flowLabels[chosen.flowMode] || "")}</strong></div>
          <div><span>Font chữ</span><strong>${escapeText(fontLabels[chosen.fontMode] || "")}</strong></div>
          <div><span>Chân dung</span><strong>${escapeText(coupleLabels[chosen.coupleMode] || "")}</strong></div>
          <div><span>Lịch trình</span><strong>${escapeText(eventsLabels[chosen.eventsMode] || "")}</strong></div>
          <div><span>Album ảnh</span><strong>${escapeText(galleryLabels[chosen.galleryMode] || "")}</strong></div>
          <div><span>Chuyện tình</span><strong>${escapeText(storyLabels[chosen.storyMode] || "")}</strong></div>`}
          <div><span>Hiệu ứng động</span><strong>${escapeText(chosen.effect)}</strong></div>
        </div>
      </aside>
      ${weddingFrame(chosen, details)}
    </div>
  </div>`);

  const iframe = byId("frameWrap").querySelector("iframe");
  {
    const panel=byId("photoSettings");
    const trigger=byId("fxSwitch");
    trigger.onclick=()=>{
      const open=panel.classList.toggle("revealOptions");
      trigger.setAttribute("aria-expanded",String(open));
    };
    const apply=(changed)=>{
      const fx=panel.querySelector("[name=photoFx]").value,tone=panel.querySelector("[name=tone]").value;
      if(changed)details.extra={...details.extra,[changed.target.name]:changed.target.value};
      sendToIframe({type:"photo-settings",photoFx:fx,tone});
    };
    panel.onchange=apply;
    byId("removeTryCover").onclick=()=>{
      customPhotoDataUrl="";
      details.includeCover=false;
      sendToIframe({type:"nep-custom-photo",dataUrl:""});
      byId("removeTryCover").hidden=true;
    };
    iframe.addEventListener("load",()=>{
      if(!panel.isConnected)return;
      apply();
      if(customPhotoDataUrl)sendToIframe({type:"nep-custom-photo",dataUrl:customPhotoDataUrl});
    },{once:true});
  }
  byId("openingSwitch").onchange = e => {
    const val = e.target.value;
    details.openingOverride = val;
    sendToIframe({ type: "nep-set-opening", opening: val });
    const specOp = byId("specOpening");
    if (specOp) specOp.textContent = openingLabels[val] || val;

  };

  const fileControl=byId("tryPhotoInput");
  const uploadLabel=fileControl.previousElementSibling;
  const syncUploadLabel=()=>uploadLabel.textContent=customPhotoDataUrl?say("Thay ảnh","Replace"):say("Tải ảnh bìa","Upload cover");
  syncUploadLabel();
  byId("removeTryCover").addEventListener("click",syncUploadLabel);
  fileControl.onchange = async e => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value="";
    const select = byId("customize");
    fileControl.disabled=select.disabled=true;
    uploadLabel.textContent=say("Đang tải…","Loading…");
    try {
      const photo = await prepareCover(file);
      if (!select.isConnected) return;
      details.includeCover = false;
      customPhotoDataUrl = photo;
      byId("removeTryCover").hidden=false;
      sendToIframe({ type: "nep-custom-photo", dataUrl: photo });

    } catch (err) {
      toast(err.name === "Error" ? err.message : "Không đọc được ảnh, hãy thử ảnh khác.");
    } finally {
      fileControl.disabled=select.disabled=false;
      syncUploadLabel();
    }
  };

  byId("specToggle").onclick = e => {
    const drawer = byId("specDrawer");
    const open = drawer.hidden;
    drawer.hidden = !open;
    e.currentTarget.setAttribute("aria-expanded", String(open));
  };

  const setViewport = mobile => {
    previewMobile = mobile;
    byId("frameWrap").classList.toggle("is-mobile", mobile);
    byId("viewDesk").setAttribute("aria-pressed", !mobile);
    byId("viewMob").setAttribute("aria-pressed", mobile);
  };
  byId("viewDesk").onclick = () => setViewport(false);
  byId("viewMob").onclick = () => setViewport(true);
  byId("shareSample").onclick = async () => {
    const shareUrl = location.origin + location.pathname + "#sample=" + id;
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast("Đã sao chép link mẫu " + chosen.name + "!");
    } catch {
      toast("Link mẫu: " + shareUrl);
    }
  };
  const browsing = matchingIds.includes(id) ? matchingIds : templates.map(t => t.id);
  for (const [button, step] of [["prevSample",-1],["nextSample",1]]) {
    byId(button).hidden = browsing.length < 2;
    byId(button).onclick = () => preview(browsing[(browsing.indexOf(id)+step+browsing.length)%browsing.length]);
  }
  byId("customize").onclick = customize;
}

function photoChoices(design,extra,compact=false){
  const english=document.documentElement.lang==="en";
  const choices=(key,label,options,selected)=>`<select name="${key}" aria-label="${label}">${Object.entries(options).map(([val,text])=>`<option value="${val}" ${val===selected?"selected":""}>${text}</option>`).join("")}</select>`;
  const fxLabel=english?"Photo motion":"Chuyển động ảnh";
  const toneLabel=english?"Color filter":"Màu ảnh";
  const fx=choices("photoFx",fxLabel,english?{zoom:"Slow zoom",drift:"Pan",shine:"Light sweep",sway:"Sway",still:"Still"}:photoFx,extra.photoFx||defaultPhotoFx(design));
  const tone=choices("tone",toneLabel,english?{natural:"Original",warm:"Warm",film:"Film",mono:"Black and white"}:photoTones,extra.tone||"natural");
  if(compact)return `<div class="photoOptions" id="photoSettings"><label class="studioSelect" title="${fxLabel}">${fx}</label><label class="studioSelect" title="${toneLabel}">${tone}</label>
    <button id="removeTryCover" ${customPhotoDataUrl?"":"hidden"}>${english?"Remove":"Bỏ ảnh"}</button></div>`;
  return `<div class="photoPanel"><strong>${english?"Cover & album":"Ảnh bìa và album"}</strong>
    <small>${english?"Choose a cover effect and a filter for all photos.":"Chọn hiệu ứng cho ảnh bìa và màu cho cả bộ ảnh."}</small>
    <div class="eventFields"><label class="field">${fxLabel}${fx}</label><label class="field">${toneLabel}${tone}</label></div>
    <div id="photoStage" hidden><img alt=""></div></div>`;
}

function setupPhotoPanel(form,rental){
  const stage=form.querySelector("#photoStage");
  if(!stage)return;
  const img=stage.querySelector("img");
  function refresh(){
    const src=rental?(rental.has_cover?"api/personal/"+rental.token+"/cover?v="+rental.version:""):customPhotoDataUrl;
    stage.hidden=!src;
    if(src)img.src=src;
    else img.removeAttribute("src");
    stage.dataset.fx=form.elements.photoFx.value;
    stage.dataset.tone=form.elements.tone.value;
  }
  form.addEventListener("photochange",refresh);
  form.elements.photoFx.onchange=form.elements.tone.onchange=refresh;
  refresh();
  if(rental)return;
  const holder=form.querySelector(".photoPanel");
  holder.insertAdjacentHTML("afterbegin",`<div class="coverInput"><label class="chooseCover">+ ${document.documentElement.lang==="en"?"Choose cover":"Chọn ảnh bìa"}<input id="pickDirectCover" type="file" accept="image/jpeg,image/webp,image/png"></label></div>`);
  const input=form.querySelector("#pickDirectCover");
  input.onchange=async()=>{
    const file=input.files[0];
    if(!file)return;
    input.value="";
    const submit=form.querySelector(".primary");
    input.disabled=submit.disabled=true;
    try{
      const photo=await prepareCover(file);
      if(!form.isConnected)return;
      customPhotoDataUrl=photo;
      details.includeCover=false;
      form.querySelector(".photo-choice")?.remove();
      holder.insertAdjacentHTML("afterend",`<div class="photo-choice"><label><input name="includeCover" type="checkbox"> ${document.documentElement.lang==="en"?"Save this cover with my order":"Lưu ảnh này cùng đơn và hiển thị trên thiệp gửi khách"}</label><button type="button" id="discardPhoto" aria-label="Bỏ ảnh">×</button></div>`);
      byId("discardPhoto").onclick=discardCover;
      refresh();
    }catch(err){toast(err.name==="Error"?err.message:"Không đọc được ảnh này.");}
    finally{input.disabled=submit.disabled=false;}
  };
}
function discardCover(){
  customPhotoDataUrl="";
  details.includeCover=false;
  dialog.querySelector(".photo-choice")?.remove();
  byId("orderForm").dispatchEvent(new Event("photochange"));
}

function customize(rental = null) {
  if (!rental?.token) rental = null;
  const extra = (rental||details).extra || {};
  const design = rental ? templates[rental.template-1] : chosen;
  const wedding=design.kind==="wedding";
  const tier=Folio.packageFor(rental?rental.package_price:design.price);
  show(`<h2>Thiệp của bạn</h2>
    <p>${escapeText(design.name)} · ${escapeText(design.layoutLabel || "")} · ${money(rental?.price ?? design.price)}</p>
    ${planNote(tier)}
    <form id="orderForm">
      <label class="field">Tên trên thiệp *<input name="names" maxlength="90" required placeholder="${escapeText(kinds[design.kind].example)}"></label>
      <div class="eventFields">
        <label class="field">Loại thiệp<select name="occasion">
          ${wedding?`<option>Lễ thành hôn</option><option>Lễ đính hôn</option><option>Lễ ăn hỏi</option>
          <option>Lễ vu quy</option><option>Lễ tân hôn</option><option>Tiệc báo hỷ</option>`:`<option>${kinds[design.kind].label}</option>`}
        </select></label>
        <label class="field">Ngày tổ chức *<input type="date" name="date" required></label>
      </div>
      <label class="field">Giờ và địa điểm *<input name="venue" maxlength="240" required placeholder="17h30, Nhà hàng…"></label>
      ${!rental && customPhotoDataUrl ? `<div class="photo-choice">
        <label><input name="includeCover" type="checkbox" ${details.includeCover?"checked":""}> Lưu ảnh này cùng đơn hàng và hiển thị trên thiệp gửi khách</label>
        <button type="button" id="discardPhoto" aria-label="Bỏ ảnh">×</button>
      </div>` : ""}
      <div class="eventFields">
        <label class="field">Ngôn ngữ thiệp<select name="language"><option value="vi">Tiếng Việt</option><option value="en">English</option></select></label>
        <label class="field">Giao diện<select name="mode"><option value="auto">Theo giờ ngày và đêm</option><option value="day">Ban ngày</option><option value="night">Ban đêm</option></select></label>
        <label class="field">Hiệu ứng không gian<select name="effect"><option value="theme">Theo mẫu</option><option value="petals">Cánh hoa</option><option value="fireflies">Đom đóm</option><option value="snow">Tuyết rơi</option><option value="fireworks">Pháo hoa</option><option value="off">Tắt hiệu ứng</option></select></label>
        ${tier.intro?`<label class="field">Mở đầu<select name="intro"><option value="paper">Theo mẫu</option><option value="movie">Đoạn phim mở đầu</option></select></label>`:'<input type="hidden" name="intro" value="paper">'}
      </div>
      ${rental?"":`<label class="field">${document.documentElement.lang==="en"?"Opening":"Kiểu mở thiệp"}<select name="opening">${openingModes.map(k=>`<option value="${k}" ${k===(details.openingOverride||design.openingMode)?"selected":""}>${escapeText(openingLabels[k])}</option>`).join("")}</select></label>`}
      ${photoChoices(design,extra)}
      <div id="songs"></div>
      <details class="extra-details">
        <summary>${wedding?"+ Thông tin gia đình, quà mừng và lời ngỏ":"+ Liên hệ và lời mời riêng"}</summary>
        <div class="extra-grid">
          <label class="field">Bố mẹ Nhà Trai<input name="groomParents" maxlength="180" placeholder="Ông ... & Bà ..."></label>
          <label class="field">Bố mẹ Nhà Gái<input name="brideParents" maxlength="180" placeholder="Ông ... & Bà ..."></label>
          <label class="field field-full">Số điện thoại liên hệ<input name="contactPhone" maxlength="40" placeholder="09xx xxx xxx"></label>
          <label class="field">Ngân hàng Chú rể<input name="groomBank" maxlength="60" placeholder="Vietcombank"></label>
          <label class="field">STK Chú rể<input name="groomAccount" maxlength="60" placeholder="0123456789"></label>
          <label class="field field-full">Tên chủ TK Chú rể<input name="groomOwner" maxlength="80" placeholder="NGUYEN VAN A"></label>
          <label class="field">Ngân hàng Cô dâu<input name="brideBank" maxlength="60" placeholder="Techcombank"></label>
          <label class="field">STK Cô dâu<input name="brideAccount" maxlength="60" placeholder="1903..."></label>
          <label class="field field-full">Tên chủ TK Cô dâu<input name="brideOwner" maxlength="80" placeholder="TRAN THI B"></label>
          <label class="field field-full">Lời ngỏ riêng gửi khách mời<textarea name="customNote" rows="3" maxlength="500" placeholder="Viết vài dòng tâm sự riêng của hai bạn…"></textarea></label>
        </div>
      </details>
      <div class="actions">
        <button class="primary">Xem trước đơn</button>
        <button type="button" id="back" class="textBtn">Quay lại</button>
      </div>
    </form>`);
  const form = byId("orderForm");
  if(Folio.pages){
    form.querySelector(".photo-choice")?.remove();
    form.querySelector(".extra-details")?.remove();
    form.querySelector(".actions .primary").textContent=planText("Xem thiệp thử","Preview invitation");
    form.insertAdjacentHTML("afterbegin",`<p class="previewHelp">${planText("Dùng thông tin mẫu để thử bố cục. Link chia sẻ chỉ mở mẫu gốc.","Try the layout with sample details. Shared links open the original design.")}</p>`);
  }
  form.elements.language.value=extra.language||document.documentElement.lang;
  if(!wedding) {
    for(const label of form.querySelectorAll(".extra-grid label")){
      if(!label.querySelector('[name="contactPhone"],[name="customNote"]')) label.remove();
    }
  }
  setupPhotoPanel(form,rental);
  songPicker(extra.music, rental);
  if (rental) return rentalEditor(form,rental);
  ["names", "date", "venue"].forEach(k => { if (details[k]) form.elements[k].value = details[k]; });
  Object.entries(extra).forEach(([k, v]) => { if (form.elements[k] && v && (k!=="occasion"||[...form.elements[k].options].some(opt=>opt.value===v))) form.elements[k].value = v; });

  if(!tier.intro)form.elements.intro.value="paper";
  if (byId("discardPhoto")) byId("discardPhoto").onclick=discardCover;
  byId("back").onclick = () => {
    const raw=Object.fromEntries(new FormData(form));
    const preserved={};
    for(const key of ["occasion","language","mode","effect","intro","music","customNote","contactPhone","groomParents","brideParents","groomBank","groomAccount","groomOwner","brideBank","brideAccount","brideOwner"]){
      if(key in raw)preserved[key]=raw[key];
    }
    details={...details,names:raw.names,date:raw.date,venue:raw.venue,openingOverride:raw.opening,
      includeCover:raw.includeCover==="on",extra:{...details.extra,...preserved,photoFx:raw.photoFx,tone:raw.tone}};
    preview(chosen.id);
  };
  form.onsubmit = e => {
    e.preventDefault();
    const raw = Object.fromEntries(new FormData(e.target));
    if (!raw.names.trim() || !raw.venue.trim()) {
      toast("Vui lòng điền tên và địa điểm.");
      form.elements[!raw.names.trim() ? "names" : "venue"].focus();
      return;
    }
    const extraFields = {music: raw.music === "localPreview" ? "piano" : raw.music, occasion: raw.occasion,language:raw.language,mode:raw.mode,intro:raw.intro,effect:raw.effect,photoFx:raw.photoFx,tone:raw.tone};
    ["groomParents", "brideParents", "contactPhone", "groomBank", "groomAccount", "groomOwner", "brideBank", "brideAccount", "brideOwner", "customNote"].forEach(k => {
      if (raw[k]?.trim()) extraFields[k] = raw[k].trim();
    });
    details = {
      ...details,
      openingOverride:raw.opening,
      includeCover: raw.includeCover === "on",
      names: raw.names.trim(),
      date: raw.date,
      venue: raw.venue.trim(),
      extra: extraFields
    };
    if(Folio.pages)return preview(chosen.id);
    confirmOrder();
  };
}

function confirmOrder() {
  const requestKey = Array.from(crypto.getRandomValues(new Uint32Array(4))).join("-");
  show(`<div class="wedding-view">
    <div class="sample-toolbar">
      <strong>${escapeText(chosen.name)}</strong>
      <span>${money(chosen.price)} · ${rentalDays} ngày từ khi xác nhận thanh toán</span>
      <button type="button" id="edit">Sửa nội dung</button>
      <button type="button" class="primary" id="buy">Đặt mua</button>
    </div>
    <div class="couponLine"><input id="coupon" maxlength="24" placeholder="Mã giảm giá" aria-label="Mã giảm giá"><button type="button" id="applyCoupon">Áp dụng</button><strong id="couponTotal"></strong><span role="status" id="notice"></span></div>
    ${planNote(Folio.packageFor(chosen.price))}
    <div class="frame-wrap">${weddingFrame(chosen, details, "review")}</div>
  </div>`);
  if (details.includeCover && customPhotoDataUrl) {
    const review = dialog.querySelector(".wedding-frame");
    review.addEventListener("load", () => {
      review.contentWindow.postMessage({type:"nep-custom-photo", dataUrl:customPhotoDataUrl}, location.origin);
    }, {once:true});
  }
  let applied=null;
  const code=byId("coupon");
  code.oninput=()=>{applied=null;byId("couponTotal").textContent="";byId("notice").textContent="";};
  byId("applyCoupon").onclick=async()=>{
    const coupon=code.value.trim();
    try{
      const result=await request("quote",{template:chosen.id,price:chosen.price,coupon});
      if(!code.isConnected||coupon!==code.value.trim()) return;
      applied=result;
      byId("couponTotal").textContent="Còn "+money(result.price);
      byId("notice").textContent="";
    }catch(err){if(code.isConnected)byId("notice").textContent=err.message;}
  };
  byId("edit").onclick = customize;
  byId("buy").onclick = async e => {
    const btn = e.currentTarget;
    const shownPrice = chosen.price;
    btn.disabled = true;
    try {
      if (!online) throw Error("Bản xem thử chưa kết nối máy chủ nhận đơn.");
      if(code.value.trim()&&!applied) throw Error("Áp dụng mã giảm giá trước khi đặt.");
      if (!(await request("auth/session")).email) return authForm(()=>{confirmOrder();if(applied){byId("coupon").value=applied.code;byId("applyCoupon").click();}});
      const order = await request("orders", {
        names: details.names,
        date: details.date,
        venue: details.venue,
        extra: {...details.extra, opening: details.openingOverride || chosen.openingMode},
        cover: details.includeCover ? customPhotoDataUrl.split(",")[1] : undefined,
        coupon:applied?.code,total:applied?.price,requestKey,
        template: chosen.id,
        price: chosen.price
      });
      location.hash = "order=" + order.token;
    } catch (err) {
      await loadPrices();
      if (!btn.isConnected) return;
      if (chosen.price !== shownPrice) {
        customize();
        toast(planText("Giá đã đổi. Hãy kiểm tra lại gói trước khi đặt.","The price changed. Review the plan before ordering."));
        return;
      }
      byId("notice").textContent = err.message;
      btn.disabled = false;
    }
  };
}

async function route() {
  const sample = location.hash.match(/^#sample=(\d+)$/);
  if (sample && templates[Number(sample[1]) - 1]) {
    preview(Number(sample[1]));
    return;
  }
  const listMatch = location.hash.match(/^#list=([\d,]+)$/);
  if (listMatch) {
    const ids = listMatch[1].split(",").map(Number).filter(n => Number.isInteger(n) && templates[n - 1]);
    if (ids.length) openCompare(ids, `${ids.length} mẫu thiệp được chia sẻ`);
    return;
  }
  const match = location.hash.match(/^#(order|invite)=([A-Za-z0-9_-]+)(&.*)?$/);
  if (!match || Folio.pages) return;
  try {
    const data = await request(match[1] + "/" + match[2]);
    if (location.hash !== match[0]) return;
    const t = templates[data.template - 1];
    if (match[1] === "invite") {
      readGreeting(data);
      show(`<div class="wedding-view delivered"><div class="frame-wrap">${weddingFrame(t, data, "invite-" + match[2])}</div></div>`);
      const inviteFrame = dialog.querySelector(".wedding-frame");
      guardInvite(inviteFrame,match[2],data.expires);
      inviteFrame.addEventListener("load", () => {
        inviteFrame.contentWindow.postMessage({type:"nep-wishes", wishes:data.wishes || []}, location.origin);
      }, {once:true});
    } else {
      const url = new URL(data.slug?"/"+data.slug:"/shop/",data.origin||location.origin);
      if(!data.slug)url.hash = "invite=" + data.invite;
      if (data.paid) return guestDashboard(data,match[2],url,t);
      const hasQr = data.bank_code && data.bank_account;
      const qrUrl = hasQr
        ? `https://img.vietqr.io/image/${encodeURIComponent(data.bank_code)}-${encodeURIComponent(data.bank_account)}-compact2.png?amount=${encodeURIComponent(data.price)}&addInfo=${encodeURIComponent("NG-" + data.id)}&accountName=${encodeURIComponent(data.bank_owner || "")}`
        : "";
      show(`<button id="mine" class="textBtn">‹ Thiệp của tôi</button><h2>Đơn NG-${data.id}</h2>
        <p>${escapeText(t.name)} · <b>${money(data.price)}</b></p>
        ${planNote(Folio.packageFor(data.package_price))}
        <h3 style="margin-top:10px">Chờ thanh toán</h3>
        ${hasQr ? `<div class="vietqr-box">
               <img src="${qrUrl}" alt="Mã VietQR thanh toán đơn NG-${data.id}">
               <div class="vietqr-info">
                 <div>Ngân hàng: <strong>${escapeText(data.bank_code)}</strong></div>
                 <div>Số tài khoản: <strong>${escapeText(data.bank_account)}</strong></div>
                 ${data.bank_owner ? `<div>Chủ TK: <strong>${escapeText(data.bank_owner)}</strong></div>` : ""}
                 <div>Số tiền: <strong>${money(data.price)}</strong></div>
                 <div>Nội dung CK: <b>NG-${data.id}</b></div>
                 <div class="actions" style="margin-top:6px">
                   <button type="button" class="textBtn" id="copyStkBtn">Sao chép STK</button>
                   <button type="button" class="textBtn" id="copyMemoBtn">Sao chép nội dung</button>
                 </div>
               </div>
             </div>` : ""}
             ${data.instructions ? `<p style="white-space:pre-line;margin-top:8px">${escapeText(data.instructions)}</p>` : ""}
             <p style="margin-top:8px">Bạn có thể mở lại đơn trong Thiệp của tôi. Kiểm tra tên người nhận, số tài khoản và số tiền trong ứng dụng ngân hàng trước khi chuyển khoản.</p>
             <button type="button" id="refresh" class="textBtn" style="margin-top:8px">Kiểm tra thanh toán ↻</button>`);
      byId("mine").onclick = myOrders;
      byId("refresh").onclick = route;
      const pending=byId("refresh");
      async function checkPayment(){
        if(!pending.isConnected || location.hash!==match[0]) return;
        try{
          if(!document.hidden && (await request("order/"+match[2])).paid){
            if(pending.isConnected) route();
            return;
          }
        }catch(err){if(err.status===401) return;}
        setTimeout(checkPayment,15000);
      }
      setTimeout(checkPayment,15000);
      if (byId("copyStkBtn")) byId("copyStkBtn").onclick = () => navigator.clipboard?.writeText(data.bank_account).then(() => toast("Đã sao chép STK!"));
      if (byId("copyMemoBtn")) byId("copyMemoBtn").onclick = () => navigator.clipboard?.writeText("NG-" + data.id).then(() => toast("Đã sao chép nội dung NG-" + data.id));
    }
  } catch (err) {
    if (err.status === 401) return authForm(route);
    show("<h2>Chưa mở được thiệp</h2><p>" + escapeText(err.message) + "</p>");
  }
}

async function loadPrices() {
  if(Folio.pages)return;
  try {
    const data = await request("catalog");
    best=(data.best||[]).filter(id=>templates[id-1]);
    byId("bestDesigns").hidden=!best.length;
    rentalDays = data.days;
    templates.forEach(t => {t.price = data.prices[t.id] ?? t.price;t.paper.offer=t.price;});
    online = true;
    render();
  } catch {
    online = false;
  }
}

byId("grid").onclick = e => {
  const btn = e.target.closest("button");
  if (!btn) return;
  if (btn.dataset.id) preview(Number(btn.dataset.id));
  if (btn.dataset.save) {
    const id = Number(btn.dataset.save);
    const added = !favorites.includes(id);
    favorites = added ? [...favorites, id] : favorites.filter(x => x !== id);
    try { localStorage.setItem("nep-saved", JSON.stringify(favorites)); } catch {}
    toast(added ? "Đã lưu mẫu vào danh sách yêu thích" : "Đã bỏ lưu mẫu");
    render();
  }
  if (btn.dataset.compare) {
    const id = Number(btn.dataset.compare);
    if (compareIds.includes(id)) {
      compareIds = compareIds.filter(x => x !== id);
    } else if (compareIds.length >= 3) {
      toast("Chỉ chọn tối đa 3 mẫu để so sánh");
      return;
    } else {
      compareIds.push(id);
    }
    render();
  }
  if (btn.id === "reset") byId("clearAll").click();
};

byId("compareOpen").onclick = () => openCompare();
byId("compareClear").onclick = () => { compareIds = []; render(); };

// Live personalization inputs
const updateLive = () => {
  const names = byId("liveNames").value.trim();
  const date = byId("liveDate").value;
  liveDetails = {};
  delete details.names;
  delete details.date;
  if (names) liveDetails.names = names;
  if (date) liveDetails.date = date;
  Object.assign(details, liveDetails);
  byId("liveReset").hidden = !names && !date;
  render();
};
byId("liveNames").oninput = updateLive;
byId("liveDate").onchange = updateLive;
byId("liveReset").onclick = () => {
  byId("liveNames").value = "";
  byId("liveDate").value = "";
  updateLive();
};

byId("saved").onclick = () => {
  savedOnly = !savedOnly;
  clearFilters();
  category = -1; kindFilter="all";
  byId("query").value = "";
  limit = 12;
  render();
  if (savedOnly && favorites.length) toast(`Đang xem ${favorites.length} mẫu đã lưu`);
  byId("catalog").scrollIntoView();
};
byId("filters").onclick = e => {
  const btn = e.target.closest("button[data-cat]");
  if (btn) {
    category = Number(btn.dataset.cat);
    limit = 12;
    render();
  }
};
if (openingSelect) openingSelect.onchange = () => { openingFilter = openingSelect.value; limit = 12; render(); };
if (layoutSelect) layoutSelect.onchange = () => { layoutFilter = layoutSelect.value; limit = 12; render(); };
if (effectSelect) effectSelect.onchange = () => { effectFilter = effectSelect.value; limit = 12; render(); };
if (priceSelect) priceSelect.onchange = () => selectTier(priceSelect.value);
byId("query").oninput = () => { if(byId("query").value) kindFilter="all"; limit = 12; render(); };
byId("sort").onchange = render;
byId("more").onclick = () => { limit += 12; render(); };

// Back to top
const toTop = byId("toTop");
window.addEventListener("scroll", () => {
  toTop.hidden = window.scrollY < 420;
}, { passive: true });
toTop.onclick = () => window.scrollTo({ top: 0, behavior: "smooth" });

// The trigger stays in the header, outside the invitation and the catalogue.
function storefrontMusic(track="off") {
  const btn=byId("musicToggle"), menu=byId("musicMenu");
  const playing=track!=="off";
  if(playing) weddingPlayer.start(track);
  else weddingPlayer.stop();
  btn.classList.toggle("playing",playing);
  btn.title=playing?"Đang phát "+songs[track]:"Chọn nhạc nền";
  btn.setAttribute("aria-label",btn.title);
  menu.querySelectorAll("[data-song]").forEach(option=>{
    option.setAttribute("aria-pressed",option.dataset.song===track);
  });
  menu.hidden=true;
  btn.setAttribute("aria-expanded","false");
}
(() => {
  const widget=byId("musicWidget"),btn=byId("musicToggle"),menu=byId("musicMenu");
  const toggle=open=>{
    menu.hidden=!open;
    btn.setAttribute("aria-expanded",String(open));
  };
  storefrontMusic();
  btn.onclick=()=>toggle(menu.hidden);
  menu.onclick=e=>{
    const option=e.target.closest("button");
    if(!option) return;
    storefrontMusic(option.getAttribute("aria-pressed")==="true"?"off":option.dataset.song);
    btn.focus({preventScroll:true});
  };
  widget.onkeydown=e=>{
    if(e.key==="Escape"){toggle(false);btn.focus();}
  };
  for(const type of ["pointerdown","focusin"]) document.addEventListener(type,e=>{
    if(!widget.contains(e.target)) toggle(false);
  });
})();



const randomBtn = byId("randomBtn");
if (randomBtn) {
  randomBtn.onclick = () => {
    const options = matchingIds.length ? matchingIds : templates.map(t => t.id);
    const pick = templates[options[Math.floor(Math.random() * options.length)]-1];
    toast("Mở ngẫu nhiên: " + pick.name + " · " + pick.effect);
    preview(pick.id);
  };
}

// 3-step style finder Quiz
const quizSteps = [
  {
    q: "Không gian tiệc cưới của hai bạn?",
    opts: [
      { id: "garden", title: "Sân vườn ngoài trời", desc: "Ánh nắng, hoa lá & không khí thoáng đãng" },
      { id: "hall", title: "Khách sạn / Nhà hàng", desc: "Chỉn chu, thanh lịch & tinh tế" },
      { id: "home", title: "Ấm cúng tại gia", desc: "Gần gũi, nhẹ nhàng & thân thương" }
    ]
  },
  {
    q: "Tông màu khiến hai bạn rung động nhất?",
    opts: [
      { id: "blush", title: "Hồng phấn & đào ấm", desc: "Ngọt ngào, mềm mại & lãng mạn" },
      { id: "sage", title: "Xanh sage & thảo mộc", desc: "Tươi mát, dịu mắt & tự nhiên" },
      { id: "champagne", title: "Kem vàng & cam đất", desc: "Sang nhẹ, ấm áp & cổ điển" },
      { id: "sky", title: "Xanh mây & oải hương", desc: "Mới mẻ, bay bổng & tinh khôi" }
    ]
  },
  {
    q: "Cảm giác thiệp bạn muốn gửi gắm?",
    opts: [
      { id: "romantic", title: "Ngọt ngào lãng mạn", desc: "Vòm cong, cánh hoa & nét chữ mềm" },
      { id: "minimal", title: "Tối giản tinh gọn", desc: "Thoáng mắt, chữ lớn & ít chi tiết" },
      { id: "heritage", title: "Cổ điển thanh lịch", desc: "Dấu sáp, chỉ vàng & nét hoài niệm" },
      { id: "modern", title: "Trẻ trung hiện đại", desc: "Bố cục tạp chí & hiệu ứng nổi bật" }
    ]
  }
];

function scoreTemplateForQuiz(t, ans) {
  let score = 0;
  if (ans[0] === "garden" && [2, 0].includes(t.group)) score += 3;
  if (ans[0] === "garden" && ["arch", "medallion", "polaroid"].includes(t.layout)) score += 2;
  if (ans[0] === "hall" && [1, 3].includes(t.group)) score += 3;
  if (ans[0] === "hall" && ["champagne", "magazine", "poster"].includes(t.layout)) score += 2;
  if (ans[0] === "home" && [0, 3].includes(t.group)) score += 2;
  if (ans[0] === "home" && ["heirloom", "split", "polaroid"].includes(t.layout)) score += 2;
  if (ans[1] === "blush" && [0].includes(t.group)) score += 4;
  if (ans[1] === "sage" && [2].includes(t.group)) score += 4;
  if (ans[1] === "champagne" && [3].includes(t.group)) score += 4;
  if (ans[1] === "sky" && [1, 4].includes(t.group)) score += 4;
  const vibeMap = { romantic: 0, minimal: 1, heritage: 3, modern: 4 };
  if (t.group === vibeMap[ans[2]]) score += 4;
  if (ans[2] === "romantic" && [0, 4, 8].includes(t.effectIndex)) score += 2;
  if (ans[2] === "minimal" && [1, 3, 9].includes(t.effectIndex)) score += 2;
  if (ans[2] === "heritage" && [5, 7, 8].includes(t.effectIndex)) score += 2;
  if (ans[2] === "modern" && [2, 6, 7].includes(t.effectIndex)) score += 2;
  return score;
}

function openQuiz(step = 0, answers = []) {
  if (step < quizSteps.length) {
    const cur = quizSteps[step];
    const bars = quizSteps.map((_, i) => `<i class="${i <= step ? "is-on" : ""}"></i>`).join("");
    show(`<div class="quiz-box">
      <div class="quiz-progress" aria-hidden="true">${bars}</div>
      <p class="label"><i></i> BƯỚC ${step + 1} / ${quizSteps.length}</p>
      <h2>${escapeText(cur.q)}</h2>
      <div class="quiz-options">
        ${cur.opts.map(o => `<button type="button" class="quiz-opt" data-qopt="${o.id}">
          <strong>${escapeText(o.title)}</strong>
          <span>${escapeText(o.desc)}</span>
        </button>`).join("")}
      </div>
      <div class="actions">
        ${step > 0 ? '<button type="button" class="textBtn" id="quizBack">← Quay lại</button>' : ""}
      </div>
    </div>`);
    byId("panel").querySelectorAll("[data-qopt]").forEach(btn => {
      btn.onclick = () => openQuiz(step + 1, [...answers.slice(0, step), btn.dataset.qopt]);
    });
    const back = byId("quizBack");
    if (back) back.onclick = () => openQuiz(step - 1, answers);
  } else {
    const ranked = [...templates]
      .sort((a, b) => scoreTemplateForQuiz(b, answers) - scoreTemplateForQuiz(a, answers))
      .slice(0, 3);
    show(`<div class="quiz-box">
      <p class="label"><i></i> GỢI Ý DÀNH RIÊNG CHO HAI BẠN</p>
      <h2>3 mẫu thiệp hợp gu nhất</h2>
      <div class="quiz-results">
        ${ranked.map(t => `<div class="quiz-card">
          ${invitation(t, liveDetails)}
          <h3>${escapeText(t.name)}</h3>
          <small>${escapeText(groups[t.group])} · ${escapeText(t.layoutLabel || "")} · ${escapeText(t.effect)}</small>
          <small><b>${money(t.price)}</b></small>
          <button type="button" class="primary" data-quiz-open="${t.id}">Xem thử mẫu này ↗</button>
        </div>`).join("")}
      </div>
      <div class="actions">
        <button type="button" class="textBtn" id="quizRestart">Chọn lại từ đầu</button>
      </div>
    </div>`);
    byId("panel").querySelectorAll("[data-quiz-open]").forEach(btn => {
      btn.onclick = () => preview(Number(btn.dataset.quizOpen));
    });
    byId("quizRestart").onclick = () => openQuiz(0, []);
  }
}

const quizBtn = byId("quizBtn");
if (quizBtn) quizBtn.onclick = () => openQuiz(0, []);

byId("guide").onclick = () => show(`<h2>Cách đặt thiệp</h2>
  <ol style="line-height:1.8;padding-left:20px;margin-top:12px">
    <li>Chọn mẫu yêu thích trong 280 thiết kế riêng biệt (thử tên, ngày cưới &amp; ảnh thật của bạn ngay trên trình duyệt).</li>
    <li>So sánh tối đa 3 mẫu, chia sẻ link danh sách qua Zalo để người thân chọn cùng.</li>
    <li>Điền thông tin lễ &amp; tùy chọn bổ sung (tên bố mẹ, STK mừng cưới, lời ngỏ riêng).</li>
    <li>Đăng nhập bằng email đã xác nhận để quản lý đơn trong Thiệp của tôi.</li>
    <li>Quét mã VietQR tự động (điền sẵn số tiền &amp; nội dung NG-ID) để thanh toán nhanh chóng.</li>
    <li>Mở lại đường dẫn đơn để lấy link thiệp, theo dõi lượt xem và danh sách khách xác nhận RSVP thực tế.</li>
  </ol>`);
byId("close").onclick = () => dialog.close();
dialog.onclose = () => {
  if(seasonFilter==="recent")render();
  delete window.currentCardFields;
  stopSampleMusic();
  document.body.append(byId("toast"));
  byId("panel").replaceChildren();
  if (/^#(order|invite|sample|list)=/.test(location.hash)) {
    history.replaceState(null, "", location.pathname + location.search);
  }
};
window.addEventListener("keydown", e => {
  if (!dialog.open || !byId("prevSample")) return;
  if (e.target.matches("input, textarea, select")) return;
  if (e.key === "ArrowLeft") byId("prevSample").click();
  if (e.key === "ArrowRight") byId("nextSample").click();
});
window.addEventListener("hashchange", route);
render();
if(Folio.pages){
  const step=byId("process").querySelector(".step-card:last-child");
  step.querySelector("h3").textContent="Chia sẻ mẫu";
  step.querySelector("p").textContent="Chọn Sao chép link để gửi mẫu gốc cho người thân. Nội dung thử và ảnh riêng chỉ hiển thị trên thiết bị của bạn.";
  const faq=byId("faq").querySelectorAll("details");
  faq[0].querySelector("p").textContent="Bạn có thể thử tên, ngày, địa điểm, nhạc nền, ảnh bìa và hiệu ứng mở thiệp.";
  faq[1].querySelector("summary").textContent="Đây có phải bản xem thử không?";
  faq[1].querySelector("p").textContent="Đây là bộ sưu tập mẫu. Trang này không nhận đơn, thanh toán hay phản hồi thật của khách mời.";
  faq[2].remove();
}
// Shared previews must reflect the price set by the shop.
if(/^#(sample|list)=/.test(location.hash))loadPrices().then(route);
else {loadPrices();route();}
