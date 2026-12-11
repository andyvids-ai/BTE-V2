// Build a portable single HTML preview; no credentials, no deployment.
import {readFile,writeFile} from 'node:fs/promises';
import {build} from 'esbuild';
const html=await readFile('conditions/index.html','utf8');
const match=html.match(/<script type="module">([\s\S]*?)<\/script>/);
if(!match)throw Error('Missing module script');
const b=await build({stdin:{contents:match[1],resolveDir:process.cwd()+'/conditions',sourcefile:'index.mjs',loader:'js'},bundle:true,write:false,format:'iife',platform:'browser',target:'es2022'});
const js=b.outputFiles[0].text.replace(/<\/script/gi,'<\\/script');
await writeFile('BTE-Conditions-R1-preview.html',html.replace(match[0],()=>'<script>'+js+'</script>'));
