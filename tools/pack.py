"""把可上傳 GitHub 的檔案壓成 dist/gassho-villages-3d.zip"""
import zipfile, pathlib
R = pathlib.Path(__file__).resolve().parent.parent; out = R/'dist'/'gassho-villages-3d.zip'; out.parent.mkdir(exist_ok=True)
skip = {'node_modules', 'dist', '.claude', '.git', '__pycache__'}
with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
    n = 0
    for f in sorted(R.rglob('*')):
        r = f.relative_to(R)
        if f.is_file() and not skip & set(r.parts): z.write(f, r.as_posix()); n += 1
print(n, 'files', round(out.stat().st_size/1e6, 2), 'MB', out)
