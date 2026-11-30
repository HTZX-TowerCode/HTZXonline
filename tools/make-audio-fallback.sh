#!/bin/sh
# ==================================================================
# 可选：给曲库每首 M4A 生成 MP3 回退源，并自动补上 alt 字段
# ------------------------------------------------------------------
# 什么时候跑：发现某个浏览器 / 微信里 M4A 放不了，想要 100% 兼容时。
# 不跑也行 —— 现代 Chrome / Edge / Safari / Firefox 都能放 AAC/M4A，
# 放不了时播放器会点名提示，不会静默卡住。
#
# 用法：  sh tools/make-audio-fallback.sh
# 依赖：  ffmpeg（带 libmp3lame）
# 产物：  assets/music/mp3/*.mp3（64k 单声道，约 1MB/首）
#         js/21b-audio-tracks.js 里自动补 alt: "mp3/tXX.mp3"
#
# 想撤销：删掉 assets/music/mp3/ 目录即可，alt 指向不存在的文件时
#         播放器会自动跳过（canPlayType 不认 404，error 再回退主源）。
# ==================================================================
set -e
cd "$(dirname "$0")/.."
mkdir -p assets/music/mp3
for f in assets/music/t*.m4a; do
  [ -e "$f" ] || continue
  b=$(basename "$f" .m4a)
  out="assets/music/mp3/$b.mp3"
  [ -f "$out" ] || ffmpeg -v quiet -y -i "$f" -codec:a libmp3lame -b:a 64k \
      -ac 1 -map_metadata -1 "$out"
  echo "  ✓ $out"
done
python3 - <<'PY'
import io,re
p='js/21b-audio-tracks.js'; s=io.open(p,encoding='utf-8').read()
n=0
def add(m):
    global n
    if 'alt:' in m.group(0): return m.group(0)
    n+=1
    return m.group(0).replace('file: "'+m.group(1)+'"',
        'file: "'+m.group(1)+'", alt: "mp3/'+m.group(1).replace('.m4a','.mp3')+'"')
s2=re.sub(r'\{\s*file: "(t\d+\.m4a)"[^\}]*?\}', add, s)
io.open(p,'w',encoding='utf-8').write(s2)
print(f'  ✓ 已为 {n} 首补上 alt 字段')
PY
echo "完成：刷新网页即生效；push 回 GitHub 时记得一起传 assets/music/mp3/"
