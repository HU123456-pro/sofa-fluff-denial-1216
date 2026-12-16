import {deflateSync} from 'node:zlib'
import {mkdirSync,writeFileSync} from 'node:fs'
const S=3,N=1024*S, canvas=new Uint32Array(N*N)
function fill(points,color){
  let lo=N,hi=0, edges=[]
  for(let i=0;i<points.length;i++){
    let [x,y]=points[i], [u,v]=points[(i+1)%points.length]
    if(y===v)continue
    lo=Math.min(lo,y*S);hi=Math.max(hi,y*S)
    edges.push([Math.min(y,v)*S,Math.max(y,v)*S,x*S,y*S,(u-x)/(v-y)])
  }
  for(let row=Math.max(0,Math.ceil(lo));row<Math.min(N,hi);row++){
    let xs=[]
    for(let [a,b,x,y,k] of edges)if(row>=a&&row<b)xs.push(Math.round(x+(row-y)*k))
    xs.sort((a,b)=>a-b)
    for(let j=1;j<xs.length;j+=2){
      let l=Math.max(0,xs[j-1]),r=Math.min(N,xs[j])
      if(l<r)canvas.fill(color,row*N+l,row*N+r)
    }
  }
}
function oval(x,y,a,b,c,w=0,angle=0){
  const co=Math.cos(angle),si=Math.sin(angle)
  function ring(d,col){
    let p=[]
    for(let i=0;i<64;i++){
      let u=(a+d)*Math.cos(i*Math.PI/32),v=(b+d)*Math.sin(i*Math.PI/32)
      p.push([x+u*co-v*si,y+v*co+u*si])
    }
    fill(p,col)
  }
  if(w)ring(w,ink)
  ring(0,c)
}
// Each group after the starting point is a quadratic control and endpoint.
function path(c,w,x,y,...args){
  let pts=[[x,y]]
  for(let i=0;i<args.length;i+=4){
    let [a,b,u,v]=args.slice(i,i+4)
    for(let j=1;j<=20;j++){
      let t=j/20,h=1-t
      pts.push([h*h*x+2*h*t*a+t*t*u,h*h*y+2*h*t*b+t*t*v])
    }
    x=u;y=v
  }
  if(c!==null)fill(pts,c)
  if(w)for(let i=1;i<pts.length;i++){
    let [a,b]=pts[i-1],[u,v]=pts[i],k=w/(Math.hypot(u-a,v-b)||1)
    let dx=(b-v)*k,dy=(u-a)*k
    fill([[a+dx,b+dy],[u+dx,v+dy],[u-dx,v-dy],[a-dx,b-dy]],ink)
    oval(u,v,w,w,ink)
  }
}
function save(){
  const raw=Buffer.alloc(3073*1024)
  for(let y=0;y<1024;y++)for(let x=0;x<1024;x++){
    let r=0,g=0,b=0
    for(let j=0;j<S;j++)for(let i=0;i<S;i++){
      let v=canvas[(y*S+j)*N+x*S+i]
      r+=v>>16;g+=v>>8&255;b+=v&255
    }
    let p=y*3073+1+x*3
    raw[p]=r/9;raw[p+1]=g/9;raw[p+2]=b/9
  }
  function word(n){let b=Buffer.alloc(4);b.writeUInt32BE(n>>>0);return b}
  function chunk(name,data){
    const bytes=Buffer.concat([Buffer.from(name),data])
    let crc=-1
    for(let b of bytes){
      crc^=b
      for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)
    }
    return Buffer.concat([word(data.length),bytes,word(~crc)])
  }
  const header=Buffer.concat([word(1024),word(1024),Buffer.from([8,2,0,0,0])])
  const dir=process.env.PREVIEW_DIR||'/output'
  mkdirSync(dir,{recursive:true})
  writeFileSync(dir+'/entry.png',Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),
    chunk('IHDR',header),chunk('IDAT',deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]))
}

