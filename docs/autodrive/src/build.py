# 연구 노트 한 장(docs/autodrive/index.html)을 조립한다: page.html 틀에 data.json, demo.js, charts.js를 넣어 파일 하나로 만든다.
# 사용: python3 docs/autodrive/src/build.py            (data.json이 미완성본이면 멈춘다)
#       python3 docs/autodrive/src/build.py --preview  (미완성본이라도 만들어 본다. 결과 파일 이름은 preview.html)
import json, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.dirname(HERE)
def read(*p): return open(os.path.join(*p), encoding='utf-8').read()
data = json.loads(read(OUT, 'data.json')); preview = '--preview' in sys.argv
if data.get('preview') and not preview: sys.exit('data.json은 미완성본입니다(마지막 버전의 측정 네 가지가 다 있어야 합니다). 그래도 보려면 --preview')
page = read(HERE, 'page.html')
parts = [('<!--DATA-->', 'window.DATA = ' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';'),
         ('<!--DEMO-->', read(HERE, 'demo.js')), ('<!--CHARTS-->', read(HERE, 'charts.js'))]
for mark, body in parts:
    if page.count(mark) != 1: sys.exit('page.html에 %s 자리가 하나 있어야 합니다' % mark)
    # 스크립트 안의 "</script"가 HTML을 끊지 않게 한다
    page = page.replace(mark, '<script>\n' + re.sub(r'</(script)', r'<\\/\1', body, flags=re.I) + '\n</script>')
name = 'preview.html' if data.get('preview') else 'index.html'
open(os.path.join(OUT, name), 'w', encoding='utf-8').write(page)
print('wrote %s (%d bytes)' % (name, len(page.encode('utf-8'))))
