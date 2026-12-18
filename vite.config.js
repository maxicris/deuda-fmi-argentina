import {execFile} from 'node:child_process'
export default {
 base:'./',build:{assetsInlineLimit:1000000},
 plugins:[{
  name:'actualizar-fmi',
  configureServer(server){
   const refresh=()=>execFile(process.execPath,['scripts/update.js'],(err)=>{
    if(err)console.warn('FMI no disponible. Se conserva la última lectura.',err.message)
   })
   refresh()
   const timer=setInterval(refresh,86400000)
   server.httpServer?.once('close',()=>clearInterval(timer))
  }
 }]
}
