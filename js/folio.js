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
  // Photo plates are selected by crop. Never change an owner's uploaded source.
  const coverPhotos={
    1:"hanoi-9", 3:"hanoi-4", 4:"vow-2", 5:"hanoi-2", 8:"hanoi-6", 9:"hanoi-1", 10:"hanoi-3",
    13:"wedding-1", 14:"wedding-5", 15:"hanoi-2", 18:"hanoi-4", 19:"wedding-3", 20:"hanoi-8",
    23:"hanoi-2", 24:"vow-8", 25:"hanoi-1", 28:"hanoi-6", 29:"vow-1", 30:"hanoi-0",
    33:"hanoi-5", 34:"wedding-3", 35:"hanoi-1", 38:"wedding-0", 39:"vow-3", 40:"hanoi-7",
    43:"hanoi-6", 44:"hanoi-4", 45:"wedding-4", 48:"wedding-0", 49:"hanoi-3", 50:"hanoi-8",
    53:"wedding-10", 54:"wedding-6", 55:"hanoi-0", 58:"hanoi-8", 59:"wedding-1", 60:"hanoi-1",
    63:"hanoi-7", 64:"vow-2", 65:"hanoi-5", 68:"hanoi-4", 69:"vow-2", 70:"wedding-2",
    73:"vow-3", 74:"hanoi-9", 75:"vow-8", 78:"hanoi-0", 79:"wedding-9", 80:"wedding-8",
    83:"wedding-7", 84:"hanoi-6", 85:"vow-3", 88:"hanoi-7", 89:"hanoi-3", 90:"wedding-2",
    93:"vow-1", 94:"hanoi-2", 95:"vow-2", 98:"wedding-3", 99:"wedding-4", 100:"hanoi-0",
    221:"hanoi-6", 222:"hanoi-4", 223:"hanoi-7", 224:"vow-4", 225:"hanoi-0", 226:"vow-3", 227:"hanoi-2", 229:"hanoi-5", 231:"vow-1", 234:"hanoi-2", 236:"vow-4", 238:"hanoi-9", 239:"hanoi-0", 241:"wedding-7", 243:"wedding-4", 246:"vow-8", 248:"vow-1", 250:"hanoi-3"
  };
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
  // Stable groups across price changes. The existing ten ateliers keep their names.
  const journeys=[
    ["hue","Việt Nam truyền thống","Vietnamese heritage","#fcdcb4","#952b2e","ink"],
    ["court","Hoàng gia châu Âu","European palaces","#f5d9ae","#553750","silk"],
    ["seoul","Hàn Quốc hiện đại","Modern Korea","#f6e3db","#684046","paper"],
    ["kyoto","Nhật Bản nghệ thuật","Art of Japan","#f8ded9","#883644","petals"],
    ["aegean","Địa Trung Hải","Mediterranean","#bee1eb","#15538a","wave"],
    ["dalat","Đà Lạt thơ mộng","Đà Lạt in bloom","#d6e2cf","#254f46","mist"]
  ];
  // Append only. The numeric ID is stored with orders, the printed code is public.
  const signatures=[
    ["royal","Royal Versailles",1,"arch","doors","gold","hanoi-0","62283a c39951 fcf1d6 e0c398",2,"jade","roman","Cổng hoàng cung, đèn pha lê","Palace gates and crystal lights"],
    ["eden","Eternal Garden",5,"garden","trellis","green","hanoi-5","264d3e b58a41 f6f4da a0bd92",2,"grove","quill","Vòm hồng và khu vườn trong sương","Rose arches and a misty garden"],
    ["sakura","Sakura Promise",3,"medallion","fan","rose","wedding-1","853f54 b37770 ffe6e2 f0b4c6",4,"petal","quill","Anh đào bên cầu son","Cherry blossoms by a crimson bridge"],
    ["silk","The Silk Room",2,"champagne","ribbon","gold","wedding-10","69432b b88144 fbf1db e6c4a4",9,"linen","italic","Nếp lụa và đôi nhẫn vàng","Champagne folds and wedding rings"],
    ["ocean","Ocean Vows",4,"poster","veil","blue","vow-2","154f62 ba894a e2f5f5 88c7ce",6,"tide","modern","Sóng biển và lễ đường trên cát","Moving waves and a seaside altar"],
    ["hy","Hỷ Sự Hoàng Gia",0,"silk","seal","red","vow-4","8a1729 d69a3e fff0ce f0a48c",0,"silk","roman","Phượng vàng và mái điện son","Gilded phoenix and palace roofs"],
    ["paris","Paris Romance",1,"heirloom","envelope","rose","hanoi-3","713543 b48156 fbe9dc d6a797",3,"keepsake","italic","Thư tình bên dòng Seine","Love letters on the Seine"],
    ["cloud","Cloud Nine",5,"orbit","bloom","purple","vow-8","554272 a38057 f4eefe c2b7e2",7,"celestial","modern","Bậc thang giữa tầng mây","A staircase above the clouds"],
    ["film","The Wedding Film",2,"cinema","contact","red","wedding-6","6d2834 c28d59 fde6cc df9987",9,"editorial","roman","Khung phim và ánh đèn máy chiếu","A film reel and projector light"],
    ["tale","Once Upon A Time",1,"split","book","purple","wedding-3","55356b b18b49 f7e8f7 c7addd",8,"keepsake","quill","Sách mở và lâu đài cổ tích","A storybook castle"]
  ].map(([key,title,journey,form,opening,hue,photo,colors,scene,interior,font,vi,en],i)=>({
    id:281+i,code:"HN-S"+String(i+1).padStart(2,"0"),key,title,journey,form,opening,hue,photo,
    dye:colors.split(" ").map(hex=>"#"+hex),scene,interior,font,vi,en,
    sequence:[3,1,2,0,4,3,2,1,4,2][i],effectIndex:[7,5,8,6,1,3,4,9,2,0][i]
  }));
  const signatureFor=id=>signatures[id-281];
  const vietClock=new Intl.DateTimeFormat("en-CA",{
    timeZone:"Asia/Ho_Chi_Minh",hourCycle:"h23",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit"
  });
  function signatureTime(date,mode="auto",now=new Date()){
    const parts=Object.fromEntries(vietClock.formatToParts(now).map(p=>[p.type,p.value]));
    const h=Number(parts.hour);
    const phase=mode==="night"?"night":mode==="day"?"morning":
      h<6||h>=18?"night":h<12?"morning":"sunset";
    return {phase,today:date===[parts.year,parts.month,parts.day].join("-")};
  }
  // Layered illustrations shared by the opening, invitation and signature showcase.
  // All strings below are local drawings, independent of guest input.
  function signatureScene(id){
    const sig=signatureFor(id),[ink,gold,paper,silk]=sig.dye;
    const draw=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join("");
    const path=(d,c,edge="none",w=1)=>'<path d="'+d+'" fill="'+c+'" stroke="'+edge+'" stroke-width="'+w+'"/>';
    const line=(d,c=gold,w=1.5)=>path(d,"none",c,w);
    const dot=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>';
    const rect=(x,y,w,h,c)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'"/>';
    const at=(x,y,z,body,angle=0)=>'<g transform="translate('+x+' '+y+') rotate('+angle+') scale('+z+')">'+body+'</g>';
    const pair=body=>body+'<g transform="translate(480 0) scale(-1 1)">'+body+'</g>';
    const moving=(name,body)=>'<g class="sig'+name+'">'+body+'</g>';
    const blossom=(x,y,r,c)=>at(x,y,r,draw(5,i=>dot(3*Math.cos(i*1.257),3*Math.sin(i*1.257),2.6,c))+dot(0,0,1.6,"#f6cf75"));
    const cloud=path("M-72 0Q-59-25-34-15Q-10-60 20-24Q41-39 56-13Q81-16 89 0Z","#fff6e5");
    const water=()=>rect(0,174,480,66,ink)+moving("Water",draw(43,i=>line("M"+(i*113%480-16)+" "+(178+i*11%60)+"q12 2 35 0",i%3?gold:silk,1)));
    const roses=(c,ht=100)=>draw(22,i=>blossom(5+i*67%88,ht+i*13%82,(i%3+3)/3,i%3?c:paper));
    const post=rect(-6,0,12,74,paper)+rect(-9,0,18,6,gold)+rect(-10,68,20,6,gold)+line("M-3 8V66M3 8V66");
    const arch=path("M-25 0V-44A25 25 0 0 1 25-44V0Z",ink,gold,2)+line("M0-68V0M-25-42H25M-20-58 0-42 20-58");
    const palace=rect(0,106,480,78,silk)+rect(0,102,480,6,gold)+draw(6,i=>at(40+i*80,182,1,arch))+draw(7,i=>at(i*80,108,1,post));
    const spire=rect(-15,0,30,80,paper)+path("M-22 0 0-46 22 0Z",ink,gold)+dot(0,-47,3,gold)+at(0,40,.38,arch);
    const spark=path("M0-7Q1-1 5 0Q1 1 0 7Q-1 1-5 0Q-1-1 0-7","#fff3be");
    const palm=line("M0 92Q23 53 1 0",ink,5)+draw(9,i=>at(0,0,1,path("M0 0Q32-28 65 0Q43-12 0 0",ink),i*35-145));
    const sun=dot(325,66,40,"#ffedb897")+dot(325,66,33,"#fff7cf");
    let far=path("M0 164Q40 105 121 143T302 126T480 139V240H0Z",silk),mid="",near="";
    switch(sig.key){
      case "royal":
        mid=palace+rect(156,72,168,112,paper)+path("M134 72 240 24 346 72Z",ink,gold,3)+
          draw(3,i=>at(185+i*55,182,1.26,arch))+draw(4,i=>at(157+i*55,76,1.45,post))+dot(240,53,10,gold)+
          draw(5,i=>rect(140-i*18,184+i*11,200+36*i,11,i%2?paper:silk));
        near=pair(path("M0 0H102Q90 59 24 101L52 240H0Z",ink,gold,3)+line("M0 92Q55 108 95 0M5 98 28 106M12 107 30 113")+moving("Crystal",draw(6,i=>line("M"+(66+i*20)+" 0v"+(106-i*11))+at(66+i*20,106-i*11,1.3,spark))));
        break;
      case "eden":
        mid=path("M171 240Q214 195 240 168Q278 200 309 240",paper)+pair(line("M78 210V134A162 118 0 0 1 240 16M93 210V134A147 104 0 0 1 240 30",ink,4)+line("M73 154Q176 118 198 209M73 180Q151 120 175 207",gold));
        near=pair(path("M0 73Q124 62 112 182Q166 154 191 240H0Z",ink)+roses("#d88981",123)+draw(18,i=>blossom(240-160*Math.sin(i/10),24+110*(1-Math.cos(i/10)),1.7,i%3?"#efb2a1":paper)));
        break;
      case "sakura":
        mid=water()+path("M26 183Q240 62 454 183L449 194Q240 84 31 194Z","#a53b36",gold)+line("M26 149Q240 27 454 149","#a53b36",5)+draw(13,i=>rect(23+i*35.67,143-244*(i/12)*(1-i/12),6,45,"#943833"));
        near=moving("Petals",draw(14,i=>at(24+i*89%437,13+i*47%120,1,path("M0 0Q-12 2-4 8Q5 10 0 0","#fbc2cc"),i*33)))+pair(path("M0 197Q34 99 18 63L171 7 91 20 33 39 4 4H0Z",ink)+roses("#ec89a0",7)+draw(13,i=>blossom(i*13,13+i*17%34,2,"#ffd0d6")));
        break;
      case "silk":
        far=draw(9,i=>path("M0 "+(i*26)+"Q110 "+(i*26+95)+" 241 "+(i*26)+"T480 "+(i*26)+"V240H0",i%2?silk:paper,gold));
        mid=path("M129 132 159 55 321 55 351 132 325 207H155Z",ink,gold,4)+path("M129 132H351L325 207H155Z","#af8355",paper,2)+path("M144 134H336L321 178H159Z","#743843");
        near=moving("Gem",pair('<circle cx="216" cy="115" r="32" fill="none" stroke="#edc472" stroke-width="8"/>'+line("M185 114A31 31 0 0 1 247 114","#fff1c6",2))+path("M242 66 250 52H277L286 66 264 87Z","#faf4e9",gold,2)+at(267,55,2,spark));
        break;
      case "ocean":
        mid=water()+rect(0,146,480,29,"#61a5af")+path("M0 218Q124 171 240 210T480 195V240H0Z","#f5d6a2")+line("M136 207V71H344V207",gold,7)+pair(path("M136 67Q133 107 91 208Q133 202 152 126Q161 119 240 94V81Q168 93 136 67","#fffbeb",gold));
        near=pair(at(21,86,1.5,palm)+at(140,70,.8,roses("#ffb285",0)));
        break;
      case "hy":
        mid=rect(66,101,348,127,ink)+draw(6,i=>at(90+i*60,115,1.43,post))+draw(2,i=>at(240,68+i*46,1+i*.35,path("M-158-16Q-129 19-84-24H84Q129 19 158-16Q128 28 84 20H-84Q-128 28-158-16Z","#9d1e2e",gold,4)))+
          rect(199,98,82,111,ink)+'<text x="240" y="174" text-anchor="middle" font-size="57" fill="#ffdc81">囍</text>';
        near=pair(at(46,0,1,moving("Lantern",line("M0 0V28")+rect(-9,26,18,6,gold)+path("M-9 32Q-42 50-9 72H9Q42 50 9 32Z","#c73525",gold,2)+line("M-5 32Q-16 51-5 72M5 32Q16 51 5 72M0 72V92",gold,2)+at(0,50,1.2,spark)))+at(14,125,1,path("M0 68Q91 49 79-8Q143 5 148-35Q77-21 50-78Q68-5 36-16Q50 25 0 68Z","#e8ae45",paper,2)+draw(5,i=>line("M4 "+(79+i*4)+"Q81 72 79 "+(i*9),gold,3))))+rect(0,221,480,19,ink);
        break;
      case "paris":
        mid=water()+draw(10,i=>rect(i*52,128+i%4*8,48,48,silk)+line("M"+i*52+" 127l24-18 24 18",ink,4))+pair(path("M240 11Q236 127 166 190H193Q235 132 240 148Z",ink)+line("M240 12Q236 119 181 188",gold,2))+line("M212 110H268M192 149H288",ink,7);
        near=path("M0 168H480V198Q404 156 332 205Q240 155 148 205Q77 156 0 198Z",ink,gold,3)+pair(line("M54 190V96",ink,4)+dot(54,91,11,"#ffdc93")+roses("#dda0a3",170));
        break;
      case "cloud":
        far=moving("Cloud",draw(7,i=>at(i*83,103+i*29%64,1.2,cloud)));
        mid=pair(at(181,50,1.32,post))+line("M181 49Q240-18 299 49",gold,5)+draw(9,i=>rect(188-i*16,143+i*11,104+32*i,10,i%2?silk:paper));
        near=pair(at(14,208,1.5,cloud)+at(79,244,1.64,cloud)+at(111,41,1.6,spark));
        break;
      case "film":
        far=rect(0,0,480,240,ink)+path("M85 135 480 13V218Z","#ffe8b348");
        mid=rect(48,102,110,63,gold)+path("M155 128 190 103V162L155 143Z",gold)+draw(2,i=>at(72+i*64,70,1,dot(0,0,34,paper)+moving("Reel",draw(5,k=>dot(Math.cos(k*1.257)*19,Math.sin(k*1.257)*19,8,ink)))+dot(0,0,4,ink)));
        near=draw(2,i=>rect(0,i*215,480,25,"#402031")+draw(26,k=>rect(20*k,8+i*215,10,9,paper)))+draw(7,i=>at(342+72*Math.sin(i),113+71*Math.cos(i),1.35,spark));
        break;
      case "tale":
        mid=at(240,64,1.6,spire)+pair(at(182,109,1,spire)+at(145,132,.7,spire))+rect(181,124,118,64,paper)+at(240,181,.72,arch);
        near=pair(path("M240 192Q148 134 38 164L12 214Q136 185 240 237Z",paper,gold,3)+line("M12 223Q136 193 240 238",ink,6)+draw(6,i=>at(35+i*24,34+i*47%88,i%2?1:1.7,spark)));
        break;
    }
    return '<svg class="journeyArt sigScene" aria-hidden="true" viewBox="0 0 480 240" preserveAspectRatio="xMidYMid slice">'+rect(0,0,480,240,silk)+
      '<g class="sigSky">'+rect(0,0,480,240,paper)+'</g>'+moving("Sun",sun)+moving("Mist",at(57,84,.76,cloud)+at(402,111,.84,cloud))+far+mid+near+
      moving("Stars",draw(17,i=>at((i*173+21)%480,13+i*47%166,.42+i%4/5,spark)))+'</svg>';
  }

  function journeyFor(id){
    if(signatureFor(id))return signatureFor(id).journey;
    if(id===256)return 2;
    if(id>=251)return [0,0,1,4,3,0,4,5,1,2][Math.floor((id-251)/3)];
    if(id>=221)return [2,1,2,0,5,4,4,3,5,3,1,2,2,4,1,0,3,5,5,1,3,0,4,2,3,4,2,0,5,1][id-221];
    if(id>100)return (id-101)%6;
    return ((id-1)%10+Math.floor((id-1)/10)*3)%6;
  }
  // Engraved landscapes. Layers are separate so water, branches and light move independently.
  function landscape(index){
    const [key,,,sky,ink]=journeys[index];
    const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join("");
    const path=(d,c)=>'<path fill="'+c+'" d="'+d+'"/>';
    const dot=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>';
    const group=(x,y,s,art,cls="")=>'<g transform="translate('+x+' '+y+') scale('+s+')"><g class="'+cls+'">'+art+'</g></g>';
    const flower=(x,y,s,color)=>group(x,y,s,repeat(5,i=>'<ellipse cy="-6" rx="4.7" ry="6.8" transform="rotate('+i*72+')" fill="'+color+'"/>')+dot(0,0,3,"#e2ab57"));
    const gold="#efbd69",milk="#fff7e3",rose="#ee9e9d";
    const roof=(x,y,s)=>group(x,y,s,path("M-87 0Q-55 4-32-18H32Q55 4 87 0L64 9H-64Z",ink)+path("M-86-3Q-56 3-32-21H32Q56 3 86-3Q60 7 31-17H-31Q-60 7-86-3",gold));
    const water=(color)=>path("M-40 152H400V218H-40Z",color)+
      '<g class="jWater">'+repeat(30,i=>'<path d="M'+((i*73)%395-25)+' '+(155+i*19%44)+'h'+(7+i*11%34)+'" stroke="'+milk+'" opacity=".59"/>')+'</g>';
    const trees=(count,base,color,size)=>repeat(count,i=>group(i*369/count,base+Math.sin(i*3.7)*10,size*(.65+i*11%7*.09),
      path("M0-74L-11-47L-6-49L-16-29L-10-32L-21-9L-3-12L-2 6H2L3-12L21-9L10-32L16-29L6-49L11-47Z",color)));
    const hills=path("M-20 143Q34 78 94 111T224 91Q275 56 380 121V210H-20Z","#88a6a5")+
      path("M-10 126Q69 107 163 146T380 114V212H-10Z","#577f78");
    const cloud=path("M0 0Q6-8 21-6Q34-27 50-11Q61-15 69-6Q82-8 89 0Z","#fff9ea99");
    let distant=dot(250,66,37,"#fffbde")+group(31,57,.8,cloud,"jCloud")+group(258,91,.6,cloud,"jCloud"),middle="",near="";
    if(key==="hue"){
      const lantern='<path d="M0 0V65" stroke="#a63728" stroke-width="1.5"/>'+path("M-6 25H6V52H-6Z",gold)+
        '<ellipse cy="38" rx="14" ry="12" fill="#c3412d"/><ellipse cy="38" rx="7" ry="12" fill="#ee6738" stroke="#f3bd60"/>'+dot(0,38,4,"#ffdd80");
      distant+=hills;
      middle=water("#8fa295")+path("M83 160V117H277V160H203V147A23 23 0 0 0 157 147V160Z","#ca6541")+
        repeat(6,i=>path("M"+(93+i*31)+" 119v-32h17v32Z","#9c3429"))+roof(180,114,1.45)+roof(180,86,1)+roof(180,66,.63)+
        path("M77 121H283V125H77ZM80 153H151V157H80ZM209 153H280V157H209Z",gold);
      const pillar=path("M-6 0V-18Q0-26 6-18V0Z","#78332b")+path("M-4 0V-17Q0-21 4-17V0Z","#f1bd72");
      middle+=repeat(6,i=>group([99,119,139,221,241,261][i],152,1,pillar))+
        path("M132 77H228V82H132ZM106 101H254V106H106Z",gold)+
        repeat(10,i=>path("M"+(112+i*15)+" 96v-7h6v7Z","#ffc58b"))+
        '<text x="180" y="107" text-anchor="middle" font-size="15" fill="#fbe8ae">囍</text>'+
        path("M138 161H222L285 200H75Z","#f4cf9d")+
        repeat(5,i=>path("M"+(127-i*10)+" "+(168+i*6)+"h"+(106+20*i)+"v-1h-"+(106+20*i)+"Z","#ca9665"));
      const couple=path("M-24 13Q-17 3-11 4L-2 18L-3 62H-23Z","#81373a")+
        path("M-14 13L-10 20L-19 69H-29L-21 23Z","#9c3537")+dot(-14,-1,7,"#462a2c")+dot(-14,-8,7,"#af3834")+
        path("M7 6Q18 1 25 17L29 30L22 25L28 69H4L9 29L3 19L0 30L-5 25Z","#fbedd9")+
        path("M4-1Q8-13 18-5Q24 0 20 12L26 32Q8 27 6 4Z","#472e2e")+dot(16,-3,4,rose)+
        path("M5 25L-9 17L-13 21L-1 32Z","#fae3bf");
      near=group(177,131,.8,couple)+group(40,0,1.35,lantern,"jSwing")+group(82,0,.8,lantern,"jSwing")+group(315,0,1.1,lantern,"jSwing")+
        repeat(6,i=>flower(i*67,188+(i%2)*10,1.3,i%2?rose:"#efb17a"));
    }else if(key==="court"){
      const turret=path("M-16 0V-51H16V0Z","#d19e72")+path("M-20-50L0-101L20-50Z",ink)+dot(0,-102,3,gold)+
        path("M-6-15V-35A6 6 0 0 1 6-35V-15Z",milk);
      distant+=hills;
      middle=path("M48 175V112H312V175Z","#f4cea0")+path("M39 113L62 88H298L321 113Z",ink)+
        repeat(12,i=>path("M"+(57+21*i)+" 158v-28a6 6 0 0 1 12 0v28Z",ink))+
        [61,117,180,243,299].map((x,i)=>group(x,166,[.83,1,1.42,1,.83][i],turret)).join("")+
        path("M0 166H360V200H0Z","#51705a")+path("M163 166H197L249 200H111Z","#fce1b0");
      middle+=repeat(2,i=>group(i?304:0,168,1,repeat(5,j=>dot(10+j*10,-j%2*8,10,j%2?"#607d5a":"#45664c"))))+
        [61,117,180,243,299].map((x,i)=>group(x,166,[.83,1,1.42,1,.83][i],
        path("M0-101L20-50H9ZM4-51H16V0H11Z","#48203245")+
        '<path d="M0-98V-51M-18-51H18M-17-46H17M-17-11H17M-17-4H17" fill="none" stroke="#ffe0a0" stroke-width="1.4"/>'+
        path("M-1-41V-15H1V-41ZM-6-31V-29H6V-31Z","#b98256"))).join("")+
        repeat(12,i=>group(i<6?141-i*24:219+(i-6)*24,180,1,path("M-2-25V6H2V-25Z","#593c35")+dot(0,-21,8,"#375b45")+dot(-2,-24,5,"#597b56")));
      const crystal='<path d="M0 0V35Q0 61-26 37M0 35Q0 61 26 37M0 30Q0 52-14 30M0 30Q0 52 14 30" fill="none" stroke="#95633a" stroke-width="2"/>'+
        [-26,-14,0,14,26].map(x=>group(x,Math.abs(x)===14?29:37,1,dot(0,-3,4,milk)+path("M0 4L4 15L0 23L-4 15Z",gold))).join("");
      near=group(34,0,1,crystal,"jSwing")+group(326,0,1,crystal,"jSwing");
    }else if(key==="seoul"){
      distant=path("M0 154H360V200H0Z","#d7b6a6")+path("M16 154V80A64 64 0 0 1 144 80V154Z","#fff8e6")+
        path("M80 14V154H84V14ZM16 78H144V82H16Z","#e8c6bc");
      middle=path("M196 158V49H282V158Z",milk)+path("M201 54H277V153H201Z","#dcada1")+
        path("M224 153Q216 80 259 65Q240 110 253 153","#f9dfcd")+path("M99 175Q121 137 190 169V200H99Z","#f3d3bb")+
        '<path d="M139 148Q153 101 119 56M143 126Q146 89 171 76M140 129Q129 106 102 103" stroke="#718360" stroke-width="2" fill="none"/>'+
        flower(119,56,1.5,"#cc7e87")+flower(172,76,1.2,milk)+flower(101,103,1,rose)+
        path("M125 132H157Q152 142 164 161Q176 191 141 191Q107 191 118 161Q130 142 125 132",ink);
      near=path("M309 0H360V200L272 189Q323 84 309 0","#fff8eeaa")+
        '<g class="jCloud">'+path("M0 0H68L231 200H157ZM86 0H101L263 200H248Z","#fffdeb60")+'</g>';
    }else if(key==="kyoto"){
      distant=dot(233,68,38,"#e2776e")+path("M0 136L145 54L292 142Z","#8a91ac")+path("M77 92L145 54L199 86L160 75L140 85L132 75Z",milk);
      middle=water("#8daaaa")+path("M-12 164Q130 25 278 164H259Q130 55 6 164Z",ink)+
        '<path d="M-10 146Q130 12 275 146" fill="none" stroke="#c44840" stroke-width="5"/>'+
        repeat(9,i=>path("M"+(11+i*30)+" "+(78+3*(i-4)**2)+"v24h4v-24Z",ink));
      near=group(360,0,1,path("M0 0V21Q-51 48-155 29Q-70 37 0 0",ink)+repeat(14,i=>flower(-i*11,24+12*Math.sin(i*4),.65+i%3*.22,i%2?milk:rose)),"jBranch")+
        repeat(9,i=>group(31+i*39,i*13,1,flower(0,0,.45,rose),"jFalling"));
    }else if(key==="aegean"){
      distant+=water("#3f9da9");
      const villa=path("M0 0V-65H68V0Z",milk)+path("M8-65A26 26 0 0 1 60-65ZM23 0V-33A11 11 0 0 1 45-33V0Z",ink)+
        path("M68 0V-65L87-53V0Z","#9fc6d5");
      middle=group(209,153,1.19,villa)+group(296,170,.88,villa)+group(155,169,.74,villa)+
        path("M96 140H133L123 149H101ZM111 100L90 136H111ZM115 108V136H133Z",milk);
      const shutter=path("M0 0H6V10H0ZM11 0H17V10H11Z","#3975a8");
      middle+=group(231,89,1.2,shutter)+group(169,131,.75,shutter)+group(312,129,.95,shutter)+
        repeat(4,i=>path("M"+(201+i*4)+" "+(152+i*5)+"h120v4h-120Z",milk))+
        repeat(14,i=>flower(282+Math.sin(i)*15,80+i*4,.47,i%2?"#cc5374":"#ed8ba4"));
      near=group(0,0,1,path("M0 0H166Q84 29 0 46Z","#47734e")+repeat(7,i=>group(14+i*21,54-(i*23%49),1,'<ellipse rx="10" ry="14" fill="#f7bd34" transform="rotate(24)"/>'+path("M0-11Q-22-8-18-21Q-5-22 0-11","#30674c"))),"jBranch");
    }else{
      distant+=hills+trees(23,149,"#608779",.6);
      middle=trees(14,170,"#355f55",.96)+water("#779f96")+group(6,120,1.9,cloud,"jCloud")+group(155,142,2,cloud,"jCloud");
      near=trees(3,203,ink,1.6)+group(352,209,2,trees(1,0,ink,1))+
        repeat(8,i=>group(i*49,178+Math.sin(i)*8,1,repeat(8,k=>flower(14*Math.cos(k),12*Math.sin(k),.56,["#9a9ac5","#bdc4df","#8896c0","#d2badb"][k%4])),"jBranch"));
    }
    return '<svg class="journeyArt" aria-hidden="true" viewBox="0 0 360 200" preserveAspectRatio="xMidYMid slice"><rect width="360" height="200" fill="'+sky+'"/><g class="jFar">'+distant+'</g><g class="jMid">'+middle+'</g><g class="jNear">'+near+'</g></svg>';
  }
  function plan(id){
    const sig=signatureFor(id);
    if(sig){
      const n=id-281,base=plan(n*7+2);
      const {key,title,form,opening,hue,photo,dye,scene,font}=sig;
      return {...base,id,signature:key,title,form,opening,hue,photo,dye,font,
        ink:dye[0],metal:dye[1],paper:dye[2],silk:dye[3],printedScene:scene,
        print:20+scene,media:"photo",painted:false,chapter:n,sequence:sig.sequence};
    }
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
    const dye=id===1?["#3b523f","#ad7646","#fff7e6","#aebea0"]:dyes[palette];
    const shade=id===1?"Xuân":["Đào","Biển","Tím","Mật","Lam","Lá","Son","Hồng","Ngọc","Mơ","Hồng","Lam","Biển","Đào","Tím","Son"][palette];
    let print=wedding?(chapter+form)%4:((i%15+chapter)%3===0?-1:4+kind*2+((i%15+chapter)%3-1));
    if(kind===4&&print<0)print=12;
    // Alternate photography, painted landscapes and silk panels within each run.
    const painted=wedding && (series ? chapter>0&&(chapter+form)%2===0 : (form*3+chapter)%5<2 && i!==0);
    if(painted)print=[0,1,2,3,14,15,16,17,18,19][(chapter*3+form*7)%10];
    const stamp=ornaments[(form+chapter*3+kind+1)%8];
    const trim=cut[(chapter+form*3+kind+1)%10];
    const hue=id===1?"green":hues[palette];
    const media=wedding&&!painted?"photo":"art";
    return {id,wedding,kind,shade,painted,hue,media,form:formats[form],chapter,trim,stamp,dye,print,photo:wedding?(coverPhotos[id]||"hanoi-9"):undefined,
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
  // Each row is a sequence of wedding prints, separate from party artwork.
  const weddingPrints=[
    [25,31,34,20], [22,21,32,28], [16,33,14,21],
    [24,16,2,15], [17,0,23,26], [3,27,18,32]
  ];
  function journeyPrint(id,frame=0){
    if(signatureFor(id)&&frame===0)return '<span class="placePainting" aria-hidden="true">'+signatureScene(id)+'</span>';
    const print=weddingPrints[journeyFor(id)][frame%4];
    return '<span class="placePainting" aria-hidden="true">'+painting({print})+'</span>';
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
  // Matched to the subjects on each plate, independent of the shop's current price.
  const engravings=[
    // Letters, gardens, studio portraits and Vietnamese textile collections
    "daisy orchid olive lattice shell ribbon willow olive sun deco",
    "orchid daisy willow shell shell lattice olive orbit daisy orbit",
    "ribbon orbit sun willow sun fan orchid daisy olive olive",
    "ribbon orbit orchid sun daisy deco orchid olive lattice orbit",
    "ribbon willow orchid lattice deco orbit olive willow deco sun",

    "deco olive ribbon orbit sun daisy willow shell lantern olive",
    "orchid daisy ribbon orbit sun daisy willow shell lantern olive",
    "deco daisy ribbon orbit sun daisy willow shell lantern olive",
    "orchid daisy ribbon orbit sun daisy willow shell lantern olive",
    "orchid daisy orbit orbit sun daisy willow shell lantern olive",
    // Birthday, first birthday, opening, graduation, gala, anniversary
    "lantern fan ribbon ribbon orchid orbit ribbon shell sun lattice",
    "lantern daisy sun ribbon orchid orbit ribbon deco sun lattice",
    "orchid daisy sun ribbon orchid orbit ribbon deco sun lattice",
    "daisy orbit ribbon orchid orbit daisy willow sun lattice olive",
    "daisy orbit orbit orchid orbit daisy daisy sun lattice olive",

    "sun lantern sun willow willow olive lattice daisy deco fan",
    "ribbon orchid sun lattice willow olive lattice daisy deco fan",
    "orbit daisy deco olive orchid sun willow daisy orbit ribbon",
    "daisy orbit shell olive deco lantern orbit deco willow orbit",
    "ribbon deco fan lantern orbit ribbon willow lattice fan olive",

    "shell ribbon olive willow ribbon lattice orbit orbit deco daisy",
    "orchid orchid fan fan ribbon lattice sun orbit deco fan",
    // Newspaper, stars, instant camera, silk, garden and cinema
    "olive daisy sun sun willow lattice shell orbit ribbon olive",
    "ribbon fan deco willow sun lattice olive lattice lattice willow",
    "orbit olive olive shell deco orbit sun olive sun olive",
    // Three cards from each of the ten ateliers
    "ribbon fan lattice willow orchid willow olive daisy orchid sun",
    "sun olive orchid fan deco lantern lantern orchid shell shell",
    "shell willow daisy willow orbit deco orbit deco deco ribbon",
    // Signature
    "deco olive orchid ribbon shell lattice lantern orbit deco fan",
  ].join(" ").split(" ");
  function styling(p){
    const cut=formats.indexOf(p.form);
    const mark=engravings[p.id-1];
    const calendar=["column","oval","bar","ticket","ring","fold","plaque","ruler"][(p.chapter+cut*3+2*(p.kind+1))%8];
    const entrance=["rise","unroll","iris","tilt","sweep","dawn"][(p.sequence+ornaments.indexOf(p.stamp)+p.chapter)%6];
    return {mark,calendar,entrance};
  }
  // The same engraving is printed on the cover, the date and the reply slip.
  // Only local paths are rendered in these SVGs.
  const linework={
    olive:"M9 79Q44 55 69 14M25 66Q7 54 14 34Q30 43 25 66ZM26 66Q47 47 62 58Q51 73 26 66ZM46 44Q32 30 42 15Q52 22 46 44ZM49 41Q62 24 79 31Q69 45 49 41ZM60 27Q59 10 76 5Q73 19 60 27Z",
    daisy:"M42 30C15-18 73 2 48 31C77-12 98 37 55 38C108 33 79 88 54 48C96 84 37 101 46 54C45 102 0 79 36 50C-6 88-8 22 32 43C-11 23 34-2 37 32M53 42a10 10 0 1 1-20 0 10 10 0 1 1 20 0",
    shell:"M38 72Q29 67 8 42Q-1 25 18 26Q17 12 32 16Q43 1 54 16Q70 11 68 26Q88 26 78 42L49 72ZM18 26L40 69 32 16M43 12V70M54 16L46 69 68 26M30 78Q43 75 56 78M24 83H62",
    orbit:"M43 4Q46 37 74 43Q46 47 43 82Q39 47 12 43Q39 38 43 4ZM65 12V29M57 20H74M20 58V75M12 66H28M74 43A31 31 0 0 1 43 74M12 43A31 31 0 0 1 43 12M35 43L43 31 51 43 43 55Z",
    orchid:"M43 49Q18 25 43 5Q68 25 43 49C29 3-14 31 31 49C-4 64 31 88 42 54C51 91 91 65 55 49C97 34 58 3 43 49ZM34 47Q43 42 52 47L43 59ZM18 33L33 42M68 33L53 42M43 16V31",
    sun:"M4 58H82M13 65H73M30 72H56M22 58a21 21 0 0 1 42 0M43 7V28M26 12L33 30M10 23L24 37M3 41L16 47M60 12L53 30M76 23L62 37M83 41L70 47M29 58a14 14 0 0 1 28 0",
    fan:"M43 71L3 32Q43-9 83 32ZM43 71L14 23M43 71L27 17M43 71V13M43 71L59 17M43 71L72 23M14 43Q43 15 72 43M18 47Q43 23 68 47M36 77L50 65M50 77L36 65",
    lattice:"M10 43L43 10 76 43 43 76ZM4 43L43 4 82 43 43 82ZM29 18H18V29H68V18H57V68H68V57H18V68H29ZM34 43L43 34 52 43 43 52Z",
    willow:"M43 80Q38 48 49 7M41 65Q13 61 10 46Q28 46 41 65ZM42 57Q58 34 77 40Q66 59 42 57ZM43 46Q18 37 20 17Q38 22 43 46ZM45 34Q55 10 69 13Q66 32 45 34ZM36 72L12 68M51 68Q64 67 73 57",
    deco:"M7 67V32H17V20H31L43 6 55 20H69V32H79V67M14 67V39H24V27H35L43 18 51 27H62V39H72V67M22 67H64M28 59L43 29 58 59ZM43 38V60M12 75H74",
    ribbon:"M39 44C16 3 3 22 7 42C13 57 26 49 39 44ZM48 44C69 2 89 26 79 44C70 56 61 46 48 44ZM39 39H48V49H39ZM39 48Q28 63 13 64L20 67 18 77Q36 67 43 49M48 48Q60 63 74 64L67 67 69 77Q52 68 43 49M7 42Q13 22 37 44M79 44Q72 20 49 44",
    lantern:"M43 2V12M31 12H55V18H31ZM31 18C3 19 2 53 31 56H55C84 53 83 19 55 18ZM33 18C19 25 19 49 33 56M53 18C67 25 67 49 53 56M43 18V56M31 56H55V62H31ZM43 62V81M38 67V78M48 67V78"
  };
  function engraving(mark){
    return '<svg class="engraving" viewBox="0 0 86 86" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path pathLength="1" d="'+linework[mark]+'"/></svg>';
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
    [399000,24,"Dấu ấn","Signature","Bốn cảnh tiệc, bộ ba ảnh và ánh sáng theo giờ cho thiệp cưới","Four venue scenes, a triptych and live wedding lighting","editorial"]
  ];
  function packageFor(price){
    const en=document.documentElement.lang==="en";
    const legacy=price===null;
    const level=legacy?6:packages.reduce((n,[base],i)=>Number(price)>=base?i:n,0);
    const [base,photos,vi,name,detail,description,surface]=packages[level];
    return {level,base,photos,surface,legacy,
      name:legacy?(en?"Original plan":"Gói cũ"):(en?name:vi),
      detail:legacy?(en?"Previous benefits retained":"Giữ nguyên quyền lợi đã mua"):(en?description:detail),
      mp3:level>=1,video:level>=2,intro:level>=3,chapters:level>=4,album:level>=5,signature:level===6,liveWedding:level===6&&!legacy};
  }
  function finish(p){
    let surface=surfaceByForm[p.form];
    if(p.collection)surface=p.chapter===2?"portrait":"theatre";
    if(p.id===259)surface="garden";
    if(p.id===280)surface="editorial";
    if(p.signature)surface=["royal","eden","sakura","hy","cloud"].includes(p.signature)?"garden":"editorial";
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
    if(p.collection||p.signature)return p.opening;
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
      case "garden":
      case "editorial": return '<span class="paperDetail gildedEdge" aria-hidden="true"></span>';
      default: return "";
    }
  }
  // A border lies outside the lettering. Plain plates keep the lighter ink line.
  function marginArt(p,surface,mark){
    if(!["theatre","portrait","garden","editorial"].includes(surface))return "";
    const rich=surface==="garden"||surface==="editorial";
    const brass=mark==="lattice"||mark==="deco"||mark==="lantern"||mark==="fan";
    const celestial=mark==="orbit"||mark==="shell";
    const leaves=brass?"#e5bb70":celestial?"#80aaaf":"#7f9166";
    const repeat=(n,draw)=>Array.from({length:n},(_,i)=>draw(i)).join("");
    const at=(x,y,a,scale,content)=>'<g transform="translate('+x+" "+y+") rotate("+a+") scale("+scale+')">'+content+'</g>';
    const sprout='<path fill="'+leaves+'" d="M0 0Q3-12 24-6Q14 8 0 0Z"/><path stroke="#ffe5ad" d="M0 0L20-5" fill="none"/>';
    const star='<path d="M0-12Q1-1 9 0Q1 1 0 12Q-1 1-9 0Q-1-1 0-12Z" fill="#fff3cd" stroke="#c7994b"/>';
    const floral=repeat(mark==="orchid"?5:8,i=>'<path transform="rotate('+i*(mark==="orchid"?72:45)+')" d="M0 0C-9-7-11-19 0-16C11-19 9-7 0 0" fill="'+(i%2?"var(--petal)":"var(--bud)")+'" stroke="#ffedbc" stroke-width=".65"/>')+
      '<circle r="6" fill="#c99749"/>'+repeat(8,i=>'<circle transform="rotate('+i*45+')" cy="-4" r="1.25" fill="#fff1b1"/>');
    const jewel=brass?'<path d="M0-19L14 0L0 19L-14 0Z" stroke="#ffdf98" stroke-width="3" fill="var(--pen)"/>'+star:celestial?star:floral;
    let trail='<path d="M8 143Q53 75 11 14Q51 39 103 9M13 127Q8 55 65 39M22 42Q56 76 75 31" stroke="#d6a85b" fill="none" stroke-width="1.6"/>';
    trail+=[[19,123,-80],[24,96,-125],[25,88,-44],[24,65,-115],[42,51,-12],[22,29,44],[56,25,-61],[74,20,-28],[29,77,41]].map(([x,y,a],i)=>at(x,y,a,i%2?.88:1.15,sprout)).join("");
    trail+=at(25,58,15,1.05,jewel)+at(53,25,-15,.66,jewel)+at(14,109,38,.52,jewel);
    if(rich){
      trail+=at(14,17,10,.67,jewel)+at(43,74,26,.65,floral)+at(68,43,5,.65,star);
      trail+='<path d="M2 53Q21 123 55 54M31 9Q56 61 98 8" fill="none" stroke="#fff0c7" stroke-width="3" stroke-dasharray=".1 4" stroke-linecap="round"/>';
    }
    const drawing='<svg aria-hidden="true" class="marginArt" viewBox="0 0 110 150">'+trail+'</svg>';
    return '<span class="garland" aria-hidden="true">'+drawing+(surface==="portrait"?"":drawing)+'</span>';
  }
  function design(p,{name,title,date,photo,live=false}){
    const {surface}=finish(p);
    const {mark,entrance}=styling(p);
    const titleLen=Array.from(name).length;
    const when='<time>'+esc(date)+'</time>';
    if(p.wedding&&p.form==="silk")title=document.documentElement.lang==="en"?"Double happiness":"Song hỷ";
    const samplePhoto=!live&&!!photo;
    const image=p.wedding||samplePhoto?'<img class="folioImg" alt="" '+(live?'':'loading="lazy" ')+'src="'+esc(photo||"../images/"+p.photo+"-small.jpg")+'">':painting(p)+(live?'<img class="partyPhoto" alt="" hidden>':"");
    const textSize=titleLen>56?"long":titleLen>28?"medium":"";
    const main='<span class="miniPicture">'+(p.painted&&!samplePhoto?painting(p):"")+image+'</span>';
    const edition=p.wedding&&["polaroid","instant"].includes(p.form)?'<span class="crestScene">'+painting(p.painted?{...p,print:(p.print+1)%4}:p)+'</span>':"";
    return '<span class="folio '+(live?"folioLive":"folioMini")+(p.painted&&!samplePhoto?" illustrated":"")+'" data-surface="'+surface+'" data-entrance="'+entrance+'" data-model="'+p.id+'" data-cutout="'+p.form+'" data-face="'+p.font+'" data-trim="'+p.trim+'" data-scale="'+textSize+'" data-flip="'+(p.chapter%2)+'" style="'+vars(p)+'">'+
      '<span class="inkBorder"></span>'+edition+main+
      paperDetail(p,surface)+marginArt(p,surface,mark)+'<span class="printMark">'+engraving(mark)+'</span>'+
      ((p.id===256 && surface==="portrait") || ["garden","editorial"].includes(surface)?'<span aria-hidden="true" class="coverFinish"><i></i><i></i><i></i><i></i></span>':"")+
      '<span class="imprint">'+insignia(p)+'<span class="folioLabel">'+esc(title)+'</span><b class="folioName">'+esc(name)+'</b><span class="folioLine"></span>'+(p.form==="press"?"":when)+'</span>'+(p.form==="press"?when:"")+
      '<span class="folioCorner" aria-hidden="true">'+insignia(p)+'</span></span>';
  }
  function interior(p){
    if(p.signature)return signatureFor(p.id).interior;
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
    if(p.signature)html.dataset.signature=p.signature;
    const style=styling(p);
    html.dataset.dateLayout=style.calendar;
    html.dataset.entrance=style.entrance;
    html.dataset.interior=interior(p);
    html.dataset.journey=journeys[journeyFor(p.id)][0];
    html.dataset.surface=finish(p).surface;
    html.dataset.tier=packageFor(finish(p).price).level;
    html.dataset.cutout=p.form;
    html.dataset.procession=p.sequence;
    html.dataset.trim=p.trim;
    for(const [key,value] of Object.entries({pen:p.ink,plate:p.metal,vellum:p.paper,silk:p.silk}))html.style.setProperty("--"+key,value);
  }
  function fullPhoto(src){
    if(!/^images\/(hanoi|vow|wedding)-\d+-small\.jpg$/.test(src)||globalThis.navigator?.connection?.saveData)return src;
    return src.replace("-small.jpg",".jpg");
  }
  const pages=Boolean(globalThis.location?.hostname?.endsWith(".github.io"));
  return {pages,styling,engraving,signatures,signatureFor,signatureScene,signatureTime,journeys,journeyFor,landscape,journeyPrint,fullPhoto,plan,design,finish,interior,packages,packageFor,openingNames,openingFor,openingAction,painting,theme,insignia,formats,storyArt,atelier};
})();
