#!/bin/bash
set -e
cd "$(dirname "$0")"
rm -rf dist && mkdir -p dist
cp index.html dist/index.html
cp assets/css/style.css dist/style.css
cp assets/js/*.js dist/
for f in assets/js/pages/*.js; do cp "$f" "dist/page-$(basename "$f")"; done
for f in data/*.js; do cp "$f" "dist/data-$(basename "$f")"; done
sed -i -E "s#from '(\./|\.\./)*data/#from './data-#g; s#from '(\./|\.\./)*pages/#from './page-#g; s#from '(\./|\.\./)*([a-z-]+\.js)#from './\2#g" dist/*.js
