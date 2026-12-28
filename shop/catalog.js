const groups = ["Lãng mạn", "Tối giản", "Hoa lá", "Cổ điển", "Hiện đại"];
const groupKeys = ["romantic", "minimal", "garden", "heritage", "modern"];
const groupDescriptions = [
  "Hồng phấn, vòm cong & sắc ấm ngọt ngào",
  "Trắng ngà, ghi ấm & đường nét tinh gọn",
  "Xanh thảo mộc, lá mềm & ánh sáng vườn sớm",
  "Cam đất, kem lụa & khung vàng cổ điển",
  "San hô, xanh trời & bố cục tạp chí tươi mới"
];

const collections = [
  ["Nắng trong vườn", "Lá thư tháng Tư", "Hẹn giữa mùa hoa", "Dưới giàn hồng", "Khúc tình ca", "Khoảnh khắc vàng", "Mây hồng", "Chạm khẽ", "Lời yêu đầu", "Đôi mình"],
  ["Chiều hổ phách", "Sương sớm", "Ngày tinh khôi", "Nét thanh", "Một đường tơ", "Lụa ngà", "Trăng non", "Trang mới", "Nếp lụa", "Ánh bạc"],
  ["Vườn ô liu", "Cành nguyệt quế", "Cúc họa mi", "Mùa cẩm tú", "Dương xỉ", "Lộc biếc", "Hoa dại", "Nhành hương", "Mộc lan", "Cỏ tháng Năm"],
  ["Thư dấu son", "Giấy dó", "Bản sonata", "Tiệc trà", "Lời ước xưa", "Lụa hổ phách", "Nắng chiều", "Chiều kinh kỳ", "Bưu thiếp", "Bên cửa sổ"],
  ["Dải san hô", "Phố nắng", "Sắc lam", "Quỹ đạo", "Nắng cam", "Phố hồng", "Chấm bi", "Xanh mây", "Điệu valse", "Sau hoàng hôn"]
];

const layouts = [
  "arch",       // Khung vòm lồng ảnh
  "minimal",    // Tối giản chữ lồng lớn
  "medallion",  // Huy chương / khung tròn thảo mộc
  "champagne",  // Kem ngọc trai viền vàng kép (sáng, không đen)
  "poster",     // Ảnh tràn viền phủ sáng pastel
  "split",      // Chia đôi tương phản màu sáng
  "magazine",   // Bìa tạp chí với con số ngày lớn
  "heirloom",   // Thiệp dập nổi & dấu sáp tròn
  "polaroid",   // Hai lớp ảnh chồng & cuống vé mời
  "duotone"     // Khối hình học hiện đại cắt góc
];

const layoutLabels = {
  arch: "Khung vòm",
  minimal: "Tối giản chữ",
  medallion: "Huy chương",
  champagne: "Ngọc trai",
  poster: "Áp phích",
  split: "Chia đôi",
  magazine: "Tạp chí",
  heirloom: "Dập nổi",
  polaroid: "Ảnh chồng",
  duotone: "Mảng màu"
};

const openingModes = ["envelope", "curtain", "doors", "fold", "bloom", "camera", "book"];
const openingLabels = {
  envelope: "Phong bì sáp",
  curtain: "Rèm lụa đôi",
  doors: "Cánh cửa vòm",
  fold: "Thư gấp 3 cánh",
  bloom: "Hoa nở tâm", camera:"Ảnh lấy liền", book:"Lật trang"
};

const coverModes = ["split", "reverse", "floating", "stacked", "arched"];
const coverLabels = {
  split: "Chia đôi",
  reverse: "Đảo bên ảnh",
  floating: "Thẻ kính nổi",
  stacked: "Ảnh trên rộng",
  arched: "Khung vòm"
};

const heroModes = ["centered", "left-editorial", "right-editorial", "arch-frame", "pastel-card"];
const heroLabels = {
  centered: "Giữa cổ điển",
  "left-editorial": "Căn trái",
  "right-editorial": "Căn phải",
  "arch-frame": "Vòm ánh sáng",
  "pastel-card": "Thẻ kem mờ"
};

