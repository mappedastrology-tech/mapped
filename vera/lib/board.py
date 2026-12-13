"""Vera's storyboard renderer.

python3 lib/board.py board.json out.mp4 [--clips DIR] [--preview t1,t2,...]

board.json:
{
  "scenes": [
    {"dur": 3.0,
     "bg":   {"kind": "clip", "clip": "jupiter-in-space", "darken": 0.5}
             | {"kind": "stars"} | {"kind": "galaxy"} | {"kind": "numbers"}
             | {"kind": "constellation", "sign": "leo", "clip": "deep-space-pullback"}
             | {"kind": "glyphs", "signs": ["leo", "taurus"]},
     "text": {"style": "title", "text": "the 4 signs that / feel jupiter / *retrograde* / the most."}
             | {"style": "screen", "big": "...", "small": "...", "y": 370}
             | {"style": "list", "head": "...", "items": [["aries", "fun, dating and making things."]]}
             | {"style": "label", "big": "leo", "y": 230}   (a sign name above a screen)
    }
  ]
}
A clip keeps playing across back-to-back scenes that use the same clip; it is slowed down to fit
if the scenes run longer than the clip. Scenes crossfade for 0.3s. Video is 1080x1920, 30fps,
with a silent audio track, or with a music bed when the board has
"music": {"track": "<id from music/tracks.json>", "start": 0} (or --music <id>).
"""
import os, sys, json, math, subprocess
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'lib'))
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from vidkit import W, H, sky, outl, screen, darken, ease, F, TT5, TT7, GOLD
from titles2 import FR, CREAM, BUTTER, text_layer, star
import galaxy
from realsky import realconst, STARS
try:
    from nums import numbers_layer
except Exception:
    numbers_layer = None

FPS = 30
GLYPH = {'aries': '♈', 'taurus': '♉', 'gemini': '♊', 'cancer': '♋', 'leo': '♌', 'virgo': '♍',
         'libra': '♎', 'scorpio': '♏', 'sagittarius': '♐', 'capricorn': '♑', 'aquarius': '♒', 'pisces': '♓'}
DJ = os.path.join(ROOT, 'fonts', 'DejaVuSans.ttf')
_clips = {}


def load_clip(path):
    if path in _clips:
        return _clips[path]
    while len(_clips) >= 2:  # keep memory low: only the two most recent clips stay decoded
        _clips.pop(next(iter(_clips)))
    pr = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height,r_frame_rate',
                         '-of', 'csv=p=0', path], capture_output=True, text=True)
    w, h, r = pr.stdout.strip().split(',')[:3]
    w, h = int(w), int(h); num, den = r.split('/'); fps = float(num) / float(den)
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True).stdout
    arr = np.frombuffer(raw, np.uint8).reshape(-1, h, w, 3)
    _clips[path] = (arr, fps)
    return _clips[path]


def clip_frame(path, t, zoom=1.0):
    arr, fps = load_clip(path)
    i = max(0, min(len(arr) - 1, int(t * fps + 1e-6)))
    fr = Image.fromarray(arr[i])
    sc = max(W / fr.width, H / fr.height) * zoom
    im = fr.resize((int(fr.width * sc), int(fr.height * sc)), Image.LANCZOS)
    x = (im.width - W) // 2; y = (im.height - H) // 2
    return im.crop((x, y, x + W, y + H)).convert('RGBA')


