"""Build Second Half into one self-contained index.html (inlines the CSS and JS from src/)."""
import pathlib
root = pathlib.Path(__file__).parent
src = root / 'src'
h = (src / 'index.html').read_text()
css = (src / 'style.css').read_text()
js = '\n'.join((src / f).read_text() for f in ['fig.js', 'moves.js', 'scene.js', 'data.js', 'engine.js', 'research.js', 'app.js'])
assert '</script' not in js
h = h.replace('/*CSS*/', css).replace('/*JS*/', '{\n' + js + '\n}')
out = root / 'index.html'
out.write_text(h)
print(out, len(h))
