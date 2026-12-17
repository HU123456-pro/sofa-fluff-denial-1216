const {mkdirSync,writeFileSync} = require('node:fs')
const {crc32,deflateSync} = require('node:zlib')

const S=3, W=1024*S, pixels=new Uint8ClampedArray(W*W*3)
const {sin,cos,PI,ceil,min,max}=Math
let seed=71
function random(){seed=seed*16807%2147483647;return seed/2147483647}
function rgb(c){return [c>>16,(c>>8)&255,c&255]}

// Intersect each scanline with the contour and fill alternating spans.
function shape(c,p,opacity=1){
  const stops=Array.isArray(c)?c:[c,c]
  const colors=stops.map(rgb)
  let lo=Infinity,hi=-Infinity
  const spans=[]
  for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
    let x=p[j]*S,y=p[j+1]*S,u=p[i]*S,v=p[i+1]*S
    if(y>v){[x,u]=[u,x];[y,v]=[v,y]}
    lo=min(lo,y); hi=max(hi,v)
    for(let r=max(0,ceil(y-.5));r<min(W,v-.5);r++)
      (spans[r]??=[]).push(x+(u-x)*(r+.5-y)/(v-y))
  }
  spans.forEach((xs,y)=>{
    xs.sort((a,b)=>a-b)
    const t=(y+.5-lo)/(hi-lo)*(colors.length-1),k=Math.floor(t)
    const [a,b,d]=colors[k].map((v,i)=>v+(colors[k+1][i]-v)*(t-k))
    for(let n=0;n<xs.length;n+=2){
      let i=(y*W+max(0,ceil(xs[n]-.5)))*3
      const end=(y*W+min(W,ceil(xs[n+1]-.5)))*3
      for(;i<end;i+=3){
        pixels[i]+=(a-pixels[i])*opacity
        pixels[i+1]+=(b-pixels[i+1])*opacity
        pixels[i+2]+=(d-pixels[i+2])*opacity
      }
    }
  })
}
function oval(c,x,y,w,h=w,angle=0,alpha=1){
  const p=[],steps=max(20,ceil(Math.sqrt(max(w,h))*7))
  for(let i=0;i<steps;i++){
    const a=i*2*PI/steps,u=w*cos(a),v=h*sin(a)
    p.push(x+u*cos(angle)-v*sin(angle),y+u*sin(angle)+v*cos(angle))
  }
  shape(c,p,alpha)
}
function box(c,x,y,w,h,r=0){
  const p=[]
  for(let i=0;i<4;i++)for(let j=0;j<=22;j++){
    const a=(i+j/22)*PI/2
    p.push(x+(i===0||i===3?w-r:r)+r*cos(a),y+(i<2?h-r:r)+r*sin(a))
  }
  shape(c,p)
}
function line(c,w,...p){
  for(let i=0;i<p.length;i+=2){
    let x=p[i],y=p[i+1]
    oval(c,x,y,w/2)
    if(i){
      let u=p[i-2],v=p[i-1],a=Math.atan2(y-v,x-u),dx=w*sin(a)/2,dy=-w*cos(a)/2
      shape(c,[x+dx,y+dy,u+dx,v+dy,u-dx,v-dy,x-dx,y-dy])
    }
  }
}
function smooth(c,...p){
  const q=[],n=p.length
  for(let i=0;i<n;i+=2)for(let j=0;j<20;j++)for(let h=i;h<=i+1;h++){
    const a=p[(h+n-2)%n],b=p[h],d=p[(h+2)%n],e=p[(h+4)%n],t=j/20
    q.push(b+.5*t*(d-a+t*(2*a-5*b+4*d-e+t*(3*b-a-3*d+e))))
  }
  shape(c,q)
}
function star(c,x,y,r){
  shape(c,[x,y-r,x+r*.19,y-r*.21,x+r*.8,y,x+r*.19,y+r*.21,x,y+r,x-r*.19,y+r*.21,x-r*.8,y,x-r*.19,y-r*.21])
}

