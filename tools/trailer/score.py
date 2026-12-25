"""The trailer's score and its mix with the car. Everything is made here from sines and noise; needs only numpy.
Called by tools/trailer/sound.mjs with a job file: python tools/trailer/score.py job.json

A song in A major at about 100 beats a minute, in the shape of the film. Night city: rain, voices, a bus, and the hook alone on a worn
electric piano. The parked car: nearly nothing, the key, a muffled bass and a rise. The drop: bass, drums, chords and the hook on a full synth, the grid
bent by a hair where a cut is off it. Black: silence. Title: the home chord, for the first time. After it only the street."""
import sys, os, json, wave, functools, numpy as np
J = json.load(open(sys.argv[1], encoding='utf8')); sr = 48000; D = J['total']; n = int(round(D*sr)); E = min(J['titleAt'], D); shots = J['shots']
r = np.random.default_rng(23); t = np.arange(n)/sr; hz = lambda m: 440*2**((m-69)/12); ss = lambda x: np.clip(x, 0, 1)**2*(3-2*np.clip(x, 0, 1)); db = lambda x: 10**(x/20)
def fast(k):                                                                         # a length the FFT likes
    while True:
        m = k
        for p in (2, 3, 5):
            while m % p == 0: m //= p
        if m == 1: return k
        k += 1
def shape(x, f_gain):
    k = x.shape[-1]; N = fast(k+4800); return np.fft.irfft(np.fft.rfft(x, N)*f_gain(np.fft.rfftfreq(N, 1/sr)+1e-6), N)[..., :k]
def band(x, lo, hi, w=.25): return shape(x, lambda f: 1/(1+np.exp(np.clip(-np.log2(f/lo)/w, -60, 60)))/(1+np.exp(np.clip(np.log2(f/hi)/w, -60, 60))))
@functools.lru_cache(4)
def kcurve(N):
    z = np.exp(-2j*np.pi*(np.fft.rfftfreq(N, 1/sr)+1e-6)/sr); f = lambda b, a: np.abs((b[0]+b[1]*z+b[2]*z*z)/(a[0]+a[1]*z+a[2]*z*z))
    return f((1.53512485958697, -2.69169618940638, 1.19839281085285), (1, -1.69065929318241, .73248077421585))*f((1, -2, 1), (1, -1.99004745483398, .99007225036621))
def kweight(x):                                                                      # what loudness meters listen through
    N = fast(x.shape[-1]+4800); return np.fft.irfft(np.fft.rfft(x, N)*kcurve(N), N)[..., :x.shape[-1]]
def lufs(x, gate=True, weighted=False):
    y = x if weighted else kweight(x); h = sr//10; m = y.shape[1]//h
    if m < 4: return -0.691+10*np.log10((y*y).mean(1).sum()+1e-12)
    p = (y[:, :m*h]**2).reshape(2, m, h).mean(2).sum(0); p = np.convolve(p, np.ones(4)/4, 'valid'); q = p
    if gate:
        q = p[p > 10**((-70+.691)/10)]
        if not len(q): return -120.
        q = q[q > q.mean()*.1]
    return -0.691+10*np.log10(q.mean()+1e-12)
Z = lambda: np.zeros((2, n))
def put(buf, at, s, g=1., pan=0.):
    i = int(round(at*sr)); s = np.atleast_2d(s)
    if i < 0: s = s[:, -i:]; i = 0
    k = min(n-i, s.shape[1])
    if k <= 0: return
    a = (pan+1)*np.pi/4; w = (np.cos(a)*1.414, np.sin(a)*1.414) if s.shape[0] == 1 else (1, 1)
    for c in (0, 1): buf[c, i:i+k] += s[min(c, s.shape[0]-1), :k]*g*w[c]
def reverb(x, secs, rate, lo, hi, late=.0):
    k = int(secs*sr); q = np.arange(k)/sr; h = band(r.standard_normal((2, k))*np.exp(-q*rate)*np.clip((q-late)/.012, 0, 1), lo, hi); h /= np.sqrt((h*h).sum(1, keepdims=True)); N = fast(n+k); return np.fft.irfft(np.fft.rfft(x, N)*np.fft.rfft(h, N), N)[:, :n]
def noise(sec, lo, hi, ch=2): x = band(r.standard_normal((ch, int(sec*sr))), lo, hi); return x/np.abs(x).max()
def tail(k, a=.004, z=.02): q = np.arange(k); return np.clip(q/(a*sr), 0, 1)*np.clip((k-q)/(z*sr), 0, 1)
def level(x, target, a=0., b=None):                                                  # stems are set by loudness, since nobody listens here
    y = x[:, int(a*sr):int((b if b else D)*sr)]; l = lufs(y) if y.shape[1] > sr//2 else -120
    if l > -100: x *= db(target-l)
    return x

