Run from the scene root with Python (requests, NumPy and Pillow), Blender 4.5 and Node.

    mkdir shots/life,assets/life -Force
    npm.cmd install --prefix shots/life/pack gltfpack
    python tools/life/download.py people clips props
    ${BLENDER:-blender} -b -t 3 -P tools/life/convert.py
    ${BLENDER:-blender} -b -t 3 -P tools/life/motion.py
    python tools/life/props.py

Raw downloads and intermediate files stay under shots/life. Use a fresh directory when changing inputs. Motion files contain shared local quaternions in glTF bone order by name, with world-space hip position and rotation. The walk has its linear translation removed.
