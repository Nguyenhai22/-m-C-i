"""Time-limited invitations. All timestamps are UTC Unix seconds."""
import datetime
import json
import secrets
import time
from accounts import Problem

DAY = 86400
DEFAULT_DAYS = 30
SLOTS = {"cover","groom","bride","groomQR","brideQR","music","film"} | {f"photo{i}" for i in range(1,25)}
# IDs 1–3 predate the numbered catalog. Keep existing orders playable.
AUDIO = ("piano","box","acoustic",*(f"hn{n:02d}" for n in range(4,51)),"upload","off")


# A null package price identifies orders sold before the limits existed.
def album_limit(price):
    if price is None:
        return 24
    return 4 + 4 * sum(price >= threshold for threshold in (149000,199000,249000,299000,349000))


def check_slot(price,slot):
    if price is None:
        return
    if slot=="film" and price<199000:
        raise Problem(403,"Video MP4 dành cho gói từ 199.000đ.")
    if slot=="music" and price<149000:
        raise Problem(403,"Tự tải nhạc riêng (MP3/M4A/WAV/OGG) dành cho gói từ 149.000đ.")
    if slot.startswith("photo") and int(slot[5:])>album_limit(price):
        raise Problem(403,f"Gói này cho phép tối đa {album_limit(price)} ảnh album.")


def check_options(price,extra):
    for field,minimum,choices in (
        ("palette",149000,("rose","jade","iris","honey","sea")),
        ("font",199000,("calligraphy","editorial","magazine","clean-modern","classic-serif")),
        ("flow",249000,("photo-first","story-lead","event-first","modern-mix","classic")),
    ):
        if field in extra:
            if extra[field] not in choices:
                raise ValueError("Tùy chỉnh không hợp lệ.")
            if price is not None and price<minimum:
                raise Problem(403,"Tùy chỉnh này chưa có trong gói đã mua.")
    if price is None:
        return
    if extra.get("intro")=="movie" and price<249000:
        raise Problem(403,"Phim mở đầu dành cho gói từ 249.000đ.")
    if extra.get("music")=="upload":
        check_slot(price,"music")
    for slot in extra.get("album","").split(","):
        if slot in SLOTS:
            check_slot(price,slot)


def initialize_rentals(db, ensure_column):
    for name, spec in [
        ("package_price","INTEGER"), ("owner_id","TEXT"), ("owner_email","TEXT"), ("expires","INTEGER"),
        ("paused","INTEGER NOT NULL DEFAULT 0"), ("published","INTEGER NOT NULL DEFAULT 1"),
        ("version","INTEGER NOT NULL DEFAULT 0"), ("duration","INTEGER NOT NULL DEFAULT 30")
    ]:
        ensure_column(db,"orders",name,spec)
    db.executescript("""
        CREATE TABLE IF NOT EXISTS media(
            order_id INTEGER NOT NULL, slot TEXT NOT NULL,
            mime TEXT NOT NULL, content BLOB NOT NULL,
            PRIMARY KEY(order_id, slot)
        );
        CREATE TABLE IF NOT EXISTS shop_log(
            id INTEGER PRIMARY KEY, recorded INTEGER NOT NULL, event TEXT NOT NULL, note TEXT NOT NULL
        );
        CREATE INDEX IF NOT EXISTS orders_owner ON orders(owner_id);
    """)
    # Migrate paid links only once, including those issued before accounts existed.
    db.execute("UPDATE orders SET expires=? WHERE paid=1 AND expires IS NULL",
               (int(time.time())+DEFAULT_DAYS*DAY,))


def state(order):
    if not order["paid"]:
        return "pending"
    if not order["expires"] or order["expires"] <= time.time():
        return "expired"
    if order["paused"]:
        return "paused"
    return "active" if order["published"] else "draft"


def public_order(db, invite):
    row = db.execute("SELECT id,paid,expires,paused,published FROM orders WHERE invite=?", (invite,)).fetchone()
    if not row or not row["paid"]:
        raise Problem(404,"Thiệp chưa được kích hoạt.")
    status = state(row)
    if status == "expired":
        raise Problem(410,"Thiệp đã hết hạn. Chủ thiệp vui lòng liên hệ Hải Nguyễn để gia hạn.")
    if status != "active":
        raise Problem(403,"Thiệp đang tạm dừng chia sẻ.")
    return row


def owner_order(db, token, user, editable=False, *, shared=False):
    row = db.execute("""SELECT id,owner_id,paid,expires,paused,published,invite,version,package_price
                        FROM orders WHERE token=?""",(token,)).fetchone()
    if not row:
        raise LookupError()
    if row["owner_id"] or editable:
        if not user:
            raise Problem(401,"Vui lòng đăng nhập bằng tài khoản đã mua thiệp.")
        if row["owner_id"] != user["id"]:
            if not shared or not db.execute("""SELECT 1 FROM editors JOIN clients ON clients.uid=?
                WHERE order_id=? AND editors.uid=? AND clients.blocked=0""",
                (row["owner_id"],row["id"],user["id"])).fetchone():
                raise Problem(403,"Đơn này thuộc tài khoản khác.")
            editable=True
    if editable and state(row) not in ("active","draft"):
        raise Problem(403,"Quyền chỉnh sửa đã tạm dừng. Hãy liên hệ quản trị viên.")
    return row


