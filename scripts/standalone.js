import fs from 'node:fs'
const read=p=>fs.readFileSync('dist/'+p,'utf8')
let html=read('index.html').replace(/<script [^>]*src="([^"]+)"><\/script>/,(_,p)=>'<script type="module">'+read(p).replaceAll('</script','<\\/script')+'</script>').replace(/<link rel="stylesheet"[^>]*href="([^"]+)">/,(_,p)=>'<style>'+read(p)+'</style>')
fs.writeFileSync('Deuda.html',html)
