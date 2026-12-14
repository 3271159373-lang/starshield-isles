const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const sharp = require('sharp');
process.chdir(__dirname);
const pages=process.argv.includes('--pages');

async function atlas(file, grid) {
  const {data,info}=await sharp(file).raw().toBuffer({resolveWithObject:true});
  const {width,height}=info;
  const w=width/grid,h=height/(grid===4&&file.includes('icons')?4:3);
  const frames=[];
  for(let row=0;row<Math.round(height/h);row++){
    for(let col=0;col<grid;col++){
      let l=width,t=height,r=0,b=0;
      for(let y=Math.round(row*h);y<Math.round((row+1)*h);y++){
        for(let x=Math.round(col*w);x<Math.round((col+1)*w);x++){
          if(data[(width*y+x)*4+3]<96)continue;
          l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x);b=Math.max(b,y);
        }
      }
      frames.push([l,t,r-l+1,b-t+1]);
    }
  }
  return frames;
}
async function build(){
  const files={},frames={};
  const sheets={knight:4,props:3,tiles:4,icons:4,foes:4};
  const sizes={knight:928,props:936,tiles:1320,icons:552,foes:1120,
    world:1720,meadow:1640,lava:1640,cover:1280,emblem:760};
  if(pages)fs.mkdirSync('../assets',{recursive:true});
  for(const name of [...Object.keys(sheets),'world','meadow','lava','cover','emblem']){
    const file=path.join('art',name+'.png');
    if(sheets[name])frames[name]=await atlas(file,sheets[name]);
    const image=sharp(file);
    const {width,height}=await image.metadata();
    const bytes=await image.resize({width:sizes[name],withoutEnlargement:true})
      .webp({quality:sheets[name]?88:84,alphaQuality:93,effort:5}).toBuffer();
    let src;
    if(pages){
      const version=crypto.createHash('sha256').update(bytes).digest('hex').slice(0,10);
      src='assets/'+name+'-'+version+'.webp';
      fs.writeFileSync('../'+src,bytes);
    }else src='data:image/webp;base64,'+bytes.toString('base64');
    files[name]={src,width,height};
  }
  // The gable extends past its first grid cell. Keep it out of the apple tree.
  frames.tiles[4]=[28,380,349,311];
  frames.tiles[5]=[379,372,341,326];
  const modules=['sound','world','play','fight','paint','scene','interface','menus','controls'];
  const source=modules.map(m=>fs.readFileSync(m+'.js','utf8')).join('\n');
  new Function(source);
  const html=fs.readFileSync('shell.html','utf8')
    .replace('/*SOURCE*/',()=>source)
    .replace('/*ATLAS*/',JSON.stringify(frames))
    .replace('/*IMAGES*/',JSON.stringify(files));
  fs.writeFileSync(pages?'../index.html':'../星盾骑士-碎星岛.html',html);
  console.log('Game size in bytes',Buffer.byteLength(html));
}
build().catch(error=>{console.error(error);process.exitCode=1});