const flowModes = ["classic", "photo-first", "story-lead", "event-first", "modern-mix"];
const flowLabels = {
  classic: "Cổ điển (Lời ngỏ → Chuyện)",
  "photo-first": "Ảnh trước (Album → Phim)",
  "story-lead": "Kể chuyện trước",
  "event-first": "Lịch trình trước",
  "modern-mix": "Hiện đại (Phim → Album)"
};

const fontModes = ["calligraphy", "editorial", "magazine", "clean-modern", "classic-serif"];
const fontLabels = {
  calligraphy: "Thư pháp mềm",
  editorial: "Serif thanh mảnh",
  magazine: "Tạp chí đậm",
  "clean-modern": "Hiện đại tinh gọn",
  "classic-serif": "Cổ điển cân đối"
};

const coupleModes = ["side-by-side", "stacked-cards", "arch-duet", "oval-medallion"];
const coupleLabels = {
  "side-by-side": "Song song",
  "stacked-cards": "Thẻ ngang đôi",
  "arch-duet": "Cặp khung vòm",
  "oval-medallion": "Khung tròn"
};

const eventsModes = ["grid-cards", "vertical-timeline", "pill-bordered", "ticket-cards"];
const eventsLabels = {
  "grid-cards": "Lưới 3 cột",
  "vertical-timeline": "Lịch trình dọc",
  "pill-bordered": "Thẻ bo tròn",
  "ticket-cards": "Cuống vé mời"
};

const countdownModes = ["glass-pills", "minimal-line", "round-medals", "soft-blocks"];
const headerModes = ["transparent-top", "glass-pill", "minimal-bar", "centered-brand"];
const galleryModes = ["classic", "polaroid", "arch-grid", "circle-grid", "mosaic"];
const galleryLabels = {
  classic: "Lưới 3 cột",
  polaroid: "Ảnh nghiêng",
  "arch-grid": "Khung vòm",
  "circle-grid": "Khung tròn",
  mosaic: "Tạp chí xen kẽ"
};

const storyModes = ["timeline", "grid-two", "horizontal", "scrapbook"];
const storyLabels = {
  timeline: "Trục thời gian",
  "grid-two": "Lưới 2 cột",
  horizontal: "Thẻ ngang",
  scrapbook: "Sổ lưu bút"
};

const surfacePatterns = ["wash", "linen", "stripe", "dots", "archlines"];

const kickers = [
  "THIỆP THÀNH HÔN",
  "SAVE THE DATE",
  "LỄ VU QUY",
  "TRÂN TRỌNG KÍNH MỜI",
  "HẸN NGÀY CHUNG ĐÔI",
  "THƯ MỜI HÔN LỄ",
  "NGÀY ĐÔI MÌNH",
  "CHUNG ĐÔI",
  "LỜI MỜI YÊU",
  "OUR WEDDING"
];

const palettes = [
  ["#f5d5cf", "#b86b72"],
  ["#ebe7df", "#8c8276"],
  ["#d5e2ca", "#5f8c66"],
  ["#eedbc6", "#b35a52"],
  ["#f8d3c8", "#d46c5c"]
];

const pictures = [
  "../media/4-album/1.jpg",
  "../media/4-album/2.jpg",
  "../media/4-album/3.jpg",
  "../media/4-album/4.jpg",
  "../media/4-album/5.jpg",
  "../media/4-album/6.jpg"
];

const effectNames = [
  "Cánh hoa rơi",
  "Bong bóng ánh sáng",
  "Bướm giấy bay",
  "Sao lấp lánh",
  "Tim pastel nổi",
  "Lá xuân đung đưa",
  "Dải sáng lụa",
  "Hạt kim tuyến",
  "Hoa đào xoay",
  "Vòng hào quang"
];

const symbols = ["❀", "○", "✧", "♥", "❧", "✦", "◌", "◈", "✿", "✽"];
const photoPositions = ["50% 20%", "50% 26%", "50% 15%", "50% 30%", "40% 22%", "60% 22%"];

