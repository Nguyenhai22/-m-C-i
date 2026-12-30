"""Private account data and editor state. Published content stays in orders."""
import json
import re
import time

import operations as ops
import r2_store
import rentals
from accounts import Problem


def guarded_fields(extra, source):
    if not isinstance(extra,dict):
        raise ValueError()
    for side in ("groom","bride"):
        for suffix in ("Account","Owner","Bank"):
            key=side+suffix
            extra.pop(key,None)
            if key in source:
                extra[key]=source[key]


def chunk(db, uid, nonce, raw, token, slot, headers):
    """A single bounded, resumable transfer per account. Retries replace a part."""
    index=int(headers.get("X-Part","-1"))
    count=int(headers.get("X-Parts","0"))
    block=1024*1024
    if (not re.fullmatch("[a-zA-Z0-9-]{12,64}",nonce) or not 0<=index<count<=
            {"film":40,"music":12}.get(slot,2) or len(raw)>block or
            (index<count-1 and len(raw)!=block)):
        raise ValueError("Phần tải lên không hợp lệ.")
    key=f"{token}/{slot}/{headers.get('X-Version')}/{nonce}/{count}"
    db.execute("BEGIN IMMEDIATE")
    if index==0:
        db.execute("DELETE FROM upload_parts WHERE uid=?",(uid,))
    elif db.execute("SELECT count(*) FROM upload_parts WHERE uid=? AND nonce=? AND part<?",
                    (uid,key,index)).fetchone()[0]!=index:
        raise Problem(409,"Phiên tải đã hết. Vui lòng chọn lại tệp.")
    if index<count-1:
        db.execute("INSERT OR REPLACE INTO upload_parts VALUES(?,?,?,?,?)",(uid,key,index,int(time.time()),raw))
        db.commit()
        return None
    result=b"".join(r[0] for r in db.execute(
        "SELECT body FROM upload_parts WHERE uid=? AND nonce=? ORDER BY part",(uid,key)))+raw
    db.commit()
    return result


def setup(db):
    db.executescript("""
        CREATE TABLE IF NOT EXISTS profiles(
            uid TEXT PRIMARY KEY, name TEXT NOT NULL, avatar TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS favorites(
            uid TEXT, template INTEGER, PRIMARY KEY(uid,template));
        CREATE TABLE IF NOT EXISTS editors(
            order_id INTEGER PRIMARY KEY, uid TEXT NOT NULL);
        CREATE INDEX IF NOT EXISTS editors_uid ON editors(uid);
        CREATE TABLE IF NOT EXISTS private_drafts(
            order_id INTEGER, uid TEXT, body TEXT, saved INTEGER, PRIMARY KEY(order_id,uid));
        CREATE TABLE IF NOT EXISTS revisions(
            order_id INTEGER, version INTEGER, body TEXT, saved INTEGER,
            PRIMARY KEY(order_id,version));
        CREATE TABLE IF NOT EXISTS recycle(
            id INTEGER PRIMARY KEY AUTOINCREMENT, order_id INTEGER, slot TEXT,
            mime TEXT, content BLOB, r2_key TEXT, r2_size INTEGER, until_ts INTEGER);
        CREATE INDEX IF NOT EXISTS recycle_order ON recycle(order_id);
        CREATE TABLE IF NOT EXISTS upload_parts(
            uid TEXT, nonce TEXT, part INTEGER, stamp INTEGER, body BLOB,
            PRIMARY KEY(uid,nonce,part));
    """)


def summary(db, uid):
    profile = db.execute("SELECT name,avatar FROM profiles WHERE uid=?", (uid,)).fetchone()
    used,quota = db.execute("""SELECT coalesce(bytes_used,0),quota FROM clients
        LEFT JOIN owner_storage_with_wishes ON owner_id=uid WHERE uid=?""", (uid,)).fetchone()
    return {"profile":dict(profile) if profile else {"name":"","avatar":""},
            "used":used, "quota":quota,
            "favorites":[r[0] for r in db.execute("SELECT template FROM favorites WHERE uid=? ORDER BY rowid", (uid,))]}


def remember(db, row):
    record = db.execute("""SELECT names,date,venue,details_json FROM orders WHERE id=?""",
                        (row["id"],)).fetchone()
    snapshot = dict(record)
    snapshot["extra"] = json.loads(snapshot.pop("details_json"))
    db.execute("INSERT INTO revisions VALUES(?,?,?,?)",
               (row["id"],row["version"],json.dumps(snapshot,ensure_ascii=False),int(time.time())))
    db.execute("""DELETE FROM revisions WHERE order_id=? AND version NOT IN
        (SELECT version FROM revisions WHERE order_id=? ORDER BY version DESC LIMIT 12)""",
        (row["id"],row["id"]))


def cleanup(db):
    now = int(time.time())
    db.execute("""INSERT OR IGNORE INTO retired_objects
        SELECT r2_key FROM recycle WHERE until_ts<=? AND r2_key IS NOT NULL""",(now,))
    db.execute("DELETE FROM recycle WHERE until_ts<=?", (now,))
    db.execute("DELETE FROM upload_parts WHERE stamp<?", (now-3600,))
    db.execute("DELETE FROM private_drafts WHERE saved<?", (now-30*rentals.DAY,))


def recycle(db, row, slot):
    if slot not in rentals.SLOTS:
        raise ValueError()
    asset = r2_store.get_media(db,row["id"],slot)
    if not asset or not (asset[1] or asset[2]):
        raise Problem(404,"Không tìm thấy tệp.")
    db.execute("""INSERT INTO recycle(order_id,slot,mime,content,r2_key,r2_size,until_ts)
        VALUES(?,?,?,?,?,?,?)""",(row["id"],slot,*asset,int(time.time())+30*rentals.DAY))


