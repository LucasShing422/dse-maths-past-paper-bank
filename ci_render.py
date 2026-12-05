#!/usr/bin/env python3
"""GitHub Actions build step.

Downloads the 35 DSE Maths topic booklets (hosted as application/pdf by dse247)
plus the 2024/2025 papers (dse.life mirror), and renders every page to JPEG so the
site can display question scans inline without any download.
"""
import io, json, os, sys, urllib.parse, urllib.request
import fitz
from PIL import Image

SITE = os.path.dirname(os.path.abspath(__file__))
MANIFEST = json.load(open(os.path.join(SITE, 'ci_manifest.json')))
TMP = os.path.join(SITE, '.ci_tmp')
MAXW, QUAL = 1300, 70


def enc(url):
    s = urllib.parse.urlsplit(url)
    return s.scheme + '://' + s.netloc + urllib.parse.quote(s.path, safe='/%')


def fetch(url, dest):
    req = urllib.request.Request(enc(url), headers={'User-Agent': 'Mozilla/5.0'})
    with urllib.request.urlopen(req, timeout=300) as r:
        data = r.read()
    with open(dest, 'wb') as f:
        f.write(data)
    return dest


def render(pdf, outdir, prefix):
    os.makedirs(outdir, exist_ok=True)
    doc = fitz.open(pdf)
    for i in range(doc.page_count):
        best = None
        for im in doc[i].get_images(full=True):
            try:
                d = doc.extract_image(im[0])
                im2 = Image.open(io.BytesIO(d['image']))
                if best is None or im2.width * im2.height > best.width * best.height:
                    best = im2
            except Exception:
                pass
        if best is None:
            pix = doc[i].get_pixmap(dpi=200)
            best = Image.open(io.BytesIO(pix.tobytes('png')))
        im = best.convert('RGB')
        if im.width > MAXW:
            im = im.resize((MAXW, max(1, int(im.height * MAXW / im.width))), Image.LANCZOS)
        im.save(os.path.join(outdir, '%s-%02d.jpg' % (prefix, i + 1)), 'JPEG',
                quality=QUAL, optimize=True, progressive=True)
    doc.close()


def main():
    os.makedirs(TMP, exist_ok=True)
    for key, url in MANIFEST['topics'].items():
        outdir = os.path.join(SITE, 'assets', 'pages', key)
        if os.path.isdir(outdir) and len([f for f in os.listdir(outdir) if f.endswith('.jpg')]) > 0:
            print('skip', key, flush=True)
            continue
        pdf = fetch(url, os.path.join(TMP, key + '.pdf'))
        render(pdf, outdir, '')
        print('rendered', key, flush=True)
        os.remove(pdf)
    for key, url in MANIFEST['years'].items():
        year, kind = key.split('_')
        outdir = os.path.join(SITE, 'assets', 'years', year)
        if os.path.isdir(outdir) and len([f for f in os.listdir(outdir) if f.endswith('.jpg')]) > 0:
            print('skip', key, flush=True)
            continue
        pdf = fetch(url, os.path.join(TMP, key + '.pdf'))
        render(pdf, outdir, kind)
        print('rendered', key, flush=True)
        os.remove(pdf)
    try:
        os.rmdir(TMP)
    except OSError:
        pass
    print('RENDER COMPLETE', flush=True)


if __name__ == '__main__':
    main()
