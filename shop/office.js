// Admin workspace. All writes and permissions are enforced again on the server.
const panels={overview:"Tổng quan",clients:"Khách hàng",promos:"Ưu đãi",feedback:"Đánh giá",protection:"Bảo mật & vận hành"};
const nav=document.querySelector(".adminNav");
nav.insertAdjacentHTML("afterbegin",'<button data-page="overview">Tổng quan</button>');
for(const [id,name] of Object.entries(panels)){
  if(id!=="overview") el("logout").insertAdjacentHTML("beforebegin",`<button data-page="${id}">${name}</button>`);
  el("workspace").insertAdjacentHTML("beforeend",`<section class="board office" id="${id}" data-pane hidden></section>`);
}
const localDay=seconds=>new Date((seconds+25200)*1000).toISOString().slice(0,10);
const cash=orders=>money(orders.reduce((n,o)=>n+o.price,0));
let office;
function dashboard(){
  const orders=office.paid;
  const today=localDay(Date.now()/1000);
  const paid=orders.filter(o=>o.paid_at);
  const alerts=office.events.filter(e=>e.event==="alert"&&Date.now()/1000-e.recorded<86400);
  el("overview").innerHTML=`<div class="officeTitle"><h2>Doanh thu</h2><button id="syncOffice" class="textBtn">↻ Làm mới</button></div>
  ${alerts.length?`<button data-page="protection" class="noticeBox">${alerts.length} cảnh báo trong nhật ký gần nhất · Xem ngay ↗</button>`:""}
  <div class="salesCards">${[["Hôm nay",10],["Tháng này",7],["Năm nay",4],["Tổng cộng",0]].map(([label,n])=>{
    const period=n?paid.filter(o=>localDay(o.paid_at).slice(0,n)===today.slice(0,n)):orders;
    return `<div>${label}<strong>${cash(period)}</strong><small>${period.length} đơn đã thanh toán</small></div>`;
  }).join("")}</div>
  <div class="officeCols"><div><div class="officeTitle"><h3>Biểu đồ doanh thu</h3>
  <select id="interval"><option value="day">7 ngày</option><option value="month">12 tháng</option><option value="year">5 năm</option></select></div><div id="plot"></div></div>
  <div><h3>Mẫu bán chạy</h3><div id="ranking"></div></div></div>
  <p>Giờ Việt Nam · ${orders.length-paid.length} đơn cũ thiếu thời điểm thanh toán chỉ tính vào tổng cộng.</p>
  <button data-page="sales" class="textBtn">Xem đơn và thời hạn thuê →</button>`;
  const ranks=new Map();
  for(const o of orders) ranks.set(o.template,(ranks.get(o.template)||0)+1);
  el("ranking").innerHTML=Array.from(ranks).sort((a,b)=>b[1]-a[1]).slice(0,6).map(([id,n])=>
    `<button data-pick="${id}">${sampleCode(id)} · ${escapeText(templates[id-1].name)}<b>${n} đơn</b></button>`).join("")||"<p>Chưa có đơn đã thanh toán.</p>";
  el("interval").onchange=()=>{
    const [n,length]={day:[7,10],month:[12,7],year:[5,4]}[el("interval").value];
    const periods=Array.from({length:n},(_,i)=>{
      const d=new Date(today+"T00:00:00Z");
      const back=n-i-1;
      if(length===7){ d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()-back); }
      else if(length===4) d.setUTCFullYear(d.getUTCFullYear()-back,0,1);
      else d.setUTCDate(d.getUTCDate()-back);
      const key=d.toISOString().slice(0,length);
      const value=paid.reduce((sum,o)=>sum+(localDay(o.paid_at).startsWith(key)?o.price:0),0);
      return [key,value];
    });
    const max=Math.max(1,...periods.map(p=>p[1]));
    el("plot").innerHTML=periods.map(([date,value])=>`<div><small>${date}</small><i style="--bar:${100*value/max}%"></i><b>${money(value)}</b></div>`).join("");
  };
  el("interval").onchange();
  el("syncOffice").onclick=()=>perform(()=>loadOffice("overview"));
}
function clients(){
  el("clients").innerHTML=`<h2>Tài khoản khách hàng</h2><label class="field">Tìm theo email<input id="clientQuery" type="search"></label>
  <p>Hạn mức tính trên tất cả ảnh, phim và nhạc. Khóa tài khoản sẽ dừng chỉnh sửa và đặt đơn. Tạm dừng link riêng ở mục Đơn &amp; thời hạn.</p><div id="clientRows"></div>`;
  el("clientQuery").oninput=()=>{
    el("clientRows").innerHTML=office.accounts.map((c,i)=>!c.email.toLowerCase().includes(el("clientQuery").value.toLowerCase())?"":`<form class="officeRow" data-i="${i}">
      <div><b>${escapeText(c.email)}</b><p>${c.purchases} đơn · ${(c.used/1048576).toFixed(1)} / ${c.quota} MB · ${c.blocked?"Đã khóa":"Hoạt động"}</p>
      <progress max="${c.quota*1048576}" value="${c.used}"></progress></div>
      <label>MB <input type="number" name="quota" min="1" max="10240" required value="${c.quota}"></label>
      <label><input type="checkbox" name="blocked" ${c.blocked?"checked":""}> Khóa</label><button class="primary">Lưu</button></form>`).join("")||"<p>Không có khách phù hợp.</p>";
  };
  el("clientQuery").oninput();
  el("clientRows").onsubmit=e=>{
    e.preventDefault();
    const f=e.target, user=office.accounts[f.dataset.i];
    if(confirm("Cập nhật quyền của "+user.email+"?")) changeOffice("client",{uid:user.uid,quota:f.elements.quota.valueAsNumber,blocked:f.elements.blocked.checked},"clients");
  };
}
function changeOffice(path,data,tab){
  perform(async()=>{await admin("admin/"+path,data);await loadOffice(tab);el("message").textContent="Đã cập nhật.";});
}
function promos(){
  el("promos").innerHTML=`<h2>Mã giảm giá</h2>
    <form id="newCoupon" class="officeRow"><label>Mã <input name="code" required maxlength="24" pattern="[a-zA-Z0-9_\\-]{3,24}" placeholder="HAINGUYEN10"></label>
    <label>Giảm % <input name="percent" required type="number" min="1" max="99"></label>
    <label>Đến hết ngày <input type="date" name="end" required min="${localDay(Date.now()/1000)}"></label><button class="primary">Thêm mã</button></form>
    ${office.codes.map(c=>`<div class="officeRow"><b>${escapeText(c.code)} · −${c.percent}%</b>
    <span>${c.uses} đơn đã thanh toán · ${c.until_ts*1000<=Date.now()?"Đã hết hạn":"Đến hết "+localDay(c.until_ts-1)}</span>
    <button class="textBtn" data-code="${c.code}" data-next="${!c.enabled}">${c.enabled?"Tạm ngưng":"Bật mã"}</button></div>`).join("")}`;
  el("newCoupon").onsubmit=e=>{
    e.preventDefault();const fields=Object.fromEntries(new FormData(e.target));
    changeOffice("coupon",{...fields,percent:+fields.percent},"promos");
  };
  el("promos").onclick=e=>{const d=e.target.dataset;if(d.code) changeOffice("coupon",{code:d.code,enabled:d.next==="true"},"promos");};
}
function feedback(){
  el("feedback").innerHTML="<h2>Đánh giá của người mua</h2>"+(office.reviews.map(r=>`<div class="officeRow">
    <div><b>NG-${r.order_id} · ${escapeText(r.author)} · ${"★".repeat(r.rating)}</b>
    <p>${escapeText(r.body)}</p></div><button class="textBtn" data-review="${r.order_id}" data-next="${!r.approved}">${r.approved?"Ẩn đánh giá":"Cho phép hiển thị"}</button></div>`).join("")||"<p>Chưa có đánh giá từ đơn đã thanh toán.</p>");
  el("feedback").onclick=e=>{const d=e.target.dataset;if(d.review) changeOffice("review",{id:+d.review,approved:d.next==="true"},"feedback");};
}
function protection(){
  el("protection").innerHTML=`<h2>Bảo mật &amp; vận hành</h2><div class="officeCols">
    <div><h3>Xác thực hai lớp</h3>${office.mfa?"Đang bật · Dùng mã mới mỗi lần đăng nhập.":`<form id="enroll"><label class="field">Mã xác nhận của chủ cửa hàng<input type="password" name="confirmation" autocomplete="off" required></label>
    <div id="otpPair"></div><button class="primary">Tạo khóa thiết lập</button></form>`}</div>
    <div><h3>Ảnh, nhạc và video</h3>
      <p><strong>${office.storage.enabled?"Cloudflare R2 · Đã cấu hình":"SQLite · Lưu trên máy chủ"}</strong></p>
      <p>${office.storage.remote} tệp trên R2 · ${(office.storage.bytes/1048576).toFixed(2)} MB</p>
      <p>${office.storage.local} tệp cục bộ · ${office.storage.pending} tệp chờ dọn</p>
      <p>${office.storage.enabled?"Bản sao SQLite lưu tham chiếu tới R2. Hãy sao lưu riêng tệp trong bucket.":"Để kết nối R2, chạy python shop/setup_r2.py trên máy chủ."}</p>
    </div>
    <div><h3>Sao lưu mỗi ngày</h3><p>${office.backup?"Gần nhất "+dateLabel(office.backup):"Chưa có bản sao"} · Giữ 7 bản tự động trên máy chủ.</p>
    <button id="doBackup" class="textBtn">Tạo bản sao ngay</button>
    <details><summary>Bản sao &amp; khôi phục</summary>
    ${office.copies.map(c=>`<p>${escapeText(c.name)} · ${(c.size/1048576).toFixed(2)} MB · ${dateLabel(c.date)}</p>`).join("")}
    <p>Trên máy chủ, dùng công cụ shop/recover.py với tệp sao lưu và một thư mục mới. Kiểm tra giao dịch và cấu hình thanh toán trước khi chuyển dữ liệu.</p></details></div></div>
    <div class="officeRow"><span>SePay · ${office.automated?"Có cấu hình":"Chưa cấu hình"}</span>
    <span>Email · ${office.mail?"Có cấu hình":"Chưa cấu hình"} · ${office.reminders} nhắc hạn chờ gửi</span>
    <span>Zalo · ${office.zalo||"Chưa cấu hình"}</span><span>${escapeText(office.domain||"Chưa gắn tên miền")}</span></div>
    <h3>Hoạt động gần đây</h3>
    ${office.events.map(e=>`<div class="officeRow ${e.event==="alert"?"warn":""}"><span>${escapeText(e.note)}</span><small>${dateLabel(e.recorded)}</small></div>`).join("")}`;
  el("doBackup").onclick=()=>changeOffice("backup",{},"protection");
  if(!office.mfa) el("enroll").onsubmit=e=>{
    e.preventDefault();
    const form=e.target;
    perform(async()=>{
      const result=await admin("admin/enroll",Object.fromEntries(new FormData(form)));
      if(!result.secret){alert("Đã bật xác thực hai lớp. Đăng nhập lại bằng mã OTP tiếp theo.");location.reload();return;}
      el("otpPair").innerHTML=`<p>Thêm thủ công khóa này vào ứng dụng xác thực, chọn mã theo thời gian. Giữ kín khóa và sao lưu ở nơi an toàn.</p>
        <code>${result.secret}</code><label class="field">Mã xác thực 6 số<input name="otp" inputmode="numeric" required pattern="[0-9]{6}"></label>`;
      form.querySelector("button").textContent="Xác nhận bật";
    });
  };
}
async function loadOffice(tab){
  office=await admin("admin/overview");
  if(!el(tab).hidden) ({overview:dashboard,clients,promos,feedback,protection})[tab]();
}