def dashboard(db, order, uid):
    oid = order["id"]
    owner = uid == order["owner_id"]
    draft = db.execute("SELECT saved,body FROM private_drafts WHERE order_id=? AND uid=?",
                       (oid,uid)).fetchone()
    editor = db.execute("SELECT email FROM editors JOIN clients USING(uid) WHERE order_id=?", (oid,)).fetchone()
    history = db.execute("SELECT version,saved,body FROM revisions WHERE order_id=? ORDER BY version DESC", (oid,))
    trash = db.execute("""SELECT id,slot,until_ts,coalesce(r2_size,length(content)) AS size
        FROM recycle WHERE order_id=? AND until_ts>? ORDER BY id DESC""",(oid,int(time.time())))
    return {"editor":editor[0] if owner and editor else "",
            "draft":dict(saved=draft[0],body=json.loads(draft[1])) if draft else None,
            "history":[dict(version=v,saved=s,body=json.loads(b)) for v,s,b in history] if owner else [],
            "trash":[dict(r) for r in trash] if owner else []}


def handle(db, path, user, data, sanitize, avatar):
    if not user:
        raise Problem(401,"Vui lòng đăng nhập.")
    ops.client(db,user)
    uid=user["id"]
    action,_,token=path.partition("/")
    if action=="profile" and data is not None:
        name=data["name"]
        if not isinstance(name,str) or len(name)>60:
            raise ValueError("Tên tối đa 60 ký tự.")
        image=avatar(data["avatar"])
        db.execute("INSERT OR REPLACE INTO profiles VALUES(?,?,?)",(uid,name.strip(),image))
        return {"ok":True}
    if action=="favorite" and data is not None:
        tid=data["template"]
        if type(tid)!=int or not db.execute("SELECT 1 FROM products WHERE id=?", (tid,)).fetchone() or type(data["saved"])!=bool:
            raise ValueError()
        sql="INSERT OR IGNORE INTO favorites VALUES(?,?)" if data["saved"] else "DELETE FROM favorites WHERE uid=? AND template=?"
        db.execute(sql,(uid,tid))
        return {"ok":True}
    if action=="me" and data is None:
        return summary(db,uid)
    order=rentals.owner_order(db,token,user,True,shared=action in ("studio","draft"))
    oid=order["id"]
    if action=="studio" and data is None:
        return dashboard(db,order,uid)
    if data is None:
        raise LookupError()
    if action=="draft":
        if data.get("discard"):
            db.execute("DELETE FROM private_drafts WHERE order_id=? AND uid=?",(oid,uid))
            return {"ok":True}
        if data.get("version")!=order["version"]:
            raise Problem(409,"Đã có thay đổi từ thiết bị khác. Mở lại thiệp trước khi lưu.")
        fields={k:data[k][:size] for k,size in (("names",90),("date",10),("venue",240),("slug",54))
                if isinstance(data.get(k),str)}
        fields.update(extra=sanitize(data["extra"]),version=order["version"],shareCover=data.get("shareCover") is True)
        rentals.check_options(order["package_price"],fields["extra"])
        db.execute("INSERT OR REPLACE INTO private_drafts VALUES(?,?,?,?)",
                   (oid,uid,json.dumps(fields,ensure_ascii=False),int(time.time())))
        return {"ok":True}
    if order["owner_id"]!=uid:
        raise Problem(403,"Chỉ chủ thiệp được thực hiện thao tác này.")
    if action=="editor":
        email=data["email"]
        if not isinstance(email,str):
            raise ValueError()
        email=email.strip().lower()
        old=db.execute("SELECT uid FROM editors WHERE order_id=?",(oid,)).fetchone()
        if old:
            db.execute("DELETE FROM private_drafts WHERE order_id=? AND uid=?",(oid,old[0]))
        db.execute("DELETE FROM editors WHERE order_id=?",(oid,))
        if email:
            target=db.execute("SELECT uid FROM clients WHERE lower(email)=? AND blocked=0 AND uid<>?",(email,uid)).fetchall()
            if len(target)!=1:
                raise ValueError("Hãy dùng email của người đã đăng nhập cửa hàng bằng tài khoản riêng.")
            db.execute("INSERT INTO editors VALUES(?,?)",(oid,target[0][0]))
        rentals.audit(db,"editor",f"NG-{oid} · "+("Cấp quyền sửa" if email else "Thu hồi quyền sửa"))
        return {"ok":True}
    if action in ("restore","purge"):
        item=db.execute("SELECT * FROM recycle WHERE order_id=? AND id=? AND until_ts>?",
                        (oid,data["id"],int(time.time()))).fetchone()
        if not item:
            raise Problem(404,"Tệp không còn trong thùng rác.")
        if action=="restore":
            slot=item["slot"]
            rentals.check_slot(order["package_price"],slot)
            if order["version"]!=data["version"] or slot in rentals.media_slots(db,oid):
                raise Problem(409,"Thiệp đã đổi hoặc vị trí đã có tệp. Hãy kiểm tra trước khi khôi phục.")
            r2_store.put_media(db,oid,slot,item["mime"],(item["content"],item["r2_key"],item["r2_size"]))
            db.execute("UPDATE orders SET version=version+1 WHERE id=?",(oid,))
        elif item["r2_key"]:
            db.execute("INSERT OR IGNORE INTO retired_objects VALUES(?)",(item["r2_key"],))
        db.execute("DELETE FROM recycle WHERE id=?",(item["id"],))
        return {"version":order["version"]+int(action=="restore"),"slot":item["slot"]}
    raise LookupError()
