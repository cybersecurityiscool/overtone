import base64,gzip,textwrap,subprocess
subprocess.run(['python3','build.py'],check=True)
w=lambda b:'\n'.join(textwrap.wrap(base64.b64encode(b).decode(),100))
o=open('installer.head').read()+'__HTML__\n'+w(gzip.compress(open('../overtone.html','rb').read(),9,mtime=0))+'\n__END_HTML__\n__ICON__\n'+w(open('icon.icns','rb').read())+'\n__END_ICON__\n__SWIFT__\n'+open('main.swift').read()+'__END_SWIFT__\n'
open('../install_overtone.sh','w').write(o);print('sh',len(o))
