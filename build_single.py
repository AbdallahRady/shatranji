import os, re, sys
dist = 'dist'
files = [f for f in os.listdir(dist) if f.endswith('.js')]
src = {f: open(os.path.join(dist, f), encoding='utf-8').read() for f in files}
deps = {f: re.findall(r"from\s+'\./([\w-]+\.js)'", s) for f, s in src.items()}
order, seen = [], set()
def visit(f, stack=()):
    if f in seen: return
    if f in stack: raise SystemExit('cycle ' + f)
    for d in deps[f]: visit(d, stack + (f,))
    seen.add(f); order.append(f)
for f in files: visit(f)
order = [f for f in order if f != 'app.js'] + ['app.js']
def exports_of(s):
    n = re.findall(r'export\s+(?:async\s+)?function\s+(\w+)', s)
    for line in re.findall(r'^export\s+(?:const|let|var)\s+(.+)$', s, re.M):
        depth = 0; start = True; cur = ''
        for ch in line:
            if ch in '([{': depth += 1
            elif ch in ')]}': depth -= 1
            if ch == ',' and depth == 0:
                cur = ''; start = True; continue
            cur += ch
            m = re.match(r'\s*(\w+)\s*=', cur)
            if start and m and depth == 0:
                n.append(m.group(1)); start = False
            elif start and re.match(r'\s*(\w+)\s*$', cur) is None and not m and False:
                pass
    n += re.findall(r'export\s+class\s+(\w+)', s)
    for grp in re.findall(r'export\s*\{([^}]*)\}', s):
        for part in grp.split(','):
            part = part.strip()
            if part: n.append(part.split(' as ')[-1].strip())
    return n
parts = []
for f in order:
    s, ex = src[f], exports_of(src[f])
    s = re.sub(r'export\s+(?=(?:async\s+)?function\s|const\s|let\s|var\s|class\s)', '', s)
    s = re.sub(r'export\s*\{[^}]*\};?', '', s)
    def repl(m):
        pairs = []
        for p in m.group(1).split(','):
            p = p.strip()
            if not p: continue
            pairs.append(f'{p.split(" as ")[0].strip()}: {p.split(" as ")[1].strip()}' if ' as ' in p else p)
        return 'const { ' + ', '.join(pairs) + ' } = __m["' + m.group(2) + '"];'
    s = re.sub(r"import\s*\{([^}]*)\}\s*from\s*'\./([\w-]+\.js)';?", repl, s)
    s = re.sub(r"import\s+\*\s+as\s+(\w+)\s+from\s*'\./([\w-]+\.js)';?", r'const \1 = __m["\2"];', s)
    parts.append('__m["%s"] = (function(){\n%s\nreturn { %s };\n})();' % (f, s, ', '.join(ex)))
bundle = 'const __m = {};\n' + '\n\n'.join(parts) + '\n'
tpl = 'index.template.html' if os.path.exists('index.template.html') else os.path.join(dist, 'index.html')
html = open(tpl, encoding='utf-8').read()
css = open(os.path.join(dist, 'style.css'), encoding='utf-8').read()
html, n1 = re.subn(r'<link[^>]+href="[^"]*style\.css"[^>]*>', lambda m: '<style>\n' + css + '\n</style>', html)
html, n2 = re.subn(r'<script[^>]+src="[^"]*app\.js"[^>]*></script>', lambda m: '<script type="module">\n' + bundle + '\n</script>', html)
print('inlined css:', n1, 'js:', n2)
open('dist-single/index.html', 'w', encoding='utf-8').write(html)
print('built dist-single/index.html', len(html) // 1024, 'KB')
