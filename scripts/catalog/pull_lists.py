import json, sys, time, urllib.request, urllib.parse
from concurrent.futures import ThreadPoolExecutor
OUT = sys.argv[1]
BASE = "https://center.istudyedu.com/api/"
HDR = {"Accept": "application/json", "Origin": "https://www.eduprchina.com", "Referer": "https://www.eduprchina.com/", "User-Agent": "Mozilla/5.0"}
def get(path):
    for attempt in range(4):
        try:
            req = urllib.request.Request(BASE + path, headers=HDR)
            with urllib.request.urlopen(req, timeout=40) as r:
                return json.loads(r.read().decode("utf-8"))
        except Exception as e:
            time.sleep(1.5 * (attempt + 1))
    raise RuntimeError("failed " + path)
def pull(name, path_tpl):
    first = get(path_tpl.format(page=1))
    pages = int(first.get("total_pages") or 1)
    rows = list(first["data"])
    with ThreadPoolExecutor(max_workers=4) as ex:
        for d in ex.map(lambda p: get(path_tpl.format(page=p)), range(2, pages + 1)):
            rows.extend(d["data"])
    seen = {}
    for r in rows:
        seen[r.get("product_sn") or r.get("id")] = r
    rows = list(seen.values())
    json.dump(rows, open(f"{OUT}/{name}.json", "w"), ensure_ascii=False)
    print(name, "total reported:", first.get("total"), "saved:", len(rows), flush=True)
pull("schools", "schools?limit=100&page={page}")
pull("videos", "schoolLiveVideos?limit=100&page={page}")
pull("scholarship", "products?limit=100&page={page}&type=1")
pull("selffinanced", "products?limit=100&page={page}&type=2")
