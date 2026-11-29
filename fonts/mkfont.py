# 筆の字（Yuji Syuku、SIL Open Font License）を、ゲームで使う字だけに絞って woff2 にする。
# 使う字が変わったときだけ作り直す（字の一覧のハッシュで判断）。出力：fonts/yuji.woff2
import glob,hashlib,os,subprocess
D=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # リポジトリの一番上
txt=''
for f in glob.glob(D+'/src/*.js')+[D+'/src/a.html']:
  if f.endswith('artdata.js'): continue
  txt+=open(f,encoding='utf-8').read()
chars=sorted(set(c for c in txt if ord(c)>0x2000)|set(chr(i) for i in range(0x20,0x7f))|set('０１２３４５６７８９＋－！？「」（）・ー〜…'))
s=''.join(chars);h=hashlib.sha1(s.encode()).hexdigest()
out=D+'/fonts/yuji.woff2';hf=D+'/fonts/yuji.hash'
if os.path.exists(out) and os.path.exists(hf) and open(hf).read()==h: raise SystemExit(0)
open(D+'/fonts/chars.txt','w',encoding='utf-8').write(s)
subprocess.run(['pyftsubset',D+'/fonts/YujiSyuku-Regular.ttf','--text-file='+D+'/fonts/chars.txt','--flavor=woff2','--output-file='+out,'--layout-features=*'],check=True)
open(hf,'w').write(h);print('font subset',len(chars),'chars',os.path.getsize(out),'bytes')