const scenery = [
  { key: "blossom", name: "Hồ anh đào", color: "#993f56" },
  { key: "coast", name: "Địa Trung Hải", color: "#225681" },
  { key: "rose", name: "Vườn hồng", color: "#366147" },
  { key: "lotus", name: "Hồ sen đèn lồng", color: "#97382c" },
  { key: "silk", name: "Lụa đỏ", color: "#7b2837" }
];

const templates = Array.from({ length: 50 }, (_, i) => {
  const group = i % 5;
  const variant = Math.floor(i / 5);
  const layoutIndex = (group * 2 + variant * 3) % layouts.length;
  const layout = layouts[layoutIndex];
  const effectIndex = (group * 2 + variant * 7) % effectNames.length;
  const openingMode = openingModes[(group + variant * 2) % 5];
  const coverMode = coverModes[(group * 2 + variant * 3) % coverModes.length];
  const heroMode = heroModes[(group * 3 + variant) % heroModes.length];
  const flowMode = flowModes[(group + variant * 4) % flowModes.length];
  const fontMode = fontModes[(group * 2 + variant) % fontModes.length];
  const coupleMode = coupleModes[(group + variant * 3) % coupleModes.length];
  const eventsMode = eventsModes[(group * 2 + variant) % eventsModes.length];
  const countdownMode = countdownModes[(group + variant * 2) % countdownModes.length];
  const headerMode = headerModes[(group * 3 + variant) % headerModes.length];
  const galleryMode = galleryModes[(group * 3 + variant * 2) % galleryModes.length];
  const storyMode = storyModes[(group + variant * 3) % storyModes.length];
  const backdrop = scenery[(group + variant * 3) % scenery.length];
  return {
    id: i + 1,
    group,
    groupKey: groupKeys[group],
    variant,
    backdrop,
    layout,
    layoutLabel: layoutLabels[layout],
    openingMode,
    openingLabel: openingLabels[openingMode],
    coverMode,
    heroMode,
    flowMode,
    fontMode,
    coupleMode,
    eventsMode,
    countdownMode,
    headerMode,
    galleryMode,
    storyMode,
    surfacePattern: surfacePatterns[(group + variant * 2) % surfacePatterns.length],
    photoPos: photoPositions[(i + variant) % photoPositions.length],
    effectIndex,
    kicker: kickers[(group * 3 + variant * 7) % kickers.length],
    name: collections[group][variant],
    effect: effectNames[effectIndex],
    price: 99000 + (i % 4) * 30000
  };
});

const money = value => new Intl.NumberFormat("vi-VN", {
  style: "currency",
  currency: "VND",
  maximumFractionDigits: 0
}).format(value);

function escapeText(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

function makeMonogram(names) {
  const parts = String(names || "Hoàng Nam & Thu Hà")
    .split(/\s*[&+]\s*|\s+và\s+/i)
    .map(s => s.trim())
    .filter(Boolean);
  const first = parts[0] ? Array.from(parts[0].split(/\s+/).pop())[0] : "N";
  const second = parts[1] ? Array.from(parts[1].split(/\s+/).pop())[0] : "H";
  return escapeText((first + "&" + second).toUpperCase());
}

function splitCoupleNames(names) {
  const parts = String(names || "Hoàng Nam & Thu Hà")
    .split(/\s*[&+]\s*|\s+và\s+/i)
    .map(s => s.trim())
    .filter(Boolean);
  return {
    a: escapeText(parts[0] || "Hoàng Nam"),
    b: escapeText(parts[1] || "Thu Hà")
  };
}

function formatDateParts(rawDate) {
  if (rawDate && /^\d{4}-\d{2}-\d{2}$/.test(rawDate)) {
    const [y, m, d] = rawDate.split("-");
    return { day: d, month: m, year: y, full: `${d} · ${m} · ${y}` };
  }
  return { day: "18", month: "04", year: "2027", full: "18 · 04 · 2027" };
}

function invitation(t,details={}){
  const name=details.names||kinds[t.kind].example;
  const title=document.documentElement.lang==="en"?kinds[t.kind].en:kinds[t.kind].label;
  const date=formatDateParts(details.date).full;
  return '<div class="art folioTile">'+Folio.design(t.paper,{name,title,date})+'</div>';
}
