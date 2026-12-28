// Stable product ranges preserve the fifty original invitations and existing orders.
const kinds={
  wedding:{label:"Thiệp cưới",en:"Wedding",count:160,example:"Hoàng Nam & Thu Hà",cue:"Cùng nhau trọn đời"},
  birthday:{label:"Sinh nhật",en:"Birthday",count:30,example:"Hạ Linh",cue:"Thổi nến cùng mình"},
  baby:{label:"Thôi nôi",en:"First birthday",count:20,example:"Bé Gạo",cue:"Tròn một tuổi"},
  opening:{label:"Khai trương",en:"Grand opening",count:20,example:"An Studio",cue:"Ngày đầu mở cửa"},
  graduate:{label:"Tốt nghiệp",en:"Graduation",count:15,example:"Minh Quân",cue:"Ngày nhận bằng"},
  gala:{label:"Tất niên",en:"Year-end party",count:15,example:"An & Co.",cue:"Đêm hội cuối năm"},
  anniversary:{label:"Kỷ niệm",en:"Anniversary",count:20,example:"Hà & Nam",cue:"Những năm tháng bên nhau"}
};
const editions=[
  ["Mộng đào","Lời hẹn","Tơ duyên","Trăng rằm","Nắng mật","Cánh hồng","Sơn trà","Dạ khúc","Đôi én","Vườn mơ"],
  ["Ánh nến","Kem dâu","Nắng mai","Dải ruy băng","Kẹo bông","Ước nguyện","Bữa tiệc nhỏ","Vũ điệu","Cầu vồng","Pháo giấy"],
  ["Gấu bông","Trăng non","Sao nhỏ","Chiếc nôi","Đám mây","Mầm non","Thỏ con","Hạt dẻ","Sữa ngọt","Bước chân"],
  ["Khởi sắc","Hồng phát","Tân xuân","Rạng đông","Cát tường","Ngọc bích","Phồn hoa","Đón lộc","An khang","Đại cát"],
  ["Chạm ước mơ","Khung trời","Tân khoa","Cánh chim","Phượng đỏ","Trang sách","Tuổi xanh","Mùa hạ","Vươn xa","Áo cử nhân"],
  ["Đêm hội","Nâng ly","Hội ngộ","Giao mùa","Rực rỡ","Đỉnh cao","Kết nối","Dạ tiệc","Xuân về","Thịnh vượng"],
  ["Ngày mình gặp","Sánh đôi","Điều giản dị","Mùa nhớ","Chung bước","Dấu thời gian","Tháng năm","Còn mãi","Hành trình","Bên nhau"]
];
const colorways=[
 ["#822539","#be9658","#fff3eb","Son"],["#275646","#b29a54","#edf5e9","Ngọc"],["#384886","#af914d","#eef2ff","Lam"],
 ["#744375","#cd9579","#fcf0fb","Tím"],["#935335","#c29245","#ffefd7","Mật"],
 ["#a34261","#e49894","#fff0f4","Hồng"],["#145662","#b2955a","#edf9f6","Biển"],
 ["#6a4233","#caa475","#f8f2e8","Mộc"],["#38557e","#aa8a53","#eaf5ff","Mây"],["#7a3521","#ba8352","#ffe9de","Đào"]
];
const original=templates.slice();
original.forEach(t=>t.kind="wedding");
Object.entries(kinds).forEach(([kind,meta],k)=>{
  const total=k===0?50:meta.count;
  for(let i=0;i<total;i++){
    const base=original[(i*13+k*7+3)%50];
    const palette=colorways[(i*3+k+Math.floor(i/10)*3)%10];
    const id=templates.length+1;
    const effectIndex=(i+3*k+2)%effectNames.length;
    const name=editions[k][i%10]+" · "+["Lụa","Gấm","Giấy","Ren","Nhung"][Math.floor(i/10)]+" "+palette[3];
    const openingMode=openingModes[(i+k)%5];
    templates.push({...base,id,kind,name,palette,kicker:k===0?base.kicker:meta.label.toUpperCase(),
      openingMode,openingLabel:openingLabels[openingMode],effectIndex,effect:effectNames[effectIndex],
      motif:i%5,editionIndex:i});
  }
});

