import {stripTypeScriptTypes} from 'node:module';
import {cpSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
mkdirSync('out',{recursive:true});
cpSync('web','out',{recursive:true});
for(const file of ['domain','catalog','engine','intake','dashboard','editor']){
  const js = stripTypeScriptTypes(readFileSync('src/'+file+'.ts','utf8'));
  writeFileSync('out/'+file+'.js',js.replaceAll(".ts'",".js'"));
}
