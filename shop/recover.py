"""Validate an application backup and recover it into a NEW data directory."""
import argparse
import sqlite3
from pathlib import Path
from contextlib import closing

def recover(source, destination):
    source=Path(source).resolve(strict=True)
    destination=Path(destination)
    if not source.is_file() or source.suffix!=".sqlite":
        raise ValueError("Chọn bản sao SQLite do cửa hàng tạo.")
    with closing(sqlite3.connect(source.as_uri()+"?mode=ro",uri=True)) as db:
        db.execute("PRAGMA trusted_schema=OFF")
        tables={row[0] for row in db.execute("SELECT name FROM sqlite_master WHERE type='table'")}
        if not {"orders","settings","rsvps","products","security","media"}<=tables:
            raise ValueError("Bản sao thiếu bảng dữ liệu cửa hàng.")
        if db.execute("PRAGMA integrity_check").fetchone()[0]!="ok":
            raise ValueError("Bản sao bị lỗi.")
        destination.mkdir(mode=0o700,parents=True,exist_ok=False)
        temporary=destination/"recovery.part"
        with closing(sqlite3.connect(temporary)) as recovered:
            db.backup(recovered)
            recovered.execute("PRAGMA trusted_schema=OFF")
            if recovered.execute("PRAGMA integrity_check").fetchone()[0]!="ok":
                raise ValueError("Không thể kiểm tra dữ liệu đã phục hồi.")
            count=recovered.execute("SELECT COUNT(*) FROM orders").fetchone()[0]
        temporary.chmod(0o600)
        temporary.rename(destination/"store.sqlite")
    return count

if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("backup",type=Path)
    parser.add_argument("destination",type=Path)
    args=parser.parse_args()
    try:
        count=recover(args.backup,args.destination)
    except (OSError,sqlite3.Error,ValueError) as err:
        parser.error(str(err))
    print(f"Đã kiểm tra và phục hồi {count} đơn trong thư mục mới {args.destination}.")
