"""
E2E harness for Special Wishes (Python Playwright).

IMPORTANT - what is real and what is mocked:
  REAL : the built React app, routing, rendering, canvas animations, layout, iframes, DOM, console.
  MOCK : Supabase (auth + REST + RPC) and the Adsterra provider script, intercepted at the network layer,
         because the sandbox has no access to supabase.co / bicea.org. The mock provider emulates the
         behaviour the snippets rely on (reads global `atOptions`, then document.write()s its creative).
  So these tests prove the app's behaviour GIVEN those responses; they do NOT prove live Supabase RLS
  (see tests/db) or that the live Adsterra creative renders.
"""
import base64
import os
import json
import re
import time
from collections import defaultdict

BASE = os.environ.get("SW_BASE", "http://127.0.0.1:5173")
SUPA = "http://localhost:54321"
AD_KEYS = {
    "300x250": "cb221a430de6080e50bed6e37bd648b8",
    "160x600": "e315104314aabf150fe24eafbf5224b7",
    "320x50": "0011ddef99ec68fb4b92d5984f858a27",
}
UID = "11111111-1111-4111-8111-111111111111"
CORS = {
    "access-control-allow-origin": "*",
    "access-control-allow-headers": "*",
    "access-control-allow-methods": "GET,POST,PATCH,DELETE,OPTIONS",
    "access-control-expose-headers": "*",
}


def b64(d):
    return base64.urlsafe_b64encode(json.dumps(d).encode()).rstrip(b"=").decode()


def fake_jwt(uid=UID):
    return f"{b64({'alg': 'HS256', 'typ': 'JWT'})}.{b64({'sub': uid, 'role': 'authenticated', 'exp': int(time.time()) + 7200})}.sig"


MOCK_AD_JS = """(function(){var o=window.atOptions||{};
document.write('<div id="mock-ad" data-key="'+o.key+'" data-w="'+o.width+'" data-h="'+o.height+'" '
+'style="width:'+o.width+'px;height:'+o.height+'px;background:#fc0;font:10px sans-serif;overflow:hidden">MOCK AD '+String(o.key).slice(0,6)+'</div>');})();"""


