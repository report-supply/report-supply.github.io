/* Supply Card image (Muaz, 31 Dec 2026). Professional 1:1 PNG:
   website header + date, section/label + verification or fraud
   mark, name, description, alt/client/note/location/contact/
   channel (Bad: restricted line), like/dislike status, plain QR
   (no logo inside) and the full /supply/<SID> link + hint. Shared by home expanded rows and the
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
/* opts: {name,tab,label,desc,alt,client,note,location,contact,channel,
   restricted,like,dislike,likeText,dislikeText,hintText,labels,url,
   logoSrc,scanText,sectionText,labelText,dateText} */
function buildCard(opts){
  return loadImg(opts.logoSrc).then(function(logo){
    var W=1080,H=1080,c=document.createElement("canvas");
    c.width=W;c.height=H;
    var x=c.getContext("2d");
    var accent=opts.label==="fraud"?"#dc2626":opts.tab==="bad"?"#b45309":opts.tab==="unknown"?"#6b7280":"#0d7a43";
    var accentDark=opts.label==="fraud"?"#991b1b":opts.tab==="bad"?"#92400e":opts.tab==="unknown"?"#4b5563":"#0a5c34";
    var L=opts.labels||{};
    x.fillStyle="#e9efec";x.fillRect(0,0,W,H);
    /* card */
    x.save();
    x.shadowColor="rgba(20,32,26,.22)";x.shadowBlur=36;x.shadowOffsetY=10;
    roundRect(x,36,36,W-72,H-72,46);x.fillStyle="#ffffff";x.fill();
    x.restore();
    roundRect(x,36,36,W-72,H-72,46);x.strokeStyle="#d8e2dc";x.lineWidth=2;x.stroke();
    /* header band */
    x.save();roundRect(x,36,36,W-72,H-72,46);x.clip();
    var grad=x.createLinearGradient(36,36,W-36,210);
    grad.addColorStop(0,accentDark);grad.addColorStop(1,accent);
    x.fillStyle=grad;x.fillRect(36,36,W-72,176);
    x.restore();
    if(logo){
      roundRect(x,72,72,104,104,26);x.fillStyle="#ffffff";x.fill();
      x.drawImage(logo,80,80,88,88);
    }
    x.textAlign="left";x.textBaseline="middle";
    x.fillStyle="#ffffff";x.font="800 47px Manrope,system-ui,sans-serif";
    x.fillText("Jubail Supply Info",200,104);
    x.fillStyle="rgba(255,255,255,.88)";x.font="600 27px Manrope,system-ui,sans-serif";
    x.fillText("Together, we can help you find jobs.",202,150);
    /* date pill */
    var dateText=opts.dateText||todayText();
    x.font="700 25px Manrope,system-ui,sans-serif";
    var dw=x.measureText(dateText).width+42;
    roundRect(x,W-72-dw,72,dw,46,23);
    x.fillStyle="rgba(255,255,255,.18)";x.fill();
    x.strokeStyle="rgba(255,255,255,.45)";x.lineWidth=1.5;x.stroke();
    x.fillStyle="#ffffff";x.textAlign="center";
    x.fillText(dateText,W-72-dw/2,96);
    /* chips + mark */
    var y=258;
    var markKind=opts.label||opts.tab;
    var markColor=opts.label==="trusted"?"#1d6fe0":opts.label==="fraud"?"#dc2626":opts.label==="delay"?"#b45309":accent;
    drawMark(x,markKind,W-128,y+6,42,markColor);
    var chips=[{t:opts.sectionText,bg:accent,fg:"#fff"}];
    if(opts.labelText){
      var lc=opts.label==="trusted"?{bg:"#1d6fe0",fg:"#fff"}
        :opts.label==="fraud"?{bg:"#dc2626",fg:"#fff"}
        :{bg:"#f7ecd2",fg:"#7c4a12"};
      chips.push({t:opts.labelText,bg:lc.bg,fg:lc.fg});
    }
    x.font="800 29px Manrope,system-ui,sans-serif";x.textAlign="left";
    var cx=72;
    chips.forEach(function(ch){
      var w=x.measureText(ch.t).width+52;
      roundRect(x,cx,y-29,w,58,29);x.fillStyle=ch.bg;x.fill();
      x.fillStyle=ch.fg;x.textAlign="center";x.fillText(ch.t,cx+w/2,y+2);
      cx+=w+16;
    });
    y+=72;
    /* name + description */
    x.textAlign="left";x.fillStyle="#14201a";
    x.font="800 57px Manrope,system-ui,sans-serif";
    wrap(x,opts.name,W-170,2).forEach(function(l){x.fillText(l,72,y);y+=68;});
    if(opts.desc){
      x.fillStyle="#5b6a62";x.font="italic 600 33px Manrope,system-ui,sans-serif";
      wrap(x,opts.desc,W-170,2).forEach(function(l){x.fillText(l,72,y);y+=44;});
    }
    y+=10;
    /* info rows */
    var rows=[];
    var alts=Array.isArray(opts.alt)?opts.alt:(opts.alt?[opts.alt]:[]);
    alts=alts.filter(Boolean);
    if(alts.length)rows.push({k:L.alt||"Alt Name:",v:alts.join(", ")});
    if(opts.client)rows.push({k:L.client||"Project / Client:",v:opts.client+" (payment delaying)"});
    if(opts.note)rows.push({k:L.note||"Note:",v:opts.note,max:3});
    if(opts.location)rows.push({k:L.location||"Location:",v:opts.location});
    if(opts.tab!=="bad"&&opts.contact)rows.push({k:L.contact||"Contact info:",v:opts.contact});
    if(opts.tab!=="bad"&&opts.channel)rows.push({k:L.channel||"Channel Link:",v:opts.channel});
    if(opts.tab==="bad")rows.push({k:"",v:"Contact info & Channel Links are restricted.",restricted:true});
    var footerTop=806;
    var avail=footerTop-y-64; /* votes block reserved */
    /* measure rows at a size, shrink until fits */
    var fs=31,measured=[];
    function measure(size){
      var out=[],total=0;
      rows.forEach(function(r){
        x.font="800 "+Math.max(21,size-6)+"px Manrope,system-ui,sans-serif";
        var lw=r.k?x.measureText(r.k).width+16:0;
        x.font="600 "+size+"px Manrope,system-ui,sans-serif";
        var lines=wrap(x,r.v,W-72-(98+lw)-26,r.max||2);
        var h=Math.max(50,lines.length*(size+8)+24);
        out.push({r:r,lines:lines,h:h});total+=h+10;
      });
      return {out:out,total:total};
    }
    var m=measure(fs);
    while(m.total>avail&&fs>20){fs-=2;m=measure(fs);}
    measured=m.out;
    measured.forEach(function(it){
      if(y+it.h>footerTop-58)return;
      roundRect(x,72,y,W-144,it.h,18);
      x.fillStyle=it.r.restricted?"#fdf0f0":"#f4f7f5";x.fill();
      x.strokeStyle=it.r.restricted?"#f3c2c2":"#e2eae5";x.lineWidth=1.5;x.stroke();
      var tx=98;
      if(it.r.k){
        x.font="800 "+Math.max(21,fs-6)+"px Manrope,system-ui,sans-serif";
        x.fillStyle=accent;x.textAlign="left";
        x.fillText(it.r.k,tx,y+it.h/2+1);
        tx+=x.measureText(it.r.k).width+16;
      }
      x.font=(it.r.restricted?"700 ":"600 ")+fs+"px Manrope,system-ui,sans-serif";
      x.fillStyle=it.r.restricted?"#b91c1c":"#2c3a33";x.textAlign="left";
      var ly=y+it.h/2-(it.lines.length-1)*(fs+8)/2;
      /* rewrap to the narrower value column */
      var vlines=wrap(x,it.r.v,W-72-tx-26,it.r.max||2);
      ly=y+it.h/2-(vlines.length-1)*(fs+8)/2;
      vlines.forEach(function(l){x.fillText(l,tx,ly+1);ly+=fs+9;});
      y+=it.h+10;
    });
    /* like / dislike status */
    var like=opts.like==null?"–":opts.like,dislike=opts.dislike==null?"–":opts.dislike;
    var vy=footerTop-52;
    var pillW=(W-144-18)/2;
    roundRect(x,72,vy,pillW,56,28);x.fillStyle="#e7f6ec";x.fill();
    x.strokeStyle="#bfe6cc";x.lineWidth=1.5;x.stroke();
    roundRect(x,72+pillW+18,vy,pillW,56,28);x.fillStyle="#fdecec";x.fill();
    x.strokeStyle="#f5c6c6";x.stroke();
    x.font="800 30px Manrope,system-ui,sans-serif";x.textAlign="center";
    x.fillStyle="#15803d";
    x.fillText("👍 "+(opts.likeText||"Like")+"  "+like,72+pillW/2,vy+30);
    x.fillStyle="#dc2626";
    x.fillText("👎 "+(opts.dislikeText||"Dislike")+"  "+dislike,72+pillW+18+pillW/2,vy+30);
    /* ratio bar */
    var ln=typeof opts.like==="number"?opts.like:0,dn=typeof opts.dislike==="number"?opts.dislike:0;
    roundRect(x,72,vy+66,W-144,10,5);x.fillStyle="#e2eae5";x.fill();
    if(ln+dn>0){
      x.save();roundRect(x,72,vy+66,W-144,10,5);x.clip();
      x.fillStyle="#22c55e";x.fillRect(72,vy+66,(W-144)*ln/(ln+dn),10);
      x.fillStyle="#ef4444";x.fillRect(72+(W-144)*ln/(ln+dn),vy+66,(W-144)*dn/(ln+dn),10);
      x.restore();
    }
    /* footer: plain QR + full link + hint */
    var fy=footerTop+44;
    x.strokeStyle="#e2eae5";x.lineWidth=2;
    x.beginPath();x.moveTo(72,fy-24);x.lineTo(W-72,fy-24);x.stroke();
    var qrSize=178,mod=qrMatrix(opts.url),n=mod.length,quiet=2;
    var cell=qrSize/(n+quiet*2),qx=72,qy=fy;
    roundRect(x,qx-10,qy-10,qrSize+20,qrSize+20,20);
    x.fillStyle="#ffffff";x.fill();x.strokeStyle="#d8e2dc";x.stroke();
    x.fillStyle="#111111";
    for(var r=0;r<n;r++)for(var col=0;col<n;col++)
      if(mod[r][col])x.fillRect(qx+(col+quiet)*cell,qy+(r+quiet)*cell,cell+0.6,cell+0.6);
    var tx2=qx+qrSize+44;
    x.textAlign="left";x.fillStyle="#14201a";
    x.font="800 33px Manrope,system-ui,sans-serif";
    x.fillText(opts.scanText||"Scan to view supplier",tx2,fy+26);
    x.fillStyle=accent;x.font="700 29px Manrope,system-ui,sans-serif";
    var linkLines=wrap(x,opts.url,W-72-tx2,2);
    var ly2=fy+72;
    linkLines.forEach(function(l){x.fillText(l,tx2,ly2);ly2+=40;});
    var hint=opts.hintText||(opts.tab==="bad"
      ?"If you know another bad supplier, please contact us."
      :"If you know another good supplier, please contact us.");
    x.fillStyle="#5b6a62";x.font="italic 600 28px Manrope,system-ui,sans-serif";
    wrap(x,hint,W-72-tx2,2).forEach(function(l){x.fillText(l,tx2,ly2+8);ly2+=38;});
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
