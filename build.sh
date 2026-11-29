#!/bin/bash
set -e
cd "$(dirname "$0")"
OUT=index.html
cat src/00_head.html > $OUT
echo '<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>' >> $OUT
for f in shaders/CopyShader.js shaders/LuminosityHighPassShader.js postprocessing/EffectComposer.js postprocessing/RenderPass.js postprocessing/ShaderPass.js postprocessing/UnrealBloomPass.js; do
  echo "<script src=\"https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/$f\"></script>" >> $OUT
done
echo '<script>' >> $OUT
cat src/01_util.js src/13a_logo.js src/02_data.js src/03_models.js src/04_world.js src/05_player.js src/06_ui.js src/08_fx.js src/09_radio.js src/10_details.js src/11_districts.js src/12_nightlife.js src/13_rg.js src/07_main.js >> $OUT
echo '</script>' >> $OUT
cat src/01_util.js src/13a_logo.js src/02_data.js src/03_models.js src/04_world.js src/05_player.js src/06_ui.js src/08_fx.js src/09_radio.js src/10_details.js src/11_districts.js src/12_nightlife.js src/13_rg.js src/07_main.js > /tmp/claude-0/all.js 2>/dev/null || { mkdir -p /tmp/claude-0; cat src/0[1-7]*.js > /tmp/claude-0/all.js; }
node --check /tmp/claude-0/all.js && echo SYNTAX_OK
ls -la $OUT
