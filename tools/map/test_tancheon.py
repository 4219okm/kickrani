#!/usr/bin/env python3
"""tancheon.py 의 순수 계산(이름 허용 목록, 물길에 내리기, 다리 합치기, 흔들림) 단위 시험. 지도 파일 없이 돈다.
    python3 -I tools/map/test_tancheon.py"""
import os, sys, importlib.util, unittest
sys.dont_write_bytecode = True
spec = importlib.util.spec_from_file_location('tancheon', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'tancheon.py'))
T = importlib.util.module_from_spec(spec); spec.loader.exec_module(T)

class Names(unittest.TestCase):
    def test_public_bridges_pass(self):
        for n in ('백현교', '사송교', '이매교'): self.assertEqual(T.public_name(n, 'bridge'), n)
    def test_bridge_note_in_brackets_dropped(self):
        self.assertEqual(T.public_name('수내교 (임시교량-분당방면)', 'bridge'), '수내교')
        self.assertEqual(T.public_name('수내교(기존교량-서울방면)', 'bridge'), '수내교')
    def test_streams_and_parks(self):
        self.assertEqual(T.public_name('탄천', 'stream'), '탄천'); self.assertEqual(T.public_name('운중천', 'stream'), '운중천')
        self.assertEqual(T.public_name('마루공원', 'park'), '마루공원')
    def test_known_brands_rejected(self):
        for kind in ('bridge', 'stream', 'park'):
            self.assertEqual(T.public_name('코오롱스포렉스', kind), '')
            self.assertEqual(T.public_name('동부코오롱아파트 놀이터', kind), '')
    def test_other_names_rejected(self):
        for n, k in (('탄천자전거길', 'bridge'), ('ABC교', 'bridge'), ('백현교', 'park'), ('탄천종합운동장', 'park'), ('보물섬어린이공원', 'park'),
                     ('래미안아파트', 'park'), ('', 'bridge'), (None, 'stream'), ('운중천', 'shop')):
            self.assertEqual(T.public_name(n, k), '', n)

class Flatten(unittest.TestCase):
    S = [(0, 0), (0, 100), (0, 200)]   # a stream flowing north
    def test_project_along_and_aside(self):
        c = T.cumlen(self.S); s, off = T.project(self.S, c, (30, 150))
        self.assertAlmostEqual(s, 150); self.assertAlmostEqual(off, 30)      # east = right of the flow = +
        s, off = T.project(self.S, c, (-12, 40)); self.assertAlmostEqual(s, 40); self.assertAlmostEqual(off, -12)
    def test_project_bend(self):
        S = [(0, 0), (0, 100), (100, 100)]; c = T.cumlen(S); s, off = T.project(S, c, (50, 90))
        self.assertAlmostEqual(s, 150); self.assertAlmostEqual(off, 10)      # after the bend to the east, south of it is the right
    def test_crossings(self):
        self.assertEqual(len(T.crossings(self.S, [(-50, 120), (50, 120)])), 1)
        self.assertEqual(len(T.crossings(self.S, [(10, 0), (10, 200)])), 0)
    def test_merge_bridge_parts(self):
        raw = [(1000, 'road', 'secondary', '수내교 (임시교량-분당방면)'), (1030, 'road', 'secondary', '수내교(공사중-분당방면)'), (1048, 'foot', 'footway', ''),
               (2000, 'foot', 'footway', ''), (2008, 'road', 'tertiary', '이매교'), (2600, 'foot', 'cycleway', '탄천자전거길')]
        b = T.merge_bridges(raw)
        self.assertEqual([x['name'] for x in b], ['수내교', '이매교', ''])
        self.assertEqual([x['kind'] for x in b], ['road', 'road', 'foot'])
        self.assertTrue(b[0]['d0'] < 1000 < 1048 < b[0]['d1'])
    def test_wobble(self):
        w = T.wobble([(s, 40) for s in range(0, 1000, 10)], 1000)
        self.assertEqual(len(w), 51); self.assertTrue(all(abs(x) < 1e-9 for x in w))
        w = T.wobble([(s, 40 if s < 500 else 80) for s in range(0, 1000, 10)], 1000)
        self.assertTrue(w[0] < 0 < w[-1]); self.assertTrue(all(abs(x) <= 2.6 for x in w))
        self.assertEqual(T.wobble([], 100), [0.0] * 6)

if __name__ == '__main__': unittest.main()
