"""Serve the invitation store with Python 3.10 or later."""
import argparse
import io
from PIL import Image, ImageOps
import base64
import datetime
import hmac
import json
import os
import secrets
import re
import time
from accounts import authenticate, current_user, throttle, Problem
import rentals
import workspace
import r2_store
import permalinks
import operations as ops
import threading
import sqlite3
from contextlib import closing
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parents[1]
DATA = Path(os.getenv("NEP_DATA", Path.home() / ".nep-giay"))
SHOP_FILES = {"delivery.js", "index.html", "catalog.js", "store.js", "style.css", "admin.html", "admin.js", "experience.js", "studio.css", "account.js", "account.css","office.js","about.html","about.js","premium.css","brand.js","event.html","event.js","event.css","collections.js","language.js"}

SHOP_FILES.update(("workspace.js","workspace.css"))

def connect():
    db = sqlite3.connect(DATA / "store.sqlite", timeout=10)
    db.row_factory = sqlite3.Row
    return db

def ensure_column(db, table, col, definition):
    cols = {row[1] for row in db.execute(f"PRAGMA table_info({table})")}
    if col not in cols:
        db.execute(f"ALTER TABLE {table} ADD COLUMN {col} {definition}")

def initialize_prices(db):
    groups = json.loads(Path(__file__).with_name("design-prices.json").read_text(encoding="utf8"))
    prices = {product: int(price) for price, products in groups.items() for product in products}
    if set(prices) != set(range(1, 291)) or not all(99000 <= p <= 399000 for p in prices.values()):
        raise ValueError("Bảng giá mẫu không hợp lệ.")
    db.executemany("INSERT OR IGNORE INTO products(id,price) VALUES(?,?)", prices.items())
    ensure_column(db, "settings", "catalog_version", "INTEGER NOT NULL DEFAULT 0")
    if db.execute("SELECT catalog_version FROM settings WHERE id=1").fetchone()[0] >= 1:
        return
    edited = {row[0] for row in db.execute("SELECT DISTINCT template FROM price_history")}
    for product, previous in db.execute("SELECT id,price FROM products").fetchall():
        legacy = 99000 + (product - 1) % 4 * 30000
        if product not in edited and previous == legacy:
            price = prices[product]
        else:
            price = min(399000, max(99000, previous))
        if price != previous:
            db.execute("UPDATE products SET price=? WHERE id=?", (price, product))
            db.execute("INSERT INTO price_history(template,old_price,new_price) VALUES(?,?,?)",
                       (product, previous, price))
    db.execute("UPDATE settings SET catalog_version=1 WHERE id=1")


def initialize():
    DATA.mkdir(parents=True, exist_ok=True)
    with closing(connect()) as db, db:
        db.executescript("""
        CREATE TABLE IF NOT EXISTS products(id INTEGER PRIMARY KEY,price INTEGER NOT NULL);
        CREATE TABLE IF NOT EXISTS payment_log(
          revision INTEGER PRIMARY KEY,recorded INTEGER NOT NULL,
          previous TEXT NOT NULL,updated TEXT NOT NULL,fields TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS price_history(
          id INTEGER PRIMARY KEY, template INTEGER NOT NULL,
          old_price INTEGER NOT NULL,new_price INTEGER NOT NULL,
          changed_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        );
        CREATE TABLE IF NOT EXISTS settings(id INTEGER PRIMARY KEY,instructions TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS orders(id INTEGER PRIMARY KEY,token TEXT UNIQUE,invite TEXT UNIQUE,
          template INTEGER,price INTEGER,names TEXT,date TEXT,venue TEXT,paid INTEGER DEFAULT 0,instructions TEXT);
        CREATE TABLE IF NOT EXISTS requests(key TEXT PRIMARY KEY,token TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS invite_views(invite TEXT PRIMARY KEY, count INTEGER NOT NULL DEFAULT 0);
        CREATE TABLE IF NOT EXISTS rsvps(
          id INTEGER PRIMARY KEY,
          invite TEXT NOT NULL,
          name TEXT NOT NULL,
          side TEXT NOT NULL DEFAULT 'Bạn chung',
          attendance TEXT NOT NULL,
          guests INTEGER NOT NULL DEFAULT 1,
          phone TEXT NOT NULL DEFAULT '',
          wish TEXT NOT NULL DEFAULT '',
          created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        );
        CREATE INDEX IF NOT EXISTS rsvps_by_invite ON rsvps(invite,id);
        INSERT OR IGNORE INTO settings(id,instructions) VALUES(1,'');
        """)
        # Safe additive migrations for existing DBs
        ensure_column(db, "rsvps", "attachment", "BLOB")
        ensure_column(db, "settings", "revision", "INTEGER NOT NULL DEFAULT 0")
        ensure_column(db, "settings", "bank_code", "TEXT NOT NULL DEFAULT ''")
        ensure_column(db, "settings", "bank_account", "TEXT NOT NULL DEFAULT ''")
        ensure_column(db, "settings", "bank_owner", "TEXT NOT NULL DEFAULT ''")
        ensure_column(db, "orders", "cover_jpeg", "BLOB")
        ensure_column(db, "orders", "details_json", "TEXT NOT NULL DEFAULT '{}'")
        ensure_column(db, "orders", "bank_code", "TEXT NOT NULL DEFAULT ''")
        ensure_column(db, "orders", "bank_account", "TEXT NOT NULL DEFAULT ''")
        ensure_column(db, "orders", "bank_owner", "TEXT NOT NULL DEFAULT ''")
        rentals.initialize_rentals(db, ensure_column)
        r2_store.setup(db,ensure_column)
        workspace.setup(db)
        ops.setup(db,ensure_column)
        permalinks.setup(db)
        initialize_prices(db)
        db.execute("""UPDATE orders SET package_price=list_price WHERE discount='LOCAL-TEST'
                      AND list_price BETWEEN 99000 AND 399000 AND package_price!=list_price""")
    payment_file = DATA / "payment-key"
    if not payment_file.exists():
        with payment_file.open("x",encoding="utf8") as file:
            file.write(secrets.token_urlsafe(32))
        payment_file.chmod(0o600)
    keyfile = DATA / "admin-key"
    if os.environ.get("NEP_ADMIN_KEY"):
        return os.environ["NEP_ADMIN_KEY"]
    if not keyfile.exists():
        with keyfile.open("x", encoding="utf8") as file:
            file.write(secrets.token_urlsafe(32))
        keyfile.chmod(0o600)
    return keyfile.read_text().strip()

