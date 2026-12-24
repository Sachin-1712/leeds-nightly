"""Original ambient score: rain, street murmur, slow piano over a string pad. python tools/score.py out.wav seconds"""
import sys, numpy as np, wave
out, D = sys.argv[1], float(sys.argv[2]); sr = 48000; n = int(D*sr); r = np.random.default_rng(5); t = np.arange(n)/sr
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
k = int(3.6*sr); e = np.exp(-np.arange(k)/sr*1.9)
def rev(x):
    h = band(r.standard_normal(k)*e, 180, 4200); h /= np.sqrt((h*h).sum()); N = len(x)+k; return np.fft.irfft(np.fft.rfft(x, N)*np.fft.rfft(h, N), N)[:len(x)]
L += wetL*.7+rev(wetL)*.33; R += wetR*.7+rev(wetR)*.33
env = np.clip(t/1.5, 0, 1)*np.clip((D-t)/2.6, 0, 1); S = np.stack([L*env, R*env], 1); S = np.tanh(S/np.abs(S).max()*1.25)*.80
w = wave.open(out, 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr); w.writeframes((S*32767).astype('<i2').tobytes()); w.close(); print(out, round(D, 1), 's rms', round(float(np.sqrt((S*S).mean())), 3))