def audit(db, event, note):
    db.execute("INSERT INTO shop_log(recorded,event,note) VALUES(?,?,?)",(int(time.time()),event,note))


def manage(db, path, data):
    row = db.execute("SELECT id,paid,expires,paused,duration FROM orders WHERE id=?",(data["id"],)).fetchone()
    if not row:
        raise LookupError()
    action = "activate" if path == "admin/paid" else data.get("action")
    now = int(time.time())
    days = data.get("days",row["duration"])
    if type(days) is not int or not 1 <= days <= 3650:
        raise ValueError("Chọn thời hạn từ 1 đến 3650 ngày.")
    if action=="activate":
        if row["paid"]:
            return {"ok":True}
        expires = now+days*DAY
        db.execute("UPDATE orders SET paid=1,expires=?,duration=?,paid_at=? WHERE id=?",(expires,days,now,row["id"]))
        note = f"Kích hoạt {days} ngày"
    elif not row["paid"]:
        raise ValueError("Đơn chưa thanh toán.")
    elif action=="extend":
        if data.get("previous") != row["expires"]:
            raise Problem(409,"Hạn thuê đã thay đổi. Hãy cập nhật danh sách.")
        expires = max(row["expires"],now)+days*DAY
        db.execute("UPDATE orders SET expires=?,paused=0 WHERE id=?",(expires,row["id"]))
        note = f"Gia hạn {days} ngày"
    elif action in ("pause","resume"):
        if action=="resume" and row["expires"]<=now:
            raise ValueError("Thiệp đã hết hạn, cần gia hạn.")
        db.execute("UPDATE orders SET paused=? WHERE id=?",(int(action=="pause"),row["id"]))
        note = "Tạm dừng" if action=="pause" else "Mở lại"
    else:
        raise ValueError("Thao tác không hợp lệ.")
    audit(db,"rental", f"NG-{row['id']} · {note}")
    return {"ok":True}


def media_slots(db,order_id):
    return [r[0] for r in db.execute("SELECT slot FROM media WHERE order_id=? ORDER BY slot",(order_id,))]


def image_or_media(slot, raw):
    if slot not in SLOTS or not raw:
        raise ValueError("Tệp không hợp lệ.")
    if slot=="film" and raw[4:8]==b"ftyp" and len(raw)<=40*1024*1024:
        return "video/mp4"
    if slot=="music" and len(raw)<=12*1024*1024:
        if raw.startswith(b"ID3") or (len(raw)>=2 and raw[0]==0xFF and (raw[1]&0xE0)==0xE0):
            return "audio/mpeg"
        if len(raw)>=12 and raw[4:8]==b"ftyp":
            return "audio/mp4"
        if len(raw)>=12 and raw[:4]==b"RIFF" and raw[8:12]==b"WAVE":
            return "audio/wav"
        if raw.startswith(b"OggS"):
            return "audio/ogg"
        raise ValueError("Chỉ hỗ trợ nhạc MP3, M4A, WAV hoặc OGG (tối đa 12 MB).")
    if slot not in ("film","music") and len(raw)<=2*1024*1024 and raw.startswith(b"\xff\xd8\xff") and raw.endswith(b"\xff\xd9"):
        return "image/jpeg"
    raise ValueError("Kiểm tra định dạng hoặc dung lượng tệp.")


def edit(db, row, data, sanitize):
    if row["version"]!=data.get("version"):
        raise Problem(409,"Thiệp đã thay đổi. Mở lại đơn để lấy bản mới.")
    order_id = row["id"]
    if "remove" in data:
        slot = data["remove"]
        db.execute("DELETE FROM media WHERE order_id=? AND slot=?",(order_id,slot))
        if slot=="cover":
            db.execute("UPDATE orders SET cover_jpeg=NULL WHERE id=?",(order_id,))
    else:
        names,venue = data["names"],data["venue"]
        if not all(isinstance(s,str) and s.strip() for s in (names,venue)) or len(names)>90 or len(venue)>240:
            raise ValueError("Vui lòng kiểm tra tên và địa điểm.")
        extra = sanitize(data["extra"])
        check_options(row["package_price"],extra)
        date = datetime.date.fromisoformat(data["date"]).isoformat()
        db.execute("""UPDATE orders SET names=?,venue=?,date=?,details_json=?,published=? WHERE id=?""",
                   (names.strip(),venue.strip(),date,json.dumps(extra,ensure_ascii=False),int(data["published"] is True),order_id))
    db.execute("UPDATE orders SET version=version+1 WHERE id=?",(order_id,))
    return {"version":row["version"]+1}
