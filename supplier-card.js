/* Supplier QR card image (Muaz picked suggestion 10, 31 Dec 2026).
   Clean professional PNG: website logo header, supplier name,
   section + label, description/client/note, plain QR (no logo
   inside, per share-photo rule) to the permanent /supply/<SID>
   link, link text below. Shared by home expanded rows and the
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
/* ---------- card drawing ---------- */
function wrap(ctx,text,maxW,maxLines){
  var words=String(text||"").split(/\s+/).filter(Boolean),lines=[],line="";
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
/* opts: {name,tab,label,desc,client,note,url,logoSrc,scanText,
          sectionText,labelText} */
function buildCard(opts){
  return loadImg(opts.logoSrc).then(function(logo){
    var W=1080,H=1350,c=document.createElement("canvas");
    c.width=W;c.height=H;
    var x=c.getContext("2d");
    var accent=opts.label==="fraud"?"#dc2626":opts.tab==="bad"?"#b45309":opts.tab==="unknown"?"#6b7280":"#0d7a43";
    x.fillStyle="#f2f5f3";x.fillRect(0,0,W,H);
    x.fillStyle=accent;x.fillRect(0,0,W,18);
    roundRect(x,54,54,W-108,H-108,44);
    x.fillStyle="#ffffff";x.fill();
    x.strokeStyle="#dfe6e1";x.lineWidth=2;x.stroke();
    x.textAlign="center";x.textBaseline="middle";
    var y=150;
    if(logo){x.drawImage(logo,W/2-62,y-62,124,124);y+=96;}
    x.fillStyle="#14201a";x.font="800 54px Manrope,system-ui,sans-serif";
    x.fillText("Jubail Supply Info",W/2,y);y+=52;
    x.fillStyle="#5b6a62";x.font="600 30px Manrope,system-ui,sans-serif";
    x.fillText("Together, we can help you find jobs.",W/2,y);y+=64;
    x.strokeStyle="#e4eae6";x.lineWidth=2;
    x.beginPath();x.moveTo(130,y);x.lineTo(W-130,y);x.stroke();y+=58;
    /* section + label chips */
    var chips=[{t:opts.sectionText,bg:accent,fg:"#fff"}];
    if(opts.labelText){
      var lc=opts.label==="trusted"?{bg:"#1d6fe0",fg:"#fff"}
        :opts.label==="fraud"?{bg:"#dc2626",fg:"#fff"}
        :{bg:"#f7ecd2",fg:"#7c4a12"};
      chips.push({t:opts.labelText,bg:lc.bg,fg:lc.fg});
    }
    x.font="800 30px Manrope,system-ui,sans-serif";
    var widths=chips.map(function(ch){return x.measureText(ch.t).width+56;});
    var total=widths.reduce(function(a,b){return a+b;},0)+(chips.length-1)*18;
    var cx=W/2-total/2;
    chips.forEach(function(ch,i){
      roundRect(x,cx,y-30,widths[i],60,30);
      x.fillStyle=ch.bg;x.fill();
      x.fillStyle=ch.fg;x.fillText(ch.t,cx+widths[i]/2,y+2);
      cx+=widths[i]+18;
    });
    y+=84;
    x.fillStyle="#14201a";x.font="800 62px Manrope,system-ui,sans-serif";
    wrap(x,opts.name,W-220,2).forEach(function(l){x.fillText(l,W/2,y);y+=76;});
    y+=6;
    var extra=[];
    if(opts.desc)extra.push(opts.desc);
    if(opts.client)extra.push("Client: "+opts.client+" (payment delaying)");
    if(opts.note)extra.push(opts.note);
    x.fillStyle="#46554d";x.font="600 34px Manrope,system-ui,sans-serif";
    extra.slice(0,2).forEach(function(t){
      wrap(x,t,W-240,2).forEach(function(l){x.fillText(l,W/2,y);y+=46;});
      y+=8;
    });
    /* plain QR, no logo inside */
    var qrSize=430,qrY=H-560;
    if(y>qrY-30)y=qrY-30;
    var mod=qrMatrix(opts.url),n=mod.length,quiet=2;
    var cell=qrSize/(n+quiet*2),qx=W/2-qrSize/2;
    roundRect(x,qx-18,qrY-18,qrSize+36,qrSize+36,28);
    x.fillStyle="#ffffff";x.fill();
    x.strokeStyle="#dfe6e1";x.stroke();
    x.fillStyle="#111111";
    for(var r=0;r<n;r++)for(var col=0;col<n;col++)
      if(mod[r][col])x.fillRect(qx+(col+quiet)*cell,qrY+(r+quiet)*cell,cell+0.6,cell+0.6);
    x.fillStyle="#14201a";x.font="800 34px Manrope,system-ui,sans-serif";
    x.fillText(opts.scanText||"Scan to view supplier",W/2,qrY+qrSize+62);
    x.fillStyle=accent;x.font="700 30px Manrope,system-ui,sans-serif";
    x.fillText(opts.url.replace(/^https?:\/\//,""),W/2,qrY+qrSize+112);
    return new Promise(function(res){c.toBlob(res,"image/png");});
  });
}
function shareCard(opts){
  return buildCard(opts).then(function(blob){
    if(!blob)return;
    var fileName="supplier-"+String(opts.name||"card").replace(/[^\w]+/g,"-").replace(/^-+|-+$/g,"").toLowerCase()+".png";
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
