const el=id=>document.getElementById(id);
let key="",prices={},paymentRevision;
async function admin(path,data) {
  const response=await fetch("api/"+path,{method:data?"POST":"GET",headers:{"Authorization":"Bearer "+key,"Content-Type":"application/json"},body:data?JSON.stringify(data):undefined});
  if (!response.headers.get("content-type")?.includes("application/json")) throw Error("Hãy mở trang quản trị từ máy chủ cửa hàng.");
  const result=await response.json();
  if(response.status===401&&key){key="";location.reload();}
  if(!response.ok)throw Error(result.error||"Không thể lưu.");
  return result;
}
async function perform(fn) {
  try{el("message").textContent="";await fn();}
  catch(error){el("message").textContent=error.message;}
}
const statuses={pending:"Chờ thanh toán",active:"Đang chia sẻ",draft:"Bản nháp",paused:"Tạm dừng",expired:"Hết hạn"};
const dateLabel=t=>new Date(t*1000).toLocaleString("vi-VN",{dateStyle:"medium",timeStyle:"short"});
let records=[];
function showOrders(data) {
  records=data.orders;
  el("otpBill").hidden=!data.mfa;
  el("otpBill").style.display=data.mfa?"grid":"none";
  el("paymentOtp").required=!!data.mfa;
  el("paymentTrail").innerHTML=data.paymentChanges.map(row=>
    `<div class="officeRow"><b>#${row.revision} · ${dateLabel(row.recorded)}</b>
      <span>${escapeText(row.previous)} → ${escapeText(row.updated)}</span>
      <small>${escapeText(row.fields)}</small></div>`
  ).join("")||"Chưa có lần thay đổi nào kể từ khi bật nhật ký chi tiết.";
  el("audit").innerHTML=data.log.map(item=>`<li><small>${dateLabel(item.recorded)}</small> ${escapeText(item.note)}</li>`).join("")||"Chưa có thay đổi.";
  drawOrders();
}
function drawOrders(){
  const query=foldText(el("orderQuery").value), filter=el("orderState").value;
  const current=records.filter(o=>["active","draft"].includes(o.status));
  const ending=o=>current.includes(o)&&o.expires*1000<Date.now()+7*86400000;
  const match=o=>!filter||(filter==="ending"?ending(o):filter==="current"?current.includes(o):o.status===filter);
  const shown=records.filter(o=>match(o)&&foldText([o.names,o.owner_email,"NG-"+o.id,sampleCode(o.template),templates[o.template-1].name].join(" ")).includes(query));
  el("counts").innerHTML=[["current","Đang thuê",current.length],["ending","Còn ≤ 7 ngày",current.filter(ending).length],["pending","Chờ duyệt",records.filter(o=>!o.paid).length],["expired","Hết hạn",records.filter(o=>o.status==="expired").length]].map(([value,title,count])=>`<button type="button" data-state="${value}" aria-pressed="${filter===value}"><strong>${count}</strong>${title}</button>`).join("");
  el("orders").innerHTML=shown.map(o=>`<article class="leaseRow" data-id="${o.id}">
    <div><small>NG-${o.id} · ${sampleCode(o.template)} · ${escapeText(templates[o.template-1].name)}</small>
      <h3>${escapeText(o.names)}</h3>${escapeText(o.owner_email||"Đơn cũ chưa có tài khoản")}
      <p>${Folio.packageFor(o.package_price).name} · ${money(o.price)} · ${o.views} lượt xem · ${o.rsvp_count} phản hồi</p></div>
    <div><strong class="leaseState" data-status="${o.status}">${statuses[o.status]}</strong>
      <p>${o.expires?"Hạn "+dateLabel(o.expires):"Kích hoạt sau khi đối soát"}</p>
      <div class="leaseActions"><label><input type="number" min="1" max="3650" value="${o.duration}" aria-label="Số ngày"> ngày</label>
      <button class="primary" data-action="${o.paid?"extend":"activate"}">${o.paid?"Gia hạn":"Xác nhận tiền"}</button>
      ${o.paid&&o.status!=="expired"?`<button class="textBtn" data-action="${o.paused?"resume":"pause"}">${o.paused?"Mở lại":"Tạm dừng"}</button>`:""}</div></div></article>`).join("")||"<p>Chưa có đơn phù hợp.</p>";
}
async function refresh(){ showOrders(await admin("admin/orders")); }
el("counts").onclick=e=>{
  const state=e.target.closest("button")?.dataset.state;
  if(state){el("orderState").value=state;drawOrders();}
};
el("orderQuery").oninput=drawOrders;
el("orderState").onchange=drawOrders;
el("orders").onclick=e=>{
  const action=e.target.dataset.action;
  if(!action) return;
  const card=e.target.closest(".leaseRow"), id=Number(card.dataset.id);
  const order=records.find(o=>o.id===id);
  const days=["activate","extend"].includes(action)?card.querySelector("input").valueAsNumber:order.duration;
  if(!Number.isInteger(days)||days<1||days>3650) return alert("Chọn từ 1 đến 3650 ngày.");
  const title={activate:`Đã nhận đủ ${money(order.price)} và kích hoạt ${days} ngày`,extend:`Gia hạn ${days} ngày${order.paused?" và mở lại":""}`,pause:"Tạm dừng",resume:"Mở lại"};
  if(!confirm(`${title[action]} cho NG-${id} · ${order.names}?`)) return;
  e.target.disabled=true;
  perform(async()=>{
    try{
      await admin(action==="activate"?"admin/paid":"admin/rental",{id,action,days,previous:order.expires});
      await refresh();
      el("message").textContent="Đã cập nhật NG-"+id;
    } finally {e.target.disabled=false;}
  });
};
let selected=1, changes=[];
const foldText = text => text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replaceAll("đ","d").replace(/[^a-z0-9]/g,"");
function historyList(items){
  if (!items.length) return '<p class="muted">Chưa có lần đổi giá nào được ghi nhận.</p>';
  return '<ol class="audit">'+items.map(change=>{
    const t=templates[change.template-1];
    const when=new Date(change.changed_at.replace(" ","T")+"Z").toLocaleString("vi-VN");
    return `<li><time>${when}</time><button type="button" class="textBtn" data-pick="${t.id}">${sampleCode(t.id)} · ${t.name}</button>
      <div><del>${money(change.old_price)}</del> → <b>${money(change.new_price)}</b></div></li>`;
  }).join("")+"</ol>";
}
function listProducts(){
  const input=el("find").value;
  const query=foldText(input),sampleId=sampleIdFromQuery(input);
  for(const t of templates)t.paper.offer=prices[t.id];
  const updatedIds=new Set(changes.map(row=>row.template));
  el("productList").innerHTML=templates.filter(t=>(!el("productKind").value||t.kind===el("productKind").value) && (!el("changedOnly").checked || updatedIds.has(t.id)) && (sampleId!==null?t.id===sampleId:foldText(sampleCode(t.id)+t.name+groups[t.group]+(t.signature?" Signature":"")).includes(query))).map(t=>
    `<button class="templateRow" data-pick="${t.id}" aria-current="${selected===t.id}">${invitation(t)}
      <span><b>${t.name}</b><small>${sampleCode(t.id)} · ${Folio.packageFor(prices[t.id]).name}</small>${updatedIds.has(t.id)?'<small class="updated">Đã cập nhật giá</small>':""}</span><em>${money(prices[t.id])}</em></button>`
  ).join("") || "<p>Không tìm thấy mẫu phù hợp.</p>";
}
function showDelta(){
  const valid=el("price").validity.valid;
  const changed=valid && el("price").valueAsNumber!==prices[selected];
  el("delta").textContent=changed?"Chưa lưu · "+money(prices[selected])+" → "+money(el("price").valueAsNumber):"";
  const tier=Folio.packageFor(el("price").valueAsNumber);
  el("tierImpact").textContent=el("price").validity.valid
    ? `Đơn mới · ${tier.name} · ${tier.photos} ảnh · ${tier.video?"MP4":"Không video"} · ${tier.detail}. Đơn đã đặt giữ nguyên gói.`
    : "Nhập giá từ 99.000đ đến 399.000đ.";
  el("savePrice").disabled=!changed;
}
function selectProduct(id){
  selected=id;
  const t=templates[id-1];
  t.paper.offer=prices[id];
  el("picked").innerHTML=`${invitation(t)}<p class="label">${sampleCode(id)} · ${groups[t.group]}</p><h2>${t.name}</h2>
    <p id="tierImpact"></p><p>Giá đang bán <b>${money(prices[id])}</b></p><a class="textBtn" href="./#sample=${id}" target="_blank" rel="noopener">Xem thử thiệp ↗</a>`;
  el("price").value=prices[id];
  el("savePrice").textContent="Lưu giá "+sampleCode(id);
  el("recent").innerHTML=historyList(changes.filter(row=>row.template===id).slice(0,5));
  listProducts();showDelta();
}
async function loadHistory(){
  changes=(await admin("admin/history")).changes;
  el("history").innerHTML=historyList(changes);
}
function page(name) {
  if(Object.hasOwn(panels,name)) perform(()=>loadOffice(name));
  if(name!=="protection") el("protection").replaceChildren();
  if(name==="sales") perform(refresh);
  document.querySelectorAll("[data-pane]").forEach(p=>p.hidden=p.id!==name);
  document.querySelectorAll("[data-page]").forEach(b=>b.setAttribute("aria-selected",b.dataset.page===name));
}
el("workspace").addEventListener("click",event=>{
  const button=event.target.closest("button");
  if(button?.dataset.page)page(button.dataset.page);
  if(button?.dataset.pick){page("products");selectProduct(Number(button.dataset.pick));}
});
el("productKind").innerHTML='<option value="">Tất cả '+templates.length+' mẫu</option>'+Object.entries(kinds).map(([k,v])=>`<option value="${k}">${v.label}</option>`).join("");
el("productKind").onchange=listProducts;
el("find").oninput=listProducts;
el("changedOnly").onchange=listProducts;
el("price").oninput=showDelta;
el("login").onsubmit=e=>{e.preventDefault();perform(async()=>{
  const login=await admin("admin/login",{key:el("key").value.trim(),otp:el("otp").value.trim()});
  key=login.session;
  el("otp").value="";
  const data=await admin("admin/orders");
  prices=(await admin("catalog")).prices;
  await loadHistory();
  selectProduct(1);
  paymentRevision=data.revision;
  el("instructions").value=data.instructions||"";
  if(el("bankCode")) el("bankCode").value=data.bankCode||"";
  if(el("bankAccount")) el("bankAccount").value=data.bankAccount||"";
  if(el("bankOwner")) el("bankOwner").value=data.bankOwner||"";
  showOrders(data);el("login").hidden=true;el("workspace").hidden=false;el("key").value=""; page("overview");
});};
el("pricing").onsubmit=e=>{e.preventDefault();perform(async()=>{
  const id=selected,price=el("price").valueAsNumber,previous=prices[id];
  if(previous===price)return;
  await admin("admin/price",{id,price,previous});
  prices[id]=price;
  await loadHistory();selectProduct(selected);
  el("message").textContent=`Đã cập nhật ${sampleCode(id)} · ${templates[id-1].name}: ${money(previous)} → ${money(price)}`;
});};
el("payment").onsubmit=e=>{e.preventDefault();perform(async()=>{
  const confirmation=el("confirmation").value.trim();
  const otp=el("paymentOtp").value.trim();
  el("confirmation").value=el("paymentOtp").value="";
  const result=await admin("admin/settings",{
    otp,confirmation,revision:paymentRevision,
    instructions:el("instructions").value.trim(),
    bankCode:el("bankCode")?.value.trim()||"",
    bankAccount:el("bankAccount")?.value.trim()||"",
    bankOwner:el("bankOwner")?.value.trim()||""
  });
  paymentRevision=result.revision;
  await refresh();
  el("message").textContent="Đã lưu cấu hình thanh toán & VietQR.";
});};
el("reload").onclick=()=>perform(refresh);
el("logout").onclick=async()=>{try{await admin("admin/logout",{});}finally{location.reload();}};
