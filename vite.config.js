import {defineConfig} from 'vite';
import {cpSync,readdirSync, mkdirSync} from 'node:fs';
import {resolve,join} from 'node:path';
const root=resolve('web'),out=resolve('dist');
function copyMedia(){return {name:'copy-interface-media',apply:'build',closeBundle(){
 const src=join(root,'assets'),dest=join(out,'assets');mkdirSync(dest,{recursive:true});
 for(const entry of readdirSync(src,{withFileTypes:true})){
  if(entry.isFile()&&/\.(js|css)$/.test(entry.name))continue;
  cpSync(join(src,entry.name),join(dest,entry.name),{recursive:true});
 }
}}}
export default defineConfig({root,base:'/',publicDir:false,plugins:[copyMedia()],build:{outDir:out,emptyOutDir:true,assetsInlineLimit:0,cssCodeSplit:true}});