# ---- reading the film
E = min(J['titleAt'], D); BK = J['blackAt'] if J.get('blackAt') is not None else E; ST = J['sting'] if J.get('sting') is not None else D
ign = next((i for i, s in enumerate(shots) if s.get('engineStart') is not None), None); beatful = J.get('dropAt') is not None and BK-J['dropAt'] > 2; B0 = J['dropAt'] if beatful else BK
A2 = max(0, B0-2.4)                                                                  # where the city falls silent: the first close-up of the parked car
if ign is not None and shots[ign]['start'] < B0:
    i = ign
    while i and shots[i-1].get('off') and shots[i-1].get('close'): i -= 1
    A2 = shots[i]['start']; KEY = shots[ign]['start']+shots[ign]['engineStart']+.46
else: KEY = A2
inner = sorted({s['start'] for s in shots if B0+.3 < s['start'] < BK-.2})
# ---- the grid: sixteenths from the drop. 100 bpm unless the cuts clearly want something near it
def fit(bpm):
    s = 15/bpm; cost = ((bpm-100)/1.2)**2
    for c in inner+[BK]:
        x = (c-B0)/s; k = round(x); cost += ((x-k)*s/.025)**2+(0 if k % 4 == 0 else .6 if k % 2 == 0 else 1.6)
    return cost
bpm = min(np.arange(95, 106.01, .05), key=fit) if beatful else 100.; s16 = 15/bpm; anchors = [(0, B0)]
for c in inner+[BK]:
    k = int(round((c-B0)/s16))
    if beatful and k > anchors[-1][0]+1: anchors.append((k, c))
AK, AT = map(np.array, zip(*anchors)); KE = int(AK[-1])
def T(k):
    if k <= 0: return B0+k*s16
    if k >= KE: return AT[-1]+(k-KE)*s16
    return float(np.interp(k, AK, AT))
SW = .17*s16; Ts = lambda k: T(k)+(SW if k % 2 else 0)                                # a little swing on the off sixteenths
hits = {k: c for k, c in anchors[1:-1]}; lifts = [k for k in range(64, KE-40, 64)]; lift = min(lifts, key=lambda k: abs(k/KE-.62)) if lifts else 10**6
KB0 = int(np.ceil(B0/(16*s16)-.2))                                                    # bars before the drop
# the chords, a bar each; the home chord, A, is kept for the title
CH = [(38, (57, 61, 64, 66)), (37, (56, 59, 64, 68)), (42, (57, 61, 64, 68)), (40, (57, 59, 62, 66)), (35, (57, 61, 62, 66)), (37, (56, 59, 64, 68)), (38, (57, 61, 64, 66)), (40, (57, 62, 66, 68))]
# the hook: (sixteenth, note, length), eight bars
HOOK = [(2, 73, 2), (4, 76, 3), (7, 78, 6), (14, 76, 2), (16, 73, 3), (19, 71, 6), (26, 68, 2), (28, 71, 5), (34, 73, 2), (36, 76, 3), (39, 81, 6), (46, 80, 2), (48, 78, 4), (52, 76, 4), (56, 71, 7),
        (66, 74, 2), (68, 78, 3), (71, 76, 6), (78, 74, 2), (80, 73, 3), (83, 71, 6), (90, 73, 2), (92, 76, 5), (98, 78, 2), (100, 76, 3), (103, 73, 6), (110, 71, 2), (112, 71, 3), (115, 69, 9)]
MAJ = [0, 2, 4, 5, 7, 9, 11]
def third(m): o, p = divmod(m-9, 12); i = MAJ.index(p)-2; return 9+12*(o+(i < 0))+MAJ[i % 7]-(24 if i < 0 else 0)      # a third below, in A

# ============ instruments
@functools.lru_cache(None)
def saw(m, ms, fc0, fcb, fall, drive=1.5, det=0., seed=0):                           # a saw through a closing low-pass, written as its harmonics
    k = int(ms/1000*sr); q = np.arange(k)/sr; f = hz(m); fc = fcb+fc0*np.exp(-q*fall); out = np.zeros(k); rr = np.random.default_rng(seed+m)
    for d in ((-det, det) if det else (0,)):
        g = f*2**(d/1200); ph = rr.uniform(0, 6.28)
        for h in range(1, int(min(40, max(1200, 2.6*(fc0+fcb))/g))+1): out += np.sin(2*np.pi*g*h*q+ph*h)/h/np.sqrt(1+(h*g/fc)**4)
    return np.tanh(out*drive)/drive*tail(k, .003, .012)
@functools.lru_cache(None)
def epiano(m, sec=3.2, hard=1.):                                                     # a struck tine: one sine bends another, the bend dies first
    k = int(sec*sr); q = np.arange(k)/sr; f = hz(m); body = np.sin(2*np.pi*f*q+1.5*hard*np.exp(-q*3.2)*np.sin(2*np.pi*f*q)); tine = np.sin(2*np.pi*f*q+.9*hard*np.exp(-q*14)*np.sin(2*np.pi*f*7*q))
    return (body*np.exp(-q*(.75+f/900))+.35*tine*np.exp(-q*(1.2+f/500))+.25*np.sin(4*np.pi*f*q)*np.exp(-q*2.6))*(1-np.exp(-q*500))*tail(k, .001, .25)
