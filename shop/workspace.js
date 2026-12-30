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
  const link=(o,sub)=>`<a href="#order=${o.token}" class="memberItem">
    <span class="memberPaper" style="background:${groundFor(templates[o.template-1])};color:${finish(templates[o.template-1])}">${makeMonogram(o.names)}</span>
    <span><small>${sampleCode(o.template)} · ${escapeText(templates[o.template-1].name)} · #${o.id}</small><strong>${escapeText(o.names)}</strong><small>${escapeText(sub)}</small></span>
    <span class="memberState" data-state="${o.status}">${stateLabels[o.status]} ↗</span></a>`;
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

function editorToolbar(form,o,read,album,files,update){
  const design=templates[o.template-1],tier=Folio.packageFor(o.package_price);
  const panel=byId("panel"),host=document.createElement("div"),editor=document.createElement("section");
  host.className="studioGrid";editor.className="studioEditor";
  while(panel.firstChild)editor.append(panel.firstChild);
  host.append(editor);panel.append(host);
  host.insertAdjacentHTML("beforeend",`<aside class="studioMonitor">
    <div class="studioViewportTabs"><button data-width="390" aria-pressed="true">iPhone</button><button data-width="360">Android</button><button data-width="1280">Máy tính</button></div>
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
    editor.insertAdjacentHTML("afterbegin","<p>Bạn đang cùng sửa nội dung. Chủ thiệp quản lý chia sẻ, mã QR và tài khoản nhận tiền.</p>");
  }
  editor.insertAdjacentHTML("afterbegin",`<div class="editorToolbar"><button id="undoChange">↶ Hoàn tác</button><button id="redoChange">↷ Làm lại</button>
    <small id="draftState" role="status">Đã mở bản lưu</small></div><div id="restoreDraft"></div>`);
  const footer=document.createElement("div");footer.className="studioMore";
  editor.append(footer);
  const status=byId("draftState"),display=byId("liveFrame"),stage=display.parentElement;
  let width=390,timer,drawTimer,queue=Promise.resolve(),dirty=false,stop=false;
  function resize(){
    if(stage.clientWidth&&!display.childElementCount&&form.isConnected)paint();
    const h=width>800?800:width===390?844:800;
    const scale=Math.min(stage.clientWidth/width,stage.clientHeight/h,1);
    display.style.cssText="width:"+width+"px;height:"+h+"px;transform:translate(-50%,-50%) scale("+scale+")";
  }
  const observer=new ResizeObserver(resize);
  observer.observe(stage);
  function paint(){
    if(!form.isConnected||!dialog.open||!stage.clientWidth)return;
    const current=read();
    display.innerHTML=weddingFrame(design,{...o,...current,extra:{...current.extra,music:"off"}},"review");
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
  function save(){
    if(!dirty||stop)return queue;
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
      if(field.tagName==="SELECT"&&![...field.options].some(op=>op.value===value))continue;
      field.value=value;
    }
    for(const k of ["published","shareCover"])if(k in data&&form.elements[k])form.elements[k].checked=Boolean(data[k]);
    const desired=(data.extra.album||"").split(",");
    album.splice(0,album.length,...new Set([...desired,...album].filter(s=>album.includes(s))));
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
    if(e.target.type!=="file"&&e.target.type!=="range")changed();
  });
  function dispose(){
    if(!stop)save();
    stop=true;clearTimeout(timer);clearTimeout(drawTimer);observer.disconnect();watch.disconnect();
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
          const result=await request("work/"+(id?"restore/":"purge/")+o.token,{id:Number(id||purge),version:o.version});
          if(id){o.version=result.version;update(result.slot,false)}
          await refresh();
        }
      }catch(err){toast(err.message)}
    };
  }
  refresh().catch(err=>toast(err.message));
  return {save,refresh,async commit(){
    stop=true;clearTimeout(timer);await queue;
    try{await request("edit/"+o.token,read())}catch(err){stop=false;dirty=true;throw err}
  }};
}
