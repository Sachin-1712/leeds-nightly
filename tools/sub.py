# exact text replacement helper for scripted edits: every pattern must match exactly once
def sub(f,L):
    s=open(f,encoding='utf-8-sig').read()
    for a,b in L:
        assert s.count(a)==1,(f,s.count(a),a[:90])
        s=s.replace(a,b)
    open(f,'w',encoding='utf8',newline='').write(s)