class Mock:
    """Per-test mutable backend state + request log."""

    def __init__(self, **kw):
        self.signed_in = kw.get("signed_in", True)
        self.tokens = kw.get("tokens", 500)
        self.adfree_active = kw.get("adfree_active", False)
        self.adfree_expires = kw.get("adfree_expires", "2099-01-01T00:00:00+00:00")
        self.adfree_configured = kw.get("adfree_configured", False)
        self.adfree_cost = kw.get("adfree_cost")
        self.adfree_days = kw.get("adfree_days")
        self.adfree_rpc_fails = kw.get("adfree_rpc_fails", False)
        self.provider_blocked = kw.get("provider_blocked", False)
        self.greetings = kw.get("greetings", {})       # short_code -> row
        self.ad_requests = []                           # keys requested from the provider
        self.rpc = []                                   # (name, body)
        self.writes = []                                # (method, path, body) for non-RPC writes
        self.redeem_keys = []
        self.redeem_delay = kw.get("redeem_delay", 0)
        self.quota = kw.get("quota")                    # override for get_creation_quota
        self.plans = kw.get("plans", [])                # rows visible in the public plans table
        self.api_calls = []                             # calls to the payment backend (localhost:3000)
        self.verify_response = kw.get("verify_response", {"success": True})
        self.reply_events = []                          # record_reply_event calls (the browser-reported funnel)
        self.oauth_requests = []                        # Google sign-in redirects
        self.events = []                                # ordered log: 'rpc:<name>' / 'ad:<key>'
        self.create_fail = kw.get("create_fail")        # None | "boom" | "insufficient_tokens"
        self.create_taken_first = kw.get("create_taken_first", False)
        self.upload_fail = kw.get("upload_fail", False)
        self.storage_deleted = []
        self.password_attempts = defaultdict(int)
        self.responses_text = []                        # every Supabase response body (to prove nothing leaks)

    # -------- handlers --------
    def status_payload(self):
        if not self.signed_in:
            return {"authenticated": False, "active": False}
        return {
            "authenticated": True, "active": self.adfree_active,
            "expires_at": self.adfree_expires if self.adfree_active else None,
            "seconds_remaining": 86400 * 7 if self.adfree_active else 0,
            "server_now": "2026-11-18T00:00:00+00:00",
            "configured": self.adfree_configured, "token_cost": self.adfree_cost, "duration_days": self.adfree_days,
        }

    def handle_rpc(self, name, body):
        self.rpc.append((name, body))
        self.events.append('rpc:' + name)
        if name == "get_ad_free_status":
            if self.adfree_rpc_fails:
                return 500, {"message": "boom"}
            return 200, self.status_payload()
        if name == "redeem_ad_free":
            if self.redeem_delay:
                time.sleep(self.redeem_delay)
            key = body.get("p_idempotency_key")
            self.redeem_keys.append(key)
            if not self.adfree_configured:
                return 400, {"code": "P0001", "message": "ad_free_not_configured"}
            if key in getattr(self, "_seen", set()):
                return 200, {"replayed": True, "balance": self.tokens, "expires_at": self.adfree_expires}
            self._seen = getattr(self, "_seen", set()) | {key}
            if self.tokens < self.adfree_cost:
                return 400, {"code": "P0001", "message": "insufficient_tokens"}
            self.tokens -= self.adfree_cost
            self.adfree_active = True
            return 200, {"replayed": False, "balance": self.tokens, "expires_at": self.adfree_expires, "token_cost": self.adfree_cost, "duration_days": self.adfree_days}
        if name == "record_reply_event":
            self.reply_events.append(body)
            return 200, True
        if name == "get_creation_quota":
            return 200, self.quota or {
                "server_now": "2026-11-20T10:00:00+00:00",
                "free": {"limit": 1, "used": 0, "remaining": 1}, "plan": None,
                "tokens": {"balance": self.tokens, "cost": 100}, "next_source": "free", "can_create": True,
                "next_reset_at": "2026-11-20T21:30:00+00:00"}
        if name == "get_public_greeting":
            r = self.greetings.get(body.get("p_short_code"))
            if not r:
                return 200, {"status": "not_found"}
            if r.get("expires_at", "9999") < "2026-11-18":
                return 200, {"status": "expired"}
            pub = {k: v for k, v in r.items() if k not in ("password", "password_hash", "user_id")}
            pw = r.get("password")
            if pw:
                given = (body.get("p_password") or "").strip()
                if not given:
                    return 200, {"status": "password_required"}
                code = body["p_short_code"]
                if self.password_attempts[code] >= 8:
                    return 200, {"status": "locked", "retry_after_seconds": 600}
                if given != pw.strip():
                    self.password_attempts[code] += 1
                    return 200, {"status": "wrong_password"}
            return 200, {"status": "ok", "greeting": pub}
        if name == "create_greeting":
            self.create_calls = getattr(self, "create_calls", []) + [body]
            if self.create_fail == "boom":
                return 400, {"code": "P0001", "message": "boom"}
            if self.create_fail == "insufficient_tokens":
                return 400, {"code": "P0001", "message": "insufficient_tokens"}
            if self.create_taken_first and len(self.create_calls) == 1:
                return 400, {"code": "P0001", "message": "short_code_taken"}
            self.tokens -= 100
            g = body["p_greeting"]
            return 200, {"replayed": False, "id": "new-id", "short_code": g["short_code"], "balance": self.tokens}
        if name == "set_greeting_password":
            return 200, True
        if name == "deduct_tokens_secure":
            self.tokens -= body.get("p_amount", 0)
            return 200, True
        return 200, None


def session_json(uid=UID):
    return {
        "access_token": fake_jwt(uid), "token_type": "bearer", "expires_in": 7200, "expires_at": int(time.time()) + 7200,
        "refresh_token": "r-token",
        "user": {"id": uid, "aud": "authenticated", "role": "authenticated", "email": "tester@example.com",
                 "user_metadata": {"name": "Test User", "avatar_url": ""}, "app_metadata": {}, "created_at": "2026-01-01T00:00:00Z"},
    }


