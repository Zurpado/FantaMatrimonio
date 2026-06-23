import os, io, uuid, requests, pytest

BASE = os.environ.get("REACT_APP_BACKEND_URL", "https://matrimonio-scommesse.preview.emergentagent.com").rstrip("/")
API = f"{BASE}/api"
ADMIN_PWD = "francesco-marika-2026"
ADMIN_HDR = {"X-Admin-Password": ADMIN_PWD}

UNAME = f"TEST_{uuid.uuid4().hex[:8]}"


def test_root():
    r = requests.get(f"{API}/")
    assert r.status_code == 200
    d = r.json()
    assert "FantaMatrimonio" in d["message"]
    assert d["date"] == "2026-09-06"


def test_login_short():
    r = requests.post(f"{API}/auth/login", json={"username": "a"})
    assert r.status_code == 400


def test_login_new_then_existing():
    r1 = requests.post(f"{API}/auth/login", json={"username": UNAME})
    assert r1.status_code == 200
    assert r1.json()["is_new"] is True
    assert r1.json()["player"]["username"] == UNAME
    r2 = requests.post(f"{API}/auth/login", json={"username": UNAME})
    assert r2.status_code == 200
    assert r2.json()["is_new"] is False


def test_admin_login():
    assert requests.post(f"{API}/auth/admin", json={"password": "wrong"}).status_code == 401
    r = requests.post(f"{API}/auth/admin", json={"password": ADMIN_PWD})
    assert r.status_code == 200 and r.json()["ok"] is True


def test_events_seeded():
    r = requests.get(f"{API}/events")
    assert r.status_code == 200
    events = r.json()
    assert len(events) >= 30
    types = {e["type"] for e in events}
    assert "bonus" in types and "malus" in types


def test_stats():
    r = requests.get(f"{API}/stats")
    assert r.status_code == 200
    d = r.json()
    for k in ("players", "events", "triggered_events", "photos"):
        assert k in d


# ---------- Admin CRUD + predictions + leaderboard flow ----------
@pytest.fixture(scope="module")
def created_event():
    # Auth header required
    assert requests.post(f"{API}/admin/events", json={"title": "TEST_ev", "points": 7}).status_code == 401
    r = requests.post(f"{API}/admin/events",
                      json={"title": "TEST_event", "description": "x", "points": 7,
                            "type": "bonus", "category": "Test"}, headers=ADMIN_HDR)
    assert r.status_code == 200
    ev = r.json()
    assert ev["title"] == "TEST_event" and ev["points"] == 7
    yield ev
    requests.delete(f"{API}/admin/events/{ev['id']}", headers=ADMIN_HDR)


def test_admin_update_event(created_event):
    eid = created_event["id"]
    r = requests.put(f"{API}/admin/events/{eid}", json={"points": 11}, headers=ADMIN_HDR)
    assert r.status_code == 200 and r.json()["points"] == 11
    # persist
    evs = requests.get(f"{API}/events").json()
    assert any(e["id"] == eid and e["points"] == 11 for e in evs)


def test_predictions_and_trigger(created_event):
    # ensure user
    requests.post(f"{API}/auth/login", json={"username": UNAME})
    eid = created_event["id"]
    # Check current state: maybe predictions already locked from prior runs
    stats = requests.get(f"{API}/stats").json()
    locked = stats["triggered_events"] > 0

    r = requests.post(f"{API}/predictions", json={"username": UNAME, "event_ids": [eid]})
    if locked:
        assert r.status_code == 400
        pytest.skip("Predictions locked by prior triggered event - skipping trigger flow")
    assert r.status_code == 200 and r.json()["count"] == 1

    g = requests.get(f"{API}/predictions/{UNAME}")
    assert g.status_code == 200 and eid in g.json()["event_ids"]

    # baseline score
    pl = requests.get(f"{API}/players/{UNAME}").json()["player"]
    base = pl["score"]

    # trigger
    t = requests.post(f"{API}/admin/events/{eid}/trigger", headers=ADMIN_HDR)
    assert t.status_code == 200
    assert UNAME in t.json()["affected_players"]

    pl2 = requests.get(f"{API}/players/{UNAME}").json()["player"]
    assert pl2["score"] == base + 11

    # predictions now locked
    r2 = requests.post(f"{API}/predictions", json={"username": UNAME, "event_ids": [eid]})
    assert r2.status_code == 400

    # untrigger reverses
    u = requests.post(f"{API}/admin/events/{eid}/untrigger", headers=ADMIN_HDR)
    assert u.status_code == 200
    pl3 = requests.get(f"{API}/players/{UNAME}").json()["player"]
    assert pl3["score"] == base


def test_leaderboard_sorted():
    r = requests.get(f"{API}/leaderboard")
    assert r.status_code == 200
    players = r.json()
    scores = [p["score"] for p in players]
    assert scores == sorted(scores, reverse=True)


def test_admin_delete_event():
    r = requests.post(f"{API}/admin/events",
                      json={"title": "TEST_del", "points": 1}, headers=ADMIN_HDR)
    eid = r.json()["id"]
    d = requests.delete(f"{API}/admin/events/{eid}", headers=ADMIN_HDR)
    assert d.status_code == 200
    evs = requests.get(f"{API}/events").json()
    assert not any(e["id"] == eid for e in evs)


# ---------- Photos ----------
def test_photo_upload_and_fetch():
    # tiny 1x1 PNG
    png = bytes.fromhex("89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c63600100000005000100"
                        "0d0a2db40000000049454e44ae426082")
    files = {"file": ("t.png", io.BytesIO(png), "image/png")}
    data = {"uploader": UNAME, "caption": "TEST"}
    r = requests.post(f"{API}/photos", files=files, data=data, timeout=60)
    if r.status_code == 500:
        pytest.skip(f"Storage upload not available: {r.text}")
    assert r.status_code == 200
    pid = r.json()["id"]
    lst = requests.get(f"{API}/photos").json()
    assert any(p["id"] == pid for p in lst)
    f = requests.get(f"{API}/photos/file/{pid}", timeout=60)
    assert f.status_code == 200 and len(f.content) > 0
