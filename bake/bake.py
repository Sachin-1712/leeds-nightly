# Runs inside Blender: path-traces light at every texel, vertex sample and probe listed by bake.mjs.
# Each measuring point is its own tiny triangle ("sensor") that owns one pixel of the bake image. Sensors are invisible to
# rays (camera visibility stays on: Cycles drops an object with every flag off), so positions, normals and offsets are free and no Blender UV work is needed. Coordinates stay three.js (y up).
import bpy, sys, json, os, time, ctypes, math
import numpy as np
W = sys.argv[sys.argv.index('--') + 1]; C = json.load(open(W + '/job.json')); Q = C['q']; P = C['look']; t0 = time.time()
log = lambda *a: print('[bake %.0fs]' % (time.time() - t0), *a, flush=True)
rd = lambda n, t, *s: np.fromfile(W + '/' + n, dtype=t).reshape(*s)
lum = lambda a: a @ np.array([.3, .59, .11], np.float32)
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
S = bpy.context.scene; S.render.engine = 'CYCLES'; cy = S.cycles
pr = bpy.context.preferences.addons['cycles'].preferences
for dt in ('OPTIX', 'CUDA', 'NONE'):
    try: pr.compute_device_type = dt
    except TypeError: continue
    pr.get_devices(); on = [d for d in pr.devices if d.type == dt]
    if on or dt == 'NONE': break
for d in pr.devices: d.use = d.type == dt
cy.device = 'GPU' if dt != 'NONE' else 'CPU'; log('device', dt, [d.name for d in on])
cy.use_adaptive_sampling = False; cy.use_light_tree = True; cy.max_bounces = Q['bounces']; cy.diffuse_bounces = Q['bounces']; cy.transparent_max_bounces = 12
cy.caustics_reflective = cy.caustics_refractive = False; cy.sample_clamp_indirect = P['clamp']; cy.sample_clamp_direct = 0; cy.blur_glossy = 1; cy.light_sampling_threshold = .005; S.render.use_persistent_data = True
# ---------------------------------------------------------------- scene geometry, one mesh, colours per face
nt = C['tris']; pos = rd('pos.bin', np.float32, nt, 3, 3); alb = rd('alb.bin', np.float32, nt, 3).copy(); emi = rd('emi.bin', np.float32, nt, 3).copy(); cov = rd('cov.bin', np.float32, nt); kind = rd('kind.bin', np.uint8, nt); two = rd('two.bin', np.uint8, nt)
area = np.linalg.norm(np.cross(pos[:, 1] - pos[:, 0], pos[:, 2] - pos[:, 0]), axis=1) / 2
dim = rd('dim.bin', np.float32, nt); shade = rd('shade.bin', np.float32, nt); emi /= shade[:, None]  # undo the kit's painted-on shading of glowing things
e = lum(emi); b = np.clip((e - 3) / .8, 0, 1) * (kind != 6); mul = P['emit'] + (P['lampBoost'] - P['emit']) * b * b * (3 - 2 * b); emi *= mul[:, None]
beam = ((e > 20) & (kind == 1)).astype(np.float32)  # very bright fittings are street lanterns: light mostly thrown down
s = kind == 6; emi[s] *= cov[s, None] * P['sign']
f = kind == 3; c = np.clip(alb[f] + emi[f], 0, None); c /= np.maximum(c.max(1, keepdims=True), 1e-4); a = np.clip(cov[f], 0, 1)[:, None]; alb[f] = P['glassT'] * (1 - a + a * (.35 + .65 * c)); emi[f] = 0
o = (kind == 0) | (kind == 4); m = alb[o].max(1, keepdims=True); alb[o] *= np.minimum(1, P['maxAlbedo'] / np.maximum(m, 1e-6)); alb[kind == 1] = 0
strong = (lum(emi) * area > P['strong']) | ((e > 3) & (kind != 6))
# closed glowing fittings (lamp globes, bulbs) become analytic lights: far less noise than sampling their triangles
fit = []; drop = np.zeros(nt, bool); hot = np.where((e > 2) & (kind == 1))[0]; raw = emi / np.maximum(mul, 1e-6)[:, None]
if len(hot):
    _, vid = np.unique(np.round(pos[hot].reshape(-1, 3) * 500).astype(np.int64), axis=0, return_inverse=True); vid = vid.reshape(-1, 3).tolist(); par = list(range(max(map(max, vid)) + 1))
    def root(a):
        while par[a] != a: par[a] = par[par[a]]; a = par[a]
        return a
    for x, y, z in vid: r = root(x); par[root(y)] = r; par[root(z)] = r
    lab = np.unique([root(v[0]) for v in vid], return_inverse=True)[1]; order = np.argsort(lab); P_, A_, E_ = pos[hot], area[hot], emi[hot]; nrm = np.cross(P_[:, 1] - P_[:, 0], P_[:, 2] - P_[:, 0]) / 2
    for g in np.split(order, np.cumsum(np.bincount(lab))[:-1]):
        ar = float(A_[g].sum()); nn = nrm[g].sum(0); fl = float(np.linalg.norm(nn)); rad = (raw[hot[g]] * A_[g, None]).sum(0) / ar; lv = float(lum(rad)); c = ((P_[g].mean(1) * A_[g, None]).sum(0) / ar)
        if len(g) >= 8 and fl < .25 * ar:  # closed: a globe or bulb. What is displayed is limited by the screen, so globes count as at least `globe` bright, times the mesh's own userData.dim
            r = math.sqrt(ar / 4 / math.pi); fit.append((c.tolist(), (rad * (max(lv, P['globe']) / lv * float(dim[hot[g]].mean()) if r > .03 else 1) * ar / 4 * P['lampBoost']).tolist(), r, bool(beam[hot[g]].mean() > .5), None)); drop[hot[g]] = True
        elif fl > .97 * ar and ar < .06 and lv > 8:  # small flat disc: a spotlight, whatever its modelled size
            d = nn / fl; fit.append(((c + d * .02).tolist(), (rad / 34 * P['spot']).tolist(), .035, False, d.tolist())); drop[hot[g]] = True
