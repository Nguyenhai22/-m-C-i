// Product numbers are permanent. One recipe drives the catalog, the editor and the guest view.
window.Folio=(()=>{
  const formats=["arch","minimal","medallion","champagne","poster","split","magazine","heirloom","polaroid","duotone","press","orbit","instant","silk","garden","cinema"];
  // Lettering / foil / paper / outer silk
  const dyes=[
    ["#862e45","#be8853","#fbe1de","#e8b5b2"],
    ["#175660","#b58a4f","#d6f1ec","#80b9b6"],
    ["#5b3876","#b18954","#f0ddfa","#ccaddd"],
    ["#803814","#b9773d","#ffe6bc","#f3b782"],
    ["#224e83","#a98149","#dcecfb","#94b8df"],
    ["#3d592e","#ad813d","#e6f0c9","#a6c58e"],
    ["#922335","#c38a46","#ffded0","#d58c7c"],
    ["#654476","#ae7b58","#f4e0f0","#dfa9ce"],
    ["#135745","#b18b47","#d9efdc","#93c2aa"],
    ["#844524","#be8b52","#ffedc9","#efc68d"],
    ["#813457","#ac7555","#fbdeeb","#e5a0bf"],
    ["#354785","#b18a4a","#e2e5ff","#aeb5ee"],
    ["#196369","#bd9655","#ccebee","#6fb6c2"],
    ["#77393d","#ae7a44","#f8dbc3","#dfa885"],
    ["#4b4b83","#ad8b53","#ede1fe","#b6a3d7"],
    ["#7c2739","#bf8b4c","#fce6d5","#e2a692"]
  ];
  const hues=["rose","blue","purple","gold","blue","green","red","rose","green","gold","rose","blue","blue","gold","purple","red"];
  const photos=["hanoi-9","hanoi-0","hanoi-3","hanoi-1"];
  const ornaments=["lily","sun","fan","sprig","knot","shell","star","lotus"];
  const cut=["arches","emboss","facets","dawn","lace","ripple","weave","pearl","wave","lattice"];
  const occasions=[101,131,151,171,186,201];
  const designs=[
    [5,2,0,3,9,8,1,4,6,7,11,12,14,10,15],
    [11,2,0,9,14,12,8,3,6,7,5,1,4,15,10],
    [13,5,3,6,1,0,10,15,9,2,4,7,11,8,14],
    [10,6,8,15,1,3,11,5,4,9,2,7,12,0,14],
    [15,11,13,6,2,5,9,10,1,0,8,4,14,3,7],
    [7,14,8,3,11,13,0,9,5,6,2,4,1,10,15]
  ];
  // Collection name, ink family, backdrop, motion theme and three matched cuts.
  const atelier=[
    ["Hỷ Sự",6,4,"doors",[13,7,2],["Phượng đôi","Chỉ đỏ","Vàng son"]],
    ["Đông Dương",8,3,"envelope",[0,9,5],["Hiên ngọc","Hồ sen","Nếp nhà"]],
    ["Royal Garden",5,2,"doors",[14,3,0],["Vườn hoàng gia","Đài phun nước","Lối hồng"]],
    ["Tuscan Romance",3,1,"curtain",[5,4,8],["Dưới nắng Ý","Chiều Toscana","Miền nắng"]],
    ["Sakura",10,0,"fan",[2,14,12],["Mùa anh đào","Cầu son","Hẹn tháng tư"]],
    ["Hội An",15,3,"envelope",[15,0,13],["Đêm phố Hội","Bến Hoài","Hoa đăng"]],
    ["Ocean Love",12,1,"ribbon",[9,11,1],["Lời của biển","Bờ cát","Mùa sóng"]],
    ["Lavender",2,2,"bloom",[8,5,3],["Sắc Provence","Đồi tím","Hương chiều"]],
    ["Cổ Tích",14,0,"book",[11,2,7],["Lâu đài mây","Ánh sao","Trang sách"]],
    ["Luxury Editorial",13,4,"book",[10,6,4],["Nàng thơ","Khung lụa","Tình ca"]]
  ];
  function plan(id){
    if(id>=251&&id<=280){
      const c=Math.floor((id-251)/3),n=(id-251)%3;
      const [collection,palette,scene,opening,cuts,titles]=atelier[c];
      const form=cuts[n], base=plan(1+c*10+n);
      const secondCut=["bloom","book","curtain","envelope","doors","fold","book","curtain","envelope","doors"];
      const portraitCut=["seal","fan","trellis","book","bloom","lantern","curtain","ribbon","blinds","contact"];
      const dye=({
        259:["#284334","#b9995c","#f5ead1","#9aa98b"],
        280:["#742837","#bb8f51","#fae6db","#d79e99"],
        256:["#15463b","#af844c","#e1eedc","#91b6a0"]
      })[id]||dyes[palette];
      const painted=n!==2;
      const print=20+(n===1?[10,11,12,3,4,14,6,7,15,13][c]:c);
      return {...base,id,collection,scene,photo:["vow-4","hanoi-6","hanoi-5","vow-1","hanoi-4","vow-3","vow-2","hanoi-2","vow-8","hanoi-7"][c],chapter:n,opening:[opening,secondCut[c],portraitCut[c]][n],
        title:titles[n],form:formats[form],dye,ink:dye[0],metal:dye[1],paper:dye[2],silk:dye[3],
        hue:hues[palette],printedScene:c,print,painted,media:painted?"art":"photo",
        font:["roman","italic","quill","modern"][(c+n)%4],sequence:(c+n)%6};
    }
    const wedding=id<=100||id>220;
    const series=id>220;
    const kind=wedding?-1:occasions.filter(start=>id>=start).length-1;
    const i=series?id-221:wedding?id-1:id-occasions[kind];
    const chapter=Math.floor(i/(series?6:wedding?10:15));
    const form=series?10+i%6:wedding?(i*7+chapter*3)%10:designs[kind][i%15];
    const palette=series?([8,4,0,6,5,7][i%6]+chapter*3)%16:(form*7+chapter*5+(kind+1)*3+2)%16;
    const dye=dyes[palette];
    const shade=["Đào","Biển","Tím","Mật","Lam","Lá","Son","Hồng","Ngọc","Mơ","Hồng","Lam","Biển","Đào","Tím","Son"][palette];
    const image=wedding?(series?([0,1,2,3,0,1][i%6]+chapter)%4:(form+chapter)%4):-1;
    let print=wedding?(chapter+form)%4:((i%15+chapter)%3===0?-1:4+kind*2+((i%15+chapter)%3-1));
    if(kind===4&&print<0)print=12;
    // Alternate photography, painted landscapes and silk panels within each run.
    const painted=wedding && (series ? chapter>0&&(chapter+form)%2===0 : (form*3+chapter)%5<2 && i!==0);
    if(painted)print=[0,1,2,3,14,15,16,17,18,19][(chapter*3+form*7)%10];
    const stamp=ornaments[(form+chapter*3+kind+1)%8];
    const trim=cut[(chapter+form*3+kind+1)%10];
    const hue=hues[palette];
    const media=wedding&&!painted?"photo":"art";
    return {id,wedding,kind,shade,painted,hue,media,form:formats[form],chapter,trim,stamp,dye,print,photo:photos[image],
      ink:dye[0],metal:dye[1],paper:dye[2],silk:dye[3],
      font:["quill","roman","italic","modern"][(form+chapter+kind+1)%4],
      sequence:(form+chapter*3+kind+1)%6};
  }
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  function silk(n){
    const x=(n%4)*100/3,y=Math.floor(n/4)*100/3;
    return '<span class="eventPainting silkPrint" aria-hidden="true" style="--paintX:'+x+'%;--paintY:'+y+'%"></span>';
  }
  function painting(p){
    if(p.print===29)return '<span class="eventPainting fashionPortrait" aria-hidden="true"></span>';
    if(p.print>=20)return silk(p.print-20).replace("silkPrint","atelierPrint");
    if(p.print>=16)return '<span class="eventPainting gardenPrint" aria-hidden="true" style="--paintX:'+(p.print%2*100)+'%;--paintY:'+(p.print>17?100:0)+'%"></span>';
    return p.print>=0?silk(p.print):'<span class="eventPainting" aria-hidden="true" style="--paintX:'+p.kind%3*50+'%;--paintY:'+Math.floor(p.kind/3)*100+'%"></span>';
  }
  function storyArt(p){
    const alt=[4+p.kind*2,5+p.kind*2,p.kind===4?2:-1];
    const ids=[p.print,...alt.filter(id=>id!==p.print)];
    return ids.map(print=>{
      const holder=document.createElement("template");
      holder.innerHTML=painting({...p,print});
      return holder.content.firstElementChild;
    });
  }
  function vars(p){
    return "--pen:"+p.ink+";--plate:"+p.metal+";--vellum:"+p.paper+";--silk:"+p.silk;
  }
  const motifs={
    lily:'<path d="M32 54Q8 24 32 4Q56 24 32 54ZM32 54Q2 53 3 17Q30 26 32 54ZM32 54Q62 53 61 17Q34 26 32 54ZM32 21V58"/>',
    sun:'<circle cx="32" cy="32" r="15"/>'+Array.from({length:20},(_,i)=>'<path transform="rotate('+18*i+' 32 32)" d="M32 12V'+(i%2?5:1)+'"/>').join(""),
    fan:'<path d="M32 57L2 28Q32-9 62 28L32 57ZM32 57L10 20M32 57L21 13M32 57V10M32 57L43 13M32 57L54 20M10 35Q32 9 54 35"/>',
    sprig:'<path d="M9 58Q37 37 48 10M21 47Q4 40 12 20Q26 29 21 47ZM24 44Q45 34 54 46Q36 56 24 44ZM34 34Q19 17 29 5Q41 17 34 34ZM39 28Q53 13 61 24Q52 34 39 28ZM42 21Q41 7 56 4Q57 17 42 21Z"/>',
    knot:'<path d="M32 6Q55 22 32 32Q9 42 32 58Q55 42 32 32Q9 22 32 6ZM6 32Q22 55 32 32Q42 9 58 32Q42 55 32 32Q22 9 6 32ZM32 14L50 32 32 50 14 32Z"/>',
    shell:'<path d="M30 55L5 34Q-1 15 14 17Q16 3 26 10Q32 0 38 10Q48 3 50 17Q65 15 59 34L34 55ZM14 17L32 55 50 17M26 10L32 55 38 10M23 58H41"/>',
    star:'<path d="M32 2Q35 29 61 32Q35 35 32 62Q29 35 3 32Q29 29 32 2ZM11 11L23 23M53 11L41 23M53 53L41 41M11 53L23 41"/><circle cx="32" cy="32" r="19"/>',
    lotus:'<path d="M32 52Q9 30 32 4Q55 30 32 52ZM32 52Q8 43 9 15Q30 24 32 52ZM32 52Q56 43 55 15Q34 24 32 52ZM32 52Q12 58 2 33Q16 34 32 52ZM32 52Q52 58 62 33Q48 34 32 52ZM11 57H53"/>'
  };
  function insignia(p){
    return '<svg class="insignia" viewBox="0 0 64 64" aria-hidden="true" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.55" fill="none">'+motifs[p.stamp]+'</svg>';
  }
  const finishes = {
    ink:      [99000, "Nét mực trên giấy", "Ink on paper"],
    inlay:    [149000, "Góc giấy phối hai màu", "Two-tone folded corners"],
    embossed: [199000, "Ấn nổi ánh kim", "Embossed foil seal"],
    mounted:  [249000, "Khung giấy xếp lớp", "Layered paper mount"],
    theatre:  [299000, "Khung họa tiết mở hai lớp", "Two-layer ornamental frame"],
    portrait: [349000, "Bìa ảnh và album lật tay", "Portrait cover and flip album"],
    garden:   [399000, "Vòm lá vàng và album vườn", "Gilded arch and garden album"],
    editorial:[399000, "Khung lấy nét và album ảnh đôi", "Focus frame and photo spreads"]
  };
  const surfaceByForm = {
    arch:"ink", minimal:"ink", poster:"ink", split:"inlay", duotone:"inlay", medallion:"inlay",
    champagne:"embossed", magazine:"embossed", heirloom:"embossed", polaroid:"mounted",
    press:"mounted", orbit:"mounted", instant:"theatre", silk:"theatre", garden:"theatre", cinema:"theatre"
  };
  // Each threshold includes the capabilities of the previous one.
  const packages=[
    [99000,4,"Tinh khôi","Essential","Nét mực thanh mảnh, nhạc có sẵn","Fine lettering and built-in music","ink"],
    [149000,8,"Thanh nhã","Grace","Góc giấy phối màu, tải nhạc MP3 riêng","Two-tone corners and your MP3","inlay"],
    [199000,12,"Ánh kim","Gilded","Ấn nổi ánh kim, video MP4 tối đa 40 MB","Foil seal and MP4 up to 40 MB","embossed"],
    [249000,16,"Điện ảnh","Cinema","Khung xếp lớp, tùy chọn phim mở đầu","Layered frame and optional film intro","mounted"],
    [299000,20,"Dạ tiệc","Gala","Sân khấu hai lớp, album kể chuyện theo chương","Layered stage and story chapters","theatre"],
    [349000,24,"Chân dung","Portrait","Bìa chân dung, album lật tay và ảnh kết thiệp","Portrait cover, flip album and closing portrait","portrait"],
    [399000,24,"Dấu ấn","Signature","Vòm lá vàng hoặc album ảnh đôi, khung cảnh riêng","Gilded arch or paired spreads and signature scenes","editorial"]
  ];
  function packageFor(price){
    const en=document.documentElement.lang==="en";
    const legacy=price===null;
    const level=legacy?6:packages.reduce((n,[base],i)=>Number(price)>=base?i:n,0);
    const [base,photos,vi,name,detail,description,surface]=packages[level];
    return {level,base,photos,surface,legacy,
      name:legacy?(en?"Original plan":"Gói cũ"):(en?name:vi),
      detail:legacy?(en?"Previous benefits retained":"Giữ nguyên quyền lợi đã mua"):(en?description:detail),
      mp3:level>=1,video:level>=2,intro:level>=3,chapters:level>=4,album:level>=5,signature:level===6};
  }
  function finish(p){
    let surface=surfaceByForm[p.form];
    if(p.collection)surface=p.chapter===2?"portrait":"theatre";
    if(p.id===259)surface="garden";
    if(p.id===280)surface="editorial";
    if(p.offer!=null){
      const tier=packageFor(p.offer);
      if(tier.base!==finishes[surface][0]){
        surface=tier.signature && ["arch","garden","medallion"].includes(p.form)?"garden":tier.surface;
      }
    }
    const [price,vi,en]=finishes[surface];
    return {surface,price,label:document.documentElement.lang==="en"?en:vi};
  }
  const openingNames={
    envelope:["Phong bì sáp","Wax envelope"],curtain:["Rèm lụa đôi","Silk curtains"],
    doors:["Cánh cửa vòm","Arched doors"],fold:["Thư gấp 3 cánh","Folded letter"],
    bloom:["Hoa nở tâm","Flower bloom"],camera:["Ảnh lấy liền","Instant print"],
    book:["Lật trang","Page turn"],slip:["Rút bưu thiếp","Postcard sleeve"],
    ribbon:["Tháo dải lụa","Silk ribbon"],seal:["Bóc ấn nổi","Embossed seal"],
    blinds:["Lật từng nan ảnh","Picture blinds"],fan:["Xòe quạt giấy","Paper fan"],
    lantern:["Thắp đèn hoa đăng","Floating lanterns"],trellis:["Mở cổng hoa","Garden gate"],
    contact:["Tráng dải ảnh","Film contact sheet"],
    gate:["Cổng sắt dinh thự","Estate iron gate"],veil:["Vén mạng voan lụa","Silk veil reveal"],
    foil:["Ánh kim dập nổi","Foil shimmer"]
  };
  const byFormat={
    arch:["envelope","slip"],minimal:["foil","fold"],poster:["slip","envelope"],
    split:["ribbon","doors"],duotone:["fold","ribbon"],medallion:["bloom","ribbon"],
    champagne:["veil","curtain"],magazine:["book","blinds"],heirloom:["seal","gate"],
    polaroid:["camera","blinds"],press:["book","fold"],orbit:["fan","blinds"],
    instant:["camera","blinds"],silk:["fan","ribbon"],garden:["bloom","curtain"],cinema:["blinds","curtain"]
  };
  function openingFor(p){
    if(p.collection)return p.opening;
    const choices=byFormat[p.form];
    return choices[(p.chapter + Math.max(p.kind,0)) % choices.length];
  }
  function openingAction(mode){
    const actions={
      envelope:["Mở phong bì","Open envelope"],curtain:["Vén rèm lụa","Draw curtains"],
      doors:["Mở cửa vòm","Open doors"],fold:["Mở thư gấp","Unfold letter"],
      bloom:["Chạm để hoa nở","Tap to bloom"],camera:["In ảnh lấy liền","Print photo"],
      gate:["Mở cổng dinh thự","Open estate gate"],veil:["Vén mạng voan","Part silk veil"],
      foil:["Đón ánh ép kim","Reveal foil press"]
    };
    return actions[mode] || openingNames[mode];
  }
  function paperDetail(p,surface){
    switch(surface){
      case "ink": return '<span class="paperDetail inkStroke" aria-hidden="true"></span>';
      case "inlay": return '<span class="paperDetail foldedCorners" aria-hidden="true"><i></i><i></i></span>';
      case "embossed": return '<span class="paperDetail pressedSeal" aria-hidden="true">'+insignia(p)+'</span>';
      case "mounted": return '<span class="paperDetail mountCorners" aria-hidden="true"><i></i><i></i><i></i><i></i></span>';
      case "theatre": return '<span class="paperDetail ornamentalWings" aria-hidden="true"><i>'+insignia(p)+'</i><i>'+insignia(p)+'</i></span>';
      case "portrait": return '<span class="paperDetail portraitMount" aria-hidden="true"><i></i><i></i></span>';
      default: return "";
    }
  }
  function design(p,{name,title,date,photo,live=false}){
    const {surface}=finish(p);
    const titleLen=Array.from(name).length;
    const when='<time>'+esc(date)+'</time>';
    if(p.wedding&&p.form==="silk")title=document.documentElement.lang==="en"?"Double happiness":"Song hỷ";
    const image=p.wedding?'<img class="folioImg" alt="" '+(live?'':'loading="lazy" ')+'src="'+esc(photo||"../images/"+p.photo+"-small.jpg")+'">':painting(p)+(live?'<img class="partyPhoto" alt="" hidden>':"");
    const textSize=titleLen>56?"long":titleLen>28?"medium":"";
    const main='<span class="miniPicture">'+(p.painted?painting(p):"")+image+'</span>';
    const edition=p.wedding&&["polaroid","instant"].includes(p.form)?'<span class="crestScene">'+painting(p.painted?{...p,print:(p.print+1)%4}:p)+'</span>':"";
    return '<span class="folio '+(live?"folioLive":"folioMini")+(p.painted?" illustrated":"")+'" data-surface="'+surface+'" data-model="'+p.id+'" data-cutout="'+p.form+'" data-face="'+p.font+'" data-trim="'+p.trim+'" data-scale="'+textSize+'" data-flip="'+(p.chapter%2)+'" style="'+vars(p)+'">'+
      '<span class="inkBorder"></span>'+edition+main+
      paperDetail(p,surface)+
      ([256,259,280].includes(p.id)?'<span aria-hidden="true" class="coverFinish"><i></i><i></i><i></i><i></i></span>':"")+
      '<span class="imprint">'+insignia(p)+'<span class="folioLabel">'+esc(title)+'</span><b class="folioName">'+esc(name)+'</b><span class="folioLine"></span>'+(p.form==="press"?"":when)+'</span>'+(p.form==="press"?when:"")+
      '<span class="folioCorner" aria-hidden="true">'+insignia(p)+'</span></span>';
  }
  function interior(p){
    if(p.collection){
      return ["silk","jade","grove","keepsake","petal","silk","tide","petal","celestial","editorial"][p.printedScene];
    }
    const byCut={
      arch:"grove",minimal:"linen",medallion:"petal",champagne:"linen",
      poster:"editorial",split:"jade",magazine:"editorial",heirloom:"silk",
      polaroid:"keepsake",duotone:"tide",press:"editorial",orbit:"celestial",
      instant:"keepsake",silk:"silk",garden:"grove",cinema:"editorial"
    };
    return byCut[p.form];
  }
  function theme(p){
    const html=document.documentElement;
    html.dataset.interior=interior(p);
    html.dataset.surface=finish(p).surface;
    html.dataset.tier=packageFor(finish(p).price).level;
    html.dataset.cutout=p.form;
    html.dataset.procession=p.sequence;
    html.dataset.trim=p.trim;
    for(const [key,value] of Object.entries({pen:p.ink,plate:p.metal,vellum:p.paper,silk:p.silk}))html.style.setProperty("--"+key,value);
  }
  const pages=Boolean(globalThis.location?.hostname?.endsWith(".github.io"));
  return {pages,plan,design,finish,interior,packages,packageFor,openingNames,openingFor,openingAction,painting,theme,insignia,formats,storyArt,atelier};
})();