def install(context, mock: Mock):
    if mock.signed_in:
        context.add_init_script(
            "try{localStorage.setItem('sb-localhost-auth-token', JSON.stringify(%s))}catch(e){}" % json.dumps(session_json())
        )

    def json_resp(route, status, data, accept=""):
        mock.responses_text.append(json.dumps(data))
        route.fulfill(status=status, headers={**CORS, "content-type": "application/json"}, body=json.dumps(data))

    def supa(route, request):
        if request.method == "OPTIONS":
            return route.fulfill(status=204, headers=CORS)
        url = request.url
        path = url.split("localhost:54321", 1)[1]
        accept = request.headers.get("accept", "")
        try:
            body = json.loads(request.post_data) if request.post_data else {}
        except Exception:  # noqa: BLE001
            body = {}
        if path.startswith("/auth/v1/authorize"):
            mock.oauth_requests.append(path)
            return route.fulfill(status=200, headers={**CORS, "content-type": "text/html"}, body="<html><body>mock google sign-in</body></html>")
        if path.startswith("/auth/v1/user"):
            return json_resp(route, 200, session_json()["user"])
        if path.startswith("/auth/v1/token"):
            return json_resp(route, 200, session_json())
        if path.startswith("/rest/v1/rpc/"):
            name = path.split("/rpc/")[1].split("?")[0]
            status, data = mock.handle_rpc(name, body)
            return json_resp(route, status, data)
        if path.startswith("/storage/v1/"):
            mock.writes.append((request.method, path.split('?')[0], {}))
            if request.method == "DELETE":
                mock.storage_deleted.append(path)
                return json_resp(route, 200, [])
            if mock.upload_fail:
                return json_resp(route, 500, {"message": "storage down"})
            return json_resp(route, 200, {"Key": "greeting-media/x.png", "Id": "x"})
        if path.startswith("/rest/v1/plans"):
            return json_resp(route, 200, mock.plans)
        if path.startswith("/rest/v1/profiles"):
            row = {"id": UID, "tokens": mock.tokens, "full_name": "Test User"}
            return json_resp(route, 200, row if "object" in accept else [row])
        if path.startswith("/rest/v1/greetings"):
            if request.method == "GET" and "user_id=eq." in path:
                return json_resp(route, 200, [{**g, "has_password": bool(g.get("password"))} | {"password": None} for g in mock.greetings.values()] if "object" not in accept else {})
            if request.method == "GET":
                m = re.search(r"short_code=eq\.([^&]+)", path)
                row = mock.greetings.get(m.group(1)) if m else None
                if "object" in accept:
                    return json_resp(route, 200 if row else 406, row or {"message": "not found", "code": "PGRST116"})
                return json_resp(route, 200, [row] if row else [])
            mock.writes.append((request.method, path, body))
            row = {**body, "id": "00000000-0000-4000-8000-000000000001", "short_code": "NEWCODE"}
            return json_resp(route, 201 if request.method == "POST" else 200, row if "object" in accept else [row])
        if request.method in ("POST", "PATCH", "DELETE", "PUT"):
            mock.writes.append((request.method, path, body))
        return json_resp(route, 200, {} if "object" in accept else [])

    context.route(re.compile(r"^http://localhost:54321/.*"), supa)

    def ad_provider(route, request):
        m = re.search(r"/22/([a-f0-9]{32})", request.url)
        mock.ad_requests.append(m.group(1) if m else request.url)
        mock.events.append('ad:' + (m.group(1)[:6] if m else '?'))
        if mock.provider_blocked:
            return route.abort("blockedbyclient")
        route.fulfill(status=200, headers={"content-type": "application/javascript", **CORS}, body=MOCK_AD_JS)

    context.route(re.compile(r"^https://bicea\.org/.*"), ad_provider)

    def backend(route, request):
        if request.method == "OPTIONS":
            return route.fulfill(status=204, headers=CORS)
        try:
            body = json.loads(request.post_data) if request.post_data else {}
        except Exception:  # noqa: BLE001
            body = {}
        mock.api_calls.append((request.url.split("localhost:3000")[1], body, request.headers.get("authorization", "")))
        if request.url.endswith("/verify"):
            return route.fulfill(status=200, headers={**CORS, "content-type": "application/json"}, body=json.dumps(mock.verify_response))
        return route.fulfill(status=400, headers={**CORS, "content-type": "application/json"}, body=json.dumps({"success": False, "message": "test backend"}))

    context.route(re.compile(r"^http://localhost:3000/.*"), backend)
    # No internet in the sandbox: fail third-party resources instantly instead of waiting on DNS.
    context.route(re.compile(r"^https://(fonts\.googleapis\.com|fonts\.gstatic\.com|www\.googletagmanager\.com|www\.google-analytics\.com|sdk\.cashfree\.com|ui-avatars\.com)/.*"),
                  lambda route, req: route.abort())


