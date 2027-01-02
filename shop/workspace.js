// Shared by the account area and the editor. Guest favorites stay on this device.
let memberEmail="",favoriteQueue=Promise.resolve();
async function syncMember(email){
  memberEmail=email||"";
  accountLabel(email);
  if(!email){
    try{favorites=JSON.parse(localStorage.getItem("nep-saved")||"[]").filter(Number.isInteger)}catch{favorites=[]}
    render();
    return;
  }
  await favoriteQueue;
  const info=await request("work/me");
  if(memberEmail===email){favorites=info.favorites;render()}
  return info;
}
function saveFavorite(id,saved){
  if(!memberEmail){
    try{localStorage.setItem("nep-saved",JSON.stringify(favorites))}catch{}
    return;
  }
  const email=memberEmail;
  favoriteQueue=favoriteQueue.then(async()=>{
    if(memberEmail!==email)return;
    try{await request("work/favorite",{template:id,saved})}
    catch(err){
      toast("Chưa đồng bộ được mẫu. "+err.message);
      if(memberEmail===email){favorites=(await request("work/me")).favorites;render()}
    }
  }).catch(()=>{});
}
function loginOptions(form){
  form.insertAdjacentHTML("afterend",`<div class="actions"><button id="googleAuth" class="outlineBtn" hidden>Tiếp tục với Google</button><button id="lostPassword" class="textBtn">Quên mật khẩu?</button></div>`);
  const google=byId("googleAuth");
  request("auth/providers").then(x=>google.hidden=!x.google).catch(()=>{});
  google.onclick=async()=>{
    try{google.disabled=true;location.assign((await request("auth/google",{})).url)}
    catch(err){google.disabled=false;toast(err.message)}
  };
  byId("lostPassword").onclick=async()=>{
    const email=form.elements.email.value.trim();
    if(!email.includes("@")){form.elements.email.focus();return toast("Nhập email của bạn trước.")}
    try{
      await request("auth/recover",{email});
      form.querySelector("[role=alert]").textContent="Nếu tài khoản tồn tại, hãy mở liên kết trong email bằng trình duyệt này.";
    }catch(err){toast(err.message)}
  };
}
function changePassword(recovery=false){
  show(`<section class="authBox"><h2>Đặt mật khẩu mới</h2><form id="passwordForm">
    ${recovery?"":'<label class="field">Mật khẩu hiện tại<input name="old" type="password" required autocomplete="current-password"></label>'}
    <label class="field">Mật khẩu mới · ít nhất 10 ký tự<input name="password" type="password" minlength="10" maxlength="256" required autocomplete="new-password"></label>
    <button class="primary">Lưu và đăng nhập lại</button></form></section>`);
  byId("passwordForm").onsubmit=async e=>{
    e.preventDefault();
    try{
      await request("auth/password",Object.fromEntries(new FormData(e.target)));
      await syncMember(null);authForm();toast("Đã đổi mật khẩu. Vui lòng đăng nhập lại.");
    }catch(err){toast(err.message)}
  };
}
async function startMember(){
  const url=new URL(location.href),code=url.searchParams.get("code");
  try{
    if(code){
      url.searchParams.delete("code");history.replaceState(null,"",url);
      const result=await request("auth/callback",{code});
      await syncMember(result.email);
      return result.recovery?changePassword(true):myOrders();
    }
    const {email}=await request("auth/session");
    if(email)await syncMember(email);
  }catch(err){if(code)toast(err.message)}
}
const sizeMB=n=>(n/1048576).toLocaleString("vi-VN",{maximumFractionDigits:2})+" MB";
async function profilePhoto(file){
  if(file.size>10000000)throw Error("Ảnh đại diện tối đa 10 MB.");
  const image=await createImageBitmap(file),n=Math.min(image.width,image.height);
  const canvas=document.createElement("canvas");
  canvas.width=canvas.height=192;
  canvas.getContext("2d").drawImage(image,(image.width-n)/2,(image.height-n)/2,n,n,0,0,192,192);
  image.close();
  return canvas.toDataURL("image/jpeg",.8).split(",")[1];
}
async function memberHome(user,info,{orders,shared=[]}){
  const {profile,used,quota}=info;
  const name=profile.name||user.email.split("@")[0];
  const all=orders.concat(shared.map(o=>({...o,shared:true})));
  const notices=all.flatMap(o=>{
    const notes=[];
    if(o.shared)notes.push("Bạn được mời cùng chỉnh sửa.");
    else if(o.status==="pending")notes.push("Đơn đang chờ xác nhận thanh toán.");
    else if(o.status==="paused")notes.push("Thiệp đang tạm dừng.");
    else if(o.status==="expired")notes.push("Thiệp đã hết hạn. Liên hệ cửa hàng để gia hạn.");
    else{
      if(o.expires*1000-Date.now()<=604800000)notes.push("Sắp hết hạn vào "+until(o.expires)+".");
      if(o.replies)notes.push(o.replies+" phản hồi · "+o.attending+" người tham dự.");
      if(o.status==="draft")notes.push("Thiệp chưa mở chia sẻ.");
    }
    return notes.map(note=>({o,note}));
  });
  const portrait=profile.avatar?`<img src="data:image/jpeg;base64,${profile.avatar}" alt="">`:escapeText(name.slice(0,1).toUpperCase());
  show(`<section class="memberHome">
    <header><span class="memberPortrait">${portrait}</span><div><small>HẢI NGUYỄN &nbsp; / &nbsp; TÀI KHOẢN</small>
    <h2>Chào ${escapeText(name)}</h2><span>${escapeText(user.email)}</span></div></header>
    <div class="memberStats"><div><b>${orders.length}</b>Đơn của tôi</div><div><b>${orders.filter(o=>o.status==="active").length}</b>Đang chia sẻ</div>
    <div><b>${orders.reduce((n,o)=>n+o.attending,0)}</b>Người tham dự</div></div>
    <nav class="memberTabs">${["Thiệp của tôi","Cùng sửa · "+shared.length,"Đã lưu · "+favorites.length,"Thông báo · "+notices.length,"Hồ sơ"].map((t,i)=>`<button data-tab="${i}">${t}</button>`).join("")}</nav>
    <div id="memberBody"></div>
    <footer><div><small>Đã dùng ${sizeMB(used)} / ${quota} MB</small><progress value="${used}" max="${quota*1048576}"></progress></div>
    <button class="textBtn" id="signOut">Đăng xuất</button></footer></section>`);
  const body=byId("memberBody");
  const link=(o,sub)=>`<div class="memberOrder"><a href="#order=${o.token}" class="memberItem">
    <span class="memberPaper" style="background:${groundFor(templates[o.template-1])};color:${finish(templates[o.template-1])}">${makeMonogram(o.names)}</span>
    <span><small>${sampleCode(o.template)} · ${escapeText(templates[o.template-1].name)} · #${o.id}</small><strong>${escapeText(o.names)}</strong><small>${escapeText(sub)}</small></span>
    <span class="memberState" data-state="${o.status}">${stateLabels[o.status]} ↗</span></a>
    ${!o.shared&&["active","draft"].includes(o.status)?`<a href="#order=${o.token}&edit=1" class="quickEdit" aria-label="Sửa thiệp ${escapeText(o.names)}">Sửa thiệp</a>`:""}</div>`;
  function tab(i){
    dialog.querySelectorAll("[data-tab]").forEach(b=>b.setAttribute("aria-pressed",+b.dataset.tab===i));
    if(i<2){
      const rows=i?shared:orders;
      body.innerHTML=`<div class="memberSearch"><input type="search" placeholder="Tìm theo tên, mẫu hoặc mã đơn" aria-label="Tìm thiệp"><button class="primary">Chọn mẫu</button></div><div id="orderRows"></div>`;
      const draw=()=>{
        const q=normalize(body.querySelector("input").value);
        const model=/^hn/i.test(q)?sampleIdFromQuery(q):null;
        byId("orderRows").innerHTML=rows.filter(o=>model!==null?o.template===model:
          normalize("NG-"+o.id+" #"+o.id+" "+sampleCode(o.template)+" "+o.names+" "+templates[o.template-1].name).includes(q))
          .map(o=>link(o,[Folio.packageFor(o.package_price).name,money(o.package_price??o.price),o.paid?"Hạn "+until(o.expires):"Chờ thanh toán"].join(" · "))).join("")||
          `<p>${q?"Không tìm thấy thiệp.":i?"Chủ thiệp có thể mời bạn bằng email tài khoản này.":"Bạn chưa có đơn nào. Hãy chọn một mẫu để bắt đầu."}</p>`;
      };
      body.querySelector("button").onclick=()=>{dialog.close();location.hash="catalog";byId("catalog").scrollIntoView()};
      body.querySelector("input").oninput=draw;draw();
    }else if(i===2){
      body.innerHTML=favorites.map(id=>`<a href="#sample=${id}" class="memberItem"><span class="memberPaper">♡</span><strong>${escapeText(templates[id-1].name)}</strong><span>${money(templates[id-1].price)} ↗</span></a>`).join("")||"<p>Nhấn trái tim trên một mẫu để lưu vào tài khoản.</p>";
    }else if(i===3)body.innerHTML=notices.map(({o,note})=>link(o,note)).join("")||"<p>Chưa có thông báo.</p>";
    else{
      body.innerHTML=`<form id="profileForm"><label class="field">Tên hiển thị<input name="display" maxlength="60" value="${escapeText(profile.name)}"></label>
      <label class="field">Ảnh đại diện<input type="file" accept="image/*" name="avatar"></label>
      <div class="actions"><button class="primary">Lưu hồ sơ</button>${user.local_test?"":'<button class="textBtn" type="button" id="newPassword">Đổi mật khẩu</button>'}</div></form>
      <h3>Phiên đăng nhập cửa hàng</h3><div id="myDevices"></div>`;
      if(byId("newPassword"))byId("newPassword").onclick=()=>changePassword();
      byId("profileForm").onsubmit=async e=>{
        e.preventDefault();
        const {display,avatar}=e.target.elements;
        try{
          await request("work/profile",{name:display.value,avatar:avatar.files[0]?await profilePhoto(avatar.files[0]):profile.avatar});
          await myOrders();toast("Đã cập nhật hồ sơ.");
        }catch(err){toast(err.message)}
      };
      const target=byId("myDevices");
      request("auth/devices").then(({devices})=>{
        target.innerHTML=devices.map(d=>`<div class="memberDevice"><span>${escapeText(d.device)} · đến ${until(d.until)}</span>${d.current?"Máy này":`<button class="textBtn" data-revoke="${d.id}">Đăng xuất</button>`}</div>`).join("");
      }).catch(err=>toast(err.message));
    }
  }
  dialog.querySelectorAll("[data-tab]").forEach(b=>b.onclick=()=>tab(+b.dataset.tab));
  body.onclick=async e=>{
    const a=e.target.closest("a");
    if(a?.hash===location.hash)route();
    if(e.target.dataset.revoke){
      try{await request("auth/revoke",{id:e.target.dataset.revoke});tab(4)}catch(err){toast(err.message)}
    }
  };
  byId("signOut").onclick=async()=>{
    try{
      await favoriteQueue;await request("auth/logout",{});
      resetTryOn();details={};chosen=null;
      await syncMember(null);dialog.close();
    }catch(err){toast(err.message)}
  };
  tab(0);
}