br0 = pos.mean(1)[(e > 3) & (kind != 6)]; k = ~drop; pos, alb, emi, cov, kind, two, area, e, strong, beam = [x[k] for x in (pos, alb, emi, cov, kind, two, area, e, strong, beam)]; nt = len(pos)
# material slots: opaque / lamp / filter / cutout / sign, each one- or two-sided
base = np.select([kind == 3, kind == 4, kind == 6, strong], [2, 3, 4, 1], 0); slot = (base * 2 + two).astype(np.int32)
def mesh(name, v, uv=None):
    n = len(v) // 3; me = bpy.data.meshes.new(name); me.vertices.add(n * 3); me.vertices.foreach_set('co', v.astype(np.float32).ravel()); me.loops.add(n * 3); me.loops.foreach_set('vertex_index', np.arange(n * 3, dtype=np.int32))
    me.polygons.add(n); me.polygons.foreach_set('loop_start', np.arange(0, n * 3, 3, dtype=np.int32))
    if uv is not None: me.uv_layers.new(name='u').data.foreach_set('uv', uv.astype(np.float32).ravel())
    ob = bpy.data.objects.new(name, me); S.collection.objects.link(ob); return ob, me
ctl = []
def material(b, tw):
    m = bpy.data.materials.new('m%d%d' % (b, tw)); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); N = t.nodes.new; L = t.links.new
    A = N('ShaderNodeAttribute'); A.attribute_name = 'alb'; E = N('ShaderNodeAttribute'); E.attribute_name = 'emi'; G = N('ShaderNodeNewGeometry'); out = N('ShaderNodeOutputMaterial')
    em = N('ShaderNodeEmission'); L(E.outputs['Color'], em.inputs[0]); st = N('ShaderNodeValue'); st.outputs[0].default_value = 1; ctl.append(('emit', st)); L(st.outputs[0], em.inputs[1])
    tr = N('ShaderNodeBsdfTransparent'); df = N('ShaderNodeBsdfDiffuse'); L(A.outputs['Color'], df.inputs[0])
    m.cycles.emission_sampling = 'NONE' if b in (0, 3) else ('FRONT_BACK' if tw else 'FRONT') if b == 1 else 'NONE'
    if b == 2: L(A.outputs['Color'], tr.inputs[0]); L(tr.outputs[0], out.inputs[0]); return m
    ad = N('ShaderNodeAddShader'); L(em.outputs[0], ad.inputs[1]); L((tr if b == 4 else df).outputs[0], ad.inputs[0]); sh = ad
    if b == 3: mx = N('ShaderNodeMixShader'); F = N('ShaderNodeAttribute'); F.attribute_name = 'cov'; L(F.outputs['Fac'], mx.inputs[0]); L(tr.outputs[0], mx.inputs[1]); L(ad.outputs[0], mx.inputs[2]); sh = mx
    if not tw:  # back faces: black, or glowing in the "is this point buried?" pass
        bk = N('ShaderNodeEmission'); bk.inputs[1].default_value = 0; mx = N('ShaderNodeMixShader'); L(G.outputs['Backfacing'], mx.inputs[0]); L(sh.outputs[0], mx.inputs[1]); L((tr if b == 4 else bk).outputs[0], mx.inputs[2]); sh = mx
        if b != 4: ctl.append(bk)
    L(sh.outputs[0], out.inputs[0]); return m
