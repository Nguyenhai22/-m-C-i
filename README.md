# Trang Web Đám Cưới — Hoàng Nam & Thu Hà (18 • 04 • 2027)

> **Chế độ bảo vệ nội dung:** Khách truy cập **không thể chỉnh sửa** ảnh hay chữ trên web. Chỉ mình bạn cập nhật trực tiếp bằng cách **chép file & đổi tên vào thư mục `media/`**!

## Cách cập nhật ảnh, video, nhạc & QR (không cần mở code)
Chỉ cần chép file của bạn vào đúng thư mục con trong `media/` và giữ đúng tên file:

| Thư mục | Tên file | Chức năng trên web |
| :--- | :--- | :--- |
| `media/1-anh-bia/` | `hero.jpg` | Ảnh nền lớn Hero Banner |
| `media/2-chan-dung/` | `chu-re.jpg`, `co-dau.jpg` | Ảnh chân dung Chú rể & Cô dâu |
| `media/3-chuyen-tinh/` | `moc-1.jpg` ... `moc-4.jpg` | 4 ảnh mốc Chuyện tình yêu |
| `media/4-album/` | `1.jpg`, `2.jpg`, ... `24.jpg` | Album Hạnh Phúc (tự nhận thêm ảnh mới!) |
| `media/5-ma-qr/` | `qr-chu-re.png` (`.jpg`), `qr-co-dau.png` (`.jpg`) | Mã QR Hộp mừng cưới |
| `media/6-video/` | `phim-cuoi.mp4` | Video phim cưới (tự thay slideshow!) |
| `media/7-nhac-nen/` | `nhac-cuoi.mp3` | Nhạc cưới riêng (tự thay nhạc Piano!) |

Sau khi chép file mới, nhấn **F5 (hoặc Ctrl + F5)** trên trình duyệt là web tự cập nhật.

## Chỉnh nội dung chữ (tên, ngày cưới, địa chỉ, STK)
Mở file [js/config.js](js/config.js) để chỉnh sửa thông tin chữ, link bản đồ Google Maps, hoặc dán link YouTube/Vimeo cho mục Phim cưới.

## Gửi link mời cá nhân hóa riêng từng khách
- Mặc định khi mở web: khách sẽ nhập **Tên** và chọn **Khách của Chú Rể / Cô Dâu / Hai Đứa** để mở phong bì. Khách cũng có thể xem thiệp ngay mà không cần nhập tên.
- Nếu muốn gửi link có sẵn tên từng người (bỏ qua bước nhập tên):
  - `http://ten-mien-cua-ban/?guest=Anh+Minh+%26+Chị+Lan&side=groom`
  - `side=groom` (Nhà Trai) | `side=bride` (Nhà Gái) | `side=both` (Bạn chung)

## Phản hồi của khách
Trang tĩnh chỉ lưu lời chúc và thông tin tham dự trong trình duyệt của khách. Sau khi lưu, khách bấm **Sao chép phản hồi** rồi gửi qua ứng dụng nhắn tin cho cô dâu hoặc chú rể. Số điện thoại chỉ xuất hiện trong nội dung để sao chép.

## Trước khi gửi thiệp
Kiểm tra tên hai gia đình, ngày giờ, địa chỉ, liên kết chỉ đường, số liên hệ, thông tin tài khoản và lời chúc mẫu trong `js/config.js`. Dùng máy chủ web khi cần tự nhận các tệp bổ sung trong `media/`.

## Hiệu ứng
Bấm nút ánh sao ở góc trái để bật hoặc tắt hiệu ứng. Trình duyệt ghi nhớ lựa chọn này. Trong `js/config.js`, giá trị `motion: "on"` bật hiệu ứng cho lần đầu truy cập. Đổi thành `"system"` để theo cài đặt giảm chuyển động của thiết bị, hoặc `"off"` để tắt mặc định.