const ink=0x401e2a,fur=0xffbd48,light=0xffe5a1,amber=0xca5923,snow=0xfffff8
const line=(...p)=>path(null,6,...p)
canvas.fill(0x88d9d6)
path(0xc83c52,7,-40,338,432,172,1060,177,1044,612,1050,1070,490,1200,-42,1050)
for(let i=0;i<5;i++){
 const x=i*274-26
 path(null,4,x,270-x*.08,x+48,539,x+60,719)
 oval(x+27,462,15,19,0x932e48,5)
}
oval(160,923,345,256,0xfc7964,9)
oval(957,954,379,288,0xfb7360,9)
function wool(x,y,r){
 oval(x,y,r,r*.72,0xc7dbea)
 for(let k=0;k<7;k++){
   let a=k*6.28/7
   oval(x+r*.71*Math.cos(a),y+r*.51*Math.sin(a),r*(.36+k%3*.07),r*.39,0xc7dbea)
 }
 for(let k=0;k<7;k++){
   let a=k*6.28/7
   oval(x+r*.67*Math.cos(a),y+r*(.5*Math.sin(a)-.13),r*(.36+k%3*.07),r*.39,snow)
 }
 oval(x,y-r*.13,r*.72,r*.51,snow)
}
for(let j=0;j<20;j++)wool(j*55,731+57*Math.cos(j*4),92)
for(let j=0;j<26;j++)wool((j*j*73+61)%1040,j*26,9+j%3*12)
// Chest and sash
oval(598,880,322,403,fur,9)
path(light,0,400,620,370,784,469,848,443,813,468,796,495,894,627,953,597,902,615,868,746,898,780,616)
path(0x007777,8,352,547,582,655,831,522,845,608,801,670,746,767,593,809,408,748,352,547)
// Pendulous ears
path(amber,9,417,192,219,124,166,439,101,684,303,583,431,475,417,192)
path(amber,9,751,146,957,73,970,424,977,592,835,519,780,479,751,146)
path(fur,9,301,407,272,113,570,106,846,58,853,375,941,600,621,664,266,677,301,407)
for(let [x,y] of [[452,348],[717,323]]){
 oval(x,y,49,61,snow,6,.12)
 oval(x+15,y-12,32,44,ink)
 oval(x+24,y-34,11,12,snow)
 oval(x+5,y-2,5,5,snow)
}
line(398,263,425,218,470,239)
line(669,221,715,185,750,223)
oval(407,446,47,19,0xff8a48)
oval(802,401,41,17,0xff8a48)
oval(606,512,184,129,light,0,-.09)
path(ink,4,515,423,538,379,676,394,731,419,615,498,505,471,515,423)
oval(579,415,36,11,0x996065,0,-.14)
// Gloss along the bridge and two recessed nostrils
oval(567,411,13,4,snow,0,-.14)
oval(561,448,18,10,0x210f20,0,.42)
oval(667,436,18,10,0x210f20,0,-.49)
line(615,486,627,522,618,545)
line(503,541,561,568,618,545,699,556,727,509)
// Sworn testimony
path(fur,9,422,920,359,703,215,610,100,576,111,739,139,906,251,949)
oval(201,655,125,119,fur,8,-.31)
for(let [x,y] of [[91,616],[141,553],[215,548],[278,591]]){
 oval(x,y,47,63,light,6,-.28)
 oval(x,y,23,32,0x71333a,0,-.28)
}
oval(202,691,77,53,0x71333a,0,-.3)
oval(189,664,54,52,0x71333a)
oval(760,842,136,94,light,8)
line(715,839,691,872,710,901)
line(792,841,771,872,791,901)
// Cover split down the front
path(0xff785e,8,-20,813,235,947,513,911,761,932,1050,756,1050,940,1040,1100,500,1110,-20,1050)
fill([[45,853],[300,904],[398,882],[470,928],[584,892],[651,913],[995,805],[815,945],[706,941],[553,1010],[444,962],[369,987],[200,931]],ink)
for(let j=0;j<14;j++)wool(305+j*32,914+25*Math.cos(j*8),46)
for(let j=0;j<6;j++)wool(356+j*81,161-52*Math.sin(j*.65),82+j%3*10)
// Upholstery thread dragged up with the paw
for(let side of [-1,1]){
 for(let j=0;j<7;j++){
   let x=510+side*(232+32*j),y=951-13*j
   path(null,3,x,y,x-2,y+13,x+side*11,y+23)
 }
}
path(null,3,282,958,163,1030,140,974,126,929,180,951,212,969,155,980,60,1004,28,921)
path(null,3,761,954,920,1035,913,981,908,942,875,962,837,996,984,960)
wool(153,770,33)
wool(193,798,12)
wool(272,587,15)
// A strip of coral upholstery snagged between the raised toes.
path(0xff785e,3,169,592,182,572,180,548,157,523,158,492,171,505,181,490,172,521,198,545,204,574,169,592)
path(null,2,166,497,138,460,162,445,178,435,179,453,172,468,160,448)
wool(161,439,13)
wool(539,977,54)
wool(643,1000,21)
wool(50,912,29)
wool(947,863,22)
wool(88,344,37)
wool(951,80,20)
wool(194,170,15)
for(let [x,y] of [[552,503],[528,519],[562,525],[689,480],[671,506],[702,496]])
 oval(x,y,4,4,0xc48343)
for(let [x,y] of [[500,692],[552,731],[620,706],[686,688],[584,769],[742,657]])
 oval(x,y,10,10,0x69cdc1)
path(null,4,41,524,25,484,49,448)
path(null,3,77,507,65,482,77,461)
path(null,4,883,471,933,442,922,386)
save()
