/**
 * =========================================================================
 * CẤU HÌNH TRANG WEB ĐÁM CƯỚI (WEDDING CONFIG)
 * =========================================================================
 * Sửa nội dung ở đây và thay ảnh trong thư mục media/.
 */

window.DEFAULT_WEDDING_CONFIG = {
  // Giao diện màu sắc mặc định: 'ivory' | 'crimson' | 'rose' | 'emerald' | 'navy' | 'lavender'
  theme: "ivory",
  // "on" bật hiệu ứng mặc định, "system" theo thiết bị, "off" tắt.
  motion: "on",

  // 1. Màn hình mở đầu (Bìa phong bì 3D)
  envelope: {
    label: "Trân trọng kính mời",
    coupleNames: "Hoàng Nam & Thu Hà",
    dateText: "18 • 04 • 2027",
    buttonText: "Mở Thiệp",
    subtitle: "Chạm vào dấu sáp để mở lời mời trân trọng",
  },

  // 2. Phần mở đầu (Hero Banner)
  hero: {
    kicker: "SAVE THE DATE",
    coupleNames: "Hoàng Nam & Thu Hà",
    quote: "“Tình yêu không phải là nhìn nhau, mà là cùng nhau nhìn về một hướng.”",
    summary: "Chủ Nhật, ngày 18 tháng 04 năm 2027 | Tức ngày 12 tháng 03 năm Đinh Mùi",
    // ISO date dùng cho đồng hồ đếm ngược (năm-tháng-ngàyTgiờ:phút:giây)
    countdownTarget: "2027-04-18T11:30:00+07:00",
    // Thay ảnh bìa trong media/1-anh-bia/
    backgroundImage: "media/1-anh-bia/hero.jpg",
  },

  // 3. Lời ngỏ & Thông tin hai gia đình
  invitation: {
    title: "LỜI NGỎ",
    subtitle: "Trân trọng báo tin lễ thành hôn",
    greeting: "Gửi những người thân yêu và bạn bè quý mến,",
    message:
      "Sau một hành trình dài cùng nhau chia sẻ niềm vui và cả những thử thách, chúng mình đã quyết định bước sang một chương mới của cuộc đời. Sự hiện diện và lời chúc phúc của bạn chính là món quà ý nghĩa nhất đối với hai đứa trong ngày trọng đại này.",
    groomFamily: {
      sideLabel: "Nhà Trai",
      fatherLabel: "Ông:",
      fatherName: "Nguyễn Văn A",
      motherLabel: "Bà:",
      motherName: "Trần Thị B",
      address: "Số 12, Phố ABC, Quận Cầu Giấy, Hà Nội",
      roleLabel: "Chú rể",
      fullName: "Nguyễn Hoàng Nam",
      birthOrder: "Trưởng nam",
      photo: "media/2-chan-dung/chu-re.jpg",
    },
    brideFamily: {
      sideLabel: "Nhà Gái",
      fatherLabel: "Ông:",
      fatherName: "Lê Văn C",
      motherLabel: "Bà:",
      motherName: "Phạm Thị D",
      address: "Số 34, Đường XYZ, Huyện Sơn Động, Bắc Giang",
      roleLabel: "Cô dâu",
      fullName: "Lê Thu Hà",
      birthOrder: "Trưởng nữ",
      photo: "media/2-chan-dung/co-dau.jpg",
    },
  },

  // 4. Chuyện tình yêu (Love Story / Timeline)
  story: {
    title: "HÀNH TRÌNH CỦA CHÚNG MÌNH",
    subtitle: "Những cột mốc đáng nhớ trên con đường về chung một nhà",
    milestones: [
      {
        id: "m1",
        date: "05/2023",
        title: "Lần đầu gặp gỡ",
        description:
          "Một buổi chiều tình cờ, hai ánh mắt chạm nhau và câu chuyện của chúng mình bắt đầu từ những tin nhắn vu vơ.",
        image: "media/3-chuyen-tinh/moc-1.jpg",
      },
      {
        id: "m2",
        date: "10/2023",
        title: "Chính thức hẹn hò",
        description:
          "Sau vài tháng trò chuyện, chúng mình chính thức nắm tay nhau, cùng đi qua bao mùa nắng mưa.",
        image: "media/3-chuyen-tinh/moc-2.jpg",
      },
      {
        id: "m3",
        date: "12/2026",
        title: "Lời cầu hôn",
        description:
          "Dưới ánh đèn ấm áp, câu hỏi “Em làm vợ anh nhé?” đã nhận lại nụ cười và cái gật đầu hạnh phúc.",
        image: "media/3-chuyen-tinh/moc-3.jpg",
      },
      {
        id: "m4",
        date: "04/2027",
        title: "Về chung một nhà",
        description:
          "Và hôm nay, chúng mình trân trọng mời bạn đến chung vui trong ngày khởi đầu của gia đình nhỏ.",
        image: "media/3-chuyen-tinh/moc-4.jpg",
      },
    ],
  },

  // 5. Lịch trình hôn lễ (Wedding Events)
  events: {
    title: "LỊCH TRÌNH HÔN LỄ",
    subtitle: "Trân trọng kính mời quý khách đến tham dự và chung vui cùng hai gia đình",
    items: [
      {
        id: "e1",
        badge: "Nhà Gái",
        title: "Lễ Vu Quy",
        time: "08:00 – Thứ Bảy, ngày 17/04/2027",
        location: "Tư gia nhà gái – Số 34, Đường XYZ, Bắc Giang",
        mapUrl: "https://www.google.com/maps/search/?api=1&query=Sơn+Động,+Bắc+Giang",
        buttonText: "Xem bản đồ chỉ đường",
        isoStart: "20270417T080000",
        isoEnd: "20270417T100000",
      },
      {
        id: "e2",
        badge: "Nhà Trai",
        title: "Lễ Thành Hôn",
        time: "10:00 – Chủ Nhật, ngày 18/04/2027",
        location: "Tư gia nhà trai – Số 12, Phố ABC, Cầu Giấy, Hà Nội",
        mapUrl: "https://www.google.com/maps/search/?api=1&query=Cầu+Giấy,+Hà+Nội",
        buttonText: "Xem bản đồ chỉ đường",
        isoStart: "20270418T100000",
        isoEnd: "20270418T111500",
      },
      {
        id: "e3",
        badge: "Tiệc Cưới",
        title: "Tiệc Cưới Chung Vui",
        time: "11:30 – Chủ Nhật, ngày 18/04/2027",
        location: "Trung tâm Tiệc cưới Diamond Palace – Sảnh Ruby",
        mapUrl: "https://www.google.com/maps/search/?api=1&query=Diamond+Palace+Hà+Nội",
        buttonText: "Xem bản đồ chỉ đường",
        isoStart: "20270418T113000",
        isoEnd: "20270418T143000",
      },
    ],
  },

  // 6. Phim cưới / Video (Hỗ trợ MP4 tải lên, link YouTube, hoặc Film trình chiếu ảnh động mặc định)
  film: {
    eyebrow: "Wedding Film • 2027",
    title: "THƯỚC PHIM HẠNH PHÚC",
    subtitle: "Một vài khoảnh khắc chuyển động đầy cảm xúc trước ngày trọng đại.",
    // Dán link YouTube/Vimeo hoặc chép phim-cuoi.mp4 vào media/6-video/
    videoFile: "media/6-video/phim-cuoi.mp4",
    videoUrl: "",
    useHeroVideo: false,
    poster: "media/1-anh-bia/hero.jpg",
  },

  // 7. Album ảnh cưới (Gallery)
  gallery: {
    title: "ALBUM HẠNH PHÚC",
    subtitle: "Mỗi bức ảnh là một mảnh ký ức ngọt ngào mà chúng mình muốn lưu giữ mãi mãi.",
    // Thêm ảnh đánh số liên tiếp trong media/4-album/
    photos: [
      { id: "g1", src: "media/4-album/1.jpg", caption: "Khoảnh khắc nắng ấm" },
      { id: "g2", src: "media/4-album/2.jpg", caption: "Cùng bước bên nhau" },
      { id: "g3", src: "media/4-album/3.jpg", caption: "Nàng dâu rạng rỡ" },
      { id: "g4", src: "media/4-album/4.jpg", caption: "Chú rể lịch lãm" },
      { id: "g5", src: "media/4-album/5.jpg", caption: "Nắm tay trọn đời" },
      { id: "g6", src: "media/4-album/6.jpg", caption: "Điệu nhảy dưới ánh đèn" },
    ],
  },

  // 7. Xác nhận tham dự (RSVP)
  rsvp: {
    title: "XÁC NHẬN THAM DỰ",
    subtitle:
      "Để chúng mình có thể đón tiếp bạn một cách chu đáo nhất, vui lòng xác nhận sự hiện diện trước ngày 10/04/2027 nhé.",
    buttonText: "Lưu phản hồi",
    // Lời chúc mẫu hiển thị ban đầu trong sổ lưu bút
    initialWishes: [
      {
        name: "Minh Quân",
        side: "Nhà Trai",
        attendance: "Sẽ đến chung vui",
        guests: 2,
        wish: "Chúc Hoàng Nam và Thu Hà trăm năm hạnh phúc, luôn yêu thương và đồng hành cùng nhau nhé!",
        time: "18/12/2026",
      },
      {
        name: "Phương Thảo",
        side: "Nhà Gái",
        attendance: "Sẽ đến chung vui",
        guests: 1,
        wish: "Cô dâu xinh đẹp quá! Hẹn gặp hai bạn trong ngày vui rực rỡ tháng 4 tới nha ❤️",
        time: "19/12/2026",
      },
    ],
  },

  // 8. Hộp mừng cưới (QR Code)
  gifts: {
    title: "HỘP MỪNG CƯỚI",
    subtitle:
      "Tình cảm và lời chúc của bạn là điều quý giá nhất. Nếu ở xa không thể đến trực tiếp, bạn có thể gửi lời chúc từ xa đến hai đứa tại đây.",
    groomCard: {
      title: "Mừng cưới Chú Rể",
      bank: "Vietcombank",
      accountNumber: "0123 4567 8910",
      accountName: "NGUYEN HOANG NAM",
      // Thả ảnh vào media/5-ma-qr/qr-chu-re.png (hoặc .jpg) là web tự hiện!
      qrImage: "media/5-ma-qr/qr-chu-re.png",
    },
    brideCard: {
      title: "Mừng cưới Cô Dâu",
      bank: "Techcombank",
      accountNumber: "1903 9876 5432",
      accountName: "LE THU HA",
      qrImage: "media/5-ma-qr/qr-co-dau.png",
    },
  },

  // Dress Code Palette (Mã trang phục)
  dressCode: {
    eyebrow: "Attire & Palette",
    title: "QUY CHUẨN TRANG PHỤC",
    subtitle:
      "Để khung hình kỷ niệm của chúng mình thêm hài hòa và tinh tế, kính mời quý khách ưu tiên các sắc thái thanh lịch dưới đây.",
    palette: [
      { name: "Ivory", hex: "#F7F3EC", desc: "Kem ngà" },
      { name: "Champagne", hex: "#DECAA6", desc: "Vàng sâm panh" },
      { name: "Taupe", hex: "#B59F8D", desc: "Nâu be trầm" },
      { name: "Obsidian", hex: "#1E1D1B", desc: "Đen thanh lịch" },
    ],
  },

  // Đón tiếp & Lưu ý (Wedding Concierge)
  concierge: {
    eyebrow: "Wedding Concierge",
    title: "ĐÓN TIẾP & LƯU Ý",
    subtitle: "Một vài thông tin nhỏ để sự hiện diện của quý khách được trọn vẹn và thư thái nhất.",
    items: [
      {
        title: "Đón khách & Bãi đỗ xe",
        detail: "Sảnh Ruby có khu vực đón khách riêng và bãi đỗ ô tô rộng rãi (Valet Parking) ngay trước sảnh chính.",
        meta: "Mở cửa đón khách từ 11:00",
      },
      {
        title: "Lưu trú cho khách ở xa",
        detail: "Quý khách từ Bắc Giang hoặc các tỉnh khác có thể nghỉ tại khách sạn đối tác cách Diamond Palace khoảng 5 phút di chuyển.",
        meta: "Hỗ trợ đặt phòng ưu đãi",
      },
      {
        title: "Liên hệ hỗ trợ",
        detail: "Nếu cần chỉ đường hoặc hỗ trợ trong ngày lễ, vui lòng liên hệ người phụ trách đón tiếp của hai gia đình.",
        meta: "Hotline: 0912 345 678",
      },
    ],
  },

  // 9. Chân trang (Footer)
  footer: {
    thankYou: "Cảm ơn bạn đã trở thành một phần trong ngày hạnh phúc của chúng mình!",
    signature: "Hoàng Nam & Thu Hà • Forever & Always",
  },
};