def sanitize_extra(raw):
    if not isinstance(raw, dict):
        return {}
    allowed = {
        "groomParents": 180,
        "brideParents": 180,
        "contactPhone": 40,
        "groomBank": 60,
        "groomAccount": 60,
        "groomOwner": 80,
        "brideBank": 60,
        "brideAccount": 60,
        "brideOwner": 80,
        "customNote": 500,
        "opening": 12,
        "music": 12,
        "occasion": 30,
        "intro": 16,"mode": 12,"effect": 16,"language": 2,
        "album": 220,"photoFx":12,"tone":12,
        "palette":12,"font":16,"flow":16,
        "story1": 360,"story2": 360,"story3": 360,"story4": 360,
    }
    clean = {}
    for k, max_len in allowed.items():
        val = raw.get(k)
        if isinstance(val, str):
            trimmed = val.strip()[:max_len]
            if trimmed:
                clean[k] = trimmed
    if clean.get("occasion") not in ("Lễ thành hôn","Lễ đính hôn","Lễ ăn hỏi","Lễ vu quy","Lễ tân hôn","Tiệc báo hỷ","Sinh nhật","Thôi nôi","Khai trương","Tốt nghiệp","Tất niên","Kỷ niệm"):
        clean.pop("occasion",None)
    if clean.get("music") not in rentals.AUDIO:
        clean.pop("music",None)
    if clean.get("photoFx") not in ("zoom","drift","shine","sway","still"):
        clean.pop("photoFx",None)
    if clean.get("tone") not in ("natural","warm","film","mono"):
        clean.pop("tone",None)
    if "album" in clean:
        clean["album"]=",".join(dict.fromkeys(
            item for item in clean["album"].split(",") if item.startswith("photo") and item in rentals.SLOTS
        ))
    return clean

def avatar(encoded):
    if not encoded:
        return ""
    if not isinstance(encoded,str) or len(encoded)>96000:
        raise ValueError("Ảnh đại diện quá lớn.")
    raw=check_jpeg(base64.b64decode(encoded,validate=True))
    with Image.open(io.BytesIO(raw)) as im:
        im.thumbnail((192,192))
        buf=io.BytesIO()
        im.convert("RGB").save(buf,"JPEG",quality=82)
        return base64.b64encode(buf.getvalue()).decode("ascii")

def check_jpeg(raw):
    try:
        with Image.open(io.BytesIO(raw),formats=["JPEG"]) as photo:
            if max(photo.size)>4096 or photo.width*photo.height>12000000:
                raise ValueError()
            photo.load()
            if max(photo.size)<=1800 and not photo.getexif() and not photo.info.get("comment"):
                return raw
            photo=ImageOps.exif_transpose(photo)
            photo.thumbnail((1800,1800))
            out=io.BytesIO()
            photo.convert("RGB").save(out,"JPEG",quality=84,optimize=True)
            if out.tell()>2000000:
                raise ValueError()
            return out.getvalue()
    except (ValueError,OSError,Image.DecompressionBombError):
        raise ValueError("Ảnh không hợp lệ hoặc vượt kích thước cho phép.") from None

class ShopServer(ThreadingHTTPServer):
    # A preview loads its own scripts, fonts and album while the catalog is visible.
    request_queue_size = 128
    bucket = None

