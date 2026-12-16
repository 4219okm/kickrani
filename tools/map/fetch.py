#!/usr/bin/env python3
"""판교 일대 OpenStreetMap 원본을 0.01도 조각으로 받아 tools/map/cache/ 에 둔다 (저장소에는 올리지 않는다).
OSM 공식 API 의 map 호출을 쓴다. 조각 하나에 몇 초, 이미 받은 조각은 건너뛴다.
데이터 © OpenStreetMap contributors, ODbL 1.0."""
import os, urllib.request, time
HERE = os.path.dirname(os.path.abspath(__file__)); C = os.path.join(HERE, 'cache'); os.makedirs(C, exist_ok=True)
LON = [127.085 + i * .01 for i in range(4)]; LAT = [37.380 + i * .01 for i in range(4)]
for lo in LON:
    for la in LAT:
        f = os.path.join(C, '%.3f_%.3f.osm' % (lo, la))
        if os.path.exists(f) and os.path.getsize(f) > 1000: continue
        url = 'https://api.openstreetmap.org/api/0.6/map?bbox=%.3f,%.3f,%.3f,%.3f' % (lo, la, lo + .01, la + .01)
        print(url)
        req = urllib.request.Request(url, headers={'User-Agent': 'kickrani-map-build/1.0'})
        open(f, 'wb').write(urllib.request.urlopen(req, timeout=120).read()); time.sleep(1)