def boom(sec, f0, f1, bend, fall, d=1.6): q = np.arange(int(sec*sr))/sr; return np.tanh(d*np.sin(2*np.pi*(f1*q+(f0-f1)*(1-np.exp(-q*bend))/bend)))*np.exp(-q*fall)*tail(len(q), .002, min(.1, sec/4))
def dec(sec, fall): return np.exp(-np.arange(int(sec*sr))/sr*fall)*tail(int(sec*sr), .0006, min(.05, sec/4))
def swell(at, sec, lo, hi, g, power=3): k = int(sec*sr); put(air, at-sec, noise(sec, lo, hi)[:, :k]*np.linspace(0, 1, k)**power*tail(k, .01, .008), g)
def pad_note(buf, m, a, b, g, up=.5, down=.6, bright=900):
    i0, i1 = max(0, int((a-up/2)*sr)), min(n, int((b+down/2)*sr))
    if i1-i0 < 100: return
    q = np.arange(i0, i1)/sr; e = ss((q-a+up/2)/up)*ss((b+down/2-q)/down); f = hz(m)
    for c in (0, 1):
        v = np.zeros(len(q)); w = np.arange(8192)/8192*2*np.pi; table = sum(np.sin(w*h)/h/np.sqrt(1+(h*f/bright)**4) for h in range(1, 11) if h*f < bright*5 or h == 1); bend = .05*np.sin(2*np.pi*.6*q+c*1.6)
        for d in ((-8, 3) if c else (-3, 8)): v += np.interp(f*2**(d/1200)*q+r.random()+bend/2/np.pi, w/2/np.pi, table, period=1)
        buf[c, i0:i1] += v*e*g
def sing(buf, notes, g=1., open_=1., glide=.020):                                    # one voice that slides from note to note: (start, end, midi)
    if not notes: return
    i0, i1 = int(notes[0][0]*sr), min(n, int((notes[-1][1]+.2)*sr)); q = np.arange(i0, i1)/sr; mid = np.full(len(q), float(notes[0][2])); amp = np.zeros(len(q)); fc = np.full(len(q), 800.); prev = notes[0][2]
    for (a, b, m) in notes:
        i = max(0, int(a*sr)-i0); x = q[i:]-a; mid[i:] = m+(prev-m)*np.exp(-x/glide); prev = m; vib = np.clip((x-.28)/.3, 0, 1); mid[i:] += .16*vib*np.sin(2*np.pi*5.3*x); fc[i:] = 850+open_*(2700*np.exp(-x*5.5)+500*np.sin(np.minimum(np.pi, x*5)))
        amp[i:] = np.where(q[i:] < b, .78+.32*np.exp(-x*9), (.78+.32*np.exp(-(b-a)*9))*np.exp(-np.maximum(0, q[i:]-b)/.045))*np.where(x < .010, .35+.65*np.clip(x/.010, 0, 1), 1)
    amp *= np.clip((q-notes[0][0])/.008, 0, 1)*np.clip((q[-1]-q)/.02, 0, 1); w = np.hanning(481); amp = np.convolve(amp, w/w.sum(), 'same')
    f = hz(mid); ph = np.cumsum(f)/sr*2*np.pi; out = np.zeros((2, len(q)))
    for c in (0, 1):
        for d in ((-7, 2) if c else (-2, 7)):
            p = ph*2**(d/1200)
            e1 = np.exp(1j*(p+d)).astype(np.complex64); e = e1.copy(); ratio = ((f/fc)**4).astype(np.float32)
            for h in range(1, 15): out[c] += e.imag/(h*np.sqrt(1+h**4*ratio)); e *= e1
        out[c] += .55*np.sin(ph/2)+.25*np.sin(ph)
    buf[:, i0:i1] += np.tanh(out*amp*.7)*g
tape_eq = lambda x: band(x, 150, 3400, .3)
def wobble(x):                                                                       # worn tape: the speed wanders
    d = .0011*np.sin(2*np.pi*.62*t)+.0005*np.sin(2*np.pi*1.9*t+1)+.00006*np.sin(2*np.pi*7.3*t); return np.stack([np.interp(t-d-.002, t, c) for c in x])
memory, pads, kick, snare, hats, bass, low_b, chop, stab, lead, ep, air, acc, end, under = (Z() for _ in range(15))

