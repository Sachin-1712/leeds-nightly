# sh tools/sheet.sh out.jpg cols width a.jpg b.jpg ... : one picture out of many
O=$1;C=$2;W=$3;shift 3;N=$#;I="";F="";i=0;for f in "$@";do I="$I -i $f";F="$F[$i]scale=$W:$((W*9/16)):force_original_aspect_ratio=decrease,pad=$W:$((W*9/16)):(ow-iw)/2:(oh-ih)/2,setsar=1[v$i];";G="$G[v$i]";i=$((i+1));done
FF=node_modules/ffmpeg-static/ffmpeg; [ -f $FF.exe ] && FF=$FF.exe
$FF -v error -y $I -filter_complex "$F${G}concat=n=$N:v=1,tile=${C}x$(((N+C-1)/C))" -frames:v 1 -q:v 3 $O