// Upload one MiB at a time. An interrupted part can be retried without re-sending the rest.
async function uploadAsset(o,slot,blob,onProgress,form){
  const block=1048576,count=Math.ceil(blob.size/block),nonce=crypto.randomUUID();
  if(!count)throw Error("Tệp trống.");
  let result;
  for(let i=0;i<count;i++){
    const part=blob.slice(i*block,(i+1)*block);
    let attempts=0;
    while(true){
      if(!form.isConnected||!dialog.open)throw Error("Đã hủy tải lên.");
      try{
        const res=await fetch("api/upload/"+o.token+"/"+slot,{method:"POST",
          headers:{"X-Version":String(o.version),...(count>1?{"X-Upload":nonce,"X-Part":i,"X-Parts":count}:{})},
          body:part,signal:AbortSignal.timeout(90000)});
        result=await res.json();
        if(!res.ok)throw Object.assign(Error(result.error||"Tải lên thất bại."),{status:res.status});
        break;
      }catch(err){
        if(err.status&&err.status<500||++attempts>4)throw err;
        onProgress("Gián đoạn · Sẽ tiếp tục từ phần "+(i+1)+"/"+count);
        while(!navigator.onLine&&form.isConnected)await new Promise(r=>setTimeout(r,1200));
        await new Promise(r=>setTimeout(r,attempts*1000));
      }
    }
    onProgress("Đã tải "+Math.round((i+1)*100/count)+"%");
  }
  if(!Number.isInteger(result?.version))throw Error("Vui lòng kiểm tra lại trạng thái tệp.");
  return result.version;
}

