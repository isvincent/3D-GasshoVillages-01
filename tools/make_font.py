"""依網站用字裁切標題字型：python tools/make_font.py <ChocolateClassicalSans-Regular.ttf>"""
import sys, pathlib, subprocess
root = pathlib.Path(__file__).resolve().parent.parent
txt = ''.join(p.read_text(encoding='utf-8') for p in [*root.glob('src/**/*.js'), root/'index.html'])
chars = ''.join(sorted(set(txt) | set(map(chr, range(32, 127)))))
f = root/'fonts'/'_chars.txt'; f.write_text(chars, encoding='utf-8')
subprocess.run([sys.executable, '-m', 'fontTools.subset', sys.argv[1], f'--text-file={f}', '--flavor=woff2', '--layout-features=*', f'--output-file={root/"fonts"/"hakoya.woff2"}'], check=True)
f.unlink(); print(len(chars), (root/'fonts'/'hakoya.woff2').stat().st_size)
