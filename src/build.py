b=lambda f:open(f).read()
h='<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Overtone</title><style>'+b('style.css')+'</style></head><body>'+b('body.html')+'<script>'+''.join(b(f) for f in['engine.js','music.js','ui.js','tracker.js','main.js'])+'</script></body></html>'
open('../overtone.html','w').write(h);print(len(h))
