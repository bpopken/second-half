/* ---------- Intro scene: overhead futsal court. First half lost 0-2, training, second half won 3-2 ---------- */
var SCENE=(function(){
  var SLOW=1.3,T=29000,NS='http://www.w3.org/2000/svg',A1=9500,A2=13300;
  function el(t,a,p){var e=document.createElementNS(NS,t);for(var k in a)e.setAttribute(k,a[k]);if(p)p.appendChild(e);return e}
  function sm(p){return p<0?0:p>1?1:p*p*(3-2*p)}
  function at(path,t){
    if(t<=path[0][0])return [path[0][1],path[0][2]];
    for(var i=1;i<path.length;i++){var a=path[i-1],b=path[i];if(t<=b[0]){var p=sm((t-a[0])/(b[0]-a[0]));return [a[1]+(b[1]-a[1])*p,a[2]+(b[2]-a[2])*p]}}
    var l=path[path.length-1];return [l[1],l[2]];
  }
  function sh(arr,dt){return arr.map(function(k){return [k[0]+dt,k[1],k[2]]})}
  // ---- first half: white defends the top goal and concedes twice ----
  var YOU=[[0,100,122],[900,104,110],[1100,104,110],[2200,110,92],[3600,112,96],[4000,104,114],[4500,104,112],[5200,100,118],[6200,104,124],[9300,104,126],[12900,104,126],[12950,108,150]]
    .concat(sh([[10000,108,150],[11000,108,118],[11500,142,100],[11900,140,86],[12400,128,60],[12600,128,58],[13300,176,40],[15000,176,40],[15500,70,150],[15800,70,150],[17500,150,72],[17800,150,62],[18800,46,42],[20200,46,44]],3500))
    .concat([[24500,96,100],[25300,108,48],[25550,108,44],[26300,150,90],[29000,150,90]]);
  var TM=[[0,40,80],[3600,50,100],[4000,70,120],[4200,70,120],[6000,60,100],[12900,60,100],[12950,36,120]]
    .concat(sh([[10000,36,120],[11500,60,96],[11900,72,84],[12600,84,90],[13400,166,48],[15000,166,48],[15500,40,110],[15800,40,110],[17800,70,100],[18900,58,52]],3500))
    .concat([[23700,58,52],[24400,170,110],[25000,176,60],[25600,170,64],[26400,160,96],[29000,160,96]]);
  var D1=[[0,120,90],[900,106,100],[1000,104,102],[2200,120,52],[2500,120,50],[3600,130,70],[4000,128,70],[5600,124,52],[5900,122,50],[6400,128,60],[9300,128,62],[12900,128,62],[12950,108,104]]
    .concat(sh([[10000,108,104],[10900,108,112],[11200,120,116],[11700,116,122],[12800,112,118],[15000,112,118],[15500,108,104],[15800,108,104],[17000,120,90]],3500))
    .concat([[23700,120,92],[25000,114,70],[25400,112,58],[29000,112,58]]);
  var D2=[[0,60,100],[2000,76,70],[3600,80,80],[4300,92,106],[4500,96,108],[5600,80,56],[6400,84,64],[9300,84,64],[12900,84,64],[12950,160,70]]
    .concat(sh([[10000,160,70],[11900,150,74],[12300,138,66],[13000,140,72],[15000,140,72],[15500,150,60],[15800,150,60],[16500,120,100],[17400,140,88]],3500))
    .concat([[23700,140,90],[24600,160,100],[25200,150,70],[29000,150,72]]);
  var GKW=[[0,108,26],[2200,104,28],[2400,88,24],[3200,104,26],[5900,112,27],[6100,124,24],[7000,108,26],[12900,108,26]];
  var GKB=sh([[10000,108,26],[12450,118,26],[12650,134,22],[13600,118,26],[15800,108,26],[17550,114,28],[17750,94,22],[19000,104,26]],3500)
    .concat([[25300,112,28],[25450,132,23],[26500,108,26],[29000,108,26]]);
  var BALL=[
    {a:0,b:1000,own:YOU,off:[3,-9]},{a:1000,b:1100,fly:[[105,103],[106,103]]},{a:1100,b:2200,own:D1,off:[0,-9]},{a:2200,b:2450,fly:[[120,42],[116,8]],shot:1},{a:2450,b:3600,fly:[[116,8],[115,9]]},
    {a:3600,b:4000,fly:[[115,9],[70,113]]},{a:4000,b:4200,own:TM,off:[4,-6]},{a:4200,b:4500,fly:[[74,114],[96,100]],pass:1},{a:4500,b:5600,own:D2,off:[0,-9]},
    {a:5600,b:5850,fly:[[80,47],[122,44]],pass:1},{a:5850,b:5900,own:D1,off:[0,-8]},{a:5900,b:6150,fly:[[122,42],[100,8]],shot:1},{a:6150,b:A1,fly:[[100,8],[101,9]]},
    {a:A1,b:A2,fly:[[108,141],[108,141]]},
    {a:13300,b:15000,own:YOU,off:[3,-9]},{a:15000,b:15400,fly:[[145,92],[70,82]],pass:1},{a:15400,b:15500,own:TM,off:[4,-6]},{a:15500,b:15900,fly:[[76,80],[128,52]],pass:1},
    {a:15900,b:16000,own:YOU,off:[0,-8]},{a:16000,b:16300,fly:[[128,50],[96,8]],shot:1},{a:16300,b:19100,fly:[[96,8],[97,9]]},
    {a:19100,b:19300,fly:[[70,141],[70,141]]},{a:19300,b:21050,own:YOU,off:[5,-7]},{a:21050,b:21350,fly:[[155,56],[118,8]],shot:1},{a:21350,b:23900,fly:[[118,8],[117,9]]},
    {a:23900,b:24400,fly:[[118,8],[170,102]]},{a:24400,b:25000,own:TM,off:[0,-8]},{a:25000,b:25300,fly:[[176,52],[108,42]],pass:1},{a:25300,b:25500,fly:[[108,42],[104,8]],shot:1},{a:25500,b:T,fly:[[104,8],[105,9]]}];
  var WGOALS=[16300,21350,25500],BGOALS=[2450,6150],GTXT=['GOAL.','GOLAZO','WINNER.'];
  var LAUGH={d1:[[2600,3700],[6300,9300]],d2:[[2700,3700],[6400,9300]]};
  var CELEB=[[16800,18500],[21800,23500],[26000,28600]];
  var CAPS=[[0,'So you got back into soccer',0],[1200,'It\u2019s a blast!',0],[2400,'Until younger, faster players blow past you',0],[4300,'And you\u2019re sore for days',0],[6200,'\u201cUnc\u201d',0],[7300,'Train harder? Flat on game day',0],[8500,'Rest more? You stall',0],[10000,'You need a plan that fits work, family and your games',1],[11800,'And any training you already do',1],[13400,'Second Half is your second chance',1],[15400,'Get stronger and faster every week',1],[17800,'Backed by real sports science',1],[19800,'So you show up fresh on game day',1],[22000,'And school the young guns',1],[25500,'Age is just a number\nThe pitch is calling',1]];
  var PUFF0=2500,PUFFEND=9300,PUFFDT=420,PUFFLIFE=1300;
  var IP={dumbbell:'M6.5 6.5v11M17.5 6.5v11M3.5 9.2v5.6M20.5 9.2v5.6M6.5 12h11',bolt:'M13.5 2L4.5 13.5h6.8L10.5 22l9-11.5h-6.8z',
    shield:'M12 2.8l8 3v6.1c0 4.6-3.4 8.4-8 9.3-4.6-.9-8-4.7-8-9.3V5.8z',moon:'M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z'};
  var ROWS=[['dumbbell','Leg day'],['bolt','Power'],['shield','Bulletproof'],['moon','Recovery']],TICK=[10400,10900,11400,11900];
  function ballAt(t){
    for(var i=0;i<BALL.length;i++){var s=BALL[i];if(t>=s.a&&t<s.b){
      if(s.own){var p=at(s.own,t);return {p:[p[0]+s.off[0],p[1]+s.off[1]]}}
      var q=(t-s.a)/(s.b-s.a),e=s.shot?1-Math.pow(1-q,2):q;return {p:[s.fly[0][0]+(s.fly[1][0]-s.fly[0][0])*e,s.fly[0][1]+(s.fly[1][1]-s.fly[0][1])*e],fly:true,shot:!!s.shot,pass:!!s.pass}}}
    return {p:[108,141]};
  }
  function build(stage){
    stage.innerHTML='<div class="sb" aria-hidden="true"><span class="clk">18’</span><span class="hl">First half</span><span class="sc">0 - 0</span></div>';
    var capEl=null;
    var svg=el('svg',{viewBox:'0 -6 228 176',role:'img','aria-label':'Animated futsal court: beaten 0-2 in the first half, trains with Second Half, then wins 3-2 in the second half'},stage);
    el('rect',{x:7,y:7,width:216,height:160,rx:6,fill:'#0b0d12'},svg);
    el('rect',{x:0,y:0,width:216,height:160,rx:6,fill:'#2448ff'},svg);
    var g=el('g',{fill:'none',stroke:'#fff','stroke-width':1.8,opacity:.6},svg);
    el('path',{d:'M12 160 L12 16 L204 16 L204 160'},g);
    el('path',{d:'M35.2 16 A57.6 57.6 0 0 0 92.8 73.6 L123.2 73.6 A57.6 57.6 0 0 0 180.8 16'},g);
    el('path',{d:'M79.2 160 A28.8 28.8 0 0 1 136.8 160'},g);
    el('line',{x1:12,y1:16,x2:204,y2:16,stroke:'#fff','stroke-width':3},svg);
    var dots=el('g',{fill:'#fff',opacity:.85},svg);[[108,73.6],[108,112]].forEach(function(d){el('circle',{cx:d[0],cy:d[1],r:2},dots)});
    var net=el('g',{stroke:'#fff','stroke-width':1,fill:'none',opacity:.55},svg);
    for(var x=97.6;x<122;x+=4.8)el('line',{x1:x,y1:6.4,x2:x,y2:16},net);el('line',{x1:93.6,y1:11.2,x2:122.4,y2:11.2},net);
    el('path',{d:'M93.6 16 L93.6 6.4 L122.4 6.4 L122.4 16',fill:'none',stroke:'#fff','stroke-width':2.4},svg);
    var tails=[];for(var i=0;i<12;i++)tails.push(el('circle',{r:4.4-i*.3,fill:'#fff',opacity:0},svg));
    function disc(fill,stroke){var o={};o.sh=el('circle',{r:8,fill:'#0b0d12',opacity:.28},svg);o.ring=el('circle',{r:12,fill:'none',stroke:'#fff','stroke-width':1.6,opacity:0},svg);o.c=el('circle',{r:8,fill:fill,stroke:stroke,'stroke-width':2.2},svg);return o}
    var P={gkw:disc('#fff','#0b0d12'),gkb:disc('#0b0d12','#fff'),d1:disc('#0b0d12','#fff'),d2:disc('#0b0d12','#fff'),tm:disc('#fff','#0b0d12'),you:disc('#fff','#0b0d12')};
    P.you.core=el('circle',{r:3,fill:'#2448ff'},svg);
    var puffs=[];for(var pi=0;pi<5;pi++){var pg=el('g',{opacity:0},svg);[[0,0,3.2],[3.4,-1.2,2.6],[-3.2,-.8,2.4],[.6,-3,2.6]].forEach(function(c){el('circle',{cx:c[0],cy:c[1],r:c[2],fill:'#fff'},pg)});puffs.push(pg)}
    var laughs=['d1','d2'].map(function(){var lg=el('g',{opacity:0,stroke:'#fff','stroke-width':1.6,'stroke-linecap':'round',fill:'none'},svg);
      el('path',{d:'M10-6l4-3M11-1h5M10 4l4 3'},lg);el('path',{d:'M-10-6l-4-3M-11-1h-5M-10 4l-4 3'},lg);return lg});
    var conf=[];for(var ci=0;ci<18;ci++)conf.push(el('rect',{width:3,height:1.8,rx:.5,fill:ci%3===0?'#0b0d12':'#fff',opacity:0},svg));
    var sparks=el('g',{opacity:0,stroke:'#fff','stroke-width':2,'stroke-linecap':'round'},svg);for(var si=0;si<12;si++){var an=Math.PI*(si/11);el('line',{x1:(Math.cos(an)*10).toFixed(1),y1:(Math.sin(an)*10).toFixed(1),x2:(Math.cos(an)*18).toFixed(1),y2:(Math.sin(an)*18).toFixed(1)},sparks)}
    var ball=el('g',{},svg),spin=el('g',{},ball);
    el('circle',{r:4.4,fill:'#fff',stroke:'#0b0d12','stroke-width':1.4},spin);el('path',{d:'M0-1.9l1.8 1.3-.7 2.1h-2.2L-1.8-.6z',fill:'#0b0d12'},spin);
    var goal=el('text',{x:108,y:96,'text-anchor':'middle','font-family':"'Barlow Condensed','Arial Narrow',sans-serif",'font-weight':900,'font-style':'italic','font-size':46,fill:'#fff',stroke:'#0b0d12','stroke-width':1.5,'paint-order':'stroke',opacity:0},svg);
    // training overlay
    var ov=el('g',{opacity:0},svg);
    el('rect',{x:0,y:0,width:216,height:160,rx:6,fill:'#0b0d12',opacity:.55},ov);
    var card=el('g',{},ov);
    el('rect',{x:40,y:18,width:136,height:124,rx:10,fill:'#fff'},card);
    var mk=el('g',{transform:'translate(58 30) scale(.55)'},card);el('path',{d:'M14 2.6a11.4 11.4 0 0 1 0 22.8z',fill:'#2448ff'},mk);el('circle',{cx:14,cy:14,r:11.4,fill:'none',stroke:'#0b0d12','stroke-width':2.6},mk);el('line',{x1:14,y1:2,x2:14,y2:26,stroke:'#0b0d12','stroke-width':2.6},mk);
    var ht=el('text',{x:78,y:44,'font-family':"'Barlow Condensed','Arial Narrow',sans-serif",'font-weight':900,'font-style':'italic','font-size':17,fill:'#0b0d12'},card);ht.textContent='SECOND HALF';
    var rows=ROWS.map(function(r,i){var y=62+i*19,rg=el('g',{opacity:.35},card);
      el('rect',{x:50,y:y,width:116,height:15,rx:4,fill:'#f3f4f6'},rg);
      var ic=el('g',{transform:'translate(54 '+(y+2.5)+') scale(.42)',fill:'none',stroke:'#2448ff','stroke-width':2.4,'stroke-linecap':'round','stroke-linejoin':'round'},rg);el('path',{d:IP[r[0]]},ic);
      var tx=el('text',{x:68,y:y+10.2,'font-family':'Inter,system-ui,sans-serif','font-weight':700,'font-size':7,fill:'#0b0d12'},rg);tx.textContent=r[1];
      var ck=el('circle',{cx:157,cy:y+7.5,r:5,fill:'#e3e5ea'},rg),cm=el('path',{d:'M154.6 '+(y+7.6)+'l1.7 1.7 3.3-3.4',fill:'none',stroke:'#fff','stroke-width':1.6,'stroke-linecap':'round','stroke-linejoin':'round',opacity:0},rg);
      return {g:rg,ck:ck,cm:cm}});
    var power=el('g',{opacity:0,stroke:'#fff','stroke-width':2.2,'stroke-linecap':'round'},svg);for(var pw=0;pw<10;pw++){var aa=pw/10*Math.PI*2;el('line',{x1:(Math.cos(aa)*12).toFixed(1),y1:(Math.sin(aa)*12).toFixed(1),x2:(Math.cos(aa)*20).toFixed(1),y2:(Math.sin(aa)*20).toFixed(1)},power)}
    capEl=document.createElement('p');capEl.className='cap2';capEl.setAttribute('aria-hidden','true');stage.appendChild(capEl);
    var full=document.createElement('p');full.className='sr';full.textContent=CAPS.map(function(c){return c[1]}).join(' ');stage.appendChild(full);
    return {cap:capEl,svg:svg,P:P,ball:ball,spin:spin,tails:tails,net:net,goal:goal,puffs:puffs,laughs:laughs,conf:conf,power:power,sparks:sparks,ov:ov,card:card,rows:rows,clk:stage.querySelector('.clk'),hl:stage.querySelector('.hl'),sc:stage.querySelector('.sc')};
  }
  function place(o,p,alpha){var x=p[0].toFixed(1),y=p[1].toFixed(1);o.c.setAttribute('cx',x);o.c.setAttribute('cy',y);o.ring.setAttribute('cx',x);o.ring.setAttribute('cy',y);o.sh.setAttribute('cx',(p[0]+2.5).toFixed(1));o.sh.setAttribute('cy',(p[1]+3).toFixed(1));
    if(alpha!=null){o.c.setAttribute('opacity',alpha);o.sh.setAttribute('opacity',(.28*alpha).toFixed(2))}}
  function inW(ws,t){for(var i=0;i<ws.length;i++)if(t>=ws[i][0]&&t<ws[i][1])return ws[i];return null}
  function draw(S,t,st){
    var P=S.P,act=t<A1?1:t<A2?2:3;
    var cw=inW(CELEB,t),cel=cw?Math.min(1,(t-cw[0])/300,(cw[1]-t)/300):0;
    function laughOff(k,p){var w=inW(LAUGH[k]||[],t);if(!w)return p;var f=Math.min(1,(t-w[0])/200,(w[1]-t)/200);return [p[0]+Math.sin(t/55)*1.2*f,p[1]-Math.abs(Math.sin(t/95))*3.5*f]}
    function grumble(p,ix){return cel?[p[0]+Math.sin(t/26+ix*2)*1.3*cel,p[1]+Math.cos(t/31+ix)*.5*cel]:p}
    function hop(p){return cel?[p[0],p[1]-Math.abs(Math.sin(t/120))*7*cel]:p}
    var dp={d1:laughOff('d1',at(D1,t)),d2:laughOff('d2',at(D2,t))};
    place(P.d1,grumble(dp.d1,0));place(P.d2,grumble(dp.d2,1));
    place(P.gkw,at(GKW,t),t<12950?1:0);place(P.gkb,grumble(at(GKB,t),2),t>=12950?1:0);
    var tp=hop(at(TM,t)),yp=hop(at(YOU,t));place(P.tm,tp);place(P.you,yp,act===1?.6:1);
    var breath=t>PUFF0&&t<PUFFEND+100?.9*Math.sin(t/150):0;P.you.c.setAttribute('r',(8+breath).toFixed(2));
    P.you.core.setAttribute('cx',yp[0].toFixed(1));P.you.core.setAttribute('cy',yp[1].toFixed(1));P.you.core.setAttribute('opacity',act===1?.6:1);
    P.you.ring.setAttribute('opacity',act===3?(.35+.35*Math.sin(t/140)).toFixed(2):0);P.you.ring.setAttribute('r',act===3?(11+1.5*Math.sin(t/140)).toFixed(1):12);
    // breath clouds
    S.puffs.forEach(function(g){g.setAttribute('opacity',0)});
    for(var k=0,used=0;PUFF0+k*PUFFDT<PUFFEND;k++){var born=PUFF0+k*PUFFDT,age=t-born;if(age<0||age>PUFFLIFE||used>=S.puffs.length)continue;
      var src=at(YOU,born),side=k%2?1:-1,q=age/PUFFLIFE,pg=S.puffs[used++];
      pg.setAttribute('transform','translate('+(src[0]+side*(6+q*5)).toFixed(1)+' '+(src[1]-5-q*8).toFixed(1)+') scale('+(.6+q*.6).toFixed(2)+')');pg.setAttribute('opacity',(q<.15?q/.15:1-(q-.15)/.85).toFixed(2))}
    // laughter lines
    ['d1','d2'].forEach(function(kk,ix){var w=inW(LAUGH[kk],t),lg=S.laughs[ix];if(!w){lg.setAttribute('opacity',0);return}
      var f=Math.min(1,(t-w[0])/200,(w[1]-t)/200),p=dp[kk],fl=(Math.sin(t/70+ix)>-.2)?1:.25;
      lg.setAttribute('transform','translate('+p[0].toFixed(1)+' '+p[1].toFixed(1)+') scale('+(1+.12*Math.sin(t/60)).toFixed(2)+')');lg.setAttribute('opacity',(f*fl).toFixed(2))});
    // confetti for white celebrations
    S.conf.forEach(function(r,ci){if(!cw){r.setAttribute('opacity',0);return}
      var mid=[(yp[0]+tp[0])/2,(yp[1]+tp[1])/2],per=900,ph=((t-cw[0])+ci*per/S.conf.length)%per/per,an=ci*2.4,rad=6+ph*24,
          x=mid[0]+Math.cos(an)*rad,y=mid[1]+Math.sin(an)*rad*.7-10+ph*ph*18;
      r.setAttribute('x',x.toFixed(1));r.setAttribute('y',y.toFixed(1));r.setAttribute('transform','rotate('+((t/4+ci*40)%360).toFixed(0)+' '+x.toFixed(1)+' '+y.toFixed(1)+')');r.setAttribute('opacity',((1-ph)*cel).toFixed(2))});
    // power-up as the card lands in the player
    var pu=t>=12950&&t<13800?(t-12950)/850:-1;
    S.power.setAttribute('opacity',pu>=0?(1-pu).toFixed(2):0);if(pu>=0){var pp=at(YOU,13000);S.power.setAttribute('transform','translate('+pp[0]+' '+pp[1]+') scale('+(.5+pu*1.4).toFixed(2)+')')}
    // ball
    var b=ballAt(t);
    if(st.prev){var dx=b.p[0]-st.prev[0],dy=b.p[1]-st.prev[1];st.rot+=Math.sqrt(dx*dx+dy*dy)*16}st.prev=b.p;
    S.ball.setAttribute('transform','translate('+b.p[0].toFixed(1)+' '+b.p[1].toFixed(1)+')');S.spin.setAttribute('transform','rotate('+(st.rot%360).toFixed(0)+')');
    S.ball.setAttribute('opacity',act===2?0:1);
    if(b.fly&&(b.shot||b.pass))st.hist.unshift(b.p);else if(st.hist.length)st.hist.pop();
    if(st.hist.length>S.tails.length)st.hist.length=S.tails.length;
    S.tails.forEach(function(c,i){var h=st.hist[i];if(h&&act!==2){c.setAttribute('cx',h[0].toFixed(1));c.setAttribute('cy',h[1].toFixed(1));c.setAttribute('opacity',((1-i/S.tails.length)*(b.shot?.9:.55)).toFixed(2))}else c.setAttribute('opacity',0)});
    // goals: net shake for everyone, slam text and sparks only for the white team
    var wi=-1,since=-1;WGOALS.forEach(function(g,i){if(t>=g&&t<g+2000){wi=i;since=t-g}});
    var bs=-1;BGOALS.forEach(function(g){if(t>=g&&t<g+600)bs=t-g});
    var shake=(since>=0&&since<180)||(bs>=0&&bs<180);
    S.net.setAttribute('transform',shake?'translate(0 -3)':'');S.net.setAttribute('opacity',shake||(since>=0&&since<300)||(bs>=0&&bs<300)?1:.55);
    var gx=wi>=0?BALL.filter(function(s){return s.shot&&s.b===WGOALS[wi]})[0].fly[1][0]:108;
    S.sparks.setAttribute('opacity',since>=0&&since<700?(1-since/700).toFixed(2):0);if(since>=0)S.sparks.setAttribute('transform','translate('+gx+' 10) scale('+(0.4+Math.min(1,since/500)*1.2).toFixed(2)+')');
    if(since>=0){var q=Math.min(1,since/200),fade=since>1700?Math.max(0,1-(since-1700)/300):1;S.goal.textContent=GTXT[wi];S.goal.setAttribute('opacity',0);S.goal.setAttribute('transform','translate(108 96) scale('+(1.6-.6*q).toFixed(2)+') rotate(-6) translate(-108 -96)')}else S.goal.setAttribute('opacity',0);
    // training overlay
    var oa=t>=A1&&t<13200?Math.min(1,(t-A1)/350)*Math.min(1,(13200-t)/300):0;S.ov.setAttribute('opacity',oa.toFixed(2));
    if(oa>0){var cp=Math.min(1,Math.max(0,(t-9650)/400)),ce=1-Math.pow(1-cp,3),fly=t>12200?Math.min(1,(t-12200)/650):0,fe=fly*fly,sc=(0.6+0.4*ce)*(1-0.94*fe);
      S.card.setAttribute('transform','translate(108 '+(80+70*fe).toFixed(1)+') scale('+sc.toFixed(3)+') translate(-108 -80)');S.card.setAttribute('opacity',(cp*(fly>.92?(1-fly)/.08:1)).toFixed(2));
      S.rows.forEach(function(r,i){var on=t>=TICK[i];r.g.setAttribute('opacity',t>=TICK[i]-250?1:.35);r.ck.setAttribute('fill',on?'#2448ff':'#e3e5ea');r.cm.setAttribute('opacity',on?1:0)})}
    // scoreboard: white first
    var w=WGOALS.filter(function(g){return t>=g}).length,bl=BGOALS.filter(function(g){return t>=g}).length,score=w+' - '+bl;
    var wkn=Math.max(1,TICK.filter(function(x){return t>=x}).length);
    var clk=act===1?(18+Math.floor(t/400))+'’':act===2?'W'+wkn:Math.min(90,50+Math.floor((t-A2)/390))+'’';
    var key=act+clk+score;if(st.key!==key){st.key=key;S.clk.textContent=clk;S.hl.textContent=act===1?'First half':act===2?'Training':'Second half';S.sc.textContent=score;S.svg.parentNode.className='stage scene a'+act}
    // narration caption
    var ci=0;for(var c=0;c<CAPS.length;c++)if(t>=CAPS[c][0])ci=c;
    if(st.ci!==ci){st.ci=ci;var C=CAPS[ci],ce=S.cap;ce.classList.add('out');clearTimeout(st.ct);st.ct=setTimeout(function(){ce.textContent=C[1];ce.classList.toggle('blue',!!C[2]);ce.classList.remove('out')},st.first?0:220);st.first=false}
    // soft fade at the loop seam
    S.svg.style.opacity=t>T-450?Math.max(0,(T-t)/450):t<250?t/250:1;
  }
  function mount(stage,o){
    o=o||{};var a=o.a||0,b=o.b||T,L=b-a,sl=o.slow||SLOW;
    var S=build(stage),st={hist:[],rot:0,prev:null,key:'',ci:-1,first:true},t0=performance.now(),last=-1;
    if(o.nocap){S.cap.style.display='none';st.ci=-2}
    if(FIG.reduce()){draw(S,o.still||26900,st);if(!o.nocap)S.cap.textContent='Age is just a number\nThe pitch is calling';return}
    (function loop(){
      if(!stage.isConnected)return;
      var el=(performance.now()-t0)/sl;if(o.once&&el>=L){draw(S,b,st);S.svg.style.opacity=1;return}
      var t=a+el%L;
      if(t<last){st.hist=[];st.prev=null}last=t;
      draw(S,t,st);if(!o.once&&(a||b<T))S.svg.style.opacity=t>b-400?Math.max(0,(b-t)/400):t<a+250?(t-a)/250:1;requestAnimationFrame(loop);
    })();
  }
  return {mount:mount};
})();
