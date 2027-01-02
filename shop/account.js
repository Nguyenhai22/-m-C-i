const stateLabels = {pending:"Chờ thanh toán",active:"Đang chia sẻ",draft:"Bản nháp",paused:"Tạm dừng",expired:"Hết hạn"};
const until = seconds => seconds ? new Date(seconds*1000).toLocaleString("vi-VN",{dateStyle:"medium",timeStyle:"short"}) : "";
// One player shared by the header, order form and buyer editor.
// Only a catalog ID or "upload"/"off" is ever saved with an order.
let sampleAudio, localMusicUrl = "", localMusicName = "", activeTrack = "", refreshMusic;
const AUDIO_ACCEPT = ".mp3,.m4a,.wav,.ogg,audio/mpeg,audio/mp4,audio/x-m4a,audio/wav,audio/ogg";
const isAudioFile = file => /\.(mp3|m4a|wav|ogg)$/i.test(file.name) ||
  /^(audio\/(mpeg|mp3|mp4|x-m4a|wav|x-wav|ogg))$/i.test(file.type);

function stopSampleMusic(){
  if(sampleAudio){
    sampleAudio.onended=null;
    sampleAudio.pause();
    sampleAudio=null;
  }
  weddingPlayer.stop();
  activeTrack="";
  refreshMusic?.();
  refreshMusic=null;
  const btn=byId("musicToggle");
  btn.classList.remove("playing");
  btn.title=planText("Chọn nhạc nền","Choose music");
  btn.setAttribute("aria-label",btn.title);
}

function clearMusicTrial(){
  stopSampleMusic();
  if(localMusicUrl)URL.revokeObjectURL(localMusicUrl);
  localMusicUrl=localMusicName="";
  if(details.extra?.music==="localPreview")delete details.extra.music;
  byId("musicMenu").replaceChildren();
}

function songPicker(selected,rental,header=false){
  const root=byId(header?"musicMenu":"songs");
  const canUpload=header||Folio.packageFor(rental?rental.package_price:chosen?.price).mp3;
  const uploaded=canUpload&&rental?.slots.includes("music");
  const t=planText;
  const {library,styles}=weddingPlayer;
  const names=new Map(library.map(s=>[s.id,s.title]));
  names.set("off",t("Không nhạc nền","No music"));
  if(uploaded)names.set("upload",t("Nhạc của tôi","My upload"));
  if(canUpload&&!rental&&localMusicUrl)names.set("localPreview",localMusicName);
  const styleLabel=key=>t(...styles[key]);
  const glyph=path=>`<svg width="18" height="18" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`;
  const playIcon=glyph("M7 4v16l12-8z"),stopIcon=glyph("M7 6v12M17 6v12");
  const fileIcon=glyph("M12 16V3M7 8l5-5 5 5M4 14v6h16v-6");
  const tick=glyph("M5 12l5 5L20 6");
  const message=!canUpload?t("Tải nhạc riêng từ gói Thanh nhã 149.000đ.","Upload music from the ₫149,000 plan."):
    rental?t("MP3, M4A, WAV hoặc OGG · tối đa 12 MB. Nhấn Lưu thiệp để áp dụng lựa chọn.","MP3, M4A, WAV or OGG · up to 12 MB. Save your invitation to apply."):
    t("Thử tệp trên máy · tối đa 12 MB. Tải lên thiệp trong Thiệp của tôi từ gói 149.000đ.","Try a local file up to 12 MB. Upload in My invitations on plans from ₫149,000.");
  const row=(id,sub)=>`<div class="trackLine" data-track="${id}">
    <button type="button" data-audition="${id}"><span class="trackIcon"></span><span><b>${escapeText(names.get(id))}</b><small>${sub}</small></span></button>
    <button type="button" data-choose="${id}"></button></div>`;
  const custom=uploaded?"upload":names.has("localPreview")?"localPreview":"";
  root.innerHTML=`<section class="trackShelf" aria-label="${t("Thư viện nhạc","Music library")}">
    <div class="trackHead"><button type="button" class="trackDisc" ${header?"":'id="listen"'}></button>
      <div aria-live="polite"><small></small><strong></strong></div>
      <button type="button" class="trackMute">${t("Tắt nhạc","No music")}</button>
    </div>
    ${header?"":'<select hidden id="song" name="music" aria-label="'+t("Nhạc khi mở thiệp","Invitation music")+'"></select>'}
    <div class="trackFilters">
      <label>${glyph("M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0M15 15l6 6")}
      <input type="search" autocomplete="off" aria-label="${t("Tìm bản nhạc","Search music")}" placeholder="${t("Tìm bản nhạc","Search music")}"></label>
      <select aria-label="${t("Thể loại","Style")}"><option value="">${t("Tất cả","All styles")}</option>
      ${Object.keys(styles).map(key=>`<option value="${key}">${styleLabel(key)}</option>`).join("")}</select>
    </div>
    <div class="trackCaption"><span role="status"></span><span>${t("Hòa tấu","Instrumental")}</span></div>
    <div class="trackScroll" tabindex="0" role="group" aria-label="${t("Danh sách nhạc","Tracks")}">
      ${library.map(s=>row(s.id,styleLabel(s.style)+" · "+s.bpm+" BPM")).join("")}
      <div class="trackEmpty" hidden>${t("Chưa tìm thấy bài phù hợp.","No tracks found.")} <button type="button">${t("Xóa lọc","Clear filters")}</button></div>
    </div>
    ${custom?row(custom,uploaded?t("Đã tải lên","Uploaded"):t("Chỉ nghe thử trên máy","Local preview only")):""}
    ${canUpload?`<button type="button" class="trackFile">${fileIcon}${rental?
      (uploaded?t("Đổi tệp nhạc","Replace file"):t("Tải nhạc lên","Upload music")):t("Chọn nhạc từ máy","Try a local file")}</button>
      ${rental?"":`<input type="file" hidden ${header?"":'id="tryMusicInput"'} accept="${AUDIO_ACCEPT}">`}`:""}
    <small class="trackHint">${message}</small>
    ${custom==="localPreview"?`<button type="button" class="trackForget">${t("Bỏ tệp nghe thử","Remove local file")}</button>`:""}
  </section>`;
  const find=s=>root.querySelector(s),list=find(".trackScroll");
  const select=find("#song"),search=find("input[type=search]"),style=find(".trackFilters select");
  const disc=find(".trackDisc"), mute=find(".trackMute");
  let current=names.has(selected)?selected:"piano";
  if(select){
    for(const [id,label] of names)select.add(new Option(label,id));
    select.value=current;
    select.onchange=()=>{
      stopSampleMusic();
      current=select.value;
      refresh();
    };
  }
  function refresh(){
    const audible=activeTrack||current;
    const playing=!!activeTrack;
    const label=playing?t("Đang nghe","Listening"):t("Đã chọn","Selected");
    find(".trackHead small").textContent=label;
    find(".trackHead strong").textContent=names.get(audible);
    disc.disabled=audible==="off";
    disc.setAttribute("aria-label",(playing?t("Dừng","Stop"):t("Nghe thử","Play"))+" "+names.get(audible));
    disc.innerHTML=playing?stopIcon:playIcon;
    disc.classList.toggle("spinning",playing);
    mute.setAttribute("aria-pressed",String(current==="off"));
    for(const item of root.querySelectorAll(".trackLine")){
      const id=item.dataset.track, listening=id===activeTrack, picked=id===current;
      const play=item.firstElementChild,use=item.lastElementChild,name=names.get(id);
      item.classList.toggle("selected",picked);
      play.setAttribute("aria-label",(listening?t("Dừng","Stop"):t("Nghe thử","Play"))+" "+name);
      play.setAttribute("aria-pressed",String(listening));
      play.firstElementChild.innerHTML=listening?stopIcon:playIcon;
      use.setAttribute("aria-label",t("Chọn","Select")+" "+name);
      use.setAttribute("aria-pressed",String(picked));
      use.innerHTML=picked?tick:t("Chọn","Use");
    }
  }
  function listen(id){
    const same=id===activeTrack;
    stopSampleMusic();
    if(same||id==="off")return;
    root.closest("form")?.querySelectorAll("audio,video").forEach(el=>el.pause());
    if(id==="upload"||id==="localPreview"){
      const audio=new Audio(id==="upload"?`api/personal/${rental.token}/music?v=${rental.version||0}`:localMusicUrl);
      sampleAudio=audio;
      audio.onended=stopSampleMusic;
      audio.play().catch(()=>{
        if(sampleAudio!==audio)return;
        stopSampleMusic();
        toast(t("Trình duyệt chưa phát được tệp này.","Your browser could not play this file."));
      });
    }else if(!weddingPlayer.start(id))return toast(t("Trình duyệt chưa hỗ trợ phát nhạc.","Audio unavailable in this browser."));
    activeTrack=id;
    refreshMusic=refresh;
    refresh();
    if(header){
      const btn=byId("musicToggle");
      btn.classList.add("playing");
      btn.title=t("Đang phát ","Playing ")+names.get(id);
      btn.setAttribute("aria-label",btn.title);
    }
  }
  function choose(id){
    if(select){
      select.value=id;
      select.dispatchEvent(new Event("change",{bubbles:true}));
    }else{
      stopSampleMusic();
      current=id;
      details.extra={...details.extra,music:id};
      refresh();
      toast(id==="localPreview"?t("Chỉ nghe thử trên máy này.","Local preview only."):
        t("Nhạc cho mẫu xem thử · ","Preview music · ")+names.get(id));
    }
  }
  function filter(){
    const text=normalize(search.value.trim());
    let count=0;
    for(const [i,song] of library.entries()){
      const visible=(!style.value||style.value===song.style)&&normalize([song.title,...styles[song.style]].join(" ")).includes(text);
      list.children[i].hidden=!visible;
      if(visible)count++;
    }
    find(".trackEmpty").hidden=count!==0;
    find(".trackCaption span").textContent=(count===library.length?count:count+" / "+library.length)+t(" bản nhạc"," tracks");
    list.scrollTop=0;
  }
  search.oninput=style.onchange=e=>{e.stopPropagation();filter()};
  search.onchange=e=>e.stopPropagation();
  style.oninput=e=>e.stopPropagation();
  search.onkeydown=e=>{if(e.key==="Enter")e.preventDefault()};
  find(".trackEmpty button").onclick=()=>{search.value=style.value="";filter();search.focus()};
  disc.onclick=()=>listen(activeTrack||current);
  mute.onclick=()=>choose("off");
  find(".trackShelf").onclick=e=>{
    const action=e.target.closest("button");
    if(action?.dataset.audition)listen(action.dataset.audition);
    if(action?.dataset.choose)choose(action.dataset.choose);
  };
  const input=find('input[type=file]');
  if(canUpload)find(".trackFile").onclick=()=>{
    (input||byId("soundSlots")?.querySelector('[data-slot="music"]'))?.click();
  };
  const discard=find(".trackForget");
  if(discard)discard.onclick=()=>{
    clearMusicTrial();
    songPicker(current==="localPreview"?"piano":current,rental,header);
    root.querySelector(".trackFile").focus({preventScroll:true});
  };
  if(input)input.onchange=e=>{
    e.stopPropagation();
    const file=input.files?.[0];
    input.value="";
    if(!file)return;
    if(!file.size||file.size>12*1024*1024)return toast(t("Chọn tệp có dung lượng từ 1 byte đến 12 MB.","Choose a non-empty file up to 12 MB."));
    if(!isAudioFile(file))return toast(t("Hãy chọn MP3, M4A, WAV hoặc OGG.","Choose an MP3, M4A, WAV or OGG."));
    clearMusicTrial();
    localMusicUrl=URL.createObjectURL(file);
    localMusicName=file.name;
    if(header)details.extra={...details.extra,music:"localPreview"};
    songPicker("localPreview",null,header);
    root.querySelector(".trackDisc").focus({preventScroll:true});
    root.querySelector(".trackDisc").click();
  };
  refresh();
  filter();
}