# ============ the city: drizzle, distance, drops on stone, voices, a bus
def slow(period, lo, hi): k = int(D/period)+3; return np.interp(t, np.arange(k)*period, r.uniform(lo, hi, k))
w = r.standard_normal((2, n)); drizzle = band(w, 1100, 8200); drizzle /= drizzle.std(); far = band(r.standard_normal((2, n)), 55, 300); far /= far.std(); amb = drizzle*.5*slow(3, .7, 1)+far*.9*slow(5, .5, 1)
for _ in range(int(D*9)): k = 2400; q = np.arange(k); put(amb, r.uniform(0, D), np.sin(2*np.pi*r.uniform(1300, 4800)*q/sr*(1+q/k*.12))*np.exp(-q/r.uniform(90, 420))*tail(k, .0005, .005), r.uniform(.3, 2.2), r.uniform(-.9, .9))
amb *= db(-36-lufs(amb))*np.interp(t, [0, max(.1, A2-.2), A2+.3, max(A2+.4, B0-.1), B0+.1, BK, BK+.01, E, E+1.5, D+.1], [1.1, 1.1, .75, .75, .55, .55, .4, .4, .7, .8])*(1+1.2*ss((t-ST)/.05))
VOW = [(730, 1090), (270, 2290), (530, 1840), (570, 840), (300, 870), (660, 1720), (490, 1350)]; talk = Z(); streets = [(s['start'], s['start']+s['dur'], 1.7 if 'crowd' in s['id'] or s.get('sound') == 'crowd' else .8) for s in shots if s['kind'] == 'walk' and s['start'] < A2 or s.get('sting')]
for a, b, g in streets:                                                              # vowels without words, from many throats
    for v in range(16):
        base = r.choice([r.uniform(95, 150), r.uniform(170, 250)]); x = a-r.uniform(0, .8); pan = r.uniform(-.9, .9); near_ = r.uniform(.3, 1)
        while x < b:
            if r.random() < .22: x += r.uniform(.3, 1.1); continue
            ln = r.uniform(.09, .26); k = int(ln*sr); q = np.arange(k)/sr; f = base*2**(r.uniform(-3, 4)/12)*(1-.25*q); F1, F2 = VOW[r.integers(7)]; ph = 2*np.pi*np.cumsum(f)/sr; o = np.zeros(k)
            for h in range(1, int(2600/base)): o += np.sin(ph*h)*(1/(1+((h*base-F1)/90)**2)+.45/(1+((h*base-F2)/130)**2)+.02)
            put(talk, x, o*np.sin(np.pi*q/ln)**.7, g*near_, pan); x += ln+r.uniform(.0, .06)
    i0, i1 = int(a*sr), int(b*sr); talk[:, :i0] *= 1 if a else 0
gate = np.zeros(n)
for a, b, _ in streets: gate = np.maximum(gate, ss((t-a+.25)/.3)*ss((b+.25-t)/.3))
talk = band(talk*gate, 180, 2300)
if streets: talk *= db(-35-lufs(talk)); talk = talk*.5+reverb(talk, 1.5, 3.8, 200, 2300, .01)*1.0
walks1 = [s for s in shots if s['kind'] == 'walk' and s['start']+s['dur'] <= A2+.1]; busy = next((s for s in walks1 if s.get('sound') == 'bus' or 'bus' in s['id'] or 'decker' in s['id']), None) or (walks1[min(1, len(walks1)-1)] if walks1 and not any(s.get('log') for s in walks1) else None)
bus = Z()
if busy:                                                                             # a double decker goes by: four slow cylinders, tyres on wet road
    c = busy['start']+busy['dur']*.5; x = (t-c)*7.5; dist = np.hypot(x, 5.5); g = (5.5/dist)**1.4*ss((t-c+4.5)/2)*ss((c+4.5-t)/2); dop = 343/(343+7.5*x/dist); ph = 2*np.pi*np.cumsum(27.*dop*(1+.05*np.sin(.9*(t-c))))/sr
    o = sum(np.sin(ph*h+h*h)*(1.0 if h % 2 == 0 else .55)/(1+(h/5.5)**2) for h in range(1, 28))*(1+.25*np.sin(ph/2)); ty = band(r.standard_normal(n), 500, 3800); o = o/o.std()+.42*ty/ty.std(); p = np.pi/4*(1+.85*x/dist); bus = np.stack([np.cos(p), np.sin(p)])*o*g; bus *= db(-28-lufs(bus[:, max(0, int((c-1.2)*sr)):int((c+1.2)*sr)], False))
city = amb+talk+bus

# ============ night city: the hook on a worn electric piano, a chord a bar
walkb = [b for b in range(-KB0, 0) if T(b*16) < A2-.6]; H0 = -KB0*16
for b in walkb:
    root, notes = CH[(b+KB0) % 8]; a = T(b*16)
    for m in (root,)+notes: pad_note(pads, m, max(a, 0), min(a+16*s16, A2+.3), .9 if m == root else .5, 1.0, 1.1, 620)
    for j, m in enumerate((root,)+notes[:3]):
        if a+.06*j > .15: put(memory, a+.028*j, epiano(m, 3.2, .5), .42, -.4+.25*j)
for q, m, ln in HOOK+[(q+128, m, ln) for q, m, ln in HOOK]:
    a = T(H0+q)+r.uniform(-.006, .010)
    if .15 < a < A2-.35: put(memory, a, epiano(m, 3.2, 1.), 1.*r.uniform(.85, 1), .15); put(memory, a, epiano(m+12, 2.2, .4), .16, -.3)
put(memory, max(.0, A2-.02), epiano(76, 3.2, .6), .5)                                  # one note left hanging over the first close-up
memory = tape_eq(wobble(memory)); k = int(D*sr); crackle = Z()
for _ in range(int(A2*7)): put(crackle, r.uniform(0, A2), noise(.004, 1500, 7000, 1)*np.linspace(1, 0, int(.004*sr))**2, r.uniform(.1, 1)**2, r.uniform(-.6, .6))
memory += crackle*.10

