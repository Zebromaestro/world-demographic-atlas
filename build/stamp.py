"""Cache-busting for the static site.

GitHub Pages lets browsers and its CDN keep files for about ten minutes. Right after a deploy, a visitor can get a new
page with old JavaScript (or the other way round), and the page then fails to load its data. This script gives every
local script and stylesheet link a version from the file's content (core.js?v=1a2b3c4d), and puts a data version on each
page's <html data-v="..."> that core.js and home.js add to data requests. A changed file gets a new address, so nobody
gets a stale copy; unchanged files stay cached.

Run it after changing anything in docs/js, docs/css or docs/data, before committing (build/build.sh runs it last):
    python3 build/stamp.py [docs]
"""
import hashlib, pathlib, re, sys

DOCS = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'docs')


def short_hash(data):
    return hashlib.sha256(data).hexdigest()[:8]


# the data version changes whenever an explorer's data are rebuilt (each meta.json records its build)
data_v = short_hash(b''.join(short_hash(p.read_bytes()).encode() for p in (DOCS / 'data/meta.json', DOCS / 'data/econ/meta.json', DOCS / 'data/mil/meta.json') if p.exists()))

ASSET = re.compile(r'(src|href)="([^"?#]+\.(?:js|css))(?:\?v=[0-9a-f]*)?"')
HTML = re.compile(r'<html((?:\s+(?!data-v=)[\w-]+="[^"]*")*)(?:\s+data-v="[0-9a-f]*")?>')

for page in sorted(DOCS.rglob('*.html')):
    text = page.read_text(encoding='utf-8')

    def stamp(m):
        attr, path = m.groups()
        if re.match(r'^(https?:|//|data:)', path):
            return m.group(0)
        f = (page.parent / path).resolve()
        if not f.is_file():
            sys.exit(f'{page}: {path} not found')
        return f'{attr}="{path}?v={short_hash(f.read_bytes())}"'

    new = ASSET.sub(stamp, text)
    new = HTML.sub(lambda m: f'<html{m.group(1)} data-v="{data_v}">', new, count=1)
    if new != text:
        page.write_text(new, encoding='utf-8')
        print('stamped', page)
print('data version', data_v)
