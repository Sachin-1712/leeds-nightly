"""Original score for the driving trailer: the slow piano and pad of score.py, joined by a pulse, soft kick and bass while the car drives.
python tools/score2.py out.wav seconds driveFrom driveTo"""
import sys, numpy as np, wave
out, D, A0, A1 = sys.argv[1], *map(float, sys.argv[2:5]); sr = 48000; n = int(D*sr); r = np.random.default_rng(5); t = np.arange(n)/sr
def band(x, lo, hi, w=.25):
    f = np.fft.rfftfreq(len(x), 1/sr)+1e-6; g = 1/(1+np.exp(-(np.log2(f/lo))/w))/(1+np.exp((np.log2(f/hi))/w)); return np.fft.irfft(np.fft.rfft(x)*g, len(x))
def norm(x): return x/np.abs(x).max()
def slow(period, lo, hi):
    k = int(D/period)+3; p = r.uniform(lo, hi, k); return np.interp(t, np.arange(k)*period, p)
L, R = np.zeros(n), np.zeros(n)
for c, buf in ((0, L), (1, R)):
    buf += .050*norm(band(r.standard_normal(n), 900, 7500))*slow(3, .7, 1)          # drizzle
    buf += .060*norm(band(r.standard_normal(n), 60, 260))*slow(5, .5, 1)            # city air
    buf += .040*norm(band(r.standard_normal(n), 260, 1100)*slow(.23, .15, 1)*slow(1.7, .4, 1))  # crowd murmur
for _ in range(int(D*7)):                                                            # drops
    i = r.integers(0, n-2400); f = r.uniform(1400, 5200); d = np.exp(-np.arange(2400)/r.uniform(90, 420))*np.sin(2*np.pi*f*np.arange(2400)/sr)*r.uniform(.002, .014); p = r.random(); L[i:i+2400] += d*(1-p); R[i:i+2400] += d*p
wetL, wetR = np.zeros(n), np.zeros(n); hz = lambda m: 440*2**((m-69)/12)
def pad(m, a, b, g):
    s = np.zeros(n); e = np.clip((t-a)/3.2, 0, 1)*np.clip((b-t)/3.8, 0, 1); e = e*e*(3-2*e); w = [0, 0]
    for det in (-.06, -.02, .03, .07):
        f = hz(m+det); ph = r.uniform(0, 6.28); v = sum(np.sin(2*np.pi*f*h*t+ph*h)/h**1.9 for h in range(1, 7)); w[det > 0] = w[det > 0]+v
    return g*e*w[0], g*e*w[1]
def key(m, at, g):
    i = int(at*sr); k = min(n-i, sr*7)
    if k <= 0: return
    q = np.arange(k)/sr; f = hz(m); s = sum(np.sin(2*np.pi*f*h*(1+.0004*h*h)*q)*np.exp(-q*(.55+.42*h))/h**1.35 for h in range(1, 9))*(1-np.exp(-q*260)); p = .35+.3*((m % 12)/12); wetL[i:i+k] += g*s*(1-p); wetR[i:i+k] += g*s*p
bars = 7.6; prog = [(38, 57, 62, 65), (34, 58, 62, 65), (41, 57, 60, 65), (36, 55, 60, 64), (43, 58, 62, 67), (34, 58, 62, 69), (45, 57, 61, 64), (38, 57, 62, 66)]
i = 0
while i*bars < D:
    ch = prog[i % len(prog)] if (i+1)*bars < D-2 else prog[-1]; a = i*bars; lift = .55+.45*min(1, a/(D*.55))
    for j, m in enumerate(ch):
        x, y = pad(m, a-1.5, a+bars+2.2, (.050 if j == 0 else .026)*lift); wetL += x; wetR += y
    for q, m in ((0, ch[1]+12), (1.9, ch[3]+12), (3.3, ch[2]+12), (5.2, ch[3]+(14 if i % 2 else 12))): key(m, a+q+r.uniform(-.02, .03), .075*lift*r.uniform(.8, 1))
    i += 1
# ---- the drive: 96 beats a minute, roots of the same chords
beat = 60/96; dry = np.zeros(n); pl, pr = np.zeros(n), np.zeros(n); amt = lambda at: np.clip((at-A0)/6+.35, 0, 1)*(1 if at < A1 else 0)
def put(buf, at, s):
    i = int(at*sr); k = min(n-i, len(s))
    if k > 0: buf[i:i+k] += s[:k]
kq = np.arange(int(.42*sr))/sr; kick = np.sin(2*np.pi*(46*kq+38*(1-np.exp(-kq*28))/28))*np.exp(-kq*9)*(1-np.exp(-kq*900))
hq = np.arange(int(.09*sr))/sr; bq = np.arange(int(.5*sr))/sr
at, j = A0, 0
while at < A1:
    root = prog[int(at//bars) % len(prog)][0]; root = root-12 if root > 40 else root; g = amt(at)
    if j % 2 == 0: put(dry, at, kick*.30*g)
    f = hz(root+(12 if j % 8 == 7 else 0)); b = sum(np.sin(2*np.pi*f*h*bq)*np.exp(-bq*(5+2.2*h))/h for h in range(1, 7))*(1-np.exp(-bq*400)); put(dry, at, b*.115*g*(1 if j % 2 else .8))
    h = band(r.standard_normal(len(hq)), 6500, 14000)*np.exp(-hq*(60 if j % 4 != 2 else 26)); put(pl if j % 2 else pr, at+beat/4, h*.020*g)
    if j % 2 == 0:
        m = prog[int(at//bars) % len(prog)][1+(j//2) % 3]+12; s = sum(np.sin(2*np.pi*hz(m)*h*bq)*np.exp(-bq*(7+3*h))/h for h in (1, 2, 3)); put(wetL if j % 4 else wetR, at+beat/2, s*.030*g)
    at += beat/2; j += 1
for c in (A0,):                                                                      # a breath in before the car moves off
    k0 = int(1.9*sr); x = band(r.standard_normal(k0), 500, 6000)*np.linspace(0, 1, k0)**3; put(pl, c-1.9, x*.05); put(pr, c-1.9, x[::-1][::-1]*.05)
bq2 = np.arange(int(3.5*sr))/sr; put(dry, A1, (np.sin(2*np.pi*(33*bq2+22*(1-np.exp(-bq2*5))/5))*np.exp(-bq2*1.3))*.42)   # the title lands
L += dry+pl; R += dry+pr
k = int(3.6*sr); e = np.exp(-np.arange(k)/sr*1.9)
def rev(x):
    h = band(r.standard_normal(k)*e, 180, 4200); h /= np.sqrt((h*h).sum()); N = len(x)+k; return np.fft.irfft(np.fft.rfft(x, N)*np.fft.rfft(h, N), N)[:len(x)]
L += wetL*.7+rev(wetL)*.33; R += wetR*.7+rev(wetR)*.33
env = np.clip(t/1.5, 0, 1)*np.clip((D-t)/2.6, 0, 1); S = np.stack([L*env, R*env], 1); S = np.tanh(S/np.abs(S).max()*1.25)*.80
w = wave.open(out, 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr); w.writeframes((S*32767).astype('<i2').tobytes()); w.close(); print(out, round(D, 1), 's rms', round(float(np.sqrt((S*S).mean())), 3))
