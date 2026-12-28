"""Private R2 object storage for customer media. Database rows control access."""
from contextlib import contextmanager, closing
from pathlib import Path
import json
import os
import re
import secrets
import sys

from accounts import Problem

FIELDS = ("R2_ACCOUNT_ID", "R2_BUCKET", "R2_ACCESS_KEY_ID", "R2_SECRET_ACCESS_KEY")
CONFIG = "r2.dat"


def protect_windows(data, decrypt=False):
    """Use the current Windows user's DPAPI key with no UI."""
    import ctypes as c
    from ctypes import wintypes as w

    class Blob(c.Structure):
        _fields_ = [("size", w.DWORD), ("data", c.c_void_p)]

    buf = c.create_string_buffer(data)
    source, target = Blob(len(data), c.addressof(buf)), Blob()
    api = c.windll.crypt32
    operation = api.CryptUnprotectData if decrypt else api.CryptProtectData
    if not operation(c.byref(source), None, None, None, None, 1, c.byref(target)):
        raise OSError("Không thể dùng khóa R2 của tài khoản Windows này.")
    try:
        return c.string_at(target.data, target.size)
    finally:
        c.windll.kernel32.LocalFree(c.c_void_p(target.data))


def save_config(folder, config):
    folder.mkdir(mode=0o700, parents=True, exist_ok=True)
    raw = json.dumps(config).encode()
    if os.name == "nt":
        raw = protect_windows(raw)
    tmp = folder / ("r2-" + secrets.token_hex(8) + ".tmp")
    try:
        flags = os.O_WRONLY | os.O_CREAT | os.O_EXCL | getattr(os, "O_BINARY", 0)
        with os.fdopen(os.open(tmp, flags, 0o600), "wb") as out:
            out.write(raw)
        tmp.replace(folder / CONFIG)
    finally:
        tmp.unlink(missing_ok=True)


def load(folder):
    if any(key in os.environ for key in FIELDS):
        return Bucket({key: os.environ.get(key, "") for key in FIELDS})
    path = folder / CONFIG
    if not path.exists():
        return None
    raw = path.read_bytes()
    if os.name == "nt":
        raw = protect_windows(raw, decrypt=True)
    return Bucket(json.loads(raw))


def unavailable():
    return Problem(503, "Kho tệp R2 đang không khả dụng. Vui lòng thử lại sau.")


class Bucket:
    def __init__(self, config):
        account, name, access, secret = (config.get(k, "").strip() for k in FIELDS)
        if not (re.fullmatch("[a-fA-F0-9]{32}", account)
                and re.fullmatch("[a-z0-9][a-z0-9-]{1,61}[a-z0-9]", name)
                and access and secret):
            raise ValueError("Cần Account ID, tên bucket, Access Key ID và Secret Access Key của R2.")
        vendor = str(Path(__file__).parent / ".vendor")
        if vendor not in sys.path:
            sys.path.append(vendor)
        import boto3
        from botocore.config import Config
        self.name = name
        self.client = boto3.client(
            "s3", endpoint_url=f"https://{account}.r2.cloudflarestorage.com",
            aws_access_key_id=access, aws_secret_access_key=secret, region_name="auto",
            config=Config(signature_version="s3v4", s3={"addressing_style":"path"},
                          connect_timeout=4, read_timeout=30, retries={"total_max_attempts":2},
                          request_checksum_calculation="when_required",
                          response_checksum_validation="when_required")
        )

    def _call(self, method, **kwargs):
        try:
            return getattr(self.client, method)(Bucket=self.name, **kwargs)
        except Exception:
            raise unavailable() from None

    def put(self, key, data, mime):
        self._call("put_object", Key=key, ContentType=mime, Body=data,
                   CacheControl="private, no-store")

    def read(self, key, start, end):
        result = self._call("get_object", Key=key, Range=f"bytes={start}-{end}")
        if result["ContentLength"] != end-start+1:
            result["Body"].close()
            raise unavailable()
        return result["Body"]

    def delete(self, key):
        self._call("delete_object", Key=key)

    def probe(self):
        data = secrets.token_bytes(32)
        key = "checks/" + secrets.token_hex(16)
        self.put(key, data, "application/octet-stream")
        try:
            with closing(self.read(key, 2, 30)) as stream:
                if stream.read() != data[2:31]:
                    raise unavailable()
        finally:
            self.delete(key)


