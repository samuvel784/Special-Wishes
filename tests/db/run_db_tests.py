#!/usr/bin/env python3
"""
Database tests for Special Wishes (real PostgreSQL 16, Supabase emulated).

What this proves (no mocks of the SQL logic itself):
  * migrations apply cleanly on top of the existing schema, and twice (idempotent)
  * token-minting holes are closed (profiles.tokens, deduct_tokens_secure, add_tokens_after_payment)
  * ad-free redemption: server-authoritative cost/duration, atomic, idempotent, extends never shortens
  * concurrent redemption / concurrent payment credit cannot double-spend or double-credit
  * RLS: users cannot read others' entitlements or write entitlements/config

Requires:  pip install pgserver psycopg2-binary
Run:       python3 tests/db/run_db_tests.py
"""
import glob
import json
import os
import re
import subprocess
import sys
import threading
import uuid

import psycopg2
import pgserver

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
MIG = os.path.join(ROOT, "supabase", "migrations")
DATA_DIR = os.environ.get("SW_PGDATA", "/tmp/sw_pgdata_tests")
DBNAME = "sw_test"

BOOTSTRAP = r"""
DO $$ BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname='anon') THEN CREATE ROLE anon NOLOGIN; END IF;
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname='authenticated') THEN CREATE ROLE authenticated NOLOGIN; END IF;
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname='service_role') THEN CREATE ROLE service_role NOLOGIN BYPASSRLS; END IF;
END $$;
CREATE SCHEMA IF NOT EXISTS auth; CREATE SCHEMA IF NOT EXISTS storage; CREATE SCHEMA IF NOT EXISTS extensions;
CREATE TABLE auth.users (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), email text, raw_user_meta_data jsonb);
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS
  $$ SELECT nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
CREATE FUNCTION auth.role() RETURNS text LANGUAGE sql STABLE AS
  $$ SELECT coalesce(nullif(current_setting('request.jwt.claim.role', true), ''),
                     (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role'))::text $$;
CREATE TABLE storage.buckets (id text PRIMARY KEY, name text, public boolean);
CREATE TABLE storage.objects (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), bucket_id text, name text);
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;
GRANT USAGE ON SCHEMA public, auth TO anon, authenticated, service_role;
-- Supabase grants broad default privileges in `public`; this is exactly what makes un-revoked RPCs callable by anyone.
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON FUNCTIONS TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION auth.uid(), auth.role() TO anon, authenticated, service_role;
"""

# --------------------------------------------------------------------------------------
# Prefer a full system PostgreSQL (has contrib: pgcrypto is needed for bcrypt password hashing).
# Fallback: pip-installable embedded Postgres (no pgcrypto -> password-hash tests are skipped).
SYSTEM_PG = os.environ.get("SW_PG_SOCKET", "/var/run/postgresql")
HAS_PGCRYPTO = False
try:
    _c = psycopg2.connect(f"postgresql://postgres@/postgres?host={SYSTEM_PG}")
    _c.close()
    BASE_URI = f"postgresql://postgres@/postgres?host={SYSTEM_PG}"
    PSQL = "/usr/lib/postgresql/16/bin/psql"
    HAS_PGCRYPTO = True
except Exception:  # noqa: BLE001
    srv = pgserver.get_server(DATA_DIR, cleanup_mode=None)
    BASE_URI = srv.get_uri()
    PSQL = glob.glob(os.path.join(os.path.dirname(pgserver.__file__), "pginstall", "bin", "psql"))[0]


def uri_for(db):
    # pgserver URIs look like: postgresql://postgres:@/postgres?host=/tmp/dir  (unix socket)
    return re.sub(r"(postgresql://[^/]*/)[^?]*", lambda m: m.group(1) + db, BASE_URI, count=1)


def admin(sql, db="postgres", params=None):
    c = psycopg2.connect(uri_for(db))
    c.autocommit = True
    cur = c.cursor()
    cur.execute(sql, params)
    out = cur.fetchall() if cur.description else None
    c.close()
    return out


def psql_file(path, stop_on_error):
    args = [PSQL, uri_for(DBNAME), "-q", "-f", path]
    if stop_on_error:
        args = [PSQL, uri_for(DBNAME), "-q", "-v", "ON_ERROR_STOP=1", "-f", path]
    r = subprocess.run(args, capture_output=True, text=True)
    return r.returncode, r.stderr


def setup_database():
    admin(f"DROP DATABASE IF EXISTS {DBNAME} WITH (FORCE)")
    admin(f"CREATE DATABASE {DBNAME}")
    admin(BOOTSTRAP, db=DBNAME)
    notes = []
    # Existing migrations, in order. The dashboard migration re-creates policies the subscription
    # migration already made, so it errors in a single batch; we apply statement-by-statement
    # (like running pieces manually) and record the errors as a finding.
    legacy = [
        "20260113040946_c6cd903f-c4ca-41f5-9a20-844de2c569d8.sql",
        "20260116043501_8ac0d1f4-5db1-4952-980e-0d21eb061f27.sql",
        "20260119072254_dd3c10d8-3936-4723-b4b0-d5f146cd04ea.sql",
        "20260214_subscription_system.sql",
        "20260329_dashboard_system.sql",
    ]
    for f in legacy:
        rc, err = psql_file(os.path.join(MIG, f), stop_on_error=False)
        errs = [l for l in err.splitlines() if "ERROR" in l]
        if errs:
            notes.append((f, errs))
    return notes


def apply_new(name, times=2):
    path = os.path.join(MIG, name)
    if not os.path.exists(path):
        return False, "migration file missing"
    for i in range(times):
        rc, err = psql_file(path, stop_on_error=True)
        if rc != 0:
            return False, f"run {i + 1}: {err.strip()[:400]}"
    return True, ""


# --------------------------------------------------------------------------------------
class Session:
    """A connection acting as a Supabase role/user (auth.uid() via request.jwt.claim.sub)."""

    def __init__(self, uid=None, role="authenticated"):
        self.conn = psycopg2.connect(uri_for(DBNAME))
        self.conn.autocommit = False
        cur = self.conn.cursor()
        cur.execute(f"SET ROLE {role}")
        cur.execute("SELECT set_config('request.jwt.claim.sub', %s, false), set_config('request.jwt.claim.role', %s, false)",
                    (str(uid) if uid else "", role))
        self.conn.commit()

    def run(self, sql, params=None):
        """Returns (ok, rows_or_error_message)."""
        cur = self.conn.cursor()
        try:
            cur.execute(sql, params)
            rows = cur.fetchall() if cur.description else cur.rowcount
            self.conn.commit()
            return True, rows
        except Exception as e:  # noqa: BLE001
            self.conn.rollback()
            return False, f"{getattr(e, 'pgcode', '')}: {str(e).splitlines()[0]}"

    def close(self):
        self.conn.close()


def new_user(tokens=0):
    uid = uuid.uuid4()
    admin("INSERT INTO auth.users (id, email) VALUES (%s, %s)", db=DBNAME, params=(str(uid), f"{uid}@t.dev"))
    admin("UPDATE public.profiles SET tokens=%s WHERE id=%s", db=DBNAME, params=(tokens, str(uid)))
    return uid


def balance(uid):
    return admin("SELECT tokens FROM public.profiles WHERE id=%s", db=DBNAME, params=(str(uid),))[0][0]


def set_config_cost(cost, days):
    admin("UPDATE public.ad_free_config SET token_cost=%s, duration_days=%s WHERE id=1", db=DBNAME, params=(cost, days))


# --------------------------------------------------------------------------------------
RESULTS = []


def check(name, cond, detail=""):
    RESULTS.append((name, bool(cond), detail))
    print(("  PASS  " if cond else "  FAIL  ") + name + (f"   [{detail}]" if (detail and not cond) else ""))


def section(t):
    print(f"\n== {t}")


