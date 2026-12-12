"""Make www/ for the iPhone app (Capacitor) from the web build.

Copies index.html, the icons and the manifest into www/, then injects the
Capacitor runtime and native/native.js into the <head>. The root index.html
(GitHub Pages and the Claude artifact) is never changed.
"""
import pathlib, shutil
root = pathlib.Path(__file__).resolve().parent.parent
www = root / 'www'
www.mkdir(exist_ok=True)
for f in ['icon-180.png', 'icon-512.png', 'manifest.webmanifest']:
    shutil.copy(root / f, www / f)
core = root / 'node_modules' / '@capacitor' / 'core' / 'dist' / 'capacitor.js'
assert core.exists(), 'Run npm install first (needs @capacitor/core).'
cap = core.read_text()
nat = (root / 'native' / 'native.js').read_text()
for js in (cap, nat):
    assert '</script' not in js
h = (root / 'index.html').read_text()
assert h.count('</head>') == 1
h = h.replace('</head>', '<script>\n' + cap + '\n</script>\n<script>\n' + nat + '\n</script>\n</head>')
(www / 'index.html').write_text(h)
print(www / 'index.html', len(h))
