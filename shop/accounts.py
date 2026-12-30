"""Customer identity, verified by Supabase Auth. Sessions live only in this server process."""
import hashlib
import base64
import re
from urllib.parse import urlencode
import hmac
import json
import os
import secrets
import threading
import time
from http.cookies import SimpleCookie, CookieError
from pathlib import Path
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


def supabase(endpoint, body=None, token=None, method=None):
    headers = {"apikey": PUBLISHABLE, "Content-Type": "application/json"}
    if token:
        headers["Authorization"] = "Bearer " + token
    payload = None if body is None else json.dumps(body).encode()
    req = Request(PROJECT + "/auth/v1/" + endpoint, payload, headers, method=method)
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


def local_test_login(handler, identifier, password):
    local = handler.server.server_address[0] in ("127.0.0.1", "::1")
    if not local or os.getenv("NEP_HTTPS"):
        return None
    data_dir = Path(os.getenv("NEP_DATA", Path.home() / ".nep-giay"))
    cfg_path = data_dir / "test-account.json"
    if not cfg_path.is_file():
        return None
    try:
        cfg = json.loads(cfg_path.read_text(encoding="utf-8"))
        if not cfg.get("enabled"):
            return None
        salt = bytes.fromhex(cfg["salt"])
        expected = bytes.fromhex(cfg["hash"])
    except (OSError, ValueError, KeyError, TypeError):
        return None
    ident = identifier.strip().lower()
    allowed = {str(cfg.get("username", "")).strip().lower(), str(cfg.get("email", "")).strip().lower()}
    allowed.discard("")
    if not ident or ident not in allowed:
        return None
    digest = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, int(cfg.get("iterations", 200000)))
    if not hmac.compare_digest(digest, expected):
        raise Problem(401, "Sai mật khẩu tài khoản test.")
    return {"id": cfg["uid"], "email": cfg["email"], "local_test": True}


def device(handler):
    agent=handler.headers.get("User-Agent","")
    browser=next((b for b in ("Edg","Firefox","Chrome","Safari") if b+"/" in agent),"Trình duyệt")
    platform=next((p for p in ("Android","iPhone","iPad","Windows","Mac","Linux") if p in agent),"")
    return (("Edge" if browser=="Edg" else browser)+" · "+platform).rstrip(" ·")


def account_actions(handler, action, data):
    user=current_user(handler)
    if not user:
        raise Problem(401,"Hãy đăng nhập lại.")
    current=session_id(handler)
    if action=="devices" and data is None:
        with lock:
            return {"devices":[{"id":v["device_id"],"device":v["device"],"until":v["expires"],"current":k==current}
                               for k,v in sessions.items() if v["id"]==user["id"] and v["expires"]>time.time()]}
    if action=="revoke" and data:
        with lock:
            for k,v in list(sessions.items()):
                if v["id"]==user["id"] and k!=current and v["device_id"]==data.get("id"):
                    del sessions[k]
        return {"ok":True}
    if action=="password" and data and not user.get("local_test"):
        throttle(handler.client_address[0],"auth")
        password=data.get("password")
        if not isinstance(password,str) or not 10<=len(password)<=256:
            raise Problem(400,"Mật khẩu mới cần 10–256 ký tự.")
        token=user.get("recovery_token")
        if not token:
            result=supabase("token?grant_type=password",{"email":user["email"],"password":data.get("old","")})
            token=result.get("access_token")
        if not token or supabase("user",token=token).get("id")!=user["id"]:
            raise Problem(401,"Hãy xác nhận lại mật khẩu.")
        supabase("user",{"password":password},token=token,method="PUT")
        with lock:
            for k,v in list(sessions.items()):
                if v["id"]==user["id"]:
                    del sessions[k]
        return {"ok":True}
    raise Problem(400,"Không thể thực hiện thao tác này.")


