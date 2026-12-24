"""Draws the neon sign: six playing cards for a tail and one bird in a bow tie, the logo made of painted sheet metal and glass tube.

    python scripts/art/wall/sign.py            # writes sign.json for wall.py, and print/sign.svg to look at

Units are those of the 1380 x 990 sign. A panel is a sheet of painted metal, a tube is a glass tube bent along the same
drawing. `at` is how far a part stands off the wall, so the cards overlap like a hand of cards.
"""
import json, math, os

HERE = os.path.dirname(os.path.abspath(__file__)) + '/'
PX, PY = 800, 598      # where the hand of cards is held
SIZE, TOP = .87, 538   # the finished size, and where that point sits once scaled, clear of the lettering
INK = {'cream': '#ebe0c9', 'night': '#1b1420', 'red': '#c43520', 'teal': '#0b635f', 'amber': '#eba237', 'sage': '#a9c9bb'}
GLOW = {'T': '#7ff5df', 'A': '#ffc37a', 'R': '#ff8068', 'W': '#ffe3bd', 'P': '#ff9ab5'}
panels, tubes = [], []


def put(d, a=0, x=PX, y=PY, k=1.0):
    return {'d': d, 'tf': f'translate({PX + (x - PX) * SIZE:.2f} {TOP + (y - PY) * SIZE:.2f}) rotate({a}) scale({k * SIZE:.3f})'}


def box(w, y0, y1, r):
    h = w / 2
    return f'M{-h + r} {y0}H{h - r}Q{h} {y0} {h} {y0 + r}V{y1 - r}Q{h} {y1} {h - r} {y1}H{-h + r}Q{-h} {y1} {-h} {y1 - r}V{y0 + r}Q{-h} {y0} {-h + r} {y0}Z'


SUIT = {
    'spade': 'M0-62C14-34 58-14 58 20C58 48 22 54 9 32C10 48 16 58 26 66H-26C-16 58-10 48-9 32C-22 54-58 48-58 20C-58-14-14-34 0-62Z',
    'heart': 'M0 62C-16 32-62 8-62-24C-62-60-14-66 0-32C14-66 62-60 62-24C62 8 16 32 0 62Z',
    'diamond': 'M0-68L48 0L0 68L-48 0Z',
    'club': 'M0-64C34-64 42-26 20-8C48-20 68 4 58 28C48 50 18 46 8 28C10 46 16 58 26 66H-26C-16 58-10 46-8 28C-18 46-48 50-58 28C-68 4-48-20-20-8C-42-26-34-64 0-64Z',
}
for i, suit in enumerate(['diamond', 'spade', 'heart', 'club', 'diamond', 'spade']):
    a = -75 + i * 30
    red = suit in ('heart', 'diamond')
    at = .05 + i * .045
    panels.append({**put(box(222, -545, -150, 24), a), 'ink': 'cream', 'at': at})
    panels.append({**put(SUIT[suit], a, PX + 432 * math.sin(math.radians(a)), PY - 432 * math.cos(math.radians(a)), 1.12), 'ink': 'red' if red else 'night', 'at': at + .008})
    tubes.append({**put(box(202, -535, -160, 18), a), 'g': 'R' if red else 'T', 'w': 7, 'at': at + .014})

BIRD = 'M-150 26C-176-60-128-126-62-186C-22-222-14-262-28-306C-48-372-6-432 52-426C96-422 120-394 122-358L196-330L122-306C112-268 98-244 92-206C84-150 134-104 144-40C150-8 146 12 140 26Z'
panels.append({**put(BIRD), 'ink': 'teal', 'at': .330})
tubes.append({**put(BIRD), 'g': 'T', 'w': 9, 'at': .352})
panels.append({**put('M118-360L204-330L118-302Z'), 'ink': 'amber', 'at': .345})
tubes.append({**put('M122-352L190-330L122-310'), 'g': 'A', 'w': 7, 'at': .380})
panels.append({**put('M18-364C40-398 88-398 108-362C88-338 38-338 18-364Z'), 'ink': 'cream', 'at': .345})
panels.append({**put('M44-366A24 24 0 1 0 92-366A24 24 0 1 0 44-366Z'), 'ink': 'night', 'at': .353})
panels.append({**put('M10-366C36-412 92-410 116-364Z'), 'ink': 'night', 'at': .361})
tubes.append({**put('M16-366C44-374 84-374 110-364'), 'g': 'W', 'w': 6, 'at': .380})
for a, r in ((-34, 104), (-6, 116), (22, 104)):  # crest
    x, y = PX + 46, PY - 420
    tubes.append({**put(f'M0 0V{-r + 34}', a, x, y), 'g': 'T', 'w': 6, 'at': .372})
    panels.append({**put(f'M0 {-r - 34}L22 {-r}L0 {-r + 34}L-22 {-r}Z', a, x, y), 'ink': 'amber', 'at': .350})
    tubes.append({**put(f'M0 {-r - 34}L22 {-r}L0 {-r + 34}L-22 {-r}Z', a, x, y), 'g': 'A', 'w': 5, 'at': .375})
TIE = 'M0-14L-74-52V52L0 14L74 52V-52Z'
panels.append({**put(TIE, -8, PX + 40, PY - 176), 'ink': 'red', 'at': .372})
tubes.append({**put(TIE, -8, PX + 40, PY - 176), 'g': 'R', 'w': 7, 'at': .400})
for k in (0, 1, 2):  # wing
    tubes.append({**put(f'M{-104 + k * 14} {-62 + k * 30}C{-60 + k * 10} {-30 + k * 26} {0 + k * 6} {-28 + k * 24} {50 - k * 10} {-58 + k * 30}'), 'g': 'W', 'w': 6, 'at': .360})

words = json.load(open(HERE + 'letters.json'))
os.makedirs(HERE + 'print', exist_ok=True)
json.dump({'panels': panels, 'tubes': tubes, 'words': words}, open(HERE + 'sign.json', 'w'), separators=(',', ':'))
with open(HERE + 'print/sign.svg', 'w') as f:
    f.write('<svg xmlns="http://www.w3.org/2000/svg" viewBox="140 0 1380 1040"><rect x="140" width="1380" height="1040" fill="#14101a"/>')
    parts = [(p['at'], f'<path d="{p["d"]}" transform="{p["tf"]}" fill="{INK[p["ink"]]}"/>') for p in panels]
    parts += [(t['at'], f'<path d="{t["d"]}" transform="{t["tf"]}" fill="none" stroke="{GLOW[t["g"]]}" stroke-width="{t["w"]}" stroke-linejoin="round" stroke-linecap="round"/>') for t in tubes]
    f.write(''.join(s for _, s in sorted(parts, key=lambda x: x[0])))
    f.write(''.join(f'<path d="{w["d"]}" transform="translate({w["x"]} {w["y"]}) scale({w["s"]})" fill="none" stroke="{GLOW.get(w["g"], "#fff")}" stroke-width="{w["w"] / w["s"]}"/>' for w in words) + '</svg>')