// Only count required information. Optional personal touches never prevent saving.
function editorChecklist(editor,form,o,schedule,reveal){
  const fields=form.elements,toolbar=editor.querySelector(".editorToolbar");
  const trigger=document.createElement("button"),box=document.createElement("section");
  trigger.type="button";trigger.className="editorCheck";
  trigger.setAttribute("aria-expanded","false");trigger.setAttribute("aria-controls","editCheckList");
  box.id="editCheckList";box.hidden=true;
  box.setAttribute("aria-label","Kiểm tra trước khi gửi");
  toolbar.querySelector("small").before(trigger);
  form.before(box);
  const when=document.createElement("small");
  when.className="dateReadout";
  schedule.timeLabel.parentElement.after(when);
  const dayFormat=new Intl.DateTimeFormat("vi-VN",{weekday:"long",day:"numeric",month:"long",year:"numeric"});
  function refresh(){
    const required=[],optional=[];
    const row=(group,key,title,detail,ready,input=fields.namedItem(key))=>{
      if(input)group.push({key,title,detail,ready,input});
    };
    const day=fields.date.value;
    const names=fields.names.value.trim(),venue=fields.venue.value.trim();
    fields.names.setCustomValidity(names?"":"Nhập tên để hiển thị trên thiệp.");
    row(required,"names","Tên trên thiệp",names||"Chưa nhập tên",!!names);
    row(required,"date","Ngày tổ chức",day?dayFormat.format(new Date(day+"T12:00:00")):"Chọn ngày tổ chức",!!day);
    row(required,"venue","Địa điểm",fields.venue.validationMessage||venue,fields.venue.validity.valid);
    for(const [key,title] of [["groom","Chú rể"],["bride","Cô dâu"]]){
      const bank=fields[key+"Bank"]?.value.trim(),account=fields[key+"Account"]?.value.trim();
      if(!bank&&!account)continue;
      row(required,key+(bank?"Account":"Bank"),"Quà mừng · "+title,
        bank&&account?"Đã nhập ngân hàng và số tài khoản":bank?"Thiếu số tài khoản":"Thiếu tên ngân hàng",!!(bank&&account));
    }
    const short=fields.slug?.value.replace(/^-|-$/g,"");
    fields.slug?.setCustomValidity(fields.slug.value&&short.length<4?"Dùng ít nhất 4 ký tự cho đường dẫn.":"");
    if(fields.slug?.value)row(required,"slug","Đường dẫn riêng",short.length<4?"Cần ít nhất 4 ký tự":short,short.length>=4);
    const time=schedule.clock.value;
    when.hidden=!day;
    when.textContent=day?dayFormat.format(new Date(day+"T12:00:00"))+(time?" · "+time:""):"";
    row(optional,"clock","Giờ tổ chức",time||"Chọn giờ để đếm ngược chính xác",!!time,schedule.clock);
    row(optional,"cover","Ảnh bìa",o.has_cover?"Đã tải ảnh riêng":"Thêm ảnh của bạn",!!o.has_cover,form.querySelector('[data-drop="cover"] .assetPick'));
    row(optional,"customNote","Lời ngỏ",fields.customNote.value.trim()||"Viết lời mời riêng",!!fields.customNote.value.trim());
    const count=required.filter(item=>item.ready).length;
    trigger.dataset.complete=String(count===required.length);
    trigger.textContent="Kiểm tra "+count+"/"+required.length;
    if(box.hidden)return;
    box.innerHTML='<header><h3>Kiểm tra trước khi gửi</h3><button type="button">Đóng</button></header>';
    box.querySelector("button").onclick=()=>{close();trigger.focus()};
    for(const list of [required,optional]){
      if(list===optional)box.insertAdjacentHTML("beforeend","<h4>Tuỳ chọn</h4>");
      for(const item of list){
        const btn=document.createElement("button");
        btn.type="button";btn.dataset.check=item.key;
        btn.dataset.state=item.ready?"done":list===required?"missing":"optional";
        btn.innerHTML='<span aria-hidden="true">'+(item.ready?"✓":list===required?"!":"+")+'</span><span><b></b><small></small></span><span aria-hidden="true">›</span>';
        btn.querySelector("b").textContent=item.title;
        btn.querySelector("small").textContent=item.detail;
        btn.onclick=()=>reveal(item.input);
        box.append(btn);
      }
    }
  }
  function close(){
    box.hidden=true;trigger.setAttribute("aria-expanded","false");
  }
  trigger.onclick=()=>{
    if(!box.hidden)return close();
    if(form.querySelector("#crop").childElementCount)return toast("Dùng ảnh hoặc hủy chỉnh ảnh trước khi kiểm tra.");
    box.hidden=false;trigger.setAttribute("aria-expanded","true");refresh();
    box.scrollIntoView({block:"start"});
    box.querySelector("button").focus({preventScroll:true});
  };
  for(const type of ["input","change","assetChange","photochange"])form.addEventListener(type,refresh);
  refresh();
  return close;
}