# ============ the parked car: the key, then the band is heard through a wall
def riff(b, nxt):                                                                    # the bass line: (sixteenth, semitones, length, weight)
    root = CH[b % 8][0]; six = 9 if b % 8 in (0, 6) else 10
    return ([(0, 0, 2.6, 1), (3, 0, .6, .5), (6, 12, .9, .8), (7, 0, 1.8, .9), (10, 7, 1.6, .85), (12, six, .9, .7), (13, 12, .7, .6), (14, six, .8, .7), (15, nxt-root-1, .9, .8)] if b % 2 == 0 else
            [(0, 0, 1.8, 1), (2, 0, .6, .5), (4, 12, .6, .55), (5, 7, .8, .6), (7, 0, 1.8, .95), (10, 0, .8, .7), (11, 12, .8, .8), (12, 7, 1.6, .8), (14, nxt-root+(2 if nxt < root else -2), .8, .75), (15, nxt-root+(1 if nxt < root else -1), .9, .8)])
def play_bass(buf, k0, k1, bright, g=1., phrase=0):
    for k in range(k0, k1):
        b = (k//16+phrase) % 8; root = CH[b][0]; nxt = CH[(b+1) % 8][0]
        for q, up, ln, v in riff(b, nxt):
            if q == k % 16 and T(k)+ln*s16 <= T(k1)+.01: put(buf, Ts(k), saw(root+up, int(ln*s16*1000), bright*(.6+.5*v)*(1.35 if up == 12 else 1), 240, 11, 1.8, 4.), v*g)
if beatful and B0 > 1:
    k0 = int(np.ceil((KEY+.45-B0)/s16/4)*4)
    if k0 < -4: play_bass(under, max(k0, -48), -2, 150, 1., 0)
    for k in range(max(k0, -48), -4, 4): put(under, T(k), boom(.3, 120, 50, 34, 11), .7)
    x = min(4.0, max(1.2, B0-KEY)); under *= np.interp(t, [B0-x-.5, B0-.4], [.35, 1]); swell(B0, x, 350, 9500, .9, 2.4)
    q = np.arange(int(x*sr))/sr; put(air, B0-x, np.sin(2*np.pi*(180*q+np.cumsum(520*(q/x)**2)/sr))*(q/x)**2.2*tail(len(q), .02, .01), .10)

# ============ the groove
kq = boom(.30, 150, 52, 38, 10, 1.9)+.22*np.pad(noise(.008, 1200, 7000, 1)[0]*np.linspace(1, 0, int(.008*sr)), (0, int(.30*sr)-int(.008*sr))); side = np.ones(n)
ce = functools.lru_cache(None)(lambda k: sum(np.where(np.arange(k)/sr >= d, np.exp(-(np.arange(k)/sr-d)*(150 if d < .02 else 15)), 0) for d in (0, .010, .022))); K = int(.34*sr)
snares = [noise(.34, 900, 7500)[:, :K]*ce(K)*tail(K, .0008, .04)*.8+noise(.34, 1800, 9000)[:, :K]*dec(.34, 21)[:K]*.5+boom(.34, 290, 186, 40, 17, 1.2)[:K]*.55 for _ in range(4)]
shut = [noise(.045, 7000, 15000, 1)[0]*dec(.045, 85) for _ in range(6)]; opened = [noise(.26, 6200, 14500, 1)[0]*dec(.26, 13) for _ in range(3)]; shake = [noise(.07, 4200, 11000, 1)[0]*np.sin(np.pi*np.linspace(0, 1, int(.07*sr))**.6)**2 for _ in range(6)]
toms = [boom(.42, f*1.7, f, 22, 8, 1.4) for f in (160, 128, 98, 78)]
def bow(at, d):
    i = int(at*sr); k = min(n-i, int(.26*sr)); q = np.arange(max(0, k))/sr
    if k > 0: side[i:i+k] = np.minimum(side[i:i+k], 1-d*np.exp(-(q/.10)**2)*np.clip(q/.004, 0, 1))
KICK = [{0: 1, 7: .75, 10: .9}, {0: 1, 3: .5, 7: .75, 10: .9, 15: .45}]; CHOP = [(2, .7), (3, 1), (6, .8), (9, .6), (11, 1), (14, .8)]; STAB = [[(0, 2.6, 1), (10, 1.4, .8)], [(3, 1.4, .8), (10, 3.5, 1)]]
if beatful:
    play_bass(bass, 0, KE, 1150)
    for k in range(KE):
        at, st, b = Ts(k), k % 16, k//16; full = k >= lift; root, notes = CH[b % 8]; stop = lift-4 <= k < lift or k >= KE-4    # the drummer's fill, a beat long, before the second half and before black
        if not stop:
            if st in KICK[b % 2]: v = KICK[b % 2][st]; put(kick, at, kq, v); bow(at, .42*v)
            if st in (4, 12): put(snare, at, snares[b % 4], 1)
            if st in (9, 15) and b % 2: put(snare, at, snares[b % 3], .16)
        else:
            j = k-(lift-4 if k < lift else KE-4)
            if j == 0: put(kick, at, kq, 1); bow(at, .4)
            put(snare, at, snares[j], .55+.15*j); put(snare, at, toms[j], .9, .5-.33*j)
        if st % 2 == 0: put(hats, at, shut[k % 6], .8 if st % 4 == 2 else .55, .25)
        if st == 14 or full and st % 4 == 2: put(hats, at, opened[b % 3], .5 if full else .6, .2)
        put(hats, at, shake[k % 6], (.55 if st % 4 == 2 else .28)*(1.3 if full else 1), -.4)
        for q, v in CHOP:                                                              # a damped, picked chord on the off sixteenths
            if q == st:
                for j, m in enumerate(notes[1:]): put(chop, at+.004*j, saw(m+12, 95 if q % 4 != 3 else 150, 2600, 500, 26, 1.1, 0.), v*.5, .5 if b % 2 else -.5)
        for q, ln, v in STAB[b % 2]:
            if q == st:
                for j, m in enumerate(notes): put(stab, at, saw(m, int(min(ln*s16, T(KE)-at)*1000), 2300 if full else 1700, 420, 6.5, 1.1, 8.), v*.4, (j-1.5)*.4); put(ep, at+.006*j, epiano(m, 1.6, 1.1), v*.5, (1.5-j)*.3)
        if st == 0:
            for m in notes: pad_note(pads, m+(12 if full else 0) if m < 62 else m, at, min(T(k+16), T(KE)), .5, .10, .25, 1500 if full else 1100)
    tune = [(T(q+z*128) if (q+z*128) % 2 == 0 else Ts(q+z*128), min(Ts(q+z*128+ln)-.012, T(KE)), m) for z in range(1+KE//128) for q, m, ln in HOOK if q+z*128 < KE-3]
    sing(lead, tune)
    for a, b_, m in tune: put(ep, a, epiano(m+12, 1.6, .7), .45, .2)
    if lift < KE: sing(lead, [(a, b_, third(m)) for a, b_, m in tune if a >= T(lift)-.01], .55, .7)
    # cuts: not a blow each time. The drop and the second half get metal; the others a brass push on the chord, in turn left and right
    for i, (k, c) in enumerate([(0, B0)]+sorted(hits.items())):
        big = k in (0, lift); root, notes = CH[(k//16) % 8]
        if big or k % 64 == 0: put(air, c, noise(2.0, 2800, 14000)*dec(2.0, 2.2), .9 if big else .5)
        put(acc, c, boom(.7 if big else .4, 120, 46, 18, 4.5 if big else 8), .9 if big else .42)
        for m in notes: put(acc, c, saw(m+12, 260 if not big else 600, 3400, 300, 9, 1.2, 9.), .17 if big else .12, .55*(-1)**i)
    if lift < KE: swell(T(lift), 1.2, 900, 10000, .45)
# ============ the title: home
rest = min(ST, D)-E; TITLE = (33, 45, 52, 59, 61, 64, 68)
if rest > .3:
    put(end, E, kq, .9); put(end, E, boom(2.4, 78, 55, 20, 1.6, 1.2), .55); put(end, E, noise(2.2, 2600, 12000)*dec(2.2, 2.0), .10)
    for j, m in enumerate(TITLE): pad_note(end, m, E+.03, E+max(.6, rest-1.3), .11 if m < 50 else .085, .05, 1.9, 1200); put(end, E+.012*j, epiano(m, 3.2, 1.), .24, (j-3)*.2)
    sign = [(E+.6+q*s16*1.0, m) for q, m in ((0, 73), (2, 76), (5, 81))]                # the hook's first step, answered at last
    for a, m in sign:
        if a < E+rest-.8: put(end, a, epiano(m, 3.2, 1.), .34, .1); put(end, a, epiano(m+12, 2.6, .6), .12, -.2)

# ============ the band's own mix: each part to a loudness, then rooms
raw = pads.copy(); 
for x in (bass, chop, pads, stab): x *= side
if beatful:
    i = int(B0*sr); L1 = lufs(pads[:, i:int(BK*sr)]); L0 = lufs(pads[:, :max(sr, int(min(A2, B0)*sr))]); pads[:, i:] *= db(-27.5-L1) if L1 > -100 else 1; pads[:, :i] *= db(-31-L0) if L0 > -100 else 1
    for x, l in ((bass, -18.5), (kick, -21), (snare, -20.5), (hats, -28), (chop, -28), (stab, -26), (ep, -27), (lead, -19)): level(x, l, B0, BK)
    if KEY+.6 < B0: level(under, -25, KEY+.4, B0)
elif lufs(pads) > -100: level(pads, -28)
if A2 > 1: level(memory, -24.5, 0, A2)
if rest > 1: level(end, -15.5, E, E+min(rest, 2.5))
peak = lambda x, l: x*(db(l)/max(1e-9, np.abs(x).max())); acc = peak(acc, -10); air = peak(air, -14)
echo = Z(); dl = int(3*s16*sr)
for i in range(1, 4): y = np.roll(lead*.8+chop*.5, dl*i, 1); y[:, :dl*i] = 0; echo += (y[::-1] if i % 2 else y)*.36**i
room = reverb(snare*.5+hats*.1+stab*.4+acc*.35+chop*.3, 1.1, 6.0, 250, 6500, .006); hall = reverb(memory*.9+pads*.25+lead*.30+ep*.25+echo*.3, 3.6, 1.9, 160, 4800, .018)
drums = np.tanh((kick+snare+hats)*1.4)/1.4; music = drums+np.tanh(bass*2)/2+chop+stab+ep+pads+lead+echo*.5+memory+under+acc+air+room*.5+hall*.55
wide = music*(1-ss((t-BK)/.012))                                                        # black: everything stops, rooms too
last = (end*.8+reverb(end, 4.2, 1.5, 150, 5200, .015)*.45)*(1-ss((t-ST+.45)/.45) if ST < D else 1)
music = band(wide+last, 27, 18500, .12)
i = int((BK+.03)*sr); j = int((E-.002)*sr)
if BK < E: music[:, i:j] = 0; music[:, i-240:i] *= np.linspace(1, 0, 240)                 # filters spread a little either way; not into the black

if beatful and A2 > 2:                                                               # the city act sits well under the groove, whatever is in it
    down = float(np.clip(lufs((music+city)[:, int(B0*sr):int(BK*sr)])-6.5-lufs((music+city)[:, :int(A2*sr)]), -14, 6)); g1 = 1+(db(down)-1)*(1-ss((t-A2)/1.6)); music *= g1; city *= g1

# ============ the car
car, road = Z(), Z(); info = {}
for s in shots:
    for buf, key in ((car, 'own'), (road, 'road')):
        f = os.path.join(J['dir'], s['id']+'.'+key+'.f32')
        if s.get('log') and os.path.exists(f):
            x = np.fromfile(f, '<f4').reshape(-1, 2).T.astype(float); k = min(int(s['dur']*sr), n)
            if key == 'own':
                L = lufs(x[:, :k], False); g = 0.
                if L > -60:
                    act3 = beatful and B0-.01 <= s['start'] < BK; target = -18.5 if act3 else -22 if s.get('engineStart') is None else -20
                    g = float(np.clip((.7 if act3 else 1)*(target-L), -9, 12))         # quiet shots come up, loud ones down, seven tenths of the way
                info[s['id']] = {'gain': g}; put(buf, s['start'], x, db(g))
            else: L2 = lufs(x[:, :k], False); put(buf, s['start'], x, db(np.clip(-26-L2, -8, 9) if L2 > -60 else 0))
fade = np.where((t > BK) & (t < E), 1-.65*ss((t-BK)/.05), 1)*np.where((t >= E) & (t < ST), .45, 1); fade = np.convolve(np.pad(fade, 240, mode='edge'), np.ones(481)/481, 'valid')
car *= fade; road *= fade; both = band(car+road, 32, 19000, .12)
hop = sr//100; m = n//hop+1; tt = np.arange(m)*hop/sr
def env(x, sm):
    y = np.pad((x*x).mean(0), (0, m*hop-n)).reshape(m, hop).mean(1); w = np.hanning(sm+2)[1:-1]; return 10*np.log10(np.convolve(np.pad(y, sm, mode='edge'), w/w.sum(), 'same')[sm:-sm]+1e-10)
low = band(music, 1, 150, .16); high = band(music, 5200, 60000, .16); mid = music-low-high; carmid = band(both, 150, 5200, .16)
MARGIN = .5; C, Mu = env(carmid, 24), env(mid, 60)
need = np.clip(Mu+MARGIN-C, 0, 4.5)*ss((C+42)/12)                                       # the middle, where an engine lives, makes room; kick, bass and hats only bow
q = np.convolve(np.pad(need, 20, mode='edge'), np.hanning(27)[1:-1]/np.hanning(27).sum(), 'same')[20:-20]; up = lambda x: np.interp(t, tt, x)
ducked = low*db(-up(np.minimum(2, q*.25)))+mid*db(-up(q))+high*db(-up(np.minimum(2.5, q*.35)))+city
mixed = ducked+both; mixed *= np.clip(t/.25, 0, 1)*ss((D-t-.02)/(.35 if ST < D else min(1.6, max(.3, rest*.35))))

# ============ out: -14 LUFS, true peak under -1.5 dB, found by a look-ahead limiter on four-times oversampled peaks
def peaks(x):
    N = fast(n+4800); X = np.fft.rfft(x, N); Y = np.zeros((2, N*2+1), complex); Y[:, :X.shape[1]] = X; Y[:, X.shape[1]-1] *= .5; y = np.abs(np.fft.irfft(Y, N*4)*4)[:, :n*4]; return y.reshape(2, n, 4).max(2).max(0)
P0 = None
def limit(x, top, g0):
    global P0
    if P0 is None: P0 = peaks(x)
    x = x*g0; p = np.pad(P0*g0, (0, -n % 16), mode='edge').reshape(-1, 16).max(1); g = np.minimum(1, top/np.maximum(p, 1e-9)); W = 18
    lo = np.lib.stride_tricks.sliding_window_view(np.pad(g, W, constant_values=1.), 2*W+1).min(1); w = np.hanning(2*W+1)[1:-1]; k = len(w)//2
    rel = lo.copy(); c = np.exp(-16/sr/.09)
    for i in range(1, len(rel)): rel[i] = min(lo[i], 1-(1-rel[i-1])*c)
    y = np.convolve(np.pad(rel, k, mode='edge'), w/w.sum(), 'valid'); return x*np.interp(np.arange(n), np.arange(len(y))*16+8, y), y
G = -14-lufs(mixed); top = db(-1.6)
for _ in range(3): y, gr = limit(mixed, top, db(G)); e = -14-lufs(y); G += e; 
y, gr = limit(mixed, top, db(G))
q24 = np.clip(np.round(y.T*8388607), -8388608, 8388607).astype('<i4'); raw = q24.reshape(-1, 1).view(np.uint8).reshape(-1, 4)[:, :3].tobytes(); w = wave.open(J['out'], 'wb'); w.setnchannels(2); w.setsampwidth(3); w.setframerate(sr); w.writeframes(raw); w.close()

# ============ measurements
print(f"score: city to {A2:.2f}s, engine at {KEY:.2f}s, groove {B0:.2f}-{BK:.2f}s at {bpm:.2f} bpm, second half from {T(lift):.2f}s, title {E:.2f}s; furthest cut from the even grid {max([abs(B0+k*s16-c) for k, c in anchors])*1000:.0f} ms, tempo bent at most {max([abs((anchors[i+1][1]-anchors[i][1])/((anchors[i+1][0]-anchors[i][0])*s16)-1) for i in range(len(anchors)-1)] or [0])*100:.1f}%")
g = db(G); KY, KM, KC, KR = kweight(y), kweight(ducked)*g, kweight(both)*g, kweight(road)*g; cm = carmid*g; mm = band(ducked, 150, 5200, .16)*g
seg = lambda x, a, b: x[:, int(a*sr):int(b*sr)]; rms = lambda x: 10*np.log10((x*x).mean(1).sum()+1e-12)-.691
def click(x, at):                                                                    # sharpest corner within 25 ms of the cut against those in the half second round it
    i = int(at*sr); d = np.abs(np.diff(x[:, max(0, i-sr//2):i+sr//2], 2)).max(0); c = min(i, sr//2); near = d[max(0, c-1200):c+1200].max(); k = len(d)//480; return near/(np.percentile(d[:k*480].reshape(k, 480).max(1), 90)+1e-4)
ig = shots[ign] if ign is not None else None
if ig: print(f"engine start: starter {rms(seg(KC, KEY-.42, KEY-.04)):.1f} LUFS, first second of running {rms(seg(KC, KEY, KEY+1)):.1f} LUFS, silence before it {rms(seg(KY, KEY-1, KEY-.5)):.1f} LUFS")
if beatful:
    h0, h1 = int(B0*sr), int(BK*sr); hook = band((lead*db(-up(q)))[:, h0:h1], 450, 2500); rest_ = band(mixed[:, h0:h1], 450, 2500)-hook; print(f"hook against everything else at 450-2500 Hz while driving: {10*np.log10((hook**2).mean()/(rest_**2).mean()):+.1f} dB")
print('shot            start   all LUFS   car    traffic  music(ducked by)  car-music all / 150-5200 Hz   duck   corner at cut (car)')
rows = []
for s in shots:
    a, b = s['start'], min(D, s['start']+s['dur']); h = s['id'] in info; o = dict(id=s['id'], start=a, all=rms(seg(KY, a, b)), music=rms(seg(KM, a, b)), corner=float(click(both, a)) if a > .5 else 0)
    if h: o.update(car=rms(seg(KC, a, b)), road=rms(seg(KR, a, b)), ratio=rms(seg(KC, a, b))-rms(seg(KM, a, b)), midratio=rms(seg(cm, a, b))-rms(seg(mm, a, b)), duck=float(q[int(a*100):int(b*100)].mean()), gain=info[s['id']]['gain'])
    rows.append(o); print(f"{s['id']:<14} {a:6.2f}   {o['all']:6.1f}  "+(f"{o['car']:6.1f}  {o['road']:6.1f}   {o['music']:6.1f}            {o['ratio']:+5.1f} / {o['midratio']:+5.1f}             {o['duck']:4.1f}   " if h else f"     -       -   {o['music']:6.1f}                -                       -   ")+f"{o['corner']:5.2f}")
if BK < E: print(f"black: {rms(seg(KY, BK+.05, E-.01)):.1f} LUFS")
print(f"limiter: at most {-20*np.log10(gr.min()):.1f} dB, over 1 dB for {(gr < .891).mean()*100:.1f}% of the time; samples at full scale {int((np.abs(y) > .999).sum())}; peak {20*np.log10(np.abs(y).max()):.2f} dB, oversampled {20*np.log10(peaks(y).max()):.2f} dBTP; loudness {lufs(y):.2f} LUFS; last 50 ms {20*np.log10(np.abs(y[:, -2400:]).max()+1e-9):.0f} dB")
json.dump({'bpm': float(bpm), 'beat': [B0, BK], 'shots': rows}, open(os.path.join(J['dir'], 'report.json'), 'w'), indent=1)
if '--stems' in sys.argv or os.environ.get('STEMS'):
    for nm, x in (('music', music*g), ('ducked', ducked*g), ('car', both*g)):
        w = wave.open(os.path.join(J['dir'], nm+'.wav'), 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr); w.writeframes((np.clip(x.T, -1, 1)*32767).astype('<i2').tobytes()); w.close()