const ink=0x4d2630,gold=[0xffe190,0xffb746,0xd57723],light=[0xfff0b9,0xffce71,0xea8e31]
const white=0xfffcf0,shadow=0xb35224
box([0xf99969,0xffd683,0xffebbd],0,0,1024,1024)
for(let x=0;x<1024;x+=72)box(0xffbe7a,x,0,4,355)
box(0xaa493a,43,-83,236,267,9)
box(0xffecbe,56,-72,210,242)
box([0x64beba,0xffdc91],74,-50,174,202)
oval(0xfff7c4,128,45,31)
shape(0x348986,[74,114,133,73,164,97,210,61,248,87,248,152,74,152])
line(0x81403c,14,919,103,919,340)
shape(0xfff0ab,[841,51,987,51,1041,214,795,214])
oval(0xffcb73,919,214,124,17)
box([0x195065,0x12314b],-27,291,1090,670,127)
for(let x of [-98,318,734]){
  box([0x91dfc2,0x359996,0x1d5c70],x,298,405,400,69)
  for(let u of [x+90,x+300]){
    oval(0x75c6ad,u,466,15)
    oval(0x226c76,u,461,14)
  }
}
box([0x77ceb2,0x45a3a0,0x14455c],-8,670,1040,266,68)
line(0x6dc2ad,7,0,886,1024,886)
box(0xcb6353,0,960,1024,64)
function puff(x,y,r){
  oval(0xb6c8db,x,y+r*.2,r,r*.66)
  for(let i=0;i<8;i++){
    let a=i*PI/4
    oval([white,white,0xdee1eb],x+r*.66*cos(a),y+r*.42*sin(a),r*(.32+.24*random()))
  }
  oval([white,white,0xe7e6ed],x,y,r*.83,r*.52)
  for(let i=0;i<5;i++){
    let a=i*1.256+r
    oval(white,x+cos(a)*r*.95,y+sin(a)*r*.78,r*.12,r*.07,a)
  }
}
for(let i=0;i<38;i++)puff(random()*1024,670+random()*157,24+random()*62)
oval(0x154557,566,820,334,53,0,.62)
// Tail and haunches
smooth(gold,701,756,809,709,930,538,939,566,972,525,958,635,921,725,801,798)
for(let s of [-1,1]) {
  oval(ink,565+s*145,702,103,134,s*.27)
  oval(gold,565+s*145,702,96,128,s*.27)
}
oval(ink,565,587,182,231)
oval(gold,565,587,174,224)
for(let s of [-1,1]){
  const x=565+s*83
  box(ink,x-61,572,122,255,56)
  box(light,x-55,566,110,253,51)
  oval(ink,x,810,77,53)
  oval(light,x,805,70,51)
  for(let u of [-21,21])oval(0xbd6524,x+u,836,4,16,.08)
}
smooth([0xffdf8c,0xffefbf,0xffc464],430,445,702,445,717,585,680,563,677,666,641,635,575,732,533,661,504,684,468,595,429,622)
box(ink,409,420,314,88,39)
box(0xde4141,416,424,300,73,30)
oval(ink,566,508,41)
oval([0xfff295,0xffad27],566,505,35)
star(white,559,494,15)
// Broad skull and floppy ears
oval(ink,566,309,217,197)
oval(gold,566,309,210,191)
for(let s of [-1,1]){
  function ear(c,k){
    const p=[136,174,216,193,303,339,290,420,215,460,171,404,176,281]
    smooth(c,...p.map((v,i)=>i%2?310+k*(v-310):566+s*(220+k*(v-220))))
  }
  ear(ink,1.05)
  ear([0xffbb46,0xe77a22,0x9f4124],.96)
  const tuft=(c,...p)=>smooth(c,...p.map((v,i)=>i%2?v:566+s*v))
  tuft(0xffad3e,186,203,222,230,268,322,230,279,238,305,204,269)
  tuft(0xb85521,195,330,215,387,239,412,219,409,233,429,199,405)
  let x=566+s*88
  oval(ink,x,293,58,68)
  oval(white,x,294,52,60)
  oval(0x743522,x+15,283,35,45)
  oval(0x301f29,x+18,278,29,38)
  oval(white,x+7,259,12)
  oval(white,x+30,293,5)
  oval(0x8f4226,x-s*24,201,33,9,s*.32)
}
oval(ink,566,421,103,60)
oval(0xffd184,566,416,101,58)
for(let s of [-1,1]){
  oval(ink,566+s*53,387,76,61)
  oval([0xffedbb,0xffdb91],566+s*53,380,77,61)
  for(let [u,v] of [[72,382],[98,390],[81,406]])oval(0xb86936,566+s*u,v,4)
}
smooth([0x51313a,0x221c28],504,340,528,321,600,321,628,340,605,378,566,397,527,378)
oval(0x956463,545,337,23,7,-.14)
// Ruptured coral cushion
smooth(ink,-19,588,74,586,260,531,339,488,356,613,405,830,430,922,290,907,102,960,-18,991)
smooth([0xff9d69,0xed5048,0xa92d47],-16,596,79,594,263,539,329,505,348,620,396,835,415,912,289,897,99,950,-13,978)
shape(ink,[40,672,142,682,114,633,238,690,302,621,282,721,353,702,260,816,222,767,163,847,168,752])
line(0xffbc85,6,0,619,104,605,254,563,317,532,329,642,376,825,394,890,309,882)
for(let i=0;i<8;i++){
  let x=26+i*38
  line(0xffdf94,4,x,632-i*10,x+13,629-i*10)
}
line(ink,5,287,701,323,665,308,638,339,631,351,653)
line(ink,5,132,717,93,747,89,790,54,796,49,770,71,768)
puff(181,721,52)
puff(256,750,59)
puff(208,802,74)
for(let i=0;i<28;i++)puff(random()*1024,932+random()*100,28+random()*60)
for(let i=0;i<25;i++){
  let x=random()*1024,y=random()*611
  if(x<266||x>877||y<95)puff(x,y,8+random()*22)
}
for(let [x,y,r] of [[328,864,46],[261,833,29],[78,873,25],[888,855,54],[942,780,31],[431,413,12],[381,473,7],[741,590,24]])puff(x,y,r)
smooth(0xffcf65,484,154,531,113,518,85,575,110,602,94,596,111,651,153)
puff(501,123,45)
puff(472,434,26)

// Box-filter subpixels, then apply PNG Sub prediction.
const rows=Buffer.alloc(1024*3073)
for(let y=0;y<1024;y++) {
  let pos=y*3073
  rows[pos++]=1
  const prev=[0,0,0]
  for(let x=0;x<1024;x++)for(let k=0;k<3;k++){
    let sum=0
    for(let j=0;j<S;j++)for(let i=0;i<S;i++)sum+=pixels[((y*S+j)*W+x*S+i)*3+k]
    const value=Math.round(sum/(S*S))
    rows[pos++]=value-prev[k]
    prev[k]=value
  }
}
function uint(x){const b=Buffer.alloc(4);b.writeUInt32BE(x);return b}
function chunk(name,data){
  const block=Buffer.concat([Buffer.from(name),data])
  return Buffer.concat([uint(data.length),block,uint(crc32(block))])
}
const png=Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),
  chunk('IHDR',Buffer.concat([uint(1024),uint(1024),Buffer.from([8,2,0,0,0])])),
  chunk('IDAT',deflateSync(rows,{level:9})),chunk('IEND',Buffer.alloc(0))])
const dir=process.env.OUTPUT_DIR || '/output'
mkdirSync(dir,{recursive:true})
writeFileSync(dir+'/entry.png',png)