// Keep the original form controls mounted across sections, including pending uploads.
function arrangeEditor(editor,form,o,design,tier,footer,schedule){
  const wedding=design.kind==="wedding";
  const controls=form.elements;
  const field=name=>controls.namedItem(name)?.closest("label");
  const symbol=d=>'<svg viewBox="0 0 24 24" aria-hidden="true" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="'+d+'"/></svg>';
  const group=(cls,...items)=>{
    const node=document.createElement("div");
    node.className=cls;node.append(...items.filter(Boolean));
    return node;
  };
  const fold=(title,...items)=>{
    const box=document.createElement("details");
    const caption=document.createElement("summary");caption.textContent=title;
    box.append(caption,group("formPair",...items));box.className="editorFold";
    return box;
  };
  const tabs=document.createElement("nav");
  tabs.className="editorNav";tabs.setAttribute("aria-label","Mục chỉnh sửa");
  const pages=new Map();
  function page(key,label,icon,title,description,...nodes){
    const section=document.createElement("section"),button=document.createElement("button");
    section.id="edit-"+key;section.className="editPage";
    section.innerHTML='<h3>'+title+'</h3><p class="sectionGuide">'+description+'</p>';
    section.append(...nodes.filter(Boolean));
    button.type="button";button.dataset.page=key;
    button.innerHTML=symbol(icon)+"<span>"+label+"</span>";
    button.setAttribute("aria-controls",section.id);
    button.onclick=()=>select(key);
    tabs.append(button);pages.set(key,{section,button});
  }
  const names=field("names"),date=field("date"),occasion=field("occasion");
  const venue=field("venue"),note=field("customNote"),phone=field("contactPhone");
  if(!wedding)occasion.hidden=true;
  const family=wedding&&fold("Gia đình hai bên",field("groomParents"),field("brideParents"));
  const story=wedding&&fold("Câu chuyện tình yêu",...["story1","story2","story3","story4"].map(field));
  const giftFields=wedding&&!o.shared&&["groom","bride"].map((side,i)=>
    group("giftBank",Object.assign(document.createElement("h4"),{textContent:i?"Cô dâu":"Chú rể"}),
      field(side+"Bank"),field(side+"Account"),field(side+"Owner")));
  if(phone)phone.classList.remove("field-full");
  const palette=controls.namedItem("palette");
  if(palette){
    const dots=group("paletteChoices");
    dots.setAttribute("role","group");dots.setAttribute("aria-label","Bảng màu");
    const options=Array.from(palette.options);
    const colors=[design.palette,...Object.values(customPalettes)];
    for(const [i,option] of options.entries()){
      const button=document.createElement("button");
      button.type="button";button.textContent=option.text;
      const swatch=document.createElement("i");
      const [ink,accent,paper]=colors[i];
      swatch.style.background="linear-gradient(115deg,"+ink+" 46%,"+accent+" 46% 64%,"+paper+" 64%)";
      button.prepend(swatch);
      button.onclick=()=>{
        palette.value=option.value;
        palette.dispatchEvent(new Event("change",{bubbles:true}));
      };
      dots.append(button);
    }
    const sync=()=>Array.from(dots.children).forEach((b,i)=>b.setAttribute("aria-pressed",String(i===palette.selectedIndex)));
    const holder=field("palette");
    holder.hidden=true;
    holder.after(dots);
    palette.addEventListener("change",sync);
    form.addEventListener("photochange",sync);
    sync();
  }
  const style=form.querySelector(".studioStyle"),photo=form.querySelector(".photoPanel");
  const opening=field("opening"),intro=field("intro");
  if(tier.liveWedding&&wedding)controls.mode.options[0].textContent="Tự động theo giờ Việt Nam";
  const mood=group("formPair",field("mode"),field("effect"));
  const language=field("language");
  const share=field("published"),address=form.querySelector(".shortAddress");
  const songs=byId("songs"),mainAssets=byId("assets"),sound=byId("soundSlots");
  const crop=byId("crop"),status=byId("fileStatus"),actions=form.querySelector(".editActions");
  const hiddenIntro=!intro&&controls.namedItem("intro");
  const toolbar=editor.querySelector(".editorToolbar"),draft=byId("restoreDraft");
  const clip=group("editorScroll");
  const warning=()=>Object.assign(document.createElement("p"),{
    className:"mediaNotice",textContent:o.published?"Tệp thay đổi ngay trên thiệp khách đang xem.":"Tệp được cập nhật ngay. Thiệp đang ở chế độ riêng tư."
  });
  page("info","Nội dung","M5 5h9M5 10h6M5 15h3M4 20h4l13-13-4-4-13 13v4M14 6l4 4",
    wedding?"Thông tin lễ cưới":"Thông tin sự kiện","Các mục có dấu * cần được điền trước khi lưu.",
    names,occasion,group("formPair schedulePair",date,schedule.timeLabel),venue,note,group("formPair",phone,language),family,story);
  page("photos","Ảnh","M3 4h18v16H3zM3 16l6-6 5 5 3-3 4 4M16 8h.1",
    "Ảnh trên thiệp","Chọn ảnh để cắt hoặc xoay. Dùng mũi tên để sắp xếp album.",warning(),mainAssets);
  page("style","Giao diện","M12 3a9 9 0 1 0 0 18c3 0 2-3 2-4 0-2 1-3 3-3h1c5 0 3-11-6-11M7 11h.2M10 7h.2M15 7h.2M18 10h.2",
    "Màu sắc và chuyển động","Chọn cách khách mở thiệp và hiệu ứng khi xem.",
    group("formPair",opening,intro),mood,style,photo);
  page("music",tier.video?"Nhạc/phim":"Nhạc","M9 17V6l11-3v12M9 10l11-3M9 17a3 2.5 0 1 1-6 1 3 2.5 0 0 1 6-1M20 15a3 2.5 0 1 1-6 1 3 2.5 0 0 1 6-1",
    tier.video?"Nhạc nền và video":"Nhạc nền","Nghe thử trước khi chọn nhạc cho khách mời.",songs,tier.mp3&&warning(),sound);
  if(giftFields)page("gifts","Quà mừng","M3 9h18v4H3zM5 13v8h14v-8M12 9v12M12 9C1 9 6-2 12 9c6-11 11 0 0 0",
    "Thông tin nhận quà","Có thể để trống. Kiểm tra số tài khoản và mã QR của từng người trước khi chia sẻ.",
    ...giftFields,warning(),byId("giftSlots"));
  if(!o.shared)page("share","Chia sẻ","M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-2 2M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l2-2",
    "Ai có thể xem thiệp?","Thay đổi quyền xem có hiệu lực khi bạn nhấn Lưu thiệp.",share,address);
  form.replaceChildren(...Array.from(pages.values(),p=>p.section),crop);
  if(hiddenIntro)form.append(hiddenIntro);
  const introBar=group("editorIntro");
  introBar.innerHTML='<div><small>'+sampleCode(design.id)+' · '+escapeText(tier.name)+'</small><h2 id="editTitle">'+escapeText(design.name)+'</h2></div>'+
    '<span class="visibilityState" data-open="'+Boolean(o.published)+'">'+(o.shared?"Cùng sửa":o.published?"Đang chia sẻ":"Riêng tư")+'</span>';
  const dock=group("editDock",status,actions);
  const save=actions.querySelector(".primary");
  save.type="submit";save.setAttribute("form",form.id);
  const back=actions.querySelector("#back"),trial=actions.querySelector("#tryCard");
  actions.prepend(back,trial);
  back.textContent=o.shared?"Về tài khoản":"Về đơn";
  trial.innerHTML=symbol("M2 12Q12-3 22 12Q12 27 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0")+" Xem trước";
  clip.append(draft,form,footer);
  editor.replaceChildren(introBar,tabs,clip,dock);
  introBar.append(toolbar);
  if(o.shared)clip.insertAdjacentHTML("afterbegin",'<p class="mediaNotice">Bạn được mời cùng sửa. Chủ thiệp quản lý đường dẫn và tài khoản nhận quà.</p>');
  const closeChecks=editorChecklist(editor,form,o,schedule,reveal);
  function select(key){
    if(!pages.has(key))return;
    closeChecks();
    if(crop.childElementCount&&!pages.get(key).section.contains(crop)){
      crop.scrollIntoView({block:"center"});
      return toast("Dùng ảnh hoặc hủy chỉnh ảnh trước khi chuyển mục.");
    }
    for(const [id,{section,button}] of pages){
      button.setAttribute("aria-pressed",String(id===key));
      section.hidden=id!==key;
    }
    if(key!=="music"){
      controls.music.onchange();
      form.querySelectorAll("audio,video").forEach(el=>el.pause());
    }
    footer.hidden=key!=="share";
    clip.scrollTop=0;
  }
  function reveal(input){
    const page=input?.closest(".editPage");
    if(!page)return;
    closeChecks();
    if(page.hidden)select(page.id.slice(5));
    if(page.hidden)return;
    const fold=input.closest("details");if(fold)fold.open=true;
    input.focus({preventScroll:true});
    input.scrollIntoView({block:"center",inline:"nearest"});
  }
  form.addEventListener("invalid",event=>{
    if(form.querySelector(":invalid")===event.target)reveal(event.target);
  },true);
  select("info");
  return reveal;
}