// New ids are appended so that invitation links keep their original product.
const seriesNames=["Nhật báo","Tinh tú","Ảnh tức thì","Song hỷ","Vườn thơ","Điện ảnh"];
const seriesKeys=["press","orbit","instant","silk","garden","cinema"];
const seriesTitles=[
 ["Bản tin hạnh phúc","Giai điệu đêm","Một lần bấm máy","Hỷ sự","Dưới tán hoa","Phim đôi mình"],
 ["Số đặc biệt","Trăng đầu mùa","Chiếc máy ảnh","Ngày vu quy","Hương cam","Rạp tháng Tư"],
 ["Tin vui đầu ngày","Lời hẹn dưới sao","Thước ảnh mùa hè","Tơ duyên","Vòm hoa hồng","Phút đầu tiên"],
 ["Chuyện hai đứa","Chòm sao nhỏ","Bức hình đầu","Nét son","Vườn mùa thu","Vũ điệu cuối"],
 ["Ấn bản cuối tuần","Vầng trăng mật","Bên khung cửa","Sợi chỉ hồng","Miền cỏ xanh","Lời tựa tình yêu"]
];
seriesKeys.forEach((key,i)=>{layouts.push(key);layoutLabels[key]=seriesNames[i]});
for(let n=0;n<30;n++){
  const part=n%6, volume=Math.floor(n/6),id=221+n;
  const base=original[(part*7+volume*11)%50];
  const mode=openingModes[([6,4,5,2,0,1][part]+volume*2)%7];
  const effectIndex=([5,3,7,4,0,9][part]+volume*3)%10;
  templates.push({...base,id,name:seriesTitles[volume][part],series:seriesKeys[part],
    layout:seriesKeys[part],layoutLabel:seriesNames[part],openingMode:mode,openingLabel:openingLabels[mode],
    effectIndex,effect:effectNames[effectIndex],backdrop:scenery[(part+volume)%5],
    palette:colorways[([7,2,9,0,1,6][part]+volume*3)%10]});
}
for(let id=251;id<=280;id++){
  const p=Folio.plan(id),base=original[(id*7)%50];
  const effectIndex=([4,8,0,3,0,3,6,8,7,2][p.printedScene]+p.chapter)%10;
  templates.push({...base,id,kind:"wedding",collection:p.collection,name:p.collection+" · "+p.title,
    backdrop:scenery[p.scene],openingMode:p.opening,openingLabel:openingLabels[p.opening],
    effectIndex,effect:effectNames[effectIndex]});
}
// List prices reflect the construction of the cover and its opening sequence.
function designListPrice(p){
  if([259,280].includes(p.id))return 399000;
  if(p.id===256)return 349000;
  if(p.collection)return p.chapter===2?349000:299000;
  const formats={
    arch:99000, minimal:99000, poster:99000,
    split:149000, duotone:149000, medallion:149000,
    champagne:199000, magazine:199000, heirloom:199000,
    polaroid:249000, press:249000, orbit:249000,
    instant:299000, silk:299000, garden:299000, cinema:299000
  };
  return formats[p.form];
}
// Publish the same palette and format in the filters, admin, preview and guest view.
for(const design of templates){
  const p=Folio.plan(design.id);
  design.paper=p;
  design.price=designListPrice(p);
  if(design.id>50&&design.id<=220){
    design.name=design.name.replace(/ [^ ]+$/, " "+p.shade);
  }
  design.palette=p.dye;
  design.layout=p.form;
  design.layoutLabel=layoutLabels[p.form];
  if(p.wedding)design.photo=p.photo;
}

// Original vector illustrations are shared between the catalogue and the live card.
function emblem(t){
  const marks={
    birthday:'<path d="M18 71h64v14H18zM23 71V49q27-10 54 0v22M23 54q7 12 14 0 7 12 13 0 7 12 14 0 7 12 13 0M34 45V32h5v12m9-1V28h5v15m9 1V32h5v13"/><path class="foil" d="M37 28q-6-2 0-10 6 8 0 10m13-4q-6-3 0-11 7 9 0 11m15 4q-6-2 0-10 6 8 0 10"/>',
    baby:'<path d="M29 36C8 36 14 8 35 19l5 8q10-3 20 0l5-8c21-11 27 17 6 17C93 91 7 91 29 36Z"/><ellipse cx="50" cy="58" rx="14" ry="11"/><path d="M37 43v3m26-3v3M43 60q4 6 7-2 3 8 7 2M50 57v-3"/><path class="foil" d="M46 52h8q-4 9-8 0M34 79l16 5 16-5v12l-16-5-16 5Z"/>',
    opening:'<path d="M19 43v41h62V43M15 35h70L74 18H26ZM15 35q0 20 14 8 7 8 14 0 7 8 14 0 7 8 14 0 14 12 14-8M29 43v-8l5-17m9 25V18m14 25V18m14 25v-8l-5-17M28 84V54h18v30m9-30h18v18H55Z"/><path class="foil" d="M10 69l40-6 40 6-3 4-37-9-37 9Z"/>',
    graduate:'<path d="M8 35 50 15l42 20-42 19ZM25 44v16q25 16 50 0V44M50 35h35v25M82 69l3-10 3 10M24 76h49q7 6 0 12H24q-8-6 0-12Z"/><path class="foil" d="M44 74h11v17l-5-4-6 4Z"/>',
    gala:'<path d="M24 22l10 33q6 13 12-2l1-33Zm16 39 4 22m-10 1 20-3M76 22 66 55q-6 13-12-2l-1-33Zm-16 39-4 22m-10-2 20 3M50 14V5M33 8l5 6m29-6-5 6"/><path class="foil" d="M32 43h11l-2 12-4-1Zm25 0h11l-5 11-4 1Z"/>',
    anniversary:'<circle cx="36" cy="58" r="24"/><circle cx="64" cy="58" r="24"/><path class="foil" d="M50 32C19 11 46 2 50 16 55 2 81 11 50 32Z"/>'
  };
  return `<svg aria-hidden="true" class="eventEmblem" viewBox="0 0 100 100" stroke="currentColor" fill="none" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">${marks[t.kind]||marks.anniversary}<path stroke="var(--accent)" d="M14 11v9m-4-4h8m66 54v13m-6-6h12M8 57v5m-2-2h5M83 7v7m-3-4h6"/></svg>`;
}
const photoFx={zoom:"Phóng nhẹ",drift:"Lướt ngang",shine:"Ánh sáng lướt qua",sway:"Đung đưa",still:"Ảnh tĩnh"};
const photoTones={natural:"Nguyên bản",warm:"Nắng ấm",film:"Màu phim",mono:"Đen trắng"};
const defaultPhotoFx=t=>Object.keys(photoFx)[(t.editionIndex??(t.id-1))%4];
function eventPainting(t){
  return Folio.painting(t.paper);
}