# ---------------------------------------------------------------------------------
class Results:
    def __init__(self):
        self.rows = []

    def check(self, name, cond, detail=""):
        self.rows.append((name, bool(cond), detail))
        print(("  PASS  " if cond else "  FAIL  ") + name + (f"   [{detail}]" if (detail and not cond) else ""))

    def summary(self):
        bad = [n for n, ok, _ in self.rows if not ok]
        print(f"\n{len(self.rows) - len(bad)}/{len(self.rows)} checks passed")
        for n in bad:
            print("  FAILED:", n)
        return 1 if bad else 0


IGNORED_CONSOLE = ("Payment error:", "Error creating greeting:", "User attempted to access non-existent route", "ERR_NAME_NOT_RESOLVED", "net::ERR_FAILED", "ERR_BLOCKED_BY_CLIENT", "Failed to load resource", "React Router Future Flag",
                   "WebSocket connection", "Download the React DevTools")


def watch(page, sink):
    """Collect real page errors / console errors (ignoring sandbox network noise)."""
    page.on("pageerror", lambda e: sink.append(("pageerror", str(e)[:200])))
    page.on("console", lambda m: sink.append(("console", m.text[:200])) if m.type == "error" and not any(s in m.text for s in IGNORED_CONSOLE) else None)


def no_hscroll(page):
    return page.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1")


def ad_frames(page):
    """-> list of (width, height, data-key rendered inside the iframe by the mock provider)."""
    out = []
    for el in page.query_selector_all("iframe[title^='Advertisement']"):
        fr = el.content_frame()
        key = None
        if fr:
            try:
                fr.wait_for_selector("#mock-ad", timeout=4000)
                key = fr.eval_on_selector("#mock-ad", "e => e.dataset.key")
            except Exception:  # noqa: BLE001
                key = None
        out.append((int(el.get_attribute("width")), int(el.get_attribute("height")), key))
    return sorted(out)


GREETING_ROW = {
    "id": "g1", "short_code": "ABC123", "occasion": "birthday", "title": "Happy Birthday, Alex!", "recipient_name": "Alex",
    "sender_name": "Sam", "messages": ["Wishing you a wonderful day."], "final_message": "Have the best year ever!", "images": [],
    "music_url": None, "password": None, "animation_id": "fireworks", "expires_at": "2099-01-01T00:00:00Z",
    "created_at": "2026-11-01T00:00:00Z", "is_active": True,
}


def row(**kw):
    return {**GREETING_ROW, **kw}


def drive_to_letter_continue(page, timeout=45000):
    """Envelope -> (View Greeting on /g) -> countdown -> letter; returns once the letter's Continue button is visible."""
    page.wait_for_timeout(3200)
    w = page.evaluate("window.innerWidth")
    h = page.evaluate("window.innerHeight")
    page.mouse.click(w / 2, h * 0.42)
    deadline = time.time() + timeout / 1000
    while time.time() < deadline:
        vg = page.query_selector("button:has-text('View Greeting')")
        try:
            if vg and vg.is_visible():
                vg.click(timeout=2000)
        except Exception:  # noqa: BLE001  (element re-rendered between query and click; retry on next loop)
            pass
        cont = page.query_selector("button:has-text('Continue')")
        if cont and cont.is_visible():
            return
        page.wait_for_timeout(400)
    raise TimeoutError("letter 'Continue' never appeared")
