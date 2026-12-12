/* ---------- Plan engine ---------- */
var ENG=(function(){
  var DOW=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'],DOWL=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
  var PHASE=[{n:'Baseline',s:'Find your numbers. Leave 3 reps in the tank on every lift.'},
             {n:'Build',s:'A little heavier, a little faster. 2 reps in the tank.'},
             {n:'Peak',s:'Your hardest week. 1 to 2 reps in the tank, full focus on quality.'},
             {n:'Deload',s:'Half the volume, same skill. You absorb the last three weeks now.'}];
  // ---- dates (local) ----
  function key(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
  function parse(k){var p=k.split('-');return new Date(+p[0],+p[1]-1,+p[2])}
  function add(k,n){var d=parse(k);d.setDate(d.getDate()+n);return key(d)}
  function dow(k){return (parse(k).getDay()+6)%7}
  function monday(k){return add(k,-dow(k))}
  function diff(a,b){return Math.round((parse(b)-parse(a))/864e5)}
  function today(){return key(new Date())}
  // ---- week template from game days ----
  function template(p){
    var games=p.games,gi=[],roles=[],notes=[],i;
    for(i=0;i<7;i++)if(games[i])gi.push(i);
    for(i=0;i<7;i++){
      if(games[i]){roles.push({k:'G',type:games[i],prev:0,next:0});continue}
      // Distance to the nearest game, looking into last week (gprev) and next week (gnext) when the
      // weeks differ. With no gprev/gnext the week repeats itself, as before.
      var prev=99,next=99,PV=p.gprev||games,NX=p.gnext||games,a,j;
      for(a=1;a<=7;a++){j=i-a;if(j>=0?games[j]:PV[j+7]){prev=a;break}}
      for(a=1;a<=7;a++){j=i+a;if(j<7?games[j]:NX[j-7]){next=a;break}}
      // Over a week away but games exist on that side: count it as 8 days, not as no games at all.
      if(prev===99&&(gi.length||PV.some(Boolean)))prev=8;if(next===99&&(gi.length||NX.some(Boolean)))next=8;
      roles.push({k:prev===1?'R':next===1?'P':'O',prev:prev,next:next,add:[]});
    }
    var want=['H','E','U','S'].slice(0,Math.max(2,Math.min(4,p.days||3)));
    if(gi.length>=3&&want.indexOf('E')>=0){want.splice(want.indexOf('E'),1);notes.push('With three or more games a week, the games are your running. We dropped the separate engine session.')}
    function open(){var a=[];roles.forEach(function(r,d){if(r.k==='O')a.push(d)});return a}
    var placed={};
    function adj(d,k){var x=placed[k];return x!=null&&(Math.abs(x-d)===1||Math.abs(x-d)===6)}
    // No games this week for someone who usually plays: the game-pace session takes the usual game day first.
    if(!gi.length&&p.gz){var U0=p.usual||[];[0,1].forEach(function(pass){if(placed.Q!=null)return;U0.forEach(function(v,d){var r=roles[d];if(placed.Q!=null||!v||(pass===0&&v!=='league'))return;if(r.k==='O'&&r.prev>=2&&r.next>=2){r.k='Q';placed.Q=d}})})}
    // No games this week and none near it: spread the sessions evenly, as before. With games in the
    // week before or after (a week-by-week change), score the days so hard work stays clear of them.
    if(!gi.length&&placed.Q==null&&!roles.some(function(r){return r.prev<99||r.next<99})){
      var pat={2:[1,4],3:[0,2,4],4:[0,2,4,6]}[want.length]||[0,2,4];
      want.forEach(function(k,j){roles[pat[j]].k=k;placed[k]=pat[j]});
    }else{
      want.forEach(function(k){
        var o=open(),best=null,bs=-1e9;
        o.forEach(function(d){var r=roles[d],s;
          if((k==='H'||k==='E')&&placed.Q!=null&&Math.abs(placed.Q-d)<2)return;
          if(k==='H')s=Math.min(r.prev,r.next)*10+r.next;
          else if(k==='E')s=Math.min(r.prev,r.next)*10+r.next*3-(adj(d,'H')?5:0);
          else s=Math.min(r.prev,r.next)*2-(adj(d,'H')?6:0)-(adj(d,'E')?4:0);
          if(s>bs){bs=s;best=d}});
        if(best!=null){roles[best].k=k;placed[k]=best;return}
        // fallbacks when the week is full of games
        var rs=[];roles.forEach(function(r,d){if(r.k==='R')rs.push(d)});
        rs.sort(function(a,b){return roles[b].next-roles[a].next});
        if(k==='H'){if(rs.length&&roles[rs[0]].next>=2){roles[rs[0]].add.push('Hm');notes.push('No full day between games for leg day, so a short one rides along with recovery.')}else notes.push('No room for leg day this week. Your games cover it; bulletproof work is on recovery days.')}
        else if(k==='U'){if(rs.length)roles[rs[0]].add.push('U')}
        else if(k==='S'){var ps=[];roles.forEach(function(r,d){if(r.k==='P')ps.push(d)});if(ps.length)roles[ps[0]].add.push('S')}
        else if(k==='E')notes.push('No room for a separate engine session this week.');
      });
    }
    // A week with no games for a player who usually plays (p.gz, set by the app): one game-pace
    // session stands in for the game. Usual game day first, 2+ days from leg day and sprints, never
    // the day before or after a game in the next or last week. Deload weeks turn it back into rest (build).
    if(placed.Q!=null)notes.push('No games this week, so one game-pace session stands in for the game.');
    else if(!gi.length&&p.gz){
      var U=p.usual||[],qb=null,qs=-1e9;
      roles.forEach(function(r,d){if(r.k!=='O'||r.prev<2||r.next<2)return;
        var dist=99;['H','E'].forEach(function(k){var x=placed[k];if(x!=null)dist=Math.min(dist,Math.abs(x-d))});
        if(dist<2)return;
        var s=(U[d]==='league'?100:U[d]?60:0)+Math.min(dist,4)*5+Math.min(r.prev,r.next,4);
        if(s>qs){qs=s;qb=d}});
      if(qb!=null){roles[qb].k='Q';placed.Q=qb;notes.push('No games this week, so one game-pace session stands in for the game.')}
      else notes.push('No games this week and no free day for a game-pace session, so the week stays as planned.');
    }
    roles.forEach(function(r){if(r.k==='O')r.k='X'});
    if(gi.length&&!roles.some(function(r){return r.k==='X'||r.k==='R'}))notes.push('No full rest day this week. Keep primers and skill days light.');
    return {roles:roles,notes:notes};
  }
  // ---- dosing ----
  var X=' × ';
  function ctx(p,cyc,wk){
    var ph=Math.max(0,Math.min(3,wk));
    var gentle=(p.spots||[]).indexOf('knees')>=0||p.age==='50';
    return {mode:p.mode,equip:p.equip,len:p.len,ph:ph,wk:wk,I:cyc.intensity||0,focus:cyc.focus||null,light:cyc.light||null,plyo:Math.max(1,Math.min(gentle?3:4,cyc.plyo||1)),gentle:gentle,age:p.age,spots:p.spots||[],n:cyc.n||1,days:p.days,T:Math.max(1,Math.min(5,cyc.tier||1))};
  }
  function lift(c,extra){
    var s=[3,3,4,2][c.ph]+(c.len===20?-1:0)+(c.I>0&&c.ph<3?1:0)+(c.I<0?-1:0)+(c.focus==='strength'&&c.ph<3?1:0)-(c.focus==='recovery'&&c.ph<3?1:0)+(c.T>=4&&c.ph<3?1:0)+(extra||0);
    return Math.max(1,Math.min(5,s));
  }
  var TANK=['3 reps in the tank','2 reps in the tank','1 to 2 reps in the tank','easy, stop well short'];
  function it(ex,dose,note){return {ex:ex,dose:dose,note:note||''}}
  function has(c,s){return c.spots.indexOf(s)>=0}
  function sess(id,title,mins,items,lead){return {id:id,title:title,mins:mins,items:items,lead:lead||''}}
  function warm(c,mins){return it('warmup',(mins||(c.len===20?5:8))+' min')}
  var PLY=[
    {n:'Landings',d:'Learn to land: quiet feet, knees over toes, freeze for 2 seconds.',items:[['snapdown','5'],['skater','3 each way','Stick every landing for 2 seconds.'],['squatjump','4','Stick every landing.']]},
    {n:'In-place hops',d:'Quick, springy contacts without travelling.',items:[['pogo','15'],['linehops','10 s'],['squatjump','5','Land, stick, reset.']]},
    {n:'Jumps and bounds',d:'Cover distance and land under control.',items:[['broadjump','4','Stick each landing, walk back.'],['skater','5 each way','Continuous, stick the last one.'],['pogo','10 each leg','Single-leg, small and quick.']]},
    {n:'Reactive',d:'Short ground contacts, straight into the next jump.',items:[['broadjump','3 in a row','Rebound straight into the next one.'],['linehops','8 s each leg','Single-leg.'],['skater','6 each way','Off the ground fast.']]}];
  function plyoOn(c){return c.focus==='plyo'||c.light==='plyo'}
  function plyoBlock(c,kind){
    var L=PLY[c.plyo-1],sets=kind==='main'?[2,3,3,2][c.ph]:[2,2,2,1][c.ph],n=kind==='main'?3:2;
    return L.items.slice(0,n).map(function(x){var id=x[0];
      if(c.gentle&&id==='squatjump')id='snapdown';
      if(c.spots.indexOf('calves')>=0&&(id==='pogo'||id==='linehops'))id='snapdown';
      var dose=id!==x[0]?'5':x[1];
      return it(id,sets+X+dose,(x[2]&&id===x[0]?x[2]+' ':'')+(kind==='main'?'':'')+'Plyometrics level '+c.plyo+': '+L.n.toLowerCase()+'.')});
  }
  function legDay(c,mini){
    var reps=['8','6','5','8'][c.ph],s=lift(c,mini?-1:0),items=[],pw=[];
    if(!mini){
      items.push(warm(c));
      if(c.wk===0||c.wk===3){
        var re=c.wk===3,o45=c.age==='45'||c.age==='50';
        // Safety review Dec 2026: two near-top-speed build-ups right before the all-out tries; fewer tries for 40+.
        items.push(it('accel','2'+X+'30 m at 90%','Last build-ups before the tests. Walk back, then rest 2 minutes.'));
        items.push(it('test20',o45?'Best of 2':'Best of 3',re?'Retest: same surface, same start, same timing method as week 1.':'Your baseline. Full rest, about 2 minutes, between tries.'));
        items.push(it('test5105',o45?'1 each way':'Best of 2 each way',re?'Retest: same cones, same timing method.':'Your baseline. Walk back and rest fully.'));
        items[items.length-1].test='a5105';items[items.length-2].test='d20';
      }
      if(c.focus==='plyo'){items=items.concat(plyoBlock(c,'main'))}else{
      items.push(it('snapdown','2'+X+'5','Freeze each landing for 2 seconds.'));
      var gentle=has(c,'knees')||c.age==='50';
      pw={futsal:['skater','linehops'],small:['skater','squatjump'],full:['squatjump','skater']}[c.mode].slice();
      if(gentle)pw=pw.map(function(e){return e==='squatjump'?'pogo':e});
      if(has(c,'calves'))pw=pw.map(function(e){return e==='linehops'||e==='pogo'?'snapdown2':e});
      pw=pw.filter(function(e){return e!=='snapdown2'});
      var pr=[4,5,5,3][c.ph]-(c.age==='50'||c.age==='45'?1:0),ps=c.ph===3?1:2;
      var pd=function(e){return ps+X+(e==='skater'?pr+' each way':e==='linehops'?'10 s':e==='pogo'?'15':pr)};
      if(pw[0])items.push(it(pw[0],pd(pw[0])));
      if(c.len>=35&&pw[1])items.push(it(pw[1],pd(pw[1])));}
      if(c.light==='plyo'&&!c.hasS)items=items.concat(plyoBlock(c,'light'));
      if(c.len>=35&&c.ph<3&&c.wk!==0&&c.wk!==3)items.push(it('accel',[3,4,5,3][c.ph]+X+{futsal:'10 m',small:'15 m',full:'20 m'}[c.mode],'Full rest between reps.'));
    }
    var bw=c.equip==='bw',back=has(c,'back');
    items.push(it('squat',(s+(c.light==='strength'&&!mini?1:0)+(c.T>=3&&c.ph<3&&s<5?1:0))+X+(bw?'12':reps),bw?EX.squat.bw:(c.equip==='gym'&&!back?EX.squat.gym:TANK[c.ph])));
    if(!mini||c.len>=35)items.push(it('rdl',s+X+(bw?'8 each leg':reps),bw?EX.rdl.bw:back?'Go light and keep your back flat. Stop the range at your knees.':TANK[c.ph]));
    items.push(it('split',Math.max(1,s-1)+X+(bw?'10':reps)+' each leg',TANK[c.ph]));
    if(c.len===50&&!mini)items.push(it(has(c,'knees')?'bridge':'stepup',Math.max(1,s-1)+X+'8 each leg'));
    if(c.light==='recovery'&&!mini)items.push(it('foamroll','5 min','Light add-on: recovery.'));
    if(!mini)items.splice(c.light==='recovery'?items.length-1:items.length,0,it('nordic',['2'+X+'3','2'+X+'4','3'+X+'4','1'+X+'3'][c.ph],(c.n>1&&c.ph<3?'Add one rep per set from last cycle if they felt controlled. ':'')+'Slow is the whole point.'));
    return items;
  }
  function upper(c,mini){
    var s=lift(c,-1+(mini?-1:0)),items=[];
    items.push(it('pushup',s+X+'8 to 12',TANK[c.ph]));
    items.push(it('row',s+X+'10',c.equip==='bw'?EX.row.bw:TANK[c.ph]));
    if(!mini&&c.len>=35)items.push(it('plank',s+X+['20 s','30 s','40 s','20 s'][c.ph]));
    return items;
  }
  function proof(c,light){
    var items=[],cp=['2'+X+'15 s','2'+X+'20 s','3'+X+'20 s','2'+X+'15 s'][c.ph],cf=['2'+X+'12','3'+X+'12','3'+X+'15','2'+X+'10'][c.ph];
    items.push(it('copenhagen',cp+' each side',has(c,'groin')?'Start with the knee on the bench for the first cycle.':''));
    items.push(it('calf',cf+' each leg','Slow down, 3 seconds.'));
    if(!light&&(c.mode==='futsal'||has(c,'ankles')||c.len===50))items.push(it('balance','2'+X+'8 each leg'));
    return items;
  }
  function engine(c){
    var items=[warm(c)],I=c.I,f=c.focus==='engine'?2:0,rest50=c.age==='50'?15:c.age==='45'?10:0;
    if(c.mode==='full'){
      var n=[8,10,12,6][c.ph]+I*2+f-(c.len===20?4:0)+tierRep(c);
      items.push(it('tempo',Math.max(4,n)+X+'100 m','Walk back '+(40+rest50-(I>0?10:0))+' s between reps.'));
      if(c.len>=35)items.push(it('zone2',(c.len===50?20:10)+' min easy','Cool down at a talking pace.'));
    }else{
      var fut=c.mode==='futsal',r=(fut?[6,8,10,5]:[5,6,8,4])[c.ph]+I+f-(c.len===20?2:0)+tierRep(c);
      var rest=(fut?40:45)+rest50+(I<0?15:I>0?-5:0);
      items.push(it('intervals',Math.max(3,r)+X+(fut?'20 s':'30 s')+' fast',rest+' s walking rest with the ball.'));
      if(c.len>=35)items.push(it(fut?'shuttle':'accel',((fut?[4,5,6,3]:[4,4,5,3])[c.ph]+(c.T>=3&&c.ph<3?1:0))+X+(fut?'5 m there and back':'15 m'),'Walk back. Full rest.'));
      if(c.len===50)items.push(it('zone2','10 min easy','Cool down at a talking pace.'));
    }
    if(c.focus==='plyo'&&!c.hasS)items.splice(1,0,plyoBlock(c,'light')[0]);
    if(c.light==='recovery')items.push(it('mobility','90 s','Light add-on: recovery.'));
    if(c.days===2)items=items.concat(proof(c,true));
    return items;
  }
  // Tiers (Dec 2026, our own picks): extra repeat-sprint reps by tier, none in deload weeks
  var TREP=[0,1,2,3,4];
  function tierRep(c){return c.ph<3?TREP[c.T-1]:0}
  // Stand-in for a missed game: 4 x 4 min hard with 3 min easy jogging between (Helgerud et al., 2001)
  function gamePace(c){var n=c.len===20?3:4;return [warm(c),it('fourx4',n+X+'4 min hard, 3 min easy jog between',c.age==='50'?'Hard means about 8 out of 10, not all-out.':'Hard enough that talking is tough. Even pace, finish every rep.'),it('mobility','60 s','Cool down with a slow walk first.')]}
  function easyRun(c){
    var z={futsal:25,small:30,full:35}[c.mode]+[0,5,10,-5][c.ph]+c.I*5+(c.focus==='engine'?10:0)+(c.light==='engine'?5:0)-(c.len===20?10:0);
    return [it('zone2',Math.max(15,Math.min(c.len+5,z))+' min','Talking pace the whole way.'),it('wallpass','10 min','Two-touch, then one-touch.')];
  }
  function skill(c){
    var m=(c.len===20?8:c.len===35?10:12)+(c.focus==='skill'?5:0)+(c.light==='skill'?3:0),items=[it('touches',m+' min')];
    if(plyoOn(c))items=items.concat(plyoBlock(c,c.focus==='plyo'?'second':'light'));
    if(c.mode==='full')items.push(it('wallpass',m+' min'));else items.push(it('dribbling',m+' min'));
    if(c.mode==='small'&&c.len>=35)items.push(it('wallpass','8 min'));
    if(c.mode==='futsal'&&c.len>=35)items.push(it('shuffle','4'+X+'20 s','Low and quick between cones.'));
    if(!has(c,'calves')&&c.ph<3&&!plyoOn(c))items.push(it('pogo','2'+X+'15','Springy, not stompy.'));
    if(c.light==='engine')items.push(it('zone2','10 min','Light add-on: engine.'));
    items.push(it('balance','2'+X+'8 each leg'));
    return items;
  }
  function recovery(c){var r=[it('walk',(c.len===20?15:20)+' to 30 min'),it('foamroll','8 to 10 min'),it('mobility',c.focus==='recovery'?'2 min':'90 s',c.focus==='recovery'?'Extra time here: recovery focus.':''),it('wgs','3 each side')];if(c.light==='skill'||c.focus==='skill')r.push(it('touches','5 min','Easy feel for the ball.'));return r}
  function primer(c){
    var items=[it('touches','8 min','Light. Just get the feel.'),it('mobility','60 s')];
    if(c.ph<3)items.push(it('accel','3'+X+'10 m at 80%','Smooth and fast, not all-out.'));
    return items;
  }
  // ---- build one day ----
  var TITLES={H:'Leg day + power',U:'Upper body + bulletproof',P:'Primer',R:'Recovery',X:'Off',Q:'Game-pace intervals'};
  function engineTitle(m){return {futsal:'Repeat sprints',small:'Engine + ball',full:'Tempo running'}[m]}
  function skillTitle(m){return m==='full'?'Easy run + touch':'Skill + spring'}
  var LOAD={G:5,H:4,E:4,Q:4,U:2,S:2,P:1,R:1,X:0};
  function gameDay(c,r,p,d){
    var sessions=[],near=false;
    p.games.forEach(function(g,i){if(g==='league'&&i!==d&&(Math.abs(i-d)<=1||Math.abs(i-d)===6))near=true});
    var lead=MODES[c.mode].game+(r.type==='pickup'&&near?' This is pickup next to a league game: play at about 80%.':'');
    sessions.push(sess('pre','Before the game',12,[warm(c,10),it('wgs','3 each side'),it('accel','3 \u00d7 30 m build-ups','Easy to 80%, last one near game speed. Walk back.')]));
    sessions.push(sess('game',r.type==='league'?'League game':'Pickup game',0,[{ex:null,game:1,dose:'',note:''}],lead));
    sessions.push(sess('post','After the game',15,[{ex:'cooldown',kx:'walk',dose:'5 min',note:''},it('foamroll','5 to 10 min'),{ex:null,dose:'',note:'Eat a real meal with protein. Drink water. Aim for a full night of sleep.',tip:1}]));
    return sessions;
  }
  function build(p,cyc,dateK){
    var wk=Math.floor(diff(cyc.start,dateK)/7),d=dow(dateK),T=template(p),r=T.roles[d];
    var over=wk>3,c=ctx(p,cyc,over?0:wk);c.wk=over?-1:wk;c.hasS=T.roles.some(function(x){return x.k==='S'||(x.add||[]).indexOf('S')>=0});
    var day={date:dateK,dow:d,wk:wk,over:over,phase:over?null:PHASE[c.ph],role:r.k,type:r.type||null,sessions:[],notes:T.notes,load:LOAD[r.k]*(c.ph===3?.6:1)};
    var nx=r.next,pv=r.prev,why='';
    function nextTxt(){return nx>=99?'':nx===1?'Next game is tomorrow.':'Next game is in '+nx+' days.'}
    switch(r.k){
      case 'G':day.title=r.type==='league'?'League game':'Pickup game';day.sessions=gameDay(c,r,p,d);why='';break;
      case 'H':day.title=TITLES.H;day.sessions=[sess('H',TITLES.H,c.len,legDay(c))];why=(pv<99?'Your freshest day of the week, so this is the hard one. ':'The hard one this week. ')+nextTxt();break;
      case 'E':day.title=engineTitle(c.mode);day.sessions=[sess('E',engineTitle(c.mode),c.len,engine(c))];why='Running fitness, '+MODES[c.mode].n.toLowerCase()+' style: '+{futsal:'short bursts with lots of turns.',small:'repeated sprints with the ball.',full:'covering ground at a strong pace.'}[c.mode]+' '+nextTxt();break;
      case 'U':day.title=TITLES.U;day.sessions=[sess('U',TITLES.U,c.len,upper(c).concat(proof(c)))];why='Easy on the legs, hard on the things that keep you playing: groin, calves, ankles and trunk.';break;
      case 'S':day.title=skillTitle(c.mode);day.sessions=[sess('S',skillTitle(c.mode),c.len,c.mode==='full'?easyRun(c).concat(plyoOn(c)?plyoBlock(c,c.focus==='plyo'?'second':'light'):[]).concat([it('balance','2'+X+'8 each leg')]):skill(c))];why=c.mode==='full'?'An easy aerobic day with the ball. It should feel good.':'Light, fun and on the ball. Leave fresher than you arrived.';break;
      case 'Q':if(c.ph===3){day.role='X';day.load=0;day.title=TITLES.X;day.sessions=[sess('X','Off',0,[it('walk','Optional, 20 to 30 min','A walk counts. So does nothing.')])];why='No games and a deload week: rest is the plan.';break}
        day.title=TITLES.Q;day.sessions=[sess('Q',TITLES.Q,c.len===20?30:c.len===50?45:38,gamePace(c))];why='No game this week, so this stands in for it: four hard 4-minute efforts, the classic soccer fitness session. Keep tomorrow easy.';break;
      case 'P':day.title=TITLES.P;day.sessions=[sess('P','Primer',15,primer(c))];why='Game tomorrow. Short and sharp: you want springy legs, not tired ones.';break;
      case 'R':day.title=TITLES.R;day.sessions=[sess('R','Recovery',30,recovery(c))];why='Day after a game. Move, do not train. Soreness usually peaks a day or two after hard play, and easy movement helps you feel less stiff.';break;
      default:day.title=TITLES.X;day.sessions=[sess('X','Off',0,[it('walk','Optional, 20 to 30 min','A walk counts. So does nothing.')])];why='Rest is when the training turns into fitness.';
    }
    (r.add||[]).forEach(function(a){
      if(a==='U'){day.sessions.push(sess('U','Upper body + bulletproof',25,upper(c,true).concat(proof(c,true))));day.title+=' + upper body';day.load+=1}
      if(a==='Hm'){day.sessions.push(sess('Hm','Short leg day',20,legDay(c,true)));day.title+=' + short leg day';day.load+=2}
      if(a==='S'){day.sessions[0].items=day.sessions[0].items.map(function(x){return x.ex==='touches'?it('touches','10 min','Ball mastery first, then a few minutes of close-control dribbling. Light, quick feet.'):x}).concat([it('balance','2'+X+'8 each leg')]);day.title='Primer + skill'}
    });
    day.why=why;
    dedupe(day);
    return day;
  }
  // One exercise once per day (Dec 11 2026): a later copy of the same move is dropped, first one wins.
  // FAM groups moves that read as the same thing on screen (deep squat rocks and the deep squat hold).
  var FAM={squathold:'mobility'};
  function fam(ex){return FAM[ex]||ex}
  function dedupe(day){
    var seen={};
    day.sessions.forEach(function(s){s.items=s.items.filter(function(x){
      if(!x.ex||x.game||x.tip||x.test||x.srt||x.nm)return true;
      var f=fam(x.kx||x.ex);if(seen[f])return false;seen[f]=1;return true})});
    return day;
  }
  // ---- easy runs: fill the gaps around games and hard days ----
  // Rules (Dec 2026): never the day after a game; 2 days after = recovery run; later = easy run;
  // only on off and upper-body days (and light skill days outside full field). Games are the hard work.
  var RUNT=[75,90,105,60],TRUN=[0,10,15,20,25];
  function runGoal(cyc,ph){return RUNT[ph]+(ph<3?TRUN[Math.max(1,Math.min(5,cyc.tier||1))-1]:0)}
  function runs(p,cyc,mon){
    var wk=Math.floor(diff(cyc.start,mon)/7),ph=wk>3||wk<0?0:wk,T=template(p),z=0,days={},el=[],rec=[];
    var cap=p.len===20?25:p.len===50?45:40,lo=p.len===20?15:20;
    for(var i=0;i<7;i++)build(p,cyc,add(mon,i)).sessions.forEach(function(s){s.items.forEach(function(x){if(x.ex==='zone2'){var m=/^(\d+)/.exec(x.dose);if(m)z+=+m[1]}})});
    T.roles.forEach(function(r,i){if(r.prev<2||(i>0&&T.roles[i-1].k==='Q'))return;if(r.k==='X'||(r.k==='Q'&&ph===3)||r.k==='U'||(r.k==='S'&&p.mode!=='full'))(r.prev===2?rec:el).push(i)});
    // at most 3 runs a week, spread out, upper-body and skill days first, so off days stay rest days
    var room=Math.max(0,3-rec.length),pick=[];
    el.sort(function(a,b){return (T.roles[a].k==='X')-(T.roles[b].k==='X')||a-b});
    [true,false].forEach(function(spread){el.forEach(function(i){if(pick.length>=room||pick.indexOf(i)>=0)return;if(spread&&pick.concat(rec).some(function(j){return Math.abs(j-i)===1||Math.abs(j-i)===6}))return;pick.push(i)})});
    el=pick.sort();
    var left=runGoal(cyc,ph)-z;
    rec.forEach(function(i){var m=lo;days[i]={t:'rec',m:m};left-=m});
    if(el.length){var each=Math.round(Math.max(0,left)/el.length/5)*5;each=Math.max(lo,Math.min(cap,each));el.forEach(function(i){days[i]={t:'easy',m:each}})}
    Object.keys(days).forEach(function(i){days[i].prev=T.roles[i].prev;days[i].next=T.roles[i].next;days[i].role=T.roles[i].k});
    var plan=z;Object.keys(days).forEach(function(i){plan+=days[i].m});
    return {ph:ph,goal:runGoal(cyc,ph),z:z,plan:plan,days:days};
  }
  // build one session for any day, used when a missed session is moved
  function makeSession(p,cyc,dateK,sid,trim){
    var wk=Math.floor(diff(cyc.start,dateK)/7),over=wk>3,c=ctx(p,cyc,over?0:wk),T=template(p);
    c.wk=-1;c.hasS=T.roles.some(function(x){return x.k==='S'});
    var s;
    if(sid==='H')s=sess('H',TITLES.H,c.len,legDay(c));
    else if(sid==='E')s=sess('E',engineTitle(c.mode),c.len,engine(c));
    else if(sid==='U')s=sess('U',TITLES.U,c.len,upper(c).concat(proof(c)));
    else s=sess('Hm','Key lifts from leg day',20,legDay(c,true));
    if(trim)s.items=s.items.filter(function(x){return TRIM.indexOf(x.ex)<0});
    return s;
  }
  var TRIM=['squatjump','linehops','pogo','skater','accel','shuttle','stepup','broadjump'];
  // readiness after a game: 0 green, 1 amber, 2 red
  function readiness(ci){if(!ci)return -1;var s=(ci.legs||0)+(ci.sleep||0);if(ci.pain===2||s>=4)return 2;if(ci.pain===1||s>=2)return 1;return 0}
  function adjust(day,level){
    if(level<1||day.role==='G')return day;
    var hard=['H','E','Q','S','Hm','mH','mE','mHm'];
    if(level===2){
      var keep=day.sessions.filter(function(s){return hard.indexOf(s.id)<0});
      if(keep.length<day.sessions.length){
        keep.unshift(sess('RS','Reset day',25,[it('walk','20 min'),it('mobility','90 s'),it('foamroll','8 min'),it('deadbug','2'+X+'6 each side')],'Your check-in says your body needs a break. Today is a reset, not a skip. The hard session is gone, not moved: do not try to fit it in later.'));
        day.sessions=keep;day.title='Reset day';day.adjusted=2;day.load=1;
      }
      return day;
    }
    var changed=false;
    day.sessions.forEach(function(s){
      if(hard.indexOf(s.id)<0)return;
      s.items=s.items.filter(function(x){return TRIM.concat(['test10','test20','test5105']).indexOf(x.ex)<0||(changed=true,false)});
      s.items.forEach(function(x){var m=/^(\d+)( × .*)$/.exec(x.dose||'');if(m&&+m[1]>1&&x.ex!=='warmup'){x.dose=(+m[1]-1)+m[2];changed=true}});
    });
    if(changed){day.adjusted=1;day.load=Math.max(1,day.load-1.5)}
    return day;
  }
  return {dedupe:dedupe,fam:fam,runs:runs,RUNT:RUNT,TRUN:TRUN,TREP:TREP,PLY:PLY,makeSession:makeSession,TITLES:TITLES,engineTitle:engineTitle,LOAD:LOAD,key:key,parse:parse,add:add,dow:dow,monday:monday,diff:diff,today:today,template:template,build:build,readiness:readiness,adjust:adjust,PHASE:PHASE,DOW:DOW,DOWL:DOWL};
})();