def external_auth(handler, action, data):
    import permalinks
    origin=permalinks.origin(handler)
    if not origin:
        raise Problem(503,"Cần đặt tên miền cửa hàng trước khi dùng chức năng này.")
    redirect=origin+"/shop/"
    secure="; Secure" if origin.startswith("https:") else ""
    cookie="; Path=/shop/api/auth/; HttpOnly; SameSite=Lax"+secure
    if action=="callback":
        jar=SimpleCookie()
        try:
            jar.load(handler.headers.get("Cookie",""))
            kind,verifier=jar["nep_pkce"].value.split(".",1)
        except (CookieError,KeyError,ValueError):
            raise Problem(400,"Mở liên kết ở trình duyệt đã yêu cầu hoặc yêu cầu liên kết mới.")
        handler.pkce_cookie="nep_pkce=; Max-Age=0"+cookie
        result=supabase("token?grant_type=pkce",{"auth_code":data.get("code"),"code_verifier":verifier})
        return finish_login(handler,result,recovery=kind=="recover")
    verifier=secrets.token_urlsafe(48)
    challenge=base64.urlsafe_b64encode(hashlib.sha256(verifier.encode()).digest()).decode().rstrip("=")
    handler.pkce_cookie=f"nep_pkce={action}.{verifier}; Max-Age=3600"+cookie
    params={"code_challenge":challenge,"code_challenge_method":"s256"}
    if action=="recover":
        email=data.get("email")
        if not isinstance(email,str) or not re.fullmatch(r"[^@\s]+@[^@\s]+",email):
            raise Problem(400,"Nhập email hợp lệ.")
        supabase("recover?"+urlencode({"redirect_to":redirect}),dict(params,email=email))
        return {"ok":True}
    if not supabase("settings").get("external",{}).get("google"):
        raise Problem(503,"Cửa hàng chưa bật Google. Vui lòng dùng email.")
    return {"url":PROJECT+"/auth/v1/authorize?"+urlencode(dict(params,provider="google",redirect_to=redirect))}


def authenticate(handler, action, data):
    if action=="providers" and data is None:
        throttle(handler.client_address[0],"providers")
        return {"google":bool(supabase("settings").get("external",{}).get("google"))}
    if action in ("devices","revoke","password"):
        return account_actions(handler,action,data)
    if action in ("google","recover","callback") and data is not None:
        throttle(handler.client_address[0],"auth")
        return external_auth(handler,action,data)
    if action == "session" and data is None:
        user = current_user(handler)
        return {"email": user["email"] if user else None, "local_test": bool(user and user.get("local_test"))}
    if action == "logout" and data is not None:
        with lock:
            sessions.pop(session_id(handler), None)
        handler.session_cookie = "nep_session=; Path=/shop/; Max-Age=0; HttpOnly; SameSite=Strict"
        return {"ok": True}
    if action not in ("signup", "login") or data is None:
        raise Problem(404, "Không tìm thấy thao tác.")
    throttle(handler.client_address[0], "auth")
    email, password = data.get("email"), data.get("password")
    if not isinstance(email,str) or not email.strip() or not isinstance(password,str) or not password:
        raise Problem(400, "Nhập email và mật khẩu.")
    if action == "login":
        test_user = local_test_login(handler, email, password)
        if test_user:
            handler.signed_in(test_user)
            sid = secrets.token_urlsafe(32)
            ttl = 86400
            with lock:
                sessions.pop(session_id(handler), None)
                for old in [k for k,v in sessions.items() if v["expires"] <= time.time()]:
                    sessions.pop(old)
                sessions[sid] = {"id": test_user["id"], "email": test_user["email"], "expires": time.time()+ttl, "local_test": True,
                                 "device":device(handler),"device_id":secrets.token_urlsafe(16)}
            handler.session_cookie = f"nep_session={sid}; Path=/shop/; Max-Age={ttl}; HttpOnly; SameSite=Strict"
            return {"email": test_user["email"], "local_test": True}
    if "@" not in email:
        raise Problem(400, "Nhập email và mật khẩu.")
    if action == "signup" and len(password) < 10:
        raise Problem(400, "Mật khẩu cần ít nhất 10 ký tự.")
    endpoint = "signup" if action == "signup" else "token?grant_type=password"
    result = supabase(endpoint, {"email": email.strip(), "password": password})
    if action == "signup" and not result.get("access_token"):
        return {"verify": True}
    return finish_login(handler,result)


def finish_login(handler,result,recovery=False):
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
        sessions[sid] = {"id": user["id"], "email": user["email"], "expires": time.time()+ttl,
                         "device":device(handler),"device_id":secrets.token_urlsafe(16)}
        if recovery:
            sessions[sid]["recovery_token"]=result["access_token"]
    local = handler.server.server_address[0] in ("127.0.0.1","::1")
    secure = "" if local and not os.getenv("NEP_HTTPS") else "; Secure"
    handler.session_cookie = f"nep_session={sid}; Path=/shop/; Max-Age={ttl}; HttpOnly; SameSite=Strict{secure}"
    return {"email": user["email"],"recovery":recovery}
