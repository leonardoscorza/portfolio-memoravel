// Execute com node build.cjs após editar os arquivos de origem.
const fs = require('node:fs')
const {execFileSync} = require('node:child_process')
const {gzipSync,gunzipSync} = require('node:zlib')
const {minify} = require('terser')
const read = file => fs.readFileSync(file,'utf8')
async function build(){
 fs.mkdirSync('assets',{recursive:true})
 for(const width of [240,360,540,810,1254]){
  const output='assets/lucas-'+width+'.webp'
  if(!fs.existsSync(output)||fs.statSync(output).mtimeMs<fs.statSync('lucas.png').mtimeMs)
   execFileSync('cwebp',['-quiet','-lossless','-m','6','-resize',String(width),String(width),'lucas.png','-o',output])
 }
 const app=await minify({'app.js':read('app.js'),'desktop.js':read('desktop.js')})
 if(app.error)throw app.error
 fs.writeFileSync('assets/site.min.js',app.code)
 const game=await minify(read('game/play.js'),{output:{comments:/SPDX/}})
 if(game.error)throw game.error
 fs.writeFileSync('game/play.min.js',game.code)
 // Preserve strings, combinadores e espaços em operações de calc().
 const css=read('style.css').replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\/\*[\s\S]*?\*\/|\s*([{};,])\s*|\s+/g,
  (part,separator)=>separator??(part.startsWith('/*')?'':/^\s/.test(part)?' ':part))
 fs.writeFileSync('assets/style.min.css',css)
 const wad=fs.readFileSync('game/freedoom1.wad')
 const gzip=gzipSync(wad,{level:9})
 if(!gunzipSync(gzip).equals(wad))throw Error('Erro na compressão do jogo')
 fs.writeFileSync('game/freedoom1.wad.gz',gzip)
}
build().catch(error=>{console.error(error);process.exitCode=1})