// Bind shortcuts only inside the buyer's same-origin preview. The public invitation
// has no editing hooks and keeps its own navigation, photo viewer and guest form.
function previewEditing(host,display,form,album,reveal,showEditor){
  const toggle=host.querySelector("#pickEdit");
  const hint=host.querySelector(".studioCaption");
  const normal=hint.textContent;
  let enabled=false;
  function activate(doc){
    if(!doc||doc.readyState==="loading"||!doc.body)return;
    if(doc.getElementById("editMarks")){
      doc.documentElement.classList.toggle("pickFields",enabled);
      return;
    }
    if(!enabled)return;
    const marks=doc.createElement("style");
    marks.id="editMarks";
    marks.textContent=`
      .pickFields [data-edit-mark]{
        cursor:pointer!important;pointer-events:auto!important;border-radius:5px;
        outline:1.5px dashed #91314a!important;outline-offset:3px;
        box-shadow:0 0 0 5px #fff9edbf!important;
      }
      .pickFields [data-edit-mark]:hover{outline-style:solid!important;background-color:#f6d89c55}
      .pickFields .imprint [data-edit-mark]{position:relative;z-index:3}
      .pickFields .folioLive .miniPicture[data-edit-mark]::after{
        content:"";position:absolute;inset:4px;z-index:6;border:1.5px dashed #91314a;border-radius:inherit;
        pointer-events:none;box-shadow:0 0 0 1px #fff9edcc;
      }
    `;
    doc.head.append(marks);
    const inputs=new Map();
    const field=(selector,get)=>{
      doc.querySelectorAll(selector).forEach((node,i)=>{
        const input=typeof get==="function"?get(node,i):form.elements.namedItem(get);
        if(input){
          node.setAttribute("data-edit-mark","");
          inputs.set(node,input);
        }
      });
    };
    const photo=key=>key&&form.querySelector('[data-drop="'+key+'"] .assetPick');
    field('.folioLive .folioName,[data-field="hero.coupleNames"],.person-name,.eventFrame h1',"names");
    field('.folioLive time,.hero-summary,.event-time,.eventFrame>p,.when strong,[data-field="envelope.dateText"]',"date");
    field('.event-location,.when>p',"venue");
    field('.dateHour',()=>form.querySelector("#editClock"));
    field('.letter-body,.eventLetter>p:first-of-type',"customNote");
    field('.eventLetter a[href^="tel:"]',"contactPhone");
    field('.event-card h3,.atelierFront .folioLabel',"occasion");
    field('.timeline-content>p',(_,i)=>form.elements["story"+(i+1)]);
    field('.folioLive .miniPicture,#coverPhoto,#heroPhoto:not(:disabled)',()=>photo("cover"));
    for(const side of ["bride","groom"]){
      field("#"+side+"Photo",()=>photo(side));
      field("#"+side+"Stk",side+"Account");
    }
    field('[data-gallery-idx],[data-pic]',node=>photo(album[Number(node.dataset.galleryIdx??node.dataset.pic)]));
    doc.documentElement.classList.add("pickFields");
    doc.addEventListener("click",event=>{
      if(!enabled)return;
      const input=inputs.get(event.target.closest("[data-edit-mark]"));
      if(!input?.isConnected)return;
      event.preventDefault();event.stopImmediatePropagation();
      if(host.classList.contains("reviewMode"))showEditor();
      reveal(input);
    },true);
  }
  display.addEventListener("load",event=>{
    if(event.target===display.firstElementChild)activate(event.target.contentDocument);
  },true);
  function setPicking(value){
    enabled=value;
    toggle.setAttribute("aria-pressed",String(value));
    hint.textContent=enabled?"Chạm vào vùng viền nét đứt để sửa nội dung":normal;
    activate(display.firstElementChild?.contentDocument);
  }
  toggle.onclick=()=>setPicking(!enabled);
  return setPicking;
}