function accountLabel(email) {
  byId("accountBtn").textContent = email ? "Thiệp của tôi" : "Đăng nhập";
}
function authForm(next = myOrders, signup = false, email = "", verify = false) {
  show(`<section class="authBox"><small>HẢI NGUYỄN  /  TÀI KHOẢN</small>
    <h2>${signup?"Tạo tài khoản":"Đăng nhập"}</h2>
    <p>${verify?"Mở email để xác nhận tài khoản rồi quay lại đăng nhập.":"Lưu đơn, chỉnh thiệp và theo dõi khách tham dự ở cùng một nơi."}</p>
    <form id="accountForm">
      <label class="field">${signup?"Email":"Email hoặc tài khoản"}<input name="email" type="${signup?"email":"text"}" autocomplete="username" required value="${escapeText(email)}"></label>
      <label class="field">Mật khẩu ${signup?"· ít nhất 10 ký tự":""}<input name="password" required type="password" autocomplete="${signup?"new":"current"}-password" minlength="${signup?10:1}"></label>
      <p role="alert" id="loginError"></p>
      <div class="actions"><button class="primary">${signup?"Đăng ký":"Đăng nhập"}</button>
      <button type="button" class="textBtn" id="switchAuth">${signup?"Đã có tài khoản":"Tạo tài khoản"}</button></div>
    </form></section>`);
  const form=byId("accountForm");
  if(!signup)loginOptions(form);
  byId("switchAuth").onclick=()=>authForm(next,!signup,form.elements.email.value);
  form.onsubmit=async e=>{
    e.preventDefault();
    const fields=Object.fromEntries(new FormData(form));
    e.submitter.disabled=true;
    try {
      const result=await request(signup?"auth/signup":"auth/login",fields);
      if(result.email)await syncMember(result.email);
      if (!form.isConnected) return;
      if (result.verify) return authForm(next,false,fields.email,true);
      next();
    } catch (err) {
      form.querySelector("[role=alert]").textContent=err.message;
      e.submitter.disabled=false;
    }
  };
}
async function myOrders(){
  try {
    const user=await request("auth/session");
    if(!user.email)return authForm();
    const [info,orders]=await Promise.all([syncMember(user.email),request("mine")]);
    await memberHome(user,info,orders);
  } catch(err){ if(err.status===401) authForm(); else toast(err.message); }
}