ob, me = mesh('scene', pos.reshape(-1, 3))
for b in range(5):
    for tw in (0, 1): me.materials.append(material(b, tw))
me.polygons.foreach_set('material_index', slot)
for n, d in (('alb', alb), ('emi', emi)):
    x = np.ones((nt, 4), np.float32); x[:, :3] = d; me.attributes.new(n, 'FLOAT_COLOR', 'FACE').data.foreach_set('color', x.ravel())
me.attributes.new('cov', 'FLOAT', 'FACE').data.foreach_set('value', cov); me.update(); log(nt, 'triangles;', int(strong.sum()), 'lamp faces')
# ---------------------------------------------------------------- lights
lamps = []; br = br0
def light(p, I, r, d=None):
    mx = max(I)
    if mx <= 0: return
    l = bpy.data.lights.new('l', 'SPOT' if d else 'POINT'); l.energy = 4 * math.pi * mx; l.color = [i / mx for i in I]; l.shadow_soft_size = r; q = bpy.data.objects.new('l', l); q.location = p
    if d: from mathutils import Vector; q.rotation_mode = 'QUATERNION'; q.rotation_quaternion = Vector(d[:3]).to_track_quat('-Z', 'Y'); l.spot_size = min(3.1, 2 * math.acos(max(-1, min(1, d[3])))); l.spot_blend = .6
    S.collection.objects.link(q); lamps.append(q)
