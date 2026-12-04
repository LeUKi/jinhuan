# 「斗」素材处理：去绿底 / 黑底提亮、裁切、缩放、转 webp。原图不动，输出到 public/assets/dou/
import os, sys, json
from PIL import Image, ImageFilter
SRC = sys.argv[1]; OUT = sys.argv[2]
os.makedirs(OUT, exist_ok=True)

def key_green(im):
    im = im.convert('RGBA')
    px = im.load(); w, h = im.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            m = max(r, b)
            gr = g - m
            if gr > 30 and g > 90:
                al = max(0, min(255, int(255 * (1 - (gr - 30) / 70))))
                if al < 255:
                    g2 = min(g, m + 10)  # 去绿边
                    px[x, y] = (r, g2, b, min(a, al))
    return im

def key_green_fast(im):
    # 用通道运算加速：alpha = 1 - clamp((g - max(r,b) - 30) / 70)
    im = im.convert('RGBA')
    r, g, b, a = im.split()
    import PIL.ImageChops as C
    m = C.lighter(r, b)
    diff = C.subtract(g, m)                      # g - max(r,b)，下限 0
    alpha = diff.point(lambda v: 255 if v <= 30 else max(0, int(255 * (1 - (v - 30) / 70))))
    # 只在偏绿的地方压绿：g' = min(g, max(r,b) + 10)
    g2 = C.darker(g, m.point(lambda v: min(255, v + 10)))
    gmask = diff.point(lambda v: 255 if v > 18 else 0)
    g = Image.composite(g2, g, gmask)
    alpha = C.darker(alpha, a)
    alpha = alpha.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.6))
    return Image.merge('RGBA', (r, g, b, alpha))

def trim(im, pad=6):
    bb = im.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox()
    if not bb: return im
    l, t, r, b = bb
    return im.crop((max(0, l - pad), max(0, t - pad), min(im.width, r + pad), min(im.height, b + pad)))

def save(im, rel, q=84):
    p = os.path.join(OUT, rel); os.makedirs(os.path.dirname(p), exist_ok=True)
    im.save(p, 'WEBP', quality=q, method=6)
    return os.path.getsize(p)

def fit_h(im, h): return im.resize((max(1, round(im.width * h / im.height)), h), Image.LANCZOS)
def fit_w(im, w): return im.resize((w, max(1, round(im.height * w / im.width))), Image.LANCZOS)

report = {}
# 角色：立绘（战斗精灵 + 选人）、大招特写、头像
cdir = os.path.join(SRC, 'char')
for f in sorted(os.listdir(cdir)):
    if not f.endswith('.png'): continue
    name, kind = f[:-4].rsplit('_', 1)
    im = key_green_fast(Image.open(os.path.join(cdir, f)))
    if kind == 'full':
        # 保留脚底到底边的距离，便于对齐锚点：只裁左右和上方
        t = trim(im)
        im2 = fit_h(t, 640)
    elif kind == 'ult':
        im2 = fit_w(trim(im), 960)
    else:
        im2 = fit_w(trim(im), 256)
    report[f'char/{name}_{kind}.webp'] = save(im2, f'char/{name}_{kind}.webp')

# 场景：16:9 铺满 1152×648
sdir = os.path.join(SRC, 'scene')
for f in sorted(os.listdir(sdir)):
    if not f.endswith('.png'): continue
    im = Image.open(os.path.join(sdir, f)).convert('RGB')
    W, H = 1152, 648
    s = max(W / im.width, H / im.height)
    im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    l, t = (im.width - W) // 2, (im.height - H) // 2
    im = im.crop((l, t, l + W, t + H))
    report[f'scene/{f.replace("_full.png", ".webp")}'] = save(im, f'scene/{f.replace("_full.png", ".webp")}', 80)

# 特效：黑底序列帧 → 提亮黑点后等宽切帧，重新排成正方格（每格 192），横向一条
frames = json.load(open(os.path.join(SRC, 'fx-generation-records.json'), encoding='utf8'))
nmap = {x['id']: x['observedFrames'] for x in frames['assets']}
fdir = os.path.join(SRC, 'fx')
CELL = 192
for f in sorted(os.listdir(fdir)):
    if not f.endswith('.png'): continue
    fid = f[:-4]; n = nmap.get(fid, 8)
    im = Image.open(os.path.join(fdir, f)).convert('RGB')
    im = im.point(lambda v: 0 if v < 10 else int((v - 10) * 255 / 245))
    W, H = im.size
    cw = W / n
    # 内容的上下范围（全条统一），取正方形区域
    bb = im.convert('L').point(lambda v: 255 if v > 20 else 0).getbbox() or (0, 0, W, H)
    cy = (bb[1] + bb[3]) / 2
    side = max(cw, bb[3] - bb[1])
    out = Image.new('RGB', (CELL * n, CELL))
    for i in range(n):
        cx = (i + 0.5) * cw
        box = (round(cx - side / 2), round(cy - side / 2), round(cx + side / 2), round(cy + side / 2))
        cell = Image.new('RGB', (round(side), round(side)))
        crop = im.crop((max(0, box[0]), max(0, box[1]), min(W, box[2]), min(H, box[3])))
        # 只保留本格范围内的内容，相邻格的溢出抹掉
        mask = Image.new('L', crop.size, 0)
        from PIL import ImageDraw
        d = ImageDraw.Draw(mask)
        lx = round(cx - cw / 2) - max(0, box[0]); rx = round(cx + cw / 2) - max(0, box[0])
        d.rectangle((lx, 0, rx, crop.height), fill=255)
        crop = Image.composite(crop, Image.new('RGB', crop.size), mask.filter(ImageFilter.GaussianBlur(3)))
        cell.paste(crop, (max(0, -box[0]) if box[0] < 0 else 0, max(0, -box[1]) if box[1] < 0 else 0))
        out.paste(cell.resize((CELL, CELL), Image.LANCZOS), (i * CELL, 0))
    report[f'fx/{fid}.webp'] = save(out, f'fx/{fid}.webp', 82)

# 武器 / 装扮 / UI：去绿底、裁切
for sub, w in (('weapon', 320), ('outfit', 200), ('ui', 0)):
    d = os.path.join(SRC, sub)
    for f in sorted(os.listdir(d)):
        if not f.endswith('.png'): continue
        if sub == 'outfit' and not f.endswith('_front.png'): continue
        im = trim(key_green_fast(Image.open(os.path.join(d, f))))
        ww = w or {'scroll': 900, 'vs': 384, 'win': 640, 'lose': 640, 'seal': 160}.get(f[:-4], 360)
        im = fit_w(im, min(ww, im.width))
        rel = f'{sub}/{f[:-4].replace("_front", "")}.webp'
        report[rel] = save(im, rel)

tot = sum(report.values())
print(len(report), 'files', round(tot / 1048576, 1), 'MB')
for k in sorted(report): print(k, report[k] // 1024, 'KB')
