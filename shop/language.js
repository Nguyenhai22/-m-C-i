// Translate UI copy only. Field values, receipts and customer-provided text stay intact.
(()=>{
  const toggle=document.getElementById("language");
  const wedding=window.DEFAULT_WEDDING_CONFIG?.shop;
  if(!toggle&&!wedding) return;
  let lang=wedding?.language||"vi";
  if(toggle){
    try{lang=localStorage.getItem("hn-lang")||"vi";}catch{}
    toggle.textContent=lang==="en"?"VI":"EN";
    toggle.setAttribute("aria-label",lang==="en"?"Tiếng Việt":"English");
    toggle.onclick=()=>{
      try{localStorage.setItem("hn-lang",lang==="en"?"vi":"en");location.reload();}
      catch{toggle.textContent="VI";}
    };
  }
  if(lang!=="en") return;
  document.documentElement.lang="en";
  if(toggle) document.title="Hải Nguyễn · Digital invitations";
  if(wedding){
    const c=window.DEFAULT_WEDDING_CONFIG;
    const pair=c.hero.coupleNames;
    c.hero.kicker="SAVE THE DATE";
    c.hero.quote="“Of all the days we’ve shared, this is the one we want to share with you.”";
    const formatted=new Date(c.hero.countdownTarget).toLocaleDateString("en-GB",{dateStyle:"full",timeZone:"Asia/Ho_Chi_Minh"});
    c.hero.summary=formatted;
    c.envelope.label="You are cordially invited";
    c.envelope.buttonText="Open invitation";
    c.envelope.subtitle="Touch the seal to open";
    const raw=location.hash==="#embedded"?parent.currentCardFields:location.hash.slice(1);
    let extras={};
    try{extras=JSON.parse(new URLSearchParams(raw).get("extra")||"{}")||{};}catch{}
    if(!extras.customNote) c.invitation.message="We’re delighted to celebrate this moment with our family and friends. We hope you can join us.";
    c.invitation.subtitle="Please join us to celebrate";
    c.story.title="OUR STORY";
    c.story.subtitle="A few moments that brought us here";
    c.story.milestones.forEach((m,i)=>{
      m.title=["The first meeting","Our first date","The proposal","The wedding"][i];
      if(!extras["story"+(i+1)])m.description=["It started with a conversation.","We began making time for each other.","One question, one happy yes.","Now we get to celebrate with you."][i];
    });
    c.events.title="TIME AND PLACE";
    c.events.subtitle="Join us for the celebration";
    if(wedding.dayLabel){
      c.events.items[0].time=formatted;
      c.events.items[0].buttonText="Directions";
      c.concierge.items[0].meta=formatted;
      c.concierge.items[0].title="Reception";
    }
    c.film.subtitle="A few moments from our journey";
    c.gallery.subtitle="Memories we want to share with you";
    c.rsvp.subtitle="Please let us know if you can make it.";
    c.gifts.subtitle="Your presence and warm wishes mean the world to us.";
    c.dressCode.subtitle="Soft colors are welcome.";
    c.concierge.title="GUEST INFORMATION";
    c.concierge.subtitle="Planning your visit";
    document.title=pair+" · Invitation";
  }
  const entries=`+ Tải ảnh bìa|+ Upload cover
+ Thêm nhiều ảnh vào album|+ Upload multiple photos
Lưu ảnh này cùng đơn hàng và hiển thị trên thiệp gửi khách|Save this cover with my order
‹ Thiệp của tôi|‹ My invitations
Mở thiệp ↗|View invitation ↗
người dự|attending
Khách dự|Attendees
Tải CSV ↓|Download CSV ↓
↻ Cập nhật|↻ Refresh
Đánh giá mẫu thiệp|Review this design
Tên hiển thị|Display name
Số sao|Rating
Cảm nhận|Your review
Đồng ý công khai tên và đánh giá sau khi duyệt|Publish my name and review after approval
Gửi đánh giá|Submit review
Tệp tải lên hoặc xóa có hiệu lực ngay. Để sửa riêng tư, bỏ chọn chia sẻ rồi lưu trước khi thay ảnh.|Uploads and removals take effect immediately. Turn off sharing and save before making private changes.
Chưa có phản hồi. Khi khách xác nhận trên thiệp, bạn sẽ thấy tên và số người tham dự tại đây.|When guests reply, their names and party sizes will appear here.
Không có phản hồi phù hợp.|No matching replies.
Xem thêm phản hồi ↓|More replies ↓
Bạn có thể mở lại đơn trong Thiệp của tôi. Kiểm tra tên người nhận, số tài khoản và số tiền trong ứng dụng ngân hàng trước khi chuyển khoản.|Find this order under My invitations. Verify the recipient, account number and amount in your banking app before paying.
Sao chép nội dung|Copy payment reference
Nhà trai|Groom’s side
Nhà gái|Bride’s side
Họ và tên *|Full name *
Số điện thoại|Phone number
XÁC NHẬN THAM DỰ|RSVP
Lời Chúc Yêu Thương|Guestbook
Sự hiện diện và lời chúc của bạn là món quà quý giá nhất với hai đứa.|Your presence and warm wishes mean the world to us.
Trân trọng kính mời|You are cordially invited
Mở Thiệp|Open invitation
Gửi xác nhận|Send RSVP
Đang gửi…|Sending…
Phản hồi chỉ lưu trên trình duyệt này. Hãy sao chép và gửi cho cô dâu hoặc chú rể để xác nhận.|Preview only. Your reply stays in this browser.
Quản trị cửa hàng|Store administration
Mã quản trị|Admin password
OTP nếu đã bật xác thực hai lớp|One-time code if two-factor authentication is enabled
Xem cửa hàng ↗|Visit store ↗
Tổng quan|Overview
Mẫu & giá|Designs and prices
Lịch sử giá|Price history
Đơn & thời hạn|Orders and rentals
Thanh toán|Payments
Khách hàng|Customers
Ưu đãi|Discounts
Đánh giá|Reviews
Bảo mật & vận hành|Security and operations
Doanh thu|Revenue
Hôm nay|Today
Tháng này|This month
Năm nay|This year
Tổng cộng|All time
Biểu đồ doanh thu|Revenue chart
Mẫu bán chạy|Best sellers
7 ngày|7 days
12 tháng|12 months
5 năm|5 years
Xem đơn và thời hạn thuê →|View orders and rentals →
Thư viện thiệp|Invitation library
Tìm theo tên hoặc mã mẫu|Search by name or ID
Dòng thiệp|Category
Chỉ hiện mẫu đã đổi giá|Only show changed prices
Giá mới (đồng)|New price (VND)
Lịch sử mẫu này|Price history for this design
Tài khoản khách hàng|Customer accounts
Tìm theo email|Search by email
Khóa|Block
Lưu|Save
Mã|Code
Giảm %|Discount %
Đến hết ngày|Expiry date
Thêm mã|Create code
Tạm ngưng|Pause
Bật mã|Enable
Quản lý thuê thiệp|Manage rentals
Đang thuê|Rented
Chờ duyệt|Pending
Gia hạn|Extend
Mở lại|Resume
Mọi trạng thái|All statuses
Cập nhật danh sách|Refresh list
Đánh giá của người mua|Verified reviews
Chưa có đánh giá từ đơn đã thanh toán.|No reviews from paid customers yet.
Xác thực hai lớp|Two-factor authentication
Mã xác nhận của chủ cửa hàng|Store owner confirmation key
Tạo khóa thiết lập|Generate setup key
Sao lưu mỗi ngày|Daily backups
Tạo bản sao ngay|Back up now
Hoạt động gần đây|Recent activity
Bộ sưu tập|Collection
Giới thiệu|Our story
Hỏi đáp|FAQ
Cách đặt thiệp|How to order
Đăng nhập|Sign in
Đăng xuất|Sign out
Đã lưu|Saved
THIỆP MỜI TRỰC TUYẾN|DIGITAL INVITATIONS
Lời mời nhỏ,|A little note,
ngày thật to.|a big day.
Từ lễ cưới đến sinh nhật, chọn trong 290 mẫu thiệp và gửi lời mời bằng một đường link.|From weddings to birthdays, choose one of 290 invitations and share it with a single link.
Chọn thiệp|Browse designs
Khám phá bộ sưu tập|Browse collection
Mở menu|Open menu
Đóng menu|Close menu
Điều hướng chính|Main navigation
Tìm mẫu hợp gu|Find your style
So sánh 7 gói|Compare 7 plans
Phong cách & hiệu ứng|Styles & effects
Album yêu thích|Favourites
← Bộ sưu tập|← Collection
Mới lưu trước|Recently saved
Rê chuột lên thiệp để xem chuyển động|Hover over a design to preview motion
Nhấn giữ để xem nhanh · Chạm để mở thiệp|Hold for a quick preview · Tap to open
Theo dịp|By occasion
Album còn trống|Your album is empty
Xem tất cả mẫu →|See all designs →
Chạm vào trái tim trên mẫu bạn thích để lưu vào đây.|Tap the heart on a design to save it here.
Đã lưu vào album yêu thích|Saved to your favourites
Tìm mẫu hợp gu ↗|Find my style ↗
Mở thử thiệp|Preview invitation
Bộ sưu tập thiệp|The collection
Chọn ngẫu nhiên ↻|Surprise me ↻
Tất cả|All
Thiệp cưới|Wedding
Sinh nhật|Birthday
Thôi nôi|First birthday
Khai trương|Grand opening
Tốt nghiệp|Graduation
Tất niên|Year-end party
Kỷ niệm|Anniversary
Hồ anh đào|Cherry blossom lake
Địa Trung Hải|Mediterranean
Vườn hồng|Rose garden
Hồ sen đèn lồng|Lantern lake
Lụa đỏ|Red silk
Lãng mạn|Romantic
Tối giản|Minimal
Hoa lá|Botanical
Cổ điển|Classic
Hiện đại|Modern
Thử tên hai bạn|Preview your names
Thử tên và ảnh|Try a name & photo
Thử ảnh|Try photo
Đổi ảnh thử|Change photo
Ảnh thử chỉ ở trên máy bạn|Preview photos stay on this device
Vuốt xem mẫu|Swipe designs
Xem mẫu|Preview
Thử tên trên thiệp|Preview a name
Tên, mã mẫu, hiệu ứng…|Name, design number or effect…
Ví dụ: Minh Anh & Đức Huy|e.g. Anna & James
Tất cả mở đầu|All openings
Tất cả bố cục|All layouts
Tất cả hiệu ứng|All effects
Rút bưu thiếp|Postcard sleeve
Tháo dải lụa|Silk ribbon
Bóc ấn nổi|Embossed seal
Lật từng nan ảnh|Picture blinds
Xòe quạt giấy|Paper fan
Thắp đèn hoa đăng|Floating lanterns
Mở cổng hoa|Garden gate
Tráng dải ảnh|Film contact sheet
Cổng sắt dinh thự|Estate iron gate
Vén mạng voan lụa|Silk veil reveal
Ánh kim dập nổi|Foil shimmer
Đổi ảnh|Replace photo
Đổi video|Replace video
Xóa video|Remove video
Đổi nhạc|Replace audio
Xóa nhạc|Remove audio
Xác nhận xóa?|Confirm remove?
Ảnh chính & thông tin|Cover, portraits & QR
Video & nhạc nền|Video & music
Mở khóa từ gói|Unlocked from plan
Mọi mức giá|Any price
Dưới 199.000đ|Under ₫199,000
Từ 299.000đ|From ₫299,000
199.000đ – dưới 299.000đ|₫199,000 to under ₫299,000
Tiệm chọn lọc|Featured
Giá tăng dần|Lowest price
Giá giảm dần|Highest price
Đặt lại|Reset
Xóa bộ lọc ×|Clear filters ×
Trải nghiệm|Preview
+ So sánh|+ Compare
So sánh ngay|Compare now
Bỏ chọn|Clear
Xem thêm mẫu ↓|More designs ↓
QUY TRÌNH ĐƠN GIẢN|HOW IT WORKS
4 bước để có tấm thiệp ưng ý|Four steps to your invitation
Chọn & so sánh mẫu|Compare designs
Thử tên trực tiếp|Preview names
Điền thông tin lễ|Add event details
Nhận link chia sẻ|Get your link
Những dịp mình gặp nhau|Moments that bring us together
Khám phá các mẫu thiệp ↗|Browse invitations ↗
Hỗ trợ Zalo|Chat on Zalo
HỎI ĐÁP NHANH|HELP
Câu hỏi thường gặp|Frequently asked questions
Về bộ sưu tập ↑|Back to collection ↑
Về bộ sưu tập|Back to collection
Lên đầu trang|Back to top
Hiệu ứng|Effects
Thiệp mời điện tử Hải Nguyễn|Hải Nguyễn Digital Invitations
Chọn mẫu này|Choose this design
Ảnh của bạn|Your photo
+ Ảnh của bạn|+ Your photo
Thông tin|Details
Máy tính|Desktop
Điện thoại|Phone
Sao chép link|Copy link
Nhạc nghe thử|Music preview
Chọn nhạc nền|Choose music
Hộp nhạc|Music box
Acoustic dịu|Soft acoustic
Tắt nhạc|Mute
Thiệp của tôi|My invitations
Thiệp của bạn|Your invitation
Tên trên thiệp *|Name on invitation *
Loại thiệp|Event type
Ngày tổ chức *|Event date *
Giờ và địa điểm *|Time and venue *
Ngôn ngữ thiệp|Invitation language
Giao diện|Appearance
Theo giờ ngày và đêm|Automatic day and night
Ban ngày|Day
Ban đêm|Night
Hiệu ứng không gian|Atmosphere
Theo mẫu|Design default
Cánh hoa|Petals
Đom đóm|Fireflies
Tuyết rơi|Snow
Pháo hoa|Fireworks
Mở đầu|Opening
Phong bì|Envelope
Đoạn phim mở đầu|Film intro
Nhạc khi mở thiệp|Music on opening
Không nhạc nền|No music
▷ Nghe thử|▷ Listen
Ⅱ Dừng|Ⅱ Pause
+ Thông tin gia đình, quà mừng và lời ngỏ|+ Family, gifts and message
+ Liên hệ và lời mời riêng|+ Contact and message
Số điện thoại liên hệ|Contact number
Lời ngỏ riêng gửi khách mời|Personal note
Xem trước đơn|Review order
Quay lại|Back
Đặt mua|Order
Sửa nội dung|Edit details
Mã giảm giá|Discount code
Áp dụng|Apply
Tạo tài khoản|Create account
Đăng ký|Sign up
Mật khẩu|Password
Mật khẩu · ít nhất 10 ký tự|Password · 10 characters minimum
Đã có tài khoản|Already registered
Lưu đơn, chỉnh thiệp và theo dõi khách tham dự ở cùng một nơi.|Manage purchases, edit your invitations and track replies in one place.
Mở email để xác nhận tài khoản rồi quay lại đăng nhập.|Confirm your email, then come back to sign in.
HẢI NGUYỄN / TÀI KHOẢN|HẢI NGUYỄN / ACCOUNT
Chọn mẫu thiệp|Browse invitations
Bạn chưa đặt thiệp. Hãy chọn một mẫu để bắt đầu.|No orders yet. Pick a design to get started.
Chỉnh sửa thiệp|Edit invitation
Lưu thiệp|Save invitation
Xem trước|Preview
Về đơn|Back to order
Khách mời|Guests
Sẽ đến|Attending
Báo vắng|Declined
Có lời chúc|Messages
Tìm tên hoặc số điện thoại|Name or phone
Tất cả nhóm|All groups
Mới nhất|Newest
Cũ nhất|Oldest
Đông người nhất|Largest group
Phản hồi|Replies
Lượt xem thiệp|Views
Lượt nhận lời|Accepted
Lượt báo vắng|Declined
Cập nhật|Refresh
Tải CSV ↓|Download CSV ↓
Lễ thành hôn|Wedding ceremony
Lễ đính hôn|Engagement
Lễ ăn hỏi|Betrothal ceremony
Lễ vu quy|Bride’s wedding ceremony
Lễ tân hôn|Groom’s wedding ceremony
Tiệc báo hỷ|Wedding reception
Mời bạn nhập tên để nhận thiệp dành riêng cho mình|Enter your name for a personal greeting
Tên của bạn|Your name
Bạn là khách của ai?|Whose guest are you?
Chú rể|Groom
Cô dâu|Bride
Cả hai|Both
Mở thiệp cưới|Open invitation
Xem thiệp không cần nhập tên|Continue without a name
Lời Ngỏ|Invitation
Chuyện Tình|Our story
Phim Cưới|Film
Lịch Trình|Schedule
Xác Nhận|RSVP
Mừng Cưới|Gifts
Ngày|Days
Giờ|Hours
Phút|Minutes
Giây|Seconds
Xác nhận tham dự|RSVP
Tải thiệp mời (PNG)|Download invitation (PNG)
LỜI NGỎ|OUR INVITATION
Gửi những người thân yêu và bạn bè quý mến,|Dear family and friends,
Nhà Trai|Groom’s side
Nhà Gái|Bride’s side
Bạn chung|Mutual friends
Hai gia đình|Both families
THƯỚC PHIM HẠNH PHÚC|OUR WEDDING FILM
LỊCH TRÌNH HÔN LỄ|WEDDING SCHEDULE
THỜI GIAN & ĐỊA ĐIỂM|WHEN AND WHERE
Xem bản đồ chỉ đường|Get directions
Xem bản đồ|Directions
Bản đồ trực tiếp|Map
Lưu vào lịch (.ics)|Save to calendar (.ics)
QUY CHUẨN TRANG PHỤC|DRESS CODE
ALBUM HẠNH PHÚC|OUR ALBUM
Tổng số người tham dự|Party size
1 người (Chỉ mình tôi)|1 person (just me)
Tham dự *|Attendance *
Sẽ đến chung vui|I will attend
Rất tiếc bận mất rồi|I cannot attend
Lời chúc gửi tới cô dâu & chú rể|A note to the couple
Lưu phản hồi|Save reply
Gửi xác nhận|Send RSVP
Đã gửi xác nhận. Cảm ơn bạn!|Thank you for your RSVP!
Phản hồi sẽ được gửi cho cô dâu chú rể. Lời chúc hiển thị trong sổ lưu bút.|Your RSVP goes to the couple. Your message appears in the guestbook.
Lời Chúc Yêu Thương|Guestbook
HỘP MỪNG CƯỚI|WEDDING GIFTS
Gửi lời chúc|Send wishes
Sao chép STK|Copy account number
Cảm ơn bạn đã trở thành một phần trong ngày hạnh phúc của chúng mình!|Thank you for being part of our special day!
Bố mẹ Nhà Trai|Groom’s parents
Bố mẹ Nhà Gái|Bride’s parents
Tên chủ TK Chú rể|Groom’s account holder
Tên chủ TK Cô dâu|Bride’s account holder
Ngân hàng Cô dâu|Bride’s bank
Ngân hàng Chú rể|Groom’s bank
STK Chú rể|Groom’s account number
STK Cô dâu|Bride’s account number
Hiệu ứng mở thiệp|Opening style
Mở link thiệp cho khách mời|Publish for guests
Ảnh, phim & âm nhạc|Photos, video and music
Chờ thanh toán|Awaiting payment
Đang chia sẻ|Published
Tạm dừng|Paused
Hết hạn|Expired
Bản nháp|Draft
Kiểm tra thanh toán ↻|Check payment ↻
+ Thêm|+ Add
Thay tệp|Replace
Xóa|Remove
Ảnh bìa|Cover photo
Tải thêm|Load more
Cánh hoa rơi|Falling petals
Bong bóng ánh sáng|Bubbles
Bướm giấy bay|Butterflies
Sao lấp lánh|Starlight
Tim pastel nổi|Hearts
Lá xuân đung đưa|Spring leaves
Dải sáng lụa|Silk ribbons
Hạt kim tuyến|Glitter
Hoa đào xoay|Blossoms
Vòng hào quang|Halos
Cánh cửa vòm|Arched doors
Rèm lụa đôi|Silk curtains
Thư gấp 3 cánh|Trifold letter
Phong bì sáp|Wax seal
Khung vòm|Arch
Tối giản chữ|Minimal type
Bìa tạp chí|Magazine
Bộ cưới mới|New wedding designs
Xuân hoa nở|Spring blossoms
Nắng mùa hè|Summer light
Thu hoài niệm|Autumn memories
Dạ tiệc mùa đông|Winter gala
Phong cách điện ảnh|Cinematic
Ảnh lấy liền|Instant photo
Lật trang|Page turn
Nhật báo|Newspaper
Tinh tú|Starlight
Ảnh tức thì|Instant print
Song hỷ|Double happiness
Vườn thơ|Poetry garden
Điện ảnh|Cinema
Tạm dừng|Pause
Phát trình chiếu|Play slideshow
Màu & ảnh|Color & art
Tông màu|Color
Hồng|Pink
Đỏ son|Vermilion
Vàng mật|Honey
Xanh lá|Green
Xanh biển|Blue
Tím|Purple
Hình bìa|Cover
Ảnh chụp|Photography
Tranh vẽ|Illustration
6 phong cách · 10 bộ sưu tập cưới|6 styles · 10 wedding collections
Bộ sưu tập cưới cao cấp|Signature weddings
Cao cấp|Premium
Bán chạy|Best sellers
Vừa xem|Recently viewed
Xem thiệp nổi bật|Preview featured design
Tạo lời mời riêng cho từng khách|Personalize a guest link
Tên khách mời|Guest name
Ví dụ: Gia đình bác Minh|For example, the Nguyen family
Cách xưng hô|Greeting
Gia đình|Family
Bạn bè|Friends
Đồng nghiệp|Colleagues
Nhóm khách|Guest group
Lời mời|Invitation message
Tên và lời mời sẽ nằm trong liên kết. Chỉ chia sẻ với người nhận.|The link contains the name and message. Share it only with your guest.
Sao chép link riêng|Copy guest link
Có ảnh|With photos
Đã sao chép link riêng.|Guest link copied.
THIỆP CƯỚI & SỰ KIỆN|WEDDINGS & CELEBRATIONS
Ngày mình|The day we
thành đôi|say I do
290 mẫu thiệp từ 99.000đ đến 399.000đ. Mở thử để chọn kiểu chuyển cảnh bạn thích.|290 invitations from ₫99,000 to ₫399,000. Open a design to preview its entrance.
Tắt hiệu ứng|Disable effects
Bật hiệu ứng|Enable effects
Đường dẫn riêng|Custom invitation link
Tên đường dẫn|Link name
Dùng ảnh bìa của tôi khi chia sẻ link riêng|Show my cover when sharing the custom link
Nhập tên không dấu, dùng gạch nối giữa các từ. Để trống để dùng link mặc định. Khi đổi tên, link ngắn cũ sẽ dừng hoạt động.|Use letters, numbers and hyphens. Leave this blank for the default link. Changing the name disables the previous short link.
Ai có đường dẫn đều xem được thiệp. Zalo và Facebook có thể giữ bản xem trước sau khi bạn đổi ảnh.|Anyone with this link can view your invitation. Zalo and Facebook may retain a preview after you change the photo.
Khách hàng chia sẻ|Customer reviews`;
  const dict=new Map(entries.split("\n").map(row=>row.split("|")));
  if(toggle){
    const copy=(selector,list)=>document.querySelectorAll(selector).forEach((node,i)=>{if(list[i])node.textContent=list[i];});
    if(document.body.classList.contains("adminBody"))document.title="Hải Nguyễn · Store administration";
    copy(".step-card p",["Explore 290 invitations. Save your favorites and compare up to three designs.","Preview names and dates on a phone or desktop.","Choose your celebration, then enter the time and venue.","Sign in and place your order. Open My invitations after payment to edit and share."]);
    copy("#about p:not(.label)",["A song, a baby’s first portrait or a graduation day can begin an invitation. Hải Nguyễn brings your story to life, from the first preview to the messages your guests leave."]);
    copy(".faq-list summary",["What can I customize?","How long is my invitation valid?","Where do I change photos and music?","Can I preview on mobile?","Can I share a preview?","Is there a night mode?"]);
    copy(".faq-list p",["Personalize names, dates, photos, venue, message and music.","The default rental is 30 days from payment confirmation. Contact the store with your order number to extend.","Open My invitations, select a paid order and choose Edit invitation. All plans include 50 instrumentals. Upload an MP3, M4A, WAV or OGG file up to 12 MB on plans from ₫149,000.","Use the phone preview inside any design.","Copy the preview link and share it with family or friends.","Choose daytime, nighttime or automatic mode based on your guest’s local time."]);
  }
  function localize(text){
    const key=text.trim().replace(/\s+/g," ");
    if(!key||!/[a-zA-ZÀ-ỹ]/.test(key)) return text;
    const result=dict.get(key)||key.replace("‹ Thiệp của tôi","‹ My invitations")
      .replace("phản hồi · ","replies · ").replace(" người tham dự"," guests attending")
      .replace("đơn đã thanh toán","paid orders").replace("người dự · ","guests · ").replace(" phản hồi"," replies")
      .replace("Hạn thuê ","Expires ").replace("Sẽ đến · ","Attending · ").replace(/^▷ Mở thử thiệp$/,"▷ Preview")
      .replace(/^(\d+) mẫu thiệp/,"$1 designs").replace(/^(\d+) lời chúc$/,"$1 messages")
      .replace(/^(\d+)[+]? người$/,"$1 guests").replace(/^Đơn NG-/,"Order NG-")
      .replace("ngày từ khi xác nhận thanh toán","days from payment confirmation")
      .replace(/^Trân trọng kính mời bạn đến dự .+$/,"We invite you to celebrate with us")
      .replace(/^Thiệp mời lễ .+$/,"You are invited");
    return result!==key?text.replace(text.trim(),result):text;
  }
  function translate(root){
    if(root.nodeType===3){
      if(!root.parentElement||root.parentElement.closest("script,style,textarea,code,.guestName,.guestDetail,.reviewGrid p,.wish-text,[data-field='hero.coupleNames']"))return;
      const str=localize(root.data);
      if(str!==root.data){
        const el=root.parentElement;
        if(el.tagName==="OPTION"&&!el.hasAttribute("value"))el.value=el.textContent;
        root.data=str;
      }
      return;
    }
    if(root.nodeType!==1||root.matches("script,style,svg"))return;
    for(const attr of ["placeholder","aria-label","title"]){
      if(root.hasAttribute(attr))root.setAttribute(attr,localize(root.getAttribute(attr)));
    }
    for(const child of root.childNodes) translate(child);
  }
  translate(document.body);
  new MutationObserver(batch=>{
    for(const m of batch){
      if(m.type==="characterData")translate(m.target);
      else for(const node of m.addedNodes)translate(node);
    }
  }).observe(document.body,{subtree:true,childList:true,characterData:true});
})();