def title_layer(text):
    parts = [p.strip() for p in text.split(' / ') if p.strip()]
    fb = FR(100, 420, 100, False, 144); fi = FR(100, 380, 100, True, 144)
    n = len(parts); y0 = 780 - n * 56
    rows = []
    for k, p in enumerate(parts):
        it = p.startswith('*') and p.rstrip('.').endswith('*')
        rows.append((p.replace('*', ''), fi if it else fb, BUTTER if it else CREAM, y0 + k * 112))
    # shrink lines that are too wide
    L = text_layer(rows)
    d = ImageDraw.Draw(L)
    star(d, 200, y0 + 68, 20, BUTTER); star(d, 880, y0 + n * 112 - 10, 14, BUTTER); star(d, 860, y0 + 20, 10, CREAM)
    out = Image.new('RGBA', (W, H), (0, 0, 0, 0)); sh = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    sh.putalpha(L.split()[3].point(lambda v: v * 150 // 255).filter(ImageFilter.GaussianBlur(9)))
    out.alpha_composite(sh, (0, 5)); out.alpha_composite(L)
    return out


_tcache = {}


def glyph_row(im, signs, lt):
    f = ImageFont.truetype(DJ, 150 if len(signs) <= 4 else 96)
    n = len(signs); gap = min(240, 900 // max(1, n))
    for j, s in enumerate(signs):
        a = ease((lt - 0.4 - j * 0.3) / 0.4)
        if a <= 0:
            continue
        cx = W / 2 + (j - (n - 1) / 2) * gap
        L = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(L)
        ch = GLYPH[s]; w = d.textlength(ch, font=f); d.text((cx - w / 2, 1080), ch, font=f, fill=GOLD + (int(255 * a),))
        im.alpha_composite(L.filter(ImageFilter.GaussianBlur(10))); im.alpha_composite(L)
        fl = F(TT7, 40 if n <= 4 else 30); d2 = ImageDraw.Draw(im); w2 = d2.textlength(s, font=fl)
        d2.text((cx - w2 / 2, 1290), s, font=fl, fill=(255, 255, 255, int(255 * a)), stroke_width=4, stroke_fill=(0, 0, 0, int(255 * a)))


def list_layer(im, head, items, a, y0=520):
    outl(im, head, 56, 300, a)
    fb = F(TT7, 44); fr = F(TT5, 44)
    L = Image.new('RGBA', im.size, (0, 0, 0, 0)); d = ImageDraw.Draw(L); y = y0
    step = 82 if len(items) <= 9 else 66
    for k, txt in items:
        d.text((110, y), k + ':', font=fb, fill=(255, 255, 255, 255), stroke_width=4, stroke_fill=(0, 0, 0, 255))
        w = d.textlength(k + ': ', font=fb)
        d.text((110 + w, y), txt, font=fr, fill=(255, 255, 255, 255), stroke_width=4, stroke_fill=(0, 0, 0, 255))
        y += step
    if a < 1:
        L.putalpha(L.split()[3].point(lambda v: int(v * a)))
    im.alpha_composite(L)


class Board:
    def __init__(self, board, clipdir):
        self.sc = board['scenes']; self.clipdir = clipdir
        t = 0; self.starts = []
        for s in self.sc:
            self.starts.append(t); t += float(s['dur'])
        self.dur = t
        # clip timing: runs of consecutive scenes using the same clip share one clock
        self.cliprun = {}
        i = 0
        while i < len(self.sc):
            b = self.sc[i].get('bg', {})
            c = b.get('clip') if b.get('kind') in ('clip',) else None
            if not c:
                i += 1; continue
            j = i
            while j + 1 < len(self.sc) and self.sc[j + 1].get('bg', {}).get('kind') == 'clip' and self.sc[j + 1]['bg'].get('clip') == c:
                j += 1
            a = self.starts[i]; z = self.starts[j] + float(self.sc[j]['dur'])
            path = self.clip_path(c); arr, fps = load_clip(path); clen = len(arr) / fps
            frm = float(b.get('from', 0))
            speed = min(1.0, max(0.2, (clen - frm) / max(0.1, z - a)))
            for k in range(i, j + 1):
                self.cliprun[k] = (path, a, frm, speed)
            i = j + 1

    def clip_path(self, cid):
        for ext in ('.mp4', '.mov'):
            p = os.path.join(self.clipdir, cid + ext)
            if os.path.exists(p):
                return p
        raise FileNotFoundError('clip not in library: ' + cid)

    def bg(self, k, t):
        s = self.sc[k]; b = s.get('bg', {'kind': 'stars'}); lt = t - self.starts[k]; kind = b.get('kind', 'stars')
        if kind == 'clip':
            path, a, frm, speed = self.cliprun[k]
            im = clip_frame(path, frm + (t - a) * speed, 1.0 if self.sc[k].get('cut') else 1.0 + 0.01 * (t - a))
        elif kind == 'galaxy':
            im = galaxy.render(t, 30).convert('RGBA')
        elif kind == 'numbers':
            im = galaxy.render(t, 30).convert('RGBA')
            if numbers_layer:
                im.alpha_composite(numbers_layer(t))
        elif kind == 'constellation':
            if b.get('clip'):
                im = clip_frame(self.clip_path(b['clip']), 0, 1.25 - 0.1 * ease(lt / max(1, s['dur'])))
                im = Image.blend(im, Image.new('RGBA', (W, H), (0, 0, 0, 255)), 0.45)
            else:
                im = sky(t)
            realconst(im, b['sign'], lt, zoom=1.06 - 0.06 * ease(lt / max(1, s['dur'])))
        elif kind == 'glyphs':
            im = sky(t); glyph_row(im, b['signs'], lt)
        else:
            im = sky(t)
        if b.get('darken'):
            im = Image.blend(im, Image.new('RGBA', (W, H), (0, 0, 0, 255)), float(b['darken']))
        return im

    def text(self, k, im, t):
        s = self.sc[k]; tx = s.get('text'); lt = t - self.starts[k]; d = float(s['dur'])
        if not tx:
            return im
        a = ease(lt / 0.35) * (ease((d - lt) / 0.25) if k == len(self.sc) - 1 else 1)
        st = tx.get('style', 'screen')
        if st == 'title':
            key = tx['text']
            if key not in _tcache:
                _tcache[key] = title_layer(key)
            L = _tcache[key]
            if a < 1:
                L = L.copy(); L.putalpha(L.split()[3].point(lambda v: int(v * a)))
            im.alpha_composite(L)
        elif st == 'list':
            L = Image.new('RGBA', (W, H), (0, 0, 0, int(110 * a))); im.alpha_composite(L)
            list_layer(im, tx.get('head', ''), tx.get('items', []), a)
        else:
            y = int(tx.get('y', 520))
            if tx.get('label'):
                outl(im, tx['label'], 96, 230, a); y = int(tx.get('y', 370))
            screen(im, tx.get('big', ''), tx.get('small', ''), y, ease((lt - (0.3 if tx.get('label') else 0)) / 0.35))
        return im

    def frame(self, t):
        k = max(i for i, s0 in enumerate(self.starts) if s0 <= t + 1e-9)
        im = self.text(k, self.bg(k, t), t)
        end = self.starts[k] + float(self.sc[k]['dur'])
        if k + 1 < len(self.sc) and t > end - 0.3 and not self.sc[k].get('cut'):
            nxt = self.text(k + 1, self.bg(k + 1, end), end)
            im = Image.blend(im, nxt, ease((t - end + 0.3) / 0.3))
        return im


def main():
    import argparse
    ap = argparse.ArgumentParser(); ap.add_argument('board'); ap.add_argument('out')
    ap.add_argument('--clips', default=os.path.join(ROOT, 'clips')); ap.add_argument('--preview', default='')
    ap.add_argument('--music', default='')
    a = ap.parse_args()
    B = Board(json.load(open(a.board)), a.clips)
    if a.preview:
        ts = [float(x) for x in a.preview.split(',')]
        o = Image.new('RGB', (len(ts) * 270 + 10, 490), (240, 236, 228))
        for i, t in enumerate(ts):
            o.paste(B.frame(t).convert('RGB').resize((260, 462)), (10 + i * 270, 14))
        o.save(a.out, quality=88); print('preview', a.out); return
    raw = a.out + '.raw.mp4'
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                          '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo', '-shortest', '-c:v', 'libx264', '-pix_fmt', 'yuv420p',
                          '-crf', '20', '-preset', 'veryfast', '-c:a', 'aac', raw], stdin=subprocess.PIPE)
    for i in range(int(B.dur * FPS)):
        p.stdin.write(B.frame(i / FPS).convert('RGB').tobytes())
    p.stdin.close(); p.wait()
    bm = json.load(open(a.board)).get('music') or {}
    if a.music: bm = dict(bm, track=a.music)
    if bm.get('track'):
        tid = bm['track']; mf = tid if os.path.exists(tid) else os.path.join(ROOT, 'music', tid + ('' if tid.endswith('.mp3') else '.mp3'))
        dur = B.dur; vol = float(bm.get('vol', 1.0)); st = float(bm.get('start', 0)); fo = max(0.5, dur - 2.0)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', raw, '-ss', str(st), '-stream_loop', '-1', '-i', mf,
                        '-map', '0:v', '-map', '1:a', '-t', str(round(dur, 2)),
                        '-af', f'loudnorm=I=-17:TP=-1.5:LRA=11,volume={vol},afade=t=in:st=0:d=1.2,afade=t=out:st={fo:.2f}:d=2',
                        '-c:v', 'libx264', '-crf', '26', '-preset', 'veryfast', '-c:a', 'aac', '-b:a', '160k', '-ar', '44100',
                        '-movflags', '+faststart', a.out], check=True)
        print('music', os.path.basename(mf))
    else:
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', raw, '-c:v', 'libx264', '-crf', '26', '-preset', 'veryfast', '-c:a', 'copy',
                        '-movflags', '+faststart', a.out], check=True)
    os.remove(raw); print('done', a.out, round(B.dur, 1), 's')


if __name__ == '__main__':
    main()
