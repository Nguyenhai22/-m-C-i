// Only publish approved reviews tied to paid orders. External links use server configuration.
if(!Folio.pages)request("public").then(({reviews,zalo,domain})=>{
  if(zalo){
    byId("zalo").href="https://zalo.me/"+zalo;
    byId("zalo").hidden=false;
    const link=byId("zalo").cloneNode(true);
    link.id="helpZalo";link.className="textBtn";
    document.querySelector(".footerInner").append(link);
  }
  if(domain){
    const link=document.createElement("link");
    link.rel="canonical";link.href="https://"+domain+"/shop/";
    document.head.append(link);
  }
  if(!reviews.length)return;
  const host=byId("testimonials");
  host.hidden=false;
  host.innerHTML=`<h2>Khách hàng chia sẻ</h2><div class="reviewGrid">${reviews.map(r=>`<article>
    <b>${"★".repeat(r.rating)}</b><p>“${escapeText(r.body)}”</p>
    <strong>${escapeText(r.author)}</strong> · ${escapeText(templates[r.template-1].name)}</article>`).join("")}</div>`;
}).catch(()=>{});
