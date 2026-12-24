"""Download the full page of every school and every open programme.

Resumable: each record is appended to a .jsonl file as soon as it arrives, and
records already in the file are skipped on the next run.

  python3 -I scripts/catalog/pull_details.py .catalog
"""
import datetime, json, os, sys, threading, time, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor

OUT = sys.argv[1]
BASE = "https://center.istudyedu.com/api/"
HDR = {"Accept": "application/json", "Origin": "https://www.eduprchina.com",
       "Referer": "https://www.eduprchina.com/", "User-Agent": "Mozilla/5.0"}
lock = threading.Lock()

def get(path):
    for attempt in range(4):
        try:
            req = urllib.request.Request(BASE + path, headers=HDR)
            with urllib.request.urlopen(req, timeout=40) as r:
                return json.loads(r.read().decode("utf-8")).get("data")
        except Exception:
            time.sleep(2 * (attempt + 1))
    return None

def run(name, keys, path_for):
    target = f"{OUT}/{name}.jsonl"
    done = set()
    if os.path.exists(target):
        for line in open(target, encoding="utf-8"):
            try: done.add(json.loads(line)["_key"])
            except Exception: pass
    todo = [k for k in keys if k not in done]
    print(name, "have", len(done), "to fetch", len(todo), flush=True)
    out = open(target, "a", encoding="utf-8")
    count = [0]
    def one(k):
        d = get(path_for(k))
        if isinstance(d, dict) and d:
            d["_key"] = k
            with lock:
                out.write(json.dumps(d, ensure_ascii=False) + "\n")
                count[0] += 1
                if count[0] % 500 == 0:
                    out.flush(); print(name, count[0], "/", len(todo), flush=True)
    with ThreadPoolExecutor(max_workers=4) as ex:
        list(ex.map(one, todo))
    out.close()
    print(name, "done, fetched", count[0], flush=True)

schools = json.load(open(f"{OUT}/schools.json", encoding="utf-8"))
run("school_details", [s["urlname"] for s in schools if s.get("urlname")],
    lambda k: "schools/" + urllib.parse.quote(k, safe="") + "?include=selfFinancedProduct")

today = datetime.date.today()
def is_open(p):
    try: return datetime.datetime.strptime(p["end_at"], "%b %d,%Y").date() >= today
    except Exception: return False
programmes = json.load(open(f"{OUT}/scholarship.json", encoding="utf-8")) + json.load(open(f"{OUT}/selffinanced.json", encoding="utf-8"))
run("programme_details", [p["product_sn"] for p in programmes if is_open(p)],
    lambda k: "products/" + urllib.parse.quote(k, safe="") + "?include=school")