class Handler(SimpleHTTPRequestHandler):
    def end_headers(self):
        if getattr(self, "path", "").partition("?")[0].endswith((".html", ".js", ".css")):
            self.send_header("Cache-Control", "no-cache")
        self.send_header("X-Content-Type-Options","nosniff")
        self.send_header("Referrer-Policy","no-referrer")
        self.send_header("X-Frame-Options","SAMEORIGIN")
        self.send_header("Content-Security-Policy","script-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'self'; form-action 'self'")
        if getattr(self,"session_cookie",None):
            self.send_header("Set-Cookie",self.session_cookie)
        if getattr(self,"pkce_cookie",None):
            self.send_header("Set-Cookie",self.pkce_cookie)
        super().end_headers()

    def log_request(self, code="-", size="-"):
        pass  # Order and invitation URLs are private bearer links.

    def reply(self, status, obj):
        data = json.dumps(obj, ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_HEAD(self):
        if permalinks.serve(self,connect):
            return
        if self.static_path():
            super().do_HEAD()
        else:
            self.send_error(404)

    def static_path(self):
        path = unquote(urlsplit(self.path).path)
        if "\\" in path or ".." in path.split("/"):
            return False
        if path in ("/", "/shop", "/shop/"):
            self.path = "/shop/index.html"
            return True
        if path in {"/index.html", "/js/app.js", "/js/config.js", "/js/motion.js",
                    "/css/atelier.css", "/css/date-card.css", "/js/atelier.js", "/css/folio.css", "/js/folio.js", "/js/editions.js", "/css/editions.css", "/js/premium.js","/js/playlist.js", "/js/shop-design.js", "/css/style.css", "/css/cover.css", "/css/motion.css", "/css/shop-design.css"}:
            return True
        if path.startswith("/shop/") and path[6:] in SHOP_FILES:
            return True
        file = (ROOT / path.lstrip("/")).resolve()
        return (file.is_relative_to(ROOT) and path.startswith(("/images/", "/fonts/", "/media/"))
                and file.is_file() and file.suffix.lower() in {".jpg", ".svg", ".ttf", ".png", ".webp", ".mp3", ".mp4"})

    def do_GET(self):
        if permalinks.serve(self,connect):
            return
        if urlsplit(self.path).path in {"/","/shop"}:
            self.send_response(302)
            self.send_header("Location","/shop/")
            self.end_headers()
        elif self.path.startswith("/shop/api/wish-image/"):
            user=current_user(self)
            key=urlsplit(self.path).path.split("/")[-1]
            if not user or not re.fullmatch(r"[0-9]{1,15}", key):
                return self.send_error(404)
            with closing(connect()) as db:
                row=db.execute("""SELECT 'image/jpeg',r.attachment,r.r2_key,r.r2_size FROM rsvps r JOIN orders o ON o.invite=r.invite
                  WHERE r.id=? AND o.owner_id=? AND o.paid=1 AND o.paused=0 AND o.expires>?
                  AND NOT EXISTS (SELECT 1 FROM clients WHERE uid=o.owner_id AND blocked=1)""",
                  (key,user["id"],int(time.time()))).fetchone()
            self.send_media(row)
        elif self.path.startswith(("/shop/api/cover/","/shop/api/media/","/shop/api/personal/")):
            self.serve_media()
        elif self.path.startswith("/shop/api/"):
            self.api(None)
        elif self.static_path():
            super().do_GET()
        else:
            self.send_error(404)

    def serve_media(self):
        path = urlsplit(self.path).path.removeprefix("/shop/api/")
        kind, _, route = path.partition("/")
        key, _, slot = route.partition("/")
        if kind=="cover":
            slot="cover"
        try:
            with closing(connect()) as db:
                if kind=="personal":
                    ops.client(db,current_user(self))
                    order=rentals.owner_order(db,key,current_user(self),True,shared=True)
                    if order["owner_id"]!=current_user(self)["id"] and slot.endswith("QR"):
                        raise LookupError()
                else:
                    order=rentals.public_order(db,key)
                result=r2_store.get_media(db,order["id"],slot)
        except (Problem,LookupError):
            return self.send_error(404)
        self.send_media(result)

    def send_media(self, result):
        if not result or not (result[1] or result[2]):
            return self.send_error(404)
        mime,content,key,stored_size=result
        size=stored_size if key else len(content)
        partial_range=re.fullmatch(r"bytes=([0-9]{1,16})-([0-9]{0,16})",self.headers.get("Range",""))
        start,end=0,size-1
        if partial_range:
            start=int(partial_range[1])
            end=min(end,int(partial_range[2] or end))
            if start>end:
                return self.send_error(416)
        stream=None
        if key:
            try:
                if not self.server.bucket:
                    raise r2_store.unavailable()
                stream=self.server.bucket.read(key,start,end)
            except Problem:
                return self.send_error(503)
        try:
            self.send_response(206 if partial_range else 200)
            self.send_header("Content-Type",mime)
            self.send_header("Accept-Ranges","bytes")
            if partial_range:
                self.send_header("Content-Range",f"bytes {start}-{end}/{size}")
            self.send_header("Content-Length",str(end-start+1))
            self.send_header("Cache-Control","private, no-store")
            self.end_headers()
            if stream is None:
                self.wfile.write(content[start:end+1])
            else:
                while chunk:=stream.read(128*1024):
                    self.wfile.write(chunk)
        except (ConnectionError,TimeoutError):
            self.close_connection=True
        finally:
            if stream is not None:
                stream.close()

    def upload(self, length):
        token, _, slot = self.path.removeprefix("/shop/api/upload/").partition("/")
        if slot not in rentals.SLOTS or not 0 < length <= 40*1024*1024:
            raise ValueError("Dung lượng tối đa 40 MB.")
        user = current_user(self)
        with closing(connect()) as db, r2_store.changes(db,self.server.bucket) as files:
            order=rentals.owner_order(db,token,user,True,shared=True)
            ops.client(db,user)
            if user["id"]!=order["owner_id"] and slot.endswith("QR"):
                raise Problem(403,"Chỉ chủ thiệp được đổi mã QR.")
            if str(order["version"]) != self.headers.get("X-Version"):
                raise Problem(409,"Thiệp đã thay đổi, vui lòng tải lại.")
            rentals.check_slot(order["package_price"],slot)
            if length > {"music":12,"film":40}.get(slot,2)*1024*1024:
                raise ValueError("Tệp vượt giới hạn dung lượng.")
            raw=self.rfile.read(length)
            if len(raw)!=length:
                raise ValueError("Tệp bị gián đoạn.")
            nonce=self.headers.get("X-Upload")
            if nonce:
                raw=workspace.chunk(db,user["id"],nonce,raw,token,slot,self.headers)
                if raw is None:
                    return self.reply(200,{"partial":True})
            mime=rentals.image_or_media(slot,raw)
            if mime=="image/jpeg":
                raw=check_jpeg(raw)
            old=db.execute("SELECT coalesce(r2_size,length(content)) FROM media WHERE order_id=? AND slot=?",(order["id"],slot)).fetchone()
            orig=db.execute("SELECT coalesce(length(cover_jpeg),0) FROM orders WHERE id=?",(order["id"],)).fetchone()[0] if slot=="cover" else 0
            delta=len(raw)-(old[0] if old else 0)-orig
            payer={"id":order["owner_id"]}
            ops.client(db,payer,delta)
            # The slow video upload happens before taking SQLite's write lock.
            stored=files.store(raw,mime)
            db.execute("BEGIN IMMEDIATE")
            row=rentals.owner_order(db,token,user,True,shared=True)
            if str(row["version"]) != self.headers.get("X-Version"):
                raise Problem(409,"Thiệp đã thay đổi, vui lòng tải lại.")
            ops.client(db,user)
            ops.client(db,payer,delta)
            if nonce:
                db.execute("DELETE FROM upload_parts WHERE uid=?",(user["id"],))
            if slot=="cover":
                db.execute("UPDATE orders SET cover_jpeg=NULL WHERE id=?",(row["id"],))
            r2_store.put_media(db,row["id"],slot,mime,stored)
            db.execute("UPDATE orders SET version=version+1 WHERE id=?",(row["id"],))
        self.reply(200,{"version":row["version"]+1})

    def do_POST(self):
        if self.headers.get("Sec-Fetch-Site") in ("cross-site","same-site"):
            return self.reply(403,{"error":"Chỉ nhận yêu cầu từ cửa hàng."})
        origin = self.headers.get("Origin")
        if origin and origin not in {"http://"+self.headers.get("Host",""),"https://"+self.headers.get("Host","")}:
            return self.reply(403,{"error":"Nguồn yêu cầu không hợp lệ."})
        if not self.path.startswith("/shop/api/"):
            return self.send_error(404)
        try:
            length = int(self.headers.get("Content-Length","0"))
            if self.path.startswith("/shop/api/upload/"):
                return self.upload(length)
            if self.headers.get_content_type()!="application/json":
                raise ValueError()
            limit = 2200000 if self.path == "/shop/api/orders" else 16384
            if self.path=="/shop/api/work/profile":
                limit=100000
            elif self.path.startswith(("/shop/api/work/draft/","/shop/api/edit/")):
                limit=36000
            if self.path.startswith("/shop/api/rsvp/"):
                limit=420000
            if not 0 < length <= limit:
                raise ValueError()
            data = json.loads(self.rfile.read(length))
            if not isinstance(data, dict):
                raise ValueError()
        except Problem as err:
            return self.reply(err.code,{"error":str(err)})
        except LookupError:
            return self.send_error(404)
        except (ValueError, UnicodeError):
            return self.reply(400, {"error":"Dữ liệu không hợp lệ."})
        self.api(data)

    def signed_in(self,identity):
        with closing(connect()) as db,db:
            ops.remember(db,identity)

    def api(self, data):
        path = urlsplit(self.path).path.removeprefix("/shop/api/")
        try:
            if path.startswith("auth/"):
                return self.reply(200,authenticate(self,path[5:],data))
            if path=="admin/login" and data is not None:
                with closing(connect()) as db,db:
                    db.execute("BEGIN IMMEDIATE")
                    result=ops.login(db,self,data)
                return self.reply(200,result)
            if path.startswith("admin/"):
                ops.authorize(self)
            if path=="admin/backup" and data is not None:
                try:
                    ops.backup(connect,DATA,True)
                    return self.reply(200,{"ok":True})
                except (sqlite3.Error,OSError,ValueError):
                    raise Problem(500,"Chưa tạo được bản sao.")
        except Problem as err:
            if path in ("admin/login","auth/login") and err.code in (400,401):
                ip=self.client_address[0]
                if path=="admin/login":
                    try:
                        throttle(ip,"admin")
                    except Problem as limit:
                        return self.reply(limit.code,{"error":str(limit)})
                with closing(connect()) as db,db:
                    rentals.audit(db,"alert",f"Đăng nhập thất bại · {path} · {ip}")
            return self.reply(err.code,{"error":str(err)})
        self.user=current_user(self)
        with closing(connect()) as db:
            try:
                with r2_store.changes(db,self.server.bucket) as files:
                    if data is not None:
                        db.execute("BEGIN IMMEDIATE")
                    result = self.dispatch(db,path,data,files)
                self.reply(200,result)
            except Problem as err:
                self.reply(err.code,{"error":str(err)})
            except (ValueError,KeyError,TypeError,OverflowError) as err:
                self.reply(400, {"error":str(err) if isinstance(err,ValueError) and str(err) else "Dữ liệu không hợp lệ."})
            except LookupError:
                self.reply(404, {"error":"Không tìm thấy nội dung."})

    def dispatch(self, db, path, data, files):
        if path.startswith("work/"):
            return workspace.handle(db,path[5:],self.user,data,sanitize_extra,avatar)
        if path in ("mine","orders","review") or path.startswith(("edit/","order/")):
            ops.client(db,self.user)
        result=ops.handle(db,self,path,data,DATA)
        if result is not None:
            return result
        settings_row = db.execute("SELECT instructions, bank_code, bank_account, bank_owner, revision FROM settings").fetchone()
        settings = settings_row["instructions"]
        bank_code = settings_row["bank_code"]
        bank_account = settings_row["bank_account"]
        bank_owner = settings_row["bank_owner"]

        if path.startswith("edit/") and data is not None:
            row = rentals.owner_order(db,path[5:],self.user,True,shared=True)
            owner=row["owner_id"]==self.user["id"]
            if "remove" in data:
                if not owner:
                    raise Problem(403,"Chỉ chủ thiệp được xóa tệp.")
                if data.get("trash") is True:
                    workspace.recycle(db,row,data["remove"])
            else:
                workspace.remember(db,row)
                if not owner:
                    data["published"]=bool(row["published"])
                    original=json.loads(db.execute("SELECT details_json FROM orders WHERE id=?",(row["id"],)).fetchone()[0])
                    workspace.guarded_fields(data["extra"],original)
            result=rentals.edit(db,row,data,sanitize_extra)
            if "remove" in data and data.get("trash") is True:
                db.execute("DELETE FROM retired_objects WHERE object_key IN (SELECT r2_key FROM recycle WHERE order_id=?)",(row["id"],))
            if "remove" not in data:
                db.execute("DELETE FROM private_drafts WHERE order_id=? AND uid=?",(row["id"],self.user["id"]))
                if owner:
                    permalinks.change(db,row["id"],data)
            return result
        if data is None:
            if path == "mine":
                if not self.user:
                    raise Problem(401,"Vui lòng đăng nhập.")
                rows=db.execute("""
                    SELECT id,token,names,template,expires,paid,paused,published,price,package_price,
                           (SELECT count(*) FROM rsvps WHERE invite=o.invite) AS replies,
                           (SELECT coalesce(sum(max(1,guests)),0) FROM rsvps
                            WHERE invite=o.invite AND attendance='Sẽ đến chung vui') AS attending
                    FROM orders o WHERE owner_id=? ORDER BY id DESC
                """,(self.user["id"],))
                mine=[dict(r,status=rentals.state(r)) for r in rows]
                shared=db.execute("""SELECT o.id,token,names,template,expires,paid,paused,published,package_price
                    FROM orders o JOIN editors e ON e.order_id=o.id JOIN clients c ON c.uid=o.owner_id
                    WHERE e.uid=? AND c.blocked=0 AND paid=1 AND paused=0 AND expires>?""",
                    (self.user["id"],int(time.time())))
                return {"orders":mine,"shared":[dict(r,status=rentals.state(r)) for r in shared]}
            if path == "catalog":
                best=[r[0] for r in db.execute("SELECT template FROM orders WHERE paid=1 GROUP BY template ORDER BY COUNT(*) DESC, MAX(id) DESC LIMIT 12")]
                return {"best":best,"days":rentals.DEFAULT_DAYS,"prices":dict(db.execute("SELECT id,price FROM products"))}
            if path == "admin/history":
                rows = db.execute("SELECT * FROM price_history ORDER BY id DESC")
                return {"changes": [dict(row) for row in rows]}
            if path == "admin/orders":
                rows = db.execute("""
                    SELECT o.id, o.names, o.template, o.price, o.package_price, o.paid,o.owner_email,o.expires,o.paused,o.published,o.duration,
                           COALESCE(v.count, 0) AS views,
                           (SELECT COUNT(*) FROM rsvps r WHERE r.invite = o.invite) AS rsvp_count
                    FROM orders o
                    LEFT JOIN invite_views v ON v.invite = o.invite
                    ORDER BY o.id DESC
                """)
                return {
                    "revision":settings_row["revision"],
                    "mfa":bool(db.execute("SELECT secret FROM security").fetchone()[0]),
                    "paymentChanges":[dict(r) for r in db.execute("SELECT * FROM payment_log ORDER BY revision DESC LIMIT 100")],
                    "instructions": settings,
                    "bankCode": bank_code,
                    "bankAccount": bank_account,
                    "bankOwner": bank_owner,
                    "orders": [dict(r,status=rentals.state(r)) for r in rows],
                    "log":[dict(r) for r in db.execute("SELECT * FROM shop_log ORDER BY id DESC LIMIT 50")]
                }
            kind, _, key = path.partition("/")
            if kind=="valid" and key:
                return {"expires":rentals.public_order(db,key)["expires"]}
            if kind == "invite" and key:
                active=rentals.public_order(db,key)
                row = db.execute(
                    "SELECT names,date,venue,template,package_price,details_json,cover_jpeg IS NOT NULL AS has_cover FROM orders WHERE invite=? AND paid=1",
                    (key,)
                ).fetchone()
                if row:
                    db.execute(
                        "INSERT INTO invite_views(invite, count) VALUES(?, 1) ON CONFLICT(invite) DO UPDATE SET count = count + 1",
                        (key,)
                    )
                    wishes = [dict(w) for w in db.execute(
                        "SELECT name,side,wish,created_at FROM rsvps WHERE invite=? AND trim(wish)!='' ORDER BY id DESC LIMIT 100",
                        (key,)
                    )]
                    res = dict(row)
                    try:
                        res["extra"] = json.loads(res.pop("details_json") or "{}")
                    except json.JSONDecodeError:
                        res["extra"] = {}
                    res["wishes"] = wishes
                    res["expires"]=active["expires"]
                    res["slots"]=rentals.media_slots(db,active["id"])
                    res["has_cover"]=bool(res["has_cover"] or "cover" in res["slots"])
                    return res
            if kind == "order" and key:
                owned=rentals.owner_order(db,key,self.user,shared=True)
                row = db.execute(
                    "SELECT id,invite,paid,price,template,package_price,instructions,bank_code,bank_account,bank_owner FROM orders WHERE token=?",
                    (key,)
                ).fetchone()
                if row:
                    res = dict(row)
                    res.update(permalinks.current(db,owned["id"]))
                    res["origin"]=permalinks.origin(self)
                    res.update(status=rentals.state(owned),expires=owned["expires"],editable=bool(owned["owner_id"]))
                    if res["status"] in ("active","draft"):
                        content=db.execute("SELECT names,date,venue,details_json,version,published,cover_jpeg IS NOT NULL AS has_cover FROM orders WHERE id=?",(owned["id"],)).fetchone()
                        res.update(dict(content))
                        res["extra"]=json.loads(res.pop("details_json"))
                        res["slots"]=rentals.media_slots(db,owned["id"])
                        res["has_cover"]=bool(res["has_cover"] or "cover" in res["slots"])
                    if owned["owner_id"] and owned["owner_id"]!=self.user["id"]:
                        workspace.guarded_fields(res["extra"],{})
                        res["slots"]=[s for s in res["slots"] if not s.endswith("QR")]
                        return {k:res[k] for k in ("id","template","package_price","names","date","venue","version",
                            "slots","extra","has_cover","published","expires","status")} | {"shared":True}
                    views_row = db.execute("SELECT count FROM invite_views WHERE invite=?", (res["invite"],)).fetchone()
                    res["views"] = views_row["count"] if views_row else 0
                    res["rsvps"] = [dict(r) for r in db.execute(
                        "SELECT name,side,attendance,guests,phone,wish,created_at,CASE WHEN attachment IS NOT NULL THEN id END AS picture FROM rsvps WHERE invite=? ORDER BY id DESC",
                        (res["invite"],)
                    )]
                    return res
        elif path == "orders":
            if not self.user:
                raise Problem(401,"Đăng nhập để đặt mua và quản lý thiệp.")
            throttle(self.user["id"],"orders")
            request_key = data["requestKey"]
            if not isinstance(request_key,str) or not 12<=len(request_key)<=80:
                raise ValueError("Vui lòng tải lại biểu mẫu.")
            request_key=self.user["id"]+":"+request_key
            existing = db.execute("SELECT token FROM requests WHERE key=?",(request_key,)).fetchone()
            if existing:
                return {"token":existing[0]}
            is_test = bool(self.user and self.user.get("local_test"))
            if not is_test and not settings.strip() and not bank_account.strip():
                raise ValueError("Tiệm đang cập nhật hướng dẫn thanh toán. Vui lòng quay lại sau.")
            template = data["template"]
            deal=ops.quote(db,data)
            if not is_test and deal["code"] and data.get("total")!=deal["price"]:
                raise ValueError("Hãy áp dụng lại mã trước khi đặt.")
            if not all(isinstance(data.get(field),str) for field in ("names","venue","date")):
                raise ValueError("Nội dung thiệp không hợp lệ.")
            names,venue = data["names"].strip(),data["venue"].strip()
            if not 0<len(names)<=90 or not 0<len(venue)<=240:
                raise ValueError("Vui lòng kiểm tra tên và địa điểm.")
            date = datetime.date.fromisoformat(data["date"]).isoformat()
            extra = sanitize_extra(data.get("extra"))
            pkg_price = deal["original"]
            rentals.check_options(pkg_price,extra)
            cover = None
            if data.get("cover"):
                cover = base64.b64decode(data["cover"], validate=True)
                if len(cover) > 1500000 or not cover.startswith(b"\xff\xd8\xff") or not cover.endswith(b"\xff\xd9"):
                    raise ValueError("Ảnh bìa không hợp lệ hoặc quá lớn.")
                cover=check_jpeg(cover)
            ops.client(db,self.user,len(cover or b""))
            token = secrets.token_urlsafe(24)
            stored=files.store(cover,"image/jpeg")
            now = int(time.time())
            new_order=db.execute(
                """INSERT INTO orders(token,invite,template,price,names,date,venue,instructions,details_json,bank_code,bank_account,bank_owner,cover_jpeg,owner_id,owner_email,discount,list_price,package_price,paid,expires,duration,paid_at,published)
                   VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
                (token,secrets.token_urlsafe(24),template,0 if is_test else deal["price"],names,date,venue,settings,
                 json.dumps(extra, ensure_ascii=False), bank_code, bank_account, bank_owner, stored[0] or None,
                 self.user["id"],self.user["email"],"LOCAL-TEST" if is_test else deal["code"],deal["original"],pkg_price,
                 1 if is_test else 0, now+365*rentals.DAY if is_test else None, 365 if is_test else rentals.DEFAULT_DAYS,
                 now if is_test else None, 1)
            )
            if stored[1]:
                r2_store.put_media(db,new_order.lastrowid,"cover","image/jpeg",stored)
            db.execute("INSERT INTO requests VALUES(?,?)",(request_key,token))
            return {"token":token}
        elif path.startswith("rsvp/"):
            invite_key = path.removeprefix("rsvp/").strip()
            rentals.public_order(db,invite_key)
            throttle(self.client_address[0],"rsvp:"+invite_key)
            name = str(data.get("name", "")).strip()[:80]
            if not name:
                raise ValueError("Vui lòng nhập họ và tên.")
            side = str(data.get("side", "Bạn chung")).strip()[:30]
            attendance = str(data.get("attendance", "Sẽ đến chung vui")).strip()[:40]
            try:
                guests = max(0, min(20, int(data.get("guests", 1))))
            except (TypeError, ValueError):
                guests = 1
            if side not in ("Nhà Trai","Nhà Gái","Bạn chung") or attendance not in ("Sẽ đến chung vui","Rất tiếc bận mất rồi"):
                raise ValueError("Vui lòng chọn nhóm khách và tình trạng tham dự.")
            guests = max(1, guests) if attendance == "Sẽ đến chung vui" else 0
            phone = str(data.get("phone", "")).strip()[:30]
            wish = str(data.get("wish", "")).strip()[:500]
            picture=None
            if data.get("picture"):
                if not wish:
                    raise ValueError("Nhập lời chúc để gửi kèm ảnh.")
                owner=db.execute("SELECT owner_id FROM orders WHERE invite=?",(invite_key,)).fetchone()[0]
                if not owner:
                    raise ValueError("Thiệp này chưa hỗ trợ nhận ảnh.")
                if db.execute("SELECT COUNT(*) FROM rsvps WHERE invite=? AND attachment IS NOT NULL",(invite_key,)).fetchone()[0]>=300:
                    raise ValueError("Album lời chúc đã đầy. Hãy bỏ ảnh và gửi lại.")
                try:
                    raw=base64.b64decode(data["picture"],validate=True)
                    with Image.open(io.BytesIO(raw),formats=["JPEG"]) as image:
                        if max(image.size)>960:
                            raise ValueError()
                        out=io.BytesIO()
                        image.convert("RGB").save(out,format="JPEG",quality=80)
                        picture=out.getvalue()
                        if len(picture)>320000:
                            raise ValueError()
                except (ValueError,TypeError,OSError,Image.DecompressionBombError):
                    raise ValueError("Không đọc được ảnh. Vui lòng chọn ảnh khác.") from None
                try:
                    ops.client(db,{"id":owner},len(picture))
                except Problem:
                    raise ValueError("Chưa thể nhận thêm ảnh. Hãy bỏ ảnh và gửi lại lời chúc.") from None
            stored=files.store(picture,"image/jpeg")
            db.execute(
                "INSERT INTO rsvps(invite,name,side,attendance,guests,phone,wish,attachment,r2_key,r2_size) VALUES(?,?,?,?,?,?,?,?,?,?)",
                (invite_key, name, side, attendance, guests, phone, wish, *stored)
            )
            return {"ok": True}
        elif path=="admin/price":
            price=data["price"]
            product = db.execute("SELECT price FROM products WHERE id=?", (data["id"],)).fetchone()
            if product is None or type(price) is not int or not 99000<=price<=399000:
                raise ValueError("Giá phải là số nguyên từ 99.000 đến 399.000 đồng.")
            previous = product["price"]
            if previous != price:
                if data.get("previous", previous) != previous:
                    raise ValueError("Giá mẫu đã thay đổi ở phiên khác. Vui lòng tải lại trang.")
                db.execute("UPDATE products SET price=? WHERE id=?", (price, data["id"]))
                db.execute("INSERT INTO price_history(template,old_price,new_price) VALUES(?,?,?)",
                           (data["id"], previous, price))
            return {"ok":True}
        elif path=="admin/settings":
            throttle(self.client_address[0],"payment",record=False)
            confirmation=str(data.get("confirmation",""))
            if not hmac.compare_digest(confirmation.encode(),self.server.payment_key.encode()):
                throttle(self.client_address[0],"payment")
                raise Problem(403,"Cần mã xác nhận thanh toán riêng của chủ cửa hàng.")
            secret,last=db.execute("SELECT secret,last_step FROM security").fetchone()
            if secret:
                try:
                    ops.check_otp(db,secret,data.get("otp"),last)
                except Problem:
                    throttle(self.client_address[0],"payment")
                    raise Problem(403,"Nhập mã OTP mới, khác mã đã dùng khi đăng nhập.") from None
            if data.get("revision") != settings_row["revision"]:
                raise Problem(409,"Cấu hình đã đổi ở phiên khác. Hãy tải lại trang và kiểm tra lại.")
            instructions = data.get("instructions", "")
            bcode = data.get("bankCode", "")
            bacc = data.get("bankAccount", "")
            bown = data.get("bankOwner", "")
            if not isinstance(instructions,str) or len(instructions)>1800:
                raise ValueError("Hướng dẫn tối đa 1800 ký tự.")
            if not all(isinstance(v, str) and len(v) <= 80 for v in (bcode, bacc, bown)):
                raise ValueError("Thông tin ngân hàng không hợp lệ.")
            bcode,bacc,bown=bcode.strip().upper(),"".join(bacc.split()),bown.strip().upper()
            if any((bcode,bacc,bown)) and not (
                    re.fullmatch("[A-Z0-9]{2,20}",bcode) and re.fullmatch("[0-9]{4,40}",bacc)
                    and re.fullmatch("[A-Z0-9 .&-]{2,80}",bown)):
                raise ValueError("Nhập đủ mã ngân hàng, số tài khoản và tên chủ tài khoản không dấu.")
            def masked(code,account):
                return code+" ····"+account[-4:] if account else "Chưa đặt"
            previous=masked(bank_code,bank_account)
            updated=masked(bcode,bacc)
            fields=[label for label,a,b in [
                ("Ngân hàng",bank_code,bcode),("Số tài khoản",bank_account,bacc),
                ("Chủ tài khoản",bank_owner,bown),("Hướng dẫn",settings,instructions)
            ] if a!=b]
            if not fields:
                return {"ok":True,"revision":settings_row["revision"]}
            db.execute("INSERT INTO payment_log VALUES(?,?,?,?,?)",
                (settings_row["revision"]+1,int(time.time()),previous,updated,", ".join(fields)))
            rentals.audit(db,"payment", f"Đổi thanh toán · {previous} → {updated}")
            db.execute(
                "UPDATE settings SET revision=revision+1, instructions=?, bank_code=?, bank_account=?, bank_owner=?",
                (instructions, bcode.strip().upper(), "".join(bacc.split()), bown.strip().upper())
            )
            return {"ok":True,"revision":settings_row["revision"]+1}
        elif path in {"admin/paid","admin/rental"}:
            return rentals.manage(db,path,data)
        raise LookupError()

if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("--port",type=int,default=8765)
    parser.add_argument("--host",default="127.0.0.1")
    args=parser.parse_args()
    server=ShopServer((args.host,args.port),partial(Handler,directory=str(ROOT)))
    server.bucket=r2_store.load(DATA)
    server.key=initialize()
    with closing(connect()) as db:
        if server.bucket is None and db.execute("SELECT 1 FROM media WHERE r2_key IS NOT NULL UNION ALL SELECT 1 FROM rsvps WHERE r2_key IS NOT NULL LIMIT 1").fetchone():
            raise RuntimeError("Đã có tệp R2. Kiểm tra cấu hình bằng python shop/setup_r2.py --check.")
    print("Media storage:", "Cloudflare R2" if server.bucket else "SQLite",flush=True)
    server.payment_key=(DATA / "payment-key").read_text().strip()
    if not server.key or not server.payment_key:
        raise RuntimeError("Thiếu mã quản trị hoặc mã xác nhận thanh toán.")
    if (args.host not in ("localhost","127.0.0.1") or os.getenv("NEP_HTTPS")) and len(server.key)<16:
        raise RuntimeError("Đặt NEP_ADMIN_KEY dài ít nhất 16 ký tự trước khi chạy công khai.")
    print(f"Shop: http://{args.host}:{args.port}/shop/  |  Admin key file: {DATA / 'admin-key'}",flush=True)
    threading.Thread(target=ops.maintenance,args=(connect,DATA,server.bucket),daemon=True).start()
    server.serve_forever()
