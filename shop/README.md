# Hải Nguyễn

## Kho riêng Cloudflare R2

Máy chủ Python lưu tệp khách hàng trên R2 nếu đã cấu hình. SQLite giữ đơn hàng, ngày hết hạn, phản hồi, dung lượng và mã tệp. Ảnh có sẵn của 290 mẫu vẫn nằm trong dự án. GitHub Pages chỉ chạy bản xem thử, không nhận tệp thật.

### Kết nối lần đầu

1. Trong [Cloudflare Dashboard](https://dash.cloudflare.com/), mở R2 Object Storage, tạo bucket `hai-nguyen-media` loại Standard. Có thể chọn vị trí Asia-Pacific. Giữ quyền đọc công khai ở trạng thái tắt.
2. Trong R2, chọn Manage API Tokens. Tạo [khóa S3](https://developers.cloudflare.com/r2/api/tokens/) có quyền Object Read & Write, giới hạn trong bucket vừa tạo. Chuẩn bị Account ID, Access Key ID và Secret Access Key. Không đưa khóa vào mã nguồn, JavaScript, chat hoặc Git.
3. Mở Terminal ở thư mục gốc dự án, dùng cùng tài khoản chạy máy chủ. Cài thư viện nếu cần rồi chạy trình thiết lập.

```powershell
python -m pip install -r shop/requirements.txt
python shop/setup_r2.py
python shop/setup_r2.py --check
```

Trình thiết lập dùng endpoint S3 mặc định của tài khoản, thử ghi, đọc một phần và xóa tệp ngẫu nhiên trước khi lưu. Tệp cấu hình nằm tại `~/.nep-giay/r2.dat` hoặc thư mục `NEP_DATA`. Trên Windows, DPAPI bảo vệ cấu hình theo tài khoản hệ điều hành. Trên Linux, tệp chỉ có quyền đọc và ghi của chủ sở hữu. Nếu đổi máy hoặc tài khoản Windows, hãy cấu hình lại.

Máy chủ triển khai bằng dịch vụ có thể đặt bốn biến bí mật `R2_ACCOUNT_ID`, `R2_BUCKET`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` thay cho tệp. Các biến môi trường được ưu tiên và phải đủ cả bốn. Khởi động lại máy chủ sau khi thiết lập.

```powershell
python shop/server.py
```

Trong quản trị, mục **Bảo mật & vận hành** hiển thị nơi lưu tệp và dung lượng. Dùng `--check` để thử kết nối thật. Khi chưa có cấu hình, hệ thống mới vẫn dùng SQLite. Máy chủ từ chối khởi động nếu đã có dữ liệu trên R2 mà thiếu cấu hình.

### Chuyển dữ liệu cũ và sao lưu

```powershell
python shop/setup_r2.py --inventory
```

Nếu có tệp cục bộ cần chuyển, dừng máy chủ rồi chạy `python shop/setup_r2.py --migrate`. Lệnh tạo bản sao SQLite trong thư mục backups rồi đối chiếu từng tệp đọc lại từ R2 trước khi đổi tham chiếu. Nếu gián đoạn, chạy lại để chuyển phần còn thiếu. Ảnh bìa, album, MP3, MP4, QR và ảnh đính kèm lời chúc dùng chung cơ chế này.

Máy chủ xác thực từng lượt đọc và chuyển tiếp dữ liệu, hỗ trợ đọc từng đoạn video. Băng thông máy chủ vẫn được sử dụng. Các tệp đã thay hoặc xóa được đưa vào hàng chờ dọn mỗi giờ. Thiệp hết hạn bị chặn truy cập nhưng giữ tệp để gia hạn. Chủ tiệm cần sao lưu độc lập cả SQLite lẫn bucket, vì bản sao SQLite sau khi chuyển không chứa nội dung tệp R2. Khi khôi phục bản cũ, kiểm tra đủ tệp và hàng chờ dọn trước khi chạy lại dịch vụ.

## Quyền lợi theo giá niêm yết

Giá tại thời điểm tạo đơn quyết định gói, trước khi áp dụng mã giảm giá. Đổi giá trong quản trị chỉ áp dụng cho đơn mới. Đơn cũ có `package_price` trống được giữ quyền tải tối đa 24 ảnh, MP3 và MP4. Ảnh bìa, hai chân dung và mã QR được tính riêng với album.

| Giá từ | Gói | Ảnh album | Quyền lợi thêm |
| --- | --- | ---: | --- |
| 99.000đ | Tinh khôi | 4 | Hiệu ứng, 50 bản hòa tấu, xác nhận tham dự |
| 149.000đ | Thanh nhã | 8 | Bảng màu, nhạc riêng tối đa 12 MB |
| 199.000đ | Ánh kim | 12 | Kiểu chữ, MP4 tối đa 40 MB |
| 249.000đ | Điện ảnh | 16 | Bố trí các phần, tùy chọn phim mở đầu và lịch tháng tương tác |
| 299.000đ | Dạ tiệc | 20 | Album kể chuyện theo chương và khung cảnh ở lịch hẹn |
| 349.000đ | Chân dung | 24 | Chuyện tình vuốt từng trang cho thiệp cưới, album lật trang và ảnh kết thiệp |
| 399.000đ | Dấu ấn | 24 | Bộ ba ảnh kỷ niệm và bố cục vòm lá vàng hoặc tạp chí |

### Hải Nguyễn Signature

Gói cưới Dấu ấn 399.000đ có ánh sáng theo giờ, lời chúc ngày cưới và bản tải PNG minh họa cùng chủ đề. Mức giá này áp dụng mặc định cho HN-259, HN-280 và bộ Signature. Khi quản trị viên đổi giá, đơn cũ giữ quyền lợi theo giá gói lúc mua. Cả gói Chân dung và Dấu ấn đều có tối đa 24 ảnh album.

10 mẫu HN-S01 đến HN-S10 dùng mã nội bộ 281–290 và giá niêm yết ban đầu 399.000đ. Xem cả bộ ở `/shop/#signatureShowcase`. Các nút thời điểm trong bản xem thử chỉ thay đổi khung xem hiện tại.

Ở chế độ tự động, thiệp cưới Dấu ấn dùng múi giờ Việt Nam. Buổi sáng bắt đầu lúc 6h, hoàng hôn từ 12h và buổi tối từ 18h. Lời chúc hiện suốt ngày cưới từ 0h đến trước 0h hôm sau, kể cả khi chủ thiệp chọn ánh sáng cố định. Bản gửi khách lấy ngày từ trường ngày cưới của đơn hàng.

Khi thay đổi quyền lợi, cập nhật `js/folio.js` cùng `shop/rentals.py` và chạy `node shop/check_catalog.cjs`, `python -m unittest discover -s shop`.

Chạy từ thư mục dự án với Python 3.10 trở lên.

```powershell
python -m pip install -r shop/requirements.txt
python shop/server.py
```

- Cửa hàng tại http://localhost:8765/shop/
- Trang quản trị tại http://localhost:8765/shop/admin.html
- Lần đầu chạy, máy chủ tạo mã quản trị trong tệp `.nep-giay/admin-key` thuộc thư mục người dùng. Trên Windows, đọc mã bằng `Get-Content "$env:USERPROFILE/.nep-giay/admin-key"`. Tệp này dành riêng cho chủ tiệm.

## Bộ sưu tập và khách mời

30 mẫu cưới từ HN-251 đến HN-280 thuộc 10 bộ sưu tập. Thứ tự bán chạy lấy tối đa 12 mã có đơn đã thanh toán. Danh sách vừa xem chỉ lưu 12 mã mẫu gần nhất trên trình duyệt.

Chủ thiệp mở Thiệp của tôi, chọn đơn đang hoạt động rồi mở mục Tạo lời mời riêng cho từng khách. Tên, nhóm và nội dung được ghi trong phần sau dấu # của liên kết. Bất kỳ ai có liên kết đều xem và thay đổi được nội dung này. Đây là cách cá nhân hóa lời chào, không xác thực danh tính người phản hồi.

Lời chúc là công khai trên thiệp. Ảnh gửi kèm được thu nhỏ trên thiết bị, mã hóa lại bằng Pillow trên máy chủ và lưu riêng trong cột rsvps.attachment của SQLite. Chủ tài khoản đăng nhập được xem khi đơn còn hạn và không bị tạm dừng. Ảnh tính vào hạn mức tài khoản, tối đa 300 ảnh mỗi đơn. Khi hết chỗ, khách có thể bỏ ảnh để gửi phản hồi. Ảnh vẫn có trong dữ liệu và bản sao lưu khi hết hạn thuê.

## Kiểm tra bộ thiệp

Chạy `node shop/check_catalog.cjs` ở thư mục gốc để kiểm tra mã mẫu, ảnh, màu giấy, độ tương phản giữa mực và giấy, hiệu ứng hiện bìa và dữ liệu chuyển sang bản xem trước. Bài kiểm tra chạy cục bộ, không cần máy chủ hoặc tài khoản. Chạy `python -B -m unittest discover -s shop` để kiểm tra phần máy chủ.

Khi thêm mẫu, giữ mã cũ để các đường dẫn đã gửi vẫn mở đúng thiệp. Cập nhật phạm vi mã và số mẫu dự kiến trong bài kiểm tra. Thiết kế bìa nằm trong `js/folio.js` và `css/folio.css`. Danh mục và thông tin từng dịp nằm trong `shop/catalog.js` và `shop/collections.js`.

## Tài khoản khách

**Thiệp của tôi** có tìm kiếm theo tên, mã đơn, mẫu, mục Cùng sửa, mẫu đã lưu, thông báo, hồ sơ và dung lượng sử dụng. Trái tim trước khi đăng nhập lưu trên trình duyệt. Khi đăng nhập, danh sách lấy từ tài khoản. Trong **Hồ sơ** có thể đổi mật khẩu và kết thúc những phiên khác của cửa hàng.

Để dùng Google và khôi phục mật khẩu, cấu hình URL chuyển hướng trong Supabase Auth khớp tuyệt đối với địa chỉ cửa hàng, ví dụ `http://127.0.0.1:8765/shop/`. Trên máy chủ công khai đặt `NEP_DOMAIN` trùng tên miền HTTPS. Khi đã cấu hình Google OAuth trong Supabase, cửa hàng tự hiển thị nút Google. Mở liên kết khôi phục bằng đúng trình duyệt đã gửi yêu cầu. Cả hai luồng sử dụng PKCE.

Máy chủ gọi Supabase Auth bằng địa chỉ dự án và khóa publishable trong `accounts.py`. Có thể thay giá trị mặc định bằng `SUPABASE_URL` và `SUPABASE_PUBLISHABLE_KEY`. Dùng email và mật khẩu từ 10 ký tự để đăng ký, xác nhận qua email rồi đăng nhập lại ở cửa hàng. Khi có tên miền, đặt Site URL trong Supabase Auth trỏ tới cửa hàng để khách quay lại đúng nơi sau khi xác nhận. Phiên đăng nhập có hiệu lực tối đa một giờ và kết thúc khi máy chủ khởi động lại.

## Nhận tiền và cấp quyền

1. Vào **Thanh toán** trong trang quản trị. Để bật VietQR, nhập đủ mã ngân hàng, số tài khoản và tên chủ tài khoản không dấu. Có thể dùng hướng dẫn chuyển khoản riêng. Để trống toàn bộ các trường thông tin nhận tiền để tạm ngừng nhận đơn.
2. Nhập mã xác nhận riêng từ `%USERPROFILE%\.nep-giay\payment-key` trên máy chủ khi lưu. Giữ kín cả hai tệp mã. Đơn đã tạo giữ nguyên giá, tài khoản và hướng dẫn ban đầu. Nếu có thay đổi bất thường, kiểm tra nhật ký, dừng nhận đơn và đối soát lại các đơn chưa thanh toán.
3. Trong **Đơn & thời hạn**, tra cứu theo email, tên, mã đơn hoặc tên mẫu. Kiểm tra tiền thực nhận trong ngân hàng trước khi bấm **Xác nhận tiền**. VietQR giúp điền thông tin chuyển khoản. Tiệm xác nhận thủ công.
4. Thời hạn mặc định là 30 ngày từ lúc xác nhận. Có thể chọn 1 đến 3650 ngày. Tạm dừng giữ nguyên mốc hết hạn. Gia hạn tính từ mốc hết hạn hoặc từ hiện tại nếu đã hết hạn, đồng thời gỡ tạm dừng. Bản nháp vẫn cần chủ thiệp bật chia sẻ. Các đơn cũ đã trả tiền chưa có hạn được cấp 30 ngày từ lần nâng cấp đầu tiên.

## Chỉnh thiệp

- Bản nháp nội dung lưu riêng cho từng người sửa. Khi mở lại có thể nạp hoặc bỏ nháp. Nhấn **Lưu thiệp** để ghi bản chính. Chủ thiệp có thể nạp lại 12 phiên bản nội dung gần nhất. Lịch sử không sao chép tệp hay thay đổi quyền chia sẻ.
- **Người cùng chỉnh sửa** cho phép một tài khoản đã đăng nhập cửa hàng cùng sửa nội dung và thay ảnh, nhạc hoặc phim trong gói. Mục **Cùng sửa** của người được cấp quyền hiển thị thiệp này. Chỉ chủ thiệp được xuất bản, sửa link riêng, thay thông tin nhận tiền mừng, quản lý thùng rác và xem danh sách phản hồi. Nếu có người lưu trước, hãy mở lại để kiểm tra thay đổi.
- **Đổi mẫu hoặc nhân bản** tạo biểu mẫu đơn mới cùng loại sự kiện. Sao chép tên, ngày, địa điểm, lời mời và các trường nội dung tương thích. Đơn mới có giá riêng. Không mang theo quyền lợi, thông tin ngân hàng, danh sách khách hay tệp của đơn trước.
- Tệp xóa bằng trình sửa nằm trong thùng rác 30 ngày và vẫn tính dung lượng. Thay trực tiếp một tệp sẽ đưa tệp cũ vào hàng chờ dọn. Với tệp lớn, giữ trình sửa mở để tiếp tục tải từng phần khi kết nối trở lại. Mỗi tài khoản tải một tệp lớn tại một thời điểm. Dữ liệu tải dở được dọn sau một giờ, bản nháp sau 30 ngày.

Mở **Thiệp của tôi → Sửa thiệp** trên đơn đã kích hoạt.

1. Trong **Nội dung**, chọn ngày và giờ. Kiểm tra dòng ngày giờ tiếng Việt dưới hai ô rồi nhập địa điểm. Nếu thiệp cũ đã ghi giờ ngay trong địa chỉ, hãy kiểm tra lại giờ trước khi gửi.
2. Mở **Kiểm tra** để xem các mục đã điền. Chạm vào một dòng để chuyển đến ô tương ứng. Giờ, ảnh bìa và lời ngỏ là tùy chọn.
3. Mở **Xem trước**, chọn phần muốn xem rồi bật **Chạm sửa**. Chạm vào vùng có viền nét đứt để quay về đúng ô nhập hoặc ảnh. Tắt **Chạm sửa** để thử tương tác như khách mời.

Để sửa riêng tư, vào **Chia sẻ**, bỏ chọn **Mở link thiệp cho khách mời** và lưu trước. Thêm hoặc xóa tệp có hiệu lực ngay. Bấm **Lưu thiệp** để lưu thứ tự album, bản nhạc đã chọn và thông tin lễ. Dùng **Xem trước** để kiểm tra. Chỉ gửi link mời cho khách dự lễ. Ai có link đều xem được nội dung đã chia sẻ, bao gồm thông tin mừng cưới và ảnh.

Mở biểu tượng nốt nhạc ở đầu cửa hàng hoặc vào **Thiệp của tôi → Chỉnh sửa → Nhạc**. Có 50 bản hòa tấu gốc được phát trên trình duyệt, hỗ trợ tìm tên không dấu và lọc theo phong cách. Bấm tên bài để nghe thử, bấm **Chọn** để dùng. Mỗi thiệp dùng một bản nhạc.

Ở trang xem mẫu, **Chọn nhạc từ máy** chỉ dùng tệp trong phiên xem thử. Sau khi mua gói từ 149.000đ, dùng **Tải nhạc lên** trong trình sửa, chọn tệp mà bạn có quyền sử dụng rồi bấm **Lưu thiệp**. Khách chạm mở thiệp hoặc bấm biểu tượng nhạc để nghe.

Ảnh được xử lý trên trình duyệt thành JPEG. Mỗi đơn có tối đa 24 ảnh album, một tệp nhạc MP3, M4A, WAV hoặc OGG tối đa 12 MB và một MP4 tối đa 40 MB. Khi thiệp hết hạn, máy chủ chặn link, ảnh, nhạc, phim, gửi phản hồi và chỉnh sửa. Các tệp đã tải về trước đó vẫn ở thiết bị khách.

## Lưu trữ và triển khai

Supabase hiện đảm nhận xác thực. Đơn, nội dung, tệp và phản hồi nằm trong `store.sqlite` ở thư mục dữ liệu trên máy chủ. Có thể đặt thư mục riêng bằng `NEP_DATA`. Sao lưu bằng SQLite backup và bảo vệ các bản sao như dữ liệu khách hàng. Hết hạn không tự xóa dữ liệu. Cần thống nhất chính sách xóa và lưu trữ trước khi kinh doanh.

Bản chạy cục bộ dùng Python, một tiến trình và phiên lưu trong bộ nhớ. Trước khi mở công khai, dùng máy chủ có lưu trữ bền vững, HTTPS, giới hạn truy cập trang quản trị, giới hạn tần suất ở proxy và sao lưu định kỳ. Đặt `NEP_HTTPS=1` khi dùng HTTPS qua proxy và đặt `NEP_ADMIN_KEY` dài, ngẫu nhiên, riêng biệt với mã thanh toán. Cấu hình proxy chuyển tiếp đúng Host và cho phép tải lên tối đa 40 MB. GitHub Pages chỉ phục vụ tệp tĩnh.

Kiểm thử với cơ sở dữ liệu tạm và xác thực mô phỏng bằng `python -B -m unittest discover -s shop -v`.

## Vận hành cửa hàng Hải Nguyễn

Giữ nguyên 50 mã cũ. Các mã 51–100 là các biến thể thiệp cưới, 101–130 sinh nhật, 131–150 thôi nôi, 151–170 khai trương, 171–185 tốt nghiệp, 186–200 tất niên, 201–220 kỷ niệm. Các biến thể dùng chung thành phần thiết kế. Trong **Mẫu & giá**, lọc theo dòng thiệp rồi chọn mã để xem trước. Đổi ngôn ngữ cửa hàng bằng EN hoặc VI. Ngôn ngữ thiệp là lựa chọn riêng của chủ đơn.

Trong **Tổng quan**, doanh thu tính từ giá đã trừ ưu đãi của đơn đã xác nhận, theo giờ Việt Nam. Các đơn cũ thiếu thời điểm thanh toán chỉ tính trong tổng và xếp hạng. Mã giảm giá áp dụng cho đơn mới, hết hiệu lực cuối ngày đã chọn. Mỗi khách có 256 MB ban đầu. Thay số MB trong **Khách hàng**. Khóa tài khoản không dừng các link đã phát, hãy dùng **Đơn & thời hạn** để dừng link.

Chỉ khách có đơn đã kích hoạt mới được gửi đánh giá. Trong **Thiệp của tôi**, mở đơn rồi chọn **Đánh giá mẫu thiệp**. Cửa hàng hiển thị tối đa 12 đánh giá được duyệt. Khách sửa bài phải duyệt lại.

### Bảo mật

Đăng nhập **Bảo mật & vận hành** với mã quản trị mạnh, xác nhận bằng mã riêng trong tệp payment-key. Nhập khóa thiết lập vào ứng dụng hỗ trợ TOTP, lưu bản dự phòng ngoại tuyến rồi nhập mã xác thực. Tất cả phiên quản trị sẽ kết thúc. Chờ mã 6 số kế tiếp để đăng nhập lại. Đồng bộ đồng hồ trên điện thoại và máy chủ. Không gửi khóa thiết lập, OTP hoặc mã quản trị cho người khác.

Nhật ký ghi lần đăng nhập, lần thất bại và cảnh báo khi quản trị viên đăng nhập từ IP mới. Nếu đặt sau proxy, địa chỉ quan sát được có thể là IP của proxy. Phân quyền thư mục dữ liệu cho tài khoản chạy dịch vụ. SQLite và bản sao chứa thông tin khách, tệp và khóa TOTP khi đã bật. Bảo vệ bằng mã hóa ổ đĩa và sao lưu ngoài máy chủ.

### Kết nối tùy chọn

Đặt các biến môi trường trên tiến trình máy chủ rồi khởi động lại. Không ghi bí mật vào Git hay JavaScript.

- NEP_DOMAIN nhận tên miền thuần, ví dụ thiep.example.com. Trỏ DNS và cấu hình HTTPS qua reverse proxy cho cả trang gốc và /shop/. Đặt NEP_HTTPS=1, kiểm tra NEP_ADMIN_KEY, cập nhật Site URL trong Supabase Auth. Tên miền được dùng cho URL chuẩn của cửa hàng.
- NEP_ZALO nhận số liên hệ Zalo chỉ gồm chữ số. Nút hỗ trợ xuất hiện khi có giá trị hợp lệ.
- NEP_SMTP_HOST, NEP_SMTP_PORT (mặc định 587), NEP_SMTP_USER, NEP_SMTP_PASSWORD, NEP_MAIL_FROM dùng cho SMTP STARTTLS. Chỉ cấu hình khi sẵn sàng gửi thư thật. Máy chủ kiểm tra mỗi giờ khi đang chạy, gửi nhắc khi còn tối đa 7 ngày và lưu trạng thái cho từng thời hạn. Thông báo trong tài khoản hoạt động độc lập với email.
- SEPAY_API_KEY là khóa hoàn toàn riêng cho webhook, tối thiểu 24 ký tự. SEPAY_GATEWAY phải khớp giá trị gateway từ SePay. SEPAY_BANK_CODE khớp mã ngân hàng VietQR của cửa hàng. Trong SePay, chọn nhận tiền vào, phương thức API Key và định dạng JSON. URL nhận là https://ten-mien-cua-ban/shop/api/webhooks/sepay. Bật thử trên hệ thống tách biệt, đối soát trước khi dùng thật. Xem [tài liệu SePay](https://docs.sepay.vn/tich-hop-webhooks.html).
- Đơn tự kích hoạt khi giao dịch vào có mã NG-<số đơn> duy nhất, đúng ngân hàng, tài khoản và số tiền. Đơn chưa khớp cần đối soát thủ công trong phần cảnh báo. URL webhook không được dùng lại khóa quản trị. Hệ thống không tự xác nhận gia hạn. Cần khởi động lại nếu đổi thông tin kết nối.

### Sao lưu và phục hồi

Máy chủ tạo bản sao SQLite trong thư mục backups thuộc NEP_DATA lúc chạy và mỗi ngày, giữ 7 bản tự động gần nhất. Nút **Tạo bản sao ngay** tạo bản riêng theo ngày. Mỗi bản được kiểm tra bằng PRAGMA quick_check. Dành đủ dung lượng cho cả tệp tải lên và bản sao. Để khôi phục, dừng ứng dụng, giữ một bản riêng của dữ liệu hiện có, thử mở bản sao trong một thư mục NEP_DATA biệt lập rồi mới thay store.sqlite trên máy chủ. Sao lưu riêng admin-key, payment-key và biến môi trường. Khôi phục dữ liệu cũ có thể làm mất giao dịch mới, cần đối soát lại ngân hàng trước khi mở bán.

## Link riêng và ảnh chia sẻ

Trong **Thiệp của tôi → Sửa thiệp → Chia sẻ → Đường dẫn riêng**, nhập 4 đến 54 ký tự gồm chữ thường không dấu, số và gạch nối. Lưu và bật chia sẻ. Ví dụ ở máy cục bộ là `http://localhost:8765/minh-anh`. Liên kết gốc theo mã thiệp vẫn chạy. Đường dẫn cũ bị giữ riêng cho đơn khi đổi tên. Tên đường dẫn ngắn dễ đoán, chỉ dùng khi chấp nhận thiệp công khai. Thông tin khách được đặt sau dấu #. Máy chủ xuất thẻ Open Graph cho đường dẫn riêng. Mặc định dùng ảnh hoa. Chỉ dùng ảnh bìa thật trong thẻ og:image nếu chủ thiệp chọn. Nền tảng chia sẻ có thể lưu bản xem trước.

Khi triển khai đặt NEP_DOMAIN, dùng HTTPS và chuyển tiếp cả /ten-thiep và /ten-thiep/cover.jpg cho máy chủ cửa hàng. Không dùng chuyển hướng tĩnh thay thế hai đường dẫn này. Kiểm tra trên tên miền thật sau khi DNS hoạt động.

## Vận hành

Khi đã bật xác thực hai lớp, cập nhật ngân hàng cần mã xác nhận của chủ cửa hàng và mã OTP chưa được sử dụng trong chu kỳ hiện tại. Lịch sử chỉ giữ phần cuối tài khoản và các mục thay đổi. Không đưa tệp dữ liệu và bản sao vào thư mục web.

Phục hồi thử vào một thư mục chưa tồn tại bằng PowerShell. Công cụ không ghi đè cơ sở dữ liệu hiện hành.

```powershell
$source = Get-ChildItem -LiteralPath "$HOME/.nep-giay/backups" -Filter '*.sqlite' | Sort-Object LastWriteTime -Descending | Select-Object -First 1
python shop/recover.py $source.FullName "$HOME/.nep-giay-recovery"
```

Nếu đã đặt NEP_DATA thì chọn thư mục backups dưới NEP_DATA. Kiểm tra kết quả, đối soát đơn mới và cấu hình tài khoản, MFA trước khi chuyển dịch vụ sang thư mục khôi phục. Giữ các mã quản trị và thanh toán an toàn riêng khỏi bản sao.

Nguồn ảnh chụp của trang chủ được liệt kê trong [photography.md](photography.md). Hiệu ứng tự bật mỗi lần vào cửa hàng hoặc mở thiệp. Nút ở chân trang điều khiển cửa hàng, nút ở góc thiệp điều khiển riêng lần xem hiện tại. Thiết bị yếu và máy đặt chế độ giảm chuyển động sẽ hiển thị ít hạt sáng hơn.
