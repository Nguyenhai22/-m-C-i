"""Store operations. No credentials or private backup paths go into public responses."""
import datetime as dt
import hmac
import os
import re
import secrets
import smtplib
import sqlite3
import ssl
import sys
import threading
import time
from contextlib import closing
from email.message import EmailMessage
from pathlib import Path
from accounts import Problem, throttle
import rentals
import r2_store

vendor=Path(__file__).parent / ".vendor"
sys.path.extend([str(vendor / "pyotp-2.9.0-py3-none-any.whl"),str(vendor)])
import pyotp
if not hasattr(pyotp,"TOTP"):
    raise RuntimeError("Không đọc được PyOTP. Cài thư viện trong shop/requirements.txt cho Python hiện tại.")

ZONE = dt.timezone(dt.timedelta(hours=7))
MB = 1024**2
admin_sessions = {}
lock = threading.RLock()
backup_lock = threading.Lock()


def setup(db, column):
    for name, spec in [("paid_at","INTEGER"), ("discount","TEXT DEFAULT ''"), ("list_price","INTEGER")]:
        column(db,"orders",name,spec)
    db.executescript("""
      CREATE TABLE IF NOT EXISTS clients(uid TEXT PRIMARY KEY,email TEXT,blocked INTEGER DEFAULT 0,
        quota INTEGER DEFAULT 256,seen INTEGER);
      INSERT OR IGNORE INTO clients(uid,email) SELECT owner_id,owner_email FROM orders WHERE owner_id IS NOT NULL;
      CREATE TABLE IF NOT EXISTS coupons(code TEXT PRIMARY KEY,percent INTEGER,until_ts INTEGER,enabled INTEGER DEFAULT 1);
      CREATE TABLE IF NOT EXISTS receipts(tx TEXT PRIMARY KEY,order_id INTEGER UNIQUE,received INTEGER);
      CREATE TABLE IF NOT EXISTS reviews(order_id INTEGER PRIMARY KEY,author TEXT,rating INTEGER,body TEXT,approved INTEGER DEFAULT 0);
      CREATE TABLE IF NOT EXISTS reminders(order_id INTEGER,expires INTEGER,sent INTEGER,PRIMARY KEY(order_id,expires));
      CREATE TABLE IF NOT EXISTS security(id INTEGER PRIMARY KEY CHECK(id=1),secret TEXT,last_step INTEGER);
      INSERT OR IGNORE INTO security VALUES(1,NULL,0);
      DROP VIEW IF EXISTS owner_storage_with_wishes;
      CREATE VIEW owner_storage_with_wishes AS
        SELECT owner_id, count(*) AS purchases, sum(coalesce(length(cover_jpeg),0)+coalesce(
          (SELECT sum(coalesce(r2_size,length(content))) FROM media WHERE order_id=o.id),0)
          +coalesce((SELECT sum(coalesce(r2_size,length(attachment))) FROM rsvps WHERE invite=o.invite),0)
          +coalesce((SELECT sum(coalesce(r2_size,length(content))) FROM recycle WHERE order_id=o.id),0)) AS bytes_used
        FROM orders o WHERE owner_id IS NOT NULL GROUP BY owner_id;
    """)


def client(db,user,delta=0):
    if not user:
        return
    row=db.execute("SELECT blocked,quota FROM clients WHERE uid=?",(user["id"],)).fetchone()
    if row and row[0]:
        raise Problem(403,"Tài khoản đang tạm khóa. Hãy liên hệ Hải Nguyễn.")
    if delta>0:
        usage=db.execute("SELECT bytes_used FROM owner_storage_with_wishes WHERE owner_id=?",(user["id"],)).fetchone()
        if (usage[0] if usage else 0)+delta > (row[1] if row else 256)*MB:
            raise Problem(413,"Dung lượng đã đầy. Xóa bớt tệp hoặc liên hệ để nâng hạn mức.")


