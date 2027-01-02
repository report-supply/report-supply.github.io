/* Supply Card image (Muaz, 31 Dec 2026). Simple professional HD
   1:1 PNG (2160x2160, drawn at 2x), demo10 style approved by
   Muaz: gradient background (trusted blue, unknown grey), white
   panel, status banner, big name, section/number chips,
   description, Like/Dislike real counts, compact info rows
   (one Alt Name, Project/Client, Location, Contact/Channel
   restricted in image), Before joining strip, footer with plain
   QR bottom-left (no border) to the specific supply link and
   text aligned to the QR top/bottom. Note excluded (website
   only). Contact/channel values are NEVER shown on the card.
   Shared by home expanded rows and the single-supply share page.
   QR encoder: fixed version 4, EC level M, byte mode. */
(function(){
"use strict";
/* ---------- QR version 4-M byte-mode encoder ---------- */
var GF_EXP=[],GF_LOG=[];
(function(){var x=1;for(var i=0;i<255;i++){GF_EXP[i]=x;GF_LOG[x]=i;x<<=1;if(x&0x100)x^=0x11d;}for(var j=255;j<512;j++)GF_EXP[j]=GF_EXP[j-255];})();
function gfMul(a,b){return a&&b?GF_EXP[GF_LOG[a]+GF_LOG[b]]:0;}
function rsDivisor(deg){
  var res=[];for(var i=0;i<deg-1;i++)res.push(0);res.push(1);
  var root=1;
  for(var i2=0;i2<deg;i2++){
    for(var j=0;j<res.length;j++){
      res[j]=gfMul(res[j],root);
      if(j+1<res.length)res[j]^=res[j+1];
    }
    root=gfMul(root,2);
  }
  return res;
}
function rsRemainder(data,div){
  var res=div.map(function(){return 0;});
  data.forEach(function(b){
    var factor=b^res.shift();res.push(0);
    div.forEach(function(coef,i){res[i]^=gfMul(coef,factor);});
  });
  return res;
}
function qrMatrix(text){
  var bytes=[];for(var i=0;i<text.length;i++)bytes.push(text.charCodeAt(i)&0xff);
  var bits=[];
  function put(val,len){for(var i=len-1;i>=0;i--)bits.push((val>>>i)&1);}
  put(4,4);put(bytes.length,8);
  bytes.forEach(function(b){put(b,8);});
  var cap=64*8; /* V4-M data codewords */
  put(0,Math.min(4,cap-bits.length));
  while(bits.length%8)bits.push(0);
  for(var pad=0xec;bits.length<cap;pad^=0xec^0x11)put(pad,8);
  var data=[];
  for(var i2=0;i2<bits.length;i2+=8){
    var v=0;for(var j=0;j<8;j++)v=(v<<1)|bits[i2+j];data.push(v);
  }
  var div=rsDivisor(18),blocks=[],ecs=[];
  for(var b=0;b<2;b++){
    var blk=data.slice(b*32,(b+1)*32);
    blocks.push(blk);ecs.push(rsRemainder(blk,div));
  }
  var code=[];
  for(var k=0;k<32;k++)for(var b2=0;b2<2;b2++)code.push(blocks[b2][k]);
  for(var k2=0;k2<18;k2++)for(var b3=0;b3<2;b3++)code.push(ecs[b3][k2]);
  var allBits=[];
  code.forEach(function(c){for(var i3=7;i3>=0;i3--)allBits.push((c>>>i3)&1);});
  for(var r=0;r<7;r++)allBits.push(0); /* remainder bits V4 */
  var size=33,mod=[],fn=[];
  for(var y=0;y<size;y++){mod.push(new Array(size).fill(0));fn.push(new Array(size).fill(false));}
  function set(x,y,v){if(x>=0&&x<size&&y>=0&&y<size){mod[y][x]=v;fn[y][x]=true;}}
  function finder(cx,cy){
    for(var dy=-4;dy<=4;dy++)for(var dx=-4;dx<=4;dx++){
      var d=Math.max(Math.abs(dx),Math.abs(dy));
      set(cx+dx,cy+dy,(d!==2&&d!==4)?1:0);
    }
  }
  for(var i4=0;i4<size;i4++){set(6,i4,i4%2===0?1:0);set(i4,6,i4%2===0?1:0);}
  finder(3,3);finder(size-4,3);finder(3,size-4);
  for(var dy=-2;dy<=2;dy++)for(var dx=-2;dx<=2;dx++)
    set(26+dx,26+dy,Math.max(Math.abs(dx),Math.abs(dy))!==1?1:0);
  /* reserve format areas */
  for(var i5=0;i5<9;i5++){set(8,i5,0);set(i5,8,0);}
  for(var i6=0;i6<8;i6++){set(size-1-i6,8,0);set(8,size-1-i6,0);}
  set(8,size-8,1);
  /* data placement, mask 0 */
  var idx=0;
  for(var right=size-1;right>=1;right-=2){
    if(right===6)right=5;
    for(var vert=0;vert<size;vert++){
      for(var j2=0;j2<2;j2++){
        var x=right-j2;
        var upward=((right+1)&2)===0;
        var yy=upward?size-1-vert:vert;
        if(!fn[yy][x]){
          var bit=idx<allBits.length?allBits[idx++]:0;
          if((x+yy)%2===0)bit^=1;
          mod[yy][x]=bit;
        }
      }
    }
  }
  /* format bits: EC M (00), mask 0 */
  var fdata=0,rem=fdata;
  for(var i7=0;i7<10;i7++)rem=(rem<<1)^(((rem>>>9)&1)*0x537);
  var fbits=((fdata<<10)|rem)^0x5412;
  function fb(i){return (fbits>>>i)&1;}
  for(var i8=0;i8<=5;i8++)set(8,i8,fb(i8));
  set(8,7,fb(6));set(8,8,fb(7));set(7,8,fb(8));
  for(var i9=9;i9<15;i9++)set(14-i9,8,fb(i9));
  for(var i10=0;i10<8;i10++)set(size-1-i10,8,fb(i10));
  for(var i11=8;i11<15;i11++)set(8,size-15+i11,fb(i11));
  set(8,size-8,1);
  return mod;
}
/* ---------- card drawing: professional 1:1 Supply Card ---------- */
function wrap(ctx,text,maxW,maxLines){
  var words=String(text||"").split(/\s+/).filter(Boolean),lines=[],line="";
  words=words.flatMap(function(w){
    if(ctx.measureText(w).width<=maxW)return [w];
    var parts=[],cur="";
    for(var i=0;i<w.length;i++){
      if(ctx.measureText(cur+w[i]).width>maxW&&cur){parts.push(cur);cur=w[i];}
      else cur+=w[i];
    }
    if(cur)parts.push(cur);
    return parts;
  });
  words.forEach(function(w){
    var test=line?line+" "+w:w;
    if(ctx.measureText(test).width>maxW&&line){lines.push(line);line=w;}
    else line=test;
  });
  if(line)lines.push(line);
  if(lines.length>maxLines){
    lines=lines.slice(0,maxLines);
    var last=lines[maxLines-1];
    while(last.length>4&&ctx.measureText(last+"…").width>maxW)last=last.slice(0,-1);
    lines[maxLines-1]=last.replace(/\s+$/,"")+"…";
  }
  return lines;
}
function roundRect(ctx,x,y,w,h,r){
  ctx.beginPath();
  ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);
  ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();
}
function loadImg(src){
  return new Promise(function(res){
    var im=new Image();
    im.onload=function(){res(im);};im.onerror=function(){res(null);};
    im.src=src;
  });
}
function drawMark(x,kind,cx,cy,r,color){
  x.save();x.strokeStyle=color;x.fillStyle=color;x.lineWidth=Math.max(3,r*0.14);
  x.lineCap="round";x.lineJoin="round";
  if(kind==="trusted"){
    x.beginPath();
    for(var i=0;i<24;i++){
      var a=-Math.PI/2+i*Math.PI/12,rr=i%2?r*0.82:r;
      var px=cx+Math.cos(a)*rr,py=cy+Math.sin(a)*rr;
      if(i===0)x.moveTo(px,py);else x.lineTo(px,py);
    }
    x.closePath();x.fill();
    x.strokeStyle="#fff";x.lineWidth=r*0.16;x.beginPath();
    x.moveTo(cx-r*0.42,cy+r*0.02);x.lineTo(cx-r*0.12,cy+r*0.34);x.lineTo(cx+r*0.46,cy-r*0.34);x.stroke();
  }else if(kind==="fraud"){
    x.beginPath();x.arc(cx,cy,r*0.88,0,Math.PI*2);x.stroke();
    x.beginPath();x.moveTo(cx-r*0.62,cy-r*0.62);x.lineTo(cx+r*0.62,cy+r*0.62);x.stroke();
  }else if(kind==="delay"){
    x.beginPath();x.arc(cx,cy,r*0.88,0,Math.PI*2);x.stroke();
    x.beginPath();x.moveTo(cx,cy-r*0.5);x.lineTo(cx,cy);x.lineTo(cx+r*0.42,cy+r*0.24);x.stroke();
  }else if(kind==="bad"){
    x.beginPath();x.moveTo(cx,cy-r*0.9);x.lineTo(cx+r*0.92,cy+r*0.75);x.lineTo(cx-r*0.92,cy+r*0.75);x.closePath();x.stroke();
    x.beginPath();x.moveTo(cx,cy-r*0.28);x.lineTo(cx,cy+r*0.28);x.stroke();
    x.beginPath();x.arc(cx,cy+r*0.52,r*0.07,0,Math.PI*2);x.fill();
  }else if(kind==="unknown"){
    x.beginPath();x.arc(cx,cy,r*0.88,0,Math.PI*2);x.stroke();
    x.font="800 "+Math.round(r*1.25)+"px Manrope,system-ui,sans-serif";
    x.textAlign="center";x.textBaseline="middle";x.fillText("?",cx,cy+r*0.05);
  }else{
    x.beginPath();x.arc(cx,cy,r*0.88,0,Math.PI*2);x.stroke();
    x.beginPath();x.moveTo(cx-r*0.45,cy+r*0.02);x.lineTo(cx-r*0.12,cy+r*0.38);x.lineTo(cx+r*0.5,cy-r*0.4);x.stroke();
  }
  x.restore();
}
function todayText(){
  var m=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  var d=new Date();
  return d.getDate()+" "+m[d.getMonth()]+" "+d.getFullYear();
}
/* opts: {name,tab,label,desc,alt,client,hasNote,number,location,
   contact,channel,like,dislike,likeText,dislikeText,hintText,
   labels,url,logoSrc,scanText,sectionText,labelText,dateText}
   Note text is deliberately NOT drawn (Muaz 31 Dec 2026): too long
   for the image, website only — only its info mark shows. */
function drawIcon(x,kind,cx,cy,s,color){
  x.save();x.strokeStyle=color;x.fillStyle=color;x.lineWidth=s*0.09;
  x.lineCap="round";x.lineJoin="round";
  var u=s/24;function P(a){return a.map(function(v,i){return i%2?cy+(v-12)*u:cx+(v-12)*u;});}
  function line(a){var q=P(a);x.beginPath();x.moveTo(q[0],q[1]);for(var i=2;i<q.length;i+=2)x.lineTo(q[i],q[i+1]);x.stroke();}
  if(kind==="phone"){line([5,4,9,4,11,9,8.5,10.5,10,13,13,15,15,13.5,20,16,20,20,16,20,5,20,4,19,4,15,5,11,7,6,9]);}
  else if(kind==="pin"){x.beginPath();x.arc(cx,cy-s*0.14,s*0.3,Math.PI*0.75,Math.PI*2.25);x.lineTo(cx,cy+s*0.46);x.closePath();x.stroke();x.beginPath();x.arc(cx,cy-s*0.14,s*0.12,0,Math.PI*2);x.stroke();}
  else if(kind==="link"){line([10,14,14,10]);x.beginPath();x.arc(cx-s*0.18,cy+s*0.18,s*0.24,Math.PI*0.5,Math.PI*1.9);x.stroke();x.beginPath();x.arc(cx+s*0.18,cy-s*0.18,s*0.24,Math.PI*1.5,Math.PI*0.9,true);x.stroke();}
  else if(kind==="tag"){line([4,4,13,4,20,11,11,20,4,13,4,4]);x.beginPath();x.arc(cx-s*0.22,cy-s*0.22,s*0.07,0,Math.PI*2);x.fill();}
  else if(kind==="building"){line([6,21,6,4,15,4,15,21]);line([15,10,19,10,19,21]);line([3,21,21,21]);x.beginPath();x.arc(cx-s*0.14,cy-s*0.2,2.2,0,Math.PI*2);x.arc(cx+s*0.05,cy-s*0.2,2.2,0,Math.PI*2);x.arc(cx-s*0.14,cy,2.2,0,Math.PI*2);x.arc(cx+s*0.05,cy,2.2,0,Math.PI*2);x.fill();}
  else if(kind==="ban"){drawMark(x,"fraud",cx,cy,s*0.46,color);}
  else if(kind==="info"){x.beginPath();x.arc(cx,cy,s*0.44,0,Math.PI*2);x.stroke();line([12,11,12,16]);x.beginPath();x.arc(cx,cy-s*0.24,s*0.06,0,Math.PI*2);x.fill();}
  else if(kind==="thumb"||kind==="thumbDown"){
    x.save();if(kind==="thumbDown"){x.translate(cx,cy);x.scale(1,-1);x.translate(-cx,-cy);}
    line([7,21,7,10,12,10,14,3,16,4,15,10,21,10,19,21,7,21]);line([4,10,7,10,7,21,4,21,4,10]);
    x.restore();
  }
  x.restore();
}
function buildCard(opts){
  return loadImg(opts.logoSrc).then(function(logo){
    var W=1080,H=1080,c=document.createElement("canvas");
    c.width=W*2;c.height=H*2; /* HD 2160x2160 */
    var x=c.getContext("2d");x.scale(2,2);
    var L=opts.labels||{};
    var kind=opts.label==="trusted"?"trusted":opts.label==="fraud"?"fraud":
      opts.label==="delay"?"delay":opts.tab==="bad"?"bad":opts.tab==="unknown"?"unknown":"good";
    var theme={
      trusted:{accent:"#1769c9",banner:"#1a6fd4",tint:"#e3eefb",grad:["#0b4ea2","#1a6fd4","#3b9be0"]},
      good:{accent:"#0d7a43",banner:"#0d7a43",tint:"#e2f4e9",grad:["#065f46","#0d7a43","#00b578"]},
      delay:{accent:"#b45309",banner:"#b45309",tint:"#fbeedd",grad:["#8a3c05","#c25e0a","#e08a1e"]},
      bad:{accent:"#c2410c",banner:"#c2410c",tint:"#fff1e6",grad:["#9a3412","#ea580c","#f5b301"]},
      fraud:{accent:"#dc2626",banner:"#dc2626",tint:"#fdecec",grad:["#7f1d1d","#dc2626","#f97316"]},
      unknown:{accent:"#5f6b76",banner:"#5f6b76",tint:"#eef0f2",grad:["#3f4750","#5f6b76","#8a95a1"]}
    }[kind];
    var accent=theme.accent;
    /* vibrant gradient background */
    var bg=x.createLinearGradient(0,0,W,H);
    bg.addColorStop(0,theme.grad[0]);bg.addColorStop(.55,theme.grad[1]);bg.addColorStop(1,theme.grad[2]);
    x.fillStyle=bg;x.fillRect(0,0,W,H);
    x.save();x.globalAlpha=.13;x.fillStyle="#fff";
    [[1020,40,240],[40,1060,280],[1060,820,160]].forEach(function(cir){
      x.beginPath();x.arc(cir[0],cir[1],cir[2],0,Math.PI*2);x.fill();});
    x.restore();
    /* white panel */
    x.save();x.shadowColor="rgba(10,18,30,.28)";x.shadowBlur=36;x.shadowOffsetY=12;
    roundRect(x,48,48,984,984,44);x.fillStyle="#ffffff";x.fill();x.restore();
    var cx=100,cw=880;
    x.textBaseline="middle";
    /* header: logo, site name, subtitle, date pill */
    if(logo)x.drawImage(logo,cx,86,66,66);
    x.textAlign="left";x.fillStyle="#141a21";
    x.font="800 46px Manrope,system-ui,sans-serif";
    x.fillText("Jubail Supply Info",cx+84,110);
    x.fillStyle="#6b7684";x.font="600 25px Manrope,system-ui,sans-serif";
    x.fillText("Good / Bad supplier list — Jubail",cx+84,146);
    var dateText=opts.dateText||todayText();
    x.font="800 25px Manrope,system-ui,sans-serif";
    var dw=x.measureText(dateText).width+42;
    roundRect(x,cx+cw-dw,92,dw,46,23);x.fillStyle=theme.tint;x.fill();
    x.fillStyle=accent;x.textAlign="center";x.fillText(dateText,cx+cw-dw/2,116);
    /* status banner */
    var bannerText={trusted:"TRUSTED SUPPLIER",good:"GOOD SUPPLIER",delay:"DELAY — CAUTION",
      bad:"BAD SUPPLIER — CAUTION",fraud:"FRAUD SUPPLIER — DANGER",unknown:"UNKNOWN SUPPLIER"}[kind];
    roundRect(x,cx,186,cw,72,18);x.fillStyle=theme.banner;x.fill();
    x.fillStyle="#ffffff";x.textAlign="left";x.font="800 36px Manrope,system-ui,sans-serif";
    x.fillText(bannerText,cx+28,224);
    if(kind==="trusted"||kind==="good"){
      x.strokeStyle="#ffffff";x.lineWidth=5;x.lineCap="round";x.lineJoin="round";
      x.beginPath();x.moveTo(cx+cw-58,223);x.lineTo(cx+cw-48,233);x.lineTo(cx+cw-30,210);x.stroke();
    }else drawMark(x,kind,cx+cw-44,222,20,"#ffffff");
    /* rows data (compact dynamic) */
    var rows=[];
    var alts=Array.isArray(opts.alt)?opts.alt:(opts.alt?[opts.alt]:[]);
    alts.filter(Boolean).slice(0,1).forEach(function(a){
      rows.push({k:String(L.alt||"Alt Name").replace(/:\s*$/,""),v:a});});
    if(opts.client)rows.push({k:String(L.client||"Project / Client").replace(/:\s*$/,""),
      v:opts.client+" (payment delaying)",client:true});
    if(opts.specialNote)rows.push({k:String(L.specialNote||"Special Note:").replace(/:\s*$/,""),
      v:String(opts.specialNote),client:true});
    var notAdded=String(L.notAdded||"not added yet");
    notAdded=notAdded.charAt(0).toUpperCase()+notAdded.slice(1);
    rows.push({k:String(L.location||"Location").replace(/:\s*$/,""),
      v:opts.location||notAdded,ph:!opts.location});
    var restricted=(opts.tab==="bad"||opts.tab==="unknown")
      ?(L.restricted||"Contact info & Channel Links are restricted.")
      :(L.restricted&&!/^Contact info/i.test(L.restricted))?L.restricted
      :"Restricted in image — see website";
    rows.push({k:"Contact / Channel",v:restricted});
    /* layout metrics, compact when more rows / desc / long name */
    var nfs=64;x.font="800 "+nfs+"px Manrope,system-ui,sans-serif";
    while(nfs>44&&x.measureText(opts.name).width>cw){nfs-=4;x.font="800 "+nfs+"px Manrope,system-ui,sans-serif";}
    var nameLines=x.measureText(opts.name).width<=cw?[opts.name]:wrap(x,opts.name,cw,2);
    if(nameLines.length>1){nfs=Math.min(nfs,52);x.font="800 "+nfs+"px Manrope,system-ui,sans-serif";
      nameLines=wrap(x,opts.name,cw,2);}
    var desc=opts.desc?String(opts.desc):"";
    var m=rows.length<=2?{gap:20,rowH:64,rowGap:14,likeH:76,beforeH:104,chipH:44}
      :{gap:16,rowH:56,rowGap:12,likeH:68,beforeH:94,chipH:44};
    function totalH(){
      return nameLines.length*(nfs+8)+m.gap+m.chipH+(desc?m.gap+32:0)+m.gap+m.likeH+m.gap
        +rows.length*m.rowH+(rows.length-1)*m.rowGap+m.gap+m.beforeH;
    }
    var avail=826-282; /* banner bottom -> divider */
    var guard=0;
    while(totalH()>avail&&guard++<40){
      if(m.rowH>46)m.rowH-=2;
      else if(m.beforeH>80)m.beforeH-=4;
      else if(m.likeH>58)m.likeH-=2;
      else if(m.gap>10)m.gap-=2;
      else if(m.rowGap>8)m.rowGap-=2;
      else if(nfs>40){nfs-=4;x.font="800 "+nfs+"px Manrope,system-ui,sans-serif";
        nameLines=wrap(x,opts.name,cw,2);}
      else break;
    }
    var y=282;
    /* supplier name */
    x.fillStyle="#141a21";x.textAlign="left";x.font="800 "+nfs+"px Manrope,system-ui,sans-serif";
    nameLines.forEach(function(l){x.fillText(l,cx,y+nfs/2);y+=nfs+8;});
    y+=m.gap;
    /* section + number chips */
    var secText=String(opts.sectionText||(opts.tab==="bad"?"Bad":opts.tab==="unknown"?"Unknown":"Good"));
    var chipText=(secText+(opts.labelText?" · "+opts.labelText:"")).toUpperCase();
    x.font="800 24px Manrope,system-ui,sans-serif";
    var chipW=x.measureText(chipText).width+40;
    roundRect(x,cx,y,chipW,m.chipH,22);x.fillStyle=theme.tint;x.fill();
    x.fillStyle=accent;x.textAlign="center";x.fillText(chipText,cx+chipW/2,y+m.chipH/2+1);
    if(opts.number){
      var numText="#"+opts.number,nw=x.measureText(numText).width+40;
      roundRect(x,cx+chipW+14,y,nw,m.chipH,22);x.fillStyle="#eef0f2";x.fill();
      x.fillStyle="#6b7684";x.fillText(numText,cx+chipW+14+nw/2,y+m.chipH/2+1);
    }
    y+=m.chipH;
    if(desc){
      y+=m.gap;x.textAlign="left";x.fillStyle="#5b6774";
      x.font="600 28px Manrope,system-ui,sans-serif";
      var dline=wrap(x,desc,cw,1)[0]||"";
      x.fillText(dline,cx,y+16);y+=32;
    }
    /* Like / Dislike pills, real counts */
    y+=m.gap;
    var like=opts.like==null?"—":opts.like,dislike=opts.dislike==null?"—":opts.dislike;
    var half=(cw-16)/2;
    roundRect(x,cx,y,half,m.likeH,16);x.fillStyle="#e2f4e9";x.fill();
    roundRect(x,cx+half+16,y,half,m.likeH,16);x.fillStyle="#fdecec";x.fill();
    x.font="800 30px Manrope,system-ui,sans-serif";x.textAlign="center";
    x.fillStyle="#15803d";x.fillText((opts.likeText||"Like")+"  "+like,cx+half/2,y+m.likeH/2+1);
    x.fillStyle="#dc2626";x.fillText((opts.dislikeText||"Dislike")+"  "+dislike,cx+half+16+half/2,y+m.likeH/2+1);
    y+=m.likeH+m.gap;
    /* info rows: label left, value right */
    rows.forEach(function(r){
      roundRect(x,cx,y,cw,m.rowH,14);
      x.fillStyle=r.client?"#f1ebfe":"#fbfcfd";x.fill();
      x.strokeStyle=r.client?"#c4b5fd":"#dfe4ea";x.lineWidth=2;x.stroke();
      x.font="800 27px Manrope,system-ui,sans-serif";
      x.fillStyle=r.client?"#6d28d9":"#3c4652";x.textAlign="left";
      x.fillText(r.k,cx+24,y+m.rowH/2+1);
      var kw=x.measureText(r.k).width;
      x.font="600 27px Manrope,system-ui,sans-serif";
      var val=String(r.v),maxVW=cw-kw-72;
      while(val.length>4&&x.measureText(val).width>maxVW)val=val.slice(0,-1);
      if(val!==String(r.v))val=val.replace(/\s+$/,"")+"…";
      x.fillStyle=r.client?"#4c1d95":r.ph?"#8a95a3":"#222a33";x.textAlign="right";
      x.fillText(val,cx+cw-24,y+m.rowH/2+1);
      y+=m.rowH+m.rowGap;
    });
    y+=m.gap-m.rowGap;
    /* Before joining strip */
    var beforeText={
      trusted:"Salary on time reported; this is not a 100% declaration.",
      good:"Good reports received; confirm salary date before joining.",
      delay:"Salary delay reported; confirm salary date before joining.",
      bad:"Serious salary risk reported; verify office before joining.",
      fraud:"Serious salary risk reported; verify office before joining.",
      unknown:"Status is not confirmed yet. Ask other workers or your friends to confirm."
    }[kind];
    roundRect(x,cx,y,cw,m.beforeH,16);x.fillStyle=theme.tint;x.fill();
    x.beginPath();x.arc(cx+40,y+m.beforeH/2,21,0,Math.PI*2);x.fillStyle=accent;x.fill();
    x.fillStyle="#ffffff";x.font="800 27px Manrope,system-ui,sans-serif";x.textAlign="center";
    x.fillText("i",cx+40,y+m.beforeH/2+1);
    x.textAlign="left";x.fillStyle=accent;x.font="800 27px Manrope,system-ui,sans-serif";
    x.font="600 26px Manrope,system-ui,sans-serif";
    var blines=wrap(x,beforeText,cw-110,2);
    if(blines.length>1){x.font="600 24px Manrope,system-ui,sans-serif";
      blines=wrap(x,beforeText,cw-110,2);}
    x.fillStyle=accent;x.font="800 27px Manrope,system-ui,sans-serif";
    x.fillText("Before joining",cx+78,y+(blines.length>1?24:32));
    x.fillStyle="#222a33";
    x.font="600 "+(blines.length>1?24:26)+"px Manrope,system-ui,sans-serif";
    blines.forEach(function(l,i){
      x.fillText(l,cx+78,y+(blines.length>1?54:64)+i*28);});
    /* footer: divider, QR bottom-left no border, text aligned to QR */
    x.strokeStyle="#dfe4ea";x.lineWidth=2;
    x.beginPath();x.moveTo(cx,838);x.lineTo(cx+cw,838);x.stroke();
    var url=opts.url&&/^https:\/\/report-supply\.github\.io\/supply\//.test(opts.url)
      ?opts.url:"https://report-supply.github.io/";
    var qrSize=128,qrX=cx,qrY=862;
    var mod=qrMatrix(url),n=mod.length,quiet=2,cell=qrSize/(n+quiet*2);
    x.fillStyle="#111111";
    for(var r2=0;r2<n;r2++)for(var col=0;col<n;col++)
      if(mod[r2][col])x.fillRect(qrX+(col+quiet)*cell,qrY+(r2+quiet)*cell,cell+0.6,cell+0.6);
    var tx=cx+qrSize+28,tw=cx+cw-tx;
    var hint=opts.hintText||(opts.tab==="bad"
      ?"If you know another bad supplier, please contact us."
      :"If you know another good supplier, please contact us.");
    var lines=[
      {t:url.replace(/^https:\/\//,""),f:"800 29px Manrope,system-ui,sans-serif",c:accent},
      {t:hint,f:"800 28px Manrope,system-ui,sans-serif",c:"#222a33"},
      {t:"Scan the QR code for full supplier details.",f:"600 26px Manrope,system-ui,sans-serif",c:"#6b7684"},
      {t:"Wrong info? Report it on the website.",f:"600 26px Manrope,system-ui,sans-serif",c:"#6b7684"}
    ];
    lines.forEach(function(ln,i){
      var fs=parseInt(ln.f.match(/(\d+)px/)[1],10);
      x.font=ln.f;
      while(fs>20&&x.measureText(ln.t).width>tw){
        fs-=1;x.font=ln.f.replace(/\d+px/,fs+"px");}
      x.fillStyle=ln.c;x.textAlign="left";
      /* first line top aligns QR top, last line bottom aligns QR bottom */
      x.fillText(ln.t,tx,qrY+16+i*(qrSize-32)/3);
    });
    return new Promise(function(res){c.toBlob(res,"image/png");});
  });
}
/* Preparing progress (Muaz, 31 Dec 2026): tapping Supply Card
   used to look frozen while the HD PNG was drawn/encoded on the
   phone. Show a progress card immediately; the bar eases over
   ~3.2s but is capped below 100% until the real blob exists, and
   only completes (100% + ready text) once generation actually
   finished — never fake success. Minimum ~3s on screen so the
   user can see the file is being prepared, longer if the phone
   is slower. Then the native share sheet / download opens. */
var cardBusy=false;
function shareCard(opts){
  if(cardBusy)return Promise.resolve();
  cardBusy=true;
  var kind=opts.label==="trusted"?"#1769c9":opts.label==="fraud"?"#dc2626":
    opts.tab==="bad"?"#c2410c":opts.label==="delay"?"#b45309":
    opts.tab==="unknown"?"#5f6b76":"#0d7a43";
  var dark=document.documentElement.getAttribute("data-theme")==="dark";
  var ov=document.createElement("div");
  ov.setAttribute("role","status");ov.setAttribute("aria-live","polite");
  ov.style.cssText="position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(10,16,24,.45);backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px)";
  ov.innerHTML='<div style="width:min(340px,100%);box-sizing:border-box;border-radius:14px;padding:20px 20px 18px;background:'+(dark?"#1b222c":"#ffffff")+';color:'+(dark?"#eef2f6":"#141a21")+';box-shadow:0 18px 50px rgba(0,0,0,.35);font-family:Manrope,system-ui,sans-serif;text-align:center">'
    +'<div class="sc-prep-text" style="font-weight:800;font-size:16px;line-height:1.35"></div>'
    +'<div style="margin:16px 0 8px;height:10px;border-radius:99px;overflow:hidden;background:'+(dark?"#2b3542":"#e7edf2")+'">'
    +'<div class="sc-prep-bar" style="height:100%;width:4%;border-radius:99px;background:'+kind+'"></div></div>'
    +'<div class="sc-prep-pct" style="font-weight:800;font-size:13px;color:'+kind+'">0%</div></div>';
  var txt=ov.querySelector(".sc-prep-text"),bar=ov.querySelector(".sc-prep-bar"),pct=ov.querySelector(".sc-prep-pct");
  txt.textContent=opts.preparingText||"Preparing your Supply Card…";
  document.body.appendChild(ov);
  var reduced=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var minMs=reduced?600:3000,start=Date.now(),blob=null,failed=false;
  /* let the overlay paint before the heavy canvas work starts */
  var gen=new Promise(function(res){requestAnimationFrame(function(){requestAnimationFrame(res);});})
    .then(function(){return buildCard(opts);})
    .then(function(b){blob=b;if(!b)failed=true;})
    .catch(function(){failed=true;});
  bar.style.transition=reduced?"none":"width 3.2s cubic-bezier(.15,.65,.25,1)";
  requestAnimationFrame(function(){bar.style.width="88%";});
  return new Promise(function(resolve){
    var tick=setInterval(function(){
      var el=Date.now()-start;
      if(failed){
        clearInterval(tick);
        txt.textContent=opts.failedText||"Could not prepare the card. Please try again.";
        bar.style.transition="none";bar.style.width="100%";bar.style.background="#dc2626";
        pct.textContent="";pct.style.color="#dc2626";
        setTimeout(function(){ov.remove();cardBusy=false;resolve();},1600);
        return;
      }
      if(blob&&el>=minMs){
        clearInterval(tick);
        txt.textContent=opts.readyText||"Your Supply Card is ready";
        bar.style.transition=reduced?"none":"width .3s ease";
        bar.style.width="100%";pct.textContent="100%";
        setTimeout(function(){
          ov.remove();cardBusy=false;
          var fileName="supply-card-"+String(opts.name||"card").replace(/[^\w]+/g,"-").replace(/^-+|-+$/g,"").toLowerCase()+".png";
          var file=null;
          try{file=new File([blob],fileName,{type:"image/png"});}catch(e){}
          function download(){
            var a=document.createElement("a");
            a.href=URL.createObjectURL(blob);a.download=fileName;
            document.body.appendChild(a);a.click();a.remove();
            setTimeout(function(){URL.revokeObjectURL(a.href);},4000);
          }
          if(file&&navigator.canShare&&navigator.canShare({files:[file]})&&navigator.share){
            navigator.share({files:[file]}).then(resolve,function(err){
              /* share sheet unavailable/expired activation: still
                 give the user the file instead of failing silently */
              if(!err||err.name!=="AbortError")download();
              resolve();
            });
          }else{download();resolve();}
        },380);
        return;
      }
      /* capped below 100 until the blob really exists */
      var p=Math.min(blob?96:92,Math.round(el/3200*88)+(el>3200?Math.min(4,(el-3200)/1000):0));
      pct.textContent=p+"%";
      if(el>2600&&!blob)txt.textContent=opts.almostText||"Almost ready…";
    },100);
    gen.then(function(){});
  });
}
window.SupplierCard={share:shareCard,build:buildCard,qrMatrix:qrMatrix};
})();
