"""Customer identity, verified by Supabase Auth. Sessions live only in this server process."""
import json
import os
import secrets
import threading
import time
from http.cookies import SimpleCookie, CookieError
from urllib.request import Request, urlopen
from urllib.error import HTTPError, URLError

PROJECT = os.getenv("SUPABASE_URL", "https://xngdixvnfwxnfsjyvrnn.supabase.co").rstrip("/")
PUBLISHABLE = os.getenv("SUPABASE_PUBLISHABLE_KEY", "sb_publishable_AteJTiq9aVrtoUuJ2wnG4Q_2y56ODK4")
sessions = {}
attempts = {}
lock = threading.Lock()


class Problem(Exception):
    def __init__(self, code, message):
        self.code = code
        super().__init__(message)


def throttle(ip, kind, *, record=True):
    now = time.monotonic()
    with lock:
        recent = [t for t in attempts.get((ip, kind), []) if now-t < 60]
        if len(recent) >= 12:
            raise Problem(429, "Bạn thao tác quá nhanh. Vui lòng thử lại sau một phút.")
        if record:
            attempts[(ip, kind)] = recent + [now]


def supabase(endpoint, body=None, token=None):
    headers = {"apikey": PUBLISHABLE, "Content-Type": "application/json"}
    if token:
        headers["Authorization"] = "Bearer " + token
    payload = None if body is None else json.dumps(body).encode()
    req = Request(PROJECT + "/auth/v1/" + endpoint, payload, headers)
    try:
        with urlopen(req, timeout=12) as response:
            return json.loads(response.read() or b"{}")
    except HTTPError as exc:
        if exc.code == 429:
            raise Problem(429, "Supabase đang giới hạn số lần thử. Vui lòng thử lại sau.")
        if exc.code >= 500:
            raise Problem(503, "Dịch vụ tài khoản tạm thời gián đoạn.")
        if endpoint == "signup":
            raise Problem(400, "Kiểm tra địa chỉ email và độ mạnh mật khẩu, hoặc đăng nhập nếu đã có tài khoản.")
        raise Problem(401, "Kiểm tra email, mật khẩu và xác nhận email đăng ký trước khi đăng nhập.")
    except (URLError, TimeoutError, ValueError):
        raise Problem(503, "Không kết nối được Supabase. Hãy thử lại sau.")


def session_id(handler):
    cookies = SimpleCookie()
    try:
        cookies.load(handler.headers.get("Cookie", ""))
    except CookieError:
        return ""
    return cookies["nep_session"].value if "nep_session" in cookies else ""


def current_user(handler):
    key = session_id(handler)
    with lock:
        identity = sessions.get(key)
        if not identity or identity["expires"] <= time.time():
            sessions.pop(key, None)
            return None
        return identity


def authenticate(handler, action, data):
    if action == "session" and data is None:
        user = current_user(handler)
        return {"email": user["email"] if user else None}
    if action == "logout" and data is not None:
        with lock:
            sessions.pop(session_id(handler), None)
        handler.session_cookie = "nep_session=; Path=/shop/; Max-Age=0; HttpOnly; SameSite=Strict"
        return {"ok": True}
    if action not in ("signup", "login") or data is None:
        raise Problem(404, "Không tìm thấy thao tác.")
    throttle(handler.client_address[0], "auth")
    email, password = data.get("email"), data.get("password")
    if not isinstance(email,str) or "@" not in email or not isinstance(password,str) or not password:
        raise Problem(400, "Nhập email và mật khẩu.")
    if action == "signup" and len(password) < 10:
        raise Problem(400, "Mật khẩu cần ít nhất 10 ký tự.")
    endpoint = "signup" if action == "signup" else "token?grant_type=password"
    result = supabase(endpoint, {"email": email.strip(), "password": password})
    if action == "signup" and not result.get("access_token"):
        return {"verify": True}
    if not result.get("access_token"):
        raise Problem(401, "Vui lòng đăng nhập lại.")
    user = supabase("user", token=result["access_token"])
    if not user.get("email_confirmed_at") or not user.get("id"):
        raise Problem(401, "Vui lòng xác nhận email.")
    handler.signed_in(user)
    sid = secrets.token_urlsafe(32)
    ttl = min(int(result.get("expires_in",3600)), 3600)
    with lock:
        sessions.pop(session_id(handler), None)
        for old in [k for k,v in sessions.items() if v["expires"] <= time.time()]:
            sessions.pop(old)
        sessions[sid] = {"id": user["id"], "email": user["email"], "expires": time.time()+ttl}
    local = handler.server.server_address[0] in ("127.0.0.1","::1")
    secure = "" if local and not os.getenv("NEP_HTTPS") else "; Secure"
    handler.session_cookie = f"nep_session={sid}; Path=/shop/; Max-Age={ttl}; HttpOnly; SameSite=Strict{secure}"
    return {"email": user["email"]}