const coming = reply => reply.attendance === "Sẽ đến chung vui";
const seats = reply => coming(reply) ? Math.max(1, Number(reply.guests)||1) : 0;
const totalSeats = replies => replies.reduce((sum,reply)=>sum+seats(reply),0);
const guestSides = ["Nhà Trai","Nhà Gái","Bạn chung"];
function replyDate(reply) {
  const date = new Date(reply.created_at.replace(" ","T")+"Z");
  return date.toLocaleString("vi-VN",{hour:"2-digit",minute:"2-digit",day:"2-digit",month:"2-digit",year:"numeric",timeZone:"Asia/Ho_Chi_Minh"});
}
function guestRow(reply) {
  const initials = reply.name.trim().split(/\s+/).slice(-2).map(word=>Array.from(word)[0]).join("").toUpperCase();
  const phone = (reply.phone||"").replace(/[^+0-9]/g,"");
  return `<details class="guestRow">
    <summary>
      <span class="guestInitial" data-side="${guestSides.indexOf(reply.side)}" aria-hidden="true">${escapeText(initials)}</span>
      <span class="guestName"><b>${escapeText(reply.name)}</b><small>${escapeText(reply.side)}</small></span>
      <span class="guestPhone">${escapeText(reply.phone||"—")}</span>
      <span class="replyBadge ${coming(reply)?"yes":""}">${coming(reply)?`Sẽ đến · ${seats(reply)} người`:"Báo vắng"}</span>
      <span class="guestChevron" aria-hidden="true">⌄</span>
    </summary>
    <div class="guestDetail">
      <span>Gửi lúc ${replyDate(reply)} · ${escapeText(reply.side)}</span>
      ${phone ? `<a href="tel:${phone}">Gọi ${escapeText(reply.phone)}</a>` : "<span>Chưa có số điện thoại</span>"}
      ${Number.isInteger(reply.picture)?`<a href="api/wish-image/${reply.picture}" target="_blank" rel="noopener"><img loading="lazy" width="144" alt="Ảnh gửi kèm lời chúc" src="api/wish-image/${reply.picture}"></a>`:""}
      ${reply.wish?`<p>“${escapeText(reply.wish)}”</p>`:""}
    </div></details>`;
}
function downloadGuests(id,replies) {
  const rows=[["Tên khách","Nhóm","Trạng thái","Số người dự","Điện thoại","Lời chúc","Giờ Việt Nam"],
    ...replies.map(r=>[r.name,r.side,r.attendance,seats(r),r.phone,r.wish,replyDate(r)])];
  function cell(value) {
    let text=String(value??"");
    if (/^\s*[=+@-]/.test(text)) text="'"+text;
    return '"'+text.replaceAll('"','""')+'"';
  }
  const csv=rows.map(row=>row.map(cell).join(",")).join("\r\n");
  const a=document.createElement("a");
  a.href=URL.createObjectURL(new Blob(["\uFEFF",csv],{type:"text/csv;charset=utf-8"}));
  a.download="Khach-moi-don-"+id+".csv";
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
function guestDashboard(data,token,url,template) {
  const eventCard=template.kind!=="wedding";
  const sides=eventCard?["Bạn chung"]:guestSides;
  const canEdit=data.editable && ["active","draft"].includes(data.status);
  show(`<section class="guestBook">
    <button id="mine" class="textBtn">‹ Thiệp của tôi</button>
    ${planNote(Folio.packageFor(data.package_price))}
    <div class="bookCover">
      <div class="bookMeta">${data.extra?.occasion?escapeText(data.extra.occasion)+" · ":""}${sampleCode(template.id)} &nbsp; / &nbsp; ${escapeText(template.name)} &nbsp; · &nbsp; ${money(data.price)}</div>
      <h2>${escapeText(data.names||"Đơn #"+data.id)}</h2>
      <div><strong>${stateLabels[data.status]}</strong> · Hạn thuê ${new Date(data.expires*1000).toLocaleDateString("vi-VN")}</div>
      <div class="bookActions">
        ${canEdit?'<button class="primary" id="manage">Chỉnh sửa thiệp</button>':""}
        ${data.status==="active"?`<a class="outlineBtn" href="${escapeText(url.href)}">Mở thiệp ↗</a>
          <button class="textBtn" id="copyInviteUrl">Sao chép link</button>
          ${data.slug?'<span class="publicAddress">'+escapeText(url.host+url.pathname)+'</span>':""}`:
          data.status==="draft"?"<span>Chỉ bạn xem được bản nháp.</span>":"<span>Gửi mã đơn cho quản trị viên để mở lại hoặc gia hạn.</span>"}
      </div>
    </div>
    ${data.status==="active"?`<details class="addressBook">
      <summary>Tạo lời mời riêng cho từng khách</summary>
      <form id="addressGuest">
        <label class="field">Tên khách mời<input required maxlength="64" name="guest" placeholder="Ví dụ: Gia đình bác Minh"></label>
        <label class="field">Cách xưng hô<select name="group"><option value="family">Gia đình</option><option value="friend">Bạn bè</option><option value="work">Đồng nghiệp</option></select></label>
        ${eventCard?"":'<label class="field">Nhóm khách<select name="side"><option value="both">Bạn chung</option><option value="bride">Nhà Gái</option><option value="groom">Nhà Trai</option></select></label>'}
        <label class="field">Lời mời<textarea name="note" maxlength="160" rows="3"></textarea></label>
        <small>Tên và lời mời sẽ nằm trong liên kết. Chỉ chia sẻ với người nhận.</small>
        <div><button type="button" id="testGuest" class="outlineBtn">Xem trước</button> <button type="submit" class="primary">Sao chép link riêng</button></div>
      </form>
    </details>`:""}
    <div class="bookTitle"><h3>Khách mời</h3>
      <div><button id="refresh" class="textBtn">↻ Cập nhật</button><button class="outlineBtn" id="exportGuests" title="Tải các phản hồi đang lọc">Tải CSV ↓</button></div>
    </div>
    <div id="guestStats"></div>
    <div class="guestTools">
      <input id="guestQuery" type="search" placeholder="Tìm tên hoặc số điện thoại" aria-label="Tìm tên hoặc số điện thoại">
      <select id="guestSide" aria-label="Nhóm khách"><option value="">Tất cả nhóm</option>${sides.map(s=>`<option>${s}</option>`).join("")}</select>
      <select id="guestSort" aria-label="Sắp xếp"><option value="recent">Mới nhất</option><option value="old">Cũ nhất</option><option value="name">Tên A – Z</option><option value="size">Đông người nhất</option></select>
    </div>
    <div class="guestTabs" id="guestTabs"></div>
    <div id="resultCount" role="status"></div>
    <div id="guestRows"></div>
    <button id="moreGuests" class="outlineBtn" hidden>Xem thêm phản hồi ↓</button>
    ${canEdit?`<details class="reviewBox"><summary>Đánh giá mẫu thiệp</summary>
      <form id="writeReview"><label class="field">Tên hiển thị<input name="author" required maxlength="50"></label>
      <label class="field">Số sao<select name="rating">${[5,4,3,2,1].map(n=>`<option value="${n}">${"★".repeat(n)}</option>`).join("")}</select></label>
      <label class="field">Cảm nhận<textarea name="body" required maxlength="450"></textarea></label>
      <label><input name="consent" type="checkbox" required> Đồng ý công khai tên và đánh giá sau khi duyệt</label>
      <button class="primary">Gửi đánh giá</button></form></details>`:""}
  </section>`);
  if(canEdit) byId("writeReview").onsubmit=async e=>{
    e.preventDefault();
    const form=e.target,fields=Object.fromEntries(new FormData(form));
    try{
      await request("review",{token,...fields,rating:+fields.rating,consent:!!fields.consent});
      form.textContent="Cảm ơn bạn. Đánh giá đang chờ duyệt.";
    }catch(err){toast(err.message);}
  };
  byId("mine").onclick=myOrders;
  if(canEdit) byId("manage").onclick=()=>openRental(token,data);
  const address=byId("addressGuest");
  if(address){
    const {group,note,guest}=address.elements;
    const greetings=document.documentElement.lang==="en"?{
      family:"We would love to have your family with us on this special day.",
      friend:"Come celebrate with us and make more memories together!",
      work:"We would be delighted if you could join us for this celebration."
    }:{
      family:"Trân trọng kính mời gia đình mình tới chung vui trong ngày đặc biệt này.",
      friend:"Nhớ đến chung vui và lưu lại thật nhiều kỷ niệm cùng mình nhé!",
      work:"Trân trọng kính mời anh chị đến chung vui. Sự hiện diện của anh chị là niềm vui lớn của chúng tôi."
    };
    group.onchange=()=>note.value=greetings[group.value];
    group.onchange();
    guest.oninput=()=>guest.setCustomValidity("");
    function guestURL(){
      if(!guest.value.trim())guest.setCustomValidity("Nhập tên khách mời");
      if(!address.reportValidity())return;
      const link=new URL(url);
      const params=new URLSearchParams(new FormData(address));
      params.delete("group");
      link.hash=link.hash?link.hash.slice(1)+"&"+params:params.toString();
      return link.href;
    }
    byId("testGuest").onclick=()=>{
      const link=guestURL();
      if(link)window.open(link,"_blank","noopener,noreferrer");
    };
    address.onsubmit=async e=>{
      e.preventDefault();
      const link=guestURL();
      if(!link)return;
      try{await navigator.clipboard.writeText(link);toast("Đã sao chép link riêng.")}
      catch{prompt("Sao chép link riêng",link)}
    };
  }
  if(byId("copyInviteUrl")) byId("copyInviteUrl").onclick=async()=>{
    try {await navigator.clipboard.writeText(url.href);toast("Đã sao chép link thiệp.");}
    catch {prompt("Sao chép link thiệp",url.href);}
  };
  const query=byId("guestQuery"),side=byId("guestSide"),sort=byId("guestSort");
  const tabs=byId("guestTabs"),stats=byId("guestStats"),rows=byId("guestRows");
  const more=byId("moreGuests"),download=byId("exportGuests"),refresh=byId("refresh");
  const filters = [
    ["Tất cả",()=>true],["Sẽ đến",coming],["Báo vắng",r=>!coming(r)],["Có lời chúc",r=>!!r.wish],["Có ảnh",r=>!!r.picture]
  ];
  let selected=0,limit=15,filtered=[];
  function overview(){
    const all=data.rsvps,yes=all.filter(coming).length,people=totalSeats(all);
    const groupSizes=sides.map(label=>totalSeats(all.filter(r=>r.side===label)));
    if(eventCard) groupSizes.push(0,0);
    const ratio=n=>people?100*n/people:0;
    stats.innerHTML=`<div class="guestTotal">
      <div class="seatChart" style="--a:${ratio(groupSizes[0])}%;--b:${ratio(groupSizes[0]+groupSizes[1])}%;--c:${ratio(groupSizes.reduce((a,b)=>a+b,0))}%">
        <div><b>${people}</b><span>người dự</span></div>
      </div>
      <div class="sideList">${sides.map((s,i)=>`<button data-side="${i}" aria-pressed="${side.value===s}">${eventCard?"Khách dự":s} <b>${groupSizes[i]}</b></button>`).join("")}</div>
    </div>
    <div class="guestMetrics">
      <div><b>${all.length}</b>Phản hồi</div><div><b>${data.views||0}</b>Lượt xem thiệp</div>
      <div><b>${yes}</b>Lượt nhận lời</div><div><b>${all.length-yes}</b>Lượt báo vắng</div>
    </div>`;
  }
  function draw(reset=true){
    if(reset) limit=15;
    const needle=normalize(query.value).replace(/\s/g,"");
    const matches=data.rsvps.filter(r=>(!side.value||side.value===r.side)&&normalize(r.name+" "+r.phone).replace(/\s/g,"").includes(needle));
    const groups=filters.map(([,test])=>matches.filter(test));
    filtered=groups[selected];
    if(sort.value==="old") filtered.reverse();
    if(sort.value==="size") filtered.sort((a,b)=>seats(b)-seats(a));
    if(sort.value==="name") filtered.sort((a,b)=>a.name.localeCompare(b.name,"vi"));
    tabs.querySelectorAll("button").forEach((b,i)=>{
      b.setAttribute("aria-pressed",selected===i);
      b.querySelector("span").textContent=groups[i].length;
    });
    stats.querySelectorAll("button").forEach((b,i)=>b.setAttribute("aria-pressed",side.value===sides[i]));
    byId("resultCount").textContent=`${filtered.length} phản hồi · ${totalSeats(filtered)} người tham dự`;
    rows.innerHTML=filtered.slice(0,limit).map(guestRow).join("")||`<div class="noGuests">${data.rsvps.length?"Không có phản hồi phù hợp.":"Chưa có phản hồi. Khi khách xác nhận trên thiệp, bạn sẽ thấy tên và số người tham dự tại đây."}</div>`;
    more.hidden=filtered.length<=limit;
    download.disabled=!filtered.length;
  }
  tabs.innerHTML=filters.map(([label],i)=>`<button data-filter="${i}">${label} <span></span></button>`).join("");
  tabs.onclick=e=>{
    const btn=e.target.closest("button");
    if(btn){selected=Number(btn.dataset.filter);draw();}
  };
  stats.onclick=e=>{
    const btn=e.target.closest("button");
    if(btn){
      const label=sides[btn.dataset.side];
      side.value=side.value===label?"":label;
      draw();
    }
  };
  query.oninput=side.onchange=sort.onchange=()=>draw();
  more.onclick=()=>{limit+=15;draw(false);};
  download.onclick=()=>downloadGuests(data.id,filtered);
  refresh.onclick=async()=>{
    refresh.disabled=true;
    try{
      const updated=await request("order/"+token);
      if(!rows.isConnected) return;
      if(updated.status!==data.status||updated.version!==data.version||updated.expires!==data.expires) return route();
      data=updated;
      overview();draw(false);
      toast("Đã cập nhật danh sách khách.");
    }catch(err){ if(rows.isConnected) err.status===401?authForm(route):toast(err.message); }
    finally{refresh.disabled=false;}
  };
  overview();draw();
}

function guardInvite(frame,key,expires) {
  async function check(){
    if(!frame.isConnected) return;
    try { expires=(await request("valid/"+key)).expires; }
    catch(err){
      if(frame.isConnected) show("<h2>Thiệp tạm đóng</h2><p>"+escapeText(err.message)+"</p><button class='textBtn' id='retry'>Thử lại</button>");
      if(byId("retry")) byId("retry").onclick=route;
      return;
    }
    schedule();
  }
  function schedule(){ setTimeout(check,Math.min(30000,Math.max(1000,expires*1000-Date.now()))); }
  schedule();
}

function openRental(token,data){
  customize({...data,token,slots:data.slots.slice()});
}
// Keep the original single venue value for older invitations and the calendar.
function editorSchedule(form){
  const place=form.elements.venue;
  const label=place.closest("label");
  const clock=document.createElement("input");
  clock.type="time";clock.id="editClock";
  const timeLabel=document.createElement("label");
  timeLabel.className="field";timeLabel.append("Giờ tổ chức",clock);
  label.firstChild.textContent="Địa điểm *";
  place.placeholder="Tên nhà hàng, số nhà, đường, quận…";
  const pattern=/\b([01]?\d|2[0-3])\s*[:h]\s*([0-5]\d)\b/i;
  const toTime=m=>m?m[1].padStart(2,"0")+":"+m[2]:"";
  let prefix="";
  function load(value){
    const m=value.match(pattern);
    prefix=m?.index===0&&value.startsWith(m[0]+", ")?m[0]+", ":"";
    place.value=value.slice(prefix.length);
    clock.value=toTime(m);
    validate();
  }
  function combined(){
    if(!clock.value||pattern.test(place.value))return place.value;
    return (prefix||clock.value.replace(":","h")+", ")+place.value;
  }
  function validate(){
    const address=place.value.replace(pattern,"").replace(/^[,\s·-]+/,"");
    place.setCustomValidity(!address.trim()?"Nhập địa điểm tổ chức.":combined().length>240?"Rút gọn giờ và địa điểm còn tối đa 240 ký tự.":"");
  }
  clock.oninput=()=>{
    prefix="";
    // A free-form address can already include a time, e.g. “Đón khách lúc 18h30”.
    place.value=place.value.replace(pattern,clock.value.replace(":","h"));
    validate();
  };
  place.addEventListener("input",()=>{
    const m=place.value.match(pattern);
    if(m){prefix="";clock.value=toTime(m)}
    validate();
  });
  load(place.value);
  return {timeLabel,clock,combined,load};
}

function rentalEditor(form,o){
  const tier=Folio.packageFor(o.package_price);
  const template = templates[o.template-1];
  form.className="rentalForm";
  const slotURL=slot=>"api/personal/"+o.token+"/"+slot;
  const album=Array.from(new Set([...(o.extra.album||"").split(","),...o.slots])).filter(s=>s.startsWith("photo")&&o.slots.includes(s));
  if(template.kind==="wedding") form.querySelector(".extra-grid").insertAdjacentHTML("beforeend",[1,2,3,4].map(i=>`<label class="field">Chuyện tình · Mốc ${i}<textarea rows="3" maxlength="360" name="story${i}"></textarea></label>`).join(""));
  form.querySelector(".actions").outerHTML=`<fieldset id="assets"><legend>Ảnh chính</legend>
    <div id="portraitSlots" class="assetGrid"></div>
    <div class="albumHeading"><h3>Album ảnh</h3><span id="albumCount"></span></div>
    <label class="albumBatch albumDrop">+ Thêm nhiều ảnh<input type="file" id="albumUpload" accept="image/jpeg,image/png,image/webp" multiple></label>
    <span role="status" id="batchProgress"></span><div class="assetGrid" id="albumSlots"></div>
    </fieldset>
    <div id="giftSlots" class="assetGrid"></div>
    <div id="soundSlots" class="assetMediaGrid"></div>
    <div id="crop"></div><p id="fileStatus" role="status"></p>
    <fieldset class="shortAddress">
      <legend>Đường dẫn riêng</legend>
      <label class="field">Tên đường dẫn
        <span class="slugRow"><span>${escapeText(new URL(o.origin||location.origin).host)}/</span><input name="slug" maxlength="54" minlength="4" autocomplete="off" autocapitalize="none" placeholder="minh-anh" value="${escapeText(o.slug||"")}"></span>
      </label>
      <small>Nhập tên không dấu, dùng gạch nối giữa các từ. Để trống để dùng link mặc định. Khi đổi tên, link ngắn cũ sẽ dừng hoạt động.</small>
      <label class="publish"><input type="checkbox" name="shareCover" ${o.shareCover?"checked":""}> Dùng ảnh bìa của tôi khi chia sẻ link riêng</label>
      <small>Ai có đường dẫn đều xem được thiệp. Zalo và Facebook có thể giữ bản xem trước sau khi bạn đổi ảnh.</small>
      <p id="shareSampleTitle"></p>
    </fieldset>
    <label class="publish"><input name="published" type="checkbox" ${o.published?"checked":""}> Mở link thiệp cho khách mời</label>
    <div class="actions editActions"><button class="primary">Lưu thiệp</button><button type="button" id="tryCard" class="textBtn">Xem trước</button><button type="button" id="back" class="textBtn">Về đơn</button></div>`;
  for(const [key,value] of Object.entries({...o.extra,names:o.names,date:o.date,venue:o.venue})){
    if(form.elements[key] && key!=="music") form.elements[key].value=value;
  }
  const modes=openingModes.map(k=>`<option value="${k}">${escapeText(openingLabels[k])}</option>`).join("");
  byId("songs").insertAdjacentHTML("beforebegin",`<label class="field">Hiệu ứng mở thiệp<select name="opening">${modes}</select></label>`);
  form.elements.opening.value=o.extra.opening||template.openingMode;
  const slug=form.elements.slug;
  function slugPreview(){
    if(o.shared)return;
    slug.value=normalize(slug.value).replace(/[^a-z0-9-]+/g,"-").replace(/-+/g,"-");
    byId("shareSampleTitle").textContent=slug.value?form.elements.names.value+" · Thiệp mời — "+new URL("/"+slug.value,o.origin||location.origin).href:"";
  }
  slug.oninput=slugPreview;
  form.elements.names.addEventListener("input",slugPreview);
  slugPreview();
  const schedule=editorSchedule(form);
  function readForm(){
    const {names,date,venue,published,slug,shareCover,...extra}=Object.fromEntries(new FormData(form));
    if (extra.music==="localPreview") delete extra.music;
    return {names,date,venue:schedule.combined(),slug:(slug||"").replace(/^-|-$/g,""),shareCover:!!shareCover,published:o.shared?!!o.published:!!published,extra:{...extra,album:album.join(","),opening:extra.opening||template.openingMode},version:o.version};
  }
  let busy=false;
  async function change(fn,doneMsg="Đã lưu.",media=true){
    if(busy) return;
    busy=true;
    const buttons=[...form.closest(".studioEditor").querySelectorAll("button,input[type=file]")].filter(el=>!el.disabled);
    buttons.forEach(el=>el.disabled=true);
    setStatus("Đang lưu…","busy");
    try{
      if(media)await studio.mediaChange(fn);else await fn();
      if(form.isConnected){setStatus(doneMsg,"ok");toast(doneMsg)}
    }
    catch(err){setStatus(err.message,"error");toast(err.message);}
    finally{busy=false;buttons.forEach(el=>el.disabled=false);assets.querySelectorAll("[data-drop] button,[data-drop] input").forEach(el=>el.disabled=false);}
  }
  const labels={cover:"Ảnh bìa",groom:"Chú rể",bride:"Cô dâu",groomQR:"QR chú rể",brideQR:"QR cô dâu",music:"Nhạc riêng (MP3/M4A/WAV/OGG) · 12 MB",film:"Video MP4 · tối đa 40 MB"};
  if(template.kind!=="wedding") for(const k of ["groom","bride","groomQR","brideQR"]) delete labels[k];
  const photoSlots=Object.keys(labels).filter(k=>!["music","film"].includes(k));
  if(o.shared&&photoSlots.includes("groomQR"))photoSlots.splice(photoSlots.indexOf("groomQR"));
  const mediaLabels={music:"nhạc nền",film:"video",cover:"ảnh bìa",groom:"ảnh chú rể",bride:"ảnh cô dâu",groomQR:"QR chú rể",brideQR:"QR cô dâu"};
  let pendingRemove="",removeTimer,statusTimer;
  function clearConfirm(){
    pendingRemove="";
    clearTimeout(removeTimer);
  }
  function setStatus(text,kind=""){
    const message=form.closest(".studioEditor")?.querySelector("#fileStatus");
    if(!message)return;
    message.textContent=text;
    message.dataset.kind=kind;
    clearTimeout(statusTimer);
    if(kind==="ok")statusTimer=setTimeout(()=>{message.textContent=""},3800);
  }
  function fileActionText(slot,present){
    if(slot==="film") return present?"Đổi video":"+ Tải video";
    if(slot==="music") return present?"Đổi nhạc":"+ Tải nhạc";
    return present?"Đổi ảnh":"+ Thêm";
  }
  function removeActionText(slot){
    if(pendingRemove===slot) return "Xác nhận xóa?";
    if(slot==="film") return "Xóa video";
    if(slot==="music") return "Xóa nhạc";
    return "Xóa";
  }
  function mediaTile(slot){
    const allowed=slot==="film"?tier.video:tier.mp3;
    if(!allowed){
      const req=slot==="film"?"Ánh kim · 199.000đ":"Thanh nhã · 149.000đ";
      return `<div class="asset assetLocked" data-drop="${slot}">
        <strong class="assetTitle">${labels[slot]}</strong>
        <span class="lockNote">Mở khóa từ gói ${req}</span>
      </div>`;
    }
    const present=o.slots.includes(slot);
    const accept=slot==="film"?"video/mp4":AUDIO_ACCEPT;
    const src=`${slotURL(slot)}?v=${o.version}`;
    const preview=present
      ?(slot==="film"
        ?`<video class="assetVideo" controls playsinline preload="metadata" src="${src}"></video>`
        :`<audio class="assetAudio" controls preload="metadata" src="${src}"></audio>`)
      :`<div class="assetEmpty">${slot==="film"?"Chưa có video MP4":"Chưa có nhạc riêng (MP3/M4A/WAV/OGG)"}</div>`;
    return `<div class="asset assetMedia ${present?"hasFile":""}" data-drop="${slot}">
      <strong class="assetTitle">${labels[slot]}</strong>
      ${preview}
      <div class="assetActions">
        <button type="button" class="assetBtn is-primary" data-replace="${slot}">${fileActionText(slot,present)}</button>
        ${present?`<button type="button" class="assetBtn is-danger ${pendingRemove===slot?"is-confirm":""}" data-remove="${slot}">${removeActionText(slot)}</button>`:""}
      </div>
      <input type="file" class="slotFileInput" data-slot="${slot}" accept="${accept}" hidden>
      <small class="dropHint">Kéo thả tệp vào ô này hoặc bấm nút để đổi</small>
    </div>`;
  }
  function tile(slot,index){
    const present=o.slots.includes(slot)||(slot==="cover"&&o.has_cover);
    const isAlbum=typeof index==="number";
    const src=`${slotURL(slot)}?v=${o.version}`;
    return `<div class="asset ${present?"hasFile":""}" data-drop="${slot}" draggable="${isAlbum&&present}">
      ${isAlbum?`<span class="assetIndex">#${index+1}</span>`:""}
      <strong class="assetTitle">${labels[slot]||"Ảnh album "+(index+1)}</strong>
      <button type="button" class="assetPick" data-replace="${slot}" aria-label="${present?"Đổi":"Tải"} ${slotFriendly(slot)}">
        ${present?`<img alt="" src="${src}">`:`<svg aria-hidden="true" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7M3 17l5-5 5 5 4-4 4 4M18 2v6m-3-3h6"/><circle cx="10" cy="8.5" r="1.2"/></svg>Chọn ảnh`}
      </button>
      <div class="assetActions">
        <button type="button" class="assetBtn is-primary" data-replace="${slot}">${fileActionText(slot,present)}</button>
        ${isAlbum&&present&&index>0?`<button type="button" class="assetBtn" data-move="-1" data-pos="${index}" aria-label="Đưa lên trước" title="Đưa lên trước">←</button>`:""}
        ${isAlbum&&present&&index<album.length-1?`<button type="button" class="assetBtn" data-move="1" data-pos="${index}" aria-label="Chuyển ra sau" title="Chuyển ra sau">→</button>`:""}
        ${present?`<button type="button" class="assetBtn is-danger ${pendingRemove===slot?"is-confirm":""}" data-remove="${slot}">${removeActionText(slot)}</button>`:""}
      </div>
      <input type="file" class="slotFileInput" data-slot="${slot}" accept="image/jpeg,image/png,image/webp" hidden>
    </div>`;
  }
  function files(){
    const free=Array.from({length:tier.photos},(_,i)=>"photo"+(i+1)).find(s=>!album.includes(s));
    form.querySelector(".albumBatch").hidden=!free;
    byId("portraitSlots").innerHTML=photoSlots.filter(s=>!s.endsWith("QR")).map(s=>tile(s)).join("");
    const qr=byId("giftSlots");
    if(qr)qr.innerHTML=photoSlots.filter(s=>s.endsWith("QR")).map(s=>tile(s)).join("");
    byId("soundSlots").innerHTML=[...(tier.mp3?["music"]:[]),...(tier.video?["film"]:[])].map(mediaTile).join("");
    byId("albumCount").textContent=album.length+" / "+tier.photos+" ảnh";
    byId("albumSlots").innerHTML=album.map(tile).join("")+(free?tile(free,album.length):"");
    if(o.shared)form.querySelectorAll("[data-remove]").forEach(b=>b.remove());
  }
  files();
  const crop=byId("crop");
  // Media controls are grouped by task, so delegate their events to the stable form.
  const assets=form;
  form.addEventListener("play",e=>{
    if(e.target.matches("audio,video"))stopSampleMusic();
  },true);
  function update(slot,removed){
    if (!form.isConnected) return;
    clearConfirm();
    if (removed) {
      o.slots=o.slots.filter(s=>s!==slot);
      if(album.includes(slot)) album.splice(album.indexOf(slot),1);
    } else if(!o.slots.includes(slot)){
      o.slots.push(slot);
      if(slot.startsWith("photo")) album.push(slot);
    }
    if(slot==="cover"){o.has_cover=!removed;form.dispatchEvent(new Event("photochange"));}
    if(slot==="music"){
      const prior=form.elements.music.value;
      stopSampleMusic();
      songPicker(removed?(prior==="upload"?"off":prior):"upload",o);
    }
    crop.oninput=null;
    crop.replaceChildren();
    files();
    form.dispatchEvent(new CustomEvent("assetChange",{detail:{slot}}));
    if(busy) assets.querySelectorAll("[data-drop] button,[data-drop] input").forEach(el=>el.disabled=true);
  }
  function slotFriendly(slot){
    return mediaLabels[slot] || (slot.startsWith("photo")?"ảnh album":"tệp");
  }
  function handleFile(slot,file){
    if(!file||!slot) return;
    const cap=slot==="film"?40:slot==="music"?12:20;
    if(file.size>cap*1024*1024) return toast("Tệp vượt quá "+cap+" MB.");
    const upload=blob=>change(()=>storeAsset(slot,blob),`Đã cập nhật ${slotFriendly(slot)}.`);
    if(slot==="film"){
      if(file.type && file.type!=="video/mp4") return toast("Vui lòng chọn video định dạng MP4.");
      return upload(file);
    }
    if(slot==="music"){
      if(!file.size)return toast("Tệp nhạc trống. Vui lòng chọn tệp khác.");
      if(!isAudioFile(file)) return toast("Chỉ hỗ trợ nhạc định dạng MP3, M4A, WAV hoặc OGG.");
      return upload(file);
    }
    if(crop.childElementCount)return toast("Hãy dùng ảnh hoặc hủy lần chỉnh ảnh trước.");
    assets.querySelector('[data-drop="'+slot+'"]').closest(".assetGrid").before(crop);
    cropPhoto(crop,file,upload).catch(()=>{crop.replaceChildren();toast("Không đọc được ảnh này.")});
  }
  assets.onclick=e=>{
    const replaceBtn=e.target.closest("button[data-replace]");
    if(replaceBtn){
      clearConfirm();
      const input=assets.querySelector(`input[data-slot="${replaceBtn.dataset.replace}"]`);
      if(input) input.click();
      return;
    }
    const moveBtn=e.target.closest("button[data-move]");
    if(moveBtn){
      clearConfirm();
      const i=Number(moveBtn.dataset.pos),j=i+Number(moveBtn.dataset.move);
      [album[i],album[j]]=[album[j],album[i]];
      files();
      form.dispatchEvent(new Event("assetChange"));
      setStatus("Đã đổi vị trí ảnh · Bấm Lưu thiệp để lưu thứ tự.","ok");
      return;
    }
    const removeBtn=e.target.closest("button[data-remove]");
    if(removeBtn){
      const slot=removeBtn.dataset.remove;
      if(pendingRemove!==slot){
        clearConfirm();
        pendingRemove=slot;
        files();
        setStatus(`Bấm "Xác nhận xóa?" một lần nữa để xóa ${slotFriendly(slot)}.`,"warn");
        removeTimer=setTimeout(()=>{pendingRemove="";files();setStatus("");},4500);
        return;
      }
      clearConfirm();
      change(async()=>{
        o.version=(await request("edit/"+o.token,{remove:slot,trash:true,version:o.version})).version;
        update(slot,true);
        await studio.refresh();
      },`Đã xóa ${slotFriendly(slot)} khỏi thiệp.`);
    }
  };
  assets.addEventListener("dragstart",e=>{
    const item=e.target.closest('[draggable="true"]');
    if(!item||busy)return e.preventDefault();
    e.dataTransfer.setData("application/x-album",item.dataset.drop);
  });
  assets.addEventListener("dragover",e=>{
    const card=e.target.closest("[data-drop]:not(.assetLocked)");
    if(!card)return;
    e.preventDefault();
    card.classList.add("is-dragover");
  });
  assets.addEventListener("dragleave",e=>{
    const card=e.target.closest("[data-drop]");
    if(card && !card.contains(e.relatedTarget)) card.classList.remove("is-dragover");
  });
  assets.addEventListener("drop",e=>{
    const card=e.target.closest("[data-drop]:not(.assetLocked)");
    if(!card)return;
    e.preventDefault();
    card.classList.remove("is-dragover");
    const from=album.indexOf(e.dataTransfer.getData("application/x-album")),to=album.indexOf(card.dataset.drop);
    if(!busy&&from>=0&&to>=0&&from!==to){
      album.splice(to,0,album.splice(from,1)[0]);files();
      form.dispatchEvent(new Event("assetChange"));
      return;
    }
    const file=e.dataTransfer?.files?.[0];
    if(file) handleFile(card.dataset.drop,file);
  });
  async function storeAsset(slot,blob){
    if(!blob||(!["music","film"].includes(slot)&&blob.size>2097152)) throw Error("Ảnh quá lớn, vui lòng cắt nhỏ hơn.");
    o.version=await uploadAsset(o,slot,blob,t=>setStatus(t,"busy"),form);
    if(form.isConnected) update(slot,false);
  }
  const batch=byId("albumUpload"),progress=byId("batchProgress"),batchBox=form.querySelector(".albumBatch");
  function handleBatch(filesInput){
    const list=Array.from(filesInput||[]);
    if(!list.length)return;
    const available=Array.from({length:tier.photos},(_,i)=>"photo"+(i+1)).filter(s=>!album.includes(s));
    if(list.length>available.length) return toast("Album còn chỗ cho "+available.length+" ảnh.");
    if(crop.childElementCount)return toast("Dùng ảnh hoặc hủy chỉnh ảnh trước khi thêm album.");
    change(async()=>{
      let count=0;
      try{
        for(const file of list){
          if(!form.isConnected)break;
          progress.textContent=`Đang tải ${count+1}/${list.length} · ${file.name}`;
          const image=await prepareCover(file);
          if(!form.isConnected)break;
          const raw=atob(image.split(",")[1]);
          const blob=new Blob([Uint8Array.from(raw,c=>c.charCodeAt(0))],{type:"image/jpeg"});
          await storeAsset(available[count],blob);
          count++;
        }
        progress.textContent=`Đã thêm ${count} ảnh · Nhấn Lưu thiệp để ghi thứ tự.`;
      }catch(err){
        progress.textContent=`Đã tải ${count}/${list.length} ảnh. Dừng ở ${list[count]?.name||"ảnh tiếp theo"}.`;
        throw err;
      }
    },`Đã thêm ${list.length} ảnh vào album.`);
  }
  batch.onchange=()=>{
    const list=Array.from(batch.files);
    batch.value="";
    handleBatch(list);
  };
  batchBox.addEventListener("dragover",e=>{e.preventDefault();batchBox.classList.add("is-dragover");});
  batchBox.addEventListener("dragleave",()=>batchBox.classList.remove("is-dragover"));
  batchBox.addEventListener("drop",e=>{
    e.preventDefault();
    batchBox.classList.remove("is-dragover");
    handleBatch(e.dataTransfer?.files);
  });
  assets.onchange=e=>{
    const file=e.target.files?.[0],slot=e.target.dataset.slot;
    if(!file||!slot) return;
    e.target.value="";
    handleFile(slot,file);
  };
  const studio=editorToolbar(form,o,readForm,album,files,update,schedule);
  byId("back").onclick=async()=>{await studio.save();o.shared?myOrders():route()};
  byId("tryCard").onclick=()=>{
    if(crop.childElementCount)return toast("Dùng ảnh hoặc hủy chỉnh ảnh trước khi xem.");
    if(!form.reportValidity()) return;
    stopSampleMusic();
    studio.preview();
  };
  form.onsubmit=e=>{
    e.preventDefault();
    if(crop.childElementCount)return toast("Dùng ảnh hoặc hủy chỉnh ảnh trước khi lưu.");
    if(readForm().published){
      const {names,venue,date,extra}=readForm();
      if(!names.trim()||!venue.trim()||!date)return toast("Bổ sung tên, ngày, giờ và địa điểm trước khi chia sẻ.");
      if(extra.intro==="movie"&&!o.slots.includes("film")&&!confirm("Chưa có video riêng. Dùng cảnh mở đầu của mẫu?"))return;
      for(const side of ["groom","bride"])if(Boolean(extra[side+"Bank"]?.trim())!==Boolean(extra[side+"Account"]?.trim())){
        studio.reveal(form.elements[side+(extra[side+"Bank"]?.trim()?"Account":"Bank")]);
        return toast("Nhập đủ ngân hàng và số tài khoản nhận tiền mừng.");
      }
    }
    change(async()=>{
      await studio.commit();
      if(form.isConnected){ await (o.shared?myOrders():route());toast("Đã lưu thiệp."); }
    },"Đã lưu thiệp.",false);
  };
}
async function cropPhoto(host,file,upload){
  host.textContent="Đang mở ảnh…";
  const image=await createImageBitmap(file);
  if(!host.isConnected){image.close();return}
  host.innerHTML=`<div class="cropChoices"><label>Khung ảnh<select aria-label="Khung ảnh">
    <option value="0">Tỉ lệ gốc</option><option value="0.8">Dọc 4:5</option>
    <option value="1">Vuông 1:1</option><option value="1.5">Ngang 3:2</option></select></label>
    <button type="button" class="outlineBtn">↻ Xoay 90°</button></div>
    <canvas aria-label="Ảnh sau khi cắt"></canvas>
    <small>Phóng to rồi kéo ảnh để căn khung.</small>
    <label>Thu phóng<input type="range" min="100" max="300" value="100"></label>
    <details><summary>Căn ảnh chính xác</summary>
    <label>Ngang<input type="range" value="50"></label><label>Dọc<input type="range" value="50"></label></details>
    <button type="button" class="primary">Dùng ảnh</button> <button type="button" class="textBtn">Hủy</button>`;
  const canvas=host.querySelector("canvas"),ctx=canvas.getContext("2d");
  const [zoom,x,y]=host.querySelectorAll("input"),format=host.querySelector("select");
  let turn=0,drag=null,panX=0,panY=0;
  host.querySelector(".outlineBtn").onclick=()=>{
    turn=(turn+1)%4;
    const oldX=x.value;x.value=100-y.value;y.value=oldX;
    host.oninput();
  };
  host.oninput=()=>{
    // Work in the rotated coordinate system so drag directions follow the screen.
    const w=turn%2?image.height:image.width,h=turn%2?image.width:image.height;
    const aspect=Number(format.value)||w/h;
    const sw=Math.min(w,h*aspect)*100/zoom.value,sh=sw/aspect;
    const scale=Math.min(1,1600/Math.max(sw,sh));
    canvas.width=Math.max(1,Math.round(sw*scale));canvas.height=Math.max(1,Math.round(sh*scale));
    panX=Math.max(0,w-sw);panY=Math.max(0,h-sh);
    ctx.fillStyle="white";ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.scale(canvas.width/sw,canvas.height/sh);
    ctx.translate(w/2-panX*x.value/100,h/2-panY*y.value/100);
    ctx.rotate(turn*Math.PI/2);
    ctx.drawImage(image,-image.width/2,-image.height/2);
    canvas.classList.toggle("canMove",panX>.01||panY>.01);
    canvas.onpointerdown=e=>{
      if(!e.isPrimary||!canvas.classList.contains("canMove"))return;
      canvas.setPointerCapture(e.pointerId);
      drag={id:e.pointerId,x:e.clientX,y:e.clientY,left:+x.value,top:+y.value,width:sw,height:sh};
    };
  };
  canvas.onpointermove=e=>{
    if(!drag||drag.id!==e.pointerId)return;
    if(panX>.01)x.value=drag.left-(e.clientX-drag.x)*drag.width*100/(canvas.clientWidth*panX);
    if(panY>.01)y.value=drag.top-(e.clientY-drag.y)*drag.height*100/(canvas.clientHeight*panY);
    host.oninput();
  };
  canvas.onlostpointercapture=()=>{drag=null};
  host.oninput();
  host.querySelector(".primary").onclick=async()=>{
    for(const quality of [.86,.73,.6,.48]){
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,"image/jpeg",quality));
      if(blob&&blob.size<=1450000){await upload(blob);if(!host.childElementCount)image.close();return}
    }
    toast("Không nén được ảnh này. Vui lòng thử ảnh khác.");
  };
  host.querySelector(".textBtn").onclick=()=>{image.close();host.replaceChildren();host.oninput=null;};
  const scroll=host.closest(".editorScroll");
  scroll.scrollTop+=host.getBoundingClientRect().top-scroll.getBoundingClientRect().top-8;
}
document.addEventListener("DOMContentLoaded",()=>{
  if(Folio.pages){
    const demo=byId("accountBtn");
    demo.textContent="Bản thử";
    demo.onclick=()=>show(document.documentElement.lang==="en"
      ? "<h2>Preview gallery</h2><p>Try designs, photos and opening effects in this browser. Shared links open the original sample. Accounts, live RSVPs and payments are unavailable here.</p>"
      : "<h2>Bản xem thử</h2><p>Bạn có thể thử tên, ảnh và hiệu ứng ngay trong trình duyệt. Link chia sẻ mở mẫu gốc. Trang này không nhận đơn, thanh toán hoặc phản hồi thật của khách.</p>");
    return;
  }
  byId("accountBtn").onclick=myOrders;
  startMember();
});
