"""Optional public invitation names. Retired names stay reserved to the original order."""
import html
import os
import re
from contextlib import closing
from urllib.parse import urlsplit
import rentals
from accounts import Problem

SLUG = re.compile(r"[a-z0-9]+(?:-[a-z0-9]+)*")
RESERVED = set("shop admin index images fonts media css js api auth login orders payment invite account assets support help contact about pricing backup".split())

def setup(db):
    db.executescript("""
        CREATE TABLE IF NOT EXISTS short_links(
           slug TEXT PRIMARY KEY, order_id INTEGER NOT NULL REFERENCES orders(id),
           active INTEGER NOT NULL, show_cover INTEGER NOT NULL
        );
        CREATE UNIQUE INDEX IF NOT EXISTS current_link ON short_links(order_id) WHERE active=1;
    """)

def current(db, order_id):
    row = db.execute("SELECT slug,show_cover FROM short_links WHERE order_id=? AND active=1",(order_id,)).fetchone()
    return {"slug":row[0] if row else "", "shareCover":bool(row and row[1])}

def change(db, order_id, data):
    if "slug" not in data:
        return
    slug=data["slug"]
    if not isinstance(slug,str) or (slug and (not 4<=len(slug)<=54 or not SLUG.fullmatch(slug) or slug in RESERVED)):
        raise ValueError("Đường dẫn cần 4–54 ký tự a-z, số hoặc gạch nối. Vui lòng chọn tên khác.")
    if slug:
        owner=db.execute("SELECT order_id FROM short_links WHERE slug=?",(slug,)).fetchone()
        if owner and owner[0]!=order_id:
            raise Problem(409,"Đường dẫn này đã được dùng. Hãy thêm ngày cưới hoặc chọn tên khác.")
    db.execute("UPDATE short_links SET active=0 WHERE order_id=?",(order_id,))
    if slug:
        db.execute("""INSERT INTO short_links(slug,order_id,active,show_cover) VALUES(?,?,1,?)
          ON CONFLICT(slug) DO UPDATE SET active=1,show_cover=excluded.show_cover""",
          (slug,order_id,int(data.get("shareCover") is True)))

def origin(handler):
    domain=os.getenv("NEP_DOMAIN","").strip().lower()
    if re.fullmatch(r"[a-z0-9.-]+\.[a-z]{2,}",domain):
        return "https://"+domain
    host=handler.headers.get("Host","")
    if not re.fullmatch(r"(?:localhost|127\.0\.0\.1|\[::1\])(?::[0-9]{1,5})?",host):
        return ""
    return "http://"+host

def serve(handler,connect):
    path=urlsplit(handler.path).path
    match=re.fullmatch(r"/([a-z0-9-]{4,54})(/cover\.jpg|/)?",path)
    if not match or match[1] in RESERVED:
        return False
    slug=match[1]
    with closing(connect()) as db:
        row=db.execute("""SELECT o.id,o.invite,o.names,o.date,o.version,l.show_cover,
          (o.cover_jpeg IS NOT NULL OR EXISTS (SELECT 1 FROM media WHERE order_id=o.id AND slot='cover')) AS has_cover
          FROM short_links l JOIN orders o ON o.id=l.order_id WHERE slug=? AND active=1""",(slug,)).fetchone()
        try:
            if not row:
                raise Problem(404,"Không tìm thấy thiệp.")
            rentals.public_order(db,row["invite"])
        except Problem as error:
            content=("<!doctype html><html lang=vi><meta charset=utf-8><meta name=viewport content='width=device-width,initial-scale=1'><title>Hải Nguyễn</title><body style='background:#f9f1e5;color:#76273a;text-align:center;padding:18vh 6vw;font:22px Georgia'><h1>Hải Nguyễn</h1><p>"+html.escape(str(error))+"</p></body></html>").encode()
            send(handler,content,"text/html; charset=utf-8",error.code)
            return True
        prefix=origin(handler)
        link=prefix+"/"+slug
        use_cover=row["show_cover"] and row["has_cover"]
        if match[2]=="/cover.jpg":
            if not use_cover:
                handler.send_error(404)
                return True
            photo=db.execute("""SELECT coalesce((SELECT content FROM media WHERE order_id=? AND slot='cover'),cover_jpeg)
                                 FROM orders WHERE id=?""",(row["id"],row["id"])).fetchone()[0]
            send(handler,photo,"image/jpeg")
            return True
        image=link+"/cover.jpg?v="+str(row["version"]) if use_cover else prefix+"/images/wedding-5.jpg"
        title=html.escape(row["names"]+" · Thiệp mời",quote=True)
        date=html.escape(".".join(row["date"].split("-")[::-1]))
        # The invitation token is used only to request the active invitation, never the owner token.
        token=html.escape(row["invite"],quote=True)
        page=f"""<!doctype html>
<html lang="vi"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title}</title><meta name="robots" content="noindex,nofollow">
<meta property="og:type" content="website"><meta property="og:locale" content="vi_VN">
<meta property="og:title" content="{title}"><meta property="og:site_name" content="Hải Nguyễn">
<meta property="og:url" content="{link}"><meta property="og:image" content="{image}">
<meta property="og:description" content="Trân trọng kính mời bạn đến chung vui ngày {date}.">
<meta name="twitter:card" content="summary_large_image"><link rel="canonical" href="{link}">
<style>body{{margin:0;color:#752438;background:#fbf1df;display:grid;place-items:center;height:100dvh;font:21px Georgia;text-align:center}}iframe{{position:fixed;inset:0;border:0;width:100%;height:100%}}</style></head>
<body data-invite="{token}"><p role="status">Đang mở thiệp…</p>
<script src="/js/folio.js"></script><script src="/shop/catalog.js"></script>
<script src="/shop/experience.js"></script><script src="/shop/collections.js"></script>
<script src="/shop/delivery.js"></script></body></html>"""
        send(handler,page.encode(),"text/html; charset=utf-8")
        return True

def send(handler,data,mime,status=200):
    handler.send_response(status)
    handler.send_header("Content-Type",mime)
    handler.send_header("Cache-Control","private, no-store")
    handler.send_header("Content-Length",str(len(data)))
    handler.end_headers()
    if handler.command!="HEAD":
        handler.wfile.write(data)
