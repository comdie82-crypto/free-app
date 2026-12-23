"""장면 그림을 3배로 키워 front/assets/scenarios/hd/<사건>.webp로 저장한다.
글자를 새로 써 넣을 자리의 읽을 수 없는 낙서는 지운다 (진짜 글자는 scene-detail.mjs가 SVG로 얹는다).
쓰는 법: 프로젝트 폴더에서 python back/scripts/scene-hd.py [사건 id ...]   (Pillow 필요)"""
import json, os, sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

K = 3
ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'front/assets/scenarios/hd'
DARK, LIGHT = ImageFilter.MinFilter, ImageFilter.MaxFilter  # 어두운 판 위 밝은 선 / 밝은 종이 위 어두운 선
# 사건 id: [(지울 자리, 방식, 크기, 남길 네모)]
ERASE = {
    'cafe-after-hours': [([(677, 186), (837, 181), (837, 286), (677, 286)], DARK, 7, [(793, 238, 832, 284)])],
    'hotel-lobby': [([(293, 379), (333, 368), (354, 380), (317, 391)], LIGHT, 5, []),
                    ([(341, 367), (375, 367), (398, 377), (366, 379)], LIGHT, 5, [])],
    'old-bookshop': [([(256, 494), (281, 475), (345, 482), (318, 498)], LIGHT, 5, [])],
}

def build(sid, image):
    im = Image.open(ROOT / 'front' / image).convert('RGB')
    for poly, flt, size, holes in ERASE.get(sid, []):
        mask = Image.new('L', im.size, 0)
        d = ImageDraw.Draw(mask)
        d.polygon(poly, fill=255)
        for h in holes:
            d.rectangle(h, fill=0)
        clean = im.filter(flt(size)).filter(ImageFilter.GaussianBlur(2.2))
        im = Image.composite(clean, im, mask.filter(ImageFilter.GaussianBlur(1)))
    big = im.resize((im.width * K, im.height * K), Image.LANCZOS)
    big = big.filter(ImageFilter.UnsharpMask(radius=3.2, percent=60, threshold=2))
    path = OUT / f'{sid}.webp'
    big.save(path, quality=84, method=5)
    return f'{sid} {big.size} {path.stat().st_size // 1024}KB'

if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    jobs = []
    for f in sorted((ROOT / 'back/scenarios').glob('*.json')):
        s = json.loads(f.read_text('utf8'))
        if s.get('detail') and (len(sys.argv) < 2 or s['id'] in sys.argv[1:]):
            jobs.append((s['id'], s['image']))
    with ProcessPoolExecutor(min(4, os.cpu_count() or 1)) as pool:
        for line in pool.map(build, *zip(*jobs)):
            print(line)
