"""One-time helper: download the app's Google Fonts (latin and latin-ext only) into native/fonts/
so the iPhone app makes no font requests. Re-run only if the font list in src/index.html changes."""
import re, urllib.request, pathlib, hashlib
here = pathlib.Path(__file__).resolve().parent / 'fonts'
src = (here.parent.parent / 'src' / 'index.html').read_text()
url = re.search(r'href="(https://fonts\.googleapis\.com/css2\?[^"]+)"', src).group(1).replace('&amp;', '&')
ua = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'
css = urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': ua})).read().decode()
out = []
for subset, block in re.findall(r'/\* ([\w-]+) \*/\s*(@font-face \{.*?\})', css, re.S):
    if subset not in ('latin', 'latin-ext'):
        continue
    u = re.search(r'url\((https://[^)]+\.woff2)\)', block).group(1)
    name = hashlib.sha1(u.encode()).hexdigest()[:12] + '.woff2'
    p = here / name
    if not p.exists():
        p.write_bytes(urllib.request.urlopen(u).read())
    out.append('/* ' + subset + ' */\n' + block.replace(u, 'fonts/' + name))
(here / 'fonts.css').write_text('\n'.join(out) + '\n')
print(len(out), 'faces')
