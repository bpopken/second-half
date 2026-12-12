"""Build Second Half into one self-contained index.html (inlines the CSS and JS from src/).

python3 build.py           -> index.html (GitHub Pages and the Claude artifact)
python3 build.py --native  -> also www/index.html for the iPhone app (Capacitor):
                              local fonts instead of Google Fonts, the Capacitor runtime,
                              and native/native.css + native/native.js
"""
import pathlib, shutil, sys
root = pathlib.Path(__file__).parent
src = root / 'src'
h = (src / 'index.html').read_text()
css = (src / 'style.css').read_text()
js = '\n'.join((src / f).read_text() for f in ['fig.js', 'moves.js', 'data.js', 'engine.js', 'research.js', 'app.js'])
assert '</script' not in js
h = h.replace('/*CSS*/', css).replace('/*JS*/', '{\n' + js + '\n}')
out = root / 'index.html'
out.write_text(h)
print(out, len(h))

if '--native' in sys.argv:
    nat = root / 'native'
    www = root / 'www'
    if www.exists():
        shutil.rmtree(www)
    (www / 'fonts').mkdir(parents=True)
    for f in ['icon-180.png', 'icon-512.png', 'manifest.webmanifest']:
        shutil.copy(root / f, www / f)
    for f in (nat / 'fonts').glob('*.woff2'):
        shutil.copy(f, www / 'fonts' / f.name)
    core = root / 'node_modules' / '@capacitor' / 'core' / 'dist' / 'capacitor.js'
    assert core.exists(), 'Run npm install first (needs @capacitor/core).'
    cap, njs = core.read_text(), (nat / 'native.js').read_text()
    for x in (cap, njs):
        assert '</script' not in x
    n = h
    # Google Fonts -> bundled fonts (no font requests in the app)
    lines = [l for l in n.split('\n') if 'fonts.googleapis.com' in l or 'fonts.gstatic.com' in l]
    assert len(lines) == 3, lines
    for l in lines:
        n = n.replace(l + '\n', '')
    fcss = (nat / 'fonts' / 'fonts.css').read_text()
    assert n.count('</head>') == 1
    n = n.replace('</head>', '<style>\n' + fcss + (nat / 'native.css').read_text() + '</style>\n'
                  '<script>\n' + cap + '\n</script>\n<script>\n' + njs + '\n</script>\n</head>')
    assert 'fonts.googleapis.com' not in n and 'fonts.gstatic.com' not in n
    (www / 'index.html').write_text(n)
    print(www / 'index.html', len(n))