def setup(db, column):
    for table in ("media", "rsvps"):
        column(db, table, "r2_key", "TEXT")
        column(db, table, "r2_size", "INTEGER")
    db.executescript("""
        CREATE TABLE IF NOT EXISTS retired_objects(object_key TEXT PRIMARY KEY);
        CREATE TRIGGER IF NOT EXISTS media_removed AFTER DELETE ON media
        WHEN old.r2_key IS NOT NULL BEGIN
            INSERT OR IGNORE INTO retired_objects VALUES(old.r2_key);
        END;
        CREATE TRIGGER IF NOT EXISTS media_replaced AFTER UPDATE OF r2_key ON media
        WHEN old.r2_key IS NOT NULL AND old.r2_key IS NOT new.r2_key BEGIN
            INSERT OR IGNORE INTO retired_objects VALUES(old.r2_key);
        END;
        CREATE TRIGGER IF NOT EXISTS wish_removed AFTER DELETE ON rsvps
        WHEN old.r2_key IS NOT NULL BEGIN
            INSERT OR IGNORE INTO retired_objects VALUES(old.r2_key);
        END;
    """)


def stats(db, enabled):
    remote, local, size = db.execute("""
        SELECT count(r2_key), count(*)-count(r2_key), coalesce(sum(r2_size),0)
        FROM (
            SELECT r2_key,r2_size FROM media
            UNION ALL SELECT r2_key,r2_size FROM rsvps WHERE attachment IS NOT NULL
            UNION ALL SELECT NULL,NULL FROM orders WHERE cover_jpeg IS NOT NULL
        )""").fetchone()
    pending = db.execute("SELECT count(*) FROM retired_objects").fetchone()[0]
    return {"enabled":enabled,"remote":remote,"local":local,"bytes":size,"pending":pending}


def cleanup(db, bucket, limit=20):
    """Retry deletes only for committed replacements/removals, never active files."""
    if not bucket:
        return
    for (key,) in db.execute("SELECT object_key FROM retired_objects LIMIT ?", (limit,)).fetchall():
        try:
            bucket.delete(key)
        except Problem:
            break
        with db:
            db.execute("DELETE FROM retired_objects WHERE object_key=?", (key,))


class Changes:
    def __init__(self, bucket):
        self.bucket = bucket
        self.created = []

    def store(self, data, mime, *, verify=False):
        if not data or self.bucket is None:
            return data, None, None
        key = "media/" + secrets.token_hex(24)
        self.created.append(key)
        self.bucket.put(key, data, mime)
        if verify:
            with closing(self.bucket.read(key, 0, len(data)-1)) as stream:
                if stream.read() != data:
                    raise unavailable()
        return b"", key, len(data)


@contextmanager
def changes(db, bucket):
    staged = Changes(bucket)
    try:
        with db:
            yield staged
    except BaseException:
        # A failed commit must not replace the previous object's reference.
        for key in staged.created:
            try:
                bucket.delete(key)
            except Problem:
                with db:
                    db.execute("INSERT OR IGNORE INTO retired_objects VALUES(?)", (key,))
        raise


def put_media(db, order_id, slot, mime, stored):
    db.execute("""INSERT INTO media(order_id,slot,mime,content,r2_key,r2_size)
                  VALUES(?,?,?,?,?,?) ON CONFLICT(order_id,slot) DO UPDATE SET
                  mime=excluded.mime,content=excluded.content,r2_key=excluded.r2_key,r2_size=excluded.r2_size""",
               (order_id, slot, mime, *stored))


def get_media(db, order_id, slot):
    row = db.execute("SELECT mime,content,r2_key,r2_size FROM media WHERE order_id=? AND slot=?",
                     (order_id, slot)).fetchone()
    if not row and slot == "cover":
        row = db.execute("SELECT 'image/jpeg',cover_jpeg,NULL,NULL FROM orders WHERE id=?",
                         (order_id,)).fetchone()
    return row
