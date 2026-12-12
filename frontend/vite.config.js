import {readdirSync,readFileSync} from 'node:fs'
import { defineConfig } from 'vite'
export default defineConfig({
 // Keep the offline HTML independent of a server and of CDN availability.
 plugins:[{
  name:'local-pdf-resources',
  resolveId(id){if(id==='virtual:pdf-resources')return '\0'+id},
  load(id){
   if(id!=='\0virtual:pdf-resources')return
   const resources={}
   for(const folder of ['cmaps','standard_fonts']){
    const base=new URL('./node_modules/pdfjs-dist/'+folder+'/',import.meta.url)
    for(const file of readdirSync(base)){
     if(/\.(bcmap|pfb|ttf)$/.test(file))resources[file]=readFileSync(new URL(file,base)).toString('base64')
     if(file.startsWith('LICENSE'))resources[folder+'/'+file]=readFileSync(new URL(file,base),'utf8')
    }
   }
   return 'export default '+JSON.stringify(resources)
  }
 }],
 build: {target:'es2022',rollupOptions:{output:{inlineDynamicImports:true}}}
})
