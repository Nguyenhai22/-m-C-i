const stateLabels = {pending:"Chờ thanh toán",active:"Đang chia sẻ",draft:"Bản nháp",paused:"Tạm dừng",expired:"Hết hạn"};
const until = seconds => seconds ? new Date(seconds*1000).toLocaleString("vi-VN",{dateStyle:"medium",timeStyle:"short"}) : "";
const songs = {piano:"Piano",box:"Hộp nhạc",acoustic:"Acoustic dịu",off:"Không nhạc nền"};
let sampleAudio;

function stopSampleMusic() {
  sampleAudio?.pause();
  storefrontMusic();
}
function songPicker(selected, rental) {
  const tracks = {...songs};
  if (rental?.slots.includes("music")) tracks.upload = "MP3 của tôi";
  byId("songs").innerHTML = `<label class="field">Nhạc khi mở thiệp<select name="music" id="song">
    ${Object.entries(tracks).map(([id,name])=>`<option value="${id}">${name}</option>`).join("")}</select></label>
    <button type="button" id="listen" class="textBtn">▷ Nghe thử</button>`;
  const select = byId("song"), play = byId("listen");
  select.value = tracks[selected] ? selected : "piano";
  let playing = false;
  select.onchange = () => {
    stopSampleMusic();
    playing = false;
    play.disabled = select.value==="off";
    play.textContent = "▷ Nghe thử";
  };
  select.onchange();
  play.onclick = () => {
    if (playing) return select.onchange();
    if (select.value==="upload") {
      sampleAudio = new Audio("api/personal/"+rental.token+"/music");
      sampleAudio.onended = select.onchange;
      sampleAudio.play().catch(()=>{ select.onchange(); toast("Chưa phát được MP3."); });
    } else weddingPlayer.start(select.value);
    playing = true;
    play.textContent = "Ⅱ Dừng";
  };
}
function accountLabel(email) {
  byId("accountBtn").textContent = email ? "Thiệp của tôi" : "Đăng nhập";
}
function authForm(next = myOrders, signup = false, email = "", verify = false) {
  show(`<section class="authBox"><small>HẢI NGUYỄN  /  TÀI KHOẢN</small>
    <h2>${signup?"Tạo tài khoản":"Đăng nhập"}</h2>
    <p>${verify?"Mở email để xác nhận tài khoản rồi quay lại đăng nhập.":"Lưu đơn, chỉnh thiệp và theo dõi khách tham dự ở cùng một nơi."}</p>
    <form id="accountForm">
      <label class="field">Email<input name="email" type="email" autocomplete="email" required value="${escapeText(email)}"></label>
      <label class="field">Mật khẩu ${signup?"· ít nhất 10 ký tự":""}<input name="password" required type="password" autocomplete="${signup?"new":"current"}-password" minlength="${signup?10:1}"></label>
      <p role="alert" id="loginError"></p>
      <div class="actions"><button class="primary">${signup?"Đăng ký":"Đăng nhập"}</button>
      <button type="button" class="textBtn" id="switchAuth">${signup?"Đã có tài khoản":"Tạo tài khoản"}</button></div>
    </form></section>`);
  const form=byId("accountForm");
  byId("switchAuth").onclick=()=>authForm(next,!signup,form.elements.email.value);
  form.onsubmit=async e=>{
    e.preventDefault();
    const fields=Object.fromEntries(new FormData(form));
    e.submitter.disabled=true;
    try {
      const result=await request(signup?"auth/signup":"auth/login",fields);
      accountLabel(result.email);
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
    const {email}=await request("auth/session");
    accountLabel(email);
    if(!email) return authForm();
    const {orders}=await request("mine");
    show(`<h2>Thiệp của tôi</h2><div class="accountHead"><span>${escapeText(email)}</span><button class="textBtn" id="signOut">Đăng xuất</button></div>
    ${orders.filter(o=>o.paid && o.expires*1000>Date.now() && o.expires*1000-Date.now()<=604800000).map(o=>`<p class="noticeBox">NG-${o.id} sắp hết hạn vào ${until(o.expires)}. Liên hệ cửa hàng để gia hạn.</p>`).join("")}
    ${orders.map(o=>`<a class="mineRow" href="#order=${o.token}"><span><small>NG-${o.id} · ${escapeText(templates[o.template-1].name)} · ${Folio.packageFor(o.package_price).name}</small><strong>${escapeText(o.names)}</strong>
    ${o.paid?`<span class="mineGuests">${o.attending} người dự · ${o.replies} phản hồi</span>`:""}</span>
    <span>${stateLabels[o.status]}<small>${o.paid?"Hạn "+until(o.expires):money(o.price)}</small></span> ↗</a>`).join("")||'<p>Bạn chưa đặt thiệp. Hãy chọn một mẫu để bắt đầu.</p>'}
    <button class="primary" id="browseMore">Chọn mẫu thiệp</button>`);
    dialog.querySelectorAll(".mineRow").forEach(a=>a.onclick=()=>{ if(a.hash===location.hash) route(); });
    byId("browseMore").onclick=()=>{dialog.close();location.hash="catalog";};
    byId("signOut").onclick=async()=>{
      try {
        await request("auth/logout",{});
        details={};liveDetails={};customPhotoDataUrl="";
        accountLabel(null); dialog.close();
      } catch(err){toast(err.message);}
    };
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
  a.download="Khach-moi-NG-"+id+".csv";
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
      <div class="bookMeta">${data.extra?.occasion?escapeText(data.extra.occasion)+" · ":""}NG-${data.id} &nbsp; / &nbsp; ${escapeText(template.name)} &nbsp; · &nbsp; ${money(data.price)}</div>
      <h2>${escapeText(data.names||"Đơn NG-"+data.id)}</h2>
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
function rentalEditor(form,o){
  const tier=Folio.packageFor(o.package_price);
  const template = templates[o.template-1];
  form.className="rentalForm";
  const slotURL=slot=>"api/personal/"+o.token+"/"+slot;
  const album=Array.from(new Set([...(o.extra.album||"").split(","),...o.slots])).filter(s=>s.startsWith("photo")&&o.slots.includes(s));
  if(template.kind==="wedding") form.querySelector(".extra-grid").insertAdjacentHTML("beforeend",[1,2,3,4].map(i=>`<label class="field">Chuyện tình · Mốc ${i}<textarea rows="3" maxlength="360" name="story${i}"></textarea></label>`).join(""));
  form.querySelector(".actions").outerHTML=`<fieldset id="assets"><legend>${tier.name} · ${tier.video?"Ảnh, phim &amp; âm nhạc":tier.mp3?"Ảnh &amp; âm nhạc":"Ảnh"}</legend>
    <p>Tệp tải lên hoặc xóa có hiệu lực ngay. Để sửa riêng tư, bỏ chọn chia sẻ rồi lưu trước khi thay ảnh.</p>
    <label class="albumBatch">+ Thêm nhiều ảnh vào album<input type="file" id="albumUpload" accept="image/jpeg,image/png,image/webp" multiple></label>
    <span role="status" id="batchProgress"></span><div id="fileList"></div><div id="crop"></div>
    <p id="fileStatus" role="status"></p></fieldset>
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
    slug.value=normalize(slug.value).replace(/[^a-z0-9-]+/g,"-").replace(/-+/g,"-");
    byId("shareSampleTitle").textContent=slug.value?form.elements.names.value+" · Thiệp mời — "+new URL("/"+slug.value,o.origin||location.origin).href:"";
  }
  slug.oninput=slugPreview;
  form.elements.names.addEventListener("input",slugPreview);
  slugPreview();
  function readForm(){
    const {names,date,venue,published,slug,shareCover,...extra}=Object.fromEntries(new FormData(form));
    return {names,date,venue,slug:slug.replace(/^-|-$/g,""),shareCover:!!shareCover,published:!!published,extra:{...extra,album:album.join(","),opening:extra.opening||template.openingMode},version:o.version};
  }
  let busy=false;
  async function change(fn){
    if(busy) return;
    busy=true;
    const buttons=[...form.querySelectorAll("button,input[type=file]")].filter(el=>!el.disabled);
    buttons.forEach(el=>el.disabled=true);
    const message=form.querySelector("#fileStatus");
    message.textContent="Đang lưu…";
    try{ await fn(); message.textContent="Đã lưu."; }
    catch(err){message.textContent=err.message;toast(err.message);}
    finally{busy=false;buttons.forEach(el=>el.disabled=false);assets.querySelectorAll("button,input").forEach(el=>el.disabled=false);}
  }
  const labels={cover:"Ảnh bìa",groom:"Chú rể",bride:"Cô dâu",groomQR:"QR chú rể",brideQR:"QR cô dâu",music:"MP3 · 12 MB",film:"MP4 · 40 MB"};
  if(template.kind!=="wedding") for(const k of ["groom","bride","groomQR","brideQR"]) delete labels[k];
  if(!tier.mp3)delete labels.music;
  if(!tier.video)delete labels.film;
  function tile(slot,index){
    const present=o.slots.includes(slot)||(slot==="cover"&&o.has_cover);
    const format=slot==="music"?"audio/mpeg":slot==="film"?"video/mp4":"image/jpeg,image/png,image/webp";
    const photo=format.startsWith("image");
    return `<div class="asset">
    ${present&&photo?`<img alt="" src="${slotURL(slot)}?v=${o.version}">`:""}
    <label>${labels[slot]||"Ảnh "+(index+1)}<input type="file" data-slot="${slot}" accept="${format}"><span>${present?"Thay tệp":"+ Thêm"}</span></label>
    <div>${present&&index>0?`<button type="button" data-move="-1" data-pos="${index}" aria-label="Đưa lên trước">←</button>`:""}
    ${index>=0&&index<album.length-1?`<button type="button" data-move="1" data-pos="${index}" aria-label="Chuyển ra sau">→</button>`:""}
    ${present?`<button type="button" data-remove="${slot}">Xóa</button>`:""}</div></div>`;
  }
  function files(){
    const free=Array.from({length:tier.photos},(_,i)=>"photo"+(i+1)).find(s=>!album.includes(s));
    form.querySelector(".albumBatch").hidden=!free;
    form.querySelector("#fileList").innerHTML=`<div class="assetGrid">${Object.keys(labels).map(slot=>tile(slot)).join("")}</div>
    <h3>Album · ${album.length}/${tier.photos}</h3><div class="assetGrid">${album.map(tile).join("")}${free?tile(free,album.length):""}</div>`;
  }
  files();
  const crop=byId("crop");
  const assets=byId("fileList");
  function update(slot,removed){
    if (!form.isConnected) return;
    if (removed) {
      o.slots=o.slots.filter(s=>s!==slot);
      if(album.includes(slot)) album.splice(album.indexOf(slot),1);
    } else if(!o.slots.includes(slot)){
      o.slots.push(slot);
      if(slot.startsWith("photo")) album.push(slot);
    }
    if(slot==="cover"){o.has_cover=!removed;form.dispatchEvent(new Event("photochange"));}
    if(slot==="music") songPicker(removed?"off":"upload",o);
    crop.oninput=null;
    crop.replaceChildren();
    files();
    if(busy) assets.querySelectorAll("button,input").forEach(el=>el.disabled=true);
  }
  assets.onclick=e=>{
    const {move,pos,remove}=e.target.dataset;
    if(move){
      const i=Number(pos),j=i+Number(move);
      [album[i],album[j]]=[album[j],album[i]];
      files();
    }
    if(remove&&confirm("Xóa tệp này khỏi thiệp ngay?")) change(async()=>{
      o.version=(await request("edit/"+o.token,{remove,version:o.version})).version;
      update(remove,true);
    });
  };
  async function storeAsset(slot,blob){
    if(!blob||(!["music","film"].includes(slot)&&blob.size>2097152)) throw Error("Ảnh quá lớn, vui lòng cắt nhỏ hơn.");
    const res=await fetch("api/upload/"+o.token+"/"+slot,{method:"POST",headers:{"X-Version":String(o.version)},body:blob});
    if(!res.ok) throw Error((await res.json()).error||"Không tải được tệp.");
    o.version=(await res.json()).version;
    if(form.isConnected) update(slot,false);
  }
  const batch=byId("albumUpload"),progress=byId("batchProgress");
  batch.onchange=()=>{
    const list=Array.from(batch.files);
    batch.value="";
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
    });
  };
  assets.onchange=async e=>{
    const file=e.target.files?.[0],slot=e.target.dataset.slot;
    if(!file) return;
    e.target.value="";
    const cap=slot==="film"?40:slot==="music"?12:20;
    if(file.size>cap*1024*1024) return toast("Tệp vượt quá "+cap+" MB.");
    const upload=blob=>change(()=>storeAsset(slot,blob));
    if(["music","film"].includes(slot)) return upload(file);
    try { await cropPhoto(crop,file,upload); } catch {toast("Không đọc được ảnh này.");}
  };
  byId("back").onclick=route;
  byId("tryCard").onclick=()=>{
    if(crop.childElementCount)return toast("Dùng ảnh hoặc hủy chỉnh ảnh trước khi xem.");
    if(!form.reportValidity()) return;
    stopSampleMusic();
    const current={...o,...readForm()};
    show(`<div class="wedding-view"><div class="sample-toolbar"><button id="resumeEdit" class="primary">‹ Sửa tiếp</button> Xem thử riêng tư</div><div class="frame-wrap">${weddingFrame(template,current,"review")}</div></div>`);
    byId("resumeEdit").onclick=()=>openRental(o.token,current);
  };
  form.onsubmit=e=>{
    e.preventDefault();
    if(crop.childElementCount)return toast("Dùng ảnh hoặc hủy chỉnh ảnh trước khi lưu.");
    change(async()=>{
      await request("edit/"+o.token,readForm());
      if(form.isConnected){ await route();toast("Đã lưu thiệp."); }
    });
  };
}
async function cropPhoto(host,file,upload){
  const image=await createImageBitmap(file);
  host.innerHTML=`<canvas></canvas>
    <label>Thu phóng<input type="range" min="100" max="300" value="100"></label>
    <label>Ngang<input type="range" value="50"></label><label>Dọc<input type="range" value="50"></label>
    <button type="button" class="primary">Dùng ảnh</button> <button type="button" class="textBtn">Hủy</button>`;
  const canvas=host.querySelector("canvas"),ctx=canvas.getContext("2d");
  const ratio=Math.min(1,1600/Math.max(image.width,image.height));
  canvas.width=Math.max(1,Math.round(image.width*ratio));
  canvas.height=Math.max(1,Math.round(image.height*ratio));
  const [zoom,x,y]=host.querySelectorAll("input");
  host.oninput=()=>{
    const w=image.width*100/zoom.value,h=image.height*100/zoom.value;
    ctx.fillStyle="white";ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.drawImage(image,(image.width-w)*x.value/100,(image.height-h)*y.value/100,w,h,0,0,canvas.width,canvas.height);
  };
  host.oninput();
  host.querySelector(".primary").onclick=async()=>{
    for(const quality of [.86,.73,.6,.48]){
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,"image/jpeg",quality));
      if(blob&&blob.size<=1450000){await upload(blob);return}
    }
    toast("Không nén được ảnh này. Vui lòng thử ảnh khác.");
  };
  host.querySelector(".textBtn").onclick=()=>{image.close();host.replaceChildren();host.oninput=null;};
  host.scrollIntoView({block:"center"});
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
  request("auth/session").then(u=>accountLabel(u.email)).catch(()=>{});
});
