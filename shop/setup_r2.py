"""Configure R2 locally. No credentials are accepted as command line arguments."""
import argparse
from contextlib import closing
from getpass import getpass
import os
import re
import sqlite3
import sys
import time

import r2_store
import server
from accounts import Problem


def inventory():
    return [
        ("cover", "orders", "cover_jpeg"),
        ("album", "media", "content"),
        ("wish", "rsvps", "attachment")
    ]


def report(db):
    for kind, table, field in inventory():
        n, size = db.execute(f"SELECT count(*),coalesce(sum(length({field})),0) FROM {table} WHERE length({field})>0").fetchone()
        print(f"{kind} · {n} tệp cục bộ · {size} byte")


def migrate(db, bucket):
    if not bucket:
        raise ValueError("Chưa kết nối R2.")
    count = 0
    for kind, table, field in inventory():
        ids = db.execute(f"SELECT rowid FROM {table} WHERE length({field})>0").fetchall()
        for (rowid,) in ids:
            with r2_store.changes(db, bucket) as files:
                db.execute("BEGIN IMMEDIATE")
                row = db.execute(f"SELECT * FROM {table} WHERE rowid=?", (rowid,)).fetchone()
                if not row or not row[field]:
                    continue
                if kind == "cover" and db.execute(
                    "SELECT 1 FROM media WHERE order_id=? AND slot='cover'", (rowid,)
                ).fetchone():
                    raise ValueError("Đơn có hai ảnh bìa. Cần kiểm tra trước khi chuyển.")
                mime = row["mime"] if kind == "album" else "image/jpeg"
                stored = files.store(row[field], mime, verify=True)
                if kind == "cover":
                    r2_store.put_media(db, rowid, "cover", mime, stored)
                    db.execute("UPDATE orders SET cover_jpeg=NULL WHERE id=?", (rowid,))
                else:
                    db.execute(f"UPDATE {table} SET {field}=?,r2_key=?,r2_size=? WHERE rowid=?", (*stored, rowid))
                count += 1
    return count


def account_id(folder):
    # A local account hint does not enable R2 or override the server's credentials.
    hint = folder / "r2-account-id"
    if hint.is_file():
        account = hint.read_text(encoding="utf-8-sig").strip()
        if not re.fullmatch("[a-fA-F0-9]{32}", account):
            raise ValueError("Kiểm tra Account ID trong tệp r2-account-id.")
        print(f"Account ID đã điền · {account[:4]}…{account[-4:]}")
        return account
    return input("Account ID: ").strip()


def main():
    parser = argparse.ArgumentParser(description="Kết nối kho tệp Cloudflare R2 cho Hải Nguyễn")
    choices = parser.add_mutually_exclusive_group()
    choices.add_argument("--check", action="store_true", help="Kiểm tra ghi, đọc từng phần và xóa tệp thử")
    choices.add_argument("--inventory", action="store_true", help="Chỉ đếm tệp cục bộ")
    choices.add_argument("--migrate", action="store_true", help="Sao lưu và chuyển tệp cũ lên R2 khi máy chủ đã dừng")
    args = parser.parse_args()
    folder = server.DATA.resolve()
    if folder.is_relative_to(server.ROOT.resolve()):
        raise ValueError("Đặt NEP_DATA ngoài thư mục mã nguồn trước khi cấu hình R2.")
    if args.inventory:
        path = folder / "store.sqlite"
        if not path.exists():
            print("Chưa có dữ liệu.")
            return
        with closing(sqlite3.connect(path.as_uri()+"?mode=ro", uri=True)) as db:
            report(db)
        return
    if args.check or args.migrate:
        bucket = r2_store.load(folder)
        if not bucket:
            raise ValueError("Chưa cấu hình R2. Chạy python shop/setup_r2.py để kết nối.")
        bucket.probe()
        print("R2 hoạt động. Đã ghi, đọc một đoạn và xóa tệp thử.")
        if args.migrate:
            if not (folder/"store.sqlite").is_file():
                raise ValueError("Không tìm thấy dữ liệu để chuyển.")
            dest = folder / "backups" / f"before-r2-{time.time_ns()}.sqlite"
            dest.parent.mkdir(parents=True, exist_ok=True, mode=0o700)
            with closing(server.connect()) as db, closing(sqlite3.connect(dest)) as backup:
                db.backup(backup)
                if backup.execute("PRAGMA quick_check").fetchone()[0] != "ok":
                    raise ValueError("Kiểm tra bản sao thất bại.")
            dest.chmod(0o600)
            server.initialize()
            with closing(server.connect()) as db:
                print("Đã chuyển và đối chiếu",migrate(db, bucket),"tệp.")
        return
    if any(k in os.environ for k in r2_store.FIELDS):
        raise ValueError("Máy đang dùng biến môi trường R2. Hãy chạy với --check.")
    if not (sys.stdin.isatty() and sys.stderr.isatty()):
        raise ValueError("Hãy chạy trong cửa sổ Terminal để nhập khóa an toàn.")
    print("Nhập khóa S3 của Cloudflare R2. Hai dòng nhập khóa sẽ không hiện ký tự.")
    config = dict(zip(r2_store.FIELDS, [
        account_id(folder),
        input("Bucket [hai-nguyen-media]: ").strip() or "hai-nguyen-media",
        getpass("Access Key ID: ").strip(),
        getpass("Secret Access Key: ").strip()
    ]))
    bucket = r2_store.Bucket(config)
    if (folder/r2_store.CONFIG).exists():
        old = r2_store.load(folder)
        if (old.name, old.client.meta.endpoint_url) != (bucket.name, bucket.client.meta.endpoint_url):
            raise ValueError("Cấu hình hiện tại dùng bucket khác. Cần chuyển dữ liệu trước khi đổi.")
    bucket.probe()
    r2_store.save_config(folder, config)
    print("Kết nối R2 thành công. Khởi động lại máy chủ để dùng R2 cho tệp mới.")


if __name__ == "__main__":
    for stream in (sys.stdout, sys.stderr):
        if not stream.isatty():
            stream.reconfigure(encoding="utf-8")
    try:
        main()
    except (ValueError, OSError, sqlite3.Error, Problem, ImportError) as exc:
        if isinstance(exc, ImportError):
            message = "Cài thư viện bằng python -m pip install -r shop/requirements.txt"
        elif isinstance(exc, (ValueError, Problem)):
            message = str(exc)
        else:
            message = "Kiểm tra quyền truy cập kho dữ liệu và kết nối R2."
        sys.exit(message)