function editorToolbar(form,o,read,album,files,update,schedule){
  const design=templates[o.template-1],tier=Folio.packageFor(o.package_price);
  const panel=byId("panel"),host=document.createElement("div"),editor=document.createElement("section");
  host.className="studioGrid";editor.className="studioEditor";
  while(panel.firstChild)editor.append(panel.firstChild);
  host.append(editor);panel.append(host);
  host.insertAdjacentHTML("beforeend",`<aside class="studioMonitor">
    <div class="previewNav"><button type="button" id="resumeEdit">← Sửa tiếp</button>
    <div class="studioViewportTabs"><button data-width="390" aria-pressed="true">iPhone</button><button data-width="360">Android</button><button data-width="1280">Máy tính</button></div>
    <select id="reviewSection" aria-label="Xem phần nào trên thiệp"></select>
    <button type="button" id="pickEdit" aria-pressed="false" title="Chọn nội dung trên thiệp để chỉnh sửa"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 20h4L21 7l-4-4L4 16zM14 6l4 4"/></svg>Chạm sửa</button></div>
    <div class="studioViewportStage"><div id="liveFrame"></div></div>
    <div class="studioCaption">Xem thử riêng tư · Tắt âm khi chỉnh sửa</div></aside>`);
  const control=(name,label,level,options)=>tier.level>=level?
    `<label class="field">${label}<select name="${name}"><option value="">Theo mẫu</option>${Object.entries(options).map(([v,t])=>`<option value="${v}">${t}</option>`).join("")}</select></label>`:
    `<span class="studioLocked">${label} · từ ${money(Folio.packages[level][0])}</span>`;
  const flows={"photo-first":"Album trước lời mời",...(design.kind==="wedding"?{"event-first":"Lịch lễ trước","story-lead":"Chuyện tình trước","modern-mix":"Đan xen",classic:"Truyền thống"}:{})};
  byId("songs").insertAdjacentHTML("beforebegin",`<fieldset class="studioStyle"><legend>Phong cách</legend>
    ${control("palette","Bảng màu",1,{rose:"Hồng trà",jade:"Ngọc bích",iris:"Diên vĩ",honey:"Mật ong",sea:"Biển lam"})}
    ${control("font","Kiểu chữ",2,{calligraphy:"Thư pháp",editorial:"Thanh lịch",magazine:"Tạp chí","clean-modern":"Hiện đại","classic-serif":"Cổ điển"})}
    ${control("flow","Thứ tự các phần",3,flows)}
    <p>Chọn “Tắt hiệu ứng” cho không gian hoặc “Ảnh tĩnh” cho chuyển động ảnh.</p></fieldset>`);
  for(const key of ["palette","font","flow"])if(form.elements[key])form.elements[key].value=o.extra[key]||"";
  if(o.shared){
    form.querySelector(".shortAddress").remove();
    form.elements.published.closest("label").remove();
    form.querySelectorAll("input").forEach(el=>{if(/^(groom|bride)(Bank|Account|Owner)$/.test(el.name))el.closest("label")?.remove()});
  }
  editor.insertAdjacentHTML("afterbegin",`<div class="editorToolbar"><button id="undoChange" aria-label="Hoàn tác" title="Hoàn tác">↶<span> Hoàn tác</span></button><button id="redoChange" aria-label="Làm lại" title="Làm lại">↷<span> Làm lại</span></button>
    <small id="draftState" role="status">Đã mở bản lưu</small></div><div id="restoreDraft"></div>`);
  const footer=document.createElement("div");footer.className="studioMore";
  const reveal=arrangeEditor(editor,form,o,design,tier,footer,schedule);
  const status=byId("draftState"),display=byId("liveFrame"),stage=display.parentElement;
  let width=390,timer,drawTimer,queue=Promise.resolve(),dirty=false,stop=false;
  const sectionPicker=host.querySelector("#reviewSection");
  const wedding=design.kind==="wedding";
  const targets={cover:"Bìa thiệp",hero:"Trang đầu",letter:"Lời mời",
    ...(wedding?{events:"Lịch lễ",story:"Chuyện tình",contact:"Liên hệ"}:{}),
    gallery:"Album ảnh",film:"Video",reply:"Xác nhận",...(wedding&&!o.shared?{gifts:"Quà mừng"}:{})};
  function reviewOptions(preferred=sectionPicker.value){
    const choices=Object.entries(targets).filter(([key])=>{
      if(key==="gallery")return album.length>0;
      if(key==="film")return o.slots.includes("film");
      return true;
    });
    sectionPicker.replaceChildren(...choices.map(([key,label])=>new Option(label,key)));
    sectionPicker.value=choices.some(([key])=>key===preferred)?preferred:"cover";
  }
  reviewOptions();
  function followEdit(e){
    const field=e.target.name||"";
    let target=sectionPicker.value;
    if(e.type==="assetChange"){
      const slot=e.detail?.slot||"";
      if(slot.endsWith("QR"))target="gifts";
      else if(slot==="film")target="film";
      else if(slot==="cover"||slot==="music")target="cover";
      else if(slot==="bride"||slot==="groom")target="letter";
      else target="gallery";
    }else if(/^(groom|bride)(Account|Owner|Bank)$/.test(field))target="gifts";
    else if(/^(customNote|groomParents|brideParents)$/.test(field))target="letter";
    else if(/^story[1-4]$/.test(field)){
      target="story";
      o.reviewPage=Number(field.slice(-1))-1;
    }
    else if(field==="contactPhone")target=wedding?"contact":"letter";
    else if(field==="venue"||e.target===schedule.clock)target=wedding?"events":"letter";
    else if(["names","date","occasion","mode","opening","intro","music","effect","photoFx","tone"].includes(field))target="cover";
    else if(["palette","flow","font"].includes(field))target="hero";
    if(target!==sectionPicker.value||e.type==="assetChange")reviewOptions(target);
  }
  sectionPicker.onchange=()=>{
    clearTimeout(drawTimer);
    if(host.classList.contains("reviewMode"))renderReview();
    else paint();
  };
  function renderReview(){
    display.innerHTML=weddingFrame(design,{...o,...read()},"review",sectionPicker.value);
  }
  const setPicking=previewEditing(host,display,form,album,reveal,showEditor);
  function showEditor(){
    setPicking(false);
    host.classList.remove("reviewMode");
    display.replaceChildren();
    resize();
    byId("tryCard").focus({preventScroll:true});
  }
  function preview(){
    setPicking(false);
    form.elements.music.onchange();
    byId("toast").hidden=true;
    clearTimeout(drawTimer);
    form.querySelectorAll("audio,video").forEach(el=>el.pause());
    host.classList.add("reviewMode");
    display.removeAttribute("style");
    renderReview();
    byId("resumeEdit").focus({preventScroll:true});
  }
  byId("resumeEdit").onclick=showEditor;
  function exitPreview(e){
    if(!host.classList.contains("reviewMode"))return;
    e.preventDefault();showEditor();
  }
  dialog.addEventListener("cancel",exitPreview);
  function resize(){
    if(host.classList.contains("reviewMode"))return;
    if(stage.clientWidth&&!display.childElementCount&&form.isConnected)paint();
    const h=width>800?800:width===390?844:800;
    const scale=Math.min(stage.clientWidth/width,stage.clientHeight/h,1);
    display.style.cssText="width:"+width+"px;height:"+h+"px;transform:translate(-50%,-50%) scale("+scale+")";
  }
  const observer=new ResizeObserver(resize);
  observer.observe(stage);
  function paint(){
    if(!form.isConnected||!dialog.open||!stage.clientWidth||host.classList.contains("reviewMode"))return;
    const current=read();
    display.innerHTML=weddingFrame(design,{...o,...current,extra:{...current.extra,music:"off"}},"review",sectionPicker.value);
    resize();
  }
  host.querySelectorAll("[data-width]").forEach(b=>b.onclick=()=>{
    width=Number(b.dataset.width);
    host.querySelectorAll("[data-width]").forEach(x=>x.setAttribute("aria-pressed",b===x));
    resize();
  });
  const snapshot=()=>JSON.stringify(read());
  const steps=[snapshot()];
  let cursor=0;
  const prev=byId("undoChange"),next=byId("redoChange");
  function buttons(){prev.disabled=cursor===0;next.disabled=cursor===steps.length-1}
  // Uploads and draft writes use the same order version. Queue uploads behind the
  // last draft and wait for the whole batch before writing another snapshot.
  let transferring=false;
  async function mediaChange(task){
    if(transferring)throw Error("Vui lòng chờ tải tệp xong.");
    const pending=save();
    transferring=true;
    try{await pending;if(form.isConnected)await task()}
    finally{
      transferring=false;
      if(dirty&&!stop){clearTimeout(timer);timer=setTimeout(save,350)}
    }
  }
  function save(){
    if(!dirty||stop||transferring)return queue;
    const data=read();dirty=false;
    status.textContent="Đang lưu nháp…";
    queue=queue.then(()=>request("work/draft/"+o.token,data)).then(()=>{
      if(!dirty)status.textContent="Đã lưu nháp riêng";
    }).catch(err=>{dirty=true;status.textContent=err.status===409?"Có bản mới · Mở lại đơn":"Chưa lưu được nháp";});
    return queue;
  }
  function changed(record=true){
    if(stop)return;
    const value=snapshot();
    if(record&&value===steps[cursor])return;
    if(record){
      steps.splice(cursor+1);steps.push(value);
      if(steps.length>60)steps.shift();
      cursor=steps.length-1;
    }
    buttons();dirty=true;status.textContent="Đang chỉnh sửa…";
    clearTimeout(timer);timer=setTimeout(save,1200);
    clearTimeout(drawTimer);drawTimer=setTimeout(paint,550);
  }
  function apply(data,record=true){
    for(const [key,value] of Object.entries({...data.extra,names:data.names,date:data.date,venue:data.venue,slug:data.slug})){
      const field=form.elements.namedItem(key);
      if(!field||value==null||field.type==="file")continue;
      if(field===form.elements.venue){schedule.load(value);continue}
      if(field.tagName==="SELECT"&&![...field.options].some(op=>op.value===value))continue;
      field.value=value;
    }
    for(const k of ["published","shareCover"])if(k in data&&form.elements[k])form.elements[k].checked=Boolean(data[k]);
    const desired=(data.extra.album||"").split(",");
    album.splice(0,album.length,...new Set([...desired,...album].filter(s=>album.includes(s))));
    form.elements.music.onchange();
    form.elements.slug?.oninput();
    files();form.dispatchEvent(new Event("photochange"));changed(record);
  }
  function restore(data){
    const complete={...data,extra:{...data.extra}};
    for(const k of Object.keys(read().extra)){
      if(!(k in complete.extra))complete.extra[k]=form.elements[k]?.options?.[0]?.value||"";
    }
    apply(complete);
    toast("Đã nạp vào trình sửa. Nhấn Lưu thiệp để áp dụng.");
  }
  prev.onclick=()=>{if(cursor>0)apply(JSON.parse(steps[--cursor]),false)};
  next.onclick=()=>{if(cursor+1<steps.length)apply(JSON.parse(steps[++cursor]),false)};
  for(const type of ["input","change","assetChange"])form.addEventListener(type,e=>{
    if(e.target.type==="file"||e.target.type==="range")return;
    followEdit(e);
    changed();
  });
  function dispose(){
    if(!stop)save();
    stop=true;clearTimeout(timer);clearTimeout(drawTimer);observer.disconnect();watch.disconnect();
    dialog.removeEventListener("cancel",exitPreview);
    dialog.removeEventListener("close",dispose);window.removeEventListener("pagehide",save);
  }
  const watch=new MutationObserver(()=>{if(!form.isConnected)dispose()});
  watch.observe(panel,{childList:true});dialog.addEventListener("close",dispose);window.addEventListener("pagehide",save);
  buttons();paint();
  async function refresh(){
    const w=await request("work/studio/"+o.token);
    if(!form.isConnected)return;
    const draft=byId("restoreDraft");
    if(w.draft&&!dirty&&cursor===0&&w.draft.body.version<=o.version){
      draft.innerHTML=`<div class="draftPrompt">Nháp riêng · ${until(w.draft.saved)} ${w.draft.body.version!==o.version?"· Bản chính đã thay đổi":""}
        <button id="loadDraft">Mở nháp</button><button id="dropDraft">Bỏ nháp</button></div>`;
      byId("loadDraft").onclick=()=>{restore(w.draft.body);draft.replaceChildren()};
      byId("dropDraft").onclick=async()=>{try{await request("work/draft/"+o.token,{discard:true});draft.replaceChildren()}catch(err){toast(err.message)}};
    }
    if(o.shared)return;
    footer.innerHTML=`<details><summary>Đổi mẫu hoặc nhân bản</summary>
      <p>Giữ tên, ngày, địa điểm và lời mời trong đơn mới. Ảnh, tệp, khách mời và quyền sử dụng thuộc đơn cũ. Mỗi mẫu tính theo giá riêng.</p>
      <select id="copyDesign" aria-label="Mẫu cho đơn mới">${templates.filter(t=>t.kind===design.kind).map(t=>`<option value="${t.id}" ${t===design?"selected":""}>${escapeText(t.name)} · ${money(t.price)}</option>`).join("")}</select>
      <button class="outlineBtn" id="copyOrder">Soạn đơn mới</button></details>
      <details><summary>Người cùng chỉnh sửa</summary><p>Người này có thể xem, thay ảnh và sửa nội dung đang chia sẻ. Dùng email đã đăng nhập cửa hàng.</p>
      <input id="editEmail" aria-label="Email người cùng sửa" type="email" value="${escapeText(w.editor)}" placeholder="Email người cùng sửa">
      <button class="outlineBtn" data-editor="add">Cấp quyền</button>${w.editor?'<button class="textBtn" data-editor="remove">Thu hồi</button>':""}</details>
      <details><summary>Lịch sử nội dung · ${w.history.length}</summary><p>Giữ 12 phiên bản chữ, thứ tự và phong cách gần nhất.</p>
      ${w.history.map((h,i)=>`<div class="memberDevice">${until(h.saved)} · ${escapeText(h.body.names)} <button class="textBtn" data-history="${i}">Nạp lại</button></div>`).join("")}</details>
      <details><summary>Thùng rác · ${w.trash.length}</summary><p>Tệp đã xóa được giữ 30 ngày và vẫn tính vào dung lượng. Khi thay tệp trực tiếp, tệp cũ không vào thùng rác.</p>
      ${w.trash.map(x=>`<div class="memberDevice">${escapeText(x.slot)} · ${sizeMB(x.size)} · đến ${until(x.until_ts)}
      <button class="textBtn" data-restore="${x.id}">Khôi phục</button><button class="textBtn" data-purge="${x.id}">Xóa hẳn</button></div>`).join("")}</details>`;
    byId("copyOrder").onclick=async()=>{
      const d=read(),target=templates[Number(byId("copyDesign").value)-1];
      await save();
      chosen=target;setTryPhoto("");
      if(localMusicUrl){URL.revokeObjectURL(localMusicUrl);localMusicUrl=""}
      const extra={};
      for(const k of ["occasion","language","mode","customNote","contactPhone","groomParents","brideParents","story1","story2","story3","story4"])if(d.extra[k])extra[k]=d.extra[k];
      details={names:d.names,date:d.date,venue:d.venue,extra};
      customize();
    };
    footer.onclick=async e=>{
      const {editor,history,restore:id,purge}=e.target.dataset;
      try{
        if(editor){
          const email=editor==="add"?byId("editEmail").value.trim():"";
          if(editor==="add"&&!email)return toast("Nhập email trước khi mời.");
          await request("work/editor/"+o.token,{email});
          toast(email?"Đã cấp quyền cùng sửa.":"Đã thu hồi quyền.");await refresh();
        }else if(history)restore(w.history[history].body);
        else if(id||purge){
          if(purge&&!confirm("Xóa vĩnh viễn tệp này?"))return;
          await mediaChange(async()=>{
            const result=await request("work/"+(id?"restore/":"purge/")+o.token,{id:Number(id||purge),version:o.version});
            if(id){o.version=result.version;update(result.slot,false)}
          });
          await refresh();
        }
      }catch(err){toast(err.message)}
    };
  }
  refresh().catch(err=>toast(err.message));
  return {save,refresh,reveal,preview,mediaChange,async commit(){
    stop=true;clearTimeout(timer);await queue;
    try{await request("edit/"+o.token,read())}catch(err){stop=false;dirty=true;throw err}
  }};
}