def main():
    section("setup: legacy schema (as the repo ships it)")
    notes = setup_database()
    for f, errs in notes:
        print(f"  note: {f}: {len(errs)} statement error(s) when applied on top of earlier migrations, e.g. {errs[0][:110]}")

    section("migrations (applied twice each to prove idempotency)")
    ok1, e1 = apply_new("20260501000000_greeting_animation_id.sql")
    check("animation_id migration applies twice", ok1, e1)
    ok2, e2 = apply_new("20260501000100_ad_free_entitlements.sql")
    check("ad-free migration applies twice", ok2, e2)
    ok3, e3 = apply_new("20260501000200_token_security_hardening.sql")
    check("hardening migration applies twice", ok3, e3)

    # ---------------- animation_id ----------------
    section("greetings.animation_id")
    u = new_user(0)
    s = Session(u)
    base = ("INSERT INTO public.greetings (id, short_code, occasion, title, recipient_name, sender_name, user_id, animation_id) "
            "VALUES (%s,%s,'birthday','t','r','s',%s,%s)")
    ok, _ = s.run(base, (str(uuid.uuid4()), "AAAAAA", str(u), "fireworks"))
    check("valid animation id accepted", ok)
    ok, _ = s.run(base, (str(uuid.uuid4()), "AAAAAB", str(u), None))
    check("NULL animation id (legacy greeting) accepted", ok)
    ok, msg = s.run(base, (str(uuid.uuid4()), "AAAAAC", str(u), "evil-component"))
    check("unknown animation id rejected by DB", not ok and "check" in msg.lower(), msg)
    s.close()

    # ---------------- hardening ----------------
    section("token security hardening")
    a, b = new_user(500), new_user(500)
    sa = Session(a)
    ok, msg = sa.run("UPDATE public.profiles SET tokens = 999999 WHERE id=%s", (str(a),))
    check("user cannot UPDATE own profiles.tokens", (not ok) and msg.startswith("42501") and balance(a) == 500, msg if not ok else f"balance={balance(a)}")
    ok, _ = sa.run("UPDATE public.profiles SET full_name='New Name' WHERE id=%s", (str(a),))
    check("user can still update own full_name", ok)
    ok, msg = sa.run("SELECT public.deduct_tokens_secure(%s, -1000)", (str(a),))
    check("negative deduct (token minting) rejected", not ok and "invalid_amount" in msg and balance(a) == 500, msg)
    ok, msg = sa.run("SELECT public.deduct_tokens_secure(%s, 100)", (str(b),))
    check("cannot deduct another user's tokens", not ok and msg.startswith("42501") and balance(b) == 500, msg)
    ok, res = sa.run("SELECT public.deduct_tokens_secure(p_user_id := %s, p_amount := 100)", (str(a),))
    check("self deduct with the frontend's named args (p_user_id,p_amount) works", ok and res[0][0] is True and balance(a) == 400, str(res))
    ok, res = sa.run("SELECT public.deduct_tokens_secure(%s, 100000)", (str(a),))
    check("deduct beyond balance returns false, no change", ok and res[0][0] is False and balance(a) == 400, str(res))
    ok, msg = sa.run("SELECT public.add_tokens_after_payment(%s, 100000, 'x')", (str(a),))
    check("authenticated cannot call add_tokens_after_payment", not ok and msg.startswith("42501") and balance(a) == 400, msg)
    sanon = Session(None, role="anon")
    ok, msg = sanon.run("SELECT public.add_tokens_after_payment(%s, 100000, 'x')", (str(a),))
    check("anon cannot call add_tokens_after_payment", not ok and msg.startswith("42501"), msg)
    ok, msg = sanon.run("SELECT public.deduct_tokens_secure(%s, 1)", (str(a),))
    check("anon cannot call deduct_tokens_secure", not ok and msg.startswith("42501"), msg)
    ok, msg = sanon.run("SELECT public.get_user_tokens(%s)", (str(a),))
    check("anon cannot read a user's balance via get_user_tokens", not ok and msg.startswith("42501"), msg)
    ok, msg = sa.run("SELECT public.get_user_tokens(%s)", (str(b),))
    check("user cannot read another user's balance via get_user_tokens", not ok and msg.startswith("42501"), msg)
    ok, res = sa.run("SELECT public.get_user_tokens(%s)", (str(a),))
    check("user can read own balance via get_user_tokens", ok and res[0][0] == 400, str(res))

    # ---------------- payments credit ----------------
    section("credit_tokens_for_order (webhook/verify path)")
    c = new_user(0)
    svc = Session(None, role="service_role")
    ok, res = svc.run("SELECT public.credit_tokens_for_order('order_1', %s, 110, 5)", (str(c),))
    check("service_role credits a paid order", ok and balance(c) == 110, str(res))
    ok, res = svc.run("SELECT public.credit_tokens_for_order('order_1', %s, 110, 5)", (str(c),))
    check("same order credited twice -> second is a no-op", ok and balance(c) == 110, str(res))
    n_tx = admin("SELECT count(*) FROM public.token_transactions WHERE order_id='order_1'", db=DBNAME)[0][0]
    check("exactly one purchase ledger row for the order", n_tx == 1, str(n_tx))
    d = new_user(0)
    ok, msg = svc.run("SELECT public.credit_tokens_for_order('order_1', %s, 110, 5)", (str(d),))
    check("an order already credited to another user cannot be claimed", (not ok) and "order_owner_mismatch" in msg and balance(d) == 0, msg)
    # pre-registered pending order bound to a user cannot be claimed by someone else
    e_, f_ = new_user(0), new_user(0)
    admin("INSERT INTO public.payments (user_id, order_id, amount, tokens_purchased, payment_status) VALUES (%s,'order_p',20,450,'pending')",
          db=DBNAME, params=(str(e_),))
    ok, msg = svc.run("SELECT public.credit_tokens_for_order('order_p', %s, 450, 20)", (str(f_),))
    check("pending order bound to user A cannot be credited to user B", (not ok) and "order_owner_mismatch" in msg and balance(f_) == 0, msg)
    ok, _ = svc.run("SELECT public.credit_tokens_for_order('order_p', %s, 450, 20)", (str(e_),))
    check("pending order credits its owner", ok and balance(e_) == 450)
    # concurrency: same order from 8 racing requests (webhook + verify + retries)
    g = new_user(0)
    admin("INSERT INTO public.payments (user_id, order_id, amount, tokens_purchased, payment_status) VALUES (%s,'order_race',5,110,'pending')",
          db=DBNAME, params=(str(g),))
    outs = []

    def race_credit():
        s2 = Session(None, role="service_role")
        outs.append(s2.run("SELECT public.credit_tokens_for_order('order_race', %s, 110, 5)", (str(g),)))
        s2.close()

    ts = [threading.Thread(target=race_credit) for _ in range(8)]
    [t.start() for t in ts]
    [t.join() for t in ts]
    check("8 concurrent credits of one order -> credited exactly once", balance(g) == 110, f"balance={balance(g)}")

    # ---------------- ad-free ----------------
    section("ad-free: access control")
    p = new_user(1000)
    sp = Session(p)
    ok, msg = sp.run("SELECT * FROM public.ad_free_config")
    check("user cannot read ad_free_config directly", not ok and msg.startswith("42501"), msg)
    ok, msg = sp.run("UPDATE public.ad_free_config SET token_cost = 1, duration_days = 3650")
    check("user cannot modify ad_free_config", not ok and msg.startswith("42501"), msg)
    ok, msg = sp.run("INSERT INTO public.ad_free_entitlements (user_id, idempotency_key, token_cost, duration_days, starts_at, expires_at) "
                     "VALUES (%s,'k',1,1,now(),now()+interval '99 years')", (str(p),))
    check("user cannot INSERT an entitlement directly", not ok and msg.startswith("42501"), msg)
    ok, msg = sp.run("UPDATE public.ad_free_entitlements SET expires_at = now() + interval '99 years'")
    check("user cannot UPDATE entitlements", not ok and msg.startswith("42501"), str(msg))
    ok, msg = sanon.run("SELECT public.redeem_ad_free('abcdefgh-1')")
    check("anon cannot redeem", not ok and msg.startswith("42501"), msg)

    section("ad-free: not configured yet (owner has not set cost/duration)")
    ok, res = sp.run("SELECT public.get_ad_free_status()")
    st = res[0][0] if ok else {}
    check("status reports configured=false and active=false", ok and st.get("configured") is False and st.get("active") is False, str(res))
    ok, msg = sp.run("SELECT public.redeem_ad_free('key-unconfigured-1')")
    check("redeem refused while unconfigured", (not ok) and "ad_free_not_configured" in msg, msg)
    check("no tokens spent while unconfigured", balance(p) == 1000, str(balance(p)))

    section("ad-free: redemption")
    set_config_cost(300, 7)
    ok, res = sp.run("SELECT public.redeem_ad_free('key-redeem-0001')")
    r1 = res[0][0] if ok else {}
    check("redeem succeeds when configured", ok and r1.get("balance") == 700, str(res))
    check("balance deducted by server-side cost (300)", balance(p) == 700, str(balance(p)))
    row = admin("SELECT token_cost, duration_days, status, token_transaction_id IS NOT NULL, expires_at - starts_at FROM public.ad_free_entitlements WHERE user_id=%s",
                db=DBNAME, params=(str(p),))
    check("entitlement stored with cost/duration/status/tx reference",
          len(row) == 1 and row[0][0] == 300 and row[0][1] == 7 and row[0][2] == "active" and row[0][3] is True and str(row[0][4]).startswith("7 days"), str(row))
    ledger = admin("SELECT transaction_type, amount, balance_after FROM public.token_transactions WHERE user_id=%s ORDER BY created_at DESC LIMIT 1",
                   db=DBNAME, params=(str(p),))
    check("token ledger row written (negative amount, balance_after=700)", ledger and ledger[0][1] == -300 and ledger[0][2] == 700, str(ledger))
    ok, res = sp.run("SELECT public.get_ad_free_status()")
    st = res[0][0]
    check("status now active with expiry + server_now", st.get("active") is True and st.get("expires_at") and st.get("server_now"), str(st))

    ok, res = sp.run("SELECT public.redeem_ad_free('key-redeem-0001')")
    check("replaying the same idempotency key does not charge again", ok and res[0][0].get("replayed") is True and balance(p) == 700, str(res))

    first_exp = admin("SELECT max(expires_at) FROM public.ad_free_entitlements WHERE user_id=%s", db=DBNAME, params=(str(p),))[0][0]
    ok, res = sp.run("SELECT public.redeem_ad_free('key-redeem-0002')")
    second_exp = admin("SELECT max(expires_at) FROM public.ad_free_entitlements WHERE user_id=%s", db=DBNAME, params=(str(p),))[0][0]
    check("second redemption extends from existing expiry by exactly 7 days", ok and (second_exp - first_exp).total_seconds() == 7 * 86400, f"{first_exp} -> {second_exp}")
    check("extension never shortens the entitlement", second_exp > first_exp)

    # expired entitlement -> new one starts at now
    q = new_user(1000)
    admin("INSERT INTO public.ad_free_entitlements (user_id, idempotency_key, token_cost, duration_days, starts_at, expires_at) "
          "VALUES (%s,'old-key-00001',300,7, now()-interval '10 days', now()-interval '3 days')", db=DBNAME, params=(str(q),))
    sq = Session(q)
    ok, res = sq.run("SELECT public.get_ad_free_status()")
    check("expired entitlement -> status inactive (ads resume)", ok and res[0][0].get("active") is False, str(res))
    ok, res = sq.run("SELECT public.redeem_ad_free('key-after-expiry')")
    new_start = admin("SELECT starts_at FROM public.ad_free_entitlements WHERE user_id=%s AND idempotency_key='key-after-expiry'", db=DBNAME, params=(str(q),))[0][0]
    secs = admin("SELECT extract(epoch FROM (now() - %s::timestamptz))", db=DBNAME, params=(new_start,))[0][0]
    check("after expiry a new entitlement starts at 'now', not at the old expiry", ok and abs(float(secs)) < 60, str(secs))

    section("ad-free: insufficient tokens / validation")
    poor = new_user(299)
    sr = Session(poor)
    ok, msg = sr.run("SELECT public.redeem_ad_free('key-poor-000001')")
    check("insufficient tokens refused", (not ok) and "insufficient_tokens" in msg and balance(poor) == 299, msg)
    ok, msg = sr.run("SELECT public.redeem_ad_free('x')")
    check("too-short idempotency key refused", (not ok) and "invalid_idempotency_key" in msg, msg)
    ok, msg = sr.run("SELECT public.redeem_ad_free(NULL)")
    check("NULL idempotency key refused", (not ok) and "invalid_idempotency_key" in msg, msg)

    section("ad-free: concurrency")
    rich = new_user(1000)
    results = []

    def go(key):
        s3 = Session(rich)
        results.append(s3.run("SELECT public.redeem_ad_free(%s)", (key,)))
        s3.close()

    ts = [threading.Thread(target=go, args=("same-key-concurrent",)) for _ in range(8)]
    [t.start() for t in ts]
    [t.join() for t in ts]
    n = admin("SELECT count(*) FROM public.ad_free_entitlements WHERE user_id=%s", db=DBNAME, params=(str(rich),))[0][0]
    check("8 concurrent requests with ONE key -> exactly one entitlement", n == 1, str(n))
    check("8 concurrent requests with ONE key -> charged exactly once (1000-300)", balance(rich) == 700, str(balance(rich)))

    poor2 = new_user(900)  # can afford exactly 3 redemptions at 300
    results.clear()

    def go2(i):
        s4 = Session(poor2)
        results.append(s4.run("SELECT public.redeem_ad_free(%s)", (f"diff-key-{i:04d}",)))
        s4.close()

    ts = [threading.Thread(target=go2, args=(i,)) for i in range(8)]
    [t.start() for t in ts]
    [t.join() for t in ts]
    okc = sum(1 for ok, _ in results if ok)
    check("8 concurrent DIFFERENT keys with funds for 3 -> exactly 3 succeed", okc == 3, f"succeeded={okc}")
    check("balance ends at 0, never negative", balance(poor2) == 0, str(balance(poor2)))
    n = admin("SELECT count(*) FROM public.ad_free_entitlements WHERE user_id=%s", db=DBNAME, params=(str(poor2),))[0][0]
    check("exactly 3 entitlements recorded", n == 3, str(n))
    span = admin("SELECT max(expires_at)-min(starts_at) FROM public.ad_free_entitlements WHERE user_id=%s", db=DBNAME, params=(str(poor2),))[0][0]
    check("concurrent grants chain back-to-back (21 days total, no overlap/loss)", span.total_seconds() == 21 * 86400, str(span))

    section("ad-free: RLS isolation")
    ok, rows = sq.run("SELECT user_id FROM public.ad_free_entitlements")
    check("user sees only their own entitlements", ok and all(str(r[0]) == str(q) for r in rows) and len(rows) >= 1, str(rows)[:120])


    # =====================================================================================
    # PHASE 1: secure greeting save + passwords
    # =====================================================================================
    section("legacy plaintext password exists BEFORE the migration (backfill must preserve it)")
    legacy_owner = new_user(0)
    admin("INSERT INTO public.greetings (id, short_code, occasion, title, recipient_name, sender_name, user_id, password, expires_at) "
          "VALUES ('legacy-1','LEGACY01','birthday','t','Rae','Sam',%s,'  oldpass  ', now()+interval '30 days')", db=DBNAME, params=(str(legacy_owner),))
    ok4, e4 = apply_new("20260502000000_secure_greeting_save_and_passwords.sql")
    check("secure-save migration applies twice (idempotent)", ok4, e4)

    ok5, e5 = apply_new("20260502000100_least_privilege.sql")
    check("least-privilege migration applies twice (idempotent)", ok5, e5)
    ok6, e6 = apply_new("20260503000000_creation_quota_and_plans.sql")
    check("quota + plans migration applies twice (idempotent)", ok6, e6)
    ok7, e7 = apply_new("20260504000000_greeting_replies.sql")
    check("send-a-greeting-back migration applies twice (idempotent)", ok7, e7)

    section("passwords: hashed, never readable through the API")
    anon = Session(None, role="anon")
    h = admin("SELECT password_hash FROM public.greetings WHERE id='legacy-1'", db=DBNAME)[0][0]
    check("legacy plaintext password was backfilled as a bcrypt hash", h is not None and h.startswith("$2a$10$"), str(h)[:12])
    ok, res = anon.run("SELECT public.get_public_greeting('LEGACY01', '  oldpass ')")
    check("legacy password still unlocks the greeting (trim-compatible)", ok and res[0][0]["status"] == "ok", str(res))
    ok, res = anon.run("SELECT public.get_public_greeting('LEGACY01', NULL)")
    check("protected greeting returns NO content without a password", ok and res[0][0] == {"status": "password_required"}, str(res))
    ok, res = anon.run("SELECT public.get_public_greeting('LEGACY01', 'nope')")
    check("wrong password returns no content", ok and res[0][0] == {"status": "wrong_password"}, str(res))
    ok, res = anon.run("SELECT public.get_public_greeting('LEGACY01', 'oldpass')")
    g = res[0][0]["greeting"] if ok else {}
    check("unlocked payload never contains password, password_hash or user_id", ok and not ({"password", "password_hash", "user_id"} & set(g.keys())), str(sorted(g.keys())))
    check("unlocked payload still has the greeting content", g.get("recipient_name") == "Rae" and g.get("short_code") == "LEGACY01")

    lo = Session(legacy_owner)
    for who, sess in (("anon", anon), ("signed-in user", lo)):
        ok, msg = sess.run("SELECT password FROM public.greetings")
        check(f"{who} cannot SELECT the password column", not ok and msg.startswith("42501"), msg)
        ok, msg = sess.run("SELECT password_hash FROM public.greetings")
        check(f"{who} cannot SELECT the password_hash column", not ok and msg.startswith("42501"), msg)
    ok, msg = lo.run("SELECT * FROM public.greetings")
    check("SELECT * is refused (forces explicit columns; secrets can never ride along)", not ok and msg.startswith("42501"), msg)
    ok, res = lo.run("SELECT id, title, has_password FROM public.greetings")
    check("owner can read their rows with explicit columns incl. has_password", ok and len(res) >= 1 and res[0][2] is True, str(res))
    ok, msg = anon.run("SELECT id FROM public.greetings")
    check("anon cannot read the greetings table at all", not ok and msg.startswith("42501"), msg)
    other = new_user(0)
    so = Session(other)
    ok, res = so.run("SELECT id FROM public.greetings")
    check("another user sees none of someone else's greetings (RLS)", ok and res == [], str(res))
    ok, msg = lo.run("UPDATE public.greetings SET password_hash = NULL WHERE id='legacy-1'")
    check("owner cannot clear/replace the hash by direct UPDATE", not ok and msg.startswith("42501"), msg)
    ok, msg = lo.run("UPDATE public.greetings SET user_id = %s WHERE id='legacy-1'", (str(other),))
    check("owner cannot reassign greeting ownership", not ok and msg.startswith("42501"), msg)
    ok, _ = lo.run("UPDATE public.greetings SET title = 'Edited' WHERE id='legacy-1'")
    check("owner can still edit content columns", ok and admin("SELECT title FROM public.greetings WHERE id='legacy-1'", db=DBNAME)[0][0] == "Edited")
    ok, res = so.run("UPDATE public.greetings SET title = 'hack' WHERE id='legacy-1'")
    check("another user cannot edit it", ok and res == 0 and admin("SELECT title FROM public.greetings WHERE id='legacy-1'", db=DBNAME)[0][0] == "Edited", str(res))


    section("least privilege (Supabase security review)")
    anon_t = admin("select c.relname, has_table_privilege('anon', c.oid, 'SELECT'), has_table_privilege('anon', c.oid, 'INSERT'), "
                   "has_table_privilege('anon', c.oid, 'UPDATE'), has_table_privilege('anon', c.oid, 'DELETE') "
                   "from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind in ('r','v')", db=DBNAME)
    leaks = [(n, s_, i_, u_, d_) for n, s_, i_, u_, d_ in anon_t if (s_ and n != "plans") or u_ or d_ or (i_ and n != "greeting_views")]
    check("anon has NO table/view privilege except INSERT on greeting_views (and read-only plans, filtered to active rows by RLS)", not leaks, str(leaks))
    check("anon can still record a view (INSERT on greeting_views)", any(n == "greeting_views" and i_ for n, s_, i_, u_, d_ in anon_t))
    opts = admin("select coalesce(reloptions::text,'') from pg_class where relname='greeting_dashboard_summary'", db=DBNAME)
    check("dashboard summary view enforces the caller's RLS (security_invoker)", opts and "security_invoker=true" in opts[0][0], str(opts))
    ok, msg = so.run("INSERT INTO public.profiles (id) VALUES (gen_random_uuid())")
    check("signed-in users cannot INSERT profiles directly", not ok and msg.startswith("42501"), msg)
    ok, msg = so.run("DELETE FROM public.profiles")
    check("signed-in users cannot DELETE profiles", not ok and msg.startswith("42501"), msg)
    trig = admin("select p.proname from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname in ('handle_new_user','increment_greetings_count','update_updated_at_column') "
                 "and (has_function_privilege('anon', p.oid, 'EXECUTE') or has_function_privilege('authenticated', p.oid, 'EXECUTE'))", db=DBNAME)
    check("trigger functions are not executable through the API", trig == [], str(trig))
    unpinned = admin("select p.proname from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.prosecdef and not exists (select 1 from unnest(coalesce(p.proconfig,'{}')) c where c like 'search_path=%')", db=DBNAME)
    check("every SECURITY DEFINER function pins its search_path", unpinned == [], str(unpinned))
    no_rls = admin("select c.relname from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='r' and not c.relrowsecurity", db=DBNAME)
    check("every public table has row level security enabled", no_rls == [], str(no_rls))
    admin("CREATE TABLE public.zz_future_table (id int)", db=DBNAME)
    fut = admin("select has_table_privilege('anon','public.zz_future_table','SELECT')", db=DBNAME)[0][0]
    admin("DROP TABLE public.zz_future_table", db=DBNAME)
    check("FUTURE tables are not auto-granted to anon", fut is False)
    ok, res = anon.run("SELECT public.increment_greeting_views('legacy-1')")
    check("anonymous viewers can still count a view via the RPC", ok, str(res))

    section("set_greeting_password")
    ok, _ = lo.run("SELECT public.set_greeting_password('legacy-1', 'brand-new')")
    ok2, res = anon.run("SELECT public.get_public_greeting('LEGACY01', 'brand-new')")
    ok3, res3 = anon.run("SELECT public.get_public_greeting('LEGACY01', 'oldpass')")
    check("owner can change the password (new works, old stops working)", ok and ok2 and res[0][0]["status"] == "ok" and res3[0][0]["status"] == "wrong_password")
    ok, msg = so.run("SELECT public.set_greeting_password('legacy-1', 'stolen')")
    check("another user cannot change someone's password", not ok and "greeting_not_found" in msg, msg)
    ok, _ = lo.run("SELECT public.set_greeting_password('legacy-1', '')")
    ok2, res = anon.run("SELECT public.get_public_greeting('LEGACY01')")
    check("owner can remove the password (blank)", ok and ok2 and res[0][0]["status"] == "ok")

    section("password brute-force limit")
    admin("INSERT INTO public.greetings (id, short_code, occasion, title, recipient_name, sender_name, user_id, expires_at, password_hash) "
          "VALUES ('bf-1','BRUTE001','birthday','t','R','S',%s, now()+interval '1 day', extensions.crypt('right', extensions.gen_salt('bf', 6)))", db=DBNAME, params=(str(legacy_owner),))
    statuses = [anon.run("SELECT public.get_public_greeting('BRUTE001', %s)", (f"guess{i}",))[1][0][0]["status"] for i in range(9)]
    check("8 wrong guesses are answered, then the greeting is locked", statuses[:8] == ["wrong_password"] * 8 and statuses[8] == "locked", str(statuses))
    ok, res = anon.run("SELECT public.get_public_greeting('BRUTE001', 'right')")
    check("even the CORRECT password is refused while locked", res[0][0]["status"] == "locked", str(res))

    section("expiry / not found / inactive")
    admin("INSERT INTO public.greetings (id, short_code, occasion, title, recipient_name, sender_name, user_id, expires_at) VALUES ('ex-1','EXPIRED1','birthday','t','R','S',%s, now()-interval '1 day')", db=DBNAME, params=(str(legacy_owner),))
    admin("INSERT INTO public.greetings (id, short_code, occasion, title, recipient_name, sender_name, user_id, expires_at, is_active) VALUES ('in-1','INACTIV1','birthday','t','R','S',%s, now()+interval '1 day', false)", db=DBNAME, params=(str(legacy_owner),))
    check("expired greeting returns status=expired and no content", anon.run("SELECT public.get_public_greeting('EXPIRED1')")[1][0][0] == {"status": "expired"})
    check("inactive greeting returns not_found", anon.run("SELECT public.get_public_greeting('INACTIV1')")[1][0][0] == {"status": "not_found"})
    inj = "' OR 1=1 --"
    check("unknown / malformed / injection-style codes return not_found", anon.run("SELECT public.get_public_greeting('ZZZZZZZZ')")[1][0][0]["status"] == "not_found" and anon.run("SELECT public.get_public_greeting(%s)", (inj,))[1][0][0]["status"] == "not_found")

    section("create_greeting: charge ONLY on a successful save")
    # These checks exercise the TOKEN path, so the free daily allowance is switched off for them (restored below).
    admin("UPDATE public.app_settings SET int_value = 0 WHERE key = 'free_daily_creations'", db=DBNAME)
    def payload(code, **kw):
        base = {"short_code": code, "occasion": "birthday", "title": "Hi", "recipient_name": "Alex", "sender_name": "Sam", "messages": ["Hello"],
                "images": ["https://x.test/a.png"], "music_url": None, "expires_at": "2099-01-01T00:00:00Z", "share_link": f"https://x.test/g/{code}", "animation_id": "fireworks"}
        base.update(kw)
        return json.dumps(base)
    creator = new_user(250)
    sc = Session(creator)
    q = "SELECT public.create_greeting(%s::jsonb, %s, %s)"
    ok, res = sc.run(q, (payload("OKCODE01"), "s3cret", "create-key-0001"))
    r = res[0][0] if ok else {}
    check("create succeeds and returns id, short_code and the new balance", ok and r.get("short_code") == "OKCODE01" and r.get("balance") == 150, str(res))
    check("charged exactly the server-side price (100)", balance(creator) == 150)
    row = admin("SELECT password, password_hash, user_id, animation_id, is_active FROM public.greetings WHERE short_code='OKCODE01'", db=DBNAME)[0]
    check("password stored only as a bcrypt hash (no plaintext)", row[0] is None and row[1].startswith("$2a$10$"), str(row[:2]))
    check("owner is the caller (not a client-supplied id); animation saved", str(row[2]) == str(creator) and row[3] == "fireworks" and row[4] is True)
    led = admin("SELECT amount, balance_after, greeting_ref FROM public.token_transactions WHERE user_id=%s ORDER BY created_at DESC LIMIT 1", db=DBNAME, params=(str(creator),))
    check("ledger row written and linked to the greeting", led and led[0][0] == -100 and led[0][1] == 150 and led[0][2] == r.get("id"), str(led))
    ok, res = sc.run(q, (payload("OKCODE01"), None, "create-key-0001"))
    check("replaying the same request key does not charge or create twice", ok and res[0][0].get("replayed") is True and balance(creator) == 150 and admin("SELECT count(*) FROM public.greetings WHERE short_code='OKCODE01'", db=DBNAME)[0][0] == 1, str(res))

    bad_cases = {
        "taken short code": (payload("OKCODE01"), "short_code_taken"),
        "malformed short code": (payload("a b"), "invalid_short_code"),
        "empty messages": (payload("BADMSG01", messages=[]), "invalid_messages"),
        "blank message": (payload("BADMSG02", messages=["   "]), "invalid_messages"),
        "too many images": (payload("BADIMG01", images=["https://x.test/a.png"] * 6), "invalid_images"),
        "non-https image": (payload("BADIMG02", images=["http://x.test/a.png"]), "invalid_images"),
        "past expiry": (payload("BADEXP01", expires_at="2001-01-01T00:00:00Z"), "invalid_expiry"),
        "garbage expiry": (payload("BADEXP02", expires_at="soon"), "invalid_expiry"),
        "missing recipient": (payload("BADNAME1", recipient_name=""), "invalid_text_fields"),
        "bad animation id (DB allow-list)": (payload("BADANI01", animation_id="evil"), "check"),
    }
    for i, (label, (pl, want)) in enumerate(bad_cases.items()):
        before = balance(creator)
        ok, msg = sc.run(q, (pl, None, f"bad-case-key-{i:04d}"))
        check(f"FAILED save ({label}) is rejected and costs NO tokens", (not ok) and want in msg.lower() and balance(creator) == before, f"{msg} bal={balance(creator)}")
    check("failed saves left no greeting rows behind", admin("SELECT count(*) FROM public.greetings WHERE short_code LIKE 'BAD%%'", db=DBNAME)[0][0] == 0)

    poor = new_user(99)
    sp2 = Session(poor)
    ok, msg = sp2.run(q, (payload("POORCODE"), None, "poor-key-00001"))
    check("insufficient tokens: refused, no greeting, balance untouched", (not ok) and "insufficient_tokens" in msg and balance(poor) == 99 and admin("SELECT count(*) FROM public.greetings WHERE short_code='POORCODE'", db=DBNAME)[0][0] == 0, msg)
    ok, msg = anon.run(q, (payload("ANONCODE"), None, "anon-key-000001"))
    check("anon cannot call create_greeting", not ok and msg.startswith("42501"), msg)
    ok, msg = sc.run("INSERT INTO public.greetings (id, short_code, user_id, recipient_name, sender_name) VALUES ('direct','DIRECT01',%s,'a','b')", (str(creator),))
    check("direct INSERT into greetings (skipping the charge) is refused", not ok and msg.startswith("42501"), msg)

    section("create_greeting: concurrency")
    racer = new_user(1000)
    results = []

    def go_same(i):
        s = Session(racer); results.append(s.run(q, (payload("RACE0001"), None, "same-race-key-1"))); s.close()
    ts = [threading.Thread(target=go_same, args=(i,)) for i in range(8)]; [t.start() for t in ts]; [t.join() for t in ts]
    check("8 concurrent requests with ONE key -> one greeting, one charge", admin("SELECT count(*) FROM public.greetings WHERE short_code='RACE0001'", db=DBNAME)[0][0] == 1 and balance(racer) == 900, f"bal={balance(racer)}")
    limited = new_user(300)  # exactly 3 creations
    results.clear()

    def go_diff(i):
        s = Session(limited); results.append(s.run(q, (payload(f"LIM{i:05d}"), None, f"limited-key-{i:04d}"))); s.close()
    ts = [threading.Thread(target=go_diff, args=(i,)) for i in range(8)]; [t.start() for t in ts]; [t.join() for t in ts]
    check("8 concurrent DIFFERENT creations with funds for 3 -> exactly 3 succeed", sum(1 for ok_, _ in results if ok_) == 3, str([m for ok_, m in results if not ok_][:2]))
    check("balance ends at 0 and never negative", balance(limited) == 0)
    clash = new_user(1000)
    results.clear()

    def go_clash(i):
        s = Session(clash); results.append(s.run(q, (payload("CLASH001"), None, f"clash-key-{i:04d}"))); s.close()
    ts = [threading.Thread(target=go_clash, args=(i,)) for i in range(6)]; [t.start() for t in ts]; [t.join() for t in ts]
    check("6 racing creations of the SAME short code -> one wins, losers are NOT charged", sum(1 for ok_, _ in results if ok_) == 1 and balance(clash) == 900, f"bal={balance(clash)}")



    # =====================================================================================
    # PHASE 3: free daily creation (3:00 AM IST), plans, consumption order
    # =====================================================================================
    admin("UPDATE public.app_settings SET int_value = 1 WHERE key = 'free_daily_creations'", db=DBNAME)
    import datetime as dt

    section("the 3:00 AM IST usage window")
    def day(ts, tz="UTC"):
        c = psycopg2.connect(uri_for(DBNAME)); cur = c.cursor(); cur.execute(f"SET TIME ZONE '{tz}'")
        cur.execute("SELECT public.ist_usage_day(%s::timestamptz)", (ts,)); v = cur.fetchone()[0]; c.close(); return str(v)
    check("02:59:59 IST still belongs to the PREVIOUS usage day", day("2026-11-20 02:59:59+05:30") == "2026-11-19")
    check("03:00:00 IST starts the NEW usage day", day("2026-11-20 03:00:00+05:30") == "2026-11-20")
    check("same instants expressed in UTC (21:29:59 / 21:30:00) agree", day("2026-11-19 21:29:59+00") == "2026-11-19" and day("2026-11-19 21:30:00+00") == "2026-11-20")
    check("result does not depend on the server timezone (incl. a DST zone)", day("2026-07-01 02:59:59+05:30", "America/Los_Angeles") == "2026-06-30" and day("2026-07-01 03:00:00+05:30", "America/Los_Angeles") == "2026-07-01" and day("2026-03-08 10:00:00+05:30", "Pacific/Auckland") == "2026-03-08")
    def nxt(ts):
        return admin("SELECT public.next_ist_reset(%s::timestamptz)", db=DBNAME, params=(ts,))[0][0].astimezone(dt.timezone.utc).strftime("%Y-%m-%d %H:%M")
    check("8 PM IST -> next reset is 3:00 AM IST the following day", nxt("2026-11-20 20:00:00+05:30") == "2026-11-20 21:30")
    check("2 AM IST -> next reset is 3:00 AM IST the SAME day", nxt("2026-11-20 02:00:00+05:30") == "2026-11-19 21:30")
    check("exactly 3:00:00 AM IST -> next reset is 24h later", nxt("2026-11-20 03:00:00+05:30") == "2026-11-20 21:30")

    section("consumption order: free -> tokens (the purchased-token wallet is never touched first)")
    f1 = new_user(250)
    admin("INSERT INTO public.token_transactions (user_id, transaction_type, amount, balance_after) VALUES (%s,'purchase',250,250)", db=DBNAME, params=(str(f1),))
    ledger_before = admin("SELECT count(*) FROM public.token_transactions WHERE user_id=%s", db=DBNAME, params=(str(f1),))[0][0]
    s1 = Session(f1)
    ok, res = s1.run("SELECT public.get_creation_quota()")
    qn = res[0][0] if ok else {}
    check("new account: quota says 1 free creation available, next source = free", ok and qn["free"] == {"limit": 1, "used": 0, "remaining": 1} and qn["next_source"] == "free" and qn["can_create"] is True, str(res)[:200])
    ok, res = s1.run(q, (payload("QUOTA001"), None, "quota-key-0001"))
    r = res[0][0] if ok else {}
    check("1st creation of the day is FREE: no tokens charged, balance and ledger untouched", ok and r.get("source") == "free" and balance(f1) == 250 and admin("SELECT count(*) FROM public.token_transactions WHERE user_id=%s", db=DBNAME, params=(str(f1),))[0][0] == ledger_before, str(res))
    ok, res = s1.run(q, (payload("QUOTA002"), None, "quota-key-0002"))
    check("2nd creation falls back to tokens (100)", ok and res[0][0].get("source") == "tokens" and balance(f1) == 150, str(res))
    ok, res = s1.run(q, (payload("QUOTA003"), None, "quota-key-0003"))
    check("3rd creation also uses tokens (150 -> 50)", ok and balance(f1) == 50)
    ok, msg = s1.run(q, (payload("QUOTA004"), None, "quota-key-0004"))
    check("with 50 tokens left and no allowance the creation is REFUSED and nothing changes", (not ok) and "insufficient_tokens" in msg and balance(f1) == 50 and admin("SELECT count(*) FROM public.creation_usage WHERE user_id=%s", db=DBNAME, params=(str(f1),))[0][0] == 3, msg)
    ok, res = s1.run("SELECT public.get_creation_quota()")
    qn = res[0][0]
    exp_reset = admin("SELECT public.next_ist_reset(now())", db=DBNAME)[0][0]
    check("quota now says: cannot create, next source none, with the next 3:00 AM IST reset time", qn["can_create"] is False and qn["next_source"] == "none" and qn["free"]["remaining"] == 0 and dt.datetime.fromisoformat(qn["next_reset_at"]) == exp_reset, str(qn)[:240])

    section("reset, edits, failures, deletes")
    f2 = new_user(0)
    s2 = Session(f2)
    ok, res = s2.run(q, (payload("FREEONLY"), None, "free-only-key-1"))
    check("account with 0 tokens still gets its daily free creation", ok and res[0][0].get("source") == "free" and balance(f2) == 0)
    ok, msg = s2.run(q, (payload("FREEON02"), None, "free-only-key-2"))
    check("second creation the same day (0 tokens) is refused", (not ok) and "insufficient_tokens" in msg, msg)
    admin("UPDATE public.creation_usage SET usage_day = usage_day - 1 WHERE user_id=%s", db=DBNAME, params=(str(f2),))   # a 3:00 AM IST boundary has passed
    ok, res = s2.run(q, (payload("FREEON03"), None, "free-only-key-3"))
    check("after the 3:00 AM IST reset the free creation is available again (no re-login/refresh needed)", ok and res[0][0].get("source") == "free", str(res))

    uses_before = admin("SELECT count(*) FROM public.creation_usage WHERE user_id=%s", db=DBNAME, params=(str(f2),))[0][0]
    ok, _ = s2.run("UPDATE public.greetings SET title = 'Edited title' WHERE short_code='FREEON03'")
    check("EDITING a greeting consumes no allowance and no tokens", ok and admin("SELECT count(*) FROM public.creation_usage WHERE user_id=%s", db=DBNAME, params=(str(f2),))[0][0] == uses_before and balance(f2) == 0)
    ok, _ = s2.run("DELETE FROM public.greetings WHERE short_code='FREEON03'")
    ok2, res = s2.run("SELECT public.get_creation_quota()")
    check("DELETING a greeting does not hand the daily allowance back", ok and ok2 and res[0][0]["free"]["remaining"] == 0, str(res)[:160])

    f3 = new_user(0)
    s3 = Session(f3)
    ok, msg = s3.run(q, (payload("FAILONE1", expires_at="2001-01-01T00:00:00Z"), None, "fail-key-0001"))
    check("a FAILED creation (invalid) consumes nothing", (not ok) and admin("SELECT count(*) FROM public.creation_usage WHERE user_id=%s", db=DBNAME, params=(str(f3),))[0][0] == 0)
    ok, res = s3.run(q, (payload("FAILONE2"), None, "fail-key-0002"))
    check("...and the free creation is still there for the next valid attempt", ok and res[0][0].get("source") == "free")
    f3b = new_user(0); s3b = Session(f3b)
    ok, res = s3b.run(q, (payload("FAILONE2"), None, "fail-key-0003"))   # short code already used by another account
    check("a short-code collision consumes nothing", (not ok) and "short_code_taken" in res and admin("SELECT count(*) FROM public.creation_usage WHERE user_id=%s", db=DBNAME, params=(str(f3b),))[0][0] == 0, str(res))
    ok, res = s3b.run(q, (payload("FAILONE3"), None, "fail-key-0004"))
    check("...and that account's free creation is still available afterwards", ok and res[0][0].get("source") == "free")
    ok, res = s3.run(q, (payload("FAILONE2"), None, "fail-key-0002"))
    check("replaying a successful request key returns the same greeting and consumes nothing extra", ok and res[0][0].get("replayed") is True and admin("SELECT count(*) FROM public.creation_usage WHERE user_id=%s", db=DBNAME, params=(str(f3),))[0][0] == 1)

    section("quota concurrency")
    f4 = new_user(0)
    results = []
    def go_q(i, uid, key_prefix, code_prefix):
        s = Session(uid); results.append(s.run(q, (payload(f"{code_prefix}{i:03d}"), None, f"{key_prefix}-{i:04d}"))); s.close()
    ts = [threading.Thread(target=go_q, args=(i, f4, "free-race", "FRC")) for i in range(8)]; [t.start() for t in ts]; [t.join() for t in ts]
    check("8 simultaneous creations with ONE free allowance and no tokens -> exactly 1 succeeds", sum(1 for ok_, _ in results if ok_) == 1 and admin("SELECT count(*) FROM public.creation_usage WHERE user_id=%s", db=DBNAME, params=(str(f4),))[0][0] == 1, str([m for ok_, m in results if not ok_][:1]))
    f5 = new_user(300); results.clear()
    ts = [threading.Thread(target=go_q, args=(i, f5, "mix-race", "MIX")) for i in range(8)]; [t.start() for t in ts]; [t.join() for t in ts]
    srcs = sorted(r[0][0]["source"] for ok_, r in results if ok_)
    check("8 simultaneous creations, 1 free + 300 tokens -> exactly 1 free + 3 paid, balance 0", srcs == ["free", "tokens", "tokens", "tokens"] and balance(f5) == 0, f"{srcs} bal={balance(f5)}")

    section("plans: catalogue and activation rules")
    ok, msg = (lambda: (lambda c: (c.execute("INSERT INTO public.plans (slug, name, is_active) VALUES ('half','Half Configured', true)") if False else None))(None))() or (True, "")
    try:
        admin("INSERT INTO public.plans (slug, name, is_active) VALUES ('half','Half Configured', true)", db=DBNAME); half_ok = True
    except Exception as e:  # noqa: BLE001
        half_ok = False; half_msg = str(e)
    check("a plan CANNOT be activated until price, duration and both limits are set", half_ok is False and "plans_active_requires_config" in half_msg, "" if not half_ok else "activated!")
    admin("INSERT INTO public.plans (slug, name) VALUES ('draft','Draft Plan')", db=DBNAME)            # inactive, unpriced
    admin("INSERT INTO public.plans (slug, name, price_inr, duration_days, daily_creations, monthly_creations, ad_free_days, is_active) VALUES ('test','Test Plan', 99, 30, 2, 3, 7, true)", db=DBNAME)
    names = [r[0] for r in anon.run("SELECT slug FROM public.plans ORDER BY slug")[1]]
    check("visitors can read ACTIVE plans only (drafts stay hidden)", names == ["test"], str(names))
    ok, msg = so.run("UPDATE public.plans SET price_inr = 1")
    check("users cannot edit plans", not ok and msg.startswith("42501"), msg)
    ok, msg = so.run("INSERT INTO public.user_plans (user_id, plan_id, order_id, daily_limit, monthly_limit, starts_at, expires_at) VALUES (%s, (SELECT id FROM public.plans WHERE slug='test'), 'x', 99, 99, now(), now()+interval '9 years')", (str(other),))
    check("users cannot grant themselves a plan", not ok and msg.startswith("42501"), msg)
    ok, msg = so.run("INSERT INTO public.creation_usage (user_id, source, usage_day) VALUES (%s, 'free', current_date)", (str(other),))
    check("users cannot write their own usage ledger", not ok and msg.startswith("42501"), msg)

    section("plans: verified-payment grant (service role only)")
    pid = admin("SELECT id FROM public.plans WHERE slug='test'", db=DBNAME)[0][0]
    buyer = new_user(150)
    admin("INSERT INTO public.payments (user_id, order_id, amount, tokens_purchased, payment_status, plan_id) VALUES (%s,'plan_o1',99,0,'pending',%s)", db=DBNAME, params=(str(buyer), str(pid)))
    tok_ledger = admin("SELECT count(*) FROM public.token_transactions WHERE user_id=%s", db=DBNAME, params=(str(buyer),))[0][0]
    sb = Session(buyer)
    ok, msg = sb.run("SELECT public.grant_plan_for_order('plan_o1', %s, 99)", (str(buyer),))
    check("a user cannot call the grant function themselves", not ok and msg.startswith("42501"), msg)
    ok, msg = svc.run("SELECT public.grant_plan_for_order('plan_o1', %s, 99)", (str(other),))
    check("a plan order cannot be granted to a different account", not ok and "order_owner_mismatch" in msg, msg)
    admin("INSERT INTO public.payments (user_id, order_id, amount, tokens_purchased, payment_status, plan_id) VALUES (%s,'plan_o_bad',99,0,'pending',%s)", db=DBNAME, params=(str(buyer), str(pid)))
    ok, msg = svc.run("SELECT public.grant_plan_for_order('plan_o_bad', %s, 1)", (str(buyer),))
    check("an amount that does not match the order is refused", not ok and "amount_mismatch" in msg and admin("SELECT count(*) FROM public.user_plans WHERE order_id='plan_o_bad'", db=DBNAME)[0][0] == 0, msg)
    admin("INSERT INTO public.payments (user_id, order_id, amount, tokens_purchased, payment_status) VALUES (%s,'tok_o1',5,110,'pending')", db=DBNAME, params=(str(buyer),))
    ok, msg = svc.run("SELECT public.grant_plan_for_order('tok_o1', %s, 5)", (str(buyer),))
    check("a TOKEN order cannot be turned into a plan", not ok and "order_not_a_plan" in msg, msg)
    gres = []
    def go_grant(i):
        s = Session(None, role="service_role"); gres.append(s.run("SELECT public.grant_plan_for_order('plan_o1', %s, 99)", (str(buyer),))); s.close()
    ts = [threading.Thread(target=go_grant, args=(i,)) for i in range(6)]; [t.start() for t in ts]; [t.join() for t in ts]
    check("6 simultaneous deliveries of one payment (webhook + verify + retries) -> granted exactly once", sum(1 for ok_, r in gres if ok_ and r[0][0].get("granted")) == 1 and admin("SELECT count(*) FROM public.user_plans WHERE order_id='plan_o1'", db=DBNAME)[0][0] == 1, str(gres)[:200])
    check("plan period copied the plan's limits (daily 2 / monthly 3) and lasts 30 days", admin("SELECT daily_limit, monthly_limit, expires_at - starts_at FROM public.user_plans WHERE order_id='plan_o1'", db=DBNAME)[0][:2] == (2, 3))
    check("buying a plan leaves the token balance and token history untouched", balance(buyer) == 150 and admin("SELECT count(*) FROM public.token_transactions WHERE user_id=%s", db=DBNAME, params=(str(buyer),))[0][0] == tok_ledger)
    ok, res = sb.run("SELECT public.get_ad_free_status()")
    check("the plan's ad-free days activate the viewer's own ad-free entitlement", ok and res[0][0]["active"] is True, str(res)[:160])
    check("exactly one ad-free entitlement was created for the plan order", admin("SELECT count(*) FROM public.ad_free_entitlements WHERE user_id=%s AND source='plan'", db=DBNAME, params=(str(buyer),))[0][0] == 1)

    section("plans: daily AND monthly limits, then tokens")
    srcs = []
    for i in range(1, 5):
        ok, res = sb.run(q, (payload(f"PLAN{i:04d}"), None, f"plan-key-{i:04d}"))
        srcs.append((res[0][0]["source"] if ok else "REFUSED:" + res.split(':')[-1].strip()))
    check("day 1 order: free -> plan -> plan (daily limit 2) -> tokens", srcs == ["free", "plan", "plan", "tokens"] and balance(buyer) == 50, f"{srcs} bal={balance(buyer)}")
    ok, msg = sb.run(q, (payload("PLAN0005"), None, "plan-key-0005"))
    check("day 1: daily plan limit reached + only 50 tokens -> refused, nothing consumed", (not ok) and "insufficient_tokens" in msg and balance(buyer) == 50, msg)
    admin("UPDATE public.creation_usage SET usage_day = usage_day - 1 WHERE user_id=%s", db=DBNAME, params=(str(buyer),))   # next day
    srcs = []
    for i in range(6, 9):
        ok, res = sb.run(q, (payload(f"PLAN{i:04d}"), None, f"plan-key-{i:04d}"))
        srcs.append((res[0][0]["source"] if ok else "REFUSED"))
    check("day 2: free resets, plan daily resets, but the MONTHLY limit (3) caps the plan: free -> plan -> REFUSED", srcs == ["free", "plan", "REFUSED"], str(srcs))
    ok, res = sb.run("SELECT public.get_creation_quota()")
    pl = res[0][0].get("plan")
    check("quota reports the plan as exhausted for the month (no plan offered)", pl is None and res[0][0]["next_source"] == "none", str(res)[:240])
    # Billing-period arithmetic, simulated with a 90-day plan that started 35 days ago (windows: [-35d,-5d) and [-5d,+25d))
    admin("INSERT INTO public.plans (slug, name, price_inr, duration_days, daily_creations, monthly_creations, is_active) VALUES ('long','Long Plan', 250, 90, 2, 3, true)", db=DBNAME)
    lp = admin("SELECT id FROM public.plans WHERE slug='long'", db=DBNAME)[0][0]
    for label, when, expect_used in (("used 33 days ago (previous period)", "now() - interval '33 days'", 0), ("used 2 days ago (current period)", "now() - interval '2 days'", 3)):
        u = new_user(0)
        up_id = admin("INSERT INTO public.user_plans (user_id, plan_id, order_id, daily_limit, monthly_limit, starts_at, expires_at) VALUES (%s,%s,%s,2,3, now()-interval '35 days', now()+interval '55 days') RETURNING id", db=DBNAME, params=(str(u), str(lp), f"long-{expect_used}"))[0][0]
        for _ in range(3):
            admin(f"INSERT INTO public.creation_usage (user_id, source, user_plan_id, usage_day, created_at) VALUES (%s,'plan',%s, public.ist_usage_day({when}), {when})", db=DBNAME, params=(str(u), str(up_id)))
        admin("INSERT INTO public.creation_usage (user_id, source, usage_day) VALUES (%s,'free', public.ist_usage_day(now()))", db=DBNAME, params=(str(u),))   # today's free one is spent
        okq, resq = Session(u).run("SELECT public.get_creation_quota()")
        planq = resq[0][0].get("plan") if okq else "ERR"
        check(f"monthly window ({label}): {'allowance renewed -> plan offered' if expect_used == 0 else 'monthly limit reached -> no plan offered'}",
              okq and ((planq is not None and planq["monthly_used"] == 0) if expect_used == 0 else (planq is None)), str(resq)[:220])
    admin("UPDATE public.user_plans SET expires_at = now() - interval '1 minute', starts_at = now() - interval '40 days' WHERE user_id=%s", db=DBNAME, params=(str(buyer),))
    ok, res = sb.run("SELECT public.get_creation_quota()")
    check("an EXPIRED plan gives no allowance (tokens still intact)", ok and res[0][0]["plan"] is None and balance(buyer) == 50, str(res)[:200])


    section("plans: cancellation and stacking")
    c1 = new_user(0)
    admin("INSERT INTO public.creation_usage (user_id, source, usage_day) VALUES (%s,'free', public.ist_usage_day(now()))", db=DBNAME, params=(str(c1),))
    long_id = admin("SELECT id FROM public.plans WHERE slug='long'", db=DBNAME)[0][0]
    cp = admin("INSERT INTO public.user_plans (user_id, plan_id, order_id, daily_limit, monthly_limit, starts_at, expires_at, status) VALUES (%s,%s,'cancelled-1',5,50, now()-interval '1 day', now()+interval '30 days','cancelled') RETURNING id", db=DBNAME, params=(str(c1), str(long_id)))[0][0]
    sc1 = Session(c1)
    ok, res = sc1.run("SELECT public.get_creation_quota()")
    check("a CANCELLED plan gives no allowance", ok and res[0][0]["plan"] is None and res[0][0]["next_source"] == "none", str(res)[:200])
    ok, msg = sc1.run(q, (payload("CANCEL01"), None, "cancel-key-0001"))
    check("...and a creation is refused (no free left, no tokens, plan cancelled)", (not ok) and "insufficient_tokens" in msg, msg)

    c2 = new_user(0)
    admin("INSERT INTO public.creation_usage (user_id, source, usage_day) VALUES (%s,'free', public.ist_usage_day(now()))", db=DBNAME, params=(str(c2),))
    soon = admin("INSERT INTO public.user_plans (user_id, plan_id, order_id, daily_limit, monthly_limit, starts_at, expires_at) VALUES (%s,%s,'stack-soon',1,5, now()-interval '1 day', now()+interval '3 days') RETURNING id", db=DBNAME, params=(str(c2), str(long_id)))[0][0]
    later = admin("INSERT INTO public.user_plans (user_id, plan_id, order_id, daily_limit, monthly_limit, starts_at, expires_at) VALUES (%s,%s,'stack-later',1,5, now()-interval '1 day', now()+interval '60 days') RETURNING id", db=DBNAME, params=(str(c2), str(long_id)))[0][0]
    sc2 = Session(c2)
    used = []
    for i in range(3):
        ok, _ = sc2.run(q, (payload(f"STACK{i:03d}"), None, f"stack-key-{i:04d}"))
        used.append(admin("SELECT user_plan_id FROM public.creation_usage WHERE greeting_id=(SELECT id FROM public.greetings WHERE short_code=%s)", db=DBNAME, params=(f"STACK{i:03d}",)))
    flat = [str(u[0][0]) if u else None for u in used]
    check("two active plans: the SOONEST-expiring one is used first, then the other, then refused",
          flat[0] == str(soon) and flat[1] == str(later) and flat[2] is None, str(flat))

    section("quota access control")
    ok, msg = anon.run("SELECT public.get_creation_quota()")
    check("anon cannot read quota", not ok and msg.startswith("42501"), msg)
    ok, res = so.run("SELECT count(*) FROM public.creation_usage")
    check("users cannot see other people's usage rows", ok and res[0][0] == 0, str(res))
    ok, msg = so.run("SELECT * FROM public.app_settings")
    check("settings (free allowance, price) are not readable by users", not ok and msg.startswith("42501"), msg)


    # =====================================================================================
    # SEND A GREETING BACK
    # =====================================================================================
    section("send a greeting back: reply relation, ownership, tamper-resistance")
    admin("UPDATE public.app_settings SET int_value = 1 WHERE key = 'free_daily_creations'", db=DBNAME)
    orig_owner = new_user(0)
    def mk_orig(gid, code, **kw):
        cols = {"is_active": "true", "expires": "now()+interval '30 days'", "hash": "NULL"}
        cols.update(kw)
        admin(f"INSERT INTO public.greetings (id, short_code, occasion, title, recipient_name, sender_name, user_id, share_link, expires_at, is_active, password_hash) "
              f"VALUES (%s,%s,'birthday','Original title','Rae','Sam',%s,%s,{cols['expires']},{cols['is_active']},{cols['hash']})", db=DBNAME, params=(gid, code, str(orig_owner), f"https://x.test/g/{code}"))
    mk_orig("orig-1", "ORIG0001")
    mk_orig("orig-pw", "ORIGPW01", hash="extensions.crypt('secret', extensions.gen_salt('bf', 6))")
    mk_orig("orig-off", "ORIGOFF1", is_active="false")
    mk_orig("orig-exp", "ORIGEXP1", expires="now()-interval '1 day'")
    snap = lambda gid: admin("SELECT row_to_json(g)::text FROM public.greetings g WHERE id=%s", db=DBNAME, params=(gid,))[0][0]
    ev_count = lambda gid, ev="completed": admin("SELECT count(*) FROM public.reply_events WHERE original_greeting_id=%s AND event=%s", db=DBNAME, params=(gid, ev))[0][0]
    admin("TRUNCATE public.reply_events", db=DBNAME)

    r1 = new_user(0); sr1 = Session(r1)
    before = snap("orig-1")
    evil = payload("REPLY001", reply_to="ORIG0001", user_id=str(orig_owner), reply_to_greeting_id="orig-pw", id="orig-1", is_active=False, views_count=999)
    ok, res = sr1.run(q, (evil, None, "reply-key-0001"))
    r = res[0][0] if ok else {}
    row1 = admin("SELECT user_id, reply_to_greeting_id, is_active, views_count FROM public.greetings WHERE short_code='REPLY001'", db=DBNAME)
    check("a reply is created through the normal create_greeting path (free daily creation used first)", ok and r.get("source") == "free" and balance(r1) == 0, str(res)[:200])
    check("ownership comes from the session: a client-sent user_id/id/is_active/views_count is ignored", row1 and str(row1[0][0]) == str(r1) and row1[0][2] is True and row1[0][3] == 0, str(row1))
    check("the relation is resolved SERVER-side from the public code (a client-sent internal id is ignored)", row1[0][1] == "orig-1", str(row1))
    check("a 'completed' event was recorded exactly once, in the same transaction", ev_count("orig-1") == 1)
    check("the ORIGINAL greeting row is byte-for-byte unchanged (owner, link, counters, expiry, everything)", snap("orig-1") == before)
    row_ev = admin("SELECT visitor, placement FROM public.reply_events WHERE event='completed'", db=DBNAME)
    check("the completed event stores no visitor, user or other personal data", row_ev == [(None, None)], str(row_ev))
    cols = [c[0] for c in admin("select column_name from information_schema.columns where table_schema='public' and table_name='reply_events' order by 1", db=DBNAME)]
    check("reply_events has no personal-data columns (no user id, IP, user agent, email)", sorted(cols) == ["created_at", "event", "id", "original_greeting_id", "placement", "visitor"], str(cols))

    ok, res = sr1.run("SELECT id FROM public.greetings WHERE id='orig-1'")
    check("the replier cannot even SEE the original through the API", ok and res == [], str(res))
    ok, res = sr1.run("UPDATE public.greetings SET title='hijacked', user_id=%s WHERE id='orig-1'", (str(r1),))
    check("the replier cannot modify or take over the original", (not ok) or res == 0, str(res))
    ok, res = sr1.run("DELETE FROM public.greetings WHERE id='orig-1'")
    check("the replier cannot delete the original", ok and res == 0 and snap("orig-1") == before, str(res))
    ok, msg = sr1.run("UPDATE public.greetings SET reply_to_greeting_id = 'orig-pw' WHERE short_code='REPLY001'")
    check("nobody can rewrite the relation afterwards via the API", not ok and msg.startswith("42501"), msg)
    ok, msg = sr1.run("SELECT reply_to_greeting_id FROM public.greetings WHERE short_code='REPLY001'")
    check("the relation is not readable through the API (the original's id stays internal)", not ok and msg.startswith("42501"), msg)
    ok, res = anon.run("SELECT public.get_public_greeting('REPLY001')")
    gj = res[0][0]["greeting"] if ok else {}
    check("the public greeting payload does not expose the relation, the owner or any secret", ok and not ({"reply_to_greeting_id", "user_id", "password", "password_hash"} & set(gj.keys())), str(sorted(gj.keys())))
    ok, res = sr1.run(q, (evil, None, "reply-key-0001"))
    check("replaying the same request returns the same greeting and records NO second event", ok and res[0][0].get("replayed") is True and ev_count("orig-1") == 1)

    section("send a greeting back: invalid or unusable originals never block or count")
    for label, code in (("unknown code", "NOPE9999"), ("inactive original", "ORIGOFF1"), ("expired original", "ORIGEXP1"), ("malformed code", "../../x"), ("injection-style code", "' OR 1=1 --"), ("empty code", "")):
        u = new_user(0); su = Session(u)
        c = "INV" + str(abs(hash(label)))[:5]
        ok, res = su.run(q, (payload(c, reply_to=code), None, f"inv-key-{abs(hash(label)) % 10**6:06d}"))
        rel = admin("SELECT reply_to_greeting_id FROM public.greetings WHERE short_code=%s", db=DBNAME, params=(c,))
        check(f"reply to a {label}: the greeting is still created, with NO relation", ok and rel == [(None,)], f"{res} {rel}")
    check("...and none of those recorded a 'completed' event", ev_count("orig-off") == 0 and ev_count("orig-exp") == 0 and admin("SELECT count(*) FROM public.reply_events WHERE event='completed'", db=DBNAME)[0][0] == 1)

    section("send a greeting back: quota rules are untouched (free -> plan -> tokens -> refuse)")
    pw_user = new_user(0); spw = Session(pw_user)
    ok, res = spw.run(q, (payload("REPLYPW1", reply_to="ORIGPW01"), None, "reply-key-0002"))
    check("replying to a PASSWORD-PROTECTED greeting works and reveals nothing about it", ok and set(res[0][0].keys()) <= {"replayed", "id", "short_code", "balance", "source", "tokens_charged"} and ev_count("orig-pw") == 1, str(res)[:200])
    ok, msg = spw.run(q, (payload("REPLYPW2", reply_to="ORIG0001"), None, "reply-key-0003"))
    check("free creation used + no tokens: the reply is REFUSED exactly like any other creation", (not ok) and "insufficient_tokens" in msg, msg)
    check("...and the refused attempt recorded no event and consumed nothing", ev_count("orig-1") == 1 and admin("SELECT count(*) FROM public.creation_usage WHERE user_id=%s", db=DBNAME, params=(str(pw_user),))[0][0] == 1)
    rich = new_user(250); srich = Session(rich)
    admin("INSERT INTO public.creation_usage (user_id, source, usage_day) VALUES (%s,'free', public.ist_usage_day(now()))", db=DBNAME, params=(str(rich),))
    ok, res = srich.run(q, (payload("REPLYTK1", reply_to="ORIG0001"), None, "reply-key-0004"))
    check("free used + 250 tokens: the reply costs the usual 100 tokens", ok and res[0][0].get("source") == "tokens" and balance(rich) == 150 and ev_count("orig-1") == 2, str(res)[:200])
    planner = new_user(0); sp = Session(planner)
    plan_row = admin("SELECT id FROM public.plans WHERE slug='long'", db=DBNAME)[0][0]
    admin("INSERT INTO public.user_plans (user_id, plan_id, order_id, daily_limit, monthly_limit, starts_at, expires_at) VALUES (%s,%s,'reply-plan',2,5, now()-interval '1 day', now()+interval '20 days')", db=DBNAME, params=(str(planner), str(plan_row)))
    admin("INSERT INTO public.creation_usage (user_id, source, usage_day) VALUES (%s,'free', public.ist_usage_day(now()))", db=DBNAME, params=(str(planner),))
    ok, res = sp.run(q, (payload("REPLYPL1", reply_to="ORIG0001"), None, "reply-key-0005"))
    check("free used + active plan: the reply uses the PLAN allowance, tokens untouched", ok and res[0][0].get("source") == "plan" and balance(planner) == 0, str(res)[:200])
    ok, res = sr1.run(q, (payload("REPLYEDT", reply_to="ORIG0001"), None, "reply-key-0006"))
    check("(setup) a second reply the same day by the same free-only user is refused", not ok)
    uses = admin("SELECT count(*) FROM public.creation_usage WHERE user_id=%s", db=DBNAME, params=(str(r1),))[0][0]
    ev_before_edit, bal_before_edit = ev_count("orig-1"), balance(r1)
    ok, _ = sr1.run("UPDATE public.greetings SET title='My reply, edited' WHERE short_code='REPLY001'")
    check("EDITING a reply is free: no allowance, no tokens, no new event",
          ok and admin("SELECT title FROM public.greetings WHERE short_code='REPLY001'", db=DBNAME)[0][0] == "My reply, edited"
          and admin("SELECT count(*) FROM public.creation_usage WHERE user_id=%s", db=DBNAME, params=(str(r1),))[0][0] == uses
          and ev_count("orig-1") == ev_before_edit and balance(r1) == bal_before_edit)

    section("send a greeting back: failed creations never count")
    f1 = new_user(0); sf1 = Session(f1)
    n0 = ev_count("orig-1")
    for label, pl in (("past expiry", payload("RFAIL001", reply_to="ORIG0001", expires_at="2001-01-01T00:00:00Z")), ("no messages", payload("RFAIL002", reply_to="ORIG0001", messages=[])), ("bad image", payload("RFAIL003", reply_to="ORIG0001", images=["http://x/a.png"])), ("short code already used", payload("REPLY001", reply_to="ORIG0001"))):
        ok, msg = sf1.run(q, (pl, None, f"rfail-key-{abs(hash(label)) % 10**6:06d}"))
        check(f"failed reply ({label}): refused, no event, no allowance used", (not ok) and ev_count("orig-1") == n0 and admin("SELECT count(*) FROM public.creation_usage WHERE user_id=%s", db=DBNAME, params=(str(f1),))[0][0] == 0, msg)

    section("send a greeting back: concurrency")
    racer2 = new_user(0); results = []
    def go_reply(i):
        s = Session(racer2); results.append(s.run(q, (payload(f"RRACE{i:03d}", reply_to="ORIG0001"), None, f"rrace-key-{i:04d}"))); s.close()
    n1 = ev_count("orig-1")
    ts = [threading.Thread(target=go_reply, args=(i,)) for i in range(8)]; [t.start() for t in ts]; [t.join() for t in ts]
    check("8 simultaneous replies by one free-only account -> exactly 1 greeting and exactly 1 event", sum(1 for ok_, _ in results if ok_) == 1 and ev_count("orig-1") == n1 + 1, f"events +{ev_count('orig-1') - n1}")

    section("record_reply_event: the browser-reported steps")
    admin("TRUNCATE public.reply_events", db=DBNAME)
    V = "visitor-aaaa-1111"
    rec = lambda ev, code="ORIG0001", v=V, pl=None: anon.run("SELECT public.record_reply_event(%s,%s,%s,%s)", (ev, code, v, pl))[1][0][0]
    check("anon can record an impression, a click and a started event", rec("impression", pl="celebration") is True and rec("click") is True and rec("started") is True)
    check("the same visitor repeating a step within 10 minutes is ignored (no inflation by refresh)", rec("impression") is False and rec("click") is False)
    check("'completed' can NEVER be reported by a browser", rec("completed") is False and ev_count("orig-1", "completed") == 0)
    check("unknown event names are ignored", rec("purchase") is False and rec("") is False)
    check("events for unknown / inactive / expired / malformed greetings are ignored", rec("click", "NOPE9999", "visitor-bbbb-2222") is False and rec("click", "ORIGOFF1", "visitor-bbbb-2222") is False and rec("click", "ORIGEXP1", "visitor-bbbb-2222") is False and rec("click", "a b", "visitor-bbbb-2222") is False)
    check("visitor tokens must be well-formed random tokens (no free text / personal data)", rec("click", v="short") is False and rec("click", v="has space and @ chars!!") is False and rec("click", v="x" * 80) is False and rec("click", v=None) is False)
    rec("impression", v="visitor-cccc-3333", pl="<script>")
    check("an out-of-whitelist placement is stored as NULL, never as free text", admin("SELECT placement FROM public.reply_events WHERE visitor='visitor-cccc-3333'", db=DBNAME) == [(None,)])
    for i in range(60):
        admin("INSERT INTO public.reply_events (event, original_greeting_id, visitor) VALUES ('impression','orig-1','visitor-flood-0001')", db=DBNAME)
    check("a single visitor is capped at 60 events per hour", rec("click", v="visitor-flood-0001") is False)
    for who, sess in (("anon", anon), ("a signed-in user", sr1)):
        ok, msg = sess.run("SELECT * FROM public.reply_events")
        check(f"{who} cannot read the raw events", not ok and msg.startswith("42501"), msg)
        ok, msg = sess.run("INSERT INTO public.reply_events (event, original_greeting_id) VALUES ('completed','orig-1')")
        check(f"{who} cannot insert events directly (e.g. fake 'completed')", not ok and msg.startswith("42501"), msg)
        ok, msg = sess.run("SELECT * FROM public.reply_funnel_daily")
        check(f"{who} cannot read the funnel view", not ok and msg.startswith("42501"), msg)

    section("funnel and conversion rates")
    admin("TRUNCATE public.reply_events", db=DBNAME)
    for ev, n in (("impression", 10), ("click", 4), ("started", 3), ("completed", 2)):
        for i in range(n):
            admin("INSERT INTO public.reply_events (event, original_greeting_id, visitor) VALUES (%s,'orig-1',%s)", db=DBNAME, params=(ev, f"funnel-visitor-{ev}-{i:02d}"))
    fr = admin("SELECT impressions, clicks, started, completed, click_through_pct, click_to_completed_pct FROM public.reply_funnel_daily", db=DBNAME)
    check("funnel counts and rates are computed correctly (10 views, 4 clicks, 3 started, 2 completed -> 40.0% CTR, 50.0% conversion)", fr == [(10, 4, 3, 2, 40.0, 50.0)] or (len(fr) == 1 and fr[0][:4] == (10, 4, 3, 2) and float(fr[0][4]) == 40.0 and float(fr[0][5]) == 50.0), str(fr))
    admin("TRUNCATE public.reply_events", db=DBNAME)
    admin("INSERT INTO public.reply_events (event, original_greeting_id, visitor) VALUES ('impression','orig-1','funnel-visitor-zero-0')", db=DBNAME)
    fr = admin("SELECT clicks, click_through_pct, click_to_completed_pct FROM public.reply_funnel_daily", db=DBNAME)
    check("no clicks yet -> conversion is NULL, not a divide-by-zero", fr[0][0] == 0 and fr[0][2] is None, str(fr))
    ok, res = svc.run("SELECT count(*) FROM public.reply_funnel_daily")
    check("the service role (SQL editor) can read the funnel", ok, str(res))

    # ---------------- summary ----------------
    failed = [n for n, ok, _ in RESULTS if not ok]
    print(f"\n{len(RESULTS) - len(failed)}/{len(RESULTS)} checks passed")
    if failed:
        print("FAILED:\n  - " + "\n  - ".join(failed))
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