tiny = {}
for c, I, r, down, aim in fit:
    if aim is None and r < .03: q = tiny.setdefault(tuple(int(x // 1) for x in c), [np.zeros(3), np.zeros(3), 0]); q[0] += c; q[1] += I; q[2] += 1; continue  # fairy lights
    if aim: light(c, I, r, [*aim, P['spotCone']]); lamps[-1].data.spot_blend = 1; continue
    if down:  # lantern: strong cut-off cone plus a little glow all round
        light(c, [x * P['beam'][2] for x in I], r); light(c, [x * P['beam'][3] for x in I], r, [0, -1, 0, P['beam'][0]]); lamps[-1].data.spot_blend = P['beam'][1]
    else: light(c, I, r)
for c, I, n_ in tiny.values(): light((c / n_).tolist(), (I * P['bulbs'] / P['lampBoost']).tolist(), .1)
nl = len(lamps)
for l in C['lights']:  # page lights whose glowing fitting is modelled are already lit by that geometry
    if l['d'][3] > 0: light(l['p'], [x * P['uplight'] for x in l['I']], .08, l['d']); nl += 1
    elif not len(br) or np.min(np.linalg.norm(br - np.array(l['p']), axis=1)) > 1.8: light(l['p'], l['I'], .12); nl += 1
for l in C['bulbs']: light(l['p'], [x * P['bulbs'] for x in l['I']], .12)
log(nl, 'lights (%d from glowing fittings, %d fairy-light clusters),' % (len(fit), len(tiny)), len(C['bulbs']), 'bulb clusters')
w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; t = w.node_tree; bg = t.nodes['Background']; tc = t.nodes.new('ShaderNodeTexCoord'); sp = t.nodes.new('ShaderNodeSeparateXYZ'); mx = t.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'
t.links.new(tc.outputs['Generated'], sp.inputs[0]); t.links.new(sp.outputs[1], mx.inputs[0]); mx.inputs[6].default_value = (*P['skyLow'], 1); mx.inputs[7].default_value = (*P['skyTop'], 1); t.links.new(mx.outputs[2], bg.inputs[0]); w.cycles.sampling_method = 'MANUAL'; w.cycles.sample_map_resolution = 256
# ---------------------------------------------------------------- measuring points
ch = rd('charts.bin', np.float32, -1, 19)  # o3 u3 v3 (per texel) n3, page x y nx ny, texel size, id
nx = ch[:, 15].astype(int); ny = ch[:, 16].astype(int); cnt = nx * ny; T = int(cnt.sum()); ci = np.repeat(np.arange(len(ch)), cnt); k = np.arange(T) - np.repeat(np.cumsum(cnt) - cnt, cnt); ix = k % nx[ci]; iy = k // nx[ci]
vs = rd('samples.bin', np.float32, -1, 7); V = len(vs)
dirs = np.array([[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]] + [[a,b,c] for a in (-1,1) for b in (-1,1) for c in (-1,1)], np.float32); dirs /= np.linalg.norm(dirs, axis=1, keepdims=True); D = len(dirs)
pp = []
for v in C['vol']:
    g = np.stack(np.meshgrid(np.arange(v['n'][2]), np.arange(v['n'][1]), np.arange(v['n'][0]), indexing='ij'), -1).reshape(-1, 3)[:, ::-1].astype(np.float32); pp.append(np.array(v['o']) + g @ np.array([v['ex'], v['ey'], v['ez']]))
pp = np.concatenate(pp).astype(np.float32); NP = len(pp); log(T, 'texels,', V, 'vertex samples,', NP, 'probes')
sm = bpy.data.materials.new('sensor'); sm.use_nodes = True; bs = sm.node_tree.nodes.new('ShaderNodeBsdfDiffuse'); bs.inputs[0].default_value = (1, 1, 1, 1); sm.node_tree.links.new(bs.outputs[0], sm.node_tree.nodes['Material Output'].inputs[0]); tn = sm.node_tree.nodes.new('ShaderNodeTexImage'); sm.node_tree.nodes.active = tn
UVT = np.array([[.1, .2], [.9, .2], [.5, 1.1]], np.float32)
def tangents(n):
    a = np.where(np.abs(n[:, :1]) > .7, np.array([[0, 1, 0]]), np.array([[1, 0, 0]])); u = np.cross(a, n); u /= np.linalg.norm(u, axis=1, keepdims=True); return u, np.cross(n, u)
def buried(on):
    for c in ctl:
        if isinstance(c, tuple): c[1].outputs[0].default_value = 0 if on else 1
        else: c.inputs[1].default_value = 1 if on else 0
    for l in lamps: l.hide_render = on
    bg.inputs[1].default_value = 0 if on else 1
def trace(n, get, spp, name, hid):  # one Cycles bake per chunk of measuring points -> (n,3)
    R = np.zeros((n, 3), np.float32); step = Q['chunk'] ** 2; buried(hid); cy.samples = spp; cy.max_bounces = 0 if hid else Q['bounces']
    for a in range(0, n, step):
        z = min(n, a + step); c, du, dv = get(np.arange(a, z)); m = z - a; w = min(Q['chunk'], max(64, int(math.ceil(math.sqrt(m))))); h = int(math.ceil(m / w)); i = np.arange(m); px = np.stack([i % w, i // w], 1).astype(np.float32)
        v = c[:, None] + (UVT[None, :, :1] - .5) * du[:, None] + (UVT[None, :, 1:] - .5) * dv[:, None]; uv = (px[:, None] + UVT[None]) / np.array([w, h], np.float32)
        so, sme = mesh('sensor', v.reshape(-1, 3), uv); sme.materials.append(sm)
        for k in ('diffuse', 'glossy', 'transmission', 'volume_scatter', 'shadow'): setattr(so, 'visible_' + k, False)
        im = bpy.data.images.new('b', w, h, alpha=False, float_buffer=True); im.colorspace_settings.name = 'Non-Color'; tn.image = im; bpy.ops.object.select_all(action='DESELECT'); so.select_set(True); bpy.context.view_layer.objects.active = so
        buf = np.empty(w * h * 4, np.float32); bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, margin=0, use_clear=True); im.pixels.foreach_get(buf); R[a:z] = buf.reshape(-1, 4)[:m, :3]
        bpy.data.objects.remove(so); bpy.data.meshes.remove(sme); bpy.data.images.remove(im); log(name, z, '/', n)
    return np.nan_to_num(R, nan=0, posinf=0)
def run(n, get, spp, name):  # -> light (n,3), buried fraction (n); points inside solid geometry are found first and not traced
    F = trace(n, get, Q['buriedSpp'], name + ': buried?', True)[:, 0]; go = np.where(F < .5)[0]; R = np.zeros((n, 3), np.float32); R[go] = trace(len(go), lambda i: get(go[i]), spp, name, False)
    k = (F > .06) & (F < .5); R[k] /= (1 - F[k])[:, None]; return R, F
def texels(i):
    c = ch[ci[i]]; return c[:, :3] + c[:, 3:6] * (ix[i, None] + .5) + c[:, 6:9] * (iy[i, None] + .5) + c[:, 9:12] * .003, c[:, 3:6], c[:, 6:9]
def verts(i):
    s = vs[i]; u, v = tangents(s[:, 3:6]); return s[:, :3], u * s[:, 6:], v * s[:, 6:]
def probes(i):
    n = dirs[i % D]; u, v = tangents(n); return pp[i // D], u * .02, v * .02
if C['test'] and C.get('at'):  # noise at one place: trace the wall texels within r metres of x,y,z twice and compare
    mid = ch[:, :3] + ch[:, 3:6] * (ch[:, 15:16] / 2) + ch[:, 6:9] * (ch[:, 16:17] / 2); near = np.where((np.linalg.norm(mid[:-2] - np.array(C['at'][:3]), axis=1) < C['at'][3]) & (cnt[:-2] > 60))[0]; i = np.where(np.isin(ci, near))[0]
    F = trace(len(i), lambda a: texels(i[a]), Q['buriedSpp'], 'buried?', True)[:, 0]; i = i[F < .06]; R = []
    for s in (1, 2): cy.seed = s; t1 = time.time(); R.append(lum(trace(len(i), lambda a: texels(i[a]), Q['texSpp'], 'spot', False))); dt_ = time.time() - t1
    m = (R[0] + R[1]) / 2; d = np.abs(R[0] - R[1]); log('NOISE texels %d mean %.3f relative rms %.2f median %.3f over 5x mean %.4f, %.1f s a pass' % (len(i), m.mean(), np.sqrt((d ** 2).mean() / 2) / m.mean(), np.median(d) / m.mean(), (np.maximum(*R) > 5 * m.mean()).mean(), dt_)); sys.exit(0)
if C['test']:  # ground detail only
    j = len(ch) - 2; i = np.where(ci == j)[0]; r = trace(len(i), lambda a: texels(i[a]), Q['texSpp'], 'ground', False); np.concatenate([[nx[j], ny[j], 3], r.ravel()]).astype(np.float32).tofile(W + '/test.f32'); log('mean', r.mean(0)); sys.exit(0)
PR, PF = run(NP * D, probes, Q['probeSpp'], 'probes'); VR, VF = run(V, verts, Q['vertSpp'], 'vertices'); TR, TF = run(T, texels, Q['texSpp'], 'texels')
# ---------------------------------------------------------------- probes: fit a constant and a direction per colour
LIM = P['maxLight']; bad = PF.reshape(NP, D).mean(1) > .3; A = np.linalg.pinv(np.concatenate([np.ones((D, 1)), dirs], 1)); sh = np.einsum('kd,pdc->pkc', A, np.minimum(PR, LIM).reshape(NP, D, 3)).astype(np.float32)  # probe, (1 x y z), rgb
at = 0; vols = []
for v in C['vol']:
    n = v['n']; k = n[0] * n[1] * n[2]; g = sh[at:at + k].reshape(n[2], n[1], n[0], 12).copy(); ok = ~bad[at:at + k].reshape(n[2], n[1], n[0]); at += k
    for _ in range(40):
        if ok.all() or not ok.any(): break
        s = np.zeros_like(g); q = np.zeros(ok.shape, np.float32)
        for ax in range(3):
            for d in (-1, 1):
                r = np.roll(ok, d, ax).copy(); i = [slice(None)] * 3; i[ax] = 0 if d == 1 else -1; r[tuple(i)] = False; s += np.roll(g, d, ax) * r[..., None]; q += r
        f = ~ok & (q > 0); g[f] = s[f] / q[f][:, None]; ok |= f
    vols.append(g)
mx_, my_ = max(v['n'][0] for v in C['vol']), max(v['n'][1] for v in C['vol']); tz = sum(v['n'][2] for v in C['vol']); lay = []
for v, g in zip(C['vol'], vols):
    g = np.pad(g, ((0, 0), (0, my_ - g.shape[1]), (0, mx_ - g.shape[2]), (0, 0)), 'edge'); g = g.reshape(*g.shape[:3], 4, 3)
    for j in range(3): lay.append(np.concatenate([g[..., [0, 2, 3][j], :], g[..., 1, j:j + 1]], -1))
np.concatenate(lay).astype(np.float16).tofile(W + '/probes.out'); 
def at_probe(p):  # nearest probe of the best volume
    out = np.zeros((len(p), 4, 3), np.float32)
    for vi, (v, g) in enumerate(zip(C['vol'], vols)):
        q = (p - np.array(v['o'])) @ np.array([v['x'], v['y'], v['z']]).T; n = np.array(v['n']); i = np.clip(np.rint(q), 0, n - 1).astype(int); hit = np.all((q > -.8) & (q < n), axis=1) if vi else np.ones(len(p), bool); out[hit] = g[i[hit, 2], i[hit, 1], i[hit, 0]].reshape(-1, 4, 3)
    return out
ref = [float(lum(at_probe(np.array([c]))[0, 0])) for c in C['cam']]
# ---------------------------------------------------------------- vertex light: replace buried samples by their neighbours
good = VF < .4; VR = np.minimum(VR, LIM); tri = rd('vtri.bin', np.int32, -1, 3); vl = lum(VR); pm = np.zeros(V, np.float32)
for a, b in ((0, 1), (1, 2), (2, 0), (1, 0), (2, 1), (0, 2)): np.maximum.at(pm, tri[:, a], vl[tri[:, b]])
VR *= np.minimum(1, (pm * 2 + .05) / np.maximum(vl, 1e-5))[:, None]; n0 = int((~good).sum())
for _ in range(6):
    if good.all(): break
    tt = tri[~good[tri].all(1) & good[tri].any(1)]
    if not len(tt): break
    g = good[tt]; s = (VR[tt] * g[..., None]).sum(1) / g.sum(1)[:, None]; acc = np.stack([np.bincount(tt.ravel(), np.repeat(s[:, c], 3), V) for c in range(3)], 1); q = np.bincount(tt.ravel(), minlength=V); f = ~good & (q > 0); VR[f] = acc[f] / q[f][:, None]; good |= f
i = np.where(~good)[0]
if len(i): s = at_probe(vs[i, :3]); VR[i] = np.maximum(0, s[:, 0] + np.einsum('pkc,pk->pc', s[:, 1:], vs[i, 3:6])) * .35
log('vertex samples: %d buried, %d filled from probes' % (n0, len(i)))
# ---------------------------------------------------------------- atlas pages
Z = C['size']; NPg = C['pages']; os.add_dll_directory(os.path.join(os.path.dirname(bpy.app.binary_path), 'blender.shared')); od = ctypes.CDLL(os.path.join(os.path.dirname(bpy.app.binary_path), 'blender.shared', 'OpenImageDenoise.dll'))
for f in ('oidnNewDevice', 'oidnNewFilter'): getattr(od, f).restype = ctypes.c_void_p
vp, cs, st = ctypes.c_void_p, ctypes.c_char_p, ctypes.c_size_t; od.oidnNewFilter.argtypes = [vp, cs]; od.oidnSetSharedFilterImage.argtypes = [vp, cs, vp, ctypes.c_int, st, st, st, st, st]; od.oidnSetFilterBool.argtypes = [vp, cs, ctypes.c_bool]
for f in ('oidnCommitDevice', 'oidnCommitFilter', 'oidnExecuteFilter', 'oidnReleaseFilter'): getattr(od, f).argtypes = [vp]
od.oidnGetDeviceError.argtypes = [vp, ctypes.POINTER(cs)]; od.oidnNewBuffer.restype = vp; od.oidnNewBuffer.argtypes = [vp, st]; od.oidnWriteBuffer.argtypes = [vp, st, st, vp]; od.oidnReadBuffer.argtypes = [vp, st, st, vp]; od.oidnReleaseBuffer.argtypes = [vp]
od.oidnSetFilterImage.argtypes = [vp, cs, vp, ctypes.c_int, st, st, st, st, st]
def denoise(col, al, no):
    for kind_ in (3, 1):  # CUDA, then CPU
        e = cs(); dev = od.oidnNewDevice(kind_)
        if not dev: od.oidnGetDeviceError(None, ctypes.byref(e)); continue
        od.oidnCommitDevice(dev); f = od.oidnNewFilter(dev, b'RT'); bufs = []; out = np.zeros_like(col)
        for n, a in ((b'color', col), (b'albedo', al), (b'normal', no), (b'output', out)):
            h = od.oidnNewBuffer(dev, a.nbytes); bufs.append(h)
            if h: od.oidnWriteBuffer(h, 0, a.nbytes, a.ctypes.data); od.oidnSetFilterImage(f, n, h, 3, Z, Z, 0, 0, 0)
        od.oidnSetFilterBool(f, b'hdr', True); od.oidnSetFilterBool(f, b'cleanAux', True); od.oidnCommitFilter(f); od.oidnExecuteFilter(f); er = od.oidnGetDeviceError(dev, ctypes.byref(e))
        if not er: od.oidnReadBuffer(bufs[3], 0, out.nbytes, out.ctypes.data)
        od.oidnReleaseFilter(f)
        for h in bufs:
            if h: od.oidnReleaseBuffer(h)
        if not er and out.any(): log('denoised on', 'GPU' if kind_ == 3 else 'CPU'); return out
        log('denoiser failed:', e.value)
    return col
def spread(im, ok, own, steps, todo=None):  # grow good texels into bad ones, staying inside their own chart
    I = im.reshape(-1, 3); G = ok.ravel(); O = None if own is None else own.ravel(); t = np.where(~G if todo is None else (~G & todo.ravel()))[0]
    for _ in range(steps):
        if not len(t): break
        s = np.zeros((len(t), 3), np.float32); q = np.zeros(len(t), np.float32); x = t % Z
        for d, e in ((-1, x > 0), (1, x < Z - 1), (-Z, t >= Z), (Z, t < Z * Z - Z)):
            j = np.where(e, t + d, t); r = e & G[j]
            if O is not None: r &= O[j] == O[t]
            s[r] += I[j[r]]; q[r] += 1
        f = q > 0
        if not f.any(): break
        I[t[f]] = s[f] / q[f][:, None]; G[t[f]] = True; t = t[~f]
def fireflies(im, ok, own):  # a texel 5x brighter than the mean of its 24 neighbours in the same chart is a lost light path
    n = 0; r = 2; L = np.pad(np.where(ok, lum(im), 0), r); O = np.pad(np.where(ok, own, -9), r, constant_values=-9)
    for y in range(0, Z, 512):
        m = min(512, Z - y); c = O[y + r:y + r + m, r:-r]; s = np.zeros(c.shape, np.float32); q = np.zeros(c.shape, np.float32)
        for a in range(-r, r + 1):
            for b in range(-r, r + 1):
                if a or b: w = np.s_[y + r + a:y + r + a + m, r + b:Z + r + b]; e = O[w] == c; s += L[w] * e; q += e
        l = L[y + r:y + r + m, r:-r]; cap = 5 * s / np.maximum(q, 1) + .02; f = (l > cap) & (q > 1) & (c >= 0); im[y:y + m][f] *= (cap[f] / 5 / l[f])[:, None]; n += int(f.sum())
    return n
page = ch[:, 12].astype(int); px = ch[:, 13].astype(int)[ci] + ix; py = ch[:, 14].astype(int)[ci] + iy; pg = page[ci]; TR = np.minimum(TR, LIM); tg = TF < .35; rng = np.random.default_rng(1); hue = rng.random((len(ch), 3), np.float32) * .8 + .1
mxl = float(np.clip(np.quantile(np.concatenate([TR[tg][::7].max(1), VR[::3].max(1)]), .9999) * 1.15, 3, LIM)); K = P['logK']; LG = math.log2(1 + mxl * K); enc = lambda x: np.clip(np.log2(1 + np.clip(x, 0, mxl) * K) / LG * 255 + .5, 0, 255).astype(np.uint8)
alive = np.bincount(ci[tg], minlength=len(ch)) > 0
for p in range(NPg):
    im = np.zeros((Z, Z, 3), np.float32); ok = np.zeros((Z, Z), bool); own = np.full((Z, Z), -1, np.int32); al = np.zeros_like(im); no = np.zeros_like(im)
    for j in np.where(page == p)[0]: x, y = int(ch[j, 13]), int(ch[j, 14]); r = np.s_[y - 1:y + ny[j] + 1, x - 1:x + nx[j] + 1]; own[r] = j if alive[j] else -2; al[r] = hue[j]; no[r] = ch[j, 9:12]
    s = pg == p; im[py[s], px[s]] = TR[s]; ok[py[s], px[s]] = tg[s]; log('fireflies removed', fireflies(im, ok, own)); spread(im, ok, own, 48, own >= 0); log('filled'); im = denoise(np.ascontiguousarray(im), al, no)
    # padding must copy the denoised edge, then empty space is filled so compression does not bleed darkness into charts
    core = np.zeros((Z, Z), bool); core[py[s], px[s]] = True; core &= ok; ok = core; spread(im, ok, own, 48, own >= 0); ok |= own >= 0; spread(im, ok, None, 4); enc(np.maximum(im, 0)).tofile(W + '/page%d.out' % p); log('page', p, 'mean light %.3f' % im[own >= 0].mean(), 'buried %.1f%%' % (100 * (~tg[s]).mean()))
enc(VR).tofile(W + '/verts.out'); json.dump({'log': [LG, 1 / K], 'ref': ref, 'max': mxl, 'device': dt, 'seconds': time.time() - t0}, open(W + '/result.json', 'w')); log('done, max light %.2f' % mxl, 'ref', ref)