def remember(db,identity):
    client(db,identity)
    db.execute("""INSERT INTO clients(uid,email,seen) VALUES(?,?,?)
        ON CONFLICT(uid) DO UPDATE SET email=excluded.email,seen=excluded.seen""",
        (identity["id"],identity["email"],int(time.time())))
    rentals.audit(db,"login","Đăng nhập · "+identity["email"])


def confirm(handler,data):
    throttle(handler.client_address[0],"payment",record=False)
    if not hmac.compare_digest(str(data.get("confirmation","")).encode(),handler.server.payment_key.encode()):
        throttle(handler.client_address[0],"payment")
        raise Problem(403,"Cần mã xác nhận của chủ cửa hàng.")


def check_otp(db,secret,code,last=0):
    now=int(time.time())
    otp=pyotp.TOTP(secret)
    if not re.fullmatch("[0-9]{6}",str(code)) or now//30<=last or not otp.verify(str(code),for_time=now):
        raise Problem(401,"Cần mã OTP mới từ ứng dụng xác thực.")
    db.execute("UPDATE security SET last_step=?",(now//30,))


def login(db,handler,data):
    ip=handler.client_address[0]
    throttle(ip,"admin",record=False)
    if not hmac.compare_digest(str(data.get("key","")).encode(),handler.server.key.encode()):
        raise Problem(401,"Kiểm tra lại mã quản trị.")
    secret,last=db.execute("SELECT secret,last_step FROM security").fetchone()
    if secret:
        check_otp(db,secret,data.get("otp"),last)
    with lock:
        for token in list(admin_sessions):
            if admin_sessions[token]["until"]<=time.time():
                del admin_sessions[token]
        token=secrets.token_urlsafe(40)
        admin_sessions[token]={"until":time.time()+3600}
    if db.execute("SELECT 1 FROM shop_log WHERE event='login' AND note LIKE 'Quản trị đăng nhập%'").fetchone() and not db.execute(
            "SELECT 1 FROM shop_log WHERE event='login' AND note=?",("Quản trị đăng nhập · "+ip,)).fetchone():
        rentals.audit(db,"alert","Đăng nhập quản trị từ địa chỉ mới · "+ip)
    rentals.audit(db,"login","Quản trị đăng nhập · "+ip)
    return {"session":token}


def authorize(handler):
    auth=handler.headers.get("Authorization","")
    token=auth[7:] if auth.startswith("Bearer ") else ""
    with lock:
        session=admin_sessions.get(token)
        if not session or session["until"]<=time.time():
            raise Problem(401,"Vui lòng đăng nhập lại quản trị.")
        handler.admin_token=token
        handler.admin_session=session


def quote(db,data):
    row=db.execute("SELECT price FROM products WHERE id=?",(data["template"],)).fetchone()
    if not row or row[0]!=data["price"]:
        raise ValueError("Giá mẫu đã đổi. Vui lòng xem lại giá trước khi đặt.")
    code=str(data.get("coupon","")).strip().upper()
    price=row[0]
    if code:
        sale=db.execute("SELECT percent FROM coupons WHERE code=? AND enabled=1 AND until_ts>?",(code,time.time())).fetchone()
        if not sale:
            raise ValueError("Mã giảm giá không hợp lệ hoặc đã hết hạn.")
        price-=price*sale[0]//100
    return {"price":price,"code":code,"original":row[0]}


def webhook(handler,db,data):
    api=os.getenv("SEPAY_API_KEY","")
    gateway=os.getenv("SEPAY_GATEWAY","").strip()
    bank=os.getenv("SEPAY_BANK_CODE","").strip().upper()
    if len(api)<24 or not gateway or not bank:
        raise Problem(503,"Chưa bật kết nối SePay.")
    if not hmac.compare_digest(handler.headers.get("Authorization","").encode(),("Apikey "+api).encode()):
        raise Problem(401,"Không được phép.")
    tx=str(data.get("id",""))
    if not re.fullmatch(r"[1-9][0-9]{0,19}",tx):
        raise Problem(400,"Thiếu mã giao dịch.")
    if db.execute("SELECT 1 FROM receipts WHERE tx=?",(tx,)).fetchone():
        return {"success":True}
    ids=set(re.findall(r"(?<![A-Z0-9])NG[- ]?([1-9][0-9]{0,15})(?![A-Z0-9])",
                       str(data.get("content","")).upper()))
    row=db.execute("SELECT * FROM orders WHERE id=?",(ids.pop(),)).fetchone() if len(ids)==1 else None
    if not (row and not row["paid"] and row["bank_account"] and row["price"]>0
            and data.get("transferType")=="in" and row["bank_account"]==data.get("accountNumber")
            and row["bank_code"]==bank and str(data.get("gateway","")).casefold()==gateway.casefold()
            and type(data.get("transferAmount")) in (int,float) and row["price"]==data["transferAmount"]):
        rentals.audit(db,"alert","SePay · cần đối soát giao dịch "+tx)
        return {"success":True,"activated":False}
    db.execute("INSERT INTO receipts VALUES(?,?,?)",(tx,row["id"],int(time.time())))
    rentals.manage(db,"admin/paid",{"id":row["id"]})
    rentals.audit(db,"payment",f"SePay · NG-{row['id']} · giao dịch {tx}")
    return {"success":True,"activated":True}


def public_info(db):
    zalo=os.getenv("NEP_ZALO","").strip()
    domain=os.getenv("NEP_DOMAIN","").strip().lower()
    return {"zalo":zalo if re.fullmatch(r"[0-9]{9,15}",zalo) else "",
            "domain":domain if re.fullmatch(r"[a-z0-9.-]+\.[a-z]{2,}",domain) else "",
            "reviews":[dict(r) for r in db.execute("""SELECT author,rating,body,template FROM reviews
                    JOIN orders ON orders.id=reviews.order_id WHERE approved=1 AND paid=1 ORDER BY order_id DESC LIMIT 12""")]}


def summary(db,folder):
    def rows(sql):
        return [dict(r) for r in db.execute(sql)]
    return {
        "paid":rows("SELECT template,price,paid_at FROM orders WHERE paid=1 ORDER BY paid_at DESC"),
        "accounts":rows("""SELECT clients.*,coalesce(bytes_used,0) AS used,coalesce(purchases,0) AS purchases
          FROM clients LEFT JOIN owner_storage_with_wishes ON owner_id=uid ORDER BY seen DESC"""),
        "codes":rows("""SELECT coupons.*,(SELECT count(*) FROM orders WHERE paid=1 AND discount=code) AS uses
                         FROM coupons ORDER BY until_ts DESC"""),
        "reviews":rows("SELECT * FROM reviews ORDER BY approved,order_id DESC"),
        "events":rows("SELECT * FROM shop_log ORDER BY id DESC LIMIT 100"),
        "mfa":bool(db.execute("SELECT secret FROM security").fetchone()[0]),
        "automated":len(os.getenv("SEPAY_API_KEY",""))>=24 and bool(os.getenv("SEPAY_BANK_CODE") and os.getenv("SEPAY_GATEWAY")),
        "mail":mail_ready(),
        "copies":[{"name":p.name,"size":p.stat().st_size,"date":int(p.stat().st_mtime)}
                  for p in sorted((folder/"backups").glob("*.sqlite"),reverse=True)[:15]],
        "backup":max((int(p.stat().st_mtime) for p in (folder/"backups").glob("*.sqlite")),default=None),
        "reminders":db.execute("SELECT count(*) FROM reminders WHERE sent IS NULL").fetchone()[0],
        **public_info_subset(db)
    }


def public_info_subset(db):
    brand=public_info(db)
    return {"domain":brand["domain"],"zalo":brand["zalo"]}


def handle(db,handler,path,data,folder):
    if path=="admin/overview" and data is None:
        result=summary(db,folder)
        result["storage"]=r2_store.stats(db,handler.server.bucket is not None)
        return result
    if path=="public" and data is None:
        return public_info(db)
    if data is None:
        return None
    if path=="webhooks/sepay":
        return webhook(handler,db,data)
    if path=="quote":
        return quote(db,data)
    if path=="review":
        row=rentals.owner_order(db,data["token"],handler.user,True)
        author=str(data["author"]).strip()[:50]
        body=str(data["body"]).strip()[:450]
        rating=data["rating"]
        if not author or not body or type(rating)!=int or not 1<=rating<=5 or data.get("consent") is not True:
            raise ValueError("Cần tên hiển thị, nội dung và đồng ý công khai.")
        db.execute("INSERT OR REPLACE INTO reviews(order_id,author,rating,body) VALUES(?,?,?,?)",
                   (row["id"],author,rating,body))
        return {"ok":True}
    if path=="admin/logout":
        with lock:
            admin_sessions.pop(handler.admin_token,None)
    elif path=="admin/enroll":
        confirm(handler,data)
        if db.execute("SELECT secret FROM security").fetchone()[0]:
            raise Problem(409,"Xác thực hai lớp đã bật.")
        session=handler.admin_session
        if not data.get("otp"):
            secret=pyotp.random_base32()
            session.update(pending=secret,deadline=time.time()+300)
            return {"secret":secret}
        if session.get("deadline",0)<time.time():
            raise Problem(401,"Hãy tạo lại khóa thiết lập.")
        throttle(handler.client_address[0],"enroll")
        check_otp(db,session["pending"],data["otp"])
        db.execute("UPDATE security SET secret=?",(session.pop("pending"),))
        with lock:
            admin_sessions.clear()
        rentals.audit(db,"security","Đã bật xác thực hai lớp")
    elif path=="admin/client":
        limit=data["quota"]
        if type(limit)!=int or not 1<=limit<=10240 or type(data["blocked"])!=bool:
            raise ValueError("Hạn mức từ 1 đến 10240 MB.")
        result=db.execute("UPDATE clients SET quota=?,blocked=? WHERE uid=?",(limit,int(data["blocked"]),data["uid"]))
        if not result.rowcount:
            raise LookupError()
        rentals.audit(db,"security",f"Tài khoản {data['uid']} · {limit} MB · "+("khóa" if data["blocked"] else "mở"))
    elif path=="admin/coupon":
        code=str(data["code"]).strip().upper()
        if not re.fullmatch(r"[A-Z0-9_-]{3,24}",code):
            raise ValueError("Mã gồm 3–24 ký tự A-Z, số hoặc gạch nối.")
        if "enabled" in data:
            db.execute("UPDATE coupons SET enabled=? WHERE code=?",(int(data["enabled"] is True),code))
        else:
            until=dt.datetime.fromisoformat(data["end"]).replace(tzinfo=ZONE)+dt.timedelta(days=1)
            percent=data["percent"]
            if type(percent)!=int or not 1<=percent<=99 or until.timestamp()<=time.time():
                raise ValueError("Chọn mức giảm 1–99% và ngày hết hạn hợp lệ.")
            if not db.execute("INSERT OR IGNORE INTO coupons(code,percent,until_ts) VALUES(?,?,?)",
                              (code,percent,int(until.timestamp()))).rowcount:
                raise Problem(409,"Mã đã tồn tại.")
        rentals.audit(db,"coupon","Cập nhật mã "+code)
    elif path=="admin/review":
        db.execute("UPDATE reviews SET approved=? WHERE order_id=?",(int(data["approved"] is True),data["id"]))
        rentals.audit(db,"review","Duyệt đánh giá NG-"+str(data["id"]))
    else:
        return None
    return {"ok":True}


def backup(connect,folder,manual=False):
    with backup_lock:
        out=folder/"backups"
        out.mkdir(exist_ok=True,mode=0o700)
        today=dt.datetime.now(ZONE).strftime("%Y-%m-%d")
        dest=out/(today+("-manual" if manual else "")+".sqlite")
        if dest.exists() and not manual:
            return
        tmp=dest.with_suffix(".part")
        with closing(connect()) as db, closing(sqlite3.connect(tmp)) as target:
            db.backup(target)
            if target.execute("PRAGMA quick_check").fetchone()[0]!="ok":
                raise ValueError("Kiểm tra bản sao thất bại.")
        tmp.chmod(0o600)
        tmp.replace(dest)
        for old in sorted(out.glob("????-??-??.sqlite"))[:-7]:
            old.unlink()


def mail_ready():
    return all(os.getenv(k) for k in ("NEP_SMTP_HOST","NEP_SMTP_USER","NEP_SMTP_PASSWORD","NEP_MAIL_FROM"))


def notify_expiring(connect):
    now=int(time.time())
    with closing(connect()) as db,db:
        db.execute("""DELETE FROM reminders WHERE sent IS NULL AND NOT EXISTS(
           SELECT id FROM orders WHERE id=order_id AND orders.expires=reminders.expires AND orders.expires>?)""",(now,))
        db.execute("""INSERT OR IGNORE INTO reminders(order_id,expires)
            SELECT id,expires FROM orders WHERE paid=1 AND owner_email IS NOT NULL AND expires>? AND expires<=?""",
            (now,now+7*86400))
        if not mail_ready():
            return
        queue=db.execute("""SELECT o.id,o.expires,o.owner_email FROM reminders r JOIN orders o
            ON o.id=r.order_id AND o.expires=r.expires WHERE sent IS NULL AND o.expires>?""",(now,)).fetchall()
    if not queue:
        return
    with smtplib.SMTP(os.getenv("NEP_SMTP_HOST"),int(os.getenv("NEP_SMTP_PORT","587")),timeout=15) as smtp:
        smtp.starttls(context=ssl.create_default_context())
        smtp.login(os.getenv("NEP_SMTP_USER"),os.getenv("NEP_SMTP_PASSWORD"))
        for oid,expires,address in queue:
            msg=EmailMessage()
            msg["To"]=address
            msg["From"]=os.getenv("NEP_MAIL_FROM")
            msg["Subject"]=f"Hải Nguyễn · Nhắc gia hạn thiệp NG-{oid}"
            when=dt.datetime.fromtimestamp(expires,ZONE).strftime("%H:%M %d/%m/%Y")
            msg.set_content(f"Thiệp NG-{oid} sẽ hết hạn lúc {when} (giờ Việt Nam). Hãy vào Thiệp của tôi để kiểm tra hoặc liên hệ cửa hàng để gia hạn.")
            smtp.send_message(msg)
            with closing(connect()) as db,db:
                db.execute("UPDATE reminders SET sent=? WHERE order_id=? AND expires=?",(int(time.time()),oid,expires))


def maintenance(connect,folder,bucket=None):
    def clear_removed():
        import workspace
        with closing(connect()) as db, db:
            workspace.cleanup(db)
        if bucket:
            with closing(connect()) as db:
                r2_store.cleanup(db,bucket,500)

    while True:
        for task,label in [(lambda:backup(connect,folder),"Sao lưu"),(lambda:notify_expiring(connect),"Nhắc gia hạn"),(clear_removed,"Dọn tệp R2")]:
            try:
                task()
            except Exception as err:
                try:
                    with closing(connect()) as db, db:
                        rentals.audit(db,"alert",label+" thất bại · "+type(err).__name__)
                except sqlite3.Error:
                    print(label+" thất bại",file=sys.stderr)
        time.sleep(3600)
