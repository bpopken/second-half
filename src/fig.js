/* ---------- Figure engine: stick athlete with two-bone IK ---------- */
var FIG=(function(){
  var G=182,LEN={torso:46,neck:5,head:8.5,thigh:38,shin:38,foot:12,uarm:24,farm:22};
  var NS='http://www.w3.org/2000/svg';
  var BASE={h:[120,101],t:2,fa:[123,177],fb:[117,177],ta:25,tb:25,ha:[125,100],hb:[115,100],
    kn:[1,0],kf:[1,0],en:[-1,.25],ef:[-1,.25],dir:1,ball:null,rol:null,hd:0};
  var NUM=['t','ta','tb','dir','hd'],VEC=['h','fa','fb','ha','hb','kn','kf','en','ef'];
  function ease(e,p){if(e==='lin')return p;return .5-.5*Math.cos(Math.PI*p)}
  function lerp(a,b,p){return a+(b-a)*p}
  function norm(frames){
    var prev=BASE,out=[];
    frames.forEach(function(f){var o={};
      for(var k in prev)o[k]=prev[k];
      for(var k2 in f)o[k2]=f[k2];
      o.d=f.d!=null?f.d:700;o.hold=f.hold||0;o.e=f.e||null;
      out.push(o);prev=o});
    return out;
  }
  function blend(a,b,p){
    var o={};
    NUM.forEach(function(k){o[k]=lerp(a[k],b[k],p)});
    VEC.forEach(function(k){o[k]=[lerp(a[k][0],b[k][0],p),lerp(a[k][1],b[k][1],p)]});
    ['ball','rol'].forEach(function(k){
      if(a[k]&&b[k])o[k]=[lerp(a[k][0],b[k][0],p),lerp(a[k][1],b[k][1],p)];
      else o[k]=p<.5?a[k]:b[k]});
    return o;
  }
  function ik(a,b,l1,l2,bend){
    var dx=b[0]-a[0],dy=b[1]-a[1],d=Math.sqrt(dx*dx+dy*dy)||.001;
    var max=l1+l2-.01,min=Math.abs(l1-l2)+.01,dd=Math.max(min,Math.min(max,d));
    var ux=dx/d,uy=dy/d,px=-uy,py=ux;
    var s=(px*bend[0]+py*bend[1])>=0?1:-1;
    var ca=(l1*l1+dd*dd-l2*l2)/(2*l1*dd),sa=Math.sqrt(Math.max(0,1-ca*ca));
    var j=[a[0]+l1*(ux*ca+px*sa*s),a[1]+l1*(uy*ca+py*sa*s)];
    var e=[a[0]+ux*dd,a[1]+uy*dd];
    // distal end: real target if reachable, else clamped
    var end=b;
    if(d>max||d<min){var vx=e[0]-j[0],vy=e[1]-j[1],vl=Math.sqrt(vx*vx+vy*vy)||1;end=[j[0]+vx/vl*l2,j[1]+vy/vl*l2]}
    return [j,end];
  }
  // pose -> segment points; front view offsets joints sideways
  function solve(P,fv){
    var r=P.t*Math.PI/180,h=P.h,sh=[h[0]+Math.sin(r)*LEN.torso,h[1]-Math.cos(r)*LEN.torso];
    var hr=(P.t+P.hd)*Math.PI/180,hc=[sh[0]+Math.sin(hr)*(LEN.neck+LEN.head),sh[1]-Math.cos(hr)*(LEN.neck+LEN.head)];
    var hipA=h,hipB=h,shA=sh,shB=sh;
    if(fv){hipA=[h[0]-7,h[1]];hipB=[h[0]+7,h[1]];shA=[sh[0]-12,sh[1]];shB=[sh[0]+12,sh[1]]}
    var la=ik(hipA,P.fa,LEN.thigh,LEN.shin,P.kn),lb=ik(hipB,P.fb,LEN.thigh,LEN.shin,P.kf);
    var aa=ik(shA,P.ha,LEN.uarm,LEN.farm,P.en),ab=ik(shB,P.hb,LEN.uarm,LEN.farm,P.ef);
    function toe(an,ang,side){var q=ang*Math.PI/180,dx=fv?side*5:LEN.foot*Math.cos(q),dy=fv?4:LEN.foot*Math.sin(q);return [an[0]+dx,an[1]+dy]}
    return {h:h,sh:sh,hc:hc,hipA:hipA,hipB:hipB,shA:shA,shB:shB,
      kA:la[0],aA:la[1],kB:lb[0],aB:lb[1],tA:toe(la[1],P.ta,-1),tB:toe(lb[1],P.tb,1),
      eA:aa[0],wA:aa[1],eB:ab[0],wB:ab[1]};
  }
  function mk(tag,attrs,parent){var e=document.createElementNS(NS,tag);for(var k in attrs)e.setAttribute(k,attrs[k]);if(parent)parent.appendChild(e);return e}
  var SEGS=[['fT','hipB','kB'],['fS','kB','aB'],['fF','aB','tB'],['fU','shB','eB'],['fA','eB','wB'],
            ['tor','h','sh'],['nT','hipA','kA'],['nS','kA','aA'],['nF','aA','tA'],['nU','shA','eA'],['nA','eA','wA']];
  function build(svg,ex){
    while(svg.firstChild)svg.removeChild(svg.firstChild);
    svg.setAttribute('viewBox',ex.vb||'0 0 240 200');var VW=ex.vb?+ex.vb.split(' ')[2]:240;
    var g={};
    var floor=mk('g',{'class':'f-floor'},svg);
    if(!ex.nofloor)mk('line',{x1:8,y1:G,x2:VW-8,y2:G},floor);
    if(ex.scroll){g.ticks=mk('g',{'class':'f-ticks'},floor);for(var i=0;i<14;i++)mk('line',{x1:i*24,y1:G+5,x2:i*24+10,y2:G+5},g.ticks)}
    g.shadow=mk('ellipse',{'class':'f-shadow',cx:120,cy:G+1,rx:24,ry:3},svg);
    (ex.props||[]).forEach(function(p){
      if(p[0]==='bench')mk('rect',{'class':'f-prop',x:p[1],y:p[2],width:p[3],height:G-p[2],rx:3},svg);
      if(p[0]==='box')mk('rect',{'class':'f-prop',x:p[1],y:p[2],width:p[3],height:G-p[2],rx:4},svg);
      if(p[0]==='cone'){var x=p[1];mk('path',{'class':'f-cone',d:'M'+(x-6)+' '+G+'L'+x+' '+(G-15)+'L'+(x+6)+' '+G+'Z'},svg)}
      if(p[0]==='line')mk('line',{'class':'f-mark',x1:p[1],y1:G-1,x2:p[1],y2:G+7},svg);
      if(p[0]==='wall')mk('rect',{'class':'f-prop',x:p[1],y:G-70,width:9,height:70,rx:2},svg);
      if(p[0]==='pad')mk('rect',{'class':'f-pad',x:p[1],y:G-6,width:p[2],height:6,rx:3},svg);
      if(p[0]==='goal'){var gx=p[1],gw=p[2]||34;mk('path',{'class':'f-goal',d:'M'+gx+' '+G+'V'+(G-62)+'H'+(gx+gw)+'V'+G},svg);for(var ni=1;ni<5;ni++){mk('line',{'class':'f-net',x1:gx+ni*gw/5,y1:G-62,x2:gx+ni*gw/5+4,y2:G},svg)}for(var nj=1;nj<4;nj++){mk('line',{'class':'f-net',x1:gx,y1:G-62+nj*15.5,x2:gx+gw,y2:G-62+nj*15.5},svg)}}
      if(p[0]==='flag'){var fx=p[1];mk('line',{'class':'f-pole',x1:fx,y1:G,x2:fx,y2:G-78},svg);mk('path',{'class':'f-flag',d:'M'+fx+' '+(G-78)+'L'+(fx+24)+' '+(G-69)+'L'+fx+' '+(G-60)+'Z'},svg)}
      if(p[0]==='poly')mk('polygon',{'class':'f-seat',points:p[1]},svg);
      if(p[0]==='rail')mk('line',{'class':'f-rail',x1:p[1],y1:p[2],x2:p[3],y2:p[4]},svg);
      if(p[0]==='strap')mk('rect',{'class':'f-prop',x:p[1],y:p[2],width:p[3],height:5,rx:2.5},svg);
    });
    var far=mk('g',{'class':'f-far'},svg),near=mk('g',{'class':'f-near'},svg);
    if(ex.fv)far.setAttribute('class','f-near');
    var hi=ex.hi||[];
    SEGS.forEach(function(s){
      var parent=s[0].charAt(0)==='f'?far:near;
      g[s[0]]=mk('line',{'class':hi.indexOf(s[0])>=0?'f-hi':''},parent);
    });
    if(ex.fv){g.pel=mk('line',{},near);g.shl=mk('line',{},near)}
    g.head=mk('circle',{'class':'f-head',r:LEN.head},near);
    if(ex.db){g.dbA=mk('line',{'class':'f-db'},near);g.dbB=mk('line',{'class':'f-db'},far)}
    if(ex.gob)g.gob=mk('rect',{'class':'f-db2',width:12,height:9,rx:2},near);
    if(ex.ball){g.ball=mk('g',{'class':'f-ball'},svg);mk('circle',{r:7},g.ball);g.seam=mk('path',{d:'M-2.6-1.9L0-3.7 2.6-1.9 1.6 1.2H-1.6Z'},g.ball)}
    if(ex.bar||ex.barw)g.bar=mk('circle',{'class':'f-plate',r:9},near);
    if(ex.sled)g.sled=mk('line',{'class':'f-sled'},svg);
    if(ex.cuff)g.cuff=mk('circle',{'class':'f-roller',r:6},svg);
    if(ex.roller)g.rol=mk('circle',{'class':'f-roller',r:7.5},svg);
    return g;
  }
  function L(e,a,b){e.setAttribute('x1',a[0].toFixed(1));e.setAttribute('y1',a[1].toFixed(1));e.setAttribute('x2',b[0].toFixed(1));e.setAttribute('y2',b[1].toFixed(1))}
  function draw(inst,P){
    var ex=inst.ex,g=inst.g,S=solve(P,ex.fv);
    // facing: mirror x around hip by dir (dir interpolates through 0 for a turn)
    var cx=P.h[0],dir=P.dir;
    function X(p){return [cx+(p[0]-cx)*dir,p[1]]}
    if(ex.fv)dir=1;
    SEGS.forEach(function(s){L(g[s[0]],X(S[s[1]]),X(S[s[2]]))});
    if(g.pel){L(g.pel,X(S.hipA),X(S.hipB));L(g.shl,X(S.shA),X(S.shB))}
    var hc=X(S.hc);g.head.setAttribute('cx',hc[0].toFixed(1));g.head.setAttribute('cy',hc[1].toFixed(1));
    g.shadow.setAttribute('cx',cx.toFixed(1));
    var lift=Math.max(0,Math.min(1,(Math.min(S.aA[1],S.aB[1])-150)/30));
    g.shadow.setAttribute('rx',(14+12*lift).toFixed(1));
    if(g.dbA){var wa=X(S.wA),wb=X(S.wB);L(g.dbA,[wa[0]-7,wa[1]],[wa[0]+7,wa[1]]);L(g.dbB,[wb[0]-7,wb[1]],[wb[0]+7,wb[1]])}
    if(g.gob){var w=X(S.wA);g.gob.setAttribute('x',(w[0]-6).toFixed(1));g.gob.setAttribute('y',(w[1]-6).toFixed(1))}
    if(g.ball){var b=P.ball||[-50,-50],bx=cx+(b[0]-cx)*dir,rot=(inst.roll||0)+b[0]*8;
      g.ball.setAttribute('transform','translate('+bx.toFixed(1)+' '+b[1].toFixed(1)+') rotate('+(rot%360).toFixed(0)+')')}
    if(g.bar&&ex.barw){var bw=X(S.wA);g.bar.setAttribute('cx',bw[0].toFixed(1));g.bar.setAttribute('cy',bw[1].toFixed(1))}
    else if(g.bar){var tr=P.t*Math.PI/180,bs=X([S.sh[0]-8*Math.cos(tr),S.sh[1]-8*Math.sin(tr)]);g.bar.setAttribute('cx',bs[0].toFixed(1));g.bar.setAttribute('cy',bs[1].toFixed(1))}
    if(g.sled){var an=X(S.aA),q=Math.SQRT1_2,cxs=an[0]-6*q*dir,cys=an[1]-6*q;L(g.sled,[cxs-20*q*dir,cys-20*q],[cxs+16*q*dir,cys+16*q])}
    if(g.cuff){var ka=X(S.kA),aa=X(S.aA),vx=aa[0]-ka[0],vy=aa[1]-ka[1],vl=Math.sqrt(vx*vx+vy*vy)||1;g.cuff.setAttribute('cx',(aa[0]-vy/vl*7).toFixed(1));g.cuff.setAttribute('cy',(aa[1]+vx/vl*7).toFixed(1))}
    if(g.rol&&P.rol)(function(){var rp=X(P.rol);g.rol.setAttribute('cx',rp[0].toFixed(1));g.rol.setAttribute('cy',rp[1].toFixed(1))})();
  }
  function poseAt(inst,ms){
    var F=inst.frames,tot=inst.total;if(F.length===1)return F[0];
    var t=ms%tot;
    for(var i=0;i<F.length;i++){
      var f=F[i],seg=f.hold+f.d;
      if(t<f.hold)return f;
      if(t<seg){var nx=F[(i+1)%F.length];return blend(f,nx,ease(f.e||inst.ex.e,(t-f.hold)/f.d))}
      t-=seg;
    }
    return F[0];
  }
  var live=[],raf=0,io=null,reduce=false;
  try{reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){}
  function tick(){
    var now=performance.now();raf=0;var any=false;
    for(var i=0;i<live.length;i++){var it=live[i];
      if(!it.on||!it.playing)continue;any=true;
      if(!it.svg.isConnected){it.on=false;continue}
      var ms=now-it.t0;draw(it,poseAt(it,ms));
      if(it.ex.scroll&&it.ex.ball)it.roll=ms*it.ex.scroll/1000*8;
      if(it.g.ticks){var off=-((ms*it.ex.scroll/1000)%24);it.g.ticks.setAttribute('transform','translate('+off.toFixed(1)+' 0)')}
    }
    if(any&&!document.hidden)raf=requestAnimationFrame(tick);
  }
  function kick(){if(!raf)raf=requestAnimationFrame(tick)}
  document.addEventListener('visibilitychange',function(){if(!document.hidden)kick()});
  function mount(svg,ex,opts){
    opts=opts||{};
    var frames=norm(ex.k),total=frames.reduce(function(s,f){return s+f.hold+f.d},0);
    var inst={svg:svg,ex:ex,frames:frames,total:total,g:build(svg,ex),t0:performance.now()-(opts.phase||0)*total,on:true,playing:!reduce||!!opts.force};
    live=live.filter(function(x){return x.svg!==svg&&x.svg.isConnected});
    live.push(inst);
    draw(inst,frames[ex.still!=null?ex.still:Math.min(1,frames.length-1)]);
    if(opts.observe!==false&&'IntersectionObserver' in window){
      inst.on=false;
      if(!io)io=new IntersectionObserver(function(ents){ents.forEach(function(en){
        for(var i=0;i<live.length;i++)if(live[i].svg===en.target){live[i].on=en.isIntersecting;if(en.isIntersecting)kick()}
      })},{rootMargin:'40px'});
      io.observe(svg);
    }
    kick();
    return {play:function(v){inst.playing=v;if(v){inst.t0=performance.now();kick()}else draw(inst,frames[ex.still!=null?ex.still:Math.min(1,frames.length-1)])},
            playing:function(){return inst.playing}};
  }
  function unmountWithin(root){live=live.filter(function(x){if(root.contains(x.svg)){if(io)io.unobserve(x.svg);return false}return true})}
  function drawAt(svg,ex,frac){var frames=norm(ex.k),total=frames.reduce(function(s,f){return s+f.hold+f.d},0);var inst={svg:svg,ex:ex,frames:frames,total:total,g:build(svg,ex)};draw(inst,poseAt(inst,frac*total));return inst}
  return {drawAt:drawAt,mount:mount,unmountWithin:unmountWithin,G:G,reduce:function(){return reduce},solve:solve,norm:norm};
})();
