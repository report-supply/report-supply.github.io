/* Supply Card image (Muaz, 31 Dec 2026). Professional HD 1:1 PNG
   (2160x2160, drawn at 2x): vibrant gradient, website header +
   date, section/label + verification or fraud mark, name,
   description, alt/client/location, like/dislike status. Note
   excluded (website only). Contact/channel values are NEVER shown
   on the card, even for Good — restricted line instead. Plain QR
   (no logo inside) + text use only the main website link
   https://report-supply.github.io/ (no per-supplier links).
   Shared by home expanded rows and the
   single-supply share page. QR encoder: fixed version 4, EC
   level M, byte mode — supplier URLs are short ASCII, so one
   fixed size always fits and no library is needed. */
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
    var accent=opts.label==="fraud"?"#dc2626":opts.tab==="bad"?"#b45309":opts.tab==="unknown"?"#6b7280":opts.label==="trusted"?"#1d6fe0":"#0d7a43";
    var panelBg=opts.label==="trusted"?"#f2f7fe":opts.label==="fraud"?"#fdf3f3":opts.tab==="bad"?"#fdf9f2":opts.tab==="unknown"?"#f4f5f7":"#f2f8f4";
    var L=opts.labels||{};
    var gradStops=opts.label==="fraud"?["#7f1d1d","#dc2626","#f97316"]
      :opts.tab==="bad"?["#78350f","#b45309","#f59e0b"]
      :opts.tab==="unknown"?["#334155","#64748b","#8b7cf0"]
      :opts.label==="trusted"?["#0b3d91","#1d6fe0","#00ad52"]
      :["#064e2b","#0d7a43","#00b578"];
    var bg=x.createLinearGradient(0,0,W,H);
    bg.addColorStop(0,gradStops[0]);bg.addColorStop(.55,gradStops[1]);bg.addColorStop(1,gradStops[2]);
    x.fillStyle=bg;x.fillRect(0,0,W,H);
    x.save();x.globalAlpha=.14;x.fillStyle="#fff";
    [[980,60,260],[90,1020,300],[1040,760,170]].forEach(function(cir){
      x.beginPath();x.arc(cir[0],cir[1],cir[2],0,Math.PI*2);x.fill();});
    x.globalAlpha=.10;
    for(var dx=36;dx<W;dx+=54)for(var dy=36;dy<H;dy+=54){
      x.beginPath();x.arc(dx,dy,2.4,0,Math.PI*2);x.fill();}
    x.restore();
    /* website header: logo, name, motto, date */
    if(logo){roundRect(x,48,40,92,92,24);x.fillStyle="#fff";x.fill();x.strokeStyle="#dde3ea";x.lineWidth=2;x.stroke();x.drawImage(logo,56,48,76,76);}
    x.textAlign="left";x.textBaseline="middle";
    x.font="800 52px Manrope,system-ui,sans-serif";
    x.fillStyle="#ffffff";x.fillText("Jubail",164,88);
    var jw=x.measureText("Jubail ").width;
    x.fillStyle="#d9ffe9";x.fillText("Supply Info",164+jw,88);
    var dateText=opts.dateText||todayText();
    x.font="700 25px Manrope,system-ui,sans-serif";
    var dw=x.measureText(dateText).width+44;
    roundRect(x,W-48-dw,58,dw,48,24);x.fillStyle="rgba(255,255,255,.18)";x.fill();
    x.strokeStyle="rgba(255,255,255,.45)";x.lineWidth=2;x.stroke();
    x.fillStyle="#ffffff";x.textAlign="center";x.fillText(dateText,W-48-dw/2,83);
    /* expanded-row panel, same as website */
    var px=48,py=158,pw=W-96,ph=668;
    x.save();x.shadowColor="rgba(16,24,40,.14)";x.shadowBlur=28;x.shadowOffsetY=8;
    roundRect(x,px,py,pw,ph,22);
    var pg=x.createLinearGradient(px,py,px,py+ph);
    pg.addColorStop(0,"#ffffff");pg.addColorStop(1,panelBg);
    x.fillStyle=pg;x.fill();x.restore();
    roundRect(x,px,py,pw,ph,22);
    var pb=x.createLinearGradient(px,py,px+pw,py+ph);
    pb.addColorStop(0,accent);pb.addColorStop(1,gradStops[2]);
    x.strokeStyle=pb;x.globalAlpha=.65;x.lineWidth=3;x.stroke();x.globalAlpha=1;
    x.save();roundRect(x,px,py,pw,ph,22);x.clip();x.globalAlpha=.05;
    drawMark(x,opts.label||opts.tab,px+pw-90,py+ph-90,110,accent);x.restore();
    var ix=px+34,iw=pw-68,y=py+34;
    /* name row: seal/tick, name, info mark, label chip, #number */
    var markKind=opts.label||opts.tab;
    var markColor=opts.label==="trusted"?"#1d6fe0":opts.label==="fraud"?"#dc2626":opts.label==="delay"?"#b45309":accent;
    if(opts.label==="trusted"||opts.label==="fraud"){
      drawMark(x,markKind,ix+30,y+30,32,markColor);
    }else{
      x.beginPath();x.arc(ix+30,y+30,31,0,Math.PI*2);
      x.fillStyle=opts.tab==="bad"?"#fef3c7":opts.tab==="unknown"?"#e5e7eb":"#e2f4e9";x.fill();
      drawMark(x,markKind,ix+30,y+30,19,markColor);
    }
    var numText=opts.number?"#"+opts.number:"";
    x.font="700 30px Manrope,system-ui,sans-serif";
    var numW=numText?x.measureText(numText).width+18:0;
    var chipW=0;
    if(opts.labelText){x.font="800 27px Manrope,system-ui,sans-serif";chipW=x.measureText(opts.labelText).width+40;}
    var nameMaxW=iw-84-numW-(chipW?chipW+16:0);
    var nfs=46; x.font="800 "+nfs+"px Manrope,system-ui,sans-serif";
    while(nfs>30&&wrap(x,opts.name,nameMaxW,2).length>1&&x.measureText(opts.name).width>nameMaxW*1.7){nfs-=3;x.font="800 "+nfs+"px Manrope,system-ui,sans-serif";}
    var nameLines=wrap(x,opts.name,nameMaxW,2);
    x.fillStyle="#141a21";x.textAlign="left";
    var ny=y+30-(nameLines.length-1)*(nfs+6)/2;
    nameLines.forEach(function(l){x.fillText(l,ix+84,ny);ny+=nfs+6;});
    if(opts.labelText){
      var lc=opts.label==="trusted"?"#1d6fe0":opts.label==="fraud"?"#dc2626":"#f7ecd2";
      var lfg=opts.label==="delay"?"#7c4a12":"#fff";
      var chipX=px+pw-34-numW-chipW;
      roundRect(x,chipX,y+2,chipW,52,10);x.fillStyle=lc;x.fill();
      x.fillStyle=lfg;x.font="800 27px Manrope,system-ui,sans-serif";x.textAlign="center";
      x.fillText(opts.labelText,chipX+chipW/2,y+30);
    }
    if(numText){x.fillStyle="#8a95a3";x.font="700 30px Manrope,system-ui,sans-serif";x.textAlign="right";x.fillText(numText,px+pw-34,y+30);}
    y+=76;
    if(opts.desc){
      x.textAlign="left";x.fillStyle="#5b6774";x.font="italic 600 31px Manrope,system-ui,sans-serif";
      wrap(x,opts.desc.length>70?opts.desc.slice(0,67).trim()+"…":opts.desc,iw,1).forEach(function(l){x.fillText(l,ix,y+16);});
      y+=52;
    }
    /* big status banner, every section */
    var statusText=opts.label==="fraud"?"Danger — salary risk. Avoid this supplier."
      :opts.tab==="bad"?"Caution — salary risk. Check before joining."
      :opts.label==="trusted"?"Verified trusted — salary on time reported."
      :opts.label==="delay"?"Caution — salary delay. Check before joining."
      :opts.tab==="unknown"?"Unknown — not verified. Check before joining."
      :"Good supplier — check details before joining.";
    var statusGrad=x.createLinearGradient(ix,y,ix+iw,y);
    var sg=opts.label==="fraud"?["#991b1b","#ef4444"]
      :opts.tab==="bad"||opts.label==="delay"?["#92400e","#f59e0b"]
      :opts.label==="trusted"?["#1e40af","#00ad52"]
      :opts.tab==="unknown"?["#475569","#8b7cf0"]:["#065f46","#00b578"];
    statusGrad.addColorStop(0,sg[0]);statusGrad.addColorStop(1,sg[1]);
    roundRect(x,ix,y+2,iw,56,14);x.fillStyle=statusGrad;x.fill();
    drawIcon(x,opts.tab==="bad"||opts.label==="fraud"?"ban":opts.tab==="unknown"?"info":"thumb",ix+40,y+30,36,"#ffffff");
    x.fillStyle="#ffffff";x.textAlign="left";
    var sfs=30;x.font="800 "+sfs+"px Manrope,system-ui,sans-serif";
    while(sfs>22&&x.measureText(statusText).width>iw-110){sfs-=2;x.font="800 "+sfs+"px Manrope,system-ui,sans-serif";}
    x.fillText(statusText,ix+78,y+31);
    y+=70;
    /* Like / Dislike bar, website style */
    var like=opts.like==null?"–":opts.like,dislike=opts.dislike==null?"–":opts.dislike;
    y+=8;
    roundRect(x,ix,y,iw,72,14);x.fillStyle="#e7f6ec";x.fill();
    x.save();roundRect(x,ix,y,iw,72,14);x.clip();
    x.fillStyle="#fdecec";x.fillRect(ix+iw/2,y,iw/2,72);x.restore();
    roundRect(x,ix,y,iw,72,14);x.strokeStyle="#dde3ea";x.lineWidth=2;x.stroke();
    x.strokeStyle="#dde3ea";x.beginPath();x.moveTo(ix+iw/2,y);x.lineTo(ix+iw/2,y+72);x.stroke();
    x.font="800 33px Manrope,system-ui,sans-serif";x.textAlign="center";
    var lt=(opts.likeText||"Like")+"  "+like,dt=(opts.dislikeText||"Dislike")+"  "+dislike;
    drawIcon(x,"thumb",ix+iw/4-x.measureText(lt).width/2-30,y+36,38,"#15803d");
    x.fillStyle="#15803d";x.fillText(lt,ix+iw/4+14,y+38);
    drawIcon(x,"thumbDown",ix+iw*3/4-x.measureText(dt).width/2-30,y+36,38,"#dc2626");
    x.fillStyle="#dc2626";x.fillText(dt,ix+iw*3/4+14,y+38);
    var likeN=Number(like)||0,disN=Number(dislike)||0,totN=likeN+disN;
    roundRect(x,ix,y+80,iw,8,4);x.fillStyle="#f3c2c2";x.fill();
    if(totN>0){roundRect(x,ix,y+80,Math.max(14,iw*likeN/totN),8,4);x.fillStyle="#22c55e";x.fill();}
    y+=102;
    /* info boxes, website detail-chip style. No Note. */
    var rows=[];
    var alts=Array.isArray(opts.alt)?opts.alt:(opts.alt?[opts.alt]:[]);
    alts.filter(Boolean).slice(0,1).forEach /* only one Alt Name on card */(function(a){rows.push({icon:"tag",k:L.alt||"Alt Name:",v:a});});
    if(opts.client)rows.push({icon:"building",k:L.client||"Project / Client:",v:opts.client+" (payment delaying)",client:true});
    rows.push({icon:"pin",k:L.location||"Location:",v:opts.location||"",ph:!opts.location});
    /* Contact/channel values never shown on card image, even Good */
    rows.push({icon:"ban",k:"",v:L.restricted||"Contact info & Channel Links are restricted.",restricted:true});
    var avail=(py+ph-30)-y;
    var bh=Math.min(124,Math.floor((avail-(rows.length-1)*14)/rows.length));
    rows.forEach(function(r){
      roundRect(x,ix,y,iw,bh,14);
      x.fillStyle=r.client?"#f1efff":r.restricted?"#fdf3f3":"#ffffff";x.fill();
      x.strokeStyle=r.client?"#a598ff":r.restricted?"#f0c9c9":"#dde3ea";x.lineWidth=2;x.stroke();
      drawIcon(x,r.icon,ix+40,y+bh/2,36,r.client?"#7c6cf0":r.restricted?"#b6bec9":accent);
      var tx=ix+78;
      x.textAlign="left";
      if(r.k){
        x.font="800 31px Manrope,system-ui,sans-serif";x.fillStyle="#141a21";
        x.fillText(r.k,tx,y+bh/2+1);tx+=x.measureText(r.k).width+14;
      }
      var val=r.ph?(L.notAdded||"not added yet"):r.v;
      x.font=(r.restricted?"600 ":"600 ")+"30px Manrope,system-ui,sans-serif";
      x.fillStyle=r.ph||r.restricted?"#8a95a3":r.link?"#2563eb":"#5b6774";
      var vlines=wrap(x,val,ix+iw-28-tx,bh>=84?2:1);
      var ly=y+bh/2-(vlines.length-1)*19;
      vlines.forEach(function(l){x.fillText(l,tx,ly+1);ly+=38;});
      y+=bh+14;
    });
    /* footer compact: hint left, smaller plain QR right, main link only */
    var siteUrl="https://report-supply.github.io/";
    var fy=844,qrSize=118,mod=qrMatrix(siteUrl),n=mod.length,quiet=2;
    roundRect(x,48,fy-14,W-96,204,22);
    x.save();x.shadowColor="rgba(0,0,0,.25)";x.shadowBlur=24;x.shadowOffsetY=6;
    x.fillStyle="rgba(255,255,255,.96)";x.fill();x.restore();
    var cell=qrSize/(n+quiet*2),qx=W-78-qrSize,qy=fy+24;
    roundRect(x,qx-7,qy-7,qrSize+14,qrSize+14,14);
    x.fillStyle="#fff";x.fill();x.strokeStyle=accent;x.globalAlpha=.55;x.lineWidth=2.5;x.stroke();x.globalAlpha=1;
    x.fillStyle="#111";
    for(var r2=0;r2<n;r2++)for(var col=0;col<n;col++)
      if(mod[r2][col])x.fillRect(qx+(col+quiet)*cell,qy+(r2+quiet)*cell,cell+0.6,cell+0.6);
    var tx2=78,textW=qx-44-tx2;
    x.textAlign="left";
    x.fillStyle="#0d7a43";x.font="800 32px Manrope,system-ui,sans-serif";
    x.fillText(siteUrl,tx2,fy+42);
    var hint=opts.hintText||(opts.tab==="bad"
      ?"If you know another bad supplier, please contact us."
      :"If you know another good supplier, please contact us.");
    x.fillStyle="#5b6774";x.font="italic 600 27px Manrope,system-ui,sans-serif";
    wrap(x,hint,textW,1).forEach(function(l){x.fillText(l,tx2,fy+88);});
    x.fillStyle="#5b6774";x.font="700 24px Manrope,system-ui,sans-serif";
    drawMark(x,"good",tx2+13,fy+128,13,"#0d7a43");x.fillText("Verified: "+dateText+(opts.totalText?"  •  "+opts.totalText:""),tx2+34,fy+128);
    x.fillStyle="#8a95a3";x.font="600 22px Manrope,system-ui,sans-serif";
    x.fillText("Wrong info? Report it on the website.",tx2,fy+160);
    return new Promise(function(res){c.toBlob(res,"image/png");});
  });
}
function shareCard(opts){
  return buildCard(opts).then(function(blob){
    if(!blob)return;
    var fileName="supply-card-"+String(opts.name||"card").replace(/[^\w]+/g,"-").replace(/^-+|-+$/g,"").toLowerCase()+".png";
    var file=null;
    try{file=new File([blob],fileName,{type:"image/png"});}catch(e){}
    if(file&&navigator.canShare&&navigator.canShare({files:[file]})&&navigator.share){
      return navigator.share({files:[file]}).catch(function(){});
    }
    var a=document.createElement("a");
    a.href=URL.createObjectURL(blob);a.download=fileName;
    document.body.appendChild(a);a.click();a.remove();
    setTimeout(function(){URL.revokeObjectURL(a.href);},4000);
  });
}
window.SupplierCard={share:shareCard,build:buildCard,qrMatrix:qrMatrix};
})();
