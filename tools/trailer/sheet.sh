# sh tools/trailer/sheet.sh out.jpg id id ... : the preview sheets of several shots under each other
O=$1;shift;I="";F="";n=0;for f in "$@";do I="$I -i shots/v5t/$f.jpg";F="$F[$n]scale=1350:-2[v$n];";G="$G[v$n]";n=$((n+1));done
node_modules/ffmpeg-static/ffmpeg.exe -v error -y $I -filter_complex "$F${G}vstack=$n" -frames:v 1 -q:v 3 $O
