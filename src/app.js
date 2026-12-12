/* ---------- Second Half app ---------- */
(function(){
'use strict';
var $=function(s,r){return (r||document).querySelector(s)};
var $$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
var KEY='second-half-v1';
var D=ENG;
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}

/* ---- exercise auto-linking: discreet outline on every mention ---- */
var ALIAS=[['single-leg balance','slstand'],['heel and toe walks?','heeltoe'],['hop and stick','hopstick'],['deep squat holds?','squathold'],['half-kneeling to stand','kneelrise'],['floor sit-to-stand','floorrise'],['turkish get-ups?','tgu'],['sit-to-rise (?:check|test)','srt'],['tempo bodyweight squats?','bwsquat'],['backpack rows?','bprow'],['barbell back squats?','bbsquat'],['(?:barbell )?bench press(?:es)?','bench'],['leg press(?:es)?','legpress'],['(?:lying )?leg curls?','legcurl'],['dynamic warm-ups?','warmup'],['warm-ups?','warmup'],['world’s greatest stretch','wgs'],['deep squat rocks?','mobility'],['foam roll(?:ing)?','foamroll'],
 ['recovery walks?','walk'],['goblet squats?','squat'],['barbell back squats?','squat'],['bodyweight squats?','squat'],['romanian deadlifts?','rdl'],['rdls?','rdl'],
 ['bulgarian split squats?','split'],['split squats?','split'],['step-ups?','stepup'],['single-leg glute bridges?','bridge'],['glute bridges?','bridge'],['two-leg bridges?','bridge'],
 ['calf raises?','calf'],['nordic hamstring curls?','nordic'],['nordics?','nordic'],['copenhagen planks?','copenhagen'],['copenhagens?','copenhagen'],
 ['single-leg reach(?:es)?','balance'],['push-ups?','pushup'],['dumbbell rows?','row'],['towel rows?','row'],['dead bugs?','deadbug'],['planks?','plank'],['snap-downs?','snapdown'],
 ['squat jumps?','squatjump'],['skater hops?','skater'],['line hops','linehops'],['ankle hops','pogo'],['easy runs?','zone2'],['zone 2','zone2'],['tempo runs?','tempo'],
 ['acceleration sprints?','accel'],['build-up runs?','accel'],['build-ups','accel'],['strides','accel'],['change-of-direction shuttles?','shuttle'],['shuttles?','shuttle'],
 ['ball intervals?','intervals'],['defensive shuffles?','shuffle'],['side shuffles?','shuffle'],['close-control dribbling','dribbling'],['dribbling','dribbling'],['ball mastery','touches'],['wall passing','wallpass'],['wall passes','wallpass']];
ALIAS.sort(function(a,b){return b[0].length-a[0].length});
var ARE=new RegExp('(^|[^\\w-])('+ALIAS.map(function(a){return a[0]}).join('|')+')(?![\\w-])','gi');
var AMAP=ALIAS.map(function(a){return [new RegExp('^(?:'+a[0]+')$','i'),a[1]]});
function aliasId(m){for(var i=0;i<AMAP.length;i++)if(AMAP[i][0].test(m))return AMAP[i][1];return null}
/* walking steps for a distance in a dose: about 0.75 m a step (heel-to-toe: a foot length, about 0.27 m) */
function stepN(m){var n=m/0.75;return n>=20?Math.round(n/5)*5:Math.round(n)}
function stChip(dose,ex){var m=/(\d+) m\b/.exec(dose||'');if(!m)return '';var n=+m[1],h=ex==='heeltoe';
  return '<em class="stpc" title="'+n+' m">About '+(h?Math.round(n/0.27/5)*5+' heel-to-toe':stepN(n)+' walking')+' steps</em>'}
function rich(t,self){return esc(t).replace(ARE,function(all,pre,m){var id=aliasId(m);if(!id||id===self||!EX[id])return all;return pre+'<button type="button" class="xm" data-act="ex" data-ex="'+id+'">'+m+'</button>'})}

/* ---- state ---- */
function fresh(){return {v:1,profile:null,cyc:[],log:{},checks:{},over:{},seen:{},ach:{},flags:{},moves:{},tests:{},gp:{},gc:{},adj:{},wt:{},fuel:{},gl:{},ank:{},srt:{},mt:{},tomb:{},addt:{},mx:{},mxp:{},run:{},yy:{},rp:{},heart:{},ret:{},last:'',updated:0}}
var S=fresh();
/* Safety review (Dec 2026): heart check (PAR-Q+ items 1 to 3 plus AHA family history), post-game pain site and red flags */
var HQ=['Has a doctor ever said you have a heart condition or high\u00a0blood\u00a0pressure?','Do you get chest pain or pressure, at rest or when you\u00a0are\u00a0active?','In the last year, have you fainted, or lost your balance\u00a0from\u00a0dizziness?','When you exercise, do you get unusual breathlessness or a racing or\u00a0skipping\u00a0heartbeat?','Did a close relative die suddenly from a heart problem before\u00a0age\u00a050?'];
var PAINW={ankle:'Ankle',knee:'Knee',ham:'Hamstring',groin:'Groin',calf:'Calf or Achilles',back:'Back',other:'Somewhere else'};
var RFL={swell:'Swelling',give:'Knee gave way or locked',pop:'Felt or heard a pop',wt:'Can’t put full weight on it'};
function hflag(f){return f.slice(0,2)==='q:'||f.slice(0,5)==='sick:'||f.slice(0,4)==='rfok'}
var APPS={str:['Strength','strength app or plan','Lifting and gym programs'],run:['Running','running app or plan','Runs, intervals and race plans'],ball:['Ball work','ball-skills app or plan','Touches, juggling and drills']};
var APPF={H:'str',Hm:'str',mH:'str',mHm:'str',E:'run',mE:'run',Q:'run',S:'ball'};
function cleanApps(a){var r={};if(a&&typeof a==='object')Object.keys(APPS).forEach(function(k){if(typeof a[k]==='string')r[k]=a[k].replace(/[\u0000-\u001f<>]/g,'').slice(0,24)});return r}
function clean(o){
  var s=fresh();if(!o||typeof o!=='object')return s;
  var p=o.profile;
  if(p&&typeof p==='object'&&MODES[p.mode]){
    var g=Array.isArray(p.games)&&p.games.length===7?p.games.map(function(x){return x==='league'||x==='pickup'?x:null}):[null,null,null,null,null,null,null];
    s.profile={mode:p.mode,games:g,days:[2,3,4].indexOf(+p.days)>=0?+p.days:3,len:[20,35,50].indexOf(+p.len)>=0?+p.len:35,
      equip:['gym','db','bw'].indexOf(p.equip)>=0?p.equip:'db',age:['25','35','45','50'].indexOf(String(p.age))>=0?String(p.age):String(p.age)==='40'?'45':'35',
      spots:Array.isArray(p.spots)?p.spots.filter(function(x){return SPOTS[x]}):[],name:typeof p.name==='string'?p.name.replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,24):'',apps:cleanApps(p.apps)};
    if(p.sched==='weekly')s.profile.sched='weekly';var gw=cleanGW(p.gw);if(Object.keys(gw).length)s.profile.gw=gw;
  }
  if(Array.isArray(o.cyc))s.cyc=o.cyc.filter(function(c){return c&&/^\d{4}-\d\d-\d\d$/.test(c.start)}).map(function(c,i){return {n:i+1,start:D.monday(c.start),intensity:[-1,0,1].indexOf(+c.intensity)>=0?+c.intensity:0,focus:FOCUS[c.focus]?c.focus:null,light:FOCUS[c.light]&&c.light!==c.focus?c.light:null,plyo:clamp(c.plyo||1,1,4),tier:clamp(c.tier||1,1,5)}});
  ['log','checks','over','seen','ach','flags'].forEach(function(k){var src=o[k];if(src&&typeof src==='object')Object.keys(src).forEach(function(x){if(x.length<64)s[k][x]=src[x]})});
  if(o.moves&&typeof o.moves==='object')Object.keys(o.moves).forEach(function(m){var v=o.moves[m];if(!/^\d{4}-\d\d-\d\d:(H|E|U)$/.test(m)||!v)return;
    s.moves[m]={to:/^\d{4}-\d\d-\d\d$/.test(v.to)?v.to:null,kind:['move','fold','drop'].indexOf(v.kind)>=0?v.kind:'drop',trim:!!v.trim};if(!s.moves[m].to)s.moves[m].kind='drop'});
  ['gp','gc'].forEach(function(f){if(o[f]&&typeof o[f]==='object')Object.keys(o[f]).forEach(function(k){if(/^\d{4}-\d\d-\d\d$/.test(k)){var v=clamp(o[f][k],0,f==='gp'?5:31);s[f][k]=v}})});
  if(o.tests&&typeof o.tests==='object')Object.keys(o.tests).forEach(function(n){if(!/^\d{1,3}$/.test(n))return;var t=o.tests[n],out={};
    ['base','re'].forEach(function(sl){var x=t&&t[sl];if(!x)return;var y={};['d10','d20','a5105'].forEach(function(f){var v=+x[f];if(v>=1&&v<=15)y[f]=Math.round(v*100)/100;var tr=x['t_'+f];if(Array.isArray(tr)){var q=tr.slice(0,3).map(function(z){z=+z;return z>=1&&z<=15?Math.round(z*100)/100:null});if(q.some(function(z){return z!=null}))y['t_'+f]=q}});if(Object.keys(y).length){y.date=typeof x.date==='string'?x.date.slice(0,10):'';out[sl]=y}});
    if(Object.keys(out).length)s.tests[n]=out});
  Object.keys(s.checks).forEach(function(k){var c=s.checks[k];if(!c||typeof c!=='object')delete s.checks[k];else {var y={legs:clamp(c.legs,0,3),sleep:clamp(c.sleep,0,2),pain:clamp(c.pain,0,2)};if(PAINW[c.where])y.where=c.where;if(Array.isArray(c.rf)){var rf=c.rf.filter(function(x){return RFL[x]});if(rf.length)y.rf=rf}s.checks[k]=y}});
  Object.keys(s.log).forEach(function(k){if(s.log[k]!==1&&s.log[k]!==2)delete s.log[k]});
  if(o.mt&&typeof o.mt==='object')['cyc','ank','profile'].forEach(function(f){if(+o.mt[f]>0)s.mt[f]=+o.mt[f]});
  ['tomb','addt'].forEach(function(f){if(o[f]&&typeof o[f]==='object')Object.keys(o[f]).slice(-600).forEach(function(k){if(/^(log|moves|adj|run)\|/.test(k)&&+o[f][k]>0)s[f][k]=+o[f][k]})});
  if(o.ank&&typeof o.ank==='object'){s.ank={on:!!o.ank.on,lvl:clamp(o.ank.lvl||1,1,4)};if(/^\d{4}-\d\d-\d\d$/.test(o.ank.since))s.ank.since=o.ank.since;if(['L','R','B'].indexOf(o.ank.side)>=0)s.ank.side=o.ank.side}
  if(o.mx&&typeof o.mx==='object')['ach','knee','heel'].forEach(function(k){var m=o.mx[k];if(m&&typeof m==='object')s.mx[k]={on:!!m.on,lvl:clamp(m.lvl||1,1,4),good:clamp(m.good||0,0,3),since:/^\d{4}-\d\d-\d\d$/.test(m.since)?m.since:''}});
  if(o.mxp&&typeof o.mxp==='object')Object.keys(o.mxp).forEach(function(k){var e=o.mxp[k],p=k.split('|');if(e&&typeof e==='object'&&/^\d{4}-\d\d-\d\d$/.test(p[0])&&['ach','knee','heel','ank'].indexOf(p[1])>=0){var x={};if(e.d!=null)x.d=clamp(e.d,0,10);if(e.m!=null)x.m=clamp(e.m,0,10);s.mxp[k]=x}});
  if(o.run&&typeof o.run==='object')Object.keys(o.run).forEach(function(k){var v=o.run[k];if(/^\d{4}-\d\d-\d\d$/.test(k)&&v&&+v.m>=1)s.run[k]={m:clamp(v.m,1,300),via:['run','bike','walk'].indexOf(v.via)>=0?v.via:'run'}});
  if(o.yy&&typeof o.yy==='object')Object.keys(o.yy).forEach(function(k){var v=+o.yy[k];if(/^\d{4}-\d\d-\d\d$/.test(k)&&v>=40&&v<=4000)s.yy[k]=Math.round(v/40)*40});
  if(o.srt&&typeof o.srt==='object')Object.keys(o.srt).forEach(function(k){var v=+o.srt[k];if(/^\d{4}-\d\d-\d\d$/.test(k)&&v>=0&&v<=10)s.srt[k]=Math.round(v*2)/2});
  if(o.gl&&typeof o.gl==='object')Object.keys(o.gl).forEach(function(k){var v=+o.gl[k];if(/^\d{4}-\d\d-\d\d$/.test(k)&&v>=1&&v<=5)s.gl[k]=Math.round(v)});
  if(o.fuel&&typeof o.fuel==='object')Object.keys(o.fuel).forEach(function(k){var f=o.fuel[k];if(/^\d{4}-\d\d-\d\d$/.test(k)&&f&&typeof f==='object'){var r={};if(FUEL[f.p])r.p=f.p;if(f.done)r.done=1;s.fuel[k]=r}});
  if(o.wt&&typeof o.wt==='object')Object.keys(o.wt).forEach(function(e){if(!WT[e]||!Array.isArray(o.wt[e]))return;var L=o.wt[e].filter(function(x){return x&&/^\d{4}-\d\d-\d\d$/.test(x.d)&&+x.w>=0&&+x.w<=3000}).map(function(x){return {d:x.d,w:Math.round(+x.w*10)/10,u:x.u==='kg'?'kg':'lb',e:[0,1,2].indexOf(+x.e)>=0?+x.e:1,dl:!!x.dl,r:x.r>=1&&x.r<=100?Math.round(x.r):undefined,s:x.s>=1&&x.s<=10?Math.round(x.s):undefined,p:x.p>=1&&x.p<=10?Math.round(x.p):undefined,t:x.t>=1&&x.t<=100?Math.round(x.t):undefined}}).map(function(x){Object.keys(x).forEach(function(f){if(x[f]===undefined)delete x[f]});return x}).sort(function(a,b){return a.d<b.d?-1:1});if(L.length)s.wt[e]=L.slice(-30)});
  if(o.rp&&typeof o.rp==='object')Object.keys(o.rp).forEach(function(e){if(!/^[a-z0-9]{2,20}$/.test(e)||!Array.isArray(o.rp[e]))return;var L=o.rp[e].filter(function(x){return x&&/^\d{4}-\d\d-\d\d$/.test(x.d)&&+x.r>=1&&+x.r<=100}).map(function(x){var y={d:x.d,r:Math.round(+x.r),s:clamp(x.s||1,1,10),e:[0,1,2].indexOf(+x.e)>=0?+x.e:1};if(x.p>=1&&x.p<=10)y.p=Math.round(x.p);if(x.t>=1&&x.t<=100)y.t=Math.round(x.t);return y}).sort(function(a,b){return a.d<b.d?-1:1});if(L.length)s.rp[e]=L.slice(-30)});
  if(o.adj&&typeof o.adj==='object')Object.keys(o.adj).forEach(function(k){if(/^\d{4}-\d\d-\d\d$/.test(k)){var r=cleanAdj(o.adj[k]);if(r)s.adj[k]=r}});
  if(o.heart&&typeof o.heart==='object'&&Array.isArray(o.heart.a)&&o.heart.a.length===HQ.length){s.heart={a:o.heart.a.map(function(x){return x?1:0}),d:/^\d{4}-\d\d-\d\d$/.test(o.heart.d)?o.heart.d:''};if(o.heart.ok)s.heart.ok=1}
  if(o.ret&&typeof o.ret==='object'&&/^\d{4}-\d\d-\d\d$/.test(o.ret.from)){s.ret={from:o.ret.from,gap:clamp(o.ret.gap,0,999)};if(o.ret.off)s.ret.off=1}
  s.last=typeof o.last==='string'?o.last:'';s.updated=+o.updated||0;
  if(s.profile&&!s.cyc.length)s.cyc=[{n:1,start:D.monday(D.today()),intensity:0,focus:null}];
  if(!s.profile)s.cyc=[];
  return s;
}
/* ---- weights: log, suggest, progress ---- */
var FUEL={yog:{n:'Greek yogurt bowl',d:'About 2 cups of plain Greek yogurt, a handful of berries, a sprinkle of granola.'},
  egg:{n:'Eggs on toast',d:'3 eggs plus a scoop of cottage cheese, 1 or 2 slices of whole-grain toast, a piece of fruit.'},
  wrap:{n:'Chicken wrap',d:'A palm and a half of chicken, salad and a little sauce in a wrap.'},
  shake:{n:'Shake and a banana',d:'A protein shake made with milk, plus a banana. Fastest option.'},
  plate:{n:'Dinner plate',d:'1 to 2 palms of protein, a fist of rice, potatoes or pasta, half the plate vegetables.'}};
var WT={bbsquat:{lb:5,kg:2.5,h:'Total, bar included'},bench:{lb:5,kg:2.5,h:'Total, bar included'},legpress:{lb:10,kg:5,h:'Plates or stack'},legcurl:{lb:5,kg:2.5,h:'Stack'},squat:{lb:5,kg:2,h:'One dumbbell or kettlebell'},rdl:{lb:5,kg:2,h:'Per dumbbell, or bar total'},split:{lb:5,kg:2,h:'Per dumbbell'},stepup:{lb:5,kg:2,h:'Per dumbbell'},row:{lb:5,kg:2,h:'Per dumbbell'},calf:{lb:5,kg:2,h:'Added weight'}};
function wUnit(){return S.flags.kg?'kg':'lb'}
function wConv(w,u){var t=wUnit();if(u===t)return w;var v=u==='kg'?w*2.2046:w/2.2046;return Math.round(v*2)/2}
function wFmt(w){return (Math.round(w*10)/10).toString()+' '+wUnit()}
function wHist(ex,before){return (S.wt[ex]||[]).filter(function(x){return !before||x.d<before})}
function wSug(ex,k){
  var H=wHist(ex,k);if(!H.length||!WT[ex])return null;
  var d=plan(k),dl=d&&d.phase&&d.phase.n==='Deload',inc=WT[ex][wUnit()];
  var base=null;for(var i=H.length-1;i>=0;i--)if(!H[i].dl){base=H[i];break}
  if(!base)base=H[H.length-1];
  var w=wConv(base.w,base.u);
  if(dl){var r=wUnit()==='kg'?2.5:5;return Math.max(0,Math.round(w*0.85/r)*r)}
  var gap=D.diff(base.d,k);
  // Back after 2+ weeks without this lift: start about 10% lighter, 20% after 4+ weeks (our rule, safety review Dec 2026)
  if(gap>=14){var rr=wUnit()==='kg'?2.5:5;return Math.max(0,Math.round(w*(gap>=28?0.8:0.9)/rr)*rr)}
  var step=gap>21?0:base.e===0?2:base.e===2?0:1;
  // reps logged (Dec 2026): the weight only goes up once every planned set hit its reps
  if(base.r!=null&&base.t&&(base.r<base.t||(base.p&&base.s<base.p)))step=0;
  if(S.flags.wl&&base.e===0&&step>0)step=1;
  if(S.flags.wl&&step>0&&base.e!==0){step=1;var bi=H.indexOf(base),pv=bi>0?H[bi-1]:null;if(!pv||wConv(pv.w,pv.u)!==w)step=0}
  return Math.max(0,w+step*inc);
}
function wToday(ex,k){var L=S.wt[ex]||[];for(var i=0;i<L.length;i++)if(L[i].d===k)return L[i];return null}
function wSave(ex,k,w,e,R){
  if(!WT[ex]||!(w>=0))return;var d=plan(k),L=(S.wt[ex]||[]).filter(function(x){return x.d!==k});
  var o={d:k,w:Math.round(w*10)/10,u:wUnit(),e:[0,1,2].indexOf(e)>=0?e:1,dl:!!(d&&d.phase&&d.phase.n==='Deload')};
  if(R&&R.r>=1){o.r=R.r;o.s=R.s||1;if(R.p)o.p=R.p;if(R.t)o.t=R.t}
  L.push(o);
  L.sort(function(a,b){return a.d<b.d?-1:1});S.wt[ex]=L.slice(-30);
}
/* ---- weight and reps logging (Dec 2026, Ben picked B: one line for all sets) ----
   Weighted lifts (WT) log weight, reps per set, sets done and feel. Bodyweight moves log reps per set,
   sets done and feel in S.rp. Double progression (our pick): weight goes up only once every planned set
   hit its reps; bodyweight moves aim for one more rep after a clean session. */
function doseSR(dose){var m=/^(\d+) × (\d+)(?: to (\d+))?(?![\d.]| ?(?:s|sec|min|m|km|seconds?)\b)/.exec(dose||'');return m?{p:+m[1],t:+(m[3]||m[2]),lo:+m[2]}:null}
function logKind(it){if(!it||!it.key||!EX[it.ex])return null;var sr=doseSR(it.dose);
  if(WT[it.ex]&&!(EX[it.ex].bw&&it.note===EX[it.ex].bw))return 'w';
  if(sr&&['intervals','shuttle','accel','tempo','warmup','touches','wallpass'].indexOf(it.ex)<0)return 'r';return null}
function rToday(ex,k){var L=S.rp[ex]||[];for(var i=0;i<L.length;i++)if(L[i].d===k)return L[i];return null}
function rLast(ex,k){var L=(S.rp[ex]||[]).filter(function(x){return x.d<k});return L.length?L[L.length-1]:null}
function rHit(x){return x&&x.t&&x.r>=x.t&&(!x.p||x.s>=x.p)&&x.e<2}
function rSug(ex,k,sr){var L=rLast(ex,k),t=sr?sr.t:null;if(!L)return t;if(D.diff(L.d,k)>21)return t||L.r;return rHit(L)?Math.max(t||0,L.r+1):Math.max(1,L.r)}
function rSave(ex,k,R,e){var L=(S.rp[ex]||[]).filter(function(x){return x.d!==k});var o={d:k,r:R.r,s:R.s||1,e:[0,1,2].indexOf(e)>=0?e:1};if(R.p)o.p=R.p;if(R.t)o.t=R.t;L.push(o);L.sort(function(a,b){return a.d<b.d?-1:1});S.rp[ex]=L.slice(-30)}
function stepper(cls,act,val,lab,id){return '<div class="wrow"><button type="button" class="wstep" data-act="'+act+'" data-v="-1" aria-label="'+lab+' down">−</button><label class="sr" for="'+id+'">'+lab+'</label><input id="'+id+'" class="wv '+cls+'" inputmode="decimal" autocomplete="off" value="'+(val!=null?val:'')+'" placeholder="0"><button type="button" class="wstep" data-act="'+act+'" data-v="1" aria-label="'+lab+' up">+</button></div>'}
function setsPick(p,v){var n=Math.max(3,(p||3)+1),h='';for(var i=1;i<=n;i++)h+='<button type="button" role="radio" aria-checked="'+(i===v)+'" data-act="wsets" data-v="'+i+'">'+i+'</button>';return '<div class="weff wsets" role="radiogroup" aria-label="Sets done"><span>Sets done</span>'+h+'</div>'}
function feelPick(e){return '<div class="weff" role="radiogroup" aria-label="How did it feel?"><span>How did it feel?</span>'+['Easy','Right','Hard'].map(function(n,i){return '<button type="button" role="radio" aria-checked="'+(e===i)+'" data-act="weff" data-v="'+i+'">'+n+'</button>'}).join('')+'</div>'}
function wBox(it,k,cls){
  var ex=it.ex,kind=logKind(it),sr=doseSR(it.dose)||{};if(!kind)return '';
  var id=ex+(cls?'b':'g');
  if(kind==='r'){var rc=rToday(ex,k),rv=rc?rc.r:rSug(ex,k,sr),rs=rc?rc.s:(sr.p||1),re=rc?rc.e:(UI.weff!=null?UI.weff:1);
    return '<div class="wbox rbox'+(cls?' '+cls:'')+'" data-ex="'+ex+'" data-k="'+esc(it.key)+'" data-kind="r" data-p="'+(sr.p||'')+'" data-t="'+(sr.t||'')+'"><div class="wl"><b>Reps per set</b><span>'+(rc?'Logged today':'Bodyweight, so reps are all you need to log.')+'</span></div>'+
      stepper('rv','rstep',rv,'Reps per set','rv'+id)+setsPick(sr.p,rs)+feelPick(re)+'</div>'}
  var cur=wToday(ex,k),sug=wSug(ex,k),v=cur?wConv(cur.w,cur.u):sug,e=cur?cur.e:(UI.weff!=null?UI.weff:1),r=cur&&cur.r?cur.r:(sr.t||null),sn=cur&&cur.s?cur.s:(sr.p||1);
  var lab=cur?'Logged today':sug!=null?'Suggested from last time':'First time: pick a weight that leaves 2 to 3 good reps';
  return '<div class="wbox'+(cls?' '+cls:'')+'" data-ex="'+ex+'" data-k="'+esc(it.key)+'" data-kind="w" data-p="'+(sr.p||'')+'" data-t="'+(sr.t||'')+'"><div class="wl"><b>'+esc(lab)+'</b><span>'+esc(WT[ex].h)+'</span></div>'+
    '<div class="two"><div><div class="wl2"><b>Weight</b><button type="button" class="wunit" data-act="wunit" aria-label="Switch units">'+wUnit()+'</button></div>'+stepper('wwv','wstep',v,'Weight in '+wUnit(),'wv'+id)+'</div>'+
    '<div><div class="wl2"><b>Reps</b><span>per set</span></div>'+stepper('rv','rstep',r,'Reps per set','rv'+id)+'</div></div>'+
    setsPick(sr.p,sn)+feelPick(e)+'</div>';
}
function wRead(box){function num(sel){var el=$(sel,box);if(!el)return null;var v=parseFloat(String(el.value).replace(',','.'));return isFinite(v)?v:null}
  var on=$('.weff:not(.wsets) [aria-checked=true]',box),so=$('.wsets [aria-checked=true]',box),r=num('.rv');
  return {w:num('.wwv'),r:r!=null&&r>=1&&r<=100?Math.round(r):null,s:so?+so.getAttribute('data-v'):1,e:on?+on.getAttribute('data-v'):1,p:+box.getAttribute('data-p')||null,t:+box.getAttribute('data-t')||null,kind:box.getAttribute('data-kind')}}
function logSave(ex,k,R){if(R.kind==='r'){if(R.r==null)return false;rSave(ex,k,R,R.e);an('weight_logged',{ex:anEx(ex)});return true}if(R.w==null)return false;wSave(ex,k,R.w,R.e,R);an('weight_logged',{ex:anEx(ex)});return true}
function nextLine(it,k){var kind=logKind(it),sr=doseSR(it.dose);if(!sr)return '';
  if(kind==='w')return '<p class="nxt">Hit '+sr.t+' reps on every set and the weight goes up next time out.</p>';
  var L=rToday(it.ex,k)||rLast(it.ex,k);return '<p class="nxt">'+(L&&rHit(L)?'Next time: aim for <b>'+(L.r+1)+' reps</b> a set.':'Hit '+sr.t+' on every set with control, then add one rep next time.')+'</p>'}
function wSheet(key){
  var it=itemByKey(key),kind=logKind(it);if(!kind)return;var k=key.split('|')[0],x=EX[it.ex];UI.weff=null;
  openSheet('<div class="exh"><div class="cat">'+(kind==='w'?'Log weight and reps':'Log reps')+' · '+esc(it.dose)+'</div><h2 class="disp">'+esc(it.nm||x.n)+'</h2></div>'+wBox(it,k,'big')+nextLine(it,k)+wHistHTML(it.ex,kind)+'<div class="shacts"><button type="button" class="btn blue" data-act="wsave" data-k="'+esc(key)+'">Save and mark done</button></div>',x.n);
}
function logFmt(x,kind){if(kind==='r')return (x.s>1?x.s+' × ':'')+x.r+' reps';return wFmt(wConv(x.w,x.u))+(x.r?', '+(x.s?x.s+' × ':'')+x.r:'')}
function wHistHTML(ex,kind){var H=((kind==='r'?S.rp:S.wt)[ex]||[]).slice(-4).reverse();if(!H.length)return '';return '<div class="whist"><h3>Recent</h3>'+H.map(function(x){return '<div><span>'+esc(fmtDate(x.d))+'</span><b>'+esc(logFmt(x,kind))+'</b><em>'+['Easy','Right','Hard'][x.e]+(x.dl?' · deload':'')+'</em></div>'}).join('')+'</div>'}
function liftsHTML(){
  var ids=Object.keys(S.wt).filter(function(e){return WT[e]&&EX[e]&&S.wt[e].length}),rids=Object.keys(S.rp).filter(function(e){return EX[e]&&S.rp[e].length});if(!ids.length&&!rids.length)return '';
  return '<section class="lifts"><h2 class="disp">Lifts</h2><p class="xs mut">Your logged weights and reps. Next time is suggested from your last session.</p>'+ids.map(function(e){var H=S.wt[e],a=H[0],z=H[H.length-1],nx=wSug(e,D.add(D.today(),1));
    return '<div class="lr"><span class="ln">'+esc(EX[e].n)+'</span><span class="lv">'+(H.length>1?wFmt(wConv(a.w,a.u))+' → ':'')+'<b>'+esc(logFmt(z,'w'))+'</b></span>'+(nx!=null?'<span class="lnx">Next: '+wFmt(nx)+'</span>':'')+'</div>'}).join('')+
    rids.map(function(e){var H=S.rp[e],a=H[0],z=H[H.length-1];return '<div class="lr"><span class="ln">'+esc(EX[e].n)+'</span><span class="lv">'+(H.length>1?a.r+' → ':'')+'<b>'+esc(logFmt(z,'r'))+'</b></span>'+(rHit(z)?'<span class="lnx">Next: '+(z.r+1)+' reps</span>':'')+'</div>'}).join('')+'</section>';
}
function cleanAdj(a){
  if(!a||typeof a!=='object')return null;
  var str=function(v,n){return typeof v==='string'?v.replace(/[\u0000-\u001f<>]/g,'').slice(0,n):''},okx=function(e){return typeof e==='string'&&(EX[e]||/^[a-z][a-z0-9]{1,23}$/.test(e))},exl=function(l){return Array.isArray(l)?l.filter(okx):[]};
  var r={title:str(a.title,40),head:str(a.head,60),why:str(a.why,200),mins:a.mins!=null?clamp(a.mins,0,180):null,note:str(a.note,400),off:!!a.off,all:!!a.all,drop:exl(a.drop),dose:{},swap:{},add:[]};
  if(a.load!=null)r.load=clamp(a.load,0,5);
  if(a.text)r.text=str(a.text,200);
  if(a.sw&&typeof a.sw==='object'){r.sw={};Object.keys(a.sw).forEach(function(e){var v=a.sw[e];if(!okx(e)||!v||!okx(v.from))return;var o={from:v.from,base:okx(v.base)?v.base:v.from,add:!!v.add,easy:v.easy?1:0};if(v.prev&&okx(v.prev.ex))o.prev={ex:v.prev.ex,dose:str(v.prev.dose,40),note:str(v.prev.note,160)};r.sw[e]=o})}
  if(a.dose&&typeof a.dose==='object')Object.keys(a.dose).forEach(function(e){if(okx(e))r.dose[e]=str(a.dose[e],40)});
  if(a.swap&&typeof a.swap==='object')Object.keys(a.swap).forEach(function(e){var v=a.swap[e];if(okx(e)&&v&&okx(v.ex))r.swap[e]={ex:v.ex,dose:str(v.dose,40),note:str(v.note,160)}});
  if(Array.isArray(a.add))a.add.slice(0,12).forEach(function(x){if(x&&okx(x.ex)){var o={ex:x.ex,dose:str(x.dose,40),note:str(x.note,160),at:x.at==='start'?'start':x.at==='afterwarm'?'afterwarm':'end'};if(['d10','d20','a5105'].indexOf(x.test)>=0)o.test=x.test;var nm=str(x.nm||x.name,48);if(nm)o.nm=nm;r.add.push(o)}});
  return r;
}
function clamp(v,a,b){v=Math.round(+v||0);return Math.max(a,Math.min(b,v))}
try{var raw=localStorage.getItem(KEY);if(raw)S=clean(JSON.parse(raw))}catch(e){}
var ref=null,pending=0,saveT=0,writing=Promise.resolve();
// The Apple Health check-in note only applies to the app owner's own setup (a scheduled Claude check-in). Match a hash of the id, never store the id.
var OWNER=false;function idHash(s){var x=2166136261;for(var i=0;i<s.length;i++){x^=s.charCodeAt(i);x=Math.imul(x,16777619)>>>0}return x.toString(36)}
var lastSnap=null,stash=null,mine={};
function track(){
  var now=Date.now(),cur={cyc:JSON.stringify(S.cyc),ank:JSON.stringify(S.ank),profile:JSON.stringify(S.profile),log:Object.keys(S.log||{}),moves:Object.keys(S.moves||{}),adj:Object.keys(S.adj||{}),run:Object.keys(S.run||{})};
  if(lastSnap){['cyc','ank','profile'].forEach(function(f){if(cur[f]!==lastSnap[f])S.mt[f]=now});
    ['log','moves','adj','run'].forEach(function(f){var have={},prev={};lastSnap[f].forEach(function(k){prev[k]=1});cur[f].forEach(function(k){have[k]=1;delete S.tomb[f+'|'+k];if(!prev[k])S.addt[f+'|'+k]=now});lastSnap[f].forEach(function(k){if(!have[k]){S.tomb[f+'|'+k]=now;delete S.addt[f+'|'+k]}})})}
  else ['log','moves','adj','run'].forEach(function(f){cur[f].forEach(function(k){delete S.tomb[f+'|'+k]})});
  lastSnap=cur;
}
function save(){
  track();S.updated=Date.now();bump();
  try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}
  if(!ref)return;
  clearTimeout(saveT);pending++;
  saveT=setTimeout(function(){if(stash){var R=stash;stash=null;if(!mine[R.updated]&&R.profile&&S.profile){var H0=healthOf(S);S=R.updated>S.updated?mergeState(R,S):mergeState(S,R);S=putHealth(S,H0);S.updated=Date.now();lastSnap=null;track();bump();try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}if(sheet.hidden&&(!gym||gym.hidden))render()}}
    var snap=stripHealth(JSON.parse(JSON.stringify(S)));mine[snap.updated]=1;writing=writing.then(function(){return ref.set(snap)}).catch(function(){}).then(function(){pending=Math.max(0,pending-1)})},350);
}

/* ---- plan helpers with memo ---- */
var memo={},ver=0;
function bump(){ver++;memo={}}
function cycFor(k){var c=null;for(var i=0;i<S.cyc.length;i++)if(S.cyc[i].start<=k)c=S.cyc[i];return c}
function curCyc(){return S.cyc[S.cyc.length-1]}
/* ---- game days by week (Dec 2026). profile.games is the usual week. profile.sched 'weekly' means games change
   week to week. profile.gw[monday] = [{from:date,g:[7]}]: one week's games, with a new entry from the day it was
   changed, so days already past keep the plan they had. Same-every-week players use gw for one-week changes. ---- */
function gArr(g){return Array.isArray(g)&&g.length===7?g.map(function(x){return x==='league'||x==='pickup'?x:null}):[null,null,null,null,null,null,null]}
function cleanGW(o){var r={},dk=/^\d{4}-\d\d-\d\d$/;if(!o||typeof o!=='object')return r;
  Object.keys(o).filter(function(m){return dk.test(m)&&D.monday(m)===m}).sort().slice(-26).forEach(function(m){var a=o[m];if(!Array.isArray(a))return;
    var L=a.filter(function(x){return x&&dk.test(x.from)&&x.from>=m&&x.from<=D.add(m,6)}).slice(-7).map(function(x){return {from:x.from,g:gArr(x.g)}});
    L.sort(function(x,y){return x.from<y.from?-1:1});if(L.length)r[m]=L});
  return r}
function weekly(){return !!(S.profile&&S.profile.sched==='weekly')}
function gwSet(mon){var v=S.profile&&S.profile.gw&&S.profile.gw[mon];return v&&v.length?v:null}
function weekGames(mon,k){
  if(!S.profile)return gArr();
  var key='wg'+mon+'|'+(k||'');if(memo[key])return memo[key];
  var L=gwSet(mon),g=null;
  if(L){g=L[0].g;L.forEach(function(x){if(!k||x.from<=k)g=x.g})}
  else if(weekly()){var best=null;Object.keys(S.profile.gw||{}).forEach(function(m){if(m<mon&&(!best||m>best))best=m});if(best){var b=gwSet(best);g=b[b.length-1].g}}
  return memo[key]=g||S.profile.games}
// The games a player usually has: the usual week, or for week-by-week players the latest week with games.
function usualGames(mon){if(!weekly())return S.profile.games;var best=null;Object.keys(S.profile.gw||{}).forEach(function(m){var L=gwSet(m);if(m<mon&&L&&L[L.length-1].g.some(Boolean)&&(!best||m>best))best=m});return best?gwSet(best)[gwSet(best).length-1].g:S.profile.games}
function profAt(k){var key='pf'+k;if(memo[key])return memo[key];var mon=D.monday(k),g=weekGames(mon,k),u=usualGames(mon);
  // gz: a week with no games for someone who usually plays gets a game-pace session in its place
  return memo[key]=Object.assign({},S.profile,{games:g,gprev:weekGames(D.add(mon,-7)),gnext:weekGames(D.add(mon,7)),usual:u,gz:!g.some(Boolean)&&(weekly()||u.some(Boolean))})}
function gameType(k){return S.profile?weekGames(D.monday(k),k)[D.dow(k)]:null}
function isGame(k){return !!gameType(k)}
function lastGameBefore(k,maxBack){for(var i=1;i<=maxBack;i++){var g=D.add(k,-i);if(isGame(g))return g}return null}
function readinessFor(k){
  if(isGame(k))return {lvl:-1};
  var g=lastGameBefore(k,3);if(!g)return {lvl:-1};
  var c=S.checks[g];if(!c)return {lvl:-1,g:g};
  var l=D.readiness(c);if(c.rf&&c.rf.length)l=2;
  return {lvl:S.over[g]?-1:l,raw:l,g:g,over:!!S.over[g]};
}
/* Head start: a Thursday to Sunday signup gets lighter days that do not count, and Week 1 starts the next Monday. */
function firstMon(k){return D.dow(k)<=2?D.monday(k):D.add(D.monday(k),7)}
function hasHS(){var s=S.flags.since;return !!(S.cyc.length&&s&&s<S.cyc[0].start&&D.diff(s,S.cyc[0].start)<=4)}
function inHS(k){return hasHS()&&k>=S.flags.since&&k<S.cyc[0].start}
var HSCUT=['squatjump','linehops','pogo','skater','accel','shuttle','stepup','broadjump','test10','test20','test5105'];
function hsLight(day){if(day.role==='G')return;day.sessions.forEach(function(s){
  s.items=s.items.filter(function(x){return HSCUT.indexOf(x.ex)<0});
  s.items.forEach(function(x){var m=/^(\d+)( \u00d7 .*)$/.exec(x.dose||'');if(m&&+m[1]>2&&x.ex!=='warmup')x.dose='2'+m[2]});
  if(s.mins)s.mins=Math.max(10,Math.round(s.mins*.7/5)*5)});
  day.load=Math.max(1,day.load*.6)}
function noTests(day){day.sessions.forEach(function(s){s.items=s.items.filter(function(x){return !(x.test||/^test/.test(x.ex||'')||(x.ex==='accel'&&/90%/.test(x.dose||'')))})})}
function heartHold(){var h=S.heart;return !!(h&&h.a&&h.a.some(Boolean)&&!h.ok)}
/* Back after 2+ weeks away (our rule, safety review Dec 2026): two weeks of Baseline doses, no all-out tests, lighter lifts and runs */
function inRet(k){var r=S.ret;return !!(r&&r.from&&!r.off&&k>=r.from&&k<D.add(r.from,14))}
function retCheck(){var t=D.today();if(!S.profile||!S.last||UI.preview||S.last>=t)return;var gap=D.diff(S.last,t);if(gap<14)return;if(S.ret.from&&S.ret.from>S.last)return;S.ret={from:t,gap:gap};save();bump()}
function plan(k){
  if(memo[k])return memo[k];
  if(!S.profile)return null;
  var c=cycFor(k),hs=!c&&inHS(k);if(!c&&!hs)return null;
  if(hs)c=S.cyc[0];
  var rt=!hs&&inRet(k)&&D.diff(c.start,k)<28;
  var day=D.build(profAt(k),hs||rt?Object.assign({},c,{start:D.monday(k)}):c,k);
  day.k=k;
  if(rt){var wk0=Math.floor(D.diff(c.start,k)/7);day.wk=wk0;day.phase={n:'Easing back',s:'Baseline doses for two weeks after time away.'};day.ret=1}
  if(rt||heartHold())noTests(day);
  if(hs){day.wk=-1;day.hs=1}
  else applyMoves(day,k,c);
  var r=readinessFor(k);
  if(r.lvl>0)D.adjust(day,r.lvl);
  if(S.flags['sick:'+k]&&day.role!=='G'){D.adjust(day,2);day.sessions.forEach(function(s){if(s.id==='RS')s.lead='You marked yourself sick today. Rest, or take an easy walk if you feel up to it. Hard training waits until you have gone a full day with no fever.'});day.sick=1}
  if(day.role==='G'){var mo=D.parse(k).getMonth();if(mo>=4&&mo<=8)day.sessions.forEach(function(s){if(s.id==='pre')s.items.push({ex:null,dose:'',note:'Hot out? Drink water before kickoff and at every break. Slow down or sit out if you feel dizzy, sick or get a headache.',tip:1})})}
  applyApps(day,k);
  applyFG(day,k);
  if(!hs)fgRecalc(day,k);
  applyGym(day,k);
  if(S.ank&&S.ank.on)applyAnk(day,k);
  applyMx(day,k);
  if(S.flags.wl)applyWL(day);
  if(hs)hsLight(day);
  applyAdj(day,k);
  day.rd=r;day.cyc=c;
  day.run=runFor(k,day,r);
  if(day.run&&(rt||day.sick)){day.run=day.sick?null:Object.assign({},day.run,{m:Math.max(15,Math.round(day.run.m*.7/5)*5)})}
  if(day.run&&day.role==='X'){day.title=RUNTY[day.run.t].n;day.why=day.run.t==='rec'?'Two days after the game. Keep it very easy: this run just gets the blood moving.':day.run.t==='tempo'?'Your one tempo run this week. Comfortably hard in the middle, easy at both ends.':'No lifting today. An easy run builds the base that helps you recover between sprints.';
    day.sessions.forEach(function(s){s.items.forEach(function(it){if(it.ex==='walk')it.note='Legs heavy? Swap the run for this walk.'})})}
  D.dedupe(day);
  markExtra(day);
  var list=[],seen={};
  day.sessions.forEach(function(s){s.items.forEach(function(it){
    if(it.tip)return;
    var base=s.id+':'+(it.game?'played':(it.kx||it.ex)),key=base,n=2;
    while(seen[key])key=base+'#'+(n++);seen[key]=1;it.key=k+'|'+key;
    if(day.role==='X'&&!s.from)it.opt=1;else if(!(s.missed&&s.missed.kind!=='drop'))list.push(it);
  })});
  day.list=list;
  memo[k]=day;return day;
}
/* ---- ankle + get-up track ---- */
var ANKL={1:[['slstand','3 \u00d7 30 s each leg, eyes open, 1 extra round on the right'],['heeltoe','2 rounds of 15 m'],['calf','2 \u00d7 12 each leg, 3 seconds down'],['squathold','2 \u00d7 30 s'],['kneelrise','2 \u00d7 4 each side, light hand on knee if needed']],
  2:[['slstand','3 \u00d7 20 s each leg, eyes closed, 1 extra round on the right'],['balance','2 \u00d7 5 each leg'],['calf','3 \u00d7 12 each leg, 3 seconds down'],['kneelrise','2 \u00d7 5 each side, no hands'],['floorrise','2 \u00d7 3, one hand allowed']],
  3:[['slstand','3 \u00d7 30 s each leg on a pillow, turning your head, 1 extra round on the right'],['hopstick','2 \u00d7 4 each leg, forward and sideways'],['calf','3 \u00d7 10 each leg off a step'],['floorrise','2 \u00d7 4, no hands'],['tgu','2 \u00d7 2 each side, no weight']],
  4:[['slstand','3 \u00d7 20 s each leg on a pillow, eyes closed, 1 extra round on the right'],['hopstick','3 \u00d7 4 each leg, forward, back, both sides'],['calf','3 \u00d7 12 each leg off a step, holding a dumbbell'],['floorrise','3 \u00d7 4, no hands, starting lying down'],['tgu','2 \u00d7 3 each side, light kettlebell']]};
var ANKN={1:'Steady',2:'Eyes closed',3:'Unstable and hopping',4:'Game ready'};
/* ---- MAINTENANCE ADD-ONS: tendon and joint upkeep, health data stays on this device ---- */
var MXS={ach:['Achilles and calves','Slow heel raises, bent and straight knee','calf'],knee:['Front of the knee','Slow split squats and wall-sit holds','knee'],heel:['Heel and arch','Heel raises with a towel under your toes','heel'],ank:['Ankles','Balance and hop work for ankles that roll','ankle']};
var MXL={ach:{1:[['mxheel','3 × 15, both legs, 3 seconds up, 3 down'],['mxbent','3 × 15, both legs, knees bent']],2:[['mxheel','3 × 10 each leg, 3 up, 3 down'],['mxbent','3 × 12 each leg, knee bent']],3:[['mxheel','3 × 8 each leg, holding a backpack or dumbbell'],['mxbent','3 × 10 each leg, holding weight']],4:[['mxheel','4 × 6 each leg off a step, holding weight'],['mxbent','3 × 8 each leg, heavier']]},
 knee:{1:[['wallsit','5 × 30 s holds, pain 3 or less'],['mxsplit','2 × 10 each leg, bodyweight, 3 down, 3 up']],2:[['mxsplit','3 × 10 each leg, 3 down, 3 up'],['wallsit','3 × 45 s']],3:[['mxsplit','3 × 8 each leg, holding weight'],['wallsit','3 × 45 s']],4:[['mxsplit','4 × 6 each leg, back foot on a bench, holding weight']]},
 heel:{1:[['towelraise','3 × 12, both legs, 3 up, 2 hold, 3 down']],2:[['towelraise','3 × 12 each leg']],3:[['towelraise','3 × 10 each leg, holding a backpack']],4:[['towelraise','4 × 8 each leg, heavier backpack']]}};
var MXID={ach:'Ma',knee:'Mk',heel:'Mh'};
/* Ben, Dec 12 2026: a maintenance move that repeats one already in the day's plan stays, tagged "Extra dose". */
var MXSAME={mxsplit:'split',mxheel:'calf',mxbent:'calf',towelraise:'calf'};
/* the tag rides with the last word of the name, so it never wraps to a line of its own */
function xName(n){var w=String(n).split(' '),l=w.pop();return esc(w.join(' '))+(w.length?' ':'')+'<span class="xnw">'+esc(l)+'<span class="ftag">Extra\u00a0dose</span></span>'}
function markExtra(day){var have={};day.sessions.forEach(function(s){if(!s.mx)s.items.forEach(function(x){if(x.ex)have[x.kx||x.ex]=1})});
  day.sessions.forEach(function(s){if(s.mx)s.items.forEach(function(x){if(MXSAME[x.ex]&&have[MXSAME[x.ex]])x.extra=1})})}
function mxOn(){return Object.keys(MXL).filter(function(k){return S.mx[k]&&S.mx[k].on})}
function mxDays(k){var m=D.monday(k),out=[],last=null;for(var i=0;i<7&&out.length<3;i++){var d=D.add(m,i);if(isGame(d)||isGame(D.add(d,1)))continue;if(last&&D.diff(last,d)<2)continue;out.push(d);last=d}return out}
function applyMx(day,k){var on=mxOn();if(!on.length||day.role==='G'||mxDays(k).indexOf(k)<0)return;
  on.forEach(function(sp){var L=MXL[sp][S.mx[sp].lvl]||MXL[sp][1];day.sessions.push({id:MXID[sp],title:MXS[sp][0]+' · level '+S.mx[sp].lvl,mins:7,mx:sp,items:L.map(function(x){return {ex:x[0],dose:x[1],note:''}})})})}
function painRow(act,attrs,cur,label,hint){return '<div class="pain" role="radiogroup" aria-label="'+esc(label)+'"><div class="pl">'+esc(label)+'</div><div class="pb">'+[0,1,2,3,4,5,6,7,8,9,10].map(function(v){return '<button type="button" role="radio" aria-checked="'+(cur===v)+'" class="'+(v>5?'hi':'')+'" data-act="'+act+'" '+attrs+' data-v="'+v+'">'+v+'</button>'}).join('')+'</div><div class="pe"><span>None</span><span>5 is the limit</span><span>Worst</span></div>'+(hint?'<p class="ph2">'+hint+'</p>':'')+'</div>'}
function mxPainHTML(s,k){var sp=s.mx,e=S.mxp[k+'|'+sp]||{};
  return '<div class="mxpain">'+painRow('mxd','data-d="'+k+'" data-s="'+sp+'"',e.d,'Pain check: how did it feel during?',e.d!=null?'Saved. Tomorrow morning we’ll ask how it feels.':'Up to 5 is OK if it settles by the next morning.')+'</div>'}
function mxMorning(t){var out='';Object.keys(S.mxp).forEach(function(key){var p=key.split('|'),d=p[0],sp=p[1],e=S.mxp[key];if(e.m!=null||d>=t||D.diff(d,t)>2||!MXS[sp])return;
  out+='<div class="note blue mxm"><div><h3>Morning check: '+esc(MXS[sp][0])+'</h3><p>How stiff or sore is it this morning?</p>'+painRow('mxmc','data-k="'+key+'"',null,'Stiffness this morning','')+'</div></div>'});return out}
function mxStep(sp,key){var e=S.mxp[key],m=S.mx[sp];if(!m||e.d==null||e.m==null)return '';
  if(e.m>5||e.m>e.d+1){var was=m.lvl;m.lvl=Math.max(1,m.lvl-1);m.good=0;return was>m.lvl?'Worse this morning, so '+MXS[sp][0].toLowerCase()+' drops to level '+m.lvl+'.':'Worse this morning. Stay at level 1 and keep the reps slow.'}
  if(e.d<=5&&e.m<=3){m.good=(m.good||0)+1;if(m.good>=3&&m.lvl<4){m.lvl++;m.good=0;m.since=D.today();return 'Three good sessions in a row. '+MXS[sp][0]+' moves up to level '+m.lvl+'.'}return 'Settled by morning. That’s the target.'}
  return 'Saved. Same level next time.'}
function ankSide(){var s=(S.ank&&S.ank.side)||'R';return s==='L'?'on the left':s==='B'?'on both sides':'on the right'}
function mxPicker(sel,side,act){return '<div class="mxq"><div class="fql">Rolled the same ankle more than once?</div>'+'<div class="seg">'+[['','No'],['L','Left'],['R','Right'],['B','Both']].map(function(o){return '<button type="button" role="radio" aria-checked="'+((side||'')===o[0])+'" data-act="'+act+'" data-side="'+o[0]+'">'+o[1]+'</button>'}).join('')+'</div></div>'+
  '<div class="mxopts">'+Object.keys(MXS).map(function(sp){var on=sel.indexOf(sp)>=0;return '<button type="button" class="mxop'+(on?' on':'')+'" aria-pressed="'+on+'" data-act="'+act+'" data-sp="'+sp+'"><span class="mxi">'+icon({ach:'calf',knee:'knee',heel:'heel',ank:'ankle'}[sp])+'</span><span><b>'+MXS[sp][0]+'</b><small>'+MXS[sp][1]+'</small></span></button>'}).join('')+'</div><p class="mut mxnote">Pick up to two. Groin and hamstrings are already covered by Copenhagen planks and Nordic curls in your plan. Your answers here stay on this device.</p>'}
function mxSettings(){var sel=mxOn();if(S.ank&&S.ank.on)sel.push('ank');
  return '<p class="mut">Six to eight minutes, three times a week, at the end of a session, never on game day or the day before. Pick up to two. Levels move up and down with your morning checks.</p>'+mxPicker(sel,S.ank&&S.ank.side,'mxset')+
    sel.map(function(sp){var lv=sp==='ank'?S.ank.lvl:S.mx[sp].lvl;return '<div class="mxlv"><span>'+MXS[sp][0]+'</span><div class="seg">'+[1,2,3,4].map(function(v){return '<button type="button" role="radio" aria-checked="'+(lv===v)+'" data-act="mxlvl" data-sp="'+sp+'" data-v="'+v+'">Level '+v+'</button>'}).join('')+'</div></div>'}).join('')+
    '<p class="mut mxnote">Sharp pain, swelling, or no better after 12 weeks? See a physio. These routines help manage tendon pain. They don’t diagnose it.</p>'}
function mxToggle(sel,sp){var i=sel.indexOf(sp);if(i>=0){sel.splice(i,1);return true}if(sel.length>=2){toast('Pick up to two. Turn one off first.');return false}sel.push(sp);return true}
function ankNudge(t){if(S.ank&&S.ank.on)return '';var hit=null;Object.keys(S.checks).forEach(function(g){if(S.checks[g].pain>=1&&D.diff(g,t)<=7&&g<=t)hit=g});if(!hit||S.flags['ankn:'+hit])return '';
  return '<div class="note blue"><div><h3>Rolled an ankle?</h3><p>You logged pain after your last game. If it was an ankle, the ankle add-on helps: 8 weeks of home balance training cut repeat sprains by 35% in a trial.</p></div><div class="acts"><button type="button" class="btn blue sm" data-act="ankyes" data-g="'+hit+'">Add the ankle routine</button><button type="button" class="btn ghost sm" data-act="ankno" data-g="'+hit+'">Not an ankle</button></div></div>'}
/* privacy: these fields never leave the device */
var HK=['checks','gl','srt','ank','mx','mxp','heart'];
function healthOf(s){var h={};HK.forEach(function(k){if(s[k]!=null)h[k]=JSON.parse(JSON.stringify(s[k]))});h.spots=s.profile&&s.profile.spots?s.profile.spots.slice():null;h.q={};Object.keys(s.flags||{}).forEach(function(f){if(hflag(f))h.q[f]=s.flags[f]});return h}
function putHealth(s,h){HK.forEach(function(k){if(h[k]!=null)s[k]=h[k]});if(s.profile&&h.spots)s.profile.spots=h.spots;s.flags=s.flags||{};Object.keys(h.q||{}).forEach(function(f){s.flags[f]=h.q[f]});return s}
function stripHealth(s){HK.forEach(function(k){delete s[k]});if(s.profile)delete s.profile.spots;Object.keys(s.flags||{}).forEach(function(f){if(hflag(f))delete s.flags[f]});['tomb','addt'].forEach(function(t){Object.keys(s[t]||{}).forEach(function(x){if(HK.indexOf(x.split('|')[0])>=0)delete s[t][x]})});return s}
function applyAnk(day,k){
  var L=(ANKL[S.ank.lvl]||ANKL[1]).map(function(x){return [x[0],x[1].replace('on the right',ankSide())]}),have=[];day.sessions.forEach(function(x){x.items.forEach(function(i){if(i.ex)have.push(D.fam(i.kx||i.ex))})});
  var items=[];
  if(day.role==='R'||day.role==='U')items=L.filter(function(x){return have.indexOf(D.fam(x[0]))<0}).map(function(x){return {ex:x[0],dose:x[1],note:''}});
  else if(day.role==='P')items=[{ex:'slstand',dose:'2 \u00d7 30 s each leg, eyes open',note:'Light, to wake the ankles up before the game.'}];
  if(day.role==='U'&&(day.wk===0||day.wk===3)&&!isWeekSrtDone(k))items.unshift({ex:'srt',dose:'1 try, log your score out of 10',note:day.wk===0?'Your starting point.':'Retest. Compare with week 1.',srt:1});
  if(!items.length)return;
  day.sessions.push({id:'A',title:'Ankle + get-up \u00b7 level '+S.ank.lvl,mins:day.role==='P'?3:12,items:items});
}
function isWeekSrtDone(k){var w0=D.add(k,-((D.dow(k)+7)%7));return Object.keys(S.srt).some(function(d){return d>=w0&&d<k})}
function ankDone(){var n=0,since=S.ank.since||'';var days={};Object.keys(S.log).forEach(function(key){var p=key.split('|');if(p[0]>=since&&/^A:/.test(p[1])&&S.log[key]===1)days[p[0]]=(days[p[0]]||0)+1});Object.keys(days).forEach(function(d){if(days[d]>=3)n++});return n}
function ankCard(){
  if(!S.ank||!S.ank.on||S.ank.lvl>=4)return '';var n=ankDone();if(n<6)return '';
  return '<section class="ankup"><span class="tk">Ankle + get-up</span><h2>Ready for level '+(S.ank.lvl+1)+'?</h2><p>'+n+' sessions done at level '+S.ank.lvl+'. Move up if every rep felt steady and your ankle felt solid. Level '+(S.ank.lvl+1)+': '+esc(ANKN[S.ank.lvl+1])+'.</p><div class="fact"><button type="button" class="btn sm" data-act="ankup">Level up</button><button type="button" class="link xs" data-act="ankwait">Not yet</button></div></section>';
}
function srtChip(it,k){if(it.ex!=='srt')return '';var v=S.srt[k];return '<button type="button" class="wchip'+(v!=null?' on':'')+'" data-act="srtlog" data-d="'+k+'" data-k="'+esc(it.key)+'">'+(v!=null?'Score '+v+' / 10':'Log score')+'</button>'}
function srtSheet(k,key){
  var v=S.srt[k],d=plan(k),re=d&&d.wk===3;
  openSheet('<div class="exh"><div class="cat">Sit-to-rise check</div><h2 class="disp">Your score</h2><p class="mut" style="margin-top:6px">Start at 10. Subtract 1 point for each hand, knee, forearm or side of the leg you used. Subtract half a point for a wobble.</p></div>'+
    '<div class="srtl"><div class="kick">'+(re?'Week 4 retest':'Week 1 baseline')+'</div><h3 class="disp">Log your score</h3>'+
    '<label class="srtb"><input class="srin" inputmode="decimal" autocomplete="off" enterkeyhint="done" placeholder="10" value="'+(v!=null?v:'')+'" aria-label="Score out of 10"><small>/ 10</small></label>'+
    '<p class="srth">Whole or half points.</p><div class="terr" role="alert"></div>'+
    '<button type="button" class="btn blue" data-act="srtsave" data-d="'+k+'" data-k="'+esc(key)+'">Save score</button></div>'+srtHist(),'Sit-to-rise check');
}
function srtRead(){var el=$('.srin',panel);if(!el)return null;var t=String(el.value).trim().replace(',','.');if(!/^\d{1,2}(\.\d*)?$|^\.\d+$/.test(t))return null;var n=parseFloat(t);if(!(n>=0&&n<=10))return null;return Math.round(n*2)/2}
function srtHist(){var K=Object.keys(S.srt).sort();return K.length?'<p class="mut" style="margin-top:14px">History: '+K.map(function(k){return esc(fmtDate(k).replace(/^\w+,? /,''))+' '+S.srt[k]}).join(' \u00b7 ')+'</p>':''}

/* ---- other apps: point to them on the right days, plus a short soccer add-on ---- */
var APPADD={
  str:[['copenhagen','2 \u00d7 20 s each side','Groin strength. Most lifting programs skip it, and it is one of the best-studied ways to protect the groin in soccer.'],['calf','2 \u00d7 12 each leg, 3 seconds down','Calves take a beating in cutting sports.'],['balance','2 \u00d7 6 each leg','Ankle and knee control on one leg.']],
  run:[['copenhagen','2 \u00d7 20 s each side','Groin strength that straight-line running does not build.'],['nordic','2 \u00d7 4, slow','Hamstrings take the hit when you sprint.'],['slstand','2 \u00d7 30 s each leg','Ankle control for cutting and landing.']],
  ball:[['copenhagen','2 \u00d7 20 s each side','Groin strength for passing and shooting.'],['calf','2 \u00d7 12 each leg, 3 seconds down','Calf strength for quick feet.'],['slstand','2 \u00d7 30 s each leg','Ankle control for cutting and landing.']]};
var PLANL={str:'strength plan',run:'running plan',ball:'dribbling plan'};
var PHONE='<svg class="icn" viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="3" width="10" height="18" rx="2.5"/><path d="M11 18h2"/></svg>';
function appLabel(cat){return 'your '+PLANL[cat]}
var APPADDL={str:'Copenhagen plank, calf raises and balance work.',run:'Copenhagen plank, Nordic curls and balance work.',ball:'Copenhagen plank, calf raises and balance work.'};
function applyApps(day,k){
  var ap=(S.profile&&S.profile.apps)||{};
  day.sessions.forEach(function(s){
    var cat=APPF[s.id];if(!cat||(s.missed&&s.missed.kind==='drop'))return;
    var fk='appx:'+k+':'+s.id,fy='appy:'+k+':'+s.id,pref=cat in ap,y=S.flags[fy];
    s.appCat=cat;
    if(pref&&S.flags[fk]&&!(y>0)){s.appBack={cat:cat,fk:fk};return}
    if(!pref&&!(y>0))return;
    var have={};day.sessions.forEach(function(o){if(o!==s)o.items.forEach(function(i){have[i.ex]=1})});
    s.app={cat:cat,fk:fk,fy:fy,pref:pref,add:y!==2};
    var add=y===2?[]:APPADD[cat].filter(function(x){return !have[x[0]]}).map(function(x){return {ex:x[0],dose:x[1],note:x[2]}});
    s.items=[{ex:'app'+cat,nm:'Your '+PLANL[cat],dose:'Your usual workout',note:''}].concat(add);
    s.mins=add.length?10:0;
    if(cat==='str'){var t0=s.title;s.title=s.title.replace(/ \+ power$/i,'');if(day.title===t0)day.title=s.title}
  });
}
function appBanner(s){
  if(s.app)return '<div class="appb plain"><span>'+(s.items.length>1?'Your plan first, then this add-on.':'Your own plan today.')+'</span><button type="button" class="link" data-act="appoff" data-d="'+esc(s.app.fy.split(':')[1])+'" data-sid="'+s.id+'">Use Second Half exercises instead</button></div>';
  return '';
}
function appSheet(k,sid){
  var d=plan(k),s=d&&d.sessions.filter(function(x){return x.id===sid})[0];if(!s||!s.appCat)return;var cat=s.appCat,L=PLANL[cat];
  openSheet('<div class="appsh"><span class="kick">'+esc(s.title)+'</span><h2 class="disp">Use your own plan today</h2><p>Do your usual workout in your '+esc(L)+', then tap Done. It still counts toward your week.</p>'+
    (cat==='run'?'<div class="rx"><div class="rxt"><div>Type<b>Intervals</b></div><div>Work<b>4 \u00d7 4 min</b></div><div>Rest<b>3 min jog</b></div></div><p>If your app has no plan for today, do this: 10 minutes easy, then 4 rounds of 4 minutes hard (only a few words at a time) with 3 minutes of easy jogging between. Easy to finish.</p></div>':'')+
    '<button type="button" class="apptog" data-act="apptog" aria-pressed="true"><i>'+IC.check+'</i><span><b>Add the 10-minute soccer add-on</b><span>'+APPADDL[cat]+' The parts most plans skip.</span></span></button>'+
    '<button type="button" class="btn blue" data-act="appuse" data-d="'+k+'" data-sid="'+sid+'">Use my '+esc(L)+' today</button><button type="button" class="link appcancel" data-act="close">Cancel</button></div>','Use your own plan');
}
function appSet(k,sid,on,add){var fk='appx:'+k+':'+sid,fy='appy:'+k+':'+sid,ap=(S.profile&&S.profile.apps)||{},pref=APPF[sid] in ap;
  if(on){S.flags[fy]=add?1:2;if(pref)S.flags[fk]=0}else{delete S.flags[fy];if(pref)S.flags[fk]=1}
  save();bump();
}
/* ---- weight-loss mode ---- */
function applyWL(day){
  day.wl=1;
  if(day.role==='R'||day.role==='X'){
    var s=day.role==='R'?day.sessions.filter(function(x){return x.id!=='game'&&x.id!=='pre'&&x.id!=='post'})[0]:null;
    if(!s){s={id:'W',title:'Easy walk',mins:40,items:[],from:'wl'};day.sessions.push(s)}
    var w=null;s.items.forEach(function(x){if(x.ex==='walk')w=x});
    var it={ex:'walk',dose:'30 to 45 min, easy',note:'Brisk enough to breathe a little harder, easy enough to talk.'};
    if(w){w.dose=it.dose;w.note=it.note;w.opt=0}else s.items.push(it);
  }
  if(day.role==='H'||day.role==='U')day.sessions.forEach(function(ss){ss.items.forEach(function(x){if(!WT[x.ex])return;var m=/^(\d+)( × .*)$/.exec(x.dose||'');if(m&&+m[1]>3)x.dose='3'+m[2]})});
}
/* ---- coach adjustments: a day rebuilt around what you actually did ---- */
function applyAdj(day,k){
  var a=S.adj[k];if(!a)return;day.adj=a;if(a.off)return;
  var s=day.sessions.filter(function(x){return x.id!=='game'&&x.id!=='pre'&&x.id!=='post'})[0]||day.sessions[0];if(!s)return;
  if(a.all)s.items=[];
  day.sessions.forEach(function(ss){
    ss.items=ss.items.filter(function(x){return a.drop.indexOf(x.ex)<0});
    ss.items=ss.items.map(function(x){var w=a.swap[x.ex];if(w&&EX[w.ex])return {ex:w.ex,dose:w.dose||x.dose,note:w.note||''};if(a.dose[x.ex]!=null){x=Object.assign({},x,{dose:a.dose[x.ex]})}return x});
  });
  var wi=s.items.map(function(x){return x.ex}).indexOf('warmup'),st=[],aw=[],en=[];
  a.add.forEach(function(x){if(!EX[x.ex])return;var o={ex:x.ex,dose:x.dose,note:x.note};if(x.test)o.test=x.test;if(x.nm)o.nm=x.nm;(x.at==='start'?st:x.at==='afterwarm'?aw:en).push(o)});
  if(aw.length){if(wi<0){st=st.concat([{ex:'warmup',dose:'8 min',note:''}]);}else{s.items.splice.apply(s.items,[wi+1,0].concat(aw));aw=[]}}
  s.items=st.concat(aw,s.items,en);
  if(a.title)day.title=s.title=a.title;
  if(a.load!=null)day.load=a.load;
  if(a.mins!=null)s.mins=a.mins;
  day.adjusted=day.adjusted||1;if(a.why)day.why=a.why;
}
/* ---- missed sessions: move, fold or drop ---- */
function madeUp(from,sid){var pre=from+'|'+sid+':';for(var x in S.log)if(S.log[x]===1&&x.indexOf(pre)===0)return true;return false}
function applyMoves(day,k,c){
  Object.keys(S.moves).forEach(function(m){
    var v=S.moves[m],from=m.slice(0,10),sid=m.slice(11);
    if(from===k){day.sessions.forEach(function(s){if(s.id===sid&&!madeUp(from,sid)){s.missed=v;day.missed=true}});return}
    if(v.to!==k||v.kind==='drop'||madeUp(from,sid))return;
    var fold=v.kind==='fold',ms=D.makeSession(profAt(k),c,k,fold?'Hm':sid,v.trim);
    var g=nextGame(k);
    ms.id='m'+(fold?'Hm':sid);ms.from=from;ms.kind=v.kind;
    ms.lead=fold?'Leg day on '+D.DOWL[D.dow(from)]+' did not happen and there is no safe day for all of it, so here are the key lifts. Jumps and sprints are dropped.'
      :'Moved from '+D.DOWL[D.dow(from)]+', when it did not happen.'+(v.trim&&g?' Sprints and jumps are trimmed so you are fresh for '+D.DOWL[D.dow(g)]+'\u2019s game.':'');
    if(fold||(sid==='U'&&day.role==='R')){day.sessions.push(ms);day.title+=fold?' + key lifts':' + upper body';day.load+=fold?2:1}
    else{day.sessions=day.sessions.filter(function(x){return x.id!=='X'&&x.id!=='S'});day.sessions.unshift(ms);day.title=ms.title;day.load=D.LOAD[sid]*(day.phase&&day.phase.n==='Deload'?.6:1);day.role=sid}
    day.moved=true;day.why=ms.lead;ms.lead='';
  });
}
function nextGame(k){for(var i=1;i<=7;i++){var x=D.add(k,i);if(isGame(x))return x}return null}
function place(sid,mon,t){
  var roles=D.template(profAt(t>mon?t:mon)).roles,occ={};
  Object.keys(S.moves).forEach(function(m){var v=S.moves[m];if(v.to)occ[v.to]=m.slice(11)});
  function role(k){return roles[D.dow(k)]}
  function hard(k){if(k<mon||k>D.add(mon,6))return false;var r=role(k);if(k<t)return (r.k==='H'||r.k==='E')&&madeUp(k,r.k);return r.k==='H'||r.k==='E'||r.k==='Q'||occ[k]==='H'||occ[k]==='E'}
  var i,k,r;
  for(i=0;i<7;i++){k=D.add(mon,i);if(k<t||occ[k])continue;r=role(k);
    if(sid==='U'){if(['X','S','R'].indexOf(r.k)>=0)return {to:k,kind:'move',trim:false};continue}
    if(['X','S'].indexOf(r.k)<0||r.next<2)continue;
    var a=hard(D.add(k,-1)),b=hard(D.add(k,1));
    if((a&&b)||(a&&hard(D.add(k,-2)))||(b&&hard(D.add(k,2))))continue;
    return {to:k,kind:'move',trim:r.next===2};
  }
  if(sid==='H')for(i=0;i<7;i++){k=D.add(mon,i);if(k<t||occ[k])continue;r=role(k);
    if(['U','S','X','R'].indexOf(r.k)>=0&&r.next>=2)return {to:k,kind:'fold',trim:true}}
  return {to:null,kind:'drop',trim:false};
}
function reconcile(){
  if(!S.profile||!S.cyc.length)return;
  var t=D.today(),mon=D.monday(t),c=cycFor(t);if(!c||Math.floor(D.diff(c.start,t)/7)>3)return;
  var changed=false;
  for(var i=0;i<7;i++){var k=D.add(mon,i);if(k>=t)break;if(k<c.start||k<(S.flags.since||''))continue;
    var d=plan(k);if(!d)continue;
    d.sessions.forEach(function(s){
      if(['H','E','U'].indexOf(s.id)<0)return;
      var mk=k+':'+s.id;if(S.moves[mk])return;
      if(s.items.some(function(it){return it.key&&S.log[it.key]}))return;
      S.moves[mk]=place(s.id,mon,t);changed=true;bump();
    });
  }
  if(changed)save();
}
function weekMoves(mon){return Object.keys(S.moves).filter(function(m){var f=m.slice(0,10);return f>=mon&&f<=D.add(mon,6)&&!madeUp(f,m.slice(11))}).sort()}
function stat(k){if(k<(S.flags.since||''))return {t:0,d:0,s:0};var d=plan(k);if(!d)return {t:0,d:0,s:0};var t=d.list.length,dn=0,sk=0;d.list.forEach(function(it){var v=S.log[it.key];if(v===1)dn++;else if(v===2)sk++});return {t:t,d:dn,s:sk}}
// A workout is finished when every exercise is done or skipped and at least half are done.
function wkFin(k){var x=stat(k);return x.t>0&&x.d+x.s>=x.t&&x.d/x.t>=.5}
function weekWork(mon){var n=0,f=0;for(var i=0;i<7;i++){var k=D.add(mon,i),x=stat(k);if(!x.t)continue;n++;if(wkFin(k))f++}return {n:n,f:f,p:n?f/n:0}}
function finCount(){if(!S.cyc.length)return 0;var k=S.cyc[0].start,t=D.today(),n=0,g=0;while(k<=t&&g<400){if(wkFin(k))n++;k=D.add(k,1);g++}return n}
function weekStat(mon){var t=0,dn=0;for(var i=0;i<7;i++){var s=stat(D.add(mon,i));t+=s.t;dn+=s.d}return {t:t,d:dn,p:t?dn/t:0}}

/* ---- XP, levels, achievements ---- */
var LV=[0,100,250,450,700,1000,1400,1900,2500,3200,4000,5000];
function counts(){
  var c={done:0,games:0,proof:0,run:0,early:0};
  Object.keys(S.log).forEach(function(k){if(S.log[k]!==1)return;var ex=k.split('|')[1]||'';
    if(ex==='game:played'){c.games++;return}c.done++;
    var id=ex.split(':')[1]||'';id=id.split('#')[0];
    if(['nordic','copenhagen','calf'].indexOf(id)>=0)c.proof++;
    if(['intervals','tempo','zone2','accel','shuttle','fourx4'].indexOf(id)>=0)c.run++});
  c.checks=Object.keys(S.checks).length;
  return c;
}
function xp(){var c=counts(),x=c.done*10+c.games*40+c.checks*10+(S.cyc.length-1)*100;ACH.forEach(function(a){if(S.ach[a.id])x+=a.pts});return x}
function level(x){var l=0;for(var i=0;i<LV.length;i++)if(x>=LV[i])l=i;return {i:l,name:LEVELS[l],next:LV[l+1]||null,base:LV[l]}}
function earned(){
  var c=counts(),e={};
  if(c.done)e.first=1;if(c.games)e.game=1;if(c.checks>=5)e.checkin=1;if(c.proof>=10)e.proof=1;if(c.run>=10)e.engine=1;if(c.done>=100)e.hundred=1;
  if(Object.keys(S.seen).length>=12)e.scholar=1;if(S.cyc.length>=2)e.cycle=1;if(S.cyc.length>=4)e.cycles3=1;
  Object.keys(S.tests).forEach(function(n){var T=S.tests[n];var sf=sprF(T);if(sf&&T.re[sf]<T.base[sf])e.faster=1});
  if(S.cyc.some(function(c){return (c.plyo||1)>=2}))e.levelup=1;
  if(S.flags.early)e.early=1;if(S.flags.comeback)e.comeback=1;
  if(!S.cyc.length)return e;
  var t=D.today(),first=S.cyc[0].start,mon=D.monday(t),gw={};
  for(var w=0;w<26;w++){
    var m=D.add(mon,-7*w);if(m<first)break;
    var ws=weekStat(m),cyc=cycFor(m),wi=cyc?Math.floor(D.diff(cyc.start,m)/7):-1;
    if(ws.t&&ws.p>=.8){e.week=1;if(wi===2)e.peak=1;if(wi===3)e.deload=1}
    for(var i=0;i<7;i++){var k=D.add(m,i);if(k>t)break;var d=plan(k);if(!d)continue;var s=stat(k);
      if(S.log[k+'|game:played']===1)gw[m]=(gw[m]||0)+1;
      if(['H','E','Q','U','S','P','R'].indexOf(d.role)>=0&&s.t&&s.d&&s.d+s.s===s.t)e.day=1}
  }
  if(Object.keys(gw).some(function(m){return gw[m]>=2}))e.b2b=1;
  return e;
}
function checkAch(){
  var x0=xp(),e=earned(),fresh_=[];
  ACH.forEach(function(a){if(e[a.id]&&!S.ach[a.id]){S.ach[a.id]=Date.now();fresh_.push(a)}});
  var items=fresh_.map(function(a){return {type:'ach',a:a}});
  var L=level(xp()).i;if(S.flags.lvl==null)S.flags.lvl=L;else if(L>S.flags.lvl){S.flags.lvl=L;items.push({type:'level',l:L})}
  if(fresh_.length||items.length)save();
  if(items.length)celebrate(items);
}
var CQ=[],celLast=null,cel=$('#cel'),celBody=$('#celbody'),celGo=$('#celgo');
function celSound(it,k){if(!it)return;if(it.type==='game'){var d=plan(k);sfx(d&&d.type==='pickup'?'pickup_played':'league_roar');return}sfx('celebrate')}
// While a workout is open in gym mode, achievements and level-ups wait until it ends, then show after Done for the day.
var CHELD=[];
function gymOn(){return !!(gym&&!gym.hidden&&gym.classList.contains('on'))}
// Several achievements (and a level-up that comes with them) share one screen instead of one takeover each.
function mergeCQ(){var out=[],m=null;
  CQ.forEach(function(it){
    if(it.type==='ach'||it.type==='achs'){var L=it.type==='achs'?it.l:[it.a];if(m){m.l=m.l.concat(L);if(it.lv!=null)m.lv=it.lv}else{m={type:'achs',l:L.slice(),lv:it.lv};out.push(m)}return}
    if(it.type==='level'&&m){m.lv=it.l;return}
    out.push(it)});
  out.forEach(function(it,i){if(it.type==='achs'&&it.l.length===1&&it.lv==null)out[i]={type:'ach',a:it.l[0]}});
  CQ=out}
function celebrate(items,k){
  if(items.some(function(x){return x.type==='pb'}))nat('haptic',{k:'win'});
  items.forEach(function(x){if(x.type==='wk')nat('finish',{k:x.k,mins:x.mins,done:x.d,total:x.t})});
  (items||[]).forEach(function(x){if(x&&x.type)an('celebration_shown',{kind:AN_CEL[x.type]||'other'})});
  if(gymOn()&&!items.some(function(x){return x.type==='wk'})){CHELD=CHELD.concat(items);return}
  CQ=CQ.concat(items,CHELD);CHELD=[];mergeCQ();if(!CQ.length)return;
  if(cel.hidden){celSound(CQ[0],k||D.today());celLast=document.activeElement;nextCel()}else celGo.textContent='Next'}
function hexBadge(n){var r='';for(var i=0;i<16;i++){var a=i*22.5*Math.PI/180;r+='<line x1="'+(89+Math.cos(a)*74).toFixed(1)+'" y1="'+(89+Math.sin(a)*74).toFixed(1)+'" x2="'+(89+Math.cos(a)*(i%2?82:88)).toFixed(1)+'" y2="'+(89+Math.sin(a)*(i%2?82:88)).toFixed(1)+'"/>'}
  var hx='89,14 154,51.5 154,126.5 89,164 24,126.5 24,51.5';
  return '<div class="hex"><svg viewBox="0 0 178 178" aria-hidden="true"><g class="rays" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".7">'+r+'</g><polygon points="'+hx+'" fill="#0b0d12" opacity=".25" transform="translate(5 7)"/><polygon points="'+hx+'" fill="#fff"/><g transform="translate(53 53) scale(3)" fill="none" stroke="#2448ff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">'+ICP[n]+'</g></svg></div>'}
var ZIG='<svg class="zig" viewBox="0 0 360 18" preserveAspectRatio="none" aria-hidden="true"><path d="M0 15 L20 3 L40 15 L60 3 L80 15 L100 3 L120 15 L140 3 L160 15 L180 3 L200 15 L220 3 L240 15 L260 3 L280 15 L300 3 L320 15 L340 3 L360 15"/></svg>';
function xpBar(from){var x=xp(),L=level(x),hi=L.next||L.base,pc=function(v){return hi>L.base?Math.max(0,Math.min(100,(v-L.base)/(hi-L.base)*100)):100};
  return '<div class="xpw"><div class="xl"><span>Level '+(L.i+1)+': '+esc(L.name)+'</span><b>'+x.toLocaleString('en-US')+' XP</b></div><div class="bar"><i style="--from:'+pc(from).toFixed(0)+'%;--w:'+pc(x).toFixed(0)+'%"></i></div></div>'}
var GAMEL={1:'Game one in the books. The plan starts paying off now.',5:'Five games. Your legs are learning the rhythm.',10:'Double digits. You are a regular now.',25:'Twenty-five games. That is a full season.',50:'Fifty games with a full-time job. Respect.',100:'One hundred games. Legend status.'};
var WEEKL=['Week one done. The baseline is set.','Week two done. You are building something.','Peak week done. That was the hard one.','Deload done. Fresh legs, new cycle.'];
// Done for the day: what comes tomorrow, and the last 3 words held together so a line never ends on 1 or 2 words.
function nextUp(k){var n=plan(D.add(k,1));if(!n)return 'Rest up tonight.';if(n.role==='G')return 'Tomorrow is game day. Rest up tonight.';if(n.role==='X'||!n.list.length)return 'Tomorrow is a rest day. You earned\u00a0it.';return 'Next up tomorrow: '+n.title+'. Rest up tonight.'}
function nbsp3(t){var w=t.split(' ');if(w.length<4)return esc(t);return esc(w.slice(0,-3).join(' '))+' '+w.slice(-3).map(esc).join('\u00a0')}
function dayDone(k,day,st){return !!(day&&day.role!=='G'&&st.t&&st.d+st.s>=st.t&&st.d>0)}
function doneStamp(day,k,st,t){var nm=String(day.title||'').toUpperCase(),fs=Math.min(16,Math.round(260/Math.max(10,nm.length))),open=UI.exo===k;
  var svg='<svg class="stp" viewBox="0 0 200 200" aria-hidden="true"><circle class="o" cx="100" cy="100" r="94"/><circle class="i" cx="100" cy="100" r="54"/><path class="ck" d="M79 101l14 14 29-32"/><path id="dsT" d="M32 100a68 68 0 0 1 136 0" fill="none"/><text class="tt"><textPath href="#dsT" startOffset="50%" text-anchor="middle">ALL DONE</textPath></text><path id="dsB" d="M20 100a80 80 0 0 0 160 0" fill="none"/><text class="tb" style="font-size:'+fs+'px"><textPath href="#dsB" startOffset="50%" text-anchor="middle">'+esc(nm)+'</textPath></text></svg>';
  var mins=day.sessions.reduce(function(a,x){return a+(x.mins||0)},0),meta=[D.DOWL[D.dow(k)],st.d+' of '+st.t+' done'];if(mins)meta.push(mins+' min');
  var fd=fuelDay(day,k)&&k===t&&!(S.fuel[k]||{}).done;
  var line=k===t?esc(day.title)+' is in the books. '+(fd?nbsp3('Refuel, then rest up tonight.'):nbsp3('Rest up tonight.')):esc(day.title)+' is in\u00a0the\u00a0books.';
  return '<section class="tday dday'+(UI.stampIn===k?' in':'')+'"><button type="button" class="dstamp" data-act="donefold" data-d="'+k+'" aria-label="'+(open?'Hide':'See')+' today\u2019s exercises">'+svg+'</button>'+
    '<div class="tkd">'+esc(meta.join(' \u00b7 '))+'</div><h1 class="disp">'+(k===t?'Done for today':'Done for the day')+'</h1><p>'+line+'</p>'+
    '<button type="button" class="link dtap" data-act="donefold" data-d="'+k+'" aria-expanded="'+open+'">'+(open?'Hide today\u2019s exercises':'Tap to see today\u2019s exercises')+'<span class="chev'+(open?' up':'')+'" aria-hidden="true">'+IC.right+'</span></button></section>'}
function nextCel(){
  var it=CQ.shift();
  if(!it){if(UI.fgPend){var fp=UI.fgPend;UI.fgPend=null;setTimeout(function(){if(sheet.hidden)fgRecalcSheet(fp)},450)}if(UI.celWk){var wk0=UI.celWk;UI.celWk=null;if(UI.tab==='today'&&(UI.date||D.today())===wk0){UI.stampIn=wk0;if(UI.exo===wk0)UI.exo=null;render();scrollTo(0,0)}}cel.classList.remove('on');setTimeout(function(){if(!CQ.length){cel.hidden=true;celBody.innerHTML='';document.body.style.overflow=sheet.hidden?'':'hidden'}},250);if(celLast&&celLast.isConnected)celLast.focus({preventScroll:true});return}
  var nm=S.profile&&S.profile.name?S.profile.name:'',h='';
  if(it.type==='ach')h='<span class="kick">Achievement unlocked</span>'+hexBadge(it.a.i)+'<h2 class="ch" id="celh" tabindex="-1" style="font-size:clamp(44px,13vw,64px)">'+esc(it.a.n)+'</h2><p>'+esc(it.a.d)+(nm?' Nice one, '+esc(nm)+'.':'')+'</p><span class="kick" style="color:#fff">+'+it.a.pts+' XP</span>'+xpBar(xp()-it.a.pts);
  if(it.type==='achs'){var tot=it.l.reduce(function(a,x){return a+x.pts},0);
    h='<span class="kick">'+(it.l.length>1?it.l.length+' achievements unlocked':'Achievement unlocked')+'</span><h2 class="ch" id="celh" tabindex="-1" style="font-size:clamp(44px,13vw,64px)">Nice<br><span>work'+(nm?', '+esc(nm):'')+'</span></h2>'+
      '<ul class="achl">'+it.l.map(function(a){return '<li><span class="ai">'+icon(a.i)+'</span><div><b>'+esc(a.n)+'</b><small>'+esc(a.d)+'</small></div><em>+'+a.pts+'</em></li>'}).join('')+'</ul>'+
      (it.lv!=null?'<p class="achlv">Level up: Level '+(it.lv+1)+', '+esc(LEVELS[it.lv])+'</p>':'')+'<span class="kick" style="color:#fff">+'+tot+' XP</span>'+xpBar(xp()-tot)}
  if(it.type==='level')h='<span class="kick">Level up'+(nm?', '+esc(nm):'')+'</span><h2 class="ch" id="celh" tabindex="-1">Level <span>'+(it.l+1)+'</span></h2>'+ZIG+'<div class="cbig">'+esc(LEVELS[it.l])+'</div><p>'+(LEVELS[it.l+1]?'Next up: '+esc(LEVELS[it.l+1])+'. Keep stacking sessions.':'Top of the ladder.')+'</p>'+xpBar(LV[it.l]);
  if(it.type==='week')h='<span class="kick">Week '+(it.w+1)+' complete</span><h2 class="ch" id="celh" tabindex="-1">Week 0'+(it.w+1)+'<br><span>done.</span></h2>'+ZIG+'<p>'+esc(WEEKL[it.w]||'Another week banked.')+'</p><div class="stats2"><div><b>'+it.d+'</b>exercises</div><div><b>'+it.g+'</b>'+(it.g===1?'game':'games')+'</div><div><b>'+Math.round(it.p*100)+'%</b>of plan</div></div>';
  if(it.type==='tier')h='<span class="kick">Tier up'+(nm?', '+esc(nm):'')+'</span>'+hexBadge('bolt')+'<h2 class="ch" id="celh" tabindex="-1">Tier <span>'+it.t+'</span></h2>'+ZIG+'<div class="cbig">'+esc(TIER[it.t-1].n)+'</div><p>'+esc(TIER[it.t-1].d)+' Your tests earned\u00a0it.</p>';
  if(it.type==='yy')h='<span class="kick">Engine test \u00b7 new best</span><h2 class="ch" id="celh" tabindex="-1">'+fmtM(it.v)+' <span>m</span></h2>'+ZIG+'<p>'+fmtM(it.d)+' m further than your last best. That is a bigger\u00a0engine.</p>';
  if(it.type==='game')h='<span class="kick">Full time</span>'+hexBadge('net')+'<h2 class="ch" id="celh" tabindex="-1">Game <span>#'+it.n+'</span></h2><p>'+esc(GAMEL[it.n]||'Logged. Check in tomorrow morning and the plan adapts to your legs.')+'</p>';
  if(it.type==='wk'){var NW=['no','one','two','three','four','five','six','seven','eight','nine','ten'],C=2*Math.PI*44,off=C*(1-it.d/it.t);
    h='<span class="kick">'+esc(it.ti)+' \u00b7 complete</span><h2 class="ch dfd" id="celh" tabindex="-1">Done<br><span>for the day</span></h2>'+
      '<div class="wring" role="img" aria-label="'+it.d+' of '+it.t+' exercises done"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44"/><circle class="on" cx="50" cy="50" r="44" style="stroke-dasharray:'+C.toFixed(1)+';--o:'+off.toFixed(1)+'"/></svg><div><b>'+it.d+'/'+it.t+'</b><span>exercises</span></div></div>'+
      '<div class="stats2">'+(it.mins?'<div><b>'+it.mins+'</b>minutes</div>':'')+'<div><b>'+it.wf+'</b>this week</div><div><b>+'+it.d*10+'</b>XP</div></div>'+
      '<p>That is workout '+it.n+' in the books.'+(it.sk?' Skipping '+(NW[it.sk]||it.sk)+' still counts as showing up.':'')+' '+nbsp3(nextUp(it.k))+'</p>'+celFuel(it.k);UI.celWk=it.k}
  if(it.type==='pb')h='<span class="kick">New personal best</span>'+hexBadge('watch')+'<h2 class="ch" id="celh" tabindex="-1">'+esc(it.t)+'<br><span>'+it.v.toFixed(2)+' s</span></h2><p>'+it.d.toFixed(2)+' s faster than week 1. That is what a plan does.</p>';
  celBody.innerHTML=h;celGo.textContent=CQ.length?'Next':UI.celWk?'Back to Today':'Back to work';
  cel.hidden=false;document.body.style.overflow='hidden';cel.classList.remove('on');void cel.offsetWidth;cel.classList.add('on');
  var hh=$('#celh');if(hh)hh.focus({preventScroll:true});
  setTimeout(function(){burst(innerWidth/2,innerHeight*.38)},250);
}
celGo.addEventListener('click',nextCel);
function weekStreak(){
  if(!S.cyc.length)return 0;var first=S.cyc[0].start,m=D.monday(D.today()),n=0;if(m<first)return 0;
  var cur=weekWork(m);if(cur.n&&cur.p>=.8)n++;
  for(var w=1;w<60;w++){var mm=D.add(m,-7*w);if(mm<first)break;var ws=weekWork(mm);if(ws.n&&ws.p>=.8)n++;else break}
  return n;
}

/* ---- UI state ---- */
var UI={hq:[],open:{},tab:'today',date:null,week:null,filter:'all',q:'',ci:{},cc:{},draft:null,step:0,dir:1,erase:false};
var main=$('#view');

/* ---- icons ---- */
var IC={
  today:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/></svg>',
  week:'<svg viewBox="0 0 24 24"><rect x="3" y="4.5" width="18" height="16" rx="2.5"/><path d="M3 9.5h18M8 3v3M16 3v3M7.5 13.5h2M11 13.5h2M14.5 13.5h2M7.5 17h2M11 17h2"/></svg>',
  drills:'<svg viewBox="0 0 24 24"><circle cx="13" cy="4.6" r="2"/><path d="M12.5 7.5l-2 5 3.5 3-1 5.5M10.5 12.5L7 16l-3 .5M12 9l4 2 2.5-2.5"/><circle cx="18.5" cy="19.5" r="2"/></svg>',
  progress:'<svg viewBox="0 0 24 24"><path d="M4 20.5V14M9.3 20.5V9M14.6 20.5v-8M20 20.5V4"/></svg>',
  menu:'<svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
  gear:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
  check:'<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  left:'<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',right:'<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>',
  x:'<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  search:'<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>',
  star:'<svg viewBox="0 0 24 24"><path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z"/></svg>',
  lock:'<svg viewBox="0 0 24 24"><rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/></svg>'
};
/* Icon credits. heel: Health Icons (healthicons.org) "foot", CC0 public domain. calf, knee, ankle: drawn for Second Half.
   steps, meal: Lucide "footprints" and "utensils", ISC License, Copyright (c) 2026 Lucide Icons and Contributors.
   Permission is hereby granted, free of charge, to use, copy, modify and distribute these icons, provided the
   copyright notice and this permission notice appear in all copies. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND. */
var ICP={calf:'<path d="M9 2C6.6 4.4 5.8 7.4 6.6 10.4c.6 2.3 2 3.6 2 6.1c-.2 1.5-.5 3 .9 4h9.9c1.5 0 1.6-2.2.1-2.6l-5.4-2.3c-.9-.4-1.4-1.3-1.4-2.3V2"/><path d="M2.8 8.6h1.7M3.2 12l1.5-.8M3.2 5.2l1.5.8"/>',
knee:'<path d="M5 3c3 2 6 3.9 8.6 5.3"/><path d="M3 6.8c2.6 1.9 4.8 3.4 6.6 5"/><path d="M13.6 8.3c2.7 1.4 3 4.4 1 6.2"/><path d="M14.6 14.5c-.7 2.2-1.2 4.4-1.4 6.5M9.6 11.8c.4 3 .1 6.1-.4 9.2"/><path d="M18.4 8.3l1.7-1M19.1 11.4h2.1M18.4 14.5l1.7 1"/>',
heel:'<g transform="matrix(-.5 0 0 .5 24 0)" style="fill:currentColor;stroke:currentColor;stroke-width:1.6"><path fill-rule="evenodd" clip-rule="evenodd" d="M37.5001 21.7953V10H39.5001V21.7953C39.5001 23.6641 40.1472 25.5134 40.9512 27.4205C41.514 28.7556 42.0001 30.3851 42.0001 32C42 34.3488 40.9457 35.9047 39.5547 36.8321C38.2192 37.7224 36.6333 38 35.5 38C34.1328 38 33.2331 37.7084 32.4724 37.3354C32.2372 37.2202 31.995 37.0857 31.7831 36.9681C31.6899 36.9164 31.6026 36.8679 31.5244 36.8258C31.2431 36.6743 30.9813 36.5479 30.6838 36.4487C30.4097 36.3573 29.8174 36.2933 28.988 36.2803C28.2002 36.268 27.318 36.3016 26.5443 36.3466C25.697 36.3958 24.9451 36.6971 24.0242 37.0662C23.7426 37.179 23.4452 37.2982 23.1244 37.4185C22.1736 37.7749 20.9113 38 19 38C17.0172 38 16.0696 37.8856 15.4186 37.6066C15.1484 37.4909 14.9263 37.3397 14.7945 37.2501C14.7684 37.2323 14.7459 37.217 14.7272 37.2048C14.6914 37.1815 14.6538 37.1577 14.6112 37.1333C14.3826 37.2905 14.0979 37.4468 13.6733 37.5795C12.8523 37.836 11.5142 38 9.00002 38C8.14176 38 7.40616 37.7941 6.83244 37.3598C6.256 36.9235 5.94273 36.3322 5.79354 35.7471C5.50914 34.6317 5.77999 33.4055 6.06372 32.6489C6.21008 32.2586 6.5832 32 7.00005 32H10.6492L11.277 31.4978C12.4421 30.5657 13.7675 29.9144 15.1095 29.4342C16.8428 28.814 19.0385 27.8645 21.0283 26.6013C22.9723 25.3673 24.6286 23.8912 25.5228 22.2131L26.5046 11.9052L28.4956 12.0948L27.4955 22.5948C27.4838 22.7175 27.4496 22.837 27.3944 22.9472C26.2869 25.1622 24.2374 26.9331 22.1001 28.2899C19.947 29.6567 17.6057 30.6652 15.7833 31.3173C14.5821 31.7471 13.4705 32.3042 12.5264 33.0595L11.8986 33.5617C11.544 33.8454 11.1034 34 10.6492 34H7.75138C7.66313 34.4344 7.63936 34.8915 7.73153 35.2529C7.79483 35.5012 7.9003 35.6598 8.03949 35.7652C8.18138 35.8726 8.45828 36 9.00002 36C11.4859 36 12.5644 35.8306 13.0767 35.6705C13.3033 35.5997 13.4093 35.5335 13.4891 35.4776C13.4944 35.4739 13.5052 35.4657 13.5207 35.454C13.6074 35.3882 13.8389 35.2125 14.0528 35.1056C14.29 34.987 14.5646 34.9674 14.8162 35.0513C15.2854 35.2077 15.5809 35.3738 15.8197 35.5296C15.8921 35.5768 15.9455 35.6126 15.9877 35.641C16.0891 35.7091 16.126 35.7339 16.2064 35.7684C16.4304 35.8644 16.9827 36 19 36C20.7618 36 21.7673 35.7913 22.4224 35.5457C22.637 35.4653 22.8649 35.3731 23.1042 35.2763C24.0701 34.8856 25.2208 34.4201 26.4283 34.3499C27.2248 34.3037 28.1616 34.2672 29.0192 34.2806C29.8353 34.2933 30.7148 34.3508 31.3162 34.5513C31.7687 34.7021 32.1444 34.8882 32.4726 35.0648C32.6001 35.1335 32.7113 35.1954 32.8154 35.2533C32.9997 35.3558 33.1617 35.446 33.3527 35.5396C33.8669 35.7916 34.4672 36 35.5 36C36.3667 36 37.5309 35.7776 38.4453 35.1679C39.3043 34.5953 40 33.6512 40.0001 32C40.0001 30.7563 39.6175 29.4055 39.1082 28.1974C38.2929 26.2634 37.5001 24.0951 37.5001 21.7953Z"/> <path fill-rule="evenodd" clip-rule="evenodd" d="M34 23C34.5523 23 35 23.4477 35 24H34C35 24 35 24 35 24L35 24.0018L35 24.0038L35 24.0088L34.9999 24.022C34.9997 24.0323 34.9995 24.0454 34.999 24.0614C34.9982 24.0932 34.9965 24.1362 34.9935 24.1892C34.9874 24.295 34.9756 24.4415 34.9528 24.6194C34.9074 24.9735 34.8172 25.4608 34.6362 26.0037C34.2752 27.0868 33.5321 28.447 32.0145 29.3575C31.5409 29.6416 30.9267 29.4881 30.6425 29.0145C30.3584 28.5409 30.512 27.9267 30.9855 27.6425C31.968 27.053 32.4749 26.1632 32.7388 25.3713C32.8704 24.9767 32.9364 24.6202 32.9691 24.365C32.9853 24.2382 32.9931 24.1385 32.9968 24.0745C32.9986 24.0425 32.9994 24.0196 32.9998 24.0067L33 23.9954C33.0025 23.4452 33.4493 23 34 23Z"/></g>',
ankle:'<path d="M8.6 2v12.4c0 1.2-.5 2-.5 3.1 0 2.4 1 4 2.8 4h8.6c1.5 0 1.6-2.2.1-2.6L15 17c-.9-.4-1.6-1.3-1.6-2.3V2"/><circle cx="10.9" cy="15.4" r=".9"/><path d="M3.2 15.4h1.9M3.7 11.6l1.6.9M3.7 19.2l1.6-.9"/>',
steps:'<path d="M4 16v-2.38C4 11.5 2.97 10.5 3 8c.03-2.72 1.49-6 4.5-6C9.37 2 10 3.8 10 5.5c0 3.11-2 5.66-2 8.68V16a2 2 0 1 1-4 0" /> <path d="M20 20v-2.38c0-2.12 1.03-3.12 1-5.62-.03-2.72-1.49-6-4.5-6C14.63 6 14 7.8 14 9.5c0 3.11 2 5.66 2 8.68V20a2 2 0 1 0 4 0" /> <path d="M16 17h4" /> <path d="M4 13h4" />',
meal:'<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2" /> <path d="M7 2v20" /> <path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2zm0 0v7" />',
net:'<path d="M3 19.5V6h18v13.5"/><path d="M3 6l3.2 3.5h11.6L21 6M6.2 9.5v10M17.8 9.5v10M10.1 9.5v10M13.9 9.5v10M6.2 14.5h11.6"/>',
 shield:'<path d="M12 2.8l8 3v6.1c0 4.6-3.4 8.4-8 9.3-4.6-.9-8-4.7-8-9.3V5.8z"/><path d="M8.6 12l2.4 2.4 4.4-4.8"/>',
 bolt:'<path d="M13.5 2L4.5 13.5h6.8L10.5 22l9-11.5h-6.8z"/>',
 dumbbell:'<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9.2v5.6M20.5 9.2v5.6M6.5 12h11"/>',
 ball:'<circle cx="12" cy="12" r="9"/><path d="M12 7.6l4.1 3-1.6 4.8h-5l-1.6-4.8z"/><path d="M12 7.6V3.1M16.1 10.6l4.3-1.4M14.5 15.4l2.7 3.6M9.5 15.4l-2.7 3.6M7.9 10.6L3.6 9.2"/>',
 flame:'<path d="M12 22c4 0 7-2.8 7-6.8 0-3.7-2.6-6-4.2-8.7-.4 2-1.4 3.2-2.8 3.9.7-3.1-1-6-3.5-7.9.2 4.3-3.5 7.1-3.5 12.7C5 19.2 8 22 12 22z"/>',
 speed:'<path d="M3 8h10a3 3 0 1 0-3-3M3 12h15a3 3 0 1 1-3 3M3 16h7"/>',
 moon:'<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
 watch:'<circle cx="12" cy="13.5" r="7.5"/><path d="M12 13.5V9.5M9.5 2.5h5M12 2.5V6M18.4 7.1l1.5-1.5"/>',
 play:'<path d="M3 3.5l5.5 5.5M8.5 3.5L3 9"/><circle cx="19" cy="18.5" r="2.8"/><path d="M6 12.5c.4 3.6 2.2 5.5 5.2 5.8" stroke-dasharray="2.2 2.4"/><path d="M10.4 16l2 2.3-2.3 2"/>',
 target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2"/>',
 spark:'<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6"/>',
 cal:'<rect x="3" y="4.5" width="18" height="16" rx="2.5"/><path d="M3 9.5h18M8 3v3M16 3v3M8 14.5l2.5 2.5 5-5"/>',
 mountain:'<path d="M2 20l7-12.5 4 6.5 3-4 6 10z"/>',
 pulse:'<path d="M3 12h4l2-4.5 3.5 9 2-4.5H21"/>',
 book:'<path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5zM5 19.5A1.5 1.5 0 0 0 6.5 21H19"/>',
 refresh:'<path d="M20 11a8 8 0 0 0-14.5-4.5L3 9M3 4v5h5M4 13a8 8 0 0 0 14.5 4.5L21 15M21 20v-5h-5"/>',
 crown:'<path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"/>',
 sunrise:'<path d="M3 18h18M6.5 18a5.5 5.5 0 0 1 11 0M12 4v4M4.6 10.6l1.8 1.3M19.4 10.6l-1.8 1.3"/>',
 back:'<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>',
 medal:'<circle cx="12" cy="15" r="6"/><path d="M8.6 10L6 3h4l2 4 2-4h4l-2.6 7"/>',
 check:'<path d="M5 12.5l4.5 4.5L19 7.5"/>'};
function icon(n,cls){return '<svg class="icn'+(cls?' '+cls:'')+'" viewBox="0 0 24 24" aria-hidden="true">'+(ICP[n]||ICP.spark)+'</svg>'}
var SESSI={F:'dumbbell',Ma:'calf',Mk:'knee',Mh:'heel',A:'ankle',W:'moon',H:'dumbbell',mH:'dumbbell',Hm:'dumbbell',mHm:'dumbbell',E:'speed',mE:'speed',U:'shield',mU:'shield',S:'ball',P:'spark',R:'moon',RS:'moon',X:'moon',pre:'flame',game:'net',post:'moon'};
var ROLEI={G:'net',H:'dumbbell',E:'speed',U:'shield',S:'ball',P:'spark',R:'moon',X:'moon'};
var MARK='<svg class="mark" viewBox="0 0 28 28" aria-hidden="true"><path class="h" d="M14 2.6a11.4 11.4 0 0 1 0 22.8z"/><circle class="o" cx="14" cy="14" r="11.4"/><line class="c" x1="14" y1="2" x2="14" y2="26"/></svg>';

/* ---- shell ---- */
function shell(){
  var tabs=[['today','Today'],['week','Week'],['drills','Drills'],['progress','Progress']];
  var t=tabs.map(function(x){return '<button class="tab" type="button" data-act="tab" data-v="'+x[0]+'"'+(UI.tab===x[0]?' aria-current="page"':'')+'>'+IC[x[0]]+'<span>'+x[1]+'</span></button>'}).join('');
  $('#hnav').innerHTML=t;$('#tabs').innerHTML=t;
}
function fmtDate(k,long){var d=D.parse(k);return d.toLocaleDateString('en-US',long?{weekday:'long',month:'long',day:'numeric'}:{month:'short',day:'numeric'})}
function rel(k){var n=D.diff(D.today(),k);return n===0?'Today':n===1?'Tomorrow':n===-1?'Yesterday':fmtDate(k,true)}
function weekOf(k){var c=cycFor(k);return c?Math.floor(D.diff(c.start,k)/7):-1}

/* ---- figures ---- */
function figs(root){
  FIG.unmountWithin(root);
  $$('svg[data-th]',root).forEach(function(s){var m=MOVES[s.getAttribute('data-th')];if(!m)return;FIG.drawAt(s,m,m.still!=null?.3:.25);fit(s)});
  $$('svg[data-fig]',root).forEach(function(s,i){var m=MOVES[s.getAttribute('data-fig')];if(m)FIG.mount(s,m,{phase:(i*.37)%1})});
}

// crop a static thumbnail to the athlete so small figures stay legible
function fit(s){
  try{var x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
    $$('.f-near,.f-far,.f-ball,.f-roller,.f-prop,.f-cone,.f-pad',s).forEach(function(e){var b=e.getBBox();if(!b.width&&!b.height)return;x0=Math.min(x0,b.x);y0=Math.min(y0,b.y);x1=Math.max(x1,b.x+b.width);y1=Math.max(y1,b.y+b.height)});
    if(x1<x0)return;var pad=8,w=x1-x0+pad*2,h=y1-y0+pad*2,ar=62/52;
    if(w/h<ar){var nw=h*ar;x0-=(nw-w)/2;w=nw}else{var nh=w/ar;y0-=(nh-h)/2;h=nh}
    s.setAttribute('viewBox',(x0-pad).toFixed(1)+' '+(y0-pad).toFixed(1)+' '+w.toFixed(1)+' '+h.toFixed(1));
  }catch(e){}
}
/* ---- TODAY ---- */
function ring(done,total,lbl){
  var C=2*Math.PI*36,p=total?done/total:0;
  return '<div class="ring" role="img" aria-label="'+done+' of '+total+' done"><svg viewBox="0 0 84 84"><circle class="tr" cx="42" cy="42" r="36"/><circle class="fl" cx="42" cy="42" r="36" stroke-dasharray="'+C.toFixed(1)+'" stroke-dashoffset="'+(C*(1-p)).toFixed(1)+'"/></svg><div class="num"><div>'+done+'/'+total+'<small>'+lbl+'</small></div></div></div>';
}
function testRow(it,day){
  var x=EX[it.ex],sl=day.wk===3?'re':'base',n=day.cyc.n,cur=(S.tests[n]&&S.tests[n][sl]&&S.tests[n][sl][it.test]),v=S.log[it.key];
  return '<li class="item test'+(v===1?' done':'')+'"><button type="button" class="open" data-act="ex" data-ex="'+it.ex+'" data-k="'+esc(it.key)+'" aria-label="Open '+esc(x.n)+' guide"></button>'+
    '<div class="th"><svg data-th="'+it.ex+'" aria-hidden="true"></svg></div><div class="it"><div class="nm">'+esc(x.n)+'</div><div class="ds">'+esc(it.dose)+'</div>'+(it.note?'<div class="nt">'+rich(it.note,it.ex)+'</div>':'')+
    '<form class="tin" data-k="'+esc(it.key)+'" data-test="'+it.test+'" data-sl="'+sl+'" data-n="'+n+'"><label class="sr" for="t'+it.test+n+sl+'">Best time in seconds</label><input id="t'+it.test+n+sl+'" inputmode="decimal" autocomplete="off" placeholder="'+(it.test==='d20'?'3.40':it.test==='d10'?'1.95':'5.10')+'" value="'+(cur||'')+'"><span>s</span><button type="submit" class="btn sm '+(cur?'ghost':'blue')+'">'+(cur?'Update':'Save')+'</button></form><div class="terr" role="alert"></div></div>'+
    '<span class="tok'+(v===1?'':' hide')+'" aria-hidden="true"><i>'+IC.check+'</i></span></li>';
}
// exercises checked off before (any day except the one shown): first-timers get steps open
function doneBefore(ex,k){var pre=k+'|';for(var x in S.log){if(S.log[x]!==1||x.indexOf(pre)===0)continue;var id=(x.split('|')[1]||'').split(':')[1]||'';if(id.split('#')[0]===ex)return true}return false}
var BOOK='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5zM5 19.5A1.5 1.5 0 0 0 6.5 21H19"/></svg>',LIST='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/></svg>';
function howTo(it){
  var x=EX[it.ex],k=it.key.split('|')[0],open=!!UI.open[it.key];
  return '<span class="how"><button type="button" class="hb" data-act="ex" data-ex="'+it.ex+'" data-k="'+esc(it.key)+'" aria-label="How to do '+esc(x.n)+'" title="How to">'+BOOK+'</button><button type="button" class="hb'+(open?' on':'')+'" data-act="steps" data-k="'+esc(it.key)+'" aria-expanded="'+open+'" aria-label="Steps for '+esc(x.n)+'" title="Steps">'+LIST+'</button></span>\u0001'+
    '<ol class="isteps"'+(open?'':' hidden')+'>'+x.s.map(function(t){return '<li>'+rich(t,it.ex)+'</li>'}).join('')+'<li class="cue2">'+rich(x.cue,it.ex)+'</li></ol>';
}
function wChip(it){var kind=logKind(it);if(!kind)return '';var k=it.key.split('|')[0];
  if(kind==='r'){var rc=rToday(it.ex,k);return '<button type="button" class="wchip'+(rc?' on':'')+'" data-act="wlog" data-k="'+esc(it.key)+'">'+(rc?esc(logFmt(rc,'r')):'Log reps')+'</button>'}
  var cur=wToday(it.ex,k),sug=wSug(it.ex,k);return '<button type="button" class="wchip'+(cur?' on':'')+'" data-act="wlog" data-k="'+esc(it.key)+'">'+(cur?esc(logFmt(cur,'w')):sug!=null?'Try '+wFmt(sug):'Log weight')+'</button>'}
function itemRow(it,day){
  if(it.test&&day)return testRow(it,day);
  if(it.tip)return '<li class="item tip"><div class="th">'+IC.check.replace('<svg','<svg style="width:20px;height:20px;fill:none;stroke:var(--ink3);stroke-width:2"')+'</div><div>'+rich(it.note)+'</div></li>';
  var v=S.log[it.key],x=EX[it.ex],cls=v===1?' done':v===2?' skip':'';
  return '<li class="item'+cls+'"><button type="button" class="open" data-act="ex" data-ex="'+it.ex+'" data-k="'+esc(it.key)+'" aria-label="Open '+esc(x.n)+' guide"></button>'+
    '<div class="th"><svg data-th="'+it.ex+'" aria-hidden="true"></svg></div>'+
    '<div class="it"><div class="nm">'+(it.extra?xName(it.nm||x.n):esc(it.nm||x.n))+(swInfo(it,it.key.split('|')[0])?'<span class="ftag">'+(swInfo(it,it.key.split('|')[0]).easy?'Easier':'No equipment')+'</span>':it.gym?'<span class="gtag">Gym</span>':'')+'</div><div class="dsr"><span class="ds">'+esc(it.dose)+'</span>'+howTo(it).split('\u0001')[0]+'</div>'+(function(c){return c?'<div class="rchips">'+c+'</div>':''})(stChip(it.dose,it.ex)+tChip(it)+wChip(it)+srtChip(it,it.key.split('|')[0])+swBtn(it,it.key.split('|')[0]))+(it.note?'<div class="nt">'+rich(it.note,it.ex)+'</div>':'')+'</div>'+
    '<button type="button" class="ck'+(v===2?' sk':'')+'" data-act="ck" data-k="'+esc(it.key)+'" aria-pressed="'+(v===1)+'" aria-label="'+esc(x.n)+(v===1?': done':v===2?': skipped':': mark done')+'"><i>'+IC.check+'</i></button>'+howTo(it).split('\u0001')[1]+'</li>';
}
var HARDS=['H','E','Q','Hm','mH','mE','mHm'];
var STOPL='<button type="button" class="stoplink" data-act="mstop">Chest pain, dizziness or a racing heart?<br>Stop\u00a0and\u00a0get\u00a0checked</button>';
function sessHTML(s,day){
  if(s.id==='game'){
    var it=s.items[0],on=S.log[it.key]===1;
    return '<section class="sess game" data-sid="game"><div class="sh"><span class="si">'+icon('net')+'</span><h2 class="disp">'+esc(s.title)+'</h2></div>'+(s.lead?'<p class="lead">'+rich(s.lead)+'</p>':'')+
      '<button type="button" class="played" data-act="ck" data-k="'+esc(it.key)+'" aria-pressed="'+on+'"><span class="ck"><i>'+IC.check+'</i></span><span><b>'+(on?'Game played':'Mark game played')+'</b><span>'+(on?'Nice. Check in tomorrow morning so the plan can adapt.':'Tap after the final whistle.')+'</span></span></button>'+STOPL+'</section>';
  }
  var keys=s.items.filter(function(i){return !i.tip&&!i.opt}).map(function(i){return i.key});
  var all=keys.length&&keys.every(function(k){return S.log[k]===1});
  var open=keys.filter(function(k){return !S.log[k]}).length;
  var acts=keys.length?'<div class="sact">'+(open?'<button type="button" data-act="sall" data-sid="'+s.id+'">Mark all done</button>':all?'<button type="button" data-act="sclear" data-sid="'+s.id+'">Undo</button>':'')+'</div>':'';
  var n=s.items.filter(function(i){return !i.tip}).length;
  var miss='';
  if(s.missed){var v=s.missed;miss='<div class="note '+(v.kind==='drop'?'amber':'blue')+'" style="margin:10px 0 0"><div class="ic">'+(v.kind==='drop'?'\u2212':'\u2192')+'</div><div><h3>'+(v.kind==='move'?'Missed. Moved to '+D.DOWL[D.dow(v.to)]:v.kind==='fold'?'Missed. Key lifts moved to '+D.DOWL[D.dow(v.to)]:'Missed. Dropped this week')+'</h3><p>'+(v.kind==='drop'?'No safe day was left before the next game. Next week picks up as planned.':'Checking anything off here still counts, and the moved copy disappears.')+'</p></div></div>'}
  var solo=day.sessions.length===1&&s.title.toLowerCase()===day.title.toLowerCase();
  return '<section class="sess'+(solo?' solo':'')+'" data-sid="'+s.id+'"><div class="sh">'+(solo?'<h2 class="sr">'+esc(s.title)+'</h2><span class="slab">The workout</span>':'<span class="si">'+icon(SESSI[s.id])+'</span><h2 class="disp">'+esc(s.title)+'</h2><span class="mut">'+(s.mins?'About '+s.mins+' min · ':'')+n+' '+(n===1?'item':'items')+'</span>')+'</div>'+
    (s.lead?'<p class="lead">'+rich(s.lead)+'</p>':'')+miss+appBanner(s)+'<div class="ilist">'+acts+'<ul class="items">'+s.items.map(function(i){return itemRow(i,day)}).join('')+'</ul></div>'+(s.mx&&all&&day.k<=D.today()?mxPainHTML(s,day.k):'')+(HARDS.indexOf(s.id)>=0?STOPL:'')+'</section>';
}
function checkinCard(g){
  var a=UI.ci[g]||{},q=function(id,label,opts){return '<div class="q" role="radiogroup" aria-label="'+label+'"><div class="ql">'+label+'</div><div class="seg">'+opts.map(function(o,i){return '<button type="button" role="radio" aria-checked="'+(a[id]===i)+'" data-act="ci" data-g="'+g+'" data-q="'+id+'" data-v="'+i+'">'+o+'</button>'}).join('')+'</div></div>'};
  var ok=a.legs!=null&&a.sleep!=null&&a.pain!=null;
  return '<section class="ci" aria-label="Post-game check-in"><h2 class="disp">How are the legs?</h2><p>After '+(D.diff(g,D.today())===1?'last night’s':D.DOWL[D.dow(g)]+'’s')+' game. Three taps and the next few days adapt.</p>'+
    q('legs','Legs',['Fresh','Normal','Heavy','Sore'])+q('sleep','Sleep',['Good','OK','Poor'])+q('pain','Pain',['None','A niggle','Real pain'])+
    (a.pain>=1?'<div class="q"><div class="ql">Where?</div><div class="multi" role="group" aria-label="Where it hurts">'+Object.keys(PAINW).map(function(w){return '<button type="button" data-act="ciw" data-g="'+g+'" data-v="'+w+'" aria-pressed="'+(a.where===w)+'">'+PAINW[w]+'</button>'}).join('')+'</div></div>'+
      '<div class="q"><div class="ql">Any of these?</div><div class="multi" role="group" aria-label="Warning signs">'+Object.keys(RFL).map(function(w){return '<button type="button" data-act="cirf" data-g="'+g+'" data-v="'+w+'" aria-pressed="'+((a.rf||[]).indexOf(w)>=0)+'">'+RFL[w]+'</button>'}).join('')+'</div>'+
      ((a.rf||[]).length?'<p class="cirf">Get it checked by a physio or doctor before your next game. Hard training is off until\u00a0then.</p>':'')+'</div>':'')+
    '<button type="button" class="btn blue go" data-act="cisend" data-g="'+g+'"'+(ok?'':' disabled')+'>Adapt my plan</button></section>';
}
/* ---- week-by-week games: Today card, Sunday row, sheet with a live preview, settings grids ---- */
function gNext(x){return x==null?'league':x==='league'?'pickup':null}
function wkRange(mon){var a=D.parse(mon),b=D.parse(D.add(mon,6)),m=function(d){return d.toLocaleDateString('en-US',{month:'short'})};
  return m(a)+' '+a.getDate()+' to '+(m(a)===m(b)?'':m(b)+' ')+b.getDate()}
function gwGrid(g,mon,act,past){var t=D.today();return '<div class="wk gwk" role="group" aria-label="Game days, week of '+esc(wkRange(mon))+'">'+D.DOW.map(function(d,i){var k=D.add(mon,i),off=past&&k<t;
  return '<button type="button" data-act="'+act+'" data-m="'+mon+'" data-i="'+i+'" data-g="'+(g[i]||'')+'"'+(off?' disabled':'')+' aria-label="'+D.DOWL[i]+' '+D.parse(k).getDate()+': '+(g[i]||'no game')+'"><b>'+d+'</b><i>'+D.parse(k).getDate()+'</i><span>'+(g[i]==='league'?'League':g[i]==='pickup'?'Pickup':'')+'</span></button>'}).join('')+'</div>'}
function gList(g){var L=[];g.forEach(function(x,i){if(x)L.push((x==='league'?'League ':'Pickup ')+D.DOW[i])});return L.join(', ')||'No games'}
function obWeekly(p){var mon=D.monday(D.today());
  return '<div class="gwl"><b>This week</b><span>'+esc(wkRange(mon))+'</span></div><div class="wk gwk" role="group" aria-label="Game days this week">'+D.DOW.map(function(d,i){var g=p.games[i];return '<button type="button" data-act="gday" data-i="'+i+'" data-g="'+(g||'')+'" aria-label="'+D.DOWL[i]+': '+(g||'no game')+'"><b>'+d+'</b><i>'+D.parse(D.add(mon,i)).getDate()+'</i><span>'+(g==='league'?'League':g==='pickup'?'Pickup':'')+'</span></button>'}).join('')+'</div>'+
    '<p class="hint">Tap once for league, twice for pickup. Every Sunday we ask about the next week. Until you answer, we plan it like this one.</p>'}
function gwGrids(){var mon=D.monday(D.today()),nx=D.add(mon,7);
  return '<div class="gwl"><b>This week</b><span>'+esc(wkRange(mon))+'</span></div>'+gwGrid(weekGames(mon,D.today()),mon,'gwd',true)+
    '<div class="gwl"><b>Next week</b><span>'+esc(wkRange(nx))+'</span></div>'+gwGrid(weekGames(nx),nx,'gwd')+
    '<p class="hint">Changing this week rebuilds today onward. Days already behind you stay as they are.</p>'}
function schedSet(v){var w=v==='weekly';
  if(UI.draft){UI.draft.sched=w?'weekly':'fixed';renderSetup();return}
  var mon=D.monday(D.today()),cur=weekGames(mon,D.today()).slice();
  if(w&&!weekly()){S.profile.sched='weekly';S.profile.gw=Object.assign({},S.profile.gw||{});if(!gwSet(mon))S.profile.gw[mon]=[{from:mon,g:cur}]}
  else if(!w&&weekly()){delete S.profile.sched;S.profile.games=cur;var gw={};Object.keys(S.profile.gw||{}).forEach(function(m){if(m<mon)gw[m]=S.profile.gw[m]});S.profile.gw=gw}
  else return;
  changed()}
function gwSave(mon,g){if(!S.profile||!/^\d{4}-\d\d-\d\d$/.test(mon||''))return;var t=D.today(),gw=Object.assign({},S.profile.gw||{});g=gArr(g);
  if(mon>t)gw[mon]=[{from:mon,g:g}];
  else{var cur=weekGames(mon,t);for(var i=0;i<7;i++)if(D.add(mon,i)<t)g[i]=cur[i];
    var L=(gwSet(mon)||[{from:mon,g:weekGames(mon).slice()}]).filter(function(x){return x.from<t});L.push({from:t,g:g});gw[mon]=L.slice(-7)}
  S.profile.gw=gw;changed()}
// Weekly players: a card on Sunday for next week (and Monday to Wednesday if this week is not set yet).
function gwCard(k,t){
  if(k!==t||!weekly()||isGame(t))return '';
  var mon=D.monday(t),dw=D.dow(t),tm=null;
  if(dw===6&&!gwSet(D.add(mon,7)))tm=D.add(mon,7);else if(dw<=2&&!gwSet(mon))tm=mon;
  if(!tm)return '';
  var nx=tm>t,g=weekGames(tm,nx?null:t);
  return '<section class="gwc"><span class="tk">'+(nx?'Next week':'This week')+' · '+esc(wkRange(tm))+'</span><h2>When are '+(nx?'next':'this')+' week’s games?</h2><p>Your plan reshapes around them: leg day on your freshest day, recovery the day after each game.</p>'+
    gwGrid(g,tm,'gwopen',!nx)+'<div class="gwa"><button type="button" class="btn ghost" data-act="gwcopy" data-m="'+tm+'">'+(nx?'Copy this week':'Same as last week')+'</button><button type="button" class="btn blue" data-act="gwopen" data-m="'+tm+'">Pick game days</button></div></section>'}
// Sunday row under Tomorrow: a quiet way to change next week's games, for every player.
function gwRow(k,t){
  if(k!==t||D.dow(t)!==6||!S.profile)return '';
  var nx=D.add(D.monday(t),7);if(weekly()&&!gwSet(nx))return '';
  var ch=!weekly()&&gwSet(nx);
  return '<button type="button" class="gwrow" data-act="gwonce" data-m="'+nx+'"><span class="gwt"><span>Next week'+(ch?' (changed)':'')+' · '+esc(gList(weekGames(nx)))+'</span><b>Change game schedule?</b></span><span class="chev" aria-hidden="true">'+IC.right+'</span></button>'}
function gwOpen(mon,i){if(!S.profile||!mon)return;var t=D.today();
  UI.gwd={mon:mon,g:weekGames(mon,mon<=t?t:null).slice(),once:!weekly()};
  if(i!=null&&i!==''){var k=D.add(mon,+i);if(k>=t)UI.gwd.g[+i]=gNext(UI.gwd.g[+i])}
  gwPaint(true)}
function gwTap(i){if(!UI.gwd)return;if(D.add(UI.gwd.mon,i)<D.today())return;UI.gwd.g[i]=gNext(UI.gwd.g[i]);gwPaint()}
function gwPaint(first){var G=UI.gwd,mon=G.mon,t=D.today(),nx=mon>t,y=first?0:panel.scrollTop;
  var ug=usualGames(mon),pf=Object.assign({},S.profile,{games:G.g,gprev:weekGames(D.add(mon,-7)),gnext:weekGames(D.add(mon,7)),usual:ug,gz:!G.g.some(Boolean)&&(weekly()||ug.some(Boolean))});
  var rows=D.DOW.map(function(dn,i){var k=D.add(mon,i),c=cycFor(k),d=null;
    if(c)d=k<t?plan(k):D.build(pf,c,k);
    var ld=d?Math.round(d.load):0;
    return '<li class="'+(d&&d.role==='G'?'g':'')+(k<t?' past':'')+'"><b>'+dn+'</b><span>'+esc(d?d.title:'Before your plan')+'</span><span class="ld" aria-hidden="true">'+[1,2,3,4,5].map(function(n){return '<i class="'+(n<=ld?'on':'')+'"></i>'}).join('')+'</span></li>'}).join('');
  var usual=gList(S.profile.games),nw=D.add(mon,7);
  var h='<span class="tk">'+(G.once?'Just next week':nx?'Next week':'This week')+' · '+esc(wkRange(mon))+'</span>'+
    '<h2 class="disp gwh">'+(G.once?'Different games<br>next week?':'Set '+(nx?'next':'this')+' week’s games')+'</h2>'+
    '<p class="gwp">Tap your game days and watch the week below reshape.</p>'+gwGrid(G.g,mon,'gwtap',!nx)+
    (G.once?'<p class="gwonce">Just for '+esc(wkRange(mon))+'. '+(usual==='No games'?'After that, your usual week with no set games comes back.':'Your usual days ('+esc(usual)+') come back on '+esc(fmtDate(nw)).replace(/ /g,' ')+'.')+'</p>':'')+
    '<ul class="gwpv" aria-label="Your week with these games">'+rows+'</ul>'+
    '<div class="gwa">'+(G.once?'<button type="button" class="btn ghost" data-act="gwkeep">Keep usual days</button><button type="button" class="btn blue" data-act="gwsave">Save next week</button>':
      '<button type="button" class="btn ghost" data-act="gwcopy">'+(nx?'Copy this week':'Same as last week')+'</button><button type="button" class="btn blue" data-act="gwsave">Save games</button>')+'</div>';
  openSheet(h,'Game days for the week of '+wkRange(mon));if(y)panel.scrollTop=y}
function rfGame(t){var g=lastGameBefore(t,7),c=g&&S.checks[g];if(!c||!c.rf||!c.rf.length||S.flags['rfok'+g])return null;var ng=nextGame(g);return ng&&ng<t?null:g}
function safetyNotes(t){var h='';
  var rg=rfGame(t);if(rg){var c=S.checks[rg],ng=nextGame(rg);h+='<div class="note blue snote"><div><h3>Get it checked before your next game</h3><p>You logged '+esc(c.rf.map(function(x){return RFL[x].toLowerCase()}).join(', '))+(c.where&&c.where!=='other'?' in your '+esc(PAINW[c.where].toLowerCase()):'')+'. '+(c.rf.length>1?'Those are signs':'That is a sign')+' to see a physio or doctor'+(ng?' before '+esc(D.DOWL[D.dow(ng)])+'’s game':'')+'. Hard training is off until then.</p></div><div class="acts"><button type="button" class="btn ghost sm" data-act="rfok" data-g="'+rg+'">It has been checked</button></div></div>'}
  if(heartHold())h+='<div class="note blue snote"><div><h3>See a doctor before hard training</h3><p>You answered yes to a heart question. Please get checked before hard sessions and games. Until then we hold back the all-out speed and engine tests.</p></div><div class="acts"><button type="button" class="btn blue sm" data-act="heartok">A doctor cleared me</button><button type="button" class="btn ghost sm" data-act="heartopen">Review my answers</button></div></div>';
  else if(S.profile&&!(S.heart&&S.heart.d))h+='<div class="note blue snote"><div><h3>Quick heart check</h3><p>Five yes or no questions. They catch the few players who should see a doctor before hard training.</p></div><div class="acts"><button type="button" class="btn blue sm" data-act="heartopen">Answer now</button></div></div>';
  if(inRet(t)){var r=S.ret;h+='<div class="note blue snote"><div><h3>Welcome back. Two easier weeks</h3><p>You were away '+r.gap+' days. Until '+esc(fmtDate(D.add(r.from,13),true))+': first-week doses, lifts about 10 to 20% lighter, shorter runs and no all-out tests.</p></div><div class="acts"><button type="button" class="btn ghost sm" data-act="retoff">Use the full plan</button></div></div>'}
  return h}
function viewToday(){
  retCheck();
  var t=D.today(),k=UI.date||t,day=plan(k),h='';
  var nav='<div class="datenav"><button type="button" data-act="date" data-v="-1" aria-label="Previous day">'+IC.left+'</button><span class="dl">'+esc(Math.abs(D.diff(D.today(),k))<=1?rel(k):D.parse(k).toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'}))+(Math.abs(D.diff(D.today(),k))<=1?'<span class="mut" style="font-weight:500"> \u00b7 '+esc(fmtDate(k))+'</span>':'')+'</span><button type="button" data-act="date" data-v="1" aria-label="Next day">'+IC.right+'</button>'+(k!==t?'<button type="button" class="pill blue backtoday" data-act="date" data-v="today">Back to today</button>':'')+'</div>';
  if(!day){return nav+'<div class="hero"><div><h1 class="disp">Before kickoff</h1><p class="why">Your plan started on '+esc(fmtDate(S.cyc[0].start,true))+'. Nothing to log here.</p></div></div>'}
  var st=stat(k),c=day.cyc,wk=day.wk;
  var chip=day.hs?'<span class="pill blue">Head start</span>':day.over?'<span class="pill orange">Cycle '+c.n+' complete</span>':'<span class="pill blue">Week '+(wk+1)+' of 4 · '+esc(day.phase.n)+'</span>';
  var roleChip=day.fg?'Full gym':{G:'Game day',H:'Hard',E:'Engine',Q:'Hard',U:'Strength',S:'Skill',P:'Light',R:'Recover',X:day.run?'Easy':'Rest'}[day.role];
  UI.mday=day.role==='G';
  if(day.role==='G'){
    var gn=Object.keys(S.log).filter(function(x){return S.log[x]===1&&/\|game:played$/.test(x)}).length+(S.log[k+'|game:played']===1?0:1);
    var lines=k===t?(day.type==='league'?'Tonight is what the whole week was for. Warm up like you mean it, play hard, log it after.':'Pickup tonight. Sharp touches, smart sprints. Save the heroics for league night.'):'Matchday. Everything this week builds to this.';
    return nav+'<div class="match">'+icon('net','bgnet')+'<span class="kick">Matchday · Game '+gn+'</span><h1 class="disp">'+(day.type==='league'?'League<br>night':'Pickup<br>night')+'</h1>'+(st.t?ring(st.d,st.t,'done'):'<span></span>')+'<p>'+esc(lines)+'</p></div>'+(k===t?safetyNotes(t)+legsCard(k)+(function(){var pq=pendingLegs(t);return pq?legsCard(pq):''})()+fuelCard(day,k,st):'')+hypeCard(k,k,0)+uncGame(k)+restToday(day,k,t);
  }
  nav+=gwCard(k,t);
  // The open game-plan card sits under the workout, so Start workout stays on the first screen of small phones.
  var HYP='';
  var ng=nextGame(k);
  if(ng){var dd=D.diff(k,ng),road='';for(var ri=0;ri<dd;ri++){var rk=D.add(k,ri),rs=stat(rk),rc=rs.t&&rs.d>=rs.t?'d':rs.d>0?'p':'';road+='<i class="'+rc+(ri===0?' t':'')+'" title="'+esc(fmtDate(rk))+'"></i>'}
    var gt=gameType(ng),lvl=dd>=4?0:dd===3?1:dd===2?2:3,gname=(gt==='league'?'League':'Pickup')+' · '+D.DOWL[D.dow(ng)];
    var hype=dd===1?'Keep it short and sharp. Fresh legs win.':dd===2?'Two days out. Bank the work today, then back off.':'Build it now. Cash it in on '+D.DOWL[D.dow(ng)]+'.';
    var unl=[['Tactic',dd>=3],['Game plan',dd===2],['Checklist',dd===1],['Team sheet',false]].map(function(u,ui){var got=ui===0?true:ui===1?dd<=2:ui===2?dd<=1:false;return '<span class="'+(u[1]?'now':got?'got':'')+'">'+u[0]+'</span>'}).join('');
    // Cards unlock only on their own day. Future days show a lock; a day whose card was never opened stays locked as Missed.
    var hlk=k>t?'soon':(k<t&&!S.flags['h'+k])?'missed':'',hop=hlk?true:UI.hypeK===k?UI.hype:!S.flags['hx'+k];
    h+=nav+'<div class="mwrap r'+lvl+'"><button type="button" class="mstrip" data-act="hype" data-d="'+k+'" aria-expanded="'+hop+'"'+(hlk?' data-lk="1"':'')+'><span class="msn">'+(dd===1?'Tomorrow':'<b>'+dd+'</b> days')+'</span><span class="msg">'+esc(gname)+'</span><span class="chev" aria-hidden="true">'+IC.right+'</span></button>'+
      '<div class="road" aria-label="Days until the game">'+road+icon('net','net')+'</div></div>';nav='';
    if(hop)HYP='<div class="mwrap mbelow r'+lvl+'"><div class="mcard">'+(hlk?hypeLocked(k,dd,hlk):hypeCard(k,ng,dd))+'</div></div>';
  }
  if(k===t){var pg=pendingLegs(t);if(pg)h+=nav+legsCard(pg),nav='';var rb=recapBanner(t);if(rb)h+=nav+rb,nav=''}
  if(k===t&&!UI.cuHide)h+=nav+catchupCard(t),nav='';
  if(k===t){var sn=safetyNotes(t);if(sn)h+=nav+sn,nav=''}
  var tmins=day.sessions.reduce(function(a,x){return a+(x.mins||0)},0),meta=day.hs?['Head start','Week 1 starts '+(D.diff(k,c.start)===1?'tomorrow':'Monday')]:day.ret?['Week '+(wk+1)+' of 4 \u00b7 Easing back',roleChip]:[day.over?'Cycle '+c.n+' complete':'Week '+(wk+1)+' of 4 \u00b7 '+day.phase.n,roleChip];
  if(day.adjusted)meta.push('Adjusted');
  var pc=st.t?Math.round(st.d/st.t*100):0,doneAll=st.t&&st.d+st.s>=st.t;
  if(dayDone(k,day,st)){h+=nav+doneStamp(day,k,st,t);UI.stampIn=null}
  else h+=nav+'<section class="tday"><div class="tk">'+esc(meta.join(' \u00b7 '))+'</div><h1 class="disp">'+esc(day.title)+'</h1>'+
    (st.t?'<div class="tmeta">'+(day.sessions.some(function(x){return x.app})?'Your plan, then about '+tmins+' min here':(tmins?'About '+tmins+' min \u00b7 ':'')+st.t+' '+(st.t===1?'exercise':'exercises')+(day.run?' + a '+day.run.m+' min '+RUNTY[day.run.t].n.toLowerCase():''))+'</div>':'')+
    (function(a,b){return a||b?'<div class="pills">'+a+b+'</div>':''})(fgPill(day,k),gymPill(day,k))+(day.why?'<p class="why">'+rich(day.why)+'</p>':'')+(day.hs&&day.role!=='X'?'<div class="hsnote"><b>A lighter first day.</b> Two sets of each, nothing hard. It is a warm-up for the plan and does not count toward Week 1.</div>':'')+(S.flags.wl&&k===t?'<div class="stepg">'+icon('steps','sgi')+'<span><b>Step goal: 8,000 to 10,000</b> Every walk counts.</span></div>':'')+
    (st.t?'<div class="tprog" aria-label="'+st.d+' of '+st.t+' done"><i style="width:'+pc+'%"></i></div>'+focusActs(day,k,st,doneAll):'')+
    '</section>';
  if(HYP)h+=HYP;
  h+=runCard(day,k,t);
  if(k===t)h+=fuelCard(day,k,st)+ankCard();
  return h+restToday(day,k,t);
}
/* ---- focus first: do the Second Half workout, or your own plan today ---- */
function focusActs(day,k,st,doneAll){
  var arr='<span class="arr" aria-hidden="true">'+IC.right+'</span>';
  var as=day.sessions.filter(function(x){return x.app})[0];
  if(as){var ai=as.items[0],dn=S.log[ai.key]===1,rest=day.list.filter(function(i){return i.key!==ai.key&&S.log[i.key]!==1&&S.log[i.key]!==2}).length,x=0;
    return '<div class="appc">'+'<span class="ab">'+PHONE+'</span><div><b>Your '+esc(PLANL[as.app.cat])+'</b><span>'+(dn?'Done. It counts toward your week.':'Tap Done when you finish.')+'</span></div>'+(dn?'<i class="okc" aria-hidden="true">'+IC.check+'</i>':'')+'</div>'+
      '<div class="tgo">'+(dn?'':'<button type="button" class="btn blue start" data-act="appdone" data-k="'+esc(ai.key)+'">Done with my plan'+arr+'</button>')+
      (rest?'<button type="button" class="btn '+(dn?'blue':'ghost')+' start" data-act="gym" data-d="'+k+'">'+(as.items.slice(1).some(function(i){return S.log[i.key]!==1&&S.log[i.key]!==2})?'Start the soccer add-on':'Start the rest')+(dn?arr:'')+'</button>':'')+
      (dn?'<button type="button" class="link tlink" data-act="appdone" data-k="'+esc(ai.key)+'">Undo Done</button>':'')+
      '<button type="button" class="link tlink" data-act="appoff" data-d="'+k+'" data-sid="'+as.id+'">Use Second Half exercises instead</button></div>';
  }
  var el=day.sessions.filter(function(x){return x.appCat&&!x.app&&!x.items.some(function(i){return S.log[i.key]})})[0];
  return '<div class="tgo"><button type="button" class="btn '+(doneAll?'ghost':'blue')+' start" data-act="gym" data-d="'+k+'">'+(doneAll?'Review workout':st.d||st.s?'Resume \u00b7 '+st.d+' of '+st.t+' done':'Start workout')+(doneAll?'':arr)+'</button>'+
    (el&&!doneAll?'<button type="button" class="btn ghost start appgo" data-act="appsheet" data-d="'+k+'" data-sid="'+el.id+'">'+PHONE+'Use my '+esc(PLANL[el.appCat])+' today</button>':'')+(st.d>0&&!doneAll&&k<=D.today()&&day.role!=='G'?'<button type="button" class="btn ghost start" data-act="finsheet" data-d="'+k+'">Finish workout</button>':'')+'</div>';
}
var TACT={
 futsal:['Defend in pairs: one presses the ball, the nearest teammate covers behind at an angle.','After you pass, move. The give-and-go beats more defenders than any dribble.','Receive on the half-turn with your sole so you can see the whole court.','When the pivot drops to the ball, the far winger runs in behind.','Shoot early and low. Toe pokes near the keeper’s feet are hard to stop.','Kick-ins must be taken within 4 seconds. Agree on one quick routine before the game.','From the sixth team foul in a half, every foul gives a direct free kick with no wall. Defend clean late in each half.','Win it back in the first few seconds after you lose it. Futsal punishes slow transitions.'],
 small:['Make the field big when you have the ball and small when you defend.','Two-touch in tight areas. The ball always moves faster than you.','Third-man runs: pass, and the next player breaks in behind the defender.','Press hard for five seconds after you lose it, then drop into shape.','Show attackers to the sideline. The line is an extra defender.','Shoot on sight. Small fields reward early shots.','Talk: man on, time, turn. Free information is free goals.','Check your shoulder before every pass arrives.'],
 full:['Check your shoulder before every receive. Know your next pass before the ball arrives.','Stay compact when defending. Keep the gaps between your lines short.','Switch play when one side gets crowded. The far side is usually open.','Jog the recoveries you can, sprint the ones that matter.','When your winger cuts inside, the fullback overlaps outside.','Defend goal side. Do not dive in; delay until help arrives.','On long balls, win the first header or be first to the second ball.','Set pieces win rec games. Agree on one corner routine before kickoff.']};
var GPLAN=['Win every 50/50','Two touches max','Talk on every play','Sprint back after losing it','Shoot when you see the goal','Check your shoulder every time'];
// The last three words of each line stay together so no line ends with one stranded word.
var GCHK=['Kit laid out: boots, shin guards, socks','Water bottle ready','Primer done, legs feel light','A real dinner with carbs and protein','In bed 8 hours before your alarm'].map(function(c){return c.replace(/ (\S+) (\S+)$/,'\u00a0$1\u00a0$2')});
/* ---- HALL OF UNC: real older players, each checked against news sources ---- */
var UNC=[
 {n:'90',hd:'And still<br>scoring',who:'Mike Fisher',fig:'uncwalk',at:'Walsall, England',txt:'Played until his 40s, then stopped. Came back at 82 through walking football. Now he plays three times a week, and his teammates call him Ninja.',src:'Express & Star, 2024',url:'https://www.expressandstar.com/entertainment/2024/02/26/its-a-goal-ninja-mikes-still-banging-them-in-on-his-90th-birthday',one:'Mike Fisher came back to soccer at 82. At 90, he still plays three times a week.'},
 {n:'59',hd:'Still<br>a pro',who:'Kazu Miura',fig:'uncvolley',at:'Fukushima, Japan',txt:'The world’s oldest pro scored for Fukushima United in July 2026, his first competitive goal in nearly four years. He’s now in his 42nd season.',src:'Reuters via South China Morning Post, 2026',url:'https://www.scmp.com/sport/football/article/3361885/japan-great-kazuyoshi-miura-scores-first-competitive-goal-after-four-years-59',one:'Kazu Miura is 59 and still playing pro soccer in Japan.'},
 {n:'84',g:'f',hd:'They call<br>her Bull',who:'Anna Vuma',fig:'unctackle',at:'Limpopo, South Africa',txt:'She plays midfield for Vakhegula Vakhegula, which means “Grandmothers Grandmothers.” Her teammates range in age from 51 to 84.',src:'Daily Maverick, 2024',url:'https://www.dailymaverick.co.za/article/2024-07-16-gran-old-time-soccer-gogos-of-limpopo-are-alive-and-kicking',one:'Anna Vuma plays midfield at 84. On the field, they call her Bull.'},
 {n:'50',hd:'Top flight<br>at 50',who:'Sir Stanley Matthews',fig:'uncdribble',at:'Stoke-on-Trent, England',txt:'He played his last top-flight match for Stoke City five days after his 50th birthday, in 1965. He was knighted a month before it.',src:'UEFA',url:'https://www.uefa.com/news-media/news/021e-0f8a84ac44d9-bf9f306f255c-1000--the-wizard-of-dribble-sir-stanley-matthews/',one:'Stanley Matthews played top-flight soccer five days after turning 50.'},
 {n:'93',hd:'Over-80<br>league',who:'Shingo Shiozawa',fig:'uncpass',at:'Tokyo, Japan',txt:'Tokyo’s Soccer For Life league opened an over-80 division in 2023. Its oldest player was 93, still turning out with a team of men in their 80s.',src:'AFP via Taipei Times, 2023',url:'https://www.taipeitimes.com/News/sport/archives/2023/04/21/2003798347',one:'Tokyo has an over-80 soccer league. Its oldest player was 93.'},
 {n:'45',hd:'World Cup<br>debut',who:'Essam El-Hadary',fig:'uncdive',at:'Egypt',txt:'In 2018 he became the oldest player in World Cup history, in his first World Cup match. Then he saved a penalty in the first half.',src:'FIFA, 2018',url:'https://www.fifa.com/tournaments/mens/worldcup/2018russia/news/el-hadary-world-cup-history-2968573',one:'Essam El-Hadary was 45 when he saved a World Cup penalty.'},
 {n:'74',hd:'Pro debut,<br>first goal',who:'Ezzeldin Bahader',fig:'uncpen',at:'Cairo, Egypt',txt:'A retired civil engineer and grandfather of six, he signed as a pro and scored a penalty in his first match. Guinness World Records made it official in 2020.',src:'Guinness World Records, 2020',url:'https://guinnessworldrecords.com/world-records/370408-oldest-active-football-soccer-player',one:'Ezzeldin Bahader made his pro debut at 74, and scored.'},
 {n:'42',hd:'Oldest World<br>Cup scorer',who:'Roger Milla',fig:'uncdance',at:'Cameroon',txt:'He scored against Russia at the 1994 World Cup, aged 42 years and 39 days. More than 30 years later, nobody older has scored at one.',src:'Guinness World Records',url:'https://www.guinnessworldrecords.com/world-records/oldest-goalscorer-in-a-football-(soccer)-fifa-world-cup',one:'Roger Milla scored at a World Cup at 42.'},
 {n:'41',hd:'Scored at six<br>World Cups',who:'Cristiano Ronaldo',fig:'unchead',at:'Portugal',txt:'In 2026 he became the first player to score at six World Cups, and the oldest to score in a World Cup knockout game.',src:'Fox Sports, 2026',url:'https://www.foxsports.com/stories/soccer/cristiano-ronaldo-oldest-player-world-cup-knockout-stage',one:'Cristiano Ronaldo scored at his sixth World Cup at 41.'}
];
function uncSeen(){var o={};Object.keys(S.flags).forEach(function(f){if(f.slice(0,2)==='u:'&&UNC[S.flags[f]])o[S.flags[f]]=f.slice(2)});return o}
function uncFor(k){var f='u:'+k;if(S.flags[f]!=null&&UNC[S.flags[f]])return S.flags[f];if(k>D.today())return null;
  var seen=uncSeen(),i=0;while(i<UNC.length&&(i in seen))i++;if(i>=UNC.length)i=Object.keys(S.flags).filter(function(x){return x.slice(0,2)==='u:'}).length%UNC.length;
  S.flags[f]=i;setTimeout(save,50);return i}
function uncCard(i,fresh){var u=UNC[i];if(!u)return '';
  return '<section class="unc'+(fresh?' unlock':'')+'" aria-label="Hall of Unc: '+esc(u.who)+'"><div class="unck"><span>Big Unc energy</span><span>Hall of Unc</span></div><div class="uncrow"><div class="uncn">'+u.n+'</div><div class="ufig"><svg data-fig="'+u.fig+'" aria-hidden="true"></svg></div></div><div class="unch">'+u.hd+'</div><i class="uncr"></i>'+
    '<p class="uncw">'+esc(u.who)+' · '+esc(u.at)+'</p><p class="unct">'+esc(u.txt)+'</p><div class="uncs"><b>If '+(u.g==='f'?'she':'he')+' can, you can</b></div><p class="uncsrc">Source: <a href="'+u.url+'" target="_blank" rel="noopener">'+esc(u.src)+'</a></p></section>'}
function uncGame(k){var fresh=S.flags['u:'+k]==null,i=uncFor(k);if(i==null)return '';return uncCard(i,fresh)+(fresh?'<p class="uncsv">Saved to your Hall of Unc. Find it in the menu.</p>':'')}
function uncSheet(){var seen=uncSeen(),ids=Object.keys(seen).map(Number).sort(function(a,b){return seen[b]<seen[a]?-1:1}),left=UNC.length-ids.length;
  openSheet('<div class="sbody uncsheet"><span class="kick">Big Unc energy</span><h2 class="disp">Hall of Unc</h2><p>Real players who kept playing long after people said they were done. A new story unlocks on each game day.</p>'+
    (ids.length?ids.map(function(i){return uncCard(i)}).join(''):'<p class="mut">Your first story unlocks on your next game day.</p>')+
    (left>0?'<p class="mut uncleft">'+left+' more '+(left===1?'story':'stories')+' to unlock.</p>':'')+'</div>','Hall of Unc');figs(panel);rag(panel)}
/* ---- RESEARCH AND STUDIES, grouped by what they found and where they show up in the plan ---- */
var RES_GROUPS=[
 ['Strength work and warm-ups cut injuries','Why every week has leg day and a short injury-proofing block.',['lauersen2014','lauersen2018','soligard2008','fifa11meta2017','hammes2015','core2022']],
 ['Hamstrings, groin and ankles','The three common soccer injuries, and the exercises that cut them.',['vandyk2019','vdhorst2015','bourne2017','haroy2019','hupperets2009']],
 ['Older legs','Why the plan is built for grown-ups: calves, getting up off the floor, and why playing is good for you.',['green2017','hagglund2013','brito2014','milanovic2018']],
 ['Strength, speed and power','Why heavy lifts and jumps make you faster on the field.',['wisloff2004','ramirez2020','sanchez2024','luo2023']],
 ['Running and conditioning','Why fitness days use intervals, small-sided games, top-speed sprints and the bike.',['helgerud2001','hoff2002','hillhaas2011','malone2017','malone2017g','broich2023']],
 ['Tendons and older joints','Why the maintenance add-ons use slow, heavy loading for Achilles, knee and heel pain.',['khan2002','beyer2015','silbernagel2007','kongsgaard2009','rathleff2015','fransen2015']],
 ['Recovery and testing','What actually helps the day after, and how the speed tests track you.',['wiewelhove2019','vanhooren2018','poehling2018']]];
function resSheet(){var n=Object.keys(REF).length;
  openSheet('<div class="sbody ressheet"><span class="kick">About</span><h2 class="disp">Research and studies</h2>'+
    '<p>Second Half is built on published sports science, not trends. Most sources are randomized trials, or reviews that pool many studies, often in soccer players. A few are smaller or come from outside journals, and they’re labeled.</p>'+
    '<p>Each exercise guide also rates its evidence, from “General training” to “Strong soccer evidence.” The rating shows how much soccer research backs it, not how important it is.</p>'+
    '<div class="msec">'+n+' sources, by what they found</div><div class="resg">'+RES_GROUPS.map(function(g){var ks=g[2].filter(function(k){return REF[k]});
      return '<details class="rg"><summary><span><b>'+g[0]+'</b><small>'+g[1]+'</small></span><span class="rgn">'+ks.length+'</span></summary><ul class="refs">'+ks.map(function(k){var r=REF[k];return '<li><a href="'+esc(r.u)+'" target="_blank" rel="noopener">'+esc(r.t)+'</a><span>'+esc(r.a)+' · '+esc(r.j)+'</span></li>'}).join('')+'</ul></details>'}).join('')+'</div>'+
    '<p class="mnote">Training guidance for healthy adults, not medical advice.</p></div>','Research and studies');rag(panel)}

/* ---- ABOUT ---- */
function heartQs(ans){return HQ.map(function(q,i){return '<div class="field hqf"><div class="fl">'+esc(q)+'</div><div class="ctl"><div class="seg" role="radiogroup" aria-label="'+esc(q)+'">'+[[0,'No'],[1,'Yes']].map(function(o){return '<button type="button" role="radio" aria-checked="'+(ans[i]===o[0])+'" data-act="hq" data-i="'+i+'" data-v="'+o[0]+'">'+o[1]+'</button>'}).join('')+'</div></div></div>'}).join('')}
var HQYES='Please check with a doctor before hard sessions, games and the all-out tests. You can still use the app. We hold back the tests until you tell us a doctor cleared\u00a0you.';
function heartSheet(){var h=S.heart&&S.heart.a?S.heart.a.slice():HQ.map(function(){return null});UI.hq=h;
  openSheet('<div class="sbody hsheet"><span class="kick">Play it safe</span><h2 class="disp">Heart check</h2><p>Hard exercise is safe for most people. These questions catch the few who should see a doctor first.</p>'+heartQs(h)+'<p class="hqyes note blue"'+(h.some(function(x){return x===1})?'':' hidden')+'>'+HQYES+'</p><div class="shacts"><button type="button" class="btn blue" data-act="heartsave"'+(h.some(function(x){return x==null})?' disabled':'')+'>Save</button></div><p class="mnote">Based on the PAR-Q+ readiness questions and the American Heart Association family history question. Your answers stay on this device.</p></div>','Heart check')}
function stopSheet(){var t=D.today(),sk=!!S.flags['sick:'+t],hd=S.heart&&S.heart.d;
  openSheet('<div class="sbody stopsheet"><span class="kick">Play it safe</span><h2 class="disp">Stop and get checked</h2>'+
    '<h3 class="abh">Stop right away</h3><ul class="stopl"><li>Chest pain, pressure or tightness</li><li>Unusual shortness of breath</li><li>A racing, pounding or skipping heartbeat</li><li>Dizziness, or feeling faint</li></ul>'+
    '<p>Sit down and tell someone. If chest pain lasts more than a few minutes, or you faint, call emergency services (911 in the US). Even if it passes, see a doctor before you train or play again.</p>'+
    '<h3 class="abh">Injury warning signs</h3><ul class="stopl"><li>Swelling within a few hours</li><li>A knee that gives way or locks</li><li>You felt or heard a pop</li><li>You can\u2019t put full weight on it</li><li>Sharp pain, or pain not better after a few days</li></ul><p>Get it checked by a physio or doctor before your next game.</p>'+
    '<h3 class="abh">Sick days</h3><p>Fever, a chest cold or aching all over means no hard training or games. Come back once you have gone a full day with no fever, and start easy.</p><div class="shacts"><button type="button" class="btn '+(sk?'ghost':'blue')+'" data-act="sick">'+(sk?'I feel better today':'Make today a sick day')+'</button></div>'+
    '<h3 class="abh">Heart check</h3><p>'+(heartHold()?'You answered yes to a heart question. Please see a doctor before hard training.':hd?'Answered '+esc(fmtDate(hd,true))+'.':'Five yes or no questions. Not answered yet.')+'</p><div class="shacts"><button type="button" class="btn ghost" data-act="heartopen">'+(hd?'Review my answers':'Answer now')+'</button></div>'+
    '<p class="mnote">Training guidance for healthy adults, not medical advice.</p></div>','Stop and get checked')}
function aboutSheet(){
  openSheet('<div class="sbody aboutsheet"><span class="kick">About</span><h2 class="disp">Why Second Half</h2>'+
    '<p>Second Half is for grown-ups who still play: league nights, pickup and futsal. You have a job, maybe kids, and one or two games a week. You want to get better and stay healthy, without being sore for days.</p>'+
    '<p>Most training plans are built for young athletes with free time. This one is built around your games. It plans strength, speed and recovery so you’re always improving and fresh on game day.</p>'+
    '<div class="uncdefbox"><h3>What’s an Unc?</h3><p><b>Unc</b> (noun): short for uncle. Slang for the older player on the field, the one everyone assumes is past it. Younger players usually mean it as a dig.</p><p>Second Half turns it into a compliment. The Hall of Unc is full of players who kept going for decades.</p><p class="uncline">If they can, you can.</p></div>'+
    '<h3 class="abh">Who made it</h3><p>Ben Popken built Second Half with Claude Code. He’s 45, plays futsal, and got tired of being sore for days after games.</p><p>Feedback is welcome: <a href="mailto:ben@bpopken.com">ben@bpopken.com</a></p>'+
    '<h3 class="abh">Want to go deeper?</h3><p>For soccer-specific drills, dribbling and ball work beyond what’s here, try <b>B42</b>. It mixes fitness workouts with ball drills, was made with experts from the German Football Association, and has a free version. Ben shared some feedback with the B42 team, and his experience with B42 and trying other fitness apps for years helped inspire Second Half. The two apps aren’t affiliated.</p>'+
    '<p class="ablinks"><a href="https://apps.apple.com/app/id1453267645" target="_blank" rel="noopener">B42 for iPhone</a> · <a href="https://play.google.com/store/apps/details?id=com.soccerFitYou.App" target="_blank" rel="noopener">B42 for Android</a></p>'+
    '<h3 class="abh">Your data</h3><p>Health answers stay on this device only: post-game check-ins, soreness and sleep answers, trouble spots, pain checks and maintenance add-ons. Your plan and training log can sync to your private Claude account so they follow you between devices. A backup file includes everything, and it stays wherever you save it.</p>'+'<p class="mnote">Training guidance for healthy adults, not medical advice. If something hurts sharply, swells, or lasts more than a few days, see a physio or doctor.</p></div>','About');rag(panel)}
/* ---- CYCLE WRAPPED: full-screen recap after each 4-week cycle ---- */
/* ---- HOW GAMES FEEL: five self-check questions, at setup and after each cycle ---- */
var FEEL=[
 ['legs','Late-game legs','In the last 10 minutes of games, how much do you have left?',['Empty','','','','Still sprinting']],
 ['bounce','Bounce-back','After a game, how long until your legs feel normal?',['4+ days','3 days','2 days','1 day','Not sore']],
 ['sleep','Sleep','How well do you sleep after games and hard training days?',['Badly','','','','Great']],
 ['fresh','Freshness','How fresh do you feel going into games?',['Flat','','','','Fresh']],
 ['first','First to the ball','How often do you win the race to loose balls?',['Rarely','','','','Almost always']]];
function feelQ(q,cur,act,extra){var named=q[3].every(function(x){return x});
  return '<div class="fq" role="radiogroup" aria-label="'+esc(q[2])+'"><div class="fql">'+esc(q[2])+'</div><div class="fqb">'+[1,2,3,4,5].map(function(v){return '<button type="button" role="radio" aria-checked="'+(cur===v)+'" data-act="'+act+'" '+extra+' data-v="'+v+'"'+(named?' class="nm"':'')+'>'+(named?esc(q[3][v-1]):v)+'</button>'}).join('')+'</div>'+(named?'':'<div class="fqe"><span>'+esc(q[3][0])+'</span><span>'+esc(q[3][4])+'</span></div>')+'</div>'}
function feelVal(n,k){var v=S.flags['q:'+n+':'+k];return typeof v==='number'&&v>=1&&v<=5?v:null}
function feelHTML(){var pts=[];for(var n=0;n<=S.cyc.length;n++)if(FEEL.some(function(q){return feelVal(n,q[0])}))pts.push(n);if(!pts.length)return '';
  var a=pts[0],z=pts[pts.length-1];
  return '<section class="sect feelh"><h2 class="disp">How games feel</h2><p class="mut">'+(pts.length>1?'Gray is '+(a?'cycle '+a:'setup')+', blue is cycle '+z+'. Right is better.':'Your answers at setup. You’ll answer again after each cycle.')+'</p><div class="fdots">'+FEEL.map(function(q){var x=feelVal(a,q[0]),y=pts.length>1?feelVal(z,q[0]):null;
    return '<div class="fdr"><span>'+esc(q[1])+'</span><div class="fdl">'+(x&&y?'<i class="fdb" style="left:'+((Math.min(x,y)-1)*25)+'%;width:'+(Math.abs(y-x)*25)+'%"></i>':'')+(x?'<b class="fd0" style="left:'+((x-1)*25)+'%"></b>':'')+(y?'<b class="fd1" style="left:'+((y-1)*25)+'%"></b>':'')+'</div></div>'}).join('')+'</div></section>'}
var WR=null;
var TROPHY={
 rocket:'<g class="ta-bob"><path class="ts" d="M50 10C60 20 62 36 60 56H40C38 36 40 20 50 10Z"/><circle class="ts" cx="50" cy="31" r="5"/><path class="ts" d="M40 42L32 56L40 55M60 42L68 56L60 55"/><path class="tb ta-flame" d="M45 61L50 72L55 61"/></g>',
 engine:'<path class="ts" d="M30 40H70V66H30ZM30 49H24V59H30M70 49H76V59H70M36 66V72M64 66V72"/><path class="ts ta-pa" d="M37 24H47V40H37Z"/><path class="ts ta-pb" d="M53 24H63V40H53Z"/><circle class="tb" cx="40" cy="53" r="3"/><circle class="tb" cx="50" cy="53" r="3"/><circle class="tb" cx="60" cy="53" r="3"/>',
 metronome:'<path class="ts" d="M36 80L43 18H57L64 80Z"/><g class="ta-swing"><path class="tb" d="M50 72L50 26"/><circle class="tb" cx="50" cy="40" r="4"/></g>',
 wall:'<path class="ts" d="M26 24H74V76H26Z"/><path class="tb ta-m1" d="M26 41H74M26 59H74"/><path class="tb ta-m2" d="M42 24V41M58 24V41M34 41V59M50 41V59M66 41V59M42 59V76M58 59V76"/>',
 comeback:'<path class="ts ta-draw" pathLength="100" d="M24 30C34 72 54 76 74 22"/><path class="tb ta-head" d="M63 22H74V33"/>',
 grinder:'<g class="ta-tap"><path class="ts" d="M38 16V48L27 57V68H73V59C73 52 65 49 55 49V16Z"/><path class="tb" d="M35 68V74M47 68V74M59 68V74M68 68V74M38 27H55"/></g>'};
function trophy(k,cls){return TROPHY[k]?'<svg class="trophy'+(cls?' '+cls:'')+'" viewBox="0 0 100 92" aria-hidden="true">'+TROPHY[k]+'</svg>':''}
function cycRing(n){return '<svg class="cring" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="44" class="cr0"/>'+[0,1,2,3].map(function(i){return '<circle cx="60" cy="60" r="44" class="cr q'+i+'" pathLength="400" stroke-dasharray="94 306" stroke-dashoffset="'+(-(i*100+3))+'" transform="rotate(-90 60 60)"/>'}).join('')+'<text x="60" y="78" text-anchor="middle" class="crn">'+n+'</text></svg>'}
function wrCycle(){var c=curCyc();if(!c)return null;var cw=Math.floor(D.diff(c.start,D.today())/7);
  if(cw>=3)return {c:c,live:true};return S.cyc.length>1?{c:S.cyc[S.cyc.length-2],live:false}:null}
function sprF(T){var b=T&&T.base,r=T&&T.re;if(!b||!r)return null;return b.d20&&r.d20?'d20':b.d10&&r.d10?'d10':null}
function testDue(){var c=curCyc();if(!c||UI.preview||D.today()<c.start)return '';var t=D.today(),cw=Math.floor(D.diff(c.start,t)/7),sl=cw<=1?'base':cw>=3?'re':null;if(!sl)return '';
  var T=(S.tests[c.n]||{})[sl]||{};if(T.d20||T.d10)return '';var wk=sl==='base'?0:3,when=null;
  for(var i=0;i<7;i++){var k=D.add(c.start,wk*7+i),d=plan(k);if(d&&d.list.some(function(it){return it.test}))when=k}
  if(when&&when>=t)return '';var done=cw>=4;
  return '<div class="note blue tnote"><div class="ic">'+icon('watch')+'</div><div><h3>'+(done?'Test before your next cycle':sl==='base'?'Speed test still to do':'Retest still to do')+'</h3><p>'+(done?'Do your 20 m sprint and shuttle now. They set the comparison for cycle '+(c.n+1)+'.':sl==='base'?'Your week 1 numbers are the starting line. Do it on any fresh day, never the day after a game.':'Your week 4 numbers show how much faster you got. Do it on any fresh day, never the day after a game.')+'</p></div><div class="acts"><button type="button" class="btn blue sm" data-act="logtest" data-v="'+sl+'">Log my test</button></div></div>'}
function wrData(c){
  var t=D.today(),end=D.add(c.start,27),ex={},days=0,dt=0,tot=0,dn=0,games=0,runs=0,proof=0,legs=[0,0,0,0],pain=0,wk=[],nchk=0;
  for(var w=0;w<4;w++){var m=D.add(c.start,w*7),ws={t:0,d:0};
    for(var i=0;i<7;i++){var k=D.add(m,i);if(k>t)break;var s=stat(k);ws.t+=s.t;ws.d+=s.d;if(s.t)dt++;if(s.d)days++;
      if(S.log[k+'|game:played']===1)games++;
      var ck=S.checks[k];if(ck){nchk++;if(legs[ck.legs]!=null)legs[ck.legs]++;if(ck.pain>=1)pain++}}
    tot+=ws.t;dn+=ws.d;wk.push(ws)}
  Object.keys(S.log).forEach(function(key){if(S.log[key]!==1)return;var k=key.split('|')[0];if(k<c.start||k>end)return;var e=key.split('|')[1]||'';if(e==='game:played')return;
    var id=(e.split(':')[1]||'').split('#')[0];if(!id)return;(ex[id]=ex[id]||{})[k]=1;
    if(['intervals','tempo','zone2','accel','shuttle','bikeeasy','biketempo','bikeint','fourx4'].indexOf(id)>=0)runs++;
    if(['nordic','copenhagen','calf','balance','slstand','hopstick'].indexOf(id)>=0)proof++});
  var skip=['warmup','cooldown','walk','mobility','foamroll','wgs','heeltoe'],top=null,tn=0;
  Object.keys(ex).forEach(function(id){var n=Object.keys(ex[id]).length;if(skip.indexOf(id)<0&&EX[id]&&n>tn){tn=n;top=id}});
  var T=S.tests[c.n]||{},b=T.base||{},r=T.re||{},sp=null;
  var sf=sprF(T);if(sf)sp={b:b[sf],r:r[sf],d:b[sf]-r[sf],sb:b.a5105,sr:r.a5105,m:sf==='d20'?20:10};
  var pct=tot?dn/tot:0,best=-1,bp=-1;wk.forEach(function(x,i){var p=x.t?x.d/x.t:0;if(x.t&&p>bp){bp=p;best=i}});
  var perfect=wk.filter(function(x){return x.t&&x.d>=x.t}).length;
  return {c:c,tot:tot,dn:dn,pct:pct,days:days,dt:dt,games:games,runs:runs,proof:proof,top:top,tn:tn,sp:sp,legs:legs,nchk:nchk,pain:pain,wk:wk,best:best,bp:bp,perfect:perfect}}
function wrType(d){var e=d.wk,early=(e[0].t+e[1].t)?(e[0].d+e[1].d)/(e[0].t+e[1].t):0,late=(e[2].t+e[3].t)?(e[2].d+e[3].d)/(e[2].t+e[3].t):0,fresh=d.nchk?d.legs[0]/d.nchk:0;
  if(d.sp&&d.sp.d>=(d.sp.m===20?0.05:0.03))return ['rocket','The rocket','Your '+d.sp.m+' m sprint dropped by '+d.sp.d.toFixed(2)+' seconds. That’s the step that wins you the loose ball.'];
  if(early<0.6&&late>=0.8)return ['comeback','The comeback','A slow start, then you finished strong. That’s the whole idea of the second half.'];
  if(d.pct>=0.9)return ['metronome','The metronome','You checked off '+Math.round(d.pct*100)+'% of your plan. Consistency beats intensity, and you proved it.'];
  if(d.runs>=6&&fresh>=0.5)return ['engine','The engine',d.runs+' runs done, and your legs felt fresh after most games. You’re the one still pressing late.'];
  if(d.proof>=8)return ['wall','The wall',d.proof+' injury-proofing sessions. Hamstrings, groin and ankles, all covered.'];
  return ['grinder','The grinder','Life got busy and you still showed up. That counts, and it adds up.']}
function wrSuggest(d){var n=d.nchk,heavy=n?(d.legs[2]+d.legs[3])/n:0,fresh=n?d.legs[0]/n:0,c=d.c,gentle=S.profile.spots.indexOf('knees')>=0||S.profile.age==='50';
  var legs=heavy>=0.4?'heavy':fresh>=0.6?'fresh':'mixed',pain=d.pain?'yes':'no',I=pain==='yes'||legs==='heavy'?-1:legs==='fresh'&&d.pct>=0.8?1:0;
  var sore=I===1?'barely':I===-1&&pain==='no'&&legs!=='heavy'?'wrecked':'normal',f,why;
  if(I===-1){f='recovery';why=d.pain?'You logged pain after a game. More bounce-back time first, then build again.':'Your legs felt heavy after a lot of games. More recovery now means more speed later.'}
  else if(d.sp&&d.sp.d<0.02&&!gentle&&c.focus!=='plyo'){f='plyo';why='Your sprint time held steady. Jump training builds the first-step pop that moves it.'}
  else if(d.sp&&d.sp.d<0.02){f='strength';why='Your sprint time held steady. Stronger legs push harder off the ground.'}
  else if(d.runs<4){f='engine';why='Only '+d.runs+' runs this cycle. More engine means fresher legs late in games.'}
  else if(c.focus&&FOCUS[c.focus]){f=c.focus;why='It’s working. Stay the course for one more cycle.'}
  else{f='strength';why='Stronger legs carry everything else: speed, jumps and fewer injuries.'}
  if(d.pct<0.4){I=Math.min(I,0);if(sore==='barely')sore='normal'}
  if(d.pain&&!(S.ank&&S.ank.on))why+=' Rolled an ankle? Turn on the ankle add-on in Settings.';
  return {I:I,cc:{legs:legs,sore:sore,pain:pain,focus:f,light:'none'},why:why}}
function wrRate(n){var v=S.flags['rate:'+n];return typeof v==='number'&&v>=1&&v<=10?v:null}
/* Player rating, 7 labeled steps against your own league (Dec 2026). Old 1-10 ratings stay in rate:N. */
var LADR=[[7,'One of the best','Teams plan around you'],[6,'Well above most',''],[5,'A bit above most',''],[4,'About average','For the league you play in'],[3,'A bit below most',''],[2,'Well below most',''],[1,'Just starting out','Or coming back after years off']];
var LCHG=[[3,'Much better'],[2,'Better'],[1,'A little better'],[0,'About the same'],[-1,'A little worse'],[-2,'Worse'],[-3,'Much worse']];
function sgn(v){return v>0?'+'+v:v<0?'\u2212'+(-v):'0'}
function wrLR(n){var v=S.flags['lr:'+n];return typeof v==='number'&&v>=1&&v<=7&&v===Math.round(v)?v:null}
function wrChg(n){var v=S.flags['chg:'+n];return typeof v==='number'&&v>=-3&&v<=3&&v===Math.round(v)?v:null}
function ladHTML(list,cur,attrs,label){var ch=list===LCHG;return '<div class="lad" role="radiogroup" aria-label="'+label+'">'+list.map(function(r){return '<button type="button" role="radio" aria-checked="'+(cur===r[0])+'"'+(r[0]===(ch?0:4)?' class="mid"':'')+' '+attrs+' data-v="'+r[0]+'"><b>'+(ch?sgn(r[0]):r[0])+'</b><span>'+esc(r[1])+(r[2]?'<small>'+esc(r[2])+'</small>':'')+'</span></button>'}).join('')+'</div>'}
function wrOpen(){var w=wrCycle();if(!w)return;var d=wrData(w.c);WR={d:d,live:w.live&&!S.cyc.some(function(x){return x.n===w.c.n+1}),i:0,type:wrType(d),sg:wrSuggest(d)};S.flags['ut:'+w.c.n]=WR.type[0];
  var el=$('#wrapd');if(!el){el=document.createElement('div');el.id='wrapd';el.className='wrapd';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','Your cycle recap');document.body.appendChild(el)}
  el.hidden=false;document.body.style.overflow='hidden';wrGo(0);try{if(SFX_ON)sfx('finish')}catch(e){}}
function wrClose(){var el=$('#wrapd');if(el){el.hidden=true;el.innerHTML=''}document.body.style.overflow='';if(WR)S.flags['wr:'+WR.d.c.n]=1;save();WR=null}
function wrSlides(){var d=WR.d,c=d.c,n=c.n,sl=[],low=d.pct<0.4,fmt=function(k){var x=D.parse(k);return x.toLocaleDateString('en-US',{month:'short',day:'numeric'})};
  sl.push(['b','<div class="wrconf" aria-hidden="true">'+'<i></i>'.repeat(14)+'</div>'+cycRing(n)+'<span class="wrk">'+(low?'Every cycle counts':'Cycle '+n+' · '+fmt(c.start)+' to '+fmt(D.add(c.start,27)))+'</span><div class="wrbig wrt">Cycle '+n+'<br>complete</div><p>Four weeks: Baseline, Build, Peak and Deload. Here’s what you did with them.</p><span class="wrtap">Tap to see your recap</span>']);
  sl.push(['k','<span class="wrk">You showed up</span><div class="wrnum">'+d.dn+'<small> / '+d.tot+'</small></div><div class="wrsub">exercises checked off</div><div class="wrbar"><i style="width:'+Math.round(d.pct*100)+'%"></i></div>'+
    '<div class="wrpair"><div><b>'+d.games+'</b><span>Games played</span></div><div><b>'+d.days+'</b><span>Training days</span></div><div><b>'+(d.perfect||d.runs)+'</b><span>'+(d.perfect?'Perfect weeks':'Runs')+'</span></div></div>'+
    (d.best>=0&&d.bp>0?'<p>Your best week: '+esc(D.PHASE[d.best].n)+', '+Math.round(d.bp*100)+'% done.</p>':'')]);
  if(d.top){var ev=EVD[d.top],fact=ev&&ev.t?ev.t.split('. ')[0].replace(/\.$/,'')+'.':'';
    sl.push(['w','<span class="wrk">Your most played move</span><div class="wrbig wrmove">'+esc(EX[d.top].n)+'</div><div class="wrsub blue">× '+d.tn+' sessions</div>'+(fact?'<p>'+esc(fact)+'</p>':'')+'<div class="wrrow"><span>Injury-proofing sessions</span><b>'+d.proof+'</b></div>'])}
  if(d.sp){var cm=Math.round(d.sp.d*(d.sp.m/d.sp.r)*100/10)*10;
    sl.push(['b','<span class="wrk">Week 1 vs week 4</span><div class="wrbig">'+(d.sp.d>0.005?'You got<br>faster':'Holding<br>steady')+'</div><div class="wrgrid"><span>'+d.sp.m+' m sprint</span><b>'+d.sp.b.toFixed(2)+' → '+d.sp.r.toFixed(2)+' s</b>'+(d.sp.sb&&d.sp.sr?'<span>5-10-5 shuttle</span><b>'+d.sp.sb.toFixed(2)+' → '+d.sp.sr.toFixed(2)+' s</b>':'')+'</div>'+
      (d.sp.d>0.005&&cm>=10?'<p>At your speed, that’s about '+cm+' cm of ground over '+d.sp.m+' meters. That’s the difference on a loose ball.</p>':'<p>Speed comes slower than strength. Keep stacking cycles.</p>')])}
  else sl.push(['b','<span class="wrk">Week 1 vs week 4</span><div class="wrbig">Log your<br>retest</div><p>Your week 4 speed test isn’t logged yet. Do it now: it shows how much faster you got, and sets the comparison for your next cycle.</p>'+(WR.live?'<button type="button" class="wrbtn" data-act="wrtest">Log it now</button>':'')]);
  var n2=d.nchk;sl.push(['k',trophy(WR.type[0],'big')+'<span class="wrk">Your Unc type</span><div class="wrbig blue2">'+WR.type[1].replace(' ','<br>')+'</div><p>'+esc(WR.type[2])+'</p>'+(n2?'<div class="wrlegs"><span>Legs after games</span><div>'+[0,1,2,3].map(function(i){return d.legs[i]?'<i class="l'+i+'" style="flex:'+d.legs[i]+'"></i>':''}).join('')+'</div><small>'+[['Fresh',d.legs[0]],['Normal',d.legs[1]],['Heavy or sore',d.legs[2]+d.legs[3]]].filter(function(x){return x[1]}).map(function(x){return x[0]+' '+x[1]}).join(' · ')+'</small></div>':'')]);
  var chg=wrChg(n),prev=wrLR(n-1),now=wrLR(n),PL=function(v){return LADR[7-v][1].toLowerCase()};
  sl.push(['w','<span class="wrk">After cycle '+n+'</span><div class="wrbig wrsm2">How have<br>you changed<br>as a player?</div><p>Compared with 4 weeks ago. Think about how your recent games went.</p>'+ladHTML(LCHG,chg,'data-act="wrchg"','Change since the start of the cycle')+
    (chg!==null?'<button type="button" class="wrbtn" data-act="wrnext">Next</button>':'<p class="wrsm">Tap one to continue.</p>'),'rate']);
  sl.push(['w','<span class="wrk">Be honest</span><div class="wrbig wrsm2">Rate yourself<br>as a player</div><p>Compare yourself with the players in your league, not the pros.</p>'+ladHTML(LADR,now,'data-act="wrrate"','Your rating compared with your league')+
    (now?'<p class="wrsm">'+(prev?(now>prev?'Up from '+PL(prev)+(n>1?' after cycle '+(n-1):' when you started')+'. You can feel it.':now===prev?'Same as last time. Gains often show up in games before they show up here.':'Down from '+PL(prev)+'. Rough stretch? The next cycle adjusts.'):'Saved. You\u2019ll rate yourself again after every cycle.')+'</p><button type="button" class="wrbtn" data-act="wrnext">Next</button>':'<p class="wrsm">Tap one to continue.</p>'),'rate']);
  var fp=n-1,all=FEEL.every(function(q){return feelVal(n,q[0])});
  sl.push(['w','<span class="wrk">Your last few games</span><div class="wrbig wrsm2">How do games<br>feel now?</div>'+FEEL.map(function(q){var pv=feelVal(fp,q[0]),nv=feelVal(n,q[0]);return feelQ(q,nv,'wrq','data-k="'+q[0]+'"')+(pv&&nv?'<div class="fqd">'+esc(q[1])+': '+pv+' \u2192 '+nv+'</div>':'')}).join('')+(all?'<button type="button" class="wrbtn" data-act="wrnext">Next</button>':'<p class="wrsm">Answer all five to continue.</p>'),'rate']);
  var sg=WR.sg,L={1:'Ramp it up',0:'Hold and sharpen','-1':'Dial it back'}[sg.I];
  sl.push(['b','<span class="wrk">'+(WR.live?'Your next cycle':'What came next')+'</span><div class="wrbig wrmid">'+L+'<br>Focus: '+esc(FOCUS[sg.cc.focus][0].toLowerCase())+'</div><p>'+esc(sg.why)+'</p>'+
    (WR.live?'<button type="button" class="wrbtn" data-act="wrbuild">Build cycle '+(n+1)+'</button><button type="button" class="wrlink" data-act="wrdials">Change the dials first</button>':'<button type="button" class="wrbtn" data-act="wrclose">Done</button>'),'end']);
  return sl}
function wrGo(i){var el=$('#wrapd'),sl=wrSlides();WR.i=Math.max(0,Math.min(sl.length-1,i));var s=sl[WR.i];
  el.className='wrapd wr'+s[0];el.innerHTML='<div class="wrin"><div class="wrdots">'+sl.map(function(x,j){return '<span'+(j<=WR.i?' class="on"':'')+'></span>'}).join('')+'</div><button type="button" class="wrx" data-act="wrclose" aria-label="Close recap">'+IC.x+'</button><div class="wrs'+(s[2]?' '+s[2]:'')+'" data-act="'+(s[2]?'':'wrnext')+'">'+s[1]+'</div>'+(WR.i>0?'<button type="button" class="wrback" data-act="wrprev">Back</button>':'')+'</div>';
  if(WR.i===0)burst(window.innerWidth/2,window.innerHeight/3);rag(el)}
// Refuel reminder on the Workout complete screen (only on refuel days, until it is logged).
function celFuel(k){var d=plan(k);if(!d||!fuelDay(d,k)||k!==D.today())return '';var F=S.fuel[k]||{},P=FUEL[F.p];if(F.done)return '';
  return '<div class="crf"><span class="kick">Refuel within about an hour</span><b>'+(P?esc(P.n):'Pick your recovery meal')+'</b><p>'+(P?'Log it in your food app first, then sit down\u00a0for\u00a0it.':'Aim for 30 to 40 g of protein. Pick a meal on Today and log it in your\u00a0food\u00a0app.')+'</p>'+
    '<div class="crfb">'+(P?'<button type="button" class="y" data-act="celfuel" data-d="'+k+'">Refueled</button><button type="button" data-act="celfuelx">Later</button>':'<button type="button" class="y" data-act="celfuelpick" data-d="'+k+'">Pick my meal</button><button type="button" data-act="celfuelx">Later</button>')+'</div></div>'}
function finBox(k,day){var x=stat(k),left=x.t-x.d-x.s;if(!(x.d>0&&left>0&&k<=D.today()&&day.role!=='G'))return '';
  return '<div class="finbox"><button type="button" class="btn blue" data-act="finsheet" data-d="'+k+'">Finish workout</button><p>'+left+' not done yet. You choose what happens\u00a0to\u00a0'+(left===1?'it':'them')+'.</p></div>'}
function finSheet(k){var d=plan(k);if(!d)return;var x=stat(k),L=d.list.filter(function(it){return !S.log[it.key]});if(!L.length)return;UI.fin={k:k,v:{}};L.forEach(function(it){UI.fin.v[it.key]=2});
  openSheet('<div class="sbody finsh"><span class="kick">'+x.d+' of '+x.t+' done</span><h2 class="disp">Finish workout?</h2><p>'+(L.length===1?'This one is not checked. Did you do\u00a0it?':'These '+L.length+' are not checked. Did you do\u00a0them?')+'</p>'+
    '<div class="finl">'+L.map(function(it){var e=EX[it.ex]||{};return '<div class="finr"><div><b>'+esc(it.nm||e.n||'')+'</b><span>'+esc(it.dose||'')+'</span></div><div class="finseg" role="radiogroup" aria-label="'+esc(it.nm||e.n||'')+'"><button type="button" role="radio" aria-checked="false" data-act="finv" data-k="'+esc(it.key)+'" data-v="1">Did it</button><button type="button" role="radio" aria-checked="true" data-act="finv" data-k="'+esc(it.key)+'" data-v="2">Skipped</button></div></div>'}).join('')+'</div>'+
    '<p class="hint">Skipped exercises stay skipped. Change them any time from\u00a0the\u00a0day.</p><div class="shacts"><button type="button" class="btn blue" data-act="fingo" data-d="'+k+'">'+finLabel()+'</button><button type="button" class="btn ghost" data-act="close">Keep going</button></div></div>','Finish workout')}
function finLabel(){var F=UI.fin,x=stat(F.k),n=x.d;Object.keys(F.v).forEach(function(q){if(F.v[q]===1)n++});return n>=x.t?'Finish, all '+x.t+' done':'Finish with '+n+' of '+x.t}
function hypeLocked(k,dd,why){var nm=dd>=3?'Tactic':dd===2?'Your game plan':'Pre-game checklist';
  return '<section class="hype locked"><div class="hblur" aria-hidden="true"><span class="kick">'+dd+' days out · '+nm+'</span><i></i><i></i><i class="s"></i></div>'+
    '<div class="hlk"><span class="hlki">'+IC.lock+'</span><b>'+(why==='soon'?'Unlocks '+D.DOWL[D.dow(k)]:'Missed')+'</b><span>'+(why==='soon'?'Open the app that day to reveal it':'Cards unlock only on their own day')+'</span></div></section>'}
function hypeCard(k,g,dd){
  var first=!S.flags['h'+k]&&k===D.today(),cls='hype'+(first?' unlock':''),h='';
  if(first){S.flags['h'+k]=1;setTimeout(save,50)}
  if(dd>=3){var L=TACT[S.profile.mode],ix=Math.abs(D.diff('2026-01-05',k))%L.length;
    h='<section class="'+cls+' pk"><span class="kick">'+icon('play')+' '+dd+' days out · Tactic</span><p class="hq">'+esc(L[ix])+'</p><span class="cpeek" role="img" aria-label="A new card unlocks every day until kickoff">'+IC.lock+'</span></section>'}
  else if(dd===2){var pick=S.gp[g];
    h='<section class="'+cls+'"><span class="kick">'+icon('bolt')+' 2 days out · Your game plan</span><p class="hq">Pick one thing to own on '+D.DOWL[D.dow(g)]+'.</p><div class="seg gp" role="radiogroup" aria-label="Game plan">'+GPLAN.map(function(p,i){return '<button type="button" role="radio" aria-checked="'+(pick===i)+'" data-act="gp" data-g="'+g+'" data-v="'+i+'">'+esc(p)+'</button>'}).join('')+'</div></section>'}
  else if(dd===1){var m=S.gc[g]||0,n=0;GCHK.forEach(function(_,i){if(m&1<<i)n++});
    h='<section class="'+cls+'"><span class="kick">'+icon('check')+' Tomorrow · Pre-game checklist</span><p class="hq">'+(n===GCHK.length?'All set. Sleep well.':n+' of '+GCHK.length+' done.')+'</p><ul class="gck">'+GCHK.map(function(c,i){var on=!!(m&1<<i);return '<li><button type="button" data-act="gc" data-g="'+g+'" data-v="'+i+'" aria-pressed="'+on+'"><i>'+IC.check+'</i>'+esc(c)+'</button></li>'}).join('')+'</ul></section>'}
  else{var wkDone=0,from=D.add(k,-6);for(var i=0;i<6;i++){var x=stat(D.add(from,i));if(x.t&&x.d>=x.t)wkDone++}
    var gp=S.gp[g],gc=S.gc[D.add(g,0)]||0,gcn=0;GCHK.forEach(function(_,i){if(gc&1<<i)gcn++});
    var lg=lastGameBefore(k,7),ci=lg&&S.checks[lg]?['Fresh','Good','Heavy','Sore'][S.checks[lg].legs]:'Ready';
    h='<section class="'+cls+' sheet2"><span class="kick">'+icon('net')+' Matchday · Team sheet</span><div class="ts"><div><b>'+wkDone+'</b>full days this week</div><div><b>'+(gp!=null?esc(GPLAN[gp]):'Play your game')+'</b>game plan</div><div><b>'+gcn+'/'+GCHK.length+'</b>checklist</div><div><b>'+ci+'</b>legs</div></div></section>'}
  if(first)h=h.replace(/<\/section>$/,'<span class="hlock" aria-hidden="true"><span class="hlki">'+IC.lock+'</span></span><span class="hburst" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></span></section>');
  return h;
}
function restToday(day,k,t){
  var h='',c=day.cyc;
  // notices
  var cur=curCyc(),cw=Math.floor(D.diff(cur.start,t)/7);
  if(k===t){var td=testDue();if(td)h+=td;h+=mxMorning(t)+ankNudge(t)}
  if(k===t&&cw>=3&&(cw>=4||D.dow(t)>=5))h+='<div class="note blue"><div class="ic">'+(cur.n+1)+'</div><div><h3>'+(cw>=4?'Cycle '+cur.n+' is done':'Cycle '+cur.n+' wraps up this week')+'</h3><p>A 1-minute check-in sets the dials for cycle '+(cur.n+1)+': harder, the same, or easier, plus a focus.</p></div><div class="acts"><button type="button" class="btn blue sm" data-act="wrap">See your recap</button><button type="button" class="btn ghost sm" data-act="cycle">Skip to the check-in</button></div></div>';
  var r=day.rd,ex='',exh='';
  if(r&&r.g&&!S.checks[r.g]&&k===t&&D.diff(r.g,k)<=2&&r.g>=(S.flags.since||''))h+=checkinCard(r.g);
  else if(r&&r.g&&S.checks[r.g]){
    var lv=r.raw,cls=['blue','amber','red'][lv],ttl=['Green light','Heavy legs: trimmed','Body says rest: reset day'][lv];
    var msg=r.over?'You overrode the check-in, so the full plan is back.':['Your check-in looked good. Train as planned.','One fewer set on everything and no jumps or sprints until the next game.','Hard sessions are replaced with a reset until the next game. If pain is sharp, causes swelling or lasts more than a few days, see a physio or doctor.'][lv];
    exh=exh||(r.over?'Full plan restored':ttl);ex+='<div class="note '+(r.over?'blue':cls)+'"><div class="ic">'+(r.over?'↺':['✓','−','!'][lv])+'</div><div><h3>'+(r.over?'Full plan restored':ttl)+'</h3><p>'+esc(msg)+'</p></div>'+
      (lv>0?'<div class="acts">'+(r.over?'<button type="button" class="btn ghost sm" data-act="unover" data-g="'+r.g+'">Use the adapted plan</button>':'<button type="button" class="btn ghost sm" data-act="over" data-g="'+r.g+'">I feel fine, restore it</button>')+'</div>':'')+'</div>';
  }
  if(day.fgr){exh=exh||'Recalculated after your gym day';ex+=fgNote(day)}
  if(day.adj&&(day.adj.note||day.adj.head)){var A=day.adj;
    exh=exh||(A.off?'Original plan':(A.head||'Adjusted for your week'));ex+='<div class="note '+(A.off?'':'blue')+'"><div class="ic">'+(A.off?'\u21ba':'\u2713')+'</div><div><h3>'+esc(A.off?'Original plan':(A.head||'Adjusted for your week'))+'</h3><p>'+esc(A.off?'You switched back to the original plan for this day.':A.note)+'</p></div><div class="acts"><button type="button" class="btn ghost sm" data-act="'+(A.off?'adjon':'adjoff')+'" data-d="'+k+'">'+(A.off?'Use the adjusted plan':'Use the original plan')+'</button></div></div>'}
  if(k===t){var wm=weekMoves(D.monday(t)).filter(function(m){var v=S.moves[m];return v.kind==='drop'?D.diff(m.slice(0,10),t)<=2:v.to>=t});
    if(wm.length){exh=exh||'Your week was reshuffled';ex+='<div class="note blue"><div class="ic">\u21c4</div><div><h3>Your week was reshuffled</h3>'+wm.map(function(m){var v=S.moves[m],f=m.slice(0,10),sid=m.slice(11),nm=sid==='H'?'Leg day':sid==='E'?D.engineTitle(S.profile.mode):'Upper body';
      return '<p>'+esc(nm)+' from '+D.DOWL[D.dow(f)]+(v.kind==='move'?' moved to '+(v.to===t?'today':D.DOWL[D.dow(v.to)])+(v.trim?', with sprints and jumps trimmed':'')+'.':v.kind==='fold'?': key lifts moved to '+(v.to===t?'today':D.DOWL[D.dow(v.to)])+'.':' dropped. No safe day left before the next game.')+
        (v.kind!=='drop'?' <button type="button" class="link xs" style="min-height:32px" data-act="mvdrop" data-m="'+m+'">Drop it instead</button>':'')+'</p>'}).join('')+'</div></div>'}}
  var moreH='';if(ex)moreH='<details class="more"'+(UI.moreK===k?' open':'')+'><summary data-act="more" data-d="'+k+'"><span class="dot"></span>'+esc(exh)+'<span class="sm mut">Why</span></summary>'+ex+'</details>';
  var sh=day.sessions.map(function(s){return sessHTML(s,day)}).join(''),ns=day.list.length,mins=day.sessions.reduce(function(a,x){return a+(x.mins||0)},0);
  if(ns&&day.role!=='G'&&day.role!=='X'){var apd=day.sessions.some(function(x){return x.app});
    h+='<details class="exfold"'+(UI.exo===k?' open':'')+'><summary data-act="exfold" data-d="'+k+'"><span>'+(apd?'See today\u2019s list':'See the '+ns+' '+(ns===1?'exercise':'exercises'))+'</span>'+(mins?'<span class="mut">'+mins+' min</span>':'')+'<span class="chev" aria-hidden="true">'+IC.right+'</span></summary>'+sh+finBox(k,day)+'</details>'}
  else h+=sh;
  h+=moreH; // notes about changes to the day sit under the exercise list
  if(day.role==='X')h+='<p class="lead" style="margin-top:-12px">The walk is optional and does not count against you.</p>';
  var tm=D.add(k,1),nd=plan(tm);
  if(nd){var unl=k===t?'Tomorrow':fmtDate(tm,true);h+='<button type="button" class="upnext" data-act="day" data-v="'+tm+'" aria-label="'+esc(unl+': '+nd.title+'. Open that day')+'"><span class="unt"><span class="mut">'+esc(unl)+'</span><b class="disp">'+esc(nd.title)+'</b></span><span class="chev" aria-hidden="true">'+IC.right+'</span></button>'}
  h+=gwRow(k,t);
  if(day.notes&&day.notes.length&&D.dow(k)===0)h+='<div class="wknotes">'+day.notes.map(function(n){return '<p>'+rich(n)+'</p>'}).join('')+'</div>';
  return h;
}

/* ---- LATE-GAME LEGS ---- */
var GLW=['','Gone','Heavy','OK','Good','Strong'];
function pendingLegs(t){for(var i=1;i<=2;i++){var g=D.add(t,-i);if(S.log[g+'|game:played']===1&&!S.gl[g]&&!S.flags['gls'+g])return g}return null}
function legsCard(g){
  if(S.log[g+'|game:played']!==1)return '';var v=S.gl[g],tr=legsTrend();
  return '<section class="legs'+(v?' rated':'')+'" aria-label="Late-game legs"><span class="tk">'+(g===D.today()?'After the game':esc(fmtDate(g,true))+' · '+(gameType(g)==='league'?'league':'pickup')+' game')+'</span>'+
    '<h2>How were your legs late in the second half?</h2><div class="lscale" role="radiogroup" aria-label="Late-game legs, 1 to 5">'+[1,2,3,4,5].map(function(n){return '<button type="button" role="radio" aria-checked="'+(v===n)+'" data-act="legs" data-d="'+g+'" data-v="'+n+'"><b>'+n+'</b><span>'+GLW[n]+'</span></button>'}).join('')+'</div>'+
    (v&&tr.n>=2?'<p class="ltr">'+esc(tr.txt)+'</p>':v?'<p class="ltr">Saved. Rate every game and this becomes your proof the training works.</p>':'<p class="ltr mut">1 = nothing left, 5 = still strong at the end.</p>')+
    (!v&&g!==D.today()?'<button type="button" class="link xs" data-act="legskip" data-d="'+g+'">Skip</button>':'')+'</section>';
}
function legsTrend(){var K=Object.keys(S.gl).sort(),V=K.map(function(k){return S.gl[k]});if(!V.length)return {n:0,txt:''};
  var a=V.slice(0,Math.min(3,V.length)),z=V.slice(-Math.min(3,V.length)),av=function(L){return L.reduce(function(x,y){return x+y},0)/L.length},fa=av(a),fz=av(z);
  return {n:V.length,K:K,V:V,first:fa,last:fz,txt:V.length<4?'Late-game legs so far: '+V.join(', ')+'.':(fz>fa+0.25?'Late-game legs up from '+fa.toFixed(1)+' to '+fz.toFixed(1)+' since you started.':fz<fa-0.25?'Late-game legs dipped from '+fa.toFixed(1)+' to '+fz.toFixed(1)+'. Check sleep and recovery days.':'Late-game legs holding steady around '+fz.toFixed(1)+'.')}}
function legsHTML(){var tr=legsTrend();
  var body=tr.n?'<div class="lbars" role="img" aria-label="Late-game legs by game, 1 to 5">'+tr.K.slice(-12).map(function(k,i){var v=S.gl[k];return '<div class="lb"><i style="height:'+(v*20)+'%"></i><span>'+esc(fmtDate(k).replace(/^\w+,? /,''))+'</span></div>'}).join('')+'</div><p class="mut" style="margin-top:8px">'+esc(tr.txt)+'</p>':'<p class="mut" style="margin-top:8px">After each game, rate how your legs felt late in the second half. This is where the training shows up.</p>';
  return '<section class="sect"><h2 class="disp">Late-game legs</h2>'+body+'</section>'}

/* ---- CYCLE RECAP: then vs now ---- */
function recapData(c){
  var end=D.add(c.start,27),t=D.today(),last=end<t?end:t,games=0,dn=0,tot=0;
  for(var k=c.start;k<=last;k=D.add(k,1)){if(S.log[k+'|game:played']===1)games++;var st=stat(k);dn+=st.d;tot+=st.t}
  var lifts=Object.keys(S.wt).filter(function(e){return WT[e]&&EX[e]}).map(function(e){var H=S.wt[e].filter(function(x){return x.d>=c.start&&x.d<=end});if(!H.length)return null;return {n:EX[e].n.replace(/ \(.*\)/,''),a:wConv(H[0].w,H[0].u),z:wConv(H[H.length-1].w,H[H.length-1].u)}}).filter(Boolean);
  var T=S.tests[c.n]||{},b=T.base||{},r=T.re||{};
  var gl=Object.keys(S.gl).filter(function(k){return k>=c.start&&k<=end}).sort().map(function(k){return S.gl[k]});
  return {c:c,games:games,dn:dn,tot:tot,lifts:lifts,d10:[b.d10,r.d10],d20:[b.d20,r.d20],a5:[b.a5105,r.a5105],gl:gl,end:end,done:t>end};
}
function recapBanner(t){var c=curCyc(),prev=S.cyc.length>1?S.cyc[S.cyc.length-2]:null,dd=D.diff(c.start,t);
  var cy=dd>=25?c:(prev&&dd<7?prev:null);if(!cy||S.flags['rc'+cy.n])return '';
  return '<button type="button" class="recapb" data-act="recap" data-v="'+cy.n+'"><span class="tk">Cycle '+cy.n+' recap</span><b>Your second half, so far</b><span>Then vs now: lifts, speed, games and late-game legs.</span><span class="chev" aria-hidden="true">'+IC.right+'</span></button>'}
function recapRows(R){
  var rows=[];R.lifts.slice(0,4).forEach(function(l){rows.push([l.n,wFmt(l.a)+' → '+wFmt(l.z),l.z>l.a])});
  if(R.d20[0])rows.push(['20 m sprint',R.d20[0].toFixed(2)+' s'+(R.d20[1]?' → '+R.d20[1].toFixed(2)+' s':' → retest in week 4'),R.d20[1]&&R.d20[1]<R.d20[0]]);
  if(R.d10[0])rows.push(['10 m sprint',R.d10[0].toFixed(2)+' s'+(R.d10[1]?' → '+R.d10[1].toFixed(2)+' s':' → retest in week 4'),R.d10[1]&&R.d10[1]<R.d10[0]]);
  if(R.a5[0])rows.push(['5-10-5 shuttle',R.a5[0].toFixed(2)+' s'+(R.a5[1]?' → '+R.a5[1].toFixed(2)+' s':' → retest in week 4'),R.a5[1]&&R.a5[1]<R.a5[0]]);
  rows.push(['Games played',String(R.games),R.games>0]);
  rows.push(['Exercises done',String(R.dn),R.dn>0]);
  var SR=Object.keys(S.srt).filter(function(k){return k>=R.c.start&&k<=R.end}).sort().map(function(k){return S.srt[k]});if(SR.length)rows.push(['Sit-to-rise',SR.length>1?SR[0]+' → '+SR[SR.length-1]+' of 10':SR[0]+' of 10',SR.length>1&&SR[SR.length-1]>SR[0]]);
  if(R.gl.length)rows.push(['Late-game legs',R.gl.length>1?R.gl[0]+' → '+R.gl[R.gl.length-1]+' of 5':R.gl[0]+' of 5',R.gl.length>1&&R.gl[R.gl.length-1]>R.gl[0]]);
  return rows}
function openRecap(n){
  var c=null;S.cyc.forEach(function(x){if(String(x.n)===String(n))c=x});if(!c)return;var R=recapData(c),rows=recapRows(R);
  S.flags['rc'+c.n]=1;save();
  openSheet('<div class="recap"><div class="rh"><span class="tk">Cycle '+c.n+(R.done?'':' · so far')+'</span><h2 class="disp">Your<br>second half.</h2><p>'+esc(fmtDate(c.start,true))+' to '+esc(fmtDate(R.end,true))+'</p></div>'+
    '<dl class="rrows">'+rows.map(function(r,i){return '<div style="--i:'+i+'"><dt>'+esc(r[0])+'</dt><dd'+(r[2]?' class="up"':'')+'>'+esc(r[1])+'</dd></div>'}).join('')+'</dl>'+
    (OWNER?'<p class="rnote">Body weight lives in Apple Health. Say "Second Half check-in" in the Claude iPhone app to add it.</p>':'')+
    '<div class="shacts"><button type="button" class="btn blue" data-act="recapshare" data-v="'+c.n+'">Share card</button></div><div id="rimg"></div></div>','Cycle recap');
  var y=scrollY;render();scrollTo(0,y);
}
function recapCard(n){
  var c=null;S.cyc.forEach(function(x){if(String(x.n)===String(n))c=x});if(!c)return;var R=recapData(c),rows=recapRows(R);
  var W=1080,H=1350,cv=document.createElement('canvas');cv.width=W;cv.height=H;var g=cv.getContext('2d');
  g.fillStyle='#2448ff';g.fillRect(0,0,W,H);
  g.fillStyle='rgba(255,255,255,.75)';g.font='700 34px Inter, system-ui, sans-serif';g.fillText(('SECOND HALF · CYCLE '+c.n).split('').join(String.fromCharCode(8202)),80,120);
  g.fillStyle='#fff';g.font='italic 900 150px "Barlow Condensed", Impact, sans-serif';g.fillText('YOUR',80,290);g.fillText('SECOND HALF.',80,430);
  var y=560;rows.slice(0,7).forEach(function(r){g.fillStyle='rgba(255,255,255,.7)';g.font='600 38px Inter, system-ui, sans-serif';g.fillText(r[0],80,y);g.fillStyle='#fff';g.font='italic 900 64px "Barlow Condensed", Impact, sans-serif';var tw=g.measureText(r[1]).width;g.fillText(r[1],W-80-tw,y+6);g.fillStyle='rgba(255,255,255,.2)';g.fillRect(80,y+34,W-160,2);y+=104});
  g.fillStyle='rgba(255,255,255,.8)';g.font='600 34px Inter, system-ui, sans-serif';g.fillText('Soccer and futsal training for grown-ups.',80,H-90);
  cv.toBlob(function(b){if(!b)return;var f=null;try{f=new File([b],'second-half-cycle-'+c.n+'.png',{type:'image/png'})}catch(e){}
    var show=function(){var u=URL.createObjectURL(b),box=$('#rimg');if(box){box.innerHTML='<p class="mut" style="margin:14px 0 8px">Press and hold the image to save or share it.</p><img alt="Cycle recap card" src="'+u+'" style="width:100%;border-radius:14px">'}};
    show();if(f&&navigator.canShare&&navigator.canShare({files:[f]})){navigator.share({files:[f],title:'My Second Half'}).catch(function(){})}},'image/png');
}

/* ---- REFUEL: plan the post-workout meal ---- */
// Refuel is for game days and harder workout days only (Ben, Dec 11 2026): a game, leg day or a running
// session (including game-pace intervals in a week with no games). Not on upper body, primer, skill, recovery, rest or reset days, or easy and tempo runs.
// A day the user adjusted with a load of their own follows that load (3 or more counts as hard).
function fuelDay(day,k){if(!day)return false;if(day.role==='G')return true;
  var a=day.adj&&!day.adj.off?day.adj:null;if(a&&a.load!=null)return a.load>=3;
  return day.sessions.some(function(s){return ['H','E','Q','mH','mE'].indexOf(s.id)>=0&&!s.missed&&s.items.length})}
function fuelCard(day,k,st){
  if(!fuelDay(day,k))return '';var F=S.fuel[k]||{},P=FUEL[F.p],g=day.role==='G',played=S.log[k+'|game:played']===1;
  var after=g?played:(st.t&&st.d>0&&st.d+st.s>=st.t);
  var carbs=g?'Add a second fist of carbs after a game.':day.role==='H'||day.role==='E'||day.role==='Q'?'Hard day: include a fist of carbs.':'Lighter day: keep carbs to a small portion.';
  if(F.done)return '<div class="fuel done"><span class="fi" aria-hidden="true">'+IC.check+'</span><div><b>Refueled'+(P?': <span>'+esc(P.n)+'</span>':'')+'</b></div><button type="button" class="link xs" data-act="fuelundo" data-d="'+k+'">Undo</button></div>';
  if(after||UI.fuelOpen===k){
    return '<section class="fuel'+(after?' now':'')+'" aria-label="Refuel"><div class="fh"><span class="tk">'+(after?'Refuel now':'Plan your refuel')+'</span><h2>'+(after?(P?esc(P.n):'Pick your recovery meal'):'What will you eat after?')+'</h2>'+
      '<p>'+(after?(P?esc(P.d)+' ':'')+'Aim for 30 to 40 g of protein within about an hour. '+carbs:'Deciding now means you are not deciding hungry. Aim for 30 to 40 g of protein. '+carbs)+'</p></div>'+
      (!P||UI.fuelOpen===k?'<div class="fpick" role="radiogroup" aria-label="Recovery meal">'+Object.keys(FUEL).map(function(id){return '<button type="button" role="radio" aria-checked="'+(F.p===id)+'" data-act="fuelpick" data-d="'+k+'" data-v="'+id+'"><b>'+esc(FUEL[id].n)+'</b><span>'+esc(FUEL[id].d)+'</span></button>'}).join('')+'</div>':'')+
      (after?'<ol class="fsteps"><li>Log it in your food app before you eat, so it fits your budget.</li><li>Sit down and eat it as a full meal, not a snack on the go.</li><li>Kitchen closed until your next planned meal.</li></ol><div class="fact"><button type="button" class="btn sm" data-act="fueldone" data-d="'+k+'">'+IC.check+' Refueled</button>'+(P&&UI.fuelOpen!==k?'<button type="button" class="link xs" data-act="fuelopen" data-d="'+k+'">Change meal</button>':'')+'</div>':(P?'<div class="fact"><button type="button" class="link xs" data-act="fuelclose" data-d="'+k+'">Done</button></div>':''))+
      '</section>';
  }
  return '<button type="button" class="fuel row" data-act="fuelopen" data-d="'+k+'"><span class="fi">'+icon('meal')+'</span><div><b>'+(P?'Refuel plan: '+esc(P.n):'Plan your refuel meal')+'</b><span>'+(P?'Ready for after '+(g?'the game':'your workout')+'. Tap to change.':'Decide now so you are not deciding hungry after '+(g?'the game':'training')+'.')+'</span></div><span class="chev" aria-hidden="true">'+IC.right+'</span></button>';
}

/* ---- DAILY RUNS: easy aerobic minutes around games and hard days (Dec 2026) ---- */
var RUNTY={rec:{n:'Recovery run',sh:'Recovery',e:'Very easy',d:'Slower than you think. Your legs are still recovering from the game, so walk breaks are welcome.'},
  easy:{n:'Easy run',sh:'Easy',e:'Talk',d:'Talking pace the whole way: you can speak in full sentences. Walk breaks are fine.'},
  tempo:{n:'Tempo run',sh:'Tempo',e:'Short sentences',d:'10 minutes easy, then 10 to 15 minutes comfortably hard: you can say short sentences, not hold a chat. Easy to finish.'},
  int:{n:'Intervals',sh:'Intervals',e:'Hard',d:''}};
var RUNORD=['rec','easy','tempo','int'],RUNVIA={run:'Run',bike:'Bike',walk:'Brisk walk'};
function runsWeek(k){var mon=D.monday(k),key='rw'+mon;if(memo[key])return memo[key];var c=cycFor(mon)||cycFor(k);if(!S.profile||!c)return null;var td=D.today();return memo[key]=D.runs(profAt(td>mon&&td<=D.add(mon,6)?td:mon),c,mon)}
function runFor(k,day,r){
  if(!S.profile||day.role==='G'||day.fg||k<(S.flags.since||''))return null;
  if(day.sessions.some(function(s){return ['H','E','F','Q','Hm','mH','mE','mHm'].indexOf(s.id)>=0}))return null;
  var W=runsWeek(k),d=W&&W.days[D.dow(k)];if(!d)return null;
  var x={t:d.t,m:d.m,next:d.next,prev:d.prev,ph:W.ph};
  if(r&&r.lvl===2)return null;
  if(r&&r.lvl===1&&x.t!=='rec'){x.t='rec';x.m=Math.min(x.m,20)}
  if(x.t==='easy'&&S.flags['rt:'+k])x.t='tempo';
  return x;
}
function tempoOK(k,x){if(!x||x.t!=='easy'||x.ph>=3||x.next<3)return false;var mon=D.monday(k);for(var i=0;i<7;i++){var d=D.add(mon,i);if(d!==k&&S.flags['rt:'+d])return false}return true}
function runEasyWeek(k){var mon=D.monday(k),done=0,plan2=0;for(var i=0;i<7;i++){var d=D.add(mon,i),p=plan(d);if(S.run[d])done+=S.run[d].m;
    if(p){if(p.run)plan2+=p.run.m;p.sessions.forEach(function(s){s.items.forEach(function(it){if(it.ex==='zone2'){var m=/^(\d+)/.exec(it.dose||'');if(m){plan2+=+m[1];if(S.log[it.key]===1)done+=+m[1]}}})})}}
  return {done:done,plan:plan2}}
var RT=null,rtI=0;
function rtSecs(){return RT?Math.floor((RT.acc+(RT.run?Date.now()-RT.t0:0))/1000):0}
function rtTick(){if(!RT||!RT.run){clearInterval(rtI);rtI=0;return}var s=rtSecs(),el=$('[data-rclk]');if(el)el.textContent=mmss(s);var b=$('.rclk i');if(b)b.style.width=Math.min(100,Math.round(s/(RT.m*60)*100))+'%';
  if(!RT.beeped&&s>=RT.m*60){RT.beeped=1;beep(880,.5);toast('That’s '+RT.m+' minutes. Nice work. Tap Done to log it.')}}
function runLog(k,m,via){S.run[k]={m:Math.max(1,Math.min(300,Math.round(m))),via:RUNVIA[via]?via:'run'};save();bump()}
function runCard(day,k,t){
  var x=day.run;if(!x)return '';var T=RUNTY[x.t],L=S.run[k];
  if(L)return '<div class="fuel done rdone"><span class="fi" aria-hidden="true">'+IC.check+'</span><div><b>'+(L.via==='run'?esc(T.n)+' done':'Easy minutes done')+': <span>'+L.m+' min'+(L.via!=='run'?' · '+RUNVIA[L.via].toLowerCase():'')+'</span></b></div><button type="button" class="link xs" data-act="runundo" data-d="'+k+'">Undo</button></div>';
  var W=runEasyWeek(k),on=RT&&RT.k===k,s=on?rtSecs():0,fut=k>t;
  var scale='<div class="rscale" aria-hidden="true">'+RUNORD.map(function(id){return '<i'+(id===x.t?' class="on"':'')+'></i>'}).join('')+'</div><div class="rsl" aria-hidden="true">'+RUNORD.map(function(id){return '<span'+(id===x.t?' class="on"':'')+'>'+RUNTY[id].sh+'</span>'}).join('')+'</div>';
  var acts=fut?'<p class="rfut">Planned for '+esc(rel(k).toLowerCase()==='tomorrow'?'tomorrow':D.DOWL[D.dow(k)])+'. Log it on the day.</p>':
    on?'<div class="rclk"><span data-rclk>'+mmss(s)+'</span><small>of '+x.m+':00</small><i style="width:'+Math.min(100,Math.round(s/(x.m*60)*100))+'%"></i></div><div class="rb"><button type="button" class="pri" data-act="runlog" data-d="'+k+'">Done, log it</button><button type="button" data-act="runpause" data-d="'+k+'">'+(RT.run?'Pause':'Resume')+'</button></div>':
    '<div class="rb"><button type="button" class="pri" data-act="runstart" data-d="'+k+'">'+icon('watch')+'Start run timer</button><button type="button" data-act="runapp" data-d="'+k+'">'+PHONE+'Use my own app</button></div>';
  var sw=fut||on?'':x.t==='tempo'?'<button type="button" class="link rsw" data-act="runeasy" data-d="'+k+'">Back to an easy run</button>':tempoOK(k,x)?'<button type="button" class="link rsw" data-act="runtempo" data-d="'+k+'">Make this my tempo run (once a week)</button>':'';
  var pc=W.plan?Math.min(100,Math.round(W.done/W.plan*100)):0;
  return '<section class="runc" aria-label="'+esc(T.n)+'"><div class="rk"><span>'+(k===t?'Today’s run':'Run')+'</span><b>'+x.m+' min</b></div><h3>'+esc(T.n)+'</h3>'+scale+
    '<p>'+esc(T.d)+' An easy bike ride or brisk walk counts too.</p>'+acts+sw+
    (W.plan?'<div class="wkm"><b>Easy minutes this week: '+W.done+' of '+W.plan+'</b><div class="bar"><i style="width:'+pc+'%"></i></div>Games count as hard work. Easy minutes build the base that helps you recover between sprints and between&nbsp;games.</div>':'')+'</section>';
}
function runSheet(k){var d=plan(k),x=d&&d.run;if(!x)return;var T=RUNTY[x.t];UI.runVia='run';
  openSheet('<div class="appsh runsh"><span class="kick">'+esc(D.DOWL[D.dow(k)])+' · '+esc(T.n)+'</span><h2 class="disp">Run with your own app</h2>'+
    '<div class="rx"><div class="rxt"><div>Type<b>'+esc(T.sh)+'</b></div><div>Time<b>'+x.m+' min</b></div><div>Effort<b>'+esc(T.e)+'</b></div></div><p>Start any '+(x.t==='tempo'?'run':'easy run')+' in your running app, or just a free run. '+esc(T.d)+'</p></div>'+
    '<div class="rvia" role="radiogroup" aria-label="What did you do?">'+Object.keys(RUNVIA).map(function(v){return '<button type="button" role="radio" aria-checked="'+(v==='run')+'" data-act="runvia" data-v="'+v+'">'+RUNVIA[v]+'</button>'}).join('')+'</div>'+
    '<label class="rml" for="rmin">How many minutes?</label><div class="mins"><input id="rmin" class="rmin" type="number" inputmode="numeric" min="1" max="300" value="'+x.m+'"><span>minutes</span></div><p class="terr" role="alert"></p>'+
    '<button type="button" class="btn blue" data-act="runsave" data-d="'+k+'">Done, log it</button><p class="onote">Bike rides and brisk walks count. Try to make at least one session a week a&nbsp;real&nbsp;run.</p></div>','Log your run')}
function runMix(days,mon,t){
  var W=runsWeek(mon),mx=60,hardN=0,easyP=0,easyD=0;
  var bars=days.map(function(d,i){var k=D.add(mon,i),lab='',h=0,cls='s',num='';if(!d)return {k:k,h:0,cls:cls,lab:'',num:''};
    var z=0;d.sessions.forEach(function(s){s.items.forEach(function(it){if(it.ex==='zone2'){var m=/^(\d+)/.exec(it.dose||'');if(m)z+=+m[1]}})});
    var L=S.run[k];
    if(d.role==='G'){h=60;cls='h';lab='Game';hardN++}
    else if(d.role==='Q'){h=Math.min(60,(S.profile.len||35)*.7);cls='h';lab='4 × 4';hardN++}
    else if(d.role==='E'||d.sessions.some(function(s){return s.id==='E'||s.id==='mE'})){h=Math.min(60,(S.profile.len||35)*.5);cls='h';lab={futsal:'Sprints',small:'Engine',full:'Tempo'}[S.profile.mode];hardN++}
    else if(d.run||z){var m=(d.run?d.run.m:0)+z;easyP+=m;var dm=L?L.m:0;easyD+=dm;h=L?dm+z:m;cls=d.run&&d.run.t==='rec'?'r':'e';lab=d.run?(d.run.t==='tempo'?'Tempo':d.run.t==='rec'?'Recov.':'Easy'):'Easy';num=String(L?dm+z:m);if(d.run&&d.run.t==='tempo')cls='h'}
    else{h=2;lab={H:'Legs',U:'Upper',P:'Primer',R:'Walk',X:'Rest',S:'Skill'}[d.role]||''}
    if(!d.run&&L){easyD+=L.m}
    return {k:k,h:h,cls:cls,lab:lab,num:num,done:!!L}});
  return '<div class="amix" aria-label="Running by day: easy and hard"><div class="grid">'+bars.map(function(b){return '<div class="c'+(b.k===t?' today':'')+'"><em class="'+b.cls+'">'+esc(b.lab)+(b.num?'<br>'+b.num:'')+'</em><i class="'+b.cls+(b.done?' dn':'')+'" style="height:'+Math.max(2,b.h/mx*78)+'%"></i></div>'}).join('')+'</div>'+
    '<div class="dl">'+bars.map(function(b,i){return '<span'+(b.k===t?' class="t"':'')+'>'+D.DOW[i].charAt(0)+'</span>'}).join('')+'</div>'+
    '<div class="tot"><div class="e"><b>'+easyP+'</b>easy min planned</div><div class="e"><b>'+easyD+'</b>easy min done</div><div><b>'+hardN+'</b>hard '+(hardN===1?'day':'days')+'</div></div></div>'+
    '<p class="cap">'+(easyP?'Running by day. Blue is easy; games and sprint days are hard. Games count as hard work, so easy runs fill the gaps. A planning guide, not measured&nbsp;data.':'Two games this week, so your games cover the running. Recovery walks keep you moving between&nbsp;them.')+'</p>';
}
/* ---- GYM ACCESS TODAY: gym versions for one day ---- */
var GYMV={squat:'legpress'};
function gymDayOK(day){return S.profile&&S.profile.equip!=='gym'&&!day.fg&&day.sessions.some(function(s){return !s.app&&s.items.some(function(i){return GYMV[i.ex]||i.ex==='rdl'})})}
function applyGym(day,k){
  if(!S.flags['gym:'+k]||!S.profile||S.profile.equip==='gym'||day.fg)return;
  day.gymOn=1;
  day.sessions.forEach(function(s){if(s.app)return;s.items=s.items.map(function(it){
    if(GYMV[it.ex]&&EX[GYMV[it.ex]]){var o=it.ex;return Object.assign({},it,{ex:GYMV[o],kx:it.kx||o,gym:1,note:it.note===EX[o].bw?'':it.note})}
    if(it.ex==='rdl')return Object.assign({},it,{gym:1,dose:it.dose.replace(/ each leg/,'')+', barbell',note:it.note===EX.rdl.bw?'':it.note});
    return it})});
}
function gymPill(day,k){if(!gymDayOK(day))return '';var on=!!day.gymOn,n=0;if(on)day.list.forEach(function(i){if(i.gym&&!swInfo(i,k))n++});
  return '<button type="button" class="gympill'+(on?' on':'')+'" data-act="gymday" data-d="'+k+'" aria-pressed="'+on+'">'+icon('dumbbell')+(on?'<span>Gym today</span><small>\u00b7 '+n+' '+(n===1?'exercise':'exercises')+' on gym gear</small>':'<span>I have gym access today</span>')+'</button>'}

/* ---- FULL GYM DAY (Dec 12 2026, Ben picked A): a barbell session, Light or Intense, for one day ----
   S.flags['fg:'+date] = 'l' or 'i'. The session replaces that day's training. Once at least half of it is
   logged, the days up to the next game are recalculated (fgRecalc), unless S.flags['fgk:'+date] keeps the
   original week. S.flags['fgs:'+date] marks the recalculated-week sheet as seen.
   Guidance (our picks, from small studies: heavier training slowed sprints up to 48 h and strength up to 72 h):
   3+ days to the game: Intense fits. 2 days, the day after a game, or heavy legs at check-in: Light is better.
   The day before a game or a reset check-in: Light only, a short upper-body version. */
var FGL=['squat','bbsquat','legpress','legcurl','rdl','split','stepup','bridge'],FGU=['pushup','row','bprow'];
function fgNext(k){var g=nextGame(k);return g?{g:g,dd:D.diff(k,g)}:{g:null,dd:99}}
function fgAdvice(k){
  var n=fgNext(k),r=readinessFor(k),after=isGame(D.add(k,-1)),dn=n.g?D.DOWL[D.dow(n.g)]:'',a;
  if(r.lvl===2)a={rec:'l',off:1,t:'Light only today',p:'Your check-in says your body needs a break. Intense waits for a fresher day.'};
  else if(n.dd===1)a={rec:'l',off:1,t:'Game tomorrow: Light only',p:'Upper body and easy squats only. Nothing heavy on the legs the day before a game.'};
  else if(after)a={rec:'l',t:'Light is the better pick',p:'Your legs are still recovering from yesterday’s game. Intense waits for a fresher day.'};
  else if(r.lvl===1)a={rec:'l',t:'Light is the better pick',p:'Your check-in said heavy legs. Keep the weights moderate today.'};
  else if(n.dd===2)a={rec:'l',t:'Light is the better pick',p:'Your next game is '+dn+', 2 days away. Heavy squats can slow your sprints for up to 2 days.'};
  else a={rec:'i',t:'Intense fits today',p:n.g?'Your next game is '+dn+'. '+['','','','Three','Four','Five','Six','Seven'][Math.min(7,n.dd)]+' days is enough time for heavy legs to bounce back before kickoff.':'No game in the next week, so there is time for heavy legs to bounce back.'};
  a.dd=n.dd;a.g=n.g;a.after=after&&n.dd>1&&r.lvl<2;return a}
function fgItems(v,k,day){
  var dl=!!(day.phase&&day.phase.n==='Deload'),pre=fgNext(k).dd===1||readinessFor(k).lvl===2,X=' × ';
  function s(n){return Math.max(1,n-(dl?1:0))}
  var tank=v==='i'?(dl?'Deload week: one set less, stop well short.':'2 reps in the tank. Rest 2 to 3 min.'):'Moderate weight, 4 or more reps in the tank.';
  if(v==='l'&&pre)return [{ex:'bbsquat',dose:s(2)+X+'5',note:'Easy, about half your usual weight. Quick, clean reps.'},{ex:'bench',dose:s(3)+X+'8',note:tank+' Use safety arms or a spotter.'},{ex:'row',dose:s(3)+X+'10',note:''}];
  var L=v==='i'?[['bbsquat',4,'5',tank],['legpress',3,'8',''],['bench',4,'5','2 reps in the tank. Use safety arms or a spotter.'],['rdl',3,'6, barbell',''],['legcurl',3,'10','Slow on the way down.'],['row',3,'8',''],['nordic',2,'4','Slow is the whole point.']]
               :[['bbsquat',3,'5',tank],['legpress',2,'10',''],['bench',3,'8','Use safety arms or a spotter.'],['rdl',2,'8, barbell',''],['legcurl',2,'12',''],['row',3,'10','']];
  return [{ex:'warmup',dose:'8 min',note:''}].concat(L.map(function(x){return {ex:x[0],dose:s(x[1])+X+x[2],note:x[3]}}))}
function fgMins(v,k){var pre=fgNext(k).dd===1||readinessFor(k).lvl===2;return v==='i'?55:pre?25:40}
function fgOK(day,k){return !!(S.profile&&day&&day.role!=='G'&&!day.hs&&k>=D.today())}
function applyFG(day,k){
  var v=S.flags['fg:'+k];if((v!=='l'&&v!=='i')||!day||day.role==='G'||day.hs)return;
  var o=day.sessions.filter(function(s){return s.id!=='game'&&s.id!=='pre'&&s.id!=='post'})[0];
  day.fg={v:v,orig:day.role,ot:o?o.title:day.title};
  var dl=!!(day.phase&&day.phase.n==='Deload'),a=fgAdvice(k);
  var it=fgItems(v,k,day).map(function(x){return Object.assign(x,{fg:1})});
  day.sessions=[{id:'F',title:v==='i'?'Full gym: Intense':'Full gym: Light',mins:fgMins(v,k),items:it,lead:''}];
  day.title=day.sessions[0].title;day.role=v==='i'?'H':'U';day.load=(v==='i'?4:2)*(dl?.6:1);
  day.why=v==='i'?'Your heavy gym day. '+(a.g?'Your next game is '+D.DOWL[D.dow(a.g)]+', so there is time to recover.':'There is time to recover before your next game.'):'Moderate weights today, so your legs stay fresh for what comes next.';
  day.notes=[];
}
function fgDone(g){var s=stat(g);return !!(s.t&&s.d*2>=s.t)}
// Which logged gym day (if any) reshapes day k: the nearest one before k with no game in between.
function fgSrc(k){for(var i=1;i<=6;i++){var g=D.add(k,-i);if(isGame(g))return null;var v=S.flags['fg:'+g];if((v==='l'||v==='i')&&!S.flags['fgk:'+g]&&fgDone(g))return {g:g,v:v}}return null}
function fgBase(d){var c=cycFor(d);return c?D.build(profAt(d),c,d):null}
function fgWhen(g,k){return g===D.today()?'today':D.DOWL[D.dow(g)]}
function fgRecalc(day,k){
  if(!day||day.role==='G'||day.fg||day.hs)return;var src=fgSrc(k);if(!src)return;
  var g=src.g,gd=plan(g);if(!gd||!gd.fg)return;var why=[],td=g===D.today(),on=td?'today':'on '+D.DOWL[D.dow(g)],pos=td?'today\u2019s':D.DOWL[D.dow(g)]+'\u2019s';
  function firstOf(test){for(var d=D.add(g,1);d<k;d=D.add(d,1)){var b=fgBase(d);if(b&&test(b))return false}return true}
  var hasH=function(b){return b.sessions.some(function(s){return s.id==='H'||s.id==='Hm'})},hasU=function(b){return b.sessions.some(function(s){return s.id==='U'})};
  if(src.v==='i'&&hasH(day)&&firstOf(hasH)){
    var c=day.cyc||cycFor(k),hi=-1;day.sessions.forEach(function(s,i){if(s.id==='H')hi=i});
    if(gd.fg.orig==='E'&&hi>=0&&c){
      var ms=D.makeSession(profAt(k),c,k,'E');ms.id='E';day.sessions[hi]=ms;day.title=ms.title;day.role='E';day.load=D.LOAD.E*(day.phase&&day.phase.n==='Deload'?.6:1);
      why.push('You lifted heavy '+on+', so leg day comes off and '+pos+' '+gd.fg.ot.toLowerCase()+' move here. The hard days stay together.');day.why=why[0];
    }else{
      day.sessions.forEach(function(s){if(s.id==='H'||s.id==='Hm')s.items=s.items.filter(function(x){return FGL.indexOf(x.ex)<0})});
      day.sessions=day.sessions.filter(function(s){return s.id!=='Hm'||s.items.length});
      if(hi>=0){day.title=day.sessions[hi].title='Power + speed';day.load=Math.min(day.load,2)}else day.title=day.title.replace(' + short leg day','');
      why.push('You lifted heavy '+on+', so the squats, deadlifts and split squats come off. Jumps, sprints and Nordic curls stay.');if(hi>=0)day.why=why[0];
    }
  }
  if(hasU(day)&&firstOf(hasU)){
    day.sessions.forEach(function(s){if(s.id==='U'){s.items=s.items.filter(function(x){return FGU.indexOf(x.ex)<0});if(s.title===D.TITLES.U)s.title='Bulletproof'}});
    if(day.title===D.TITLES.U)day.title='Bulletproof';else day.title=day.title.replace(' + upper body',' + bulletproof');
    why.push('Bench and rows were done '+on+', so push-ups and rows come off. The bulletproof work stays.');
  }
  if(src.v==='i'&&k===D.add(g,2)&&['H','E','Q'].indexOf(day.role)>=0){var d1=plan(D.add(g,1));
    if(d1&&['H','E','Q'].indexOf(d1.role)>=0){D.adjust(day,1);why.push('This would be a third hard day in a row, so jumps and sprints come off and every lift loses a set.')}}
  if(why.length){day.fgr={g:g,v:src.v,why:why};day.adjusted=day.adjusted||1}
}
function fgPill(day,k){if(!fgOK(day,k))return '';var v=S.flags['fg:'+k];
  return '<button type="button" class="fgpill'+(v?' on':'')+'" data-act="fgsheet" data-d="'+k+'" aria-haspopup="dialog">'+icon('dumbbell')+(v?'<span>Full gym</span><small>· '+(v==='i'?'Intense':'Light')+'</small>':'<span>Full gym today?</span>')+'</button>'}
var FGN={bbsquat:'Back squat',bench:'Bench press',rdl:'Romanian deadlift',legcurl:'Leg curl',row:'Row',nordic:'Nordic curl'};
function fgChips(L){return '<ul>'+L.filter(function(x){return x.ex!=='warmup'}).map(function(x){return '<li>'+esc(FGN[x.ex]||(EX[x.ex]||{}).n)+' '+esc(x.dose.replace(/, barbell$/,''))+'</li>'}).join('')+'</ul>'}
function fgSheet(k){
  var d0=plan(k);if(!fgOK(d0,k))return;
  var a=fgAdvice(k),cur=S.flags['fg:'+k],sel=UI.fgSel&&UI.fgSel.k===k?UI.fgSel.v:(cur||a.rec);if(a.off&&sel==='i')sel='l';UI.fgSel={k:k,v:sel};
  var base=d0.fg?d0.fg.ot:d0.title,dd=a.dd,dn=a.g?D.DOWL[D.dow(a.g)]:'';
  var box=a.after?'<span class="sm">After<br>game</span>':dd>=99?'<b>7+</b><span>days</span>':'<b>'+dd+'</b><span>'+(dd===1?'day':'days')+'</span>';
  function opt(v){var L=fgItems(v,k,d0),off=v==='i'&&a.off;
    return '<button type="button" class="fgopt" role="radio" data-act="fgsel" data-d="'+k+'" data-v="'+v+'" aria-checked="'+(sel===v)+'"'+(off?' disabled':'')+'><span class="t"><b>'+(v==='i'?'Intense':'Light')+'</b>'+(a.rec===v?'<span class="tag">Good fit</span>':off?'<span class="tag w">Off today</span>':'')+'</span><p>'+esc(v==='i'?'Heavy sets, 2 reps left in the tank. Your hardest lift of the week. About '+fgMins('i',k)+' min.':(L.length<5?'Easy squats, bench and rows, 4 or more reps left in the tank. About '+fgMins('l',k)+' min.':'Moderate weights, fast clean reps, 4 or more reps left in the tank. About '+fgMins('l',k)+' min.'))+'</p>'+fgChips(L)+'</button>'}
  var rep=d0.fg?'':(d0.role==='X'&&!d0.run?'This replaces today’s rest day. ':'This replaces today’s '+base.toLowerCase()+'. ');
  openSheet('<div class="sbody fgs"><span class="kick">'+(k===D.today()?'Today':D.DOWL[D.dow(k)])+' · Full gym</span><h2 class="disp">How hard today?</h2>'+
    '<div class="fgadv"><div class="dd">'+box+'</div><p><b>'+esc(a.t)+'</b>'+esc(a.p)+'</p></div>'+
    '<div role="radiogroup" aria-label="How hard">'+opt('l')+opt('i')+'</div>'+
    '<div class="fgre">'+icon('refresh')+'<span>'+esc(rep+'Once you log it, we recalculate the rest of your week'+(a.g?' before '+dn+'’s game':'')+' based on your load.')+'</span></div>'+
    '<div class="shacts"><button type="button" class="btn blue" data-act="fgset" data-d="'+k+'">'+(cur?'Update my gym workout':'Build my gym workout')+'</button>'+(cur?'<button type="button" class="btn ghost" data-act="fgoff" data-d="'+k+'">Back to today’s plan</button>':'<button type="button" class="btn ghost" data-act="close">Keep today’s plan</button>')+'</div></div>','Full gym');
}
// The days from the gym day to the next game, with and without the recalculation.
function fgDiff(g){var a=[],end=nextGame(g),d,stop=end||D.add(g,6);
  for(d=D.add(g,1);d<=stop;d=D.add(d,1)){var p=plan(d);if(p)a.push({k:d,t:p.title,G:p.role==='G',r:p.fgr})}
  S.flags['fgk:'+g]=1;bump();a.forEach(function(x){var p=plan(x.k);x.o=p?p.title:x.t});delete S.flags['fgk:'+g];bump();
  return a}
function fgRecalcSheet(g){
  var gd=plan(g);if(!gd||!gd.fg)return;S.flags['fgs:'+g]=1;save();
  var L=fgDiff(g),ch=L.filter(function(x){return x.r}),end=L.length&&L[L.length-1].G?L[L.length-1].k:null,w=fgWhen(g);
  var p=ch.length?(gd.fg.v==='i'?'You lifted heavy '+(w==='today'?'today':'on '+w)+', so the days before '+(end?D.DOWL[D.dow(end)]+'’s game':'your next game')+' shift to keep your legs fresh.':'You lifted '+(w==='today'?'today':'on '+w)+', so a few days before '+(end?D.DOWL[D.dow(end)]+'’s game':'your next game')+' shift around that work.'):'Nothing needs to move before '+(end?D.DOWL[D.dow(end)]+'’s game':'your next game')+'. The rest of your week already fits.';
  openSheet('<div class="sbody fgrs"><span class="kick">Logged · Full gym, '+(gd.fg.v==='i'?'Intense':'Light')+'</span><h2 class="disp">Your week, recalculated</h2><p>'+esc(p)+'</p><ul class="rcl">'+
    L.map(function(x){var dn=esc(D.DOW[D.dow(x.k)]);if(x.G)return '<li class="g"><b>'+dn+'</b><div class="ch">'+esc(x.t)+'</div></li>';
      if(x.r)return '<li><b>'+dn+'</b><div class="ch">'+(x.o!==x.t?'<s>'+esc(x.o)+'</s><em>→ '+esc(x.t)+'</em>':esc(x.t))+'</div><div class="rs">'+esc(x.r.why.join(' '))+'</div></li>';
      return '<li class="same"><b>'+dn+'</b><div class="ch">'+esc(x.t)+' · no change</div></li>'}).join('')+'</ul>'+
    '<div class="shacts"><button type="button" class="btn blue" data-act="close">Looks good</button>'+(ch.length?'<button type="button" class="btn ghost" data-act="fgkeep" data-d="'+g+'">Keep my original week</button>':'')+'</div></div>','Your week, recalculated');
}
// The note on a recalculated day, inside "Adjusted for your week".
function fgNote(day){var r=day.fgr;if(!r)return '';
  return '<div class="note blue"><div class="ic">'+icon('refresh')+'</div><div><h3>Recalculated after '+esc(fgWhen(r.g)==='today'?'today’s':D.DOWL[D.dow(r.g)]+'’s')+' gym day</h3><p>'+esc(r.why.join(' '))+'</p></div><div class="acts"><button type="button" class="btn ghost sm" data-act="fgkeep" data-d="'+r.g+'">Use the original week</button></div></div>'}

/* ---- EQUIPMENT-FREE SWAPS ---- */
var NOEQ={bench:['pushup'],bbsquat:['bwsquat','split','stepup'],legpress:['split','bwsquat','stepup'],squat:['bwsquat','split','stepup'],rdl:['bridge','nordic'],legcurl:['bridge','nordic'],row:['bprow']};
var EASY={plank:'deadbug'};
function easyDose(d){return d.replace(/\d+ s$/,'6 each side')}
var BIKE={zone2:'bikeeasy',tempo:'biketempo',intervals:'bikeint'};
var NOEQD={biketempo:'8 \u00d7 30 s strong, 60 s easy',bikeint:'8 \u00d7 20 s hard, 40 s easy',bwsquat:'3 \u00d7 15, 3 seconds down',split:'3 \u00d7 10 each leg, 3 seconds down',stepup:'3 \u00d7 10 each leg',bridge:'3 \u00d7 12 each leg',nordic:'2 \u00d7 4',bprow:'3 \u00d7 12 each arm'};
function swOpts(it,k){var L=NOEQ[it.ex];if(!L)return [];var d=plan(k),have=d?d.list.map(function(x){return x.ex}):[];return L.filter(function(e){return EX[e]&&have.indexOf(e)<0})}
function swInfo(it,k){var a=S.adj[k];return a&&!a.off&&a.sw&&a.sw[it.ex]?a.sw[it.ex]:null}
function swBtn(it,k){if(!it.key||it.test||it.fg)return '';var si=swInfo(it,k);
  if(si)return '<button type="button" class="swb" data-act="swundo" data-k="'+esc(it.key)+'"><span aria-hidden="true">\u21c4</span> '+(si.easy?'Back to the '+esc(EX[si.from].n.toLowerCase()):S.flags['gym:'+k]?'Use the gym version':'Use equipment')+'</button>';
  if(EASY[it.ex]&&EX[EASY[it.ex]])return '<button type="button" class="swb" data-act="swdo" data-k="'+esc(it.key)+'" data-ex="'+EASY[it.ex]+'" aria-label="Switch to the easier '+esc(EX[EASY[it.ex]].n.toLowerCase())+'"><span aria-hidden="true">\u21c4</span> Easier: '+esc(EX[EASY[it.ex]].n.toLowerCase())+'</button>';
  var bk=BIKE[it.ex]&&EX[BIKE[it.ex]]?'<button type="button" class="swb" data-act="swdo" data-k="'+esc(it.key)+'" data-ex="'+BIKE[it.ex]+'" aria-label="Swap for a bike version"><span aria-hidden="true">\u21c4</span> Bike instead</button>':'';
  var O=swOpts(it,k);
  return bk+(O.length?'<button type="button" class="swb" data-act="swdo" data-k="'+esc(it.key)+'" data-ex="'+O[0]+'" aria-label="Switch to '+esc(EX[O[0]].n)+', no equipment"><span aria-hidden="true">\u21c4</span> No equipment</button>':'')}
function swDo(key,to){
  var it=itemByKey(key);if(!it||!EX[to])return;var k=key.split('|')[0],from=it.ex;
  var a=S.adj[k]||cleanAdj({});if(a.off){a=cleanAdj({})}a.sw=a.sw||{};
  var base=from,isAdd=false;Object.keys(a.swap).forEach(function(b){if(a.swap[b].ex===from)base=b});
  var ai=-1;a.add.forEach(function(x,i){if(x.ex===from)ai=i});
  var ez=EASY[from]===to,rec={from:from,base:base,add:ai>=0,easy:ez?1:0},nd={ex:to,dose:ez?easyDose(it.dose):NOEQD[to]||it.dose,note:''};
  if(ai>=0){rec.prev={ex:a.add[ai].ex,dose:a.add[ai].dose,note:a.add[ai].note};a.add[ai]=Object.assign({},a.add[ai],nd)}
  else{rec.prev=a.swap[base]?Object.assign({},a.swap[base]):null;a.swap[base]=nd}
  a.sw[to]=rec;S.adj[k]=a;save();closeSheet();if(gym&&!gym.hidden)gymRender();else{var y=scrollY;render();scrollTo(0,y)}
  toast('Swapped to '+EX[to].n+'.');
}
function swUndo(key){
  var it=itemByKey(key);if(!it)return;var k=key.split('|')[0],a=S.adj[k],si=swInfo(it,k);if(!si)return;
  if(si.add){a.add.forEach(function(x,i){if(x.ex===it.ex&&si.prev)a.add[i]=Object.assign({},x,si.prev)})}
  else{if(si.prev)a.swap[si.base]=si.prev;else delete a.swap[si.base]}
  delete a.sw[it.ex];save();if(gym&&!gym.hidden)gymRender();else{var y=scrollY;render();scrollTo(0,y)}toast('Back to '+EX[si.from].n+'.');
}

/* ---- CATCH-UP: unlogged past days ---- */
function pendingDays(t){
  var out=[],c0=S.cyc[0];if(!c0||!S.profile)return out;
  for(var i=7;i>=1;i--){var k=D.add(t,-i);if(k<c0.start||k<(S.flags.since||'')||S.flags['cu'+k])continue;
    var d=plan(k);if(!d||!d.list.length)continue;
    if(d.list.some(function(it){return S.log[it.key]}))continue;
    out.push(k)}
  return out;
}
function catchupCard(t){
  var P=pendingDays(t);if(!P.length)return '';
  var rows=P.map(function(k){var d=plan(k),g=d.role==='G',mins=d.sessions.reduce(function(a,x){return a+(x.mins||0)},0),open=UI.cuo===k,busy=UI.cuBusy===k;
    return '<div class="cud"><div class="cut"><b>'+esc(fmtDate(k,true))+'</b><span>'+esc(d.title)+(mins?' · '+mins+' min':'')+'</span></div>'+
      (open?'<form class="cuf" data-d="'+k+'"><label for="cu'+k+'">What did you do instead?</label><textarea id="cu'+k+'" rows="2" maxlength="200" placeholder="e.g. 40 min run, then an hour of raking"'+(busy?' disabled':'')+'>'+esc(UI.cuText||'')+'</textarea><div class="cuact"><button type="submit" class="btn blue sm"'+(busy?' disabled':'')+'>'+(busy?'Adjusting your plan…':'Save and adjust my plan')+'</button>'+(busy?'':'<button type="button" class="link xs" data-act="cucancel">Cancel</button>')+'</div><div class="terr" role="alert">'+esc(UI.cuErr||'')+'</div></form>'
      :'<div class="cub"><button type="button" data-act="cudid" data-d="'+k+'">'+(g?'Played':'Did it')+'</button><button type="button" data-act="cuskip" data-d="'+k+'">'+(g?'Didn’t play':'Skipped')+'</button><button type="button" data-act="cuother" data-d="'+k+'">Something else</button></div>')+'</div>'}).join('');
  return '<section class="cu" aria-label="Catch up on your week"><div class="cuh"><span class="tk">Catch up</span><h2>'+(P.length===1?'1 day not logged':P.length+' days not logged')+'</h2><p>Tell the app what happened so the rest of your week adapts.</p></div>'+rows+'<button type="button" class="link xs cuhide" data-act="cuhide">Not now</button></section>';
}
function cuMark(k,val){var d=plan(k);d.list.forEach(function(it){S.log[it.key]=val});S.flags['cu'+k]=1;if(val===1)S.last=D.today();UI.cuo=null;save();var y=scrollY;render();scrollTo(0,y);checkAch()}
function cuDays(t,n,fwd){var o=[];for(var i=fwd?0:-n;fwd?i<=n:i<0;i++){var k=D.add(t,i),d=plan(k);if(!d)continue;
  var st=d.list.length?(d.list.every(function(it){return S.log[it.key]===1})?'done':d.list.some(function(it){return S.log[it.key]===1})?'partly done':d.list.some(function(it){return S.log[it.key]===2})?'skipped':'not logged'):'rest';
  o.push(k+' ('+D.DOWL[D.dow(k)]+') role '+d.role+': '+d.title+(fwd?'':' ['+st+']')+(d.adj&&d.adj.note?' | adjusted: '+d.adj.note:'')+(fwd?' | items: '+d.sessions.filter(function(s){return s.id!=='game'}).map(function(s){return s.items.filter(function(x){return !x.tip}).map(function(x){return x.ex+' '+x.dose}).join(', ')}).join('; '):''))}
  return o.join('\n')}
function cuPrompt(k,text){
  var t=D.today(),d=plan(k),p=S.profile,ids=Object.keys(EX).filter(function(e){return !/^test/.test(e)}).map(function(e){return e+'='+EX[e].n}).join('; ');
  var games=[];for(var i=0;i<8;i++){var g=D.add(t,i);if(isGame(g))games.push(g+' ('+D.DOWL[D.dow(g)]+', '+gameType(g)+')')}
  return 'You are the coach inside Second Half, a '+MODES[p.mode].n.toLowerCase()+' training app for adult players with jobs. A player did not log a past day and typed what they did instead. Decide how it counts and how to adjust the coming days. Reply with JSON only.\n\n'+
  'Player: age group '+p.age+'+, plays '+MODES[p.mode].n+', equipment '+p.equip+', body areas to protect: '+(p.spots.join(', ')||'none')+'.\nToday: '+t+' ('+D.DOWL[D.dow(t)]+'). Upcoming games: '+(games.join(', ')||'none this week')+'.\n\n'+
  'Unlogged day: '+k+' ('+D.DOWL[D.dow(k)]+'), planned: '+d.title+' (role '+d.role+'): '+d.list.map(function(x){return x.ex+' '+x.dose}).join(', ')+'.\nWhat they did instead, in their words: "'+text.replace(/"/g,"'")+'"\n\n'+
  'Last 7 days:\n'+cuDays(t,7,false)+'\n\nComing days (today first):\n'+cuDays(t,6,true)+'\n\n'+
  'Roles: H hard leg day + power, E running fitness, U upper body + bulletproofing, S skill, P short primer the day before a game, R recovery after a game, G game, X rest.\nExercise ids you may use (id=name): '+ids+'.\n\n'+
  'Rules:\n1. Log what they actually did as that day, honestly, using the closest exercise ids. Give each item a short name in their words.\n2. Load 0 to 5: easy walk 1, light jog 2, 45+ min run or hard yard work 3, a real hard session 4, a game 5.\n3. Only change coming days when it matters. Never change a game day (role G). Change at most 3 days, and only days before or on the next game.\n4. Do not stack three hard days in a row. No hard legs, jumps or sprints the day before a game.\n5. If legs took real load within 2 days of a planned hard day, trim it: drop jumps and sprints (squatjump, linehops, pogo, skater, accel, shuttle, broadjump), and take one set off the lifts using the dose field.\n6. If the back took load and back is an area to protect, swap rdl for bridge on the next leg day.\n7. If the activity did not cover an important missed session (H or E), you may add its key items to one safe coming day.\n8. Plain, short, friendly wording. Never use em dashes. Spell out acronyms on first use.\n\n'+
  'JSON shape: {"past":{"title":"short","load":2,"mins":40,"items":[{"ex":"zone2","name":"Easy run","dose":"40 min"}],"note":"1 or 2 sentences"},"future":[{"date":"YYYY-MM-DD","title":"optional new title","why":"one short sentence","note":"1 or 2 sentences on what changed and why","drop":["id"],"dose":{"id":"new dose"},"swap":{"id":{"ex":"id","dose":"","note":""}},"add":[{"ex":"id","dose":"","note":"","at":"end"}]}],"summary":"one short sentence for a toast"}';
}
function cuGuess(k,text){
  var t=text.toLowerCase(),m=/(\d+(?:\.\d+)?)\s*(h|hr|hrs|hour|hours)\b/.exec(t),mm=/(\d+)\s*(m|min|mins|minutes)\b/.exec(t),mins=m?Math.round(parseFloat(m[1])*60):mm?+mm[1]:30;
  var kinds=[[/\bran\b|run|jog|sprint|track/,'zone2','Run',3,'legs'],[/dribbl|ball|futsal|soccer|football|kick|juggl/,'dribbling','Ball work',2,'legs'],[/bike|cycl|spin|peloton/,'zone2','Bike ride',2,'legs'],[/squat|lift|weights|gym|deadlift|leg day/,'squat','Lifting',4,'legs'],[/rake|raking|yard|shovel|garden|mow|moving|move house|lawn/,'walk','Yard work',2,'back'],[/hike|walk/,'walk','Walk',1,''],[/swim|yoga|stretch|pilates|mobility/,'mobility','Easy session',1,'']];
  var hit=kinds.filter(function(x){return x[0].test(t)});if(!hit.length)hit=[[null,'walk','Activity',2,'']];
  var load=Math.min(5,Math.max.apply(null,hit.map(function(x){return x[3]}))+(mins>=60?1:0));
  var past={title:hit.map(function(x){return x[2]}).join(' + ').slice(0,40),load:load,mins:mins,items:hit.map(function(x){return {ex:x[1],name:x[2],dose:''}}),note:'Logged from what you typed: '+text+'.'};
  past.items[0].dose=mins+' min';
  var fut=[],legs=hit.some(function(x){return x[4]==='legs'})&&load>=3,back=hit.some(function(x){return x[4]==='back'})&&S.profile.spots.indexOf('back')>=0,today=D.today();
  for(var i=0;i<=2;i++){var f=D.add(today,i);if(f<=k||D.diff(k,f)>2)continue;var d=plan(f);if(!d||['H','E','Q'].indexOf(d.role)<0)continue;
    var o={date:f,why:'Trimmed after '+D.DOWL[D.dow(k)]+'’s '+past.title.toLowerCase()+'.',note:'You put real work in on '+D.DOWL[D.dow(k)]+', so this session loses its jumps and sprints and one set per lift.',drop:legs?['squatjump','linehops','pogo','skater','accel','shuttle','broadjump']:[],dose:{},swap:{}};
    if(back)o.swap.rdl={ex:'bridge',dose:'2 × 10 each leg',note:'Back-friendly swap.'};
    if(legs)d.list.forEach(function(it){var mm2=/^(\d+)( × .*)$/.exec(it.dose||'');if(mm2&&+mm2[1]>1&&it.ex!=='warmup')o.dose[it.ex]=(+mm2[1]-1)+mm2[2]});
    if(!legs)o.note='Your back worked hard on '+D.DOWL[D.dow(k)]+', so hinge lifts are swapped for back-friendly ones.';
    if(o.drop.length||Object.keys(o.dose).length||(o.swap.rdl&&d.list.some(function(it){return it.ex==='rdl'}))){fut.push(o);break}}
  return {past:past,future:fut,summary:'Logged. '+(fut.length?'Adjusted '+D.DOWL[D.dow(fut[0].date)]+'.':'No changes needed to the coming days.')};
}
function cuApply(k,text,res){
  var t=D.today(),P=res&&res.past||{},pd=plan(k);
  var pa=cleanAdj({all:true,title:P.title||'Something else',head:'What you actually did',why:'Logged instead: '+text,note:P.note||'',load:P.load,mins:P.mins,text:text,add:(Array.isArray(P.items)?P.items:[]).map(function(x){return {ex:EX[x.ex]?x.ex:'walk',nm:x.name||x.nm,dose:x.dose,note:x.note||''}})});
  if(!pa.add.length)pa.add=[{ex:'walk',nm:(P.title||text).slice(0,48),dose:P.mins?P.mins+' min':'',note:'',at:'end'}];
  if(pd.role==='G')S.log[k+'|game:played']=2;
  S.adj[k]=pa;bump();
  var d=plan(k),sid=(d.sessions.filter(function(x){return x.id!=='game'&&x.id!=='pre'&&x.id!=='post'})[0]||d.sessions[0]||{}).id;
  d.list.forEach(function(it){S.log[it.key]=it.key.split('|')[1].split(':')[0]===sid?1:2});
  var changed=[];
  (Array.isArray(res&&res.future)?res.future:[]).slice(0,3).forEach(function(f){
    if(!f||!/^\d{4}-\d\d-\d\d$/.test(f.date)||f.date<t||D.diff(t,f.date)>6||isGame(f.date))return;
    var a=cleanAdj(Object.assign({head:'Adjusted for your week'},f));if(!a)return;
    var old=S.adj[f.date];
    if(old&&!old.off){a.drop=old.drop.concat(a.drop.filter(function(e){return old.drop.indexOf(e)<0}));a.dose=Object.assign({},old.dose,a.dose);a.swap=Object.assign({},old.swap,a.swap);a.add=old.add.concat(a.add);a.note=(old.note?old.note+' ':'')+a.note;a.title=a.title||old.title;a.mins=a.mins!=null?a.mins:old.mins;if(a.load==null&&old.load!=null)a.load=old.load}
    S.adj[f.date]=a;changed.push(f.date)});
  S.flags['cu'+k]=1;S.last=t;UI.cuo=null;UI.cuText='';UI.cuErr='';UI.cuBusy=null;
  save();var y=scrollY;render();scrollTo(0,y);
  toast((res&&typeof res.summary==='string'?res.summary.slice(0,140):'')||('Logged'+(changed.length?'. Adjusted '+changed.map(function(c){return D.DOWL[D.dow(c)]}).join(' and ')+'.':'.')));
  checkAch();
}
var sampleP=null;
function getSample(){if(!sampleP)sampleP=window.claude&&window.claude.use?window.claude.use('sample').catch(function(){return null}):Promise.resolve(null);return sampleP}
function cuSubmit(k,text){
  text=String(text||'').trim();if(text.length<3){UI.cuErr='Tell the app what you did, like "30 min jog".';UI.cuText=text;var y0=scrollY;render();scrollTo(0,y0);return}
  UI.cuBusy=k;UI.cuText=text;UI.cuErr='';var y=scrollY;render();scrollTo(0,y);
  getSample().then(function(sm){
    if(!sm)return null;
    return sm.json(cuPrompt(k,text),{modelTier:'default'}).catch(function(e){return null});
  }).then(function(res){
    if(!res||typeof res!=='object'||!res.past)res=cuGuess(k,text);
    cuApply(k,text,res);
  }).catch(function(){cuApply(k,text,cuGuess(k,text))});
}

/* ---- web app: home screen + where data lives ---- */
function isStandalone(){try{return !!(navigator.standalone||matchMedia('(display-mode: standalone)').matches)}catch(e){return false}}
function platform(){var u=navigator.userAgent||'';return /iPhone|iPad|iPod/.test(u)?'ios':/Android/.test(u)?'android':'other'}
function homeSteps(){var p=platform();
  if(p==='ios')return '<ol class="hsteps"><li>Open this page in <b>Safari</b>.</li><li>Tap the <b>Share</b> button (the square with an arrow).</li><li>Choose <b>Add to Home Screen</b>, then <b>Add</b>.</li><li>Open Second Half from the new icon from now on.</li></ol>';
  if(p==='android')return '<ol class="hsteps"><li>Open this page in <b>Chrome</b>.</li><li>Tap the <b>⋮</b> menu in the top right.</li><li>Choose <b>Add to Home screen</b> or <b>Install app</b>.</li><li>Open Second Half from the new icon from now on.</li></ol>';
  return '<ol class="hsteps"><li>On your phone, open this page in Safari (iPhone) or Chrome (Android).</li><li>Use <b>Share → Add to Home Screen</b> on iPhone, or <b>⋮ → Add to Home screen</b> on Android.</li><li>Open Second Half from the new icon from now on.</li></ol>'}
function homeCard(compact){
  if(isStandalone())return '<div class="homec ok"><b>✓ Saved to your Home Screen</b><span>Your plan and progress stay on this phone. Keep opening Second Half from the icon.</span></div>';
  return '<div class="homec"><b>Save Second Half to your Home Screen</b><span>Second Half is a web app, so there is nothing to download. Your plan and progress are saved in this browser on this phone. Add it to your Home Screen so it opens like an app and keeps your data: Safari can clear a website\u2019s saved data after about a week without a visit, but Home Screen apps are kept.</span>'+(compact?'':homeSteps())+'</div>'}
function homeSheet(){
  var synced=!!ref;
  openSheet('<div class="exh"><div class="cat">Your data</div></div>'+homeCard(false)+
    '<div class="homec plain"><b>Where your data is saved</b><span>'+(synced?'You are signed in through Claude, so your plan also syncs across your devices.':'Your plan is saved on this device only. If you clear your browser data or switch phones, it starts fresh.')+' Using the same browser and the Home Screen icon every time keeps everything in one place.</span></div>','Save to Home Screen');
}
function menuSum(){var t=D.today(),w=weekOf(t),ng=isGame(t)?t:nextGame(t);
  var hs=inHS(t);return '<div class="msum"><div class="big">'+(hs?'HS':w>3?'✓':w>=0?'W'+(w+1):'–')+'</div><div><span class="kick">'+(hs?'Head start · Week 1 starts Monday':w>3?'Cycle done · check-in due':w>=0?'Week '+(w+1)+' of 4 · '+esc(D.PHASE[w].n):'Your plan')+'</span><p>'+(ng===t?'Game day today':ng?'Next game: '+D.DOWL[D.dow(ng)]:'No games this week')+'</p></div></div>'}
function mrow(act,label,sub){return '<li><button type="button" data-act="'+act+'"><span>'+label+'</span><small>'+sub+'</small><i class="mchev" aria-hidden="true">'+IC.right+'</i></button></li>'}
function menuSheet(){var p=S.profile||{},n=Object.keys(REF).length,seen=Object.keys(uncSeen()).length,gd=weekGames(D.monday(D.today())).filter(Boolean).length;
  openSheet('<div class="sbody msheet"><h2 class="disp">Menu</h2>'+menuSum()+
    '<section class="mgrp mopen"><h3 class="msec">Your plan</h3><ul class="mlist">'+mrow('medit','Edit plan',(MODES[p.mode]?esc(MODES[p.mode].n):'Format')+' · '+(weekly()?'games change weekly':gd+' game'+(gd===1?'':'s')+' a week'))+mrow('mstop','Stop and get checked','Warning signs, sick days, heart check')+mrow('munc','Hall of Unc',seen+' of '+UNC.length+' unlocked')+(wrCycle()?mrow('wrap','Cycle recap','Cycle '+wrCycle().c.n):'')+'</ul></section>'+
    '<section class="mgrp mopen"><h3 class="msec">App and data</h3><ul class="mlist">'+mrow('mhome','Save to Home Screen',isStandalone()?'Done':'Keeps your data safe')+mrow('mbk','Back up or restore','Save or load a copy')+'</ul></section>'+
    '<section class="mgrp mopen"><h3 class="msec">About</h3><ul class="mlist">'+mrow('mres','Research and studies',n+' sources')+mrow('mintro','Replay intro','Preview only')+mrow('mabout','About Second Half','Why it exists')+'</ul></section>'+
    '<p class="mnote">Training guidance, not medical advice.</p></div>','Menu')}
function menuToggle(open){if(open===false){if(!sheet.hidden&&panel.getAttribute('aria-label')==='Menu')closeSheet();return}menuSheet()}
document.addEventListener('click',function(e){var m=$('#hmenu');if(m&&!m.hidden&&!e.target.closest('.mwrapr'))menuToggle(false)},true);
try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persisted().then(function(p){if(!p)navigator.storage.persist()}).catch(function(){})}catch(e){}

/* ---- TIMER for time-based exercises ---- */
function tParse(dose){
  dose=String(dose||'');if(/best of/i.test(dose))return null;
  var m=/(\d+)\s*×\s*(\d+)\s*s\b/.exec(dose),secs=0,rounds=1;
  // Sets of reps ("3 × 15, 3 seconds up") get no timer: the seconds there are the pace of each rep, not a hold.
  if(!m&&/\d+\s*×\s*\d+(?!\d)(?!\s*(?:s|sec|seconds?|min)\b)/.test(dose))return null;
  var mm=!m&&/(\d+)\s*×\s*(\d+)\s*min\b/.exec(dose); // "4 × 4 min hard, 3 min easy jog": rounds of minutes
  if(m){rounds=+m[1];secs=+m[2]}
  else if(mm){rounds=+mm[1];secs=+mm[2]*60}
  else if((m=/(\d+)\s*(?:to\s*\d+\s*)?s(?:ec|econds?)?\b/.exec(dose))&&!/min/.test(dose)){secs=+m[1]}
  else if((m=/(\d+)\s*(?:to\s*\d+\s*)?min\b/.exec(dose))){secs=+m[1]*60}
  else return null;
  if(!secs||secs>5400)return null;
  if(/each (leg|side|arm)/.test(dose)&&m&&/×/.test(dose))rounds*=2;
  return {secs:secs,rounds:Math.min(rounds,30)};
}
/* timer spec for one plan item (Dec 2026, Ben picked the work and rest timer):
   wr   = work then rest, runs by itself round after round (ball and bike intervals)
   rest = distance reps: run the rep, tap, and the rest counts down (tempo runs, sprints, shuttles)
   else = plain holds and timed blocks, as before */
var RESTX={tempo:1,accel:1,shuttle:1};
function tRest(it){var mn=/(\d+)\s*min\s*(?:easy|walking rest|between)/.exec(it.dose||'');if(mn&&+mn[1]>=1&&+mn[1]<=10)return +mn[1]*60;
  var m=/(\d+)\s*s(?:ec|econds?)?\s*(?:easy|walking rest|between)/.exec(it.dose||'')||/(\d+)\s*s(?:ec|econds?)?\s*(?:walking rest|between)/.exec(it.note||'')||/walk back (\d+)\s*s/i.exec(it.note||'');
  return m&&+m[1]>=5&&+m[1]<=600?+m[1]:0}
function tSpec(it){if(!it)return null;var P=tParse(it.dose);
  if(P&&P.rounds>1){var r=tRest(it);if(r)return {secs:P.secs,rounds:P.rounds,rest:r,kind:'wr'}}
  if(P)return P;
  if(!RESTX[it.ex]||/build-up/i.test(it.dose||''))return null;
  var m=/^(\d+)\s*×\s*\d+\s*m\b/.exec(it.dose||'');if(!m)return null;
  // tempo states its walk-back time; sprints and shuttles get the low end of the guide's 60 to 90 seconds
  var r2=tRest(it)||60;return {secs:r2,rounds:Math.min(+m[1],30),rest:r2,kind:'rest'}}
var TM=null,tmI=0,actx=null;
/* iPhone app hooks: plain window events. native/native.js listens in the app; nothing listens on the web. */
function nat(t,d){try{window.dispatchEvent(new CustomEvent('sh:'+t,{detail:d||{}}))}catch(e){}}
// every upcoming end of the running timer, so the app can schedule lock-screen alerts
function tNat(){var T=TM;if(!T||!T.run||T.done){nat('timer',{id:'g'});return}
  var it=itemByKey(T.key),L=[],t=T.end,ph=T.ph,r=T.round;
  if(T.kind==='wr'){while(L.length<60){if(ph==='work'){if(r>=T.rounds){L.push({at:t,body:'Time. All '+T.rounds+' rounds done.'});break}L.push({at:t,body:'Walk. Round '+r+' of '+T.rounds+' done.'});ph='rest';t+=T.rest*1000}else{r++;L.push({at:t,body:'Go fast. Round '+r+' of '+T.rounds+'.'});ph='work';t+=T.secs*1000}}}
  else if(T.kind==='rest')L.push({at:t,body:'Rest done. Go: rep '+(r+1)+'.'});
  else L.push({at:t,body:r<T.rounds?'Round '+r+' done. Tap the timer for round '+(r+1)+'.':'Time. Tap Done when you are ready.'});
  nat('timer',{id:'g',title:it&&it.nm||'Timer',at:L,live:tLive(T)})}
// the phase on screen now, for the Lock Screen timer (kicker, compact label, one line of guidance, start and end)
function tLive(T){var len=(T.ph==='rest'?T.rest:T.secs)*1000,o={start:T.end-len,end:T.end};
  if(T.kind==='wr'){var w=T.ph==='work';o.kick=(w?'Fast':'Walk')+' \u00b7 round '+T.round+' of '+T.rounds;o.short='R'+T.round+'/'+T.rounds;o.sub=w?(T.round>=T.rounds?'Last round. Finish strong.':'Next: '+mmss(T.rest)+' walk'):'Next: '+mmss(T.secs)+' fast'}
  else if(T.kind==='rest'){o.kick='Rest \u00b7 rep '+(T.round+1)+' of '+T.rounds+' next';o.short='Rest';o.sub='Walk back to the start'}
  else{o.kick=T.rounds>1?'Round '+T.round+' of '+T.rounds:'Timer';o.short=T.rounds>1?'R'+T.round+'/'+T.rounds:'Time';o.sub=T.round<T.rounds?'Then tap for round '+(T.round+1):'Tap Done when time is up'}
  return o}
function mmss(n){n=Math.max(0,Math.ceil(n));return Math.floor(n/60)+':'+('0'+n%60).slice(-2)}
function tState(key){return TM&&TM.key===key?TM:null}
function tLeft(T){return T.run?(T.end-Date.now())/1000:T.left}
function tLabel(key,P){var T=tState(key);if(!T)return P.kind==='rest'?'▶ Rest '+mmss(P.rest)+' · '+P.rounds+' reps':'▶ '+mmss(P.secs)+(P.rounds>1?' · '+P.rounds+' rounds':'');
  if(P.kind&&!T.done){if(T.ph==='go')return '▶ Rep '+T.round+'/'+T.rounds;return (T.run?'⏸ ':'▶ ')+(T.ph==='rest'?'Rest ':'')+mmss(tLeft(T))+' · '+T.round+'/'+T.rounds}
  if(T.done)return '✓ Time'+(T.rounds>1?' · '+T.rounds+' rounds':'');
  var left=T.run?(T.end-Date.now())/1000:T.left;
  return (T.run?'⏸ ':'▶ ')+mmss(left)+(T.rounds>1?' · '+T.round+'/'+T.rounds:'')}
function tChip(it){if(!it.key)return '';var P=tSpec(it);if(!P)return '';var T=tState(it.key);
  return '<button type="button" class="tmr'+(T&&T.run?' run':'')+(T&&T.done?' fin':'')+'" data-act="tmr" data-k="'+esc(it.key)+'" data-tmr="'+esc(it.key)+'" aria-label="Timer">'+esc(tLabel(it.key,P))+'</button>'}
function tDots(T,P){var n=P.rounds,d=T?(T.done?n:T.ph==='rest'?T.round:T.round-1):0,h='';for(var i=0;i<n;i++)h+='<b class="'+(i<d?'on':'')+'"></b>';return '<span class="gtr" aria-hidden="true">'+h+'</span>'}
function tBig(it){if(!it.key)return '';var P=tSpec(it);if(!P)return '';var T=tState(it.key);
  if(P.kind){
    var ph=T&&!T.done?T.ph:null,left=T&&!T.done?tLeft(T):(P.kind==='wr'?P.secs:P.rest),wr=P.kind==='wr',last=T&&T.round>=P.rounds;
    var kick=T&&T.done?(wr?'All '+P.rounds+' rounds done':'All '+P.rounds+' reps done'):wr?(ph==='rest'?'Walk':'Fast')+' · round '+(T?T.round:1)+' of '+P.rounds:(ph==='rest'?'Rest':'Run')+' · rep '+(T?T.round:1)+' of '+P.rounds;
    var big=T&&T.done?'✓':ph==='go'||(!T&&!wr)?'GO':mmss(left);
    var sub=T&&T.done?'Time done. Tap Done when ready.':
      wr?(!T?'Tap to start. Rest runs on its own.':!T.run?'Paused. Tap to carry on.':ph==='rest'?'Next: round '+(T.round+1)+', '+mmss(P.secs)+' fast':last?'Last round. Finish strong.':'Next: '+mmss(P.rest)+' rest'):
      (ph==='rest'?(T.run?'Next: rep '+(T.round+1)+' when it hits zero':'Paused. Tap to carry on.'):last?'Last rep. Tap when you finish it.':'Run the rep, then tap to start '+mmss(P.rest)+' rest');
    var cls=T&&T.done?' fin':ph==='rest'?' rest':T&&(T.run||ph==='go'&&T.round>1)?' run':'',full=ph==='rest'?P.rest:P.secs,pc=T&&!T.done&&ph!=='go'?Math.round((1-left/full)*100):T&&T.done?100:0;
    return '<button type="button" class="gtmr gtwr'+cls+'" data-act="tmr" data-k="'+esc(it.key)+'" data-tmrb="'+esc(it.key)+'"><span class="gtk">'+esc(kick)+'</span><span class="gtd">'+big+'</span><span class="gts">'+esc(sub)+'</span>'+tDots(T,P)+'<i style="width:'+pc+'%"></i></button>'}
  var left=T?tLeft(T):P.secs;
  return '<button type="button" class="gtmr'+(T&&T.run?' run':'')+(T&&T.done?' fin':'')+'" data-act="tmr" data-k="'+esc(it.key)+'" data-tmrb="'+esc(it.key)+'"><span class="gtd">'+(T&&T.done?'✓':mmss(left))+'</span><span class="gts">'+(T&&T.done?'Time done. Tap Done when ready.':(T&&T.run?'Tap to pause':'Tap to start')+(P.rounds>1?' · round '+(T?T.round:1)+' of '+P.rounds:''))+'</span><i style="width:'+(T?Math.round((1-left/P.secs)*100):0)+'%"></i></button>'}
function beep(f,d){if(S.flags.snd==='off')return;try{actx=actx||new (window.AudioContext||window.webkitAudioContext)();var o=actx.createOscillator(),g=actx.createGain();o.type=S.flags.snd==='soft'?'sine':'square';o.frequency.value=f;o.connect(g);g.connect(actx.destination);g.gain.setValueAtTime(.0001,actx.currentTime);g.gain.exponentialRampToValueAtTime(S.flags.snd==='soft'?.25:.6,actx.currentTime+.02);g.gain.exponentialRampToValueAtTime(.0001,actx.currentTime+d);o.start();o.stop(actx.currentTime+d+.05)}catch(e){}}
/* loud alarm: a generated WAV played through an audio element, so it is louder than a beep and plays as media */
var alarmEl=null;
function alarmWav(){
  // a bright, pleasant three-note chime (C6, E6, G6, then a held C7), bell-like decay
  var sr=22050,notes=[[1046.5,0,.9],[1318.5,.16,.9],[1568,.32,.9],[2093,.5,1.4]],dur=2.0,n=Math.round(dur*sr),buf=new ArrayBuffer(44+n*2),v=new DataView(buf),mix=new Float32Array(n);
  notes.forEach(function(nt){var st=Math.round(nt[1]*sr),len=Math.round(nt[2]*sr);for(var i=0;i<len&&st+i<n;i++){var t=i/sr,env=Math.min(1,i/90)*Math.exp(-t*4.2),x=Math.sin(2*Math.PI*nt[0]*t)+.35*Math.sin(2*Math.PI*nt[0]*2*t)+.12*Math.sin(2*Math.PI*nt[0]*3*t);mix[st+i]+=x*env*.42}});
  function w(o,str){for(var i=0;i<str.length;i++)v.setUint8(o+i,str.charCodeAt(i))}
  w(0,'RIFF');v.setUint32(4,36+n*2,true);w(8,'WAVE');w(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,sr,true);v.setUint32(28,sr*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);w(36,'data');v.setUint32(40,n*2,true);
  for(var k=0;k<n;k++)v.setInt16(44+k*2,Math.max(-1,Math.min(1,mix[k]))*32767,true);
  return URL.createObjectURL(new Blob([buf],{type:'audio/wav'}));
}
var silentUrl=null,chimeUrl=null;
function silentWav(){var sr=8000,n=400,buf=new ArrayBuffer(44+n*2),v=new DataView(buf);function w(o,str){for(var i=0;i<str.length;i++)v.setUint8(o+i,str.charCodeAt(i))}
  w(0,'RIFF');v.setUint32(4,36+n*2,true);w(8,'WAVE');w(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,sr,true);v.setUint32(28,sr*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);w(36,'data');v.setUint32(40,n*2,true);
  return URL.createObjectURL(new Blob([buf],{type:'audio/wav'}))}
// unlock the audio element during the tap with a tiny silent clip, so starting a timer makes no sound
function alarmPrime(){if(S.flags.snd==='off'||S.flags.snd==='soft')return;try{if(!alarmEl){alarmEl=new Audio();alarmEl.preload='auto'}if(alarmEl.__primed)return;alarmEl.__primed=1;silentUrl=silentUrl||silentWav();alarmEl.src=silentUrl;var p=alarmEl.play();if(p&&p.catch)p.catch(function(){})}catch(e){}}
/* ---- app sounds: small rewards that answer a tap, never on their own ---- */
var SFX={buf:{},last:{},crowdAt:0,loading:null};
var CROWD={league_walk:1,league_roar:1,pickup_walk:1,pickup_played:1,legs_ohh:1,celebrate:1};
var SFX_ON=typeof SFXD!=='undefined';
function sfxMode(){return SFX_ON?(S.flags.sfx||'on'):'off'}
function sfxCtx(){try{actx=actx||new (window.AudioContext||window.webkitAudioContext)();if(actx.state==='suspended')actx.resume()}catch(e){}return actx}
function sfxSession(t){try{if(navigator.audioSession&&navigator.audioSession.type!==t)navigator.audioSession.type=t}catch(e){}}
function sfxLoad(){
  if(SFX.loading)return SFX.loading;var c=sfxCtx();if(!c||typeof SFXD==='undefined')return Promise.resolve();
  SFX.loading=Promise.all(Object.keys(SFXD).map(function(n){return Promise.all(SFXD[n].map(function(b,i){
    var bin=atob(b),u=new Uint8Array(bin.length);for(var j=0;j<bin.length;j++)u[j]=bin.charCodeAt(j);
    return new Promise(function(res){try{var p=c.decodeAudioData(u.buffer,function(x){res(x)},function(){res(null)});if(p&&p.then)p.then(res,function(){res(null)})}catch(e){res(null)}}).then(function(x){if(x){(SFX.buf[n]=SFX.buf[n]||[])[i]=x}})}))}));
  return SFX.loading}
function sfx(name,opt){
  opt=opt||{};var m=sfxMode();if(m==='off')return;
  if(CROWD[name]&&gym&&!gym.hidden)name='finish';
  if(name==='tap'){sfxTap(m);return}
  var c=sfxCtx();if(!c)return;sfxSession('ambient');
  sfxLoad().then(function(){
    var L=(SFX.buf[name]||[]).filter(Boolean);if(!L.length)return;
    var i=L.length>1?(SFX.last[name]===0?1:SFX.last[name]===1?0:Math.floor(Math.random()*L.length)):0;SFX.last[name]=i;
    var src=c.createBufferSource(),g=c.createGain();src.buffer=L[i];
    src.playbackRate.value=CROWD[name]?0.96+Math.random()*0.08:1;
    g.gain.value=(m==='quiet'?0.4:1)*(opt.gain||1);src.connect(g);g.connect(c.destination);
    if(CROWD[name]){var o=SFX.cur;if(o){try{o.g.gain.setTargetAtTime(0,c.currentTime,0.06);o.s.stop(c.currentTime+0.4)}catch(e){}}SFX.cur={s:src,g:g}}
    src.start();
  });
}
// a soft "tock", like the inside of the foot on a ball: built live so it lands with the tap
function sfxTap(m){var c=sfxCtx();if(!c)return;sfxSession('ambient');try{var t=c.currentTime,o=c.createOscillator(),g=c.createGain(),f=c.createBiquadFilter();
  o.type='sine';o.frequency.setValueAtTime(320,t);o.frequency.exponentialRampToValueAtTime(150,t+0.05);
  g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime((m==='quiet'?0.18:0.45),t+0.004);g.gain.exponentialRampToValueAtTime(0.0001,t+0.12);
  f.type='lowpass';f.frequency.value=1800;o.connect(f);f.connect(g);g.connect(c.destination);o.start(t);o.stop(t+0.14)}catch(e){}}
// first tap on a game day plays the walkout, once per game
function sfxWalk(){if(!UI.mday||UI.date&&UI.date!==D.today())return;var k=D.today(),d=plan(k);if(!d||d.role!=='G')return;
  var f='sfxw',seen='';try{seen=localStorage.getItem(f)||''}catch(e){}if(seen===k)return;try{localStorage.setItem(f,k)}catch(e){}
  sfx(d.type==='league'?'league_walk':'pickup_walk')}
document.addEventListener('pointerdown',function(){if(sfxMode()!=='off'){sfxLoad();try{if(UI.tab==='today'&&$('#setup').hidden)sfxWalk()}catch(e){}}},true);
function alarm(){if(S.flags.snd==='off')return;sfxSession('auto');if(S.flags.snd==='soft'){beep(1046,.35);return}try{chimeUrl=chimeUrl||alarmWav();if(!alarmEl)alarmEl=new Audio();alarmEl.src=chimeUrl;alarmEl.muted=false;alarmEl.currentTime=0;var p=alarmEl.play();if(p&&p.catch)p.catch(function(){beep(1046,.5)})}catch(e){beep(1046,.5)}}
function tTap(key){
  alarmPrime();
  var it=itemByKey(key);if(!it)return;var P=tSpec(it);if(!P)return;
  try{actx=actx||new (window.AudioContext||window.webkitAudioContext)();if(actx.state==='suspended')actx.resume()}catch(e){}
  var T=tState(key),now=Date.now();
  if(!T||T.done){TM=T={key:key,kind:P.kind||'',secs:P.secs,rest:P.rest||0,rounds:P.rounds,round:1,ph:P.kind==='rest'?'go':'work',left:P.kind==='rest'?P.rest:P.secs,run:false,done:false,last3:4}}
  // distance reps: a tap on GO means the rep is done, so the rest starts (or, after the last rep, the exercise is done)
  if(T.kind==='rest'&&T.ph==='go'){
    if(T.round>=T.rounds){T.done=true;T.run=false;T.left=0;toast('All reps done. Tap Done when you are ready.');tPaint();return}
    T.ph='rest';T.left=T.rest;T.last3=4;T.end=now+T.left*1000;T.run=true;beep(660,.12);tPaint();tNat();if(!tmI)tmI=setInterval(tTick,200);return}
  if(T.run){T.left=Math.max(0,(T.end-now)/1000);T.run=false}
  else{T.end=now+T.left*1000;T.run=true;beep(660,.12)}
  tPaint();tNat();if(!tmI)tmI=setInterval(tTick,200);
}
function tTick(){
  var T=TM;if(!T||!T.run){clearInterval(tmI);tmI=0;return}
  var now=Date.now(),ph0=T.ph+T.round;
  // phases that ended while the phone was locked: catch up quietly, then alarm once
  while(T.kind==='wr'&&T.end<=now&&T.round<T.rounds&&T.end+(T.ph==='work'?T.rest:T.secs)*1000<=now){if(T.ph==='work'){T.ph='rest';T.left=T.rest}else{T.ph='work';T.round++;T.left=T.secs}T.end+=T.left*1000}
  if(ph0!==T.ph+T.round)tNat();
  var left=(T.end-now)/1000;
  if(left<=3&&left>0&&Math.ceil(left)<T.last3){T.last3=Math.ceil(left);beep(880,.08)}
  if(left<=0){
    alarm();nat('haptic',{k:'turn'});try{navigator.vibrate&&navigator.vibrate([300,100,300,100,300])}catch(e){}
    if(T.kind==='wr'&&T.round<T.rounds){var nw=T.end;if(T.ph==='work'){T.ph='rest';T.left=T.rest}else{T.ph='work';T.round++;T.left=T.secs}T.end=nw+T.left*1000;T.last3=4;tPaint();tNat();return}
    if(T.kind==='rest'){T.round++;T.ph='go';T.run=false;T.left=T.rest;T.last3=4;toast('Rest done. Go: rep '+T.round+'.')}
    else if(T.round<T.rounds){T.round++;T.left=T.secs;T.run=false;T.last3=4;toast('Round '+(T.round-1)+' done. Tap the timer for round '+T.round+'.')}
    else{T.run=false;T.done=true;T.left=0;toast('Time. Tap Done when you are ready.')}
    tNat();
  }
  tPaint();
}
function tPaint(){
  if(!TM)return;var it=itemByKey(TM.key);if(!it)return;var P=tSpec(it);if(!P)return;
  $$('[data-tmr="'+CSS.escape(TM.key)+'"]').forEach(function(b){b.textContent=tLabel(TM.key,P);b.classList.toggle('run',!!TM.run);b.classList.toggle('fin',!!TM.done)});
  $$('[data-tmrb="'+CSS.escape(TM.key)+'"]').forEach(function(b){b.outerHTML=tBig(it)});
}
/* after a check-off: move on to the next exercise */
function nextAfter(key){
  var k=key.split('|')[0],d=plan(k);if(!d)return null;var L=d.list.filter(function(it){return !it.game&&!it.tip&&!it.opt}),i=-1;
  L.forEach(function(it,j){if(it.key===key)i=j});
  for(var n=1;n<=L.length;n++){var c=L[(i+n)%L.length];if(c&&!S.log[c.key])return c}return null}
function listAdvance(key){
  if(S.log[key]!==1)return;var nx=nextAfter(key);if(!nx)return;
  var row=document.querySelector('.item[data-k="'+CSS.escape(nx.key)+'"]')||(function(){var b=document.querySelector('[data-act="ck"][data-k="'+CSS.escape(nx.key)+'"]');return b&&b.closest('.item')})();
  if(!row)return;setTimeout(function(){row.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'center'});row.classList.remove('nextup');void row.offsetWidth;row.classList.add('nextup')},420);
}
function gymAfter(key){
  if(!gym||gym.hidden)return false;var L=gymItems(GYM.k),cur=L[GYM.i];
  if(!cur||cur.key!==key||S.log[key]!==1){gymRender();return true}
  var nx=nextUndone(L,GYM.i);if(nx<0){setTimeout(function(){closeGym();afterCheck(key,null)},450);return true}
  setTimeout(function(){GYM.i=nx;gymRender('r')},300);return true;
}

/* ---- warm-up: four moves, each on its own screen, inside one exercise ---- */
var WSUB=[{n:'Easy jog',fig:'zone2',d:'3 min',secs:180,cue:'Easy, conversation pace. Just get warm.'},
  {n:'High-knee march',fig:'warmup',d:'30 s',secs:30,cue:'Knees up to hip height, arms swinging.'},
  {n:'Leg swings',fig:'legswing',d:'10 each leg, each way',cue:'Swing loose and easy, front to back, then side to side. Hold a wall if you need it.'},
  {n:'Build-up runs',fig:'accel',d:'3 \u00d7 30 m',runs:3,cue:'Start easy, reach about 80% by the end. Walk back to the start.'}];
var WT2=null;
function wsTimer(){var w=WSUB[GYM.sub||0],T=WT2&&WT2.i===GYM.sub&&WT2.key===GYM.key?WT2:null,left=T?T.left:w.secs,m=Math.floor(Math.ceil(left)/60),sec=Math.ceil(left)%60;
  return '<button type="button" class="gtmr'+(T&&T.run?' run':'')+(T&&T.done?' fin':'')+'" data-act="wstmr"><span class="gtd">'+m+':'+(sec<10?'0':'')+sec+'</span><span class="gts">'+(T&&T.done?'Time. Tap Next move.':T&&T.run?'Tap to pause':T&&left<w.secs?'Tap to resume':'Tap to start')+'</span><i style="width:'+Math.round((1-left/w.secs)*100)+'%"></i></button>'}
function wsTick(){if(!WT2||!WT2.run)return;var now=Date.now();WT2.left=Math.max(0,WT2.left-(now-WT2.t)/1000);WT2.t=now;
  if(WT2.left<=0){WT2.run=false;WT2.done=true;clearInterval(WT2.iv);nat('timer',{id:'w'});nat('haptic',{k:'turn'});try{alarm();navigator.vibrate&&navigator.vibrate([300,100,300])}catch(e){}}
  var b=gym&&$('[data-act="wstmr"]',gym);if(b&&WT2.i===GYM.sub)b.outerHTML=wsTimer()}
function wsTap(){var w=WSUB[GYM.sub||0];if(!w.secs)return;
  if(!WT2||WT2.i!==GYM.sub||WT2.key!==GYM.key||WT2.done){if(WT2)clearInterval(WT2.iv);WT2={i:GYM.sub,key:GYM.key,left:w.secs,run:false}}
  WT2.run=!WT2.run;WT2.t=Date.now();clearInterval(WT2.iv);if(WT2.run)WT2.iv=setInterval(wsTick,200);nat('timer',WT2.run?{id:'w',title:w.n,at:[{at:WT2.t+WT2.left*1000,body:'Time. Tap Next move.'}],live:{kick:'Warm-up \u00b7 move '+(GYM.sub+1)+' of '+WSUB.length,short:'Warm',sub:'Then: next move',start:WT2.t+WT2.left*1000-w.secs*1000,end:WT2.t+WT2.left*1000}}:{id:'w'});var b=$('[data-act="wstmr"]',gym);if(b)b.outerHTML=wsTimer()}
function wsStop(){if(WT2){clearInterval(WT2.iv);WT2=null;nat('timer',{id:'w'})}}

/* ---- speed test: log 3 tries in the guide, plus a big-button stopwatch ---- */
var TLIM={d10:[1.2,4.5,'1.95','10 m'],d20:[2.4,7,'3.40','20 m'],a5105:[3.5,9,'5.10','5-10-5']};
var TFIELD={test20:'d20',test5105:'a5105'};
function testSlot(key){if(key){var dk=key.split('|')[0],d=plan(dk);if(d)return {n:d.cyc.n,sl:d.wk===3?'re':'base'}}var c=curCyc(),cw=Math.floor(D.diff(c.start,D.today())/7);return {n:c.n,sl:UI.tslot||(cw>=3?'re':'base')}}
function tlogBox(id,key){var tt=TFIELD[id];if(!tt||!S.profile||!S.cyc.length)return '';var ts=testSlot(key),R=(S.tests[ts.n]||{})[ts.sl]||{},tr=R['t_'+tt]||[],best=R[tt];
  var bi=-1,bv=1e9;tr.forEach(function(v,i){if(v!=null&&v<bv){bv=v;bi=i}});
  return '<div class="tlog" data-test="'+tt+'" data-n="'+ts.n+'" data-sl="'+ts.sl+'" data-id="'+id+'"'+(key?' data-k="'+esc(key)+'"':'')+'><div class="kick">'+(ts.sl==='re'?'Week 4 retest':'Week 1 baseline')+'</div><h3 class="disp">Log your tries</h3>'+
    '<div class="tries">'+[0,1,2].map(function(i){var v=tr[i];return '<label class="'+(i===bi?'best':'')+'"><span>Try '+(i+1)+'</span><span class="tin2"><input class="trin" data-i="'+i+'" inputmode="decimal" autocomplete="off" placeholder="'+TLIM[tt][2]+'" value="'+(v!=null?v.toFixed(2):'')+'" aria-label="Try '+(i+1)+' time in seconds"><small>s</small></span></label>'}).join('')+'</div>'+
    '<div class="terr" role="alert"></div><p class="tbest">'+(best!=null?'Best so far: <b>'+best.toFixed(2)+' s</b>. Saved as your '+(ts.sl==='re'?'week\u00a04':'week\u00a01')+'\u00a0time.':'Your best try is the one that counts.')+'</p>'+
    '<button type="button" class="btn blue" data-act="swopen2">'+icon('watch')+'<span>Open stopwatch</span></button></div>'}
function tryPut(b,i,v){var n=+b.getAttribute('data-n'),sl=b.getAttribute('data-sl'),tt=b.getAttribute('data-test'),key=b.getAttribute('data-k'),id=b.getAttribute('data-id');
  var T=S.tests[n]=S.tests[n]||{},R=T[sl]=T[sl]||{},tr=(R['t_'+tt]||[null,null,null]).slice(0,3);while(tr.length<3)tr.push(null);
  var prev=R[tt];tr[i]=v==null?null:Math.round(v*100)/100;R['t_'+tt]=tr;var ok=tr.filter(function(z){return z!=null});
  if(ok.length){R[tt]=Math.min.apply(null,ok);R.date=D.today();if(key){S.log[key]=1;S.last=D.today()}if(v!=null)an('speed_test_logged',{test:tt})}else{delete R[tt];delete R['t_'+tt]}
  save();var L=TLIM[tt];
  if(R[tt]!=null&&R[tt]!==prev){var msg=L[3]+' best: '+R[tt].toFixed(2)+' s.';if(sl==='re'&&T.base&&T.base[tt]){var dd=T.base[tt]-R[tt];msg=L[3]+': '+Math.abs(dd).toFixed(2)+' s '+(dd>=0?'faster':'slower')+' than week 1.';if(dd>0&&(prev==null||R[tt]<prev))celebrate([{type:'pb',t:tt==='a5105'?'5-10-5':L[3]+' sprint',v:R[tt],d:dd}])}toast(msg);checkAch()}
  var st=panel.scrollTop;if(!sheet.hidden){exSheet(id,key||undefined);panel.scrollTop=st}
}
var SW=null,swEl=null;
function swOpen(b){var tt=b.getAttribute('data-test'),tr=$$('.trin',b).map(function(x){return x.value.trim()}),i=tr.indexOf('');if(i<0)i=2;
  SW={b:b,tt:tt,i:i,run:false,el:0,t0:0,raf:0};
  if(!swEl){swEl=document.createElement('div');swEl.className='swatch';swEl.setAttribute('role','dialog');swEl.setAttribute('aria-modal','true');swEl.setAttribute('aria-label','Stopwatch');document.body.appendChild(swEl)}
  swEl.hidden=false;swPaint()}
function swFmt(ms){return (ms/1000).toFixed(2)}
function swPaint(){if(!SW)return;var tt=SW.tt,nm=tt==='a5105'?'5-10-5 shuttle':TLIM[tt][3]+' sprint',stopped=!SW.run&&SW.el>0;
  var tr=$$('.trin',SW.b).map(function(x){var v=parseFloat(x.value);return isNaN(v)?null:v}),others=tr.filter(function(v,j){return v!=null&&j!==SW.i}),t=SW.el/1000,nb=stopped&&others.length>0&&others.every(function(v){return t<v});
  swEl.className='swatch'+(SW.run?' run':'');
  swEl.innerHTML='<div class="swtop"><span>'+esc(nm)+' \u00b7 Try '+(SW.i+1)+' of 3</span><button type="button" class="swx" data-act="swclose" aria-label="Close stopwatch">'+IC.x+'</button></div>'+
    '<div class="swtm" aria-live="off">'+swFmt(SW.el)+'<small> s</small></div>'+
    (stopped?'<p class="swnb">'+(nb?'New best of your tries':'\u00a0')+'</p><div class="swrow"><button type="button" class="btn ghost" data-act="swredo">Redo</button><button type="button" class="btn blue" data-act="swsave">Save try '+(SW.i+1)+'</button></div>':
      '<button type="button" class="swbig" data-act="swgo">'+(SW.run?'Stop':'Start')+'</button>')+
    '<p class="swhint">'+(SW.run?'Tap anywhere on the blue to stop.':stopped?'Your best of the 3 tries is the one that counts.':'Hand the phone to a friend at the finish. They tap Start on your first move and Stop as your chest crosses the line.')+'</p>';
}
function swTick(){if(!SW||!SW.run)return;SW.el=performance.now()-SW.t0;var e=$('.swtm',swEl);if(e)e.firstChild.nodeValue=swFmt(SW.el);SW.raf=requestAnimationFrame(swTick)}
function swGo(){if(!SW)return;if(SW.run){SW.el=performance.now()-SW.t0;SW.run=false;cancelAnimationFrame(SW.raf);sfx('tap');swPaint();return}
  SW.run=true;SW.el=0;SW.t0=performance.now();swPaint();SW.raf=requestAnimationFrame(swTick)}
function swClose(){if(SW)cancelAnimationFrame(SW.raf);SW=null;if(swEl){swEl.hidden=true;swEl.textContent=''}}

/* ---- GYM MODE: one exercise at a time ---- */
var GYM={k:null,i:0},gym=null,wake=null;
function gymItems(k){var d=plan(k);return d?d.list.filter(function(it){return !it.game&&!it.tip&&!it.opt&&EX[it.ex]}):[]}
function nextUndone(L,from){for(var n=1;n<=L.length;n++){var j=(from+n)%L.length;if(!S.log[L[j].key])return j}return -1}
function openGym(k){
  var L=gymItems(k);if(!L.length)return;
  var first=0;for(var i=0;i<L.length;i++)if(!S.log[L[i].key]){first=i;break}
  GYM={k:k,i:first,last:document.activeElement};
  if(!gym){gym=document.createElement('div');gym.id='gym';gym.className='gym';gym.setAttribute('role','dialog');gym.setAttribute('aria-modal','true');gym.setAttribute('aria-label','Workout');document.body.appendChild(gym)}
  gym.hidden=false;document.body.style.overflow='hidden';requestAnimationFrame(function(){gym.classList.add('on')});
  nat('awake',{id:'gym',on:true});
  try{if(navigator.wakeLock)navigator.wakeLock.request('screen').then(function(w){wake=w}).catch(function(){})}catch(e){}
  gymRender();
}
function closeGym(){
  if(!gym||gym.hidden)return;
  gym.classList.remove('on');document.body.style.overflow='';
  try{if(wake){wake.release();wake=null}}catch(e){}
  nat('awake',{id:'gym',on:false});
  FIG.unmountWithin(gym);setTimeout(function(){if(!gym.classList.contains('on')){gym.hidden=true;gym.innerHTML=''}},300);
  setTimeout(function(){if(CHELD.length&&!gymOn())celebrate([])},350);
  var y=scrollY;render();scrollTo(0,y);
}
function gymRender(dir){
  if(!dir||dir==='r'||dir==='l')UI.weff=null;
  var L=gymItems(GYM.k);if(!L.length){closeGym();return}
  if(GYM.i>=L.length)GYM.i=L.length-1;
  var it=L[GYM.i],x=EX[it.ex],v=S.log[it.key],d=plan(GYM.k),nd=L.filter(function(z){return S.log[z.key]===1}).length;
  if(GYM.key!==it.key){GYM.key=it.key;GYM.sub=dir==='l'&&it.ex==='warmup'?WSUB.length-1:0;GYM.runs=[];wsStop()}
  var ws=it.ex==='warmup'&&!it.test?WSUB[GYM.sub||0]:null;
  var nx=nextUndone(L,GYM.i),up=nx>=0&&nx!==GYM.i?L[nx]:null;
  var seg=L.map(function(z,j){var w=S.log[z.key];if(ws&&j===GYM.i)return '<i class="sub">'+WSUB.map(function(q,qi){return '<em class="'+(w===1||qi<GYM.sub?'d':'')+(qi===GYM.sub?' c':'')+'"></em>'}).join('')+'</i>';return '<i class="'+(w===1?'d':w===2?'s':'')+(j===GYM.i?' c':'')+'"></i>'}).join('');
  var body='';
  if(it.test){var sl=d.wk===3?'re':'base',n=d.cyc.n,cur=S.tests[n]&&S.tests[n][sl]&&S.tests[n][sl][it.test];
    body='<form class="tin" data-k="'+esc(it.key)+'" data-test="'+it.test+'" data-sl="'+sl+'" data-n="'+n+'"><label class="sr" for="g'+it.test+'">Best time in seconds</label><input id="g'+it.test+'" inputmode="decimal" autocomplete="off" placeholder="'+(it.test==='d20'?'3.40':it.test==='d10'?'1.95':'5.10')+'" value="'+(cur||'')+'"><span>s</span><button type="submit" class="btn sm '+(cur?'ghost':'blue')+'">'+(cur?'Update':'Save time')+'</button></form><div class="terr" role="alert"></div>'}
  gym.innerHTML='<div class="gin"><div class="gtop"><button type="button" class="gx" data-act="gclose" aria-label="Close workout">×</button><div class="gseg" aria-hidden="true">'+seg+'</div><span class="gct">'+(GYM.i+1)+' / '+L.length+'</span></div>'+
    '<div class="gmain'+(dir?' in'+dir:'')+'"><div class="gfig"><svg data-fig="'+it.ex+'" aria-hidden="true"></svg>'+(v===1?'<span class="gdone">'+IC.check+' Done</span>':v===2?'<span class="gdone sk">Skipped</span>':'')+'</div>'+
    (ws?'<div class="gtx"><div class="wsk">Warm-up \u00b7 '+(GYM.sub+1)+' of '+WSUB.length+'</div><h2 class="disp">'+esc(ws.n)+'</h2><div class="gdose">'+esc(ws.d)+'</div>'+stChip(ws.d,'')+(ws.secs?wsTimer():'')+(ws.runs?'<div class="wruns" role="group" aria-label="Build-up runs">'+[0,1,2].map(function(r){var on=!!(GYM.runs||[])[r];return '<button type="button" class="'+(on?'d':'')+'" data-act="wsrun" data-v="'+r+'" aria-pressed="'+on+'">'+(r+1)+'<span>'+(on?'Done':'Tap after')+'</span></button>'}).join('')+'</div>':'')+'<p class="gcue">'+esc(ws.cue)+'</p>':
    '<div class="gtx"><h2 class="disp">'+esc(it.nm||x.n)+'</h2><div class="gdose">'+esc(it.dose)+'</div>'+stChip(it.dose,it.ex)+(it.extra?'<div class="gxd"><span class="ftag">Extra dose</span></div>':'')+(it.note?'<p class="gnote">'+rich(it.note,it.ex)+'</p>':'')+body+tBig(it))+(ws?'':wBox(it,GYM.k)+'<div class="gsw">'+srtChip(it,GYM.k)+swBtn(it,GYM.k)+'</div>'+
    '<p class="gcue">'+rich(x.cue,it.ex)+'</p>')+
    '<details class="gsteps"><summary>How to do it</summary><ol>'+x.s.map(function(t){return '<li>'+rich(t,it.ex)+'</li>'}).join('')+'</ol><button type="button" class="link sm" data-act="ex" data-ex="'+it.ex+'" data-k="'+esc(it.key)+'">Full guide</button></details></div></div>'+
    '<div class="gfoot">'+(ws&&GYM.sub<WSUB.length-1?'<div class="gup">Up next · <b>'+esc(WSUB[GYM.sub+1].n)+'</b></div>':up?'<div class="gup">Up next · <b>'+esc(EX[up.ex].n)+'</b></div>':nd===L.length?'<div class="gup">All done. Nice work.</div>':'')+
    '<div class="gact"><button type="button" class="btn ghost gnav" data-act="gprev" aria-label="Previous"'+(GYM.i===0&&!(ws&&GYM.sub>0)?' disabled':'')+'>'+IC.left+'</button>'+
    (ws&&GYM.sub<WSUB.length-1?'<button type="button" class="btn blue gok" data-act="wsnext">Next move</button>':'<button type="button" class="btn blue gok" data-act="gdone">'+(v===1?'Undo':'Done')+'</button>')+
    '<button type="button" class="btn ghost gnav" data-act="gnext" aria-label="Next"'+(GYM.i===L.length-1&&!(ws&&GYM.sub<WSUB.length-1)?' disabled':'')+'>'+IC.right+'</button></div>'+
    (v===1?'':'<button type="button" class="link xs gskip" data-act="gskip">'+(v===2?'Unskip':'Skip this one')+'</button>')+'</div></div>';
  var sv=$('svg[data-fig]',gym);FIG.unmountWithin(gym);FIG.mount(sv,(ws&&MOVES[ws.fig])||MOVES[it.ex]||MOVES.warmup,{observe:false});
  if(!S.seen[it.ex]){S.seen[it.ex]=1;save();setTimeout(checkAch,400)}
  var ok=$('.gok',gym);if(ok)ok.focus({preventScroll:true});
}
function gymMark(val){
  var L=gymItems(GYM.k),it=L[GYM.i];if(!it)return;
  var cur=S.log[it.key];
  if(val===1&&cur===1){toggle(it.key,0);gymRender();return}
  if(val===2&&cur===2){toggle(it.key,0);gymRender();return}
  if(val===1&&logKind(it)){var wb=$('.wbox',gym);if(wb)logSave(it.ex,GYM.k,wRead(wb))}
  toggle(it.key,val);if(val===1)sfx('tap');
  if(val===1){var b=$('.gok',gym);if(b){var r=b.getBoundingClientRect();burst(r.left+r.width/2,r.top+r.height/2)}}
  var nx=nextUndone(L,GYM.i);
  if(nx<0){var key=it.key;setTimeout(function(){closeGym();afterCheck(key,null)},val===1?450:0);return}
  setTimeout(function(){GYM.i=nx;gymRender('r')},val===1?260:0);
  checkAch();
}

/* ---- WEEK ---- */
function dials(c){
  var rows=[['Leg day lifts','squat'],['Power','snapdown2'],['Engine','eng'],['Easy run','zone2'],['Nordics','nordic'],['Copenhagen','copenhagen']],out={};
  for(var w=0;w<4;w++){var vals={};for(var d=0;d<7;d++){var dk=D.add(c.start,w*7+d),day=D.build(profAt(dk),c,dk);day.sessions.forEach(function(s){s.items.forEach(function(it){
    if(!it.ex)return;var id=it.ex;
    if(['intervals','tempo'].indexOf(id)>=0&&!vals.eng)vals.eng=it.dose.replace(' fast','');
    if(['skater','squatjump','linehops','pogo'].indexOf(id)>=0&&!vals.snapdown2&&s.id==='H')vals.snapdown2=it.dose.replace(' each way','');
    if(id==='squat'&&s.id==='H'&&!vals.squat)vals.squat=it.dose;
    if(id==='zone2'&&!vals.zone2)vals.zone2=it.dose.replace(/ easy$/,'');
    if((id==='nordic'||id==='copenhagen')&&!vals[id])vals[id]=it.dose.replace(' each side','');
  })})}
  rows.forEach(function(r){(out[r[1]]=out[r[1]]||[])[w]=vals[r[1]]||''})}
  return rows.filter(function(r){return out[r[1]].some(Boolean)}).map(function(r){return [r[0],out[r[1]]]});
}
function viewWeek(){
  var t=D.today(),c=curCyc(),cw=Math.floor(D.diff(c.start,t)/7),hs=c.n===1&&hasHS(),w=UI.week!=null?UI.week:hs&&t<c.start?-1:Math.max(0,Math.min(3,cw));
  if(w<0&&!hs)w=0;
  var mon=D.add(c.start,Math.max(0,w)*7),ph=D.PHASE[Math.max(0,w)];
  var hsn=hs?D.diff(S.flags.since,c.start):0;
  var h='<div class="ph"><span class="pill blue">Cycle '+c.n+(c.intensity>0?' · Ramp up':c.intensity<0?' · Dialed back':'')+(c.focus?' · '+FOCUS[c.focus][0]+' focus':'')+(c.light?' + light '+FOCUS[c.light][0].toLowerCase():'')+(c.focus==='plyo'||c.light==='plyo'?' · Jumps level '+(c.plyo||1):'')+'</span>'+
    (w<0?'<h1 class="disp" style="margin-top:12px">Head start</h1><p>'+(['','One easy day','Two easy days','Three easy days','Four easy days'][hsn])+' to learn the app. Week 1 starts Monday, '+esc(fmtDate(c.start))+', with all four weeks still ahead.</p>':'<h1 class="disp" style="margin-top:12px">Week '+(w+1)+': '+esc(ph.n)+'</h1><p>'+rich(ph.s)+'</p>')+'</div>';
  h+='<div class="wsel'+(hs?' w5':'')+'" role="group" aria-label="Choose week">'+(hs?'<button type="button" data-act="week" data-v="-1" aria-pressed="'+(w<0)+'"><b>HS'+(t<c.start?'<span class="now" aria-label="current week"></span>':'')+'</b><span>Start</span></button>':'')+[0,1,2,3].map(function(i){return '<button type="button" data-act="week" data-v="'+i+'" aria-pressed="'+(i===w)+'"><b>W'+(i+1)+(i===cw&&t>=c.start?'<span class="now" aria-label="current week"></span>':'')+'</b><span>'+D.PHASE[i].n+'</span></button>'}).join('')+'</div>';
  function row(k,d){
    var s=stat(k),dots='';d.list.forEach(function(it){var v=S.log[it.key];dots+='<i class="'+(v===1?'on':v===2?'sk':'')+'"></i>'});
    var sub=d.role==='G'?MODES[S.profile.mode].n:d.sessions.map(function(x){return x.mins?x.mins+' min':''}).filter(Boolean).concat(d.run?[d.run.m+' min'+(d.role==='X'?'':' '+RUNTY[d.run.t].n.toLowerCase())+(S.run[k]?' ✓':'')]:[]).join(' + ');
    if(d.hs&&d.role!=='G'&&d.role!=='X')sub='Head start · lighter, 2 sets each';
    return '<li class="day'+(k===t?' today':'')+(d.role==='G'?' g':'')+'"><button type="button" data-act="day" data-v="'+k+'"><span class="dd"><b>'+D.parse(k).getDate()+'</b><span>'+D.DOW[D.dow(k)]+'</span></span><span class="dt">'+icon(d.moved?SESSI[d.role]||'spark':ROLEI[d.role])+esc(d.title)+(d.adjusted?' · adapted':'')+(d.moved?' · moved':'')+(d.missed?' · missed':'')+'<small>'+esc(sub||'Rest')+'</small></span><span class="dots" aria-label="'+s.d+' of '+s.t+' done">'+dots+'</span></button></li>';
  }
  var days=[];for(var i=0;i<7;i++)days.push(plan(D.add(mon,i)));
  if(w<0){
    h+='<p class="cap">Days before you joined are left out, so there is nothing to catch up on.</p><ul class="days"><li class="wdiv">Head start'+(t<c.start?' · today':'')+'</li>';
    for(var hk=S.flags.since;hk<c.start;hk=D.add(hk,1)){var hd=plan(hk);if(hd)h+=row(hk,hd)}
    h+='<li class="wdiv">Week 1 · Baseline · Starts Monday</li>'+days.map(function(d,i){return d?row(D.add(mon,i),d):''}).join('')+'</ul>';
  } else {
    h+=runMix(days,mon,t);
    h+='<ul class="days">'+days.map(function(d,i){return d?row(D.add(mon,i),d):''}).join('')+'</ul>';
  }
  var notes=days[0]&&days[0].notes||[];
  if(notes.length)h+='<ul class="flags">'+notes.map(function(n){return '<li>'+rich(n)+'</li>'}).join('')+'</ul>';
  var dl=dials(c);
  if(dl.length)h+='<section class="sect"><h2 class="disp">The dials</h2><p class="mut">How the work changes across the 4-week cycle. Three weeks building, one absorbing.</p><div class="tbl"><table class="dials"><thead><tr><th>'+esc(MODES[S.profile.mode].n)+'</th>'+[0,1,2,3].map(function(i){return '<th class="'+(i===w?'cur':'')+'">W'+(i+1)+'</th>'}).join('')+'</tr></thead><tbody>'+
    dl.map(function(r){return '<tr><td>'+esc(r[0])+'</td>'+r[1].map(function(v,i){return '<td class="'+(i===w?'cur':'')+'">'+esc(v||'·')+'</td>'}).join('')+'</tr>'}).join('')+'</tbody></table></div></section>';
  h+='<section class="sect"><h2 class="disp">Pull the deload early if</h2><ul class="flags"><li>Legs still heavy two days after a game</li><li>Sleep is slipping for most of a week</li><li>Lifts are going backward</li><li>You are slower in games than you were a month ago</li></ul><p class="mut" style="margin-top:12px">Settings has a button to restart the cycle from this week.</p></section>';
  return h;
}

/* ---- DRILLS ---- */
function viewDrills(){
  var mode=S.profile.mode,f=UI.filter,q=UI.q.trim().toLowerCase();
  var ids=Object.keys(EX).filter(function(id){var x=EX[id];return (f==='all'||x.c===f)&&(!q||(x.n+' '+CATS[x.c]+' '+x.eq).toLowerCase().indexOf(q)>=0)});
  var h='<div class="ph"><h1 class="disp">Drills</h1><p>Every exercise in your plan, with how to do it and why it matters for '+esc(MODES[mode].n.toLowerCase())+'. Tap one to watch it move.</p></div>';
  h+='<div class="search">'+IC.search+'<input id="q" type="search" placeholder="Search drills" aria-label="Search drills" value="'+esc(UI.q)+'" autocomplete="off"></div>';
  h+='<div class="chips" role="group" aria-label="Filter by category">'+[['all','All']].concat(Object.keys(CATS).map(function(c){return [c,CATS[c]]})).map(function(c){return '<button type="button" data-act="filter" data-v="'+c[0]+'" aria-pressed="'+(f===c[0])+'">'+esc(c[1])+'</button>'}).join('')+'</div>';
  h+='<div id="dgrid">'+drillGrid(ids,mode)+'</div>';
  return h;
}
function drillGrid(ids,mode){
  if(!ids.length)return '<p class="empty">No drills match that. Try another word.</p>';
  return '<div class="grid">'+ids.map(function(id){var x=EX[id],pick=x.m&&x.m[mode];
    return '<button type="button" class="card" data-act="ex" data-ex="'+id+'"><div class="fg"><svg data-fig="'+id+'" aria-hidden="true"></svg></div><b>'+esc(x.n)+'</b><span>'+icon(CATI[x.c])+(pick?'<span class="pk">'+esc(MODES[mode].n)+' note</span> · ':'')+esc(CATS[x.c])+'</span></button>'}).join('')+'</div>';
}

/* ---- PROGRESS ---- */
function shelfHTML(){var got={};Object.keys(S.flags).forEach(function(f){if(f.slice(0,3)==='ut:'&&TROPHY[S.flags[f]])(got[S.flags[f]]=got[S.flags[f]]||[]).push(+f.slice(3))});if(!Object.keys(got).length)return '';
  var L={rocket:'The rocket',engine:'The engine',metronome:'The metronome',wall:'The wall',comeback:'The comeback',grinder:'The grinder'};
  return '<section class="sect shelf"><h2 class="disp">Unc trophies</h2><p class="mut">One per cycle, based on how you trained.</p><div class="shg">'+Object.keys(L).map(function(k){var g=got[k];return '<div class="sht'+(g?'':' off')+'">'+trophy(k,g?'':'still')+'<b>'+L[k]+'</b><span>'+(g?'Cycle '+g.sort().join(', '):'Locked')+'</span></div>'}).join('')+'</div></section>'}
function rateHTML(){var pts=[],old=[],cg=[];for(var n=0;n<=S.cyc.length;n++){var v=wrLR(n),o=wrRate(n),c=wrChg(n);if(v)pts.push([n,v]);if(o)old.push([n,o]);if(c!==null&&n)cg.push([n,c])}if(!pts.length&&!old.length)return '';
  var bars=function(a,max,cls){return '<div class="rbars'+cls+'">'+a.map(function(x){return '<div class="rb"><b>'+x[1]+'</b><i style="height:'+(x[1]*100/max)+'%"></i><span>'+(x[0]?'Cycle '+x[0]:'Start')+'</span></div>'}).join('')+'</div>'};
  return '<section class="sect rateh"><h2 class="disp">Player rating</h2><p class="mut">How you compare with your league, 1\u00a0to\u00a07.</p>'+
    (pts.length?bars(pts,7,''):'<p class="rsum">You\u2019ll rate yourself on the new scale after cycle '+(S.cyc.length?S.cyc[S.cyc.length-1].n:1)+'.</p>')+
    (cg.length?'<div class="rchg">'+cg.map(function(x){return '<span>Cycle '+x[0]+' <b>'+sgn(x[1])+'</b> '+esc(LCHG[3-x[1]][1].toLowerCase())+'</span>'}).join('')+'</div>':'')+
    (old.length?'<div class="rold"><p class="mut">Earlier ratings, on the old 1 to 10 scale</p>'+bars(old,10,' sm')+'</div>':'')+
    (pts.length===1&&!cg.length&&S.cyc.length?'<p class="rsum">You\u2019ll rate yourself again after cycle '+S.cyc[S.cyc.length-1].n+'.</p>':'')+'</section>'}
function viewProgress(){
  var x=xp(),L=level(x),t=D.today(),mon=D.monday(t),c=counts();
  var pct=L.next?Math.round((x-L.base)/(L.next-L.base)*100):100;
  var h='<div class="lvl"><div class="badge" aria-hidden="true">'+(L.i+1)+'</div><span class="pill blue" style="justify-self:start">Level '+(L.i+1)+(S.profile.name?' · '+esc(S.profile.name):'')+'</span><h1 class="disp">'+esc(L.name)+'</h1><div><div class="bar" role="img" aria-label="'+pct+'% to next level"><i style="width:'+pct+'%"></i></div><p class="xs mut" style="margin-top:6px">'+x.toLocaleString('en-US')+' experience points (XP)'+(L.next?' · '+(L.next-x).toLocaleString('en-US')+' to '+esc(LEVELS[L.i+1]):' · top level')+'</p></div></div>';
  var ws=weekStat(mon);
  var ww=weekWork(mon),sl='<span style="display:inline;font-size:20px;color:var(--ink3)">/';
  h+='<div class="stats"><div class="stat"><b>'+ww.f+sl+ww.n+'</span></b><span>Workouts this week</span></div><div class="stat"><b>'+weekStreak()+'</b><span>Week streak</span></div><div class="stat"><b>'+ws.d+sl+ws.t+'</span></b><span>Exercises this week</span></div><div class="stat"><b>'+c.games+'</b><span>Games logged</span></div></div>';
  h+=tierHTML();
  h+=rateHTML()+feelHTML()+shelfHTML();
  h+=liftsHTML();
  h+=legsHTML();
  h+='<section class="sect"><h2 class="disp">Cycle recap</h2><p class="mut" style="margin-top:6px">Then vs now for this 4-week cycle.</p><div class="shacts" style="margin-top:10px">'+S.cyc.slice().reverse().slice(0,3).map(function(c,i){return '<button type="button" class="btn '+(i?'ghost':'blue')+' sm" data-act="recap" data-v="'+c.n+'">Cycle '+c.n+(i===0?' so far':'')+'</button>'}).join('')+'</div></section>';
  // calendar small multiples
  var first=S.cyc[0].start,rows='';
  for(var w=9;w>=0;w--){var m=D.add(mon,-7*w);if(D.add(m,6)<first)continue;
    rows+='<div class="wl">'+esc(fmtDate(m))+'</div>';
    for(var i=0;i<7;i++){var k=D.add(m,i),d=k>=first?plan(k):null,cl='r',lab='';
      if(!d){cl='r';lab='No plan'}
      else if(k>t){cl='f';lab='Upcoming'}
      else if(d.role==='G'){var pl=S.log[k+'|game:played']===1;cl=pl?'g':'gm';lab=pl?'Game played':'Game not logged'}
      else{var s=stat(k);if(!s.t){cl='r';lab='Rest'}else if(s.d>=s.t){cl='d';lab='All done'}else if(s.d>0){cl='p';lab=(wkFin(k)?'Finished, ':'')+s.d+' of '+s.t+' done'}else{cl='m';lab='Not done'}}
      rows+='<div class="c '+cl+(k===t?' t':'')+'" title="'+esc(fmtDate(k)+': '+lab)+'" role="img" aria-label="'+esc(fmtDate(k)+': '+lab)+'"></div>'}
  }
  h+='<section class="sect"><h2 class="disp">Your weeks</h2><div class="cal"><div></div>'+D.DOW.map(function(d){return '<div class="hd">'+d.charAt(0)+'</div>'}).join('')+rows+'</div>'+
    '<div class="legend"><span><i style="background:var(--blue)"></i>All done</span><span><i style="background:linear-gradient(to top,var(--blue) 50%,var(--blue-soft) 50%)"></i>Partly</span><span><i style="background:var(--orange)"></i>Game</span><span><i style="box-shadow:inset 0 0 0 1.5px var(--bg3);background:var(--bg2)"></i>Missed</span><span><i style="box-shadow:inset 0 0 0 1px var(--line)"></i>Rest</span></div></section>';
  var cyN=S.cyc.slice().reverse().filter(function(c,i){return i===0||S.tests[c.n]}).slice(0,3);
  h+='<section class="sect"><h2 class="disp">Speed tests</h2><p class="mut">Your numbers for progress: a 20 m sprint and the 5-10-5 shuttle, in week 1 and again in week 4. Film it if you can. Hand timing is rough, so treat changes under about 0.15 s as noise.</p>'+cyN.map(function(c){return testTable(c.n)}).join('')+'<div class="shacts" style="margin-top:12px"><button type="button" class="btn ghost sm" data-act="logtest">Log a test</button></div></section>';
  var cks=Object.keys(S.checks).sort().slice(-10);
  h+='<section class="sect"><h2 class="disp">Post-game readiness</h2>';
  if(cks.length)h+='<div class="spark" role="img" aria-label="Readiness after recent games">'+cks.map(function(g){var l=D.readiness(S.checks[g]);return '<div class="s '+['','a','r'][l]+'"><i style="height:'+[40,24,10][l]+'px"></i>'+esc(fmtDate(g))+'</div>'}).join('')+'</div><p class="cap" style="margin-top:8px">Tall blue: fresh. Amber: heavy legs. Red: pain or wrecked.</p>';
  else h+='<p class="mut" style="margin-top:10px">After each game, the next morning’s check-in shows up here.</p>';
  h+='</section>';
  var got=ACH.filter(function(a){return S.ach[a.id]}).length;
  h+='<section class="sect"><h2 class="disp">Trophy room <span class="mut" style="font-family:var(--body);font-size:15px;font-weight:600;text-transform:none">'+got+' of '+ACH.length+'</span></h2><div class="achs">'+ACH.map(function(a){var on=!!S.ach[a.id];return '<div class="ach'+(on?' on':'')+'"><div class="ai">'+(on?icon(a.i):IC.lock)+'</div><div><b>'+esc(a.n)+'</b><span>'+rich(a.d)+'</span></div><em>+'+a.pts+'</em></div>'}).join('')+'</div></section>';
  return h;
}

/* ---- SETTINGS + shared controls ---- */
function pitch(m){
  if(m==='futsal')return '<svg class="pitch" viewBox="0 0 58 38" aria-hidden="true"><rect x="2" y="2" width="54" height="34" rx="1"/><line x1="29" y1="2" x2="29" y2="36"/><circle cx="29" cy="19" r="5"/><path d="M2 11a9 8 0 0 1 0 16M56 11a9 8 0 0 0 0 16" fill="none" stroke="var(--ink3)" stroke-width="1.4"/><circle class="pl" cx="12" cy="19" r="2"/><circle class="pl" cx="20" cy="11" r="2"/><circle class="pl" cx="20" cy="27" r="2"/><circle class="pl" cx="25" cy="19" r="2"/></svg>';
  if(m==='small')return '<svg class="pitch" viewBox="0 0 58 38" aria-hidden="true"><rect x="2" y="2" width="54" height="34" rx="1"/><line x1="29" y1="2" x2="29" y2="36"/><circle cx="29" cy="19" r="5"/><rect x="2" y="12" width="6" height="14"/><rect x="50" y="12" width="6" height="14"/><circle class="pl" cx="11" cy="10" r="1.8"/><circle class="pl" cx="11" cy="28" r="1.8"/><circle class="pl" cx="18" cy="19" r="1.8"/><circle class="pl" cx="24" cy="9" r="1.8"/><circle class="pl" cx="24" cy="29" r="1.8"/></svg>';
  return '<svg class="pitch" viewBox="0 0 58 38" aria-hidden="true"><rect x="2" y="2" width="54" height="34" rx="1"/><line x1="29" y1="2" x2="29" y2="36"/><circle cx="29" cy="19" r="5"/><rect x="2" y="9" width="9" height="20"/><rect x="47" y="9" width="9" height="20"/>'+[[7,19],[13,8],[13,15],[13,23],[13,30],[20,11],[20,19],[20,27],[26,10],[26,28]].map(function(p){return '<circle class="pl" cx="'+p[0]+'" cy="'+p[1]+'" r="1.4"/>'}).join('')+'</svg>';
}
function optList(f,cur,opts){return '<div class="opts" role="radiogroup">'+opts.map(function(o){return '<button type="button" class="opt'+(o[3]?'':' noic')+'" role="radio" aria-checked="'+(String(cur)===String(o[0]))+'" data-act="set" data-f="'+f+'" data-v="'+o[0]+'">'+(o[3]||'')+'<span><b>'+esc(o[1])+'</b>'+(o[2]?'<span>'+esc(o[2])+'</span>':'')+'</span><i class="rad" aria-hidden="true"></i></button>'}).join('')+'</div>'}
function segList(f,cur,opts){return '<div class="seg" role="radiogroup">'+opts.map(function(o){return '<button type="button" role="radio" aria-checked="'+(String(cur)===String(o[0]))+'" data-act="set" data-f="'+f+'" data-v="'+o[0]+'">'+esc(o[1])+'</button>'}).join('')+'</div>'}
var CTL={
  mode:function(p){return optList('mode',p.mode,['small','full','futsal'].filter(function(m){return MODES[m]}).map(function(m){return [m,MODES[m].n,MODES[m].sub,pitch(m)]}))},
  sched:function(p){return '<div class="gsch">'+segList('sched',p.sched==='weekly'?'weekly':'fixed',[['fixed','Same every week'],['weekly','Changes weekly']])+'</div>'},
  games:function(p){return '<div class="wk" role="group" aria-label="Game days">'+D.DOW.map(function(d,i){var g=p.games[i];return '<button type="button" data-act="gday" data-i="'+i+'" data-g="'+(g||'')+'" aria-label="'+D.DOWL[i]+': '+(g||'no game')+'"><b>'+d+'</b><span>'+(g==='league'?'League':g==='pickup'?'Pickup':'')+'</span></button>'}).join('')+'</div><p class="hint">Tap a day once for a league game, twice for pickup, three times to clear.</p>'},
  days:function(p){return segList('days',p.days,[[2,'2 days'],[3,'3 days'],[4,'4 days']])},
  len:function(p){return segList('len',p.len,[[20,'20 min'],[35,'35 min'],[50,'50 min']])},
  equip:function(p){return optList('equip',p.equip,[['gym','Gym','Barbells, dumbbells, benches.'],['db','Dumbbells at home','A pair of dumbbells or a kettlebell.'],['bw','Bodyweight only','No equipment. We adjust the lifts.']])},
  age:function(p){return segList('age',p.age,[['25','Under 30'],['35','30 to 39'],['45','40 to 49'],['50','50+']])},
  apps:function(p){var a=p.apps||{};return '<div class="multi" role="group" aria-label="Other apps">'+Object.keys(APPS).map(function(c){return '<button type="button" data-act="appt" data-v="'+c+'" aria-pressed="'+(c in a)+'">'+esc(APPS[c][0])+'</button>'}).join('')+'</div>'},
  spots:function(p){return '<div class="multi" role="group" aria-label="Trouble spots">'+Object.keys(SPOTS).map(function(s){return '<button type="button" data-act="spot" data-v="'+s+'" aria-pressed="'+(p.spots.indexOf(s)>=0)+'">'+esc(SPOTS[s])+'</button>'}).join('')+'</div>'}
};
function focusCtl(c,setup){
  var opts=[['','Balanced','No extra emphasis.']].concat(Object.keys(FOCUS).map(function(f){return [f,FOCUS[f][0],FOCUS[f][1]]}));
  var h=field(setup?'What do you most want to improve?':'Main focus',setup?'Optional. Change it at any cycle check-in.':'Gets real extra work this cycle.',optList('focus',c.focus||'',opts));
  if(setup)return h;
  h+=field('Light add-on','About 10 extra minutes a week. Total load stays capped.',segList('light',c.light||'',[['','None']].concat(Object.keys(FOCUS).filter(function(f){return f!==c.focus}).map(function(f){return [f,FOCUS[f][0]]}))));
  if(c.focus==='plyo'||c.light==='plyo'){var cap=(S.profile.spots.indexOf('knees')>=0||S.profile.age==='50')?3:4;
    h+=field('Plyometrics level','Moves up at the cycle check-in when your landings are clean. Start lower if jumps feel rough.'+(cap<4?' Level 4 is off for you because of age or knees.':''),
      segList('plyo',c.plyo||1,D.PLY.slice(0,cap).map(function(L,i){return [i+1,(i+1)+' '+L.n]}))+'<p class="hint">'+esc(D.PLY[(c.plyo||1)-1].d)+'</p>')}
  return h;
}
function field(label,help,ctl){return '<div class="field"><div class="fl">'+label+'</div>'+(help?'<div class="fh">'+help+'</div>':'')+'<div class="ctl">'+ctl+'</div></div>'}
function viewSettings(){
  var p=S.profile,c=curCyc(),cw=Math.floor(D.diff(c.start,D.today())/7);
  var h='<div class="backbar"><button type="button" class="link" data-act="tab" data-v="'+(UI.prev||'today')+'">'+IC.left.replace('<svg','<svg style="width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2.2"')+'Back</button></div><div class="ph" style="padding-top:4px"><h1 class="disp">Settings</h1><p>Every change rebuilds your plan instantly. Your check-offs stay put.</p></div>';
  h+='<section class="set"><h2 class="disp">You</h2>'+field('Name','Optional. Shown in your trophy room.','<input class="txt" id="nm" type="text" maxlength="24" autocomplete="given-name" value="'+esc(p.name)+'" placeholder="First name">')+field('Age',' We go easier on jumps at 50+.',CTL.age(p))+field('Trouble spots','We add protection for these and swap out risky moves.',CTL.spots(p))+'</section>';
  h+='<section class="set"><h2 class="disp">Your game</h2>'+field('Format','Changes the running, the drills and the advice.',CTL.mode(p))+field('Game days',weekly()?'Set each week\u2019s games as you go. Every Sunday we ask about the next\u00a0one.':'',CTL.sched(p)+(weekly()?gwGrids():CTL.games(p)))+'</section>';
  h+='<section class="set"><h2 class="disp">Your other apps</h2>'+field('I already use an app or plan for','On those days Second Half points you to it, plus a 10-minute soccer add-on. Turn one off if you stop using it.',CTL.apps(p))+'</section>';
  h+='<section class="set"><h2 class="disp">Focus</h2>'+focusCtl(c)+'</section>';
  h+='<section class="set"><h2 class="disp">Weight loss</h2>'+field('Weight-loss mode','Adds easy walks on recovery and rest days, a daily step goal, and steadier lifting progress while you eat less. Keep tracking food in your food logging app, if you use one.',optList('wl',S.flags.wl?'1':'0',[['0','Off','Standard plan.'],['1','On','Walks, step goal, steadier lifts.']]))+'</section>';
  if(SFX_ON)h+='<section class="set"><h2 class="disp">App sounds</h2>'+field('Sounds when you check things off','A soft tap for each exercise, a net swish when a workout is done, and the crowd on game days. They follow your phone\u2019s silent switch.',optList('sfx',sfxMode(),[['on','On','Taps, finishes and the crowd.'],['quiet','Quiet','Same sounds, softer.'],['off','Off','No app sounds. Timers still use the setting below.']]))+'</section>';
  h+='<section class="set"><h2 class="disp">Timer sound</h2>'+field('When a timer ends','Plays through your phone speaker at its media volume.',optList('snd',S.flags.snd||'loud',[['loud','Chime','A clear three-note chime, plus vibration.'],['soft','Soft','A single quiet beep.'],['off','Off','Vibration only.']]))+'</section>';
  h+='<section class="set"><h2 class="disp">Maintenance</h2>'+field('Maintenance add-ons','',mxSettings())+'</section>';if(0)h+=(optList('ank',S.ank&&S.ank.on?String(S.ank.lvl):'0',[['0','Off','Not included.'],['1','Level 1','Steady: eyes open, half-kneeling.'],['2','Level 2','Eyes closed, floor rise with one hand.'],['3','Level 3','Pillow, hops, no-hands rise.'],['4','Level 4','Game ready: all directions, weighted.']]))+'</section>';
  h+='<section class="set"><h2 class="disp">Training</h2>'+field('Training days a week','Not counting games.',CTL.days(p))+field('Time per session','',CTL.len(p))+field('Equipment','',CTL.equip(p))+'</section>';
  h+='<section class="set"><h2 class="disp">Cycle</h2>'+field('Cycle '+c.n+', week '+Math.min(4,cw+1)+(cw>=4?' (finished)':''),'Started '+esc(fmtDate(c.start,true))+'.',
     '<div class="shacts" style="margin-top:0"><button type="button" class="btn ghost sm" data-act="restart">Restart cycle from this week</button>'+(cw>=2?'<button type="button" class="btn ghost sm" data-act="cycle">Cycle check-in</button>':'')+'</div>')+'</section>';
  if(!anArtifact())h+='<section class="set"><h2 class="disp">Privacy</h2>'+field('Share anonymous usage','Second Half counts anonymous taps, like which screens you finish, to make the app better. It never sends your name, health answers, ratings, weights or times.',optList('an',anOn()?'1':'0',[['1','On','Anonymous taps only.'],['0','Off','Nothing is sent from this phone.']]))+'</section>';
  h+='<section class="set"><h2 class="disp">Data</h2>'+field('Erase everything','Removes your plan, check-offs and trophies from this device and your account.','<button type="button" class="btn ghost sm danger" data-act="erase">'+(UI.erase?'Tap again to erase everything':'Erase all data')+'</button>')+'</section>';
  h+='<div class="about"><p><b>Second Half</b> is training guidance for healthy adults, not medical advice. If something hurts sharply, swells, or lasts more than a few days, see a physio or doctor before you train through it.</p><p>Your progress saves to this device and, when you are signed in, syncs to your account.</p></div>';
  h+='<p class="setabout"><button type="button" class="bklink" data-act="mabout">About Second Half</button> \u00b7 <button type="button" class="bklink" data-act="mres">Research and studies</button></p>';
  h+='<footer class="credit"><p>Developed by Ben Popken with Claude Code.</p><p>Feedback: <a href="mailto:ben@bpopken.com">ben@bpopken.com</a></p></footer>';
  return h;
}

/* ---- render ---- */
var lastTab=null;
/* Home Screen widget and Siri: streak, next session and this week's dots. No health data. */
function natSummary(){try{var t=D.today(),nx=null;
  for(var i=0;i<14&&!nx;i++){var k=D.add(t,i),d=plan(k);if(d&&d.role!=='G'&&d.role!=='X'&&d.list.length&&!wkFin(k))nx={k:k,d:d}}
  var m=D.monday(t),wk=[];for(var j=0;j<7;j++){var q=D.add(m,j);wk.push(wkFin(q)?'done':isGame(q)?'game':nx&&nx.k===q?'next':'rest')}
  var o={streak:weekStreak(),week:wk};if(nx)o.next={title:String(nx.d.title||'Workout'),day:nx.k===t?'Today':nx.k===D.add(t,1)?'Tomorrow':D.DOWL[D.dow(nx.k)],mins:nx.d.sessions.reduce(function(a,x){return a+(x.mins||0)},0)};
  nat('summary',o)}catch(e){}}
function siriDo(a){if(!S.profile||UI.preview)return;var t=D.today(),d=plan(t),L=d?d.list.filter(function(it){return it.key&&!it.tip&&!it.game}):[];UI.date=null;if(UI.tab!=='today')go('today');
  if(!L.length||d.role==='G'){toast(d&&d.role==='G'?'It is game day. Nothing to log, good luck out there.':'Nothing to log today. It is a rest day.');return}
  if(a==='start'){if(!sheet.hidden)closeSheet();if(!gym||gym.hidden)openGym(t);return}
  if(a==='log'){var last=null;L.forEach(function(it){if(!S.log[it.key]){S.log[it.key]=1;last=it.key}});
    if(!last){toast('Today is already logged.');return}S.last=t;save();render();afterCheck(last,null)}}
window.addEventListener('sh:do',function(e){siriDo(e.detail&&e.detail.action)});
function render(){
  if(!S.profile){$('#app').hidden=true;openSetup();return}
  $('#app').hidden=false;
  reconcile();
  shell();
  var h=UI.tab==='today'?viewToday():UI.tab==='week'?viewWeek():UI.tab==='drills'?viewDrills():UI.tab==='progress'?viewProgress():viewSettings();
  var anim=lastTab!==UI.tab+'|'+(UI.tab==='today'?UI.date:'')+'|'+(UI.tab==='week'?UI.week:'');
  lastTab=UI.tab+'|'+(UI.tab==='today'?UI.date:'')+'|'+(UI.tab==='week'?UI.week:'');
  FIG.unmountWithin(main);
  document.body.classList.toggle('mday',UI.tab==='today'&&!!UI.mday);if(UI.tab!=='today')UI.mday=false;
  main.innerHTML='<div class="'+(anim?'view':'')+'">'+h+'</div>';
  figs(main);if($('.unc',main))rag(main);
  var wc=curCyc();if(UI.tab==='today'&&!UI.preview&&wc&&D.diff(wc.start,D.today())>=28&&!S.flags['wr:'+wc.n]&&!UI.wrAuto){UI.wrAuto=1;setTimeout(function(){if($('#setup').hidden&&sheet.hidden)wrOpen()},700)}
  if(!UI.preview)natSummary();
}
function go(tab){if(tab==='settings'&&UI.tab!=='settings')UI.prev=UI.tab;UI.tab=tab;UI.erase=false;render();window.scrollTo({top:0,behavior:'instant' in window?'instant':'auto'})}

/* ---- sheet ---- */
var sheet=$('#sheet'),panel=$('#panel'),lastFocus=null,sheetFig=null;
function openSheet(html,label){
  lastFocus=document.activeElement;
  FIG.unmountWithin(panel);
  panel.innerHTML='<div class="grab" aria-hidden="true"></div><button type="button" class="x" data-act="close" aria-label="Close">'+IC.x+'</button>'+html;
  panel.setAttribute('aria-label',label||'Details');
  sheet.hidden=false;panel.scrollTop=0;
  unwid(panel);if(document.fonts&&document.fonts.ready)document.fonts.ready.then(function(){if(!sheet.hidden)unwid(panel)});
  requestAnimationFrame(function(){requestAnimationFrame(function(){sheet.classList.add('on')})});
  setTimeout(function(){var x=$('.x',panel);if(x)x.focus({preventScroll:true})},60);
  document.body.style.overflow='hidden';
}
function closeSheet(){
  if(sheet.hidden)return;
  sheet.classList.remove('on');panel.style.transform='';
  document.body.style.overflow=gym&&!gym.hidden?'hidden':'';
  if(gym&&!gym.hidden)setTimeout(gymRender,0);
  setTimeout(function(){if(!sheet.classList.contains('on')){sheet.hidden=true;FIG.unmountWithin(panel);panel.innerHTML=''}},380);
  if(lastFocus&&lastFocus.isConnected)lastFocus.focus({preventScroll:true});
}
function itemByKey(key){var k=key.split('|')[0],d=plan(k);if(!d)return null;var f=null;d.sessions.forEach(function(s){s.items.forEach(function(i){if(i.key===key)f=i})});return f}
var EVL=['General training','Some soccer evidence','Good soccer evidence','Strong soccer evidence'];
var EVX=['Little research in soccer players on this exercise itself. It is here as sound general training.','Some soccer-related research: small effects, studies in other athletes, or links rather than proof.','Good soccer research: studies in soccer players showing better speed, power or fitness, or clear links to them. Some injury findings come from other sports.','Strong soccer research: randomised trials in soccer players showing fewer injuries, confirmed by reviews.'];
function evHTML(id){
  if(typeof EVD==='undefined'||!EVD[id])return '';var e=EVD[id];
  return '<div class="evl l'+e.l+'"><i>'+[0,1,2].map(function(k){return '<b'+(k<e.l?' class="on"':'')+'></b>'}).join('')+'</i>'+EVL[e.l]+'</div><p class="evx">'+EVX[e.l]+' The rating is about soccer evidence, not how hard or important the exercise is.</p><p>'+esc(e.t)+'</p>'+
    '<ul class="refs">'+e.r.filter(function(k){return REF[k]}).map(function(k){var r=REF[k];return '<li><a href="'+esc(r.u)+'" target="_blank" rel="noopener">'+esc(r.t)+'</a><span>'+esc(r.a)+' \u00b7 '+esc(r.j)+'</span></li>'}).join('')+'</ul>';
}
function gsh(t){return '<h3 class="gsh">'+t+'</h3>'}
function exSheet(id,key){
  var x=EX[id],mode=S.profile.mode,it=key?itemByKey(key):null,eq=S.profile.equip;
  if(!x)return;
  if(!S.seen[id]){S.seen[id]=1;save();setTimeout(checkAch,400)}
  var v=it?S.log[it.key]:0,alt=eq==='bw'&&x.bw?x.bw:eq==='gym'&&x.gym?x.gym:'';
  var h='<div class="exfig"><svg data-fig="'+id+'" aria-hidden="true"></svg>'+(FIG.reduce()?'<button type="button" class="play" data-act="play">Play</button>':'')+'</div>'+
    '<div class="exh"><div class="cat">'+esc(CATS[x.c])+' · '+esc(x.eq==='None'?'No equipment':x.eq)+'</div><h2 class="disp">'+esc(x.n)+'</h2></div>';
  if(it)h+='<div class="dosebox"><b>'+esc(it.dose)+'</b>'+stChip(it.dose,it.ex)+(it.note?'<span>'+rich(it.note,id)+'</span>':'')+'</div>';
  if(it)h+=tBig(it); // timed exercises: the same tap-to-start timer as the workout screen, shared with the plan row
  if(alt)h+='<div class="mnote" style="background:var(--blue-soft)"><b style="color:var(--blue-ink)">With your equipment: </b>'+rich(alt,id)+'</div>';
  h+=gsh('How to do it')+'<ol class="steps">'+x.s.map(function(s){return '<li><span>'+rich(s,id)+'</span></li>'}).join('')+'</ol>'+tlogBox(id,key);
  h+='<p class="cue">'+rich(x.cue,id)+'</p>';
  if(x.m&&x.m[mode])h+='<div class="mnote"><b>For '+esc(MODES[mode].n.toLowerCase())+': </b>'+rich(x.m[mode],id)+'</div>';
  h+=gsh('Make it easier or harder')+'<div class="vary"><div><h3>Easier</h3><p>'+rich(x.ez,id)+'</p></div><div><h3>Harder</h3><p>'+rich(x.hd,id)+'</p></div></div>';
  if(it&&EASY[id]&&EX[EASY[id]]&&!swInfo(it,it.key.split('|')[0]))h+='<button type="button" class="btn ghost ezsw" data-act="swdo" data-k="'+esc(it.key)+'" data-ex="'+EASY[id]+'"><span aria-hidden="true">\u21c4</span> Use the easier '+esc(EX[EASY[id]].n.toLowerCase())+' today</button>';
  h+=gsh('Why it works')+'<div class="exs ev"><p>'+rich(x.why,id)+'</p>'+evHTML(id)+'</div>';
  if(it)h+='<div class="shacts"><button type="button" class="btn '+(v===1?'ghost':'blue')+'" data-act="ck" data-k="'+esc(it.key)+'" data-close="1">'+(v===1?'Mark not done':'Mark done')+'</button><button type="button" class="btn ghost" data-act="skip" data-k="'+esc(it.key)+'">'+(v===2?'Unskip':'Skip today')+'</button></div>';
  openSheet(h,x.n);
  var s=$('svg[data-fig]',panel);sheetFig=FIG.mount(s,MOVES[id],{observe:false});
}
function fmtDelta(b,r){if(!b||!r)return '';var d=b-r,pc=Math.abs(d)/b*100;return '<span class="'+(d>=0?'up':'dn')+'">'+Math.abs(d).toFixed(2)+' s '+(d>=0?'faster':'slower')+' ('+pc.toFixed(1)+'%)</span>'}
function testTable(n){
  var T=S.tests[n]||{},b=T.base||{},r=T.re||{};
  return '<div class="tbl"><table class="dials tests"><thead><tr><th>Cycle '+n+'</th><th>Week 1</th><th>Week 4</th><th>Change</th></tr></thead><tbody>'+
    [['d20','20 m sprint'],['d10','10 m sprint (older)'],['a5105','5-10-5 shuttle']].filter(function(x){return x[0]!=='d10'||b.d10||r.d10}).map(function(x){return '<tr><td>'+esc(x[1])+'</td><td>'+(b[x[0]]?b[x[0]].toFixed(2)+' s':'\u00b7')+'</td><td>'+(r[x[0]]?r[x[0]].toFixed(2)+' s':'\u00b7')+'</td><td>'+(fmtDelta(b[x[0]],r[x[0]])||'\u00b7')+'</td></tr>'}).join('')+'</tbody></table></div>';
}
function testSheet(){
  var c=curCyc(),sl=UI.tslot||'base',T=(S.tests[c.n]||{})[sl]||{};
  var h='<div class="exh" style="margin-top:6px"><div class="cat">Cycle '+c.n+' speed test</div><h2 class="disp">Log a test</h2></div><p class="mut" style="margin-top:8px">Missed it on leg day? Do it any time you are fresh: never the day after a game. Warm up first.</p>'+
    '<div class="q" role="radiogroup" aria-label="Which test"><div class="seg">'+[['base','Week 1 baseline'],['re','Week 4 retest']].map(function(o){return '<button type="button" role="radio" aria-checked="'+(sl===o[0])+'" data-act="tslot" data-v="'+o[0]+'">'+o[1]+'</button>'}).join('')+'</div></div>'+
    '<ul class="items" style="margin-top:12px">'+[['d20','test20'],['a5105','test5105']].map(function(x){var e=EX[x[1]];return '<li class="item test"><button type="button" class="open" data-act="ex" data-ex="'+x[1]+'" aria-label="Open '+esc(e.n)+' guide"></button><div class="th"><svg data-th="'+x[1]+'" aria-hidden="true"></svg></div><div class="it"><div class="nm">'+esc(e.n)+'</div>'+
      '<form class="tin" data-test="'+x[0]+'" data-sl="'+sl+'" data-n="'+c.n+'"><label class="sr" for="s'+x[0]+'">Best time in seconds</label><input id="s'+x[0]+'" inputmode="decimal" autocomplete="off" placeholder="'+(x[0]==='d20'?'3.40':x[0]==='d10'?'1.95':'5.10')+'" value="'+(T[x[0]]||'')+'"><span>s</span><button type="submit" class="btn sm '+(T[x[0]]?'ghost':'blue')+'">'+(T[x[0]]?'Update':'Save')+'</button></form><div class="terr" role="alert"></div></div><span class="tok'+(T[x[0]]?'':' hide')+'" aria-hidden="true"><i>'+IC.check+'</i></span></li>'}).join('')+'</ul>'+
    '<div class="sect" style="margin-top:20px">'+testTable(c.n)+'</div>';
  var st=sheet.hidden?0:panel.scrollTop;openSheet(h,'Log a speed test');panel.scrollTop=st;figs(panel);
}
/* ---- TIERS: test-gated progression (Dec 2026) ----
   Five tiers. You move up one tier at a cycle check-in, only when every gate passes and you report no pain.
   Thresholds are our own picks, set against published futsal numbers (Yo-Yo IR1: Brazilian first-division
   players averaged 1,226 m, Boullosa et al. 2013). Tier 1 is the original plan; higher tiers add volume in
   the engine (ENG: TREP, TRUN, extra sets), never in deload weeks. */
var TIER=[{n:'Comeback',d:'Where everyone starts: the habit, the base and\u00a0clean\u00a0technique.'},
  {n:'Regular',d:'A little more sprinting and easy running every\u00a0build\u00a0week.'},
  {n:'Club',d:'An extra set on your main squat and more\u00a0repeat\u00a0sprints.'},
  {n:'Semi-pro',d:'An extra set on every lift, more sprints and more\u00a0easy\u00a0running.'},
  {n:'Pro pace',d:'Pro-level test numbers on a grown-up schedule. Never\u00a0pro\u00a0volume.'}];
var TYY=[0,0,900,1200,1500],TMIN=[0,1,1,2,2],MAINL=['bbsquat','squat','legpress','split'];
function tierOf(c){return (c&&c.tier)||1}
function tierStart(c){var t=tierOf(c),i=S.cyc.indexOf(c);if(i<0)return c;while(i>0&&tierOf(S.cyc[i-1])===t)i--;return S.cyc[i]}
function tierOld(){return S.profile&&(S.profile.age==='45'||S.profile.age==='50')}
function yyBest(from,to){var b=0;Object.keys(S.yy).forEach(function(k){if(k>=from&&(!to||k<=to)&&S.yy[k]>b)b=S.yy[k]});return b}
function fmtM(m){return String(m).replace(/\B(?=(\d{3})+$)/g,',')}
function tierLegDays(c){var n=0,d=0,end=D.add(c.start,27),t=D.today();for(var k=c.start;k<=end&&k<=t;k=D.add(k,1)){var p=plan(k);if(p&&p.role==='H'){n++;if(wkFin(k))d++}}return {n:n,d:d}}
function tierStr(c,c0){
  var e=null,m=0;MAINL.forEach(function(x){var L=(S.wt[x]||[]).filter(function(z){return z.e<2});if(L.length>m){m=L.length;e=x}});
  if(e){var L=S.wt[e].filter(function(z){return z.e<2}),u=wUnit(),bf=L.filter(function(z){return z.d<c0.start}),af=L.filter(function(z){return z.d>=c0.start});
    function mx(A){return A.reduce(function(a,z){return Math.max(a,wConv(z.w,z.u))},0)}
    var base=bf.length?mx(bf):af.length?wConv(af[0].w,af[0].u):0;
    if(base>0){var need=Math.round(base*1.1*2)/2,cur=af.length?mx(af):0;
      return {id:'str',n:'Strength',ok:cur>=need,v:cur?wFmt(cur):'—',need:wFmt(need),pct:cur/need,txt:EX[e].n.replace(/ \(.*\)/,'')+', 10% over your tier starting weight, rated Easy or Right.'}}}
  var L2=tierLegDays(c),nd=Math.max(1,Math.ceil(L2.n*0.75));
  return {id:'str',n:'Strength',ok:L2.n>0&&L2.d>=nd,v:String(L2.d),need:nd+' leg days',pct:L2.d/nd,txt:'No weights logged yet, so this counts finished leg days this cycle (75%).'}}
function tierSpr(c,c0,to){
  var T=S.tests[c.n]||{};
  if(to===2){var f=sprF(T);if(!f)return {id:'spr',n:'Speed retest',ok:false,v:'—',need:'not slower',pct:0,txt:'Log your week 1 and week 4 sprint. The retest must not be slower than week 1.'};
    return {id:'spr',n:'Speed retest',ok:T.re[f]<=T.base[f],v:T.re[f].toFixed(2)+' s',need:T.base[f].toFixed(2),pct:T.re[f]<=T.base[f]?1:.7,txt:'Week 4 must be no slower than week 1, which was '+T.base[f].toFixed(2)+' s.'}}
  var B=S.tests[c0.n]&&S.tests[c0.n].base,st=B&&B.d20,best=0;
  for(var n=c0.n;n<=c.n;n++){var X=S.tests[n]||{};[n===c0.n?null:X.base,X.re].forEach(function(r){if(r&&r.d20&&(!best||r.d20<best))best=r.d20})}
  if(!st)return {id:'spr',n:'20 m sprint',ok:false,v:best?best.toFixed(2)+' s':'—',need:'0.10 s faster',pct:0,txt:'Needs a week 1 sprint from the first cycle at this tier as the starting line.'};
  var need=Math.round((st-0.1)*100)/100;
  return {id:'spr',n:'20 m sprint',ok:!!best&&best<=need,v:best?best.toFixed(2)+' s':'—',need:need.toFixed(2),pct:best?Math.min(1,need/best):0,txt:best&&best<=need?(st-best).toFixed(2)+' s faster than your tier starting line.':'0.10 s faster than '+st.toFixed(2)+' s, your tier starting line.'}}
function tierGates(c){
  var t=tierOf(c);if(t>=5)return [];var to=t+1,c0=tierStart(c),G=[];
  if(to>=3){var yb=yyBest(c0.start),yn=TYY[to-1];G.push({id:'yy',n:'Engine test',ok:yb>=yn,v:yb?fmtM(yb):'—',need:fmtM(yn)+' m',pct:yb/yn,mark:1,txt:'Yo-Yo intermittent recovery test, level 1. Best run since this tier began.'})}
  if(to===2||to===4)G.push(tierSpr(c,c0,to));
  if(to>=3)G.push(tierStr(c,c0));
  var need=TMIN[to-1]*(tierOld()?2:1),have=c.n-c0.n+1;
  G.push({id:'time',n:'Time at this tier',ok:have>=need,v:String(Math.min(have,need)),need:need+(need===1?' cycle':' cycles'),pct:Math.min(1,have/need),txt:'Counting this cycle. '+(tierOld()?'Doubled for players 40 and up, who recover slower. ':'')+'Plus no new pain at the check-in.'});
  return G}
function tierNext(c,a){var t=tierOf(c),G=tierGates(c),ok=G.length&&G.every(function(g){return g.ok});
  if(a.pain==='yes'&&t>1)return {t:t-1,k:'down',G:G};
  if(ok&&a.pain==='no'&&a.legs!=='heavy'&&a.sore!=='wrecked')return {t:t+1,k:'up',G:G};
  return {t:t,k:'stay',G:G,why:!ok?'':a.pain==='yes'?'pain':'legs'}}
function gateRow(g,short){var cl=g.ok?' class="ok"':'',w=Math.max(0,Math.min(1,g.pct||0));
  return '<li'+cl+'><span class="n">'+(g.ok?'<i class="gok" aria-label="Done">'+IC.check+'</i>':'')+esc(g.n)+'</span><span class="v">'+esc(g.v)+' <small>/ '+esc(g.need)+'</small></span>'+(short&&g.ok?'':'<span class="bar" aria-hidden="true"><i style="width:'+Math.round(w*100)+'%"></i>'+(g.mark&&!g.ok?'<u style="left:calc(100% - 2px)"></u>':'')+'</span>')+(short?'':'<span class="d">'+g.txt+'</span>')+'</li>'}
function tierWeek(t){var c=curCyc(),cy=Object.assign({},c,{tier:t,intensity:0}),mon=D.add(c.start,7),sets=0,spr=0;
  for(var i=0;i<7;i++){var d=D.build(S.profile,cy,D.add(mon,i));d.sessions.forEach(function(s){s.items.forEach(function(x){var m=/^(\d+) × /.exec(x.dose||'');if(!m)return;if(['intervals','shuttle','tempo','accel'].indexOf(x.ex)>=0)spr+=+m[1];else if(x.ex!=='warmup')sets+=+m[1]})})}
  return {sets:sets,spr:spr,run:D.runs(S.profile,cy,mon).goal}}
function tierLadder(t){var H=[28,44,60,78,100];return '<div class="tlad" aria-hidden="true">'+TIER.map(function(x,i){return '<div class="'+(i+1<t?'done':i+1===t?'now':'')+'" style="height:'+H[i]+'%"></div>'}).join('')+'</div><div class="tladl">'+TIER.map(function(x,i){return '<span'+(i+1===t?' class="now"':'')+'><b>'+(i+1)+'</b>'+esc(x.n)+'</span>'}).join('')+'</div>'}
function tierHTML(){
  var c=curCyc(),t=tierOf(c),G=tierGates(c),dn=G.filter(function(g){return g.ok}).length;
  var h='<section class="sect tier" aria-labelledby="tierh"><span class="kick">Your tier · Cycle '+c.n+'</span><h2 class="disp" id="tierh">Tier '+t+'<br><em>'+esc(TIER[t-1].n)+'</em></h2>'+
    '<p class="lede">Tiers go up only when your tests say you are ready, never just because time passed.</p>'+tierLadder(t);
  if(t>=5)h+='<p class="mut">Top tier. Hold your numbers: the engine test, your sprint and your lifts. Pain at a check-in drops you a tier so you can rebuild safely.</p>';
  else{h+='<div class="gh"><b>To reach Tier '+(t+1)+'</b><span>'+dn+' of '+G.length+' done</span></div><ul class="gt">'+G.map(function(g){return gateRow(g)}).join('')+'</ul>';
    if(G.some(function(g){return g.id==='yy'}))h+='<div class="tacts"><button type="button" class="btn blue" data-act="yyopen">'+icon('watch')+'<span>Engine test</span></button></div>';
    var A=tierWeek(t),B=tierWeek(t+1);
    h+='<div class="gh" style="margin-top:22px"><b>What changes at Tier '+(t+1)+'</b><span>in a build week</span></div><table class="cmp"><thead><tr><th scope="col"><span class="sr">Item</span></th><th scope="col">Tier '+t+'</th><th scope="col">Tier '+(t+1)+'</th></tr></thead><tbody>'+
      [['Sets of strength work',A.sets,B.sets],['Sprint reps',A.spr,B.spr],['Easy running minutes',A.run,B.run]].map(function(r){return '<tr><td>'+r[0]+'</td><td>'+r[1]+'</td><td'+(r[2]>r[1]?' class="up"':'')+'>'+r[2]+'</td></tr>'}).join('')+'</tbody></table>'}
  h+='<p class="src">For scale: Brazilian first-division futsal players averaged 1,226 m on the engine test (Boullosa and others, 2013). Tier targets and weekly numbers are our own picks.</p></section>';
  return h}
function tierCard(c,a,res){var t=res.t,k=res.k,old=tierOf(c);
  var kick=k==='up'?'Moving up to':k==='down'?'Stepping back to':'Staying at';
  var miss=res.G.filter(function(g){return !g.ok});
  var p=k==='up'?esc(TIER[t-1].d):k==='down'?'New pain is the signal to rebuild. One tier lighter until it settles. If it is sharp or not improving, see a physio or doctor.':
    old>=5?'Top tier. Keep your numbers and your legs fresh.':res.why==='pain'?'Every gate is done, but a niggle comes first. Move up once it settles.':res.why==='legs'?'Every gate is done, but your legs need one more cycle at this load. Move up next time.':
    (miss.length===1?'One gate left before '+esc(TIER[old].n)+': '+esc(miss[0].n.toLowerCase())+', '+esc(miss[0].need)+'.':miss.length+' gates left before '+esc(TIER[old].n)+'.');
  return '<div class="tcard tb-'+k+'"><svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 4 90 27v46L50 96 10 73V27z" fill="none" stroke="currentColor" stroke-width="6"/></svg><span class="kick">'+kick+'</span><h3>Tier '+t+'<br>'+esc(TIER[t-1].n)+'</h3><p>'+p+'</p>'+
    (res.G.length?'<div class="mini" aria-hidden="true">'+res.G.map(function(g){return '<i'+(g.ok?' class="on"':'')+'></i>'}).join('')+'</div>':'')+'</div>'+
    (res.G.length&&k!=='down'?'<ul class="gt sm">'+res.G.map(function(g){return gateRow(g,true)}).join('')+'</ul>':'')}

/* ---- Engine test: Yo-Yo intermittent recovery test level 1, with beeps ----
   Shuttle = 2 x 20 m. Speeds (km/h): 10, 12, 13, 13, then 3 at 13.5, 4 at 14, then +0.5 every 8 shuttles.
   10 s active recovery after each shuttle (Krustrup and Bangsbo protocol). */
var YY=null,yyEl=null;
function yySeq(){var L=[10,12,13,13,13.5,13.5,13.5,14,14,14,14];for(var v=14.5;v<=23;v+=.5)for(var i=0;i<8;i++)L.push(v);return L}
function yyLevel(v){return Math.round((v-7.5)*2)}
function yySheet(){var K=Object.keys(S.yy).sort(),c=curCyc(),G=tierGates(c).filter(function(g){return g.id==='yy'})[0];
  var h='<div class="exh" style="margin-top:6px"><div class="cat">Engine test</div><h2 class="disp">Yo-Yo shuttle run</h2></div>'+
    '<p style="margin-top:10px">Run 20 m and back between the beeps, then walk or jog 5 m out and back for 10 seconds. The beeps speed up. Your score is the distance when you miss the line a second time.</p>'+
    '<ul class="yyset"><li><b>Set up</b>Cones at the start, at 20 m, and 5 m behind the start. A futsal court is long enough.</li><li><b>When</b>Fully warmed up, on a fresh day. Never the day after a game or a hard leg day.</li><li><b>Stop</b>Right away if you feel dizzy, sick or any sharp pain. This test is all-out, so it is not for your first cycle.</li>'+(tierOld()?'<li><b>40 and up</b>The beeps stop once you reach your target, so you never have to run to exhaustion.</li>':'')+'</ul>'+(heartHold()?'<p class="note blue">You answered yes to a heart question. Please see a doctor before this test.</p>':'')+
    (G?'<p class="mut sm">Your target for Tier '+(tierOf(c)+1)+': '+esc(G.need)+'.</p>':'')+
    (heartHold()?'':'<div class="shacts"><button type="button" class="btn blue" data-act="yygo">Start the beeps</button></div>')+
    '<div class="yyman"><label for="yyin">Ran it with a coach or another timer? Enter the distance.</label><div class="yyrow"><input id="yyin" class="txt" inputmode="numeric" autocomplete="off" placeholder="1080"><span>m</span><button type="button" class="btn sm ghost" data-act="yysave">Save</button></div><div class="terr" role="alert"></div></div>'+
    (K.length?'<p class="mut sm" style="margin-top:14px">History: '+K.slice(-6).map(function(k){return esc(fmtDate(k))+': '+fmtM(S.yy[k])+' m'}).join(' · ')+'</p>':'');
  openSheet(h,'Engine test')}
function yyPut(m){m=Math.round(m/40)*40;if(!(m>=40&&m<=4000))return false;var k=D.today(),prev=yyBest('0');S.yy[k]=Math.max(S.yy[k]||0,m);save();
  toast('Engine test: '+fmtM(m)+' m saved.');if(prev&&m>prev)celebrate([{type:'yy',v:m,d:m-prev}]);return true}
function yyOpen(){if(!yyEl){yyEl=document.createElement('div');yyEl.className='swatch yyx';yyEl.setAttribute('role','dialog');yyEl.setAttribute('aria-modal','true');yyEl.setAttribute('aria-label','Engine test');document.body.appendChild(yyEl)}
  if(!sheet.hidden)closeSheet();var L=yySeq(),t=3000,ev=[];L.forEach(function(v,i){var leg=20/(v/3.6)*1000;ev.push({t:t,i:i,p:'out'},{t:t+leg,i:i,p:'back'},{t:t+2*leg,i:i,p:'rec'});t+=2*leg+10000});
  var c0=curCyc(),cap=tierOld()&&c0&&tierOf(c0)<5?TYY[tierOf(c0)]:0;
  YY={L:L,ev:ev,e:0,t0:0,iv:0,run:false,miss:0,done:0,ph:'ready',end:null,cap:cap};yyEl.hidden=false;
  nat('awake',{id:'yy',on:true});
  try{if(navigator.wakeLock)navigator.wakeLock.request('screen').then(function(w){YY&&(YY.wake=w)}).catch(function(){})}catch(e){}
  yyPaint()}
function yyBeep(p){var c=sfxCtx();if(!c)return;try{var t=c.currentTime;[0,p==='out'?.18:-1].forEach(function(o){if(o<0)return;var os=c.createOscillator(),g=c.createGain();os.type='square';os.frequency.value=p==='back'?880:p==='rec'?660:1046;os.connect(g);g.connect(c.destination);g.gain.setValueAtTime(.0001,t+o);g.gain.exponentialRampToValueAtTime(.5,t+o+.01);g.gain.exponentialRampToValueAtTime(.0001,t+o+.16);os.start(t+o);os.stop(t+o+.2)})}catch(e){}}
function yyGo(){if(!YY)return;sfxCtx();YY.run=true;YY.t0=performance.now();YY.ph='count';yyPaint();YY.iv=setInterval(yyTick,50);yyBeep('rec')}
function yyTick(){if(!YY||!YY.run)return;var now=performance.now()-YY.t0;
  while(YY.e<YY.ev.length&&YY.ev[YY.e].t<=now){var e=YY.ev[YY.e++];YY.ph=e.p;YY.i=e.i;if(e.p==='rec')YY.done=e.i+1;if(YY.cap&&YY.done*40>=YY.cap){YY.capHit=1;yyEnd(YY.done*40);return}yyBeep(e.p);yyPaint()}
  var nx=YY.ev[YY.e],cd=$('.yycd',yyEl);if(cd&&nx)cd.textContent=Math.max(0,Math.ceil((nx.t-now)/1000));
  if(YY.e>=YY.ev.length)yyEnd(YY.done*40)}
function yyMiss(){if(!YY||!YY.run)return;YY.miss++;sfx('tap');if(YY.miss>=2){yyEnd(40*(YY.ph==='rec'?Math.max(0,YY.done-1):YY.done))}else yyPaint()}
function yyEnd(m){if(!YY)return;clearInterval(YY.iv);YY.run=false;YY.ph='end';YY.end=m;yyPaint()}
function yyPaint(){if(!YY)return;var v=YY.L[YY.i||0],i=YY.i||0,blk=0,cnt=0;for(var j=0;j<YY.L.length;j++){if(YY.L[j]===v){if(j<=i)blk++;cnt++}}
  yyEl.className='swatch yyx'+(YY.run&&YY.ph!=='rec'&&YY.ph!=='count'?' run':'');
  var top='<div class="swtop"><span>Engine test'+(YY.run?' · Level '+yyLevel(v)+' · '+v+' km/h':'')+'</span><button type="button" class="swx" data-act="yyclose" aria-label="Close engine test">'+IC.x+'</button></div>';
  if(YY.ph==='end'){yyEl.innerHTML=top+'<div class="yyres"><span class="kick">Your distance</span><div class="yystep"><button type="button" class="wstep" data-act="yyadj" data-v="-40" aria-label="40 m less">−</button><b class="yym">'+fmtM(YY.end)+'<small> m</small></b><button type="button" class="wstep" data-act="yyadj" data-v="40" aria-label="40 m more">+</button></div><p class="swhint">'+(YY.capHit?'Target reached. We stopped here so you never run to exhaustion.':'The last shuttle you finished on time. Adjust it if the app missed\u00a0one.')+'</p><div class="swrow"><button type="button" class="btn ghost" data-act="yyclose">Discard</button><button type="button" class="btn blue" data-act="yykeep"'+(YY.end<40?' disabled':'')+'>Save '+fmtM(YY.end)+' m</button></div></div>';return}
  if(!YY.run){yyEl.innerHTML=top+'<div class="yyres"><span class="kick">Ready</span><b class="yym">0<small> m</small></b><p class="swhint">Stand at the start cone. After 3 beeps, run to 20 m and turn on the next beep. Keep the phone loud and nearby, or have a friend hold it.</p></div><button type="button" class="swbig" data-act="yygo2">Start</button>';return}
  var lab=YY.ph==='count'?'Get set':YY.ph==='out'?'Run out':YY.ph==='back'?'Run back':'Recover';
  yyEl.innerHTML=top+'<div class="yyres"><span class="kick">'+lab+'</span><b class="yym">'+fmtM(YY.done*40)+'<small> m</small></b><p class="yysh">Shuttle '+blk+' of '+cnt+' at this speed · next beep in <span class="yycd">'+(YY.ph==='count'?3:'')+'</span> s</p>'+(YY.miss?'<p class="yywarn">One miss. Make the next line or the test ends.</p>':'')+'</div>'+
    '<button type="button" class="swbig" data-act="yymiss">Missed the line</button><button type="button" class="link yystop" data-act="yystop">I’m done, stop here</button>'}
function yyClose(){nat('awake',{id:'yy',on:false});if(YY){clearInterval(YY.iv);try{YY.wake&&YY.wake.release()}catch(e){}}YY=null;if(yyEl){yyEl.hidden=true;yyEl.textContent=''}if(UI.tab==='progress')render()}
function plyoDays(c){var n=0;for(var i=0;i<28;i++){var k=D.add(c.start,i);if(k>D.today())break;var d=plan(k);if(d&&d.list.some(function(it){return S.log[it.key]===1&&/Plyometrics level/.test(it.note)}))n++}return n}
function cycleSheet(){
  var a=UI.cc,c=curCyc();
  function q(id,label,opts){return '<div class="q" role="radiogroup" aria-label="'+label+'"><div class="ql">'+label+'</div><div class="seg">'+opts.map(function(o){return '<button type="button" role="radio" aria-checked="'+(a[id]===o[0])+'" data-act="cc" data-q="'+id+'" data-v="'+o[0]+'">'+esc(o[1])+'</button>'}).join('')+'</div></div>'}
  var plyOn=c.focus==='plyo'||c.light==='plyo';if(!a.light)a.light='none';
  var ok=a.legs&&a.sore&&a.pain&&a.focus&&(!plyOn||a.land);
  var T=S.tests[c.n]||{},tsum=T.base&&T.re?'<div class="sect" style="margin-top:14px">'+testTable(c.n)+'</div>':'<div class="mnote" style="margin-top:14px;background:var(--blue-soft)"><b style="color:var(--blue-ink)">Speed retest: </b>'+(T.re?'logged.':'not logged yet. It is on your week 4 leg day, or <button type="button" class="xm" data-act="logtest">log it now</button>.')+'</div>';
  var fo=[['none','Balanced']].concat(Object.keys(FOCUS).map(function(f){return [f,FOCUS[f][0]]}));
  var h='<div class="exh" style="margin-top:6px"><div class="cat">Cycle '+c.n+' check-in</div><h2 class="disp">Set the dials</h2></div><p class="mut" style="margin-top:8px">Be honest. The plan only works if it matches your real legs.</p>'+tsum+
    q('legs','How did your legs feel in games this cycle?',[['fresh','Fresh'],['mixed','Mixed'],['heavy','Heavy']])+
    q('sore','Soreness after hard days',[['barely','Barely'],['normal','Normal'],['wrecked','Wrecked for days']])+
    q('pain','Any new pain or niggles?',[['no','No'],['yes','Yes']])+
    (plyOn?q('land','How did your jump landings feel? (Plyometrics level '+(c.plyo||1)+')',[['clean','Quiet and controlled'],['wobble','Some wobble'],['pain','Painful']]):'')+
    q('focus','Main focus next cycle',fo)+
    q('light','Light add-on (about 10 minutes a week)',[['none','None']].concat(fo.slice(1).filter(function(f){return f[0]!==a.focus})))+
    '<div class="sect" style="margin-top:18px"><h3 class="disp tcq">Your tier for cycle '+(c.n+1)+'</h3>'+(a.pain&&a.legs&&a.sore?tierCard(c,a,tierNext(c,a)):'<p class="mut sm">Answer the questions above to see your tier.</p>')+'</div>'+
    '<div class="shacts"><button type="button" class="btn blue" data-act="ccgo"'+(ok?'':' disabled')+'>Build cycle '+(c.n+1)+'</button></div>';
  openSheet(h,'Cycle check-in');
}
function cycleResult(){
  var a=UI.cc,c=curCyc(),I=a.legs==='heavy'||a.sore==='wrecked'||a.pain==='yes'?-1:a.legs==='fresh'&&a.sore==='barely'?1:0;
  var t=D.today(),cw=Math.floor(D.diff(c.start,t)/7),start=cw>=4?D.monday(t):D.add(D.monday(t),7);
  var plyOn=c.focus==='plyo'||c.light==='plyo',lvl=c.plyo||1,gentle=S.profile.spots.indexOf('knees')>=0||S.profile.age==='50',cap=gentle?3:4,pmsg='';
  if(plyOn){var T=S.tests[c.n]||{},slower=(function(){var sf=sprF(T);return sf&&T.re[sf]>T.base[sf]+(sf==='d20'?0.15:0.1)})(),pd=plyoDays(c);
    if(a.land==='pain'){lvl=Math.max(1,lvl-1);pmsg='Plyometrics: back to level '+lvl+' because landings hurt. Pain on landing is a reason to see a physio.'}
    else if(a.land==='clean'&&a.pain!=='yes'&&pd>=4&&!slower&&lvl<cap){lvl++;pmsg='Plyometrics: up to level '+lvl+', '+D.PLY[lvl-1].n.toLowerCase()+'. Clean landings earned it.'}
    else pmsg='Plyometrics: staying at level '+lvl+(lvl>=cap?', the top level for you.':pd<4?'. You need at least 4 jump sessions in a cycle to move up.':slower?' while your 10 m time catches up.':' until landings feel quiet and controlled.')}
  var nf=a.focus==='none'?null:a.focus,nl=a.light==='none'||a.light===a.focus?null:a.light;
  var TR=tierNext(c,a);S.cyc.push({n:c.n+1,start:start,intensity:I,focus:nf,light:nl,plyo:lvl,tier:TR.t});UI.cc={};UI.week=null;save();render();
  var lines={1:['Ramp up','One more rep or set where it counts, and slightly shorter rests.'],0:['Hold and sharpen','Same numbers as last cycle. Make every rep cleaner.'],'-1':['Dial back','Fewer sets and intervals, longer rests. Sleep and recovery come first.']}[I];
  var fl=nf?'Main focus: '+FOCUS[nf][0].toLowerCase()+'. '+FOCUS[nf][1]:'Balanced: no extra emphasis.';if(nl)fl+=' Light add-on: '+FOCUS[nl][0].toLowerCase()+'.';if(pmsg)fl+=' '+pmsg;
  openSheet('<div class="exh" style="margin-top:6px"><div class="cat">Cycle '+(c.n+1)+'</div><h2 class="disp">'+esc(lines[0])+'</h2></div><p style="margin-top:10px">'+esc(lines[1])+' '+esc(fl)+'</p><p style="margin-top:10px"><b>Tier '+TR.t+', '+esc(TIER[TR.t-1].n)+'.</b> '+(TR.k==='up'?esc(TIER[TR.t-1].d):TR.k==='down'?'One tier lighter until the pain settles.':'Same tier, same\u00a0volume.')+'</p>'+(a.pain==='yes'?'<div class="mnote" style="margin-top:14px"><b>About that niggle: </b>work around it, not through it. If it is sharp, swollen or not improving after a week, see a physio or doctor.</div>':'')+'<p class="mut" style="margin-top:14px">Cycle '+(c.n+1)+' starts '+esc(rel(start).toLowerCase()==='today'?'today':fmtDate(start,true))+'.</p><div class="shacts"><button type="button" class="btn blue" data-act="close">Let’s go</button></div>','Cycle result');
  burst(window.innerWidth/2,window.innerHeight/2);if(TR.k==='up')celebrate([{type:'tier',t:TR.t}]);checkAch();
}

/* ---- actions ---- */
function toggle(key,val){
  var before=S.log[key];
  if(val===undefined)val=before===1?0:1;
  if(val)S.log[key]=val;else delete S.log[key];
  if(val===1&&before!==1)nat('haptic',{k:'log'});
  var t=D.today();
  if(val===1&&new Date().getHours()<7)S.flags.early=1;
  if(val===1&&S.last&&D.diff(S.last,t)>=7)S.flags.comeback=1;
  if(val===1)S.last=t;
  save();
  return before;
}
function burst(x,y){
  if(FIG.reduce())return;
  var b=document.createElement('div');b.className='burst';b.style.left=x+'px';b.style.top=y+'px';
  var cs=['var(--blue)','var(--orange)','var(--ink)'];
  for(var i=0;i<14;i++){var a=Math.PI*2*i/14+Math.random()*.4,r=50+Math.random()*50,e=document.createElement('i');e.style.background=cs[i%3];e.style.setProperty('--x',(Math.cos(a)*r).toFixed(0)+'px');e.style.setProperty('--y',(Math.sin(a)*r-20).toFixed(0)+'px');e.style.setProperty('--r',(Math.random()*360|0)+'deg');b.appendChild(e)}
  document.body.appendChild(b);setTimeout(function(){b.remove()},1000);
}
var toastT=0;
function toast(m){var t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(toastT);toastT=setTimeout(function(){t.classList.remove('on')},2600)}
function fuelRefresh(k){if(UI.tab!=='today'||(UI.date||D.today())!==k||k!==D.today())return;var el=$('#view .fuel');if(!el)return;var d=plan(k);if(!d)return;var html=fuelCard(d,k,stat(k));if(!html)return;var w=document.createElement('div');w.innerHTML=html;var n=w.firstChild;if(n&&n.outerHTML!==el.outerHTML)el.replaceWith(n)}
function afterCheck(key,el,force){
  var k=key.split('|')[0],s=stat(k),items=[];
  fuelRefresh(k);
  if(/\|game:played$/.test(key)&&S.log[key]===1){items.push({type:'game',n:counts().games})}
  var mon=D.monday(k),ws=weekStat(mon),ww=weekWork(mon),wc=cycFor(mon),dy=plan(k);
  if(s.t&&s.d+s.s>=s.t&&s.d>0&&dy&&dy.role!=='G'&&!S.flags['wc'+k]&&(S.log[key]===1||force)){S.flags['wc'+k]=1;if(S.flags['fg:'+k]&&!S.flags['fgs:'+k])UI.fgPend=k;items.push({type:'wk',k:k,d:s.d,t:s.t,sk:s.s,ti:dy.title,mins:dy.sessions.reduce(function(a,x){return a+(x.mins||0)},0),wf:ww.f,n:finCount()});save()}
  if(ww.n&&ww.p>=.8&&!S.flags['w'+mon]&&wc){S.flags['w'+mon]=1;var gw=0;for(var gi=0;gi<7;gi++)if(S.log[D.add(mon,gi)+'|game:played']===1)gw++;items.push({type:'week',w:Math.min(3,Math.floor(D.diff(wc.start,mon)/7)),d:ws.d,g:gw,p:ww.p});save()}
  if(items.length){celebrate(items,k);checkAch();return}
  if(s.t&&s.d+s.s===s.t&&s.d>0&&S.log[key]===1){
    var r=el&&el.getBoundingClientRect?el.getBoundingClientRect():{left:innerWidth/2,top:innerHeight/2,width:0,height:0};
    burst(r.left+r.width/2,r.top+r.height/2);sfx('finish');
    var d=plan(k);toast(d&&d.role==='G'?'Game logged. Check in tomorrow.':'Day done. That is how the second half is won.');
  }
  checkAch();
}
function radio(el){var g=el.closest('[role=radiogroup]');if(!g)return;$$('[role=radio]',g).forEach(function(b){b.setAttribute('aria-checked',b===el?'true':'false')})}
function updateRow(key){
  // patch Today in place so rings and checks animate instead of redrawing
  var k=key.split('|')[0];
  if(UI.tab!=='today'||(UI.date||D.today())!==k){render();return}
  var day=plan(k);if(!day){render();return}
  var st=stat(k),fl=$('.ring .fl'),num=$('.ring .num div');
  if(fl&&num){var C=2*Math.PI*36;fl.setAttribute('stroke-dashoffset',(C*(1-(st.t?st.d/st.t:0))).toFixed(1));num.innerHTML=st.d+'/'+st.t+'<small>done</small>';$('.ring').setAttribute('aria-label',st.d+' of '+st.t+' done')}
  day.sessions.forEach(function(s){
    var sec=$('section[data-sid="'+s.id+'"]');if(!sec)return;
    if(s.id==='game'){var it=s.items[0],on=S.log[it.key]===1,b=$('.played',sec);if(b){b.setAttribute('aria-pressed',on);$('b',b).textContent=on?'Game played':'Mark game played';$('span span',b).textContent=on?'Nice. Check in tomorrow morning so the plan can adapt.':'Tap after the final whistle.'}return}
    s.items.forEach(function(it){if(it.tip||!it.key)return;var b=sec.querySelector('.ck[data-k="'+CSS.escape(it.key)+'"]');if(!b)return;var v=S.log[it.key],row=b.closest('.item'),x=EX[it.ex];
      b.setAttribute('aria-pressed',v===1);b.classList.toggle('sk',v===2);b.setAttribute('aria-label',x.n+(v===1?': done':v===2?': skipped':': mark done'));
      row.classList.toggle('done',v===1);row.classList.toggle('skip',v===2)});
    var keys=s.items.filter(function(i){return !i.tip&&!i.opt&&i.key}).map(function(i){return i.key}),sa=$('.sact',sec);
    if(sa){var all=keys.length&&keys.every(function(q){return S.log[q]===1}),open=keys.filter(function(q){return !S.log[q]}).length;
      sa.innerHTML=open?'<button type="button" data-act="sall" data-sid="'+s.id+'">Mark all done</button>':all?'<button type="button" data-act="sclear" data-sid="'+s.id+'">Undo</button>':''}
  });
  fuelRefresh(k);
  // keep the start buttons and the Finish workout box in step with the checks
  var w=document.createElement('div'),tg=$('#view .tgo');
  if(tg&&!day.sessions.some(function(x){return x.app})){w.innerHTML=focusActs(day,k,st,st.t&&st.d+st.s>=st.t);var tn=w.querySelector('.tgo');if(tn&&tn.innerHTML!==tg.innerHTML)tg.innerHTML=tn.innerHTML}
  var fbx=$('#view .finbox'),fh=finBox(k,day),exd=$('#view details.exfold');
  if(fbx){if(fh){w.innerHTML=fh;fbx.replaceWith(w.firstChild)}else fbx.remove()}else if(fh&&exd)exd.insertAdjacentHTML('beforeend',fh);
}

/* ---- Anonymous usage counts (PostHog). GitHub Pages copy and the iPhone app only; the Claude artifact blocks outside calls.
   Every event goes through an(): only the property names listed per event are kept, values must be short
   plain words or numbers. Never send health answers, ratings, weights, times, names or typed text. ---- */
var AN_KEY='phc_rgSgQCa5xEvC56NWFDKNb8N9mdmZWU6XyGfXPsSFMWyh',AN_HOST='https://us.i.posthog.com',AN_SITE='bpopken.github.io',AN_V='2026-12-12';
var AN_OFF='second-half-an',AN_ID='second-half-aid',anLast=0;
var AN_EV={onboarding_started:[],onboarding_step_viewed:['step','n','phase','dir'],onboarding_completed:['start'],backup_restored:[],
  app_opened:['days','cw'],tab_viewed:['tab'],workout_started:['dtype','cw'],workout_finished:['done','total'],own_plan_done:[],catchup_answered:['choice'],game_logged:[],checkin_completed:['kind'],
  guide_opened:['ex'],gym_today_switched:['on'],weight_logged:['ex'],speed_test_logged:['test'],hype_card_opened:[],celebration_shown:['kind'],cycle_recap_viewed:[],share_card_made:[],game_schedule_changed:[],settings_changed:['setting']};
// Exercise ids that may be sent. Maintenance, balance and sit-to-rise work (tied to trouble spots) is sent as "other".
var AN_EXOK=['futsal','small','full','warmup','wgs','mobility','foamroll','appstr','apprun','appball','cooldown','walk','squat','bbsquat','legpress','legcurl','rdl','split','stepup','bridge','calf','nordic','copenhagen','pushup','bwsquat','bprow','row','plank','deadbug','snapdown','squatjump','skater','linehops','pogo','bikeeasy','biketempo','bikeint','zone2','tempo','accel','shuttle','intervals','shuffle','dribbling','touches','broadjump','test10','test20','test5105','wallpass'];
var AN_SETOK=['days','len','mode','equip','focus','light','sched','sfx','snd'];
var AN_ROLE={H:'leg day',U:'upper body',P:'primer',R:'recovery',X:'off day',G:'game'};
var AN_CEL={ach:'achievement',achs:'achievement',level:'level up',week:'week complete',wk:'week complete',pb:'personal best',game:'game',tier:'tier up',yy:'fitness test'};
function anArtifact(){return !!(window.claude&&window.claude.use)}
// the iPhone app (Capacitor) counts too; Ben said yes on Dec 12 2026
function anNative(){try{return !!(window.Capacitor&&window.Capacitor.isNativePlatform&&window.Capacitor.isNativePlatform())}catch(e){return false}}
function anCan(){return !anArtifact()&&(location.hostname===AN_SITE||anNative()||window.__AN_FORCE===true)}
function anOn(){try{return localStorage.getItem(AN_OFF)!=='0'}catch(e){return true}}
function anLive(){return anCan()&&anOn()&&!UI.preview}
function anId(){var id=null;try{id=localStorage.getItem(AN_ID)}catch(e){}
  if(!id||!/^[a-z0-9-]{8,40}$/.test(id)){id=(window.crypto&&crypto.randomUUID)?crypto.randomUUID():'x'+Date.now().toString(36)+Math.random().toString(36).slice(2,12);try{localStorage.setItem(AN_ID,id)}catch(e){}}return id}
function anEx(id){return AN_EXOK.indexOf(id)>=0?id:'other'}
function an(ev,props){try{
  if(!anLive())return;var keys=AN_EV[ev];if(!keys)return;
  var P={app_v:AN_V,home:isStandalone(),platform:anNative()?'ios app':'web',$process_person_profile:false};
  keys.forEach(function(k){var v=props&&props[k];if(typeof v==='number'&&isFinite(v))P[k]=Math.round(v);else if(typeof v==='boolean')P[k]=v;else if(typeof v==='string'&&/^[a-z0-9 ]{1,24}$/i.test(v))P[k]=v});
  fetch(AN_HOST+'/i/v0/e/',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'omit',keepalive:true,
    body:JSON.stringify({api_key:AN_KEY,event:ev,distinct_id:anId(),properties:P})}).catch(function(){});
}catch(e){}}
function anOpen(){if(!S.profile||!anLive())return;var now=Date.now();if(now-anLast<18e5)return;anLast=now;
  var c=curCyc(),t=D.today();an('app_opened',{days:S.flags.since?D.diff(S.flags.since,t):0,cw:c?Math.min(4,Math.floor(D.diff(c.start,t)/7)+1):0})}
function anStep(){var st=STEPS[UI.step];if(UI.anSt===UI.step||st==='welcome')return;UI.anSt=UI.step;
  var ph=PHASES.filter(function(x){return x[1].indexOf(st)>=0})[0];an('onboarding_step_viewed',{step:st,n:UI.step,phase:ph?ph[0]:'',dir:UI.dir<0?'back':'forward'})}
function anClick(a,el){try{
  if(!anLive())return;var g=function(n){return el.getAttribute(n)||''},later=function(f){setTimeout(function(){try{f()}catch(e){}},0)};
  switch(a){
    case 'tab':an('tab_viewed',{tab:g('data-v')});break;
    case 'medit':case 'gear':an('tab_viewed',{tab:'settings'});break;
    case 'gym':{var d=plan(g('data-d'));an('workout_started',{dtype:d&&AN_ROLE[d.role]||'other',cw:d&&d.wk!=null?d.wk+1:0});break}
    case 'fingo':{var F=UI.fin;if(!F)break;later(function(){var L=gymItems(F.k);an('workout_finished',{done:L.filter(function(it){return S.log[it.key]===1}).length,total:L.length})});break}
    case 'appdone':{var k1=g('data-k');if(S.log[k1]!==1)later(function(){if(S.log[k1]===1)an('own_plan_done')});break}
    case 'ck':{if(!el.classList.contains('played'))break;var k2=g('data-k');if(S.log[k2]!==1)later(function(){if(S.log[k2]===1)an('game_logged')});break}
    case 'cudid':an('catchup_answered',{choice:'did it'});break;
    case 'cuskip':an('catchup_answered',{choice:'skipped'});break;
    case 'cuother':an('catchup_answered',{choice:'something else'});break;
    case 'cisend':an('checkin_completed',{kind:'post game'});break;
    case 'ccgo':an('checkin_completed',{kind:'cycle'});break;
    case 'ex':an('guide_opened',{ex:anEx(g('data-ex'))});break;
    case 'gymday':{var k3=g('data-d');later(function(){an('gym_today_switched',{on:!!S.flags['gym:'+k3]})});break}
    case 'hype':{if(g('data-lk'))break;var hk=g('data-d'),open0=UI.hypeK===hk?UI.hype:!S.flags['hx'+hk];if(!open0)an('hype_card_opened');break}
    case 'wrap':an('cycle_recap_viewed');break;
    case 'recapshare':an('share_card_made');break;
    case 'gwsave':an('game_schedule_changed');break;
    case 'bkyes':an('backup_restored');break;
    case 'set':{var f=g('data-f');if(!UI.draft&&S.profile&&AN_SETOK.indexOf(f)>=0)an('settings_changed',{setting:f});break}
  }
}catch(e){}}
document.addEventListener('click',function(e){
  var el=e.target.closest('[data-act]');if(!el)return;
  var a=el.getAttribute('data-act');
  anClick(a,el);
  switch(a){
    case 'tab':if(el.getAttribute('data-v')==='today'&&UI.tab==='today')UI.date=null;go(el.getAttribute('data-v'));break;
    case 'gear':go('settings');break;
    case 'menu':menuToggle();break;
    case 'medit':menuToggle(false);go('settings');break;
    case 'mhome':menuToggle(false);homeSheet();break;
    case 'mintro':menuToggle(false);UI.preview=true;UI.draft=null;UI.step=0;UI.dir=1;openSetup();break;
    case 'pvexit':endPreview();break;
    case 'mbk':menuToggle(false);bkSheet();break;
    case 'munc':menuToggle(false);uncSheet();break;
    case 'mabout':menuToggle(false);aboutSheet();break;
    case 'mstop':menuToggle(false);stopSheet();break;
    case 'heartopen':heartSheet();break;
    case 'hq':{UI.hq[+el.getAttribute('data-i')]=+el.getAttribute('data-v');radio(el);var hs2=$('[data-act=heartsave]',panel);if(hs2)hs2.disabled=UI.hq.some(function(x){return x==null});var hy=$('.hqyes',panel);if(hy)hy.hidden=!UI.hq.some(function(x){return x===1});break}
    case 'heartsave':{if(UI.hq.some(function(x){return x==null}))break;var yes=UI.hq.some(Boolean);S.heart={a:UI.hq.slice(),d:D.today()};save();bump();closeSheet();render();toast(yes?'Saved. Please see a doctor before hard training.':'Saved. Thanks for checking.');break}
    case 'heartok':{S.heart=Object.assign({},S.heart,{ok:1});save();bump();render();toast('Thanks. The speed and engine tests are back in your plan.');break}
    case 'retoff':{S.ret=Object.assign({},S.ret,{off:1});save();bump();render();toast('Full plan back.');break}
    case 'rfok':{S.flags['rfok'+el.getAttribute('data-g')]=1;save();bump();render();break}
    case 'sick':{var sk='sick:'+D.today();if(S.flags[sk])delete S.flags[sk];else S.flags[sk]=1;save();bump();closeSheet();render();toast(S.flags[sk]?'Rest day. Hard training is off for today.':'Plan back for today.');break}
    case 'mres':menuToggle(false);resSheet();break;
    case 'bksave':bkFile('second-half-backup-'+D.today()+'.json',bkText());break;
    case 'bkcopy':bkCopy(bkText());break;
    case 'bkpaste':{var pt=$('#bkin');bkCheck(pt?pt.value:'');break}
    case 'bkyes':bkRestore();break;
    case 'bkno':UI.bkp=null;$('#bkc').innerHTML='';break;
    case 'home':UI.date=null;go('today');break;
    case 'date':{var v=el.getAttribute('data-v'),cur=UI.date||D.today();UI.date=v==='today'?null:D.add(cur,+v);if(UI.date===D.today())UI.date=null;render();break}
    case 'day':UI.date=el.getAttribute('data-v');if(UI.date===D.today())UI.date=null;go('today');break;
    case 'week':UI.week=+el.getAttribute('data-v');render();break;
    case 'ck':{var key=el.getAttribute('data-k');toggle(key);if(S.log[key]===1&&!/\|game:played$/.test(key))sfx('tap');if(el.getAttribute('data-close'))closeSheet();if(gym&&!gym.hidden){gymAfter(key);break}updateRow(key);var nb=document.querySelector('[data-act="ck"][data-k="'+CSS.escape(key)+'"]');afterCheck(key,nb||el);listAdvance(key);break}
    case 'skip':{var k2=el.getAttribute('data-k');toggle(k2,S.log[k2]===2?0:2);closeSheet();updateRow(k2);break}
    case 'sall':case 'sclear':{var sid=el.getAttribute('data-sid'),dk=UI.date||D.today(),d=plan(dk),last=null;
      d.sessions.forEach(function(s){if(s.id!==sid)return;s.items.forEach(function(it){if(it.tip||!it.key)return;if(a==='sall'){if(!S.log[it.key]){S.log[it.key]=1;last=it.key}}else delete S.log[it.key]})});
      if(a==='sall'&&last){if(new Date().getHours()<7)S.flags.early=1;if(S.last&&D.diff(S.last,D.today())>=7)S.flags.comeback=1;S.last=D.today()}
      save();updateRow(dk+'|x');if(last)afterCheck(last,el);break}
    case 'celfuel':{var ck=el.getAttribute('data-d');S.fuel[ck]=Object.assign({},S.fuel[ck]||{},{done:1});save();var cb=el.closest('.crf');if(cb)cb.innerHTML='<b>'+IC.check+' Refueled. Nice\u00a0work\u00a0today.</b>';if(UI.tab==='today'){var yc=scrollY;render();scrollTo(0,yc)}break}
    case 'celfuelx':{var cx=el.closest('.crf');if(cx)cx.remove();break}
    case 'celfuelpick':{UI.fuelOpen=el.getAttribute('data-d');if(UI.tab==='today'){var yp=scrollY;render();scrollTo(0,yp)}nextCel();break}
    case 'finsheet':finSheet(el.getAttribute('data-d'));break;
    case 'finv':{if(!UI.fin)break;UI.fin.v[el.getAttribute('data-k')]=+el.getAttribute('data-v');radio(el);var fb=$('#panel [data-act="fingo"]');if(fb)fb.textContent=finLabel();break}
    case 'fingo':{var F=UI.fin;if(!F)break;var lk=null;Object.keys(F.v).forEach(function(q){if(!S.log[q]){S.log[q]=F.v[q];lk=q}});UI.fin=null;
      if(lk){S.last=D.today();save();closeSheet();var yfn=scrollY;render();scrollTo(0,yfn);afterCheck(lk,null,true)}else closeSheet();break}
    case 'ex':exSheet(el.getAttribute('data-ex'),el.getAttribute('data-k'));break;
    case 'close':closeSheet();break;
    case 'play':if(sheetFig){var p=!sheetFig.playing();sheetFig.play(p);el.textContent=p?'Pause':'Play'}break;
    case 'ciw':case 'cirf':{var gw=el.getAttribute('data-g'),A2=UI.ci[gw]=UI.ci[gw]||{},wv=el.getAttribute('data-v');if(a==='ciw')A2.where=A2.where===wv?null:wv;else{A2.rf=(A2.rf||[]).slice();var ri=A2.rf.indexOf(wv);if(ri>=0)A2.rf.splice(ri,1);else A2.rf.push(wv)}var sec=el.closest('.ci');if(sec)sec.outerHTML=checkinCard(gw);break}
    case 'ci':{var g=el.getAttribute('data-g');UI.ci[g]=UI.ci[g]||{};UI.ci[g][el.getAttribute('data-q')]=+el.getAttribute('data-v');radio(el);if(el.getAttribute('data-q')==='pain'){var sc=el.closest('.ci');if(sc){sc.outerHTML=checkinCard(g);break}}var A=UI.ci[g],sb=$('[data-act=cisend]');if(sb)sb.disabled=!(A.legs!=null&&A.sleep!=null&&A.pain!=null);break}
    case 'cisend':{var g2=el.getAttribute('data-g'),ans=UI.ci[g2];if(!ans)break;S.checks[g2]={legs:ans.legs,sleep:ans.sleep,pain:ans.pain};if(ans.pain>=1){if(PAINW[ans.where])S.checks[g2].where=ans.where;if(ans.rf&&ans.rf.length)S.checks[g2].rf=ans.rf.slice()}delete S.over[g2];save();var lv=D.readiness(S.checks[g2]);if(S.checks[g2].rf)lv=2;var y2=scrollY;render();scrollTo(0,y2);toast(S.checks[g2].rf?'Get it checked before your next game. Hard work is off for now.':['Green light. Train as planned.','Plan trimmed for heavy legs.','Reset day. Hard work is off until the next game.'][lv]);checkAch();break}
    case 'adjoff':case 'adjon':{var dk=el.getAttribute('data-d');if(S.adj[dk]){S.adj[dk].off=a==='adjoff';save();var y3=scrollY;render();scrollTo(0,y3);toast(a==='adjoff'?'Original plan back.':'Adjusted plan back.')}break}
    case 'gym':openGym(el.getAttribute('data-d'));break;
    case 'tmr':tTap(el.getAttribute('data-k'));break;
    case 'ankup':{S.ank.lvl=Math.min(4,S.ank.lvl+1);S.ank.since=D.today();save();var ya=scrollY;render();scrollTo(0,ya);toast('Level '+S.ank.lvl+': '+ANKN[S.ank.lvl]+'.');break}
    case 'ankwait':{S.ank.since=D.today();save();var ya2=scrollY;render();scrollTo(0,ya2);toast('Staying at level '+S.ank.lvl+'. We will check again in a few sessions.');break}
    case 'srtlog':srtSheet(el.getAttribute('data-d'),el.getAttribute('data-k'));break;
    case 'srtsave':{var sd=el.getAttribute('data-d'),sk=el.getAttribute('data-k'),sv=srtRead();if(sv==null){var te=$('.terr',panel);if(te)te.textContent='Enter a score from 0 to 10.';var si=$('.srin',panel);if(si)si.focus();break}S.srt[sd]=sv;if(sk&&!S.log[sk])S.log[sk]=1;save();closeSheet();if(!gymAfter(sk||'')){var ys=scrollY;render();scrollTo(0,ys)}toast('Sit-to-rise score saved: '+S.srt[sd]+' / 10.');break}
    case 'legs':{var lg=el.getAttribute('data-d');S.gl[lg]=+el.getAttribute('data-v');sfx(S.gl[lg]>=4?'legs_ohh':'tap');save();var yl=scrollY;render();scrollTo(0,yl);toast(S.gl[lg]>=4?'Strong finish. That is the training showing up.':'Saved. This is what we are building toward.');break}
    case 'legskip':{S.flags['gls'+el.getAttribute('data-d')]=1;save();var yl2=scrollY;render();scrollTo(0,yl2);break}
    case 'recap':openRecap(el.getAttribute('data-v'));break;
    case 'recapshare':recapCard(el.getAttribute('data-v'));break;
    case 'fuelopen':{UI.fuelOpen=el.getAttribute('data-d');var yf=scrollY;render();scrollTo(0,yf);break}
    case 'fuelclose':{UI.fuelOpen=null;var yf2=scrollY;render();scrollTo(0,yf2);break}
    case 'fuelpick':{var fk=el.getAttribute('data-d');S.fuel[fk]=Object.assign({},S.fuel[fk]||{},{p:el.getAttribute('data-v')});UI.fuelOpen=null;save();var yf3=scrollY;render();scrollTo(0,yf3);toast('Refuel plan set: '+FUEL[S.fuel[fk].p].n+'.');break}
    case 'fueldone':{var fk2=el.getAttribute('data-d');S.fuel[fk2]=Object.assign({},S.fuel[fk2]||{},{done:1});UI.fuelOpen=null;save();var yf4=scrollY;render();scrollTo(0,yf4);toast('Refueled. Nice work\u00a0today.');break}
    case 'runstart':{var rk=el.getAttribute('data-d'),rd=plan(rk);if(!rd||!rd.run)break;RT={k:rk,m:rd.run.m,acc:0,t0:Date.now(),run:true};clearInterval(rtI);rtI=setInterval(rtTick,1000);var yr=scrollY;render();scrollTo(0,yr);break}
    case 'runpause':{if(!RT)break;if(RT.run){RT.acc+=Date.now()-RT.t0;RT.run=false}else{RT.t0=Date.now();RT.run=true;clearInterval(rtI);rtI=setInterval(rtTick,1000)}var yr2=scrollY;render();scrollTo(0,yr2);break}
    case 'runlog':{var rk2=el.getAttribute('data-d');if(!RT||RT.k!==rk2)break;var rm=Math.round(rtSecs()/60);RT=null;clearInterval(rtI);rtI=0;if(rm<1){toast('Under a minute, so nothing was logged.');render();break}runLog(rk2,rm,'run');var yr3=scrollY;render();scrollTo(0,yr3);toast(rm+' easy minutes logged.');break}
    case 'runapp':runSheet(el.getAttribute('data-d'));break;
    case 'runvia':{UI.runVia=el.getAttribute('data-v');Array.prototype.forEach.call(panel.querySelectorAll('[data-act=runvia]'),function(b){b.setAttribute('aria-checked',String(b===el))});break}
    case 'runsave':{var rk3=el.getAttribute('data-d'),ri=panel.querySelector('.rmin'),rv=ri?+ri.value:0;if(!(rv>=1&&rv<=300)){var re=panel.querySelector('.terr');if(re)re.textContent='Enter the minutes, from 1 to 300.';if(ri)ri.focus();break}
      runLog(rk3,rv,UI.runVia||'run');closeSheet();var yr4=scrollY;render();scrollTo(0,yr4);toast(Math.round(rv)+' minutes logged.');break}
    case 'runundo':{var rk4=el.getAttribute('data-d');delete S.run[rk4];save();bump();var yr5=scrollY;render();scrollTo(0,yr5);break}
    case 'runtempo':case 'runeasy':{var rk5=el.getAttribute('data-d');if(el.getAttribute('data-act')==='runtempo')S.flags['rt:'+rk5]=1;else delete S.flags['rt:'+rk5];save();bump();var yr6=scrollY;render();scrollTo(0,yr6);break}
    case 'fuelundo':{var fk3=el.getAttribute('data-d');if(S.fuel[fk3])delete S.fuel[fk3].done;save();var yf5=scrollY;render();scrollTo(0,yf5);break}
    case 'fgsheet':UI.fgSel=null;fgSheet(el.getAttribute('data-d'));break;
    case 'fgsel':{if(el.disabled)break;UI.fgSel={k:el.getAttribute('data-d'),v:el.getAttribute('data-v')};radio(el);break}
    case 'fgset':{var fk=el.getAttribute('data-d'),fv=UI.fgSel&&UI.fgSel.k===fk?UI.fgSel.v:fgAdvice(fk).rec;if(fv==='i'&&fgAdvice(fk).off)fv='l';S.flags['fg:'+fk]=fv;delete S.flags['fgk:'+fk];delete S.flags['fgs:'+fk];save();bump();closeSheet();UI.exo=fk;var fy=scrollY;render();scrollTo(0,fy);toast('Gym workout ready.');break}
    case 'fgoff':{var fo=el.getAttribute('data-d');delete S.flags['fg:'+fo];delete S.flags['fgk:'+fo];delete S.flags['fgs:'+fo];save();bump();closeSheet();var fy2=scrollY;render();scrollTo(0,fy2);toast('Back to today’s plan.');break}
    case 'fgkeep':{var fq=el.getAttribute('data-d');S.flags['fgk:'+fq]=1;save();bump();closeSheet();var fy3=scrollY;render();scrollTo(0,fy3);toast('Original week kept.');break}
    case 'gymday':{var gk=el.getAttribute('data-d');if(S.flags['gym:'+gk])delete S.flags['gym:'+gk];else S.flags['gym:'+gk]=1;save();bump();var gy=scrollY;render();scrollTo(0,gy);toast(S.flags['gym:'+gk]?'Gym versions on for this day.':'Back to your usual equipment.');break}
    case 'swdo':swDo(el.getAttribute('data-k'),el.getAttribute('data-ex'));break;
    case 'swundo':swUndo(el.getAttribute('data-k'));break;
    case 'wlog':wSheet(el.getAttribute('data-k'));break;
    case 'wstep':{var bx=el.closest('.wbox'),inp=$('.wv',bx),ex3=bx.getAttribute('data-ex'),cv=parseFloat(inp.value)||0;inp.value=Math.max(0,Math.round((cv+(+el.getAttribute('data-v'))*WT[ex3][wUnit()])*10)/10);break}
    case 'weff':{radio(el);UI.weff=+el.getAttribute('data-v');break}
    case 'wsets':radio(el);break;
    case 'rstep':{var rbx=el.closest('.wbox'),rin=$('.rv',rbx),rcv=parseInt(rin.value,10)||0;rin.value=Math.max(1,Math.min(100,rcv+(+el.getAttribute('data-v'))));break}
    case 'wunit':{var bx2=el.closest('.wbox'),inp2=$('.wv',bx2),cv2=parseFloat(inp2.value);var from=wUnit();S.flags.kg=from==='lb'?1:0;if(!S.flags.kg)delete S.flags.kg;save();if(isFinite(cv2))inp2.value=wConv(cv2,from);$$('.wunit').forEach(function(b){b.textContent=wUnit()});toast('Weights now in '+(wUnit()==='kg'?'kilograms':'pounds')+'.');break}
    case 'wsave':{var wk=el.getAttribute('data-k'),wit=itemByKey(wk),wb2=$('#panel .wbox');if(wit&&wb2){var r1=wRead(wb2);if(!logSave(wit.ex,wk.split('|')[0],r1)){toast(r1.kind==='r'?'Enter your reps first.':'Enter a weight first.');break}if(S.log[wk]!==1)toggle(wk,1);else save();closeSheet();var yw=scrollY;render();scrollTo(0,yw);toast('Saved '+logFmt(r1.kind==='r'?{r:r1.r,s:r1.s}:{w:r1.w,u:wUnit(),r:r1.r,s:r1.s},r1.kind)+'.');if(!gymAfter(wk)){afterCheck(wk,null);listAdvance(wk)}}break}
    case 'cudid':cuMark(el.getAttribute('data-d'),1);toast('Logged. Nice.');break;
    case 'cuskip':cuMark(el.getAttribute('data-d'),2);toast('Marked as skipped.');break;
    case 'cuother':{UI.cuo=el.getAttribute('data-d');UI.cuText='';UI.cuErr='';var yc=scrollY;render();scrollTo(0,yc);var ta=$('.cuf textarea');if(ta)ta.focus({preventScroll:true});break}
    case 'cucancel':{UI.cuo=null;var yc2=scrollY;render();scrollTo(0,yc2);break}
    case 'cuhide':{UI.cuHide=true;var yc3=scrollY;render();scrollTo(0,yc3);break}
    case 'gclose':closeGym();break;
    case 'gdone':gymMark(1);break;
    case 'gskip':gymMark(2);break;
    case 'gprev':{var GL0=gymItems(GYM.k),c0=GL0[GYM.i];if(c0&&c0.ex==='warmup'&&GYM.sub>0){GYM.sub--;wsStop();gymRender('l')}else if(GYM.i>0){GYM.i--;gymRender('l')}break}
    case 'swopen2':swOpen(el.closest('.tlog'));break;
    case 'swgo':swGo();break;
    case 'swclose':swClose();break;
    case 'swredo':SW.el=0;SW.run=false;swPaint();break;
    case 'swsave':{var sb=SW.b,si=SW.i,sv=Math.round(SW.el/10)/100,L2=TLIM[SW.tt];if(!(sv>=L2[0]&&sv<=L2[1])){toast('That time looks off. Redo it, or type it in.');break}swClose();tryPut(sb,si,sv);break}
    case 'wsnext':if(GYM.sub<WSUB.length-1){GYM.sub++;wsStop();gymRender('r')}break;
    case 'wstmr':wsTap();break;
    case 'wsrun':{var ri=+el.getAttribute('data-v');GYM.runs=GYM.runs||[];GYM.runs[ri]=!GYM.runs[ri];if(GYM.runs[ri])sfx('tap');gymRender();break}
    case 'gnext':{var GL=gymItems(GYM.k),c1=GL[GYM.i];if(c1&&c1.ex==='warmup'&&GYM.sub<WSUB.length-1){GYM.sub++;wsStop();gymRender('r')}else if(GYM.i<GL.length-1){GYM.i++;gymRender('r')}break}
    case 'hype':{if(el.getAttribute('data-lk'))break;var hk=el.getAttribute('data-d'),cur0=UI.hypeK===hk?UI.hype:!S.flags['hx'+hk];UI.hypeK=hk;UI.hype=!cur0;if(cur0){S.flags['hx'+hk]=1;save()}var yh=scrollY;render();scrollTo(0,yh);break}
    case 'donefold':{var dk3=el.getAttribute('data-d');UI.exo=UI.exo===dk3?null:dk3;var y4=scrollY;render();scrollTo(0,y4);if(UI.exo){var fo=$('#view details.exfold');if(fo)fo.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'})}break}
    case 'exfold':{e.preventDefault();var xk=el.getAttribute('data-d');UI.exo=UI.exo===xk?null:xk;el.parentNode.open=UI.exo===xk;break}
    case 'appsheet':appSheet(el.getAttribute('data-d'),el.getAttribute('data-sid'));break;
    case 'apptog':el.setAttribute('aria-pressed',el.getAttribute('aria-pressed')==='true'?'false':'true');break;
    case 'appuse':{var ak=el.getAttribute('data-d'),as2=el.getAttribute('data-sid'),tg=$('.apptog',panel),L=PLANL[APPF[as2]];appSet(ak,as2,true,!tg||tg.getAttribute('aria-pressed')==='true');closeSheet();render();window.scrollTo(0,0);toast('Your '+L+' is set for today.');break}
    case 'appoff':{appSet(el.getAttribute('data-d'),el.getAttribute('data-sid'),false);var y2=scrollY;render();scrollTo(0,y2);toast('Second Half exercises are back for today.');break}
    case 'appdone':{var dk2=el.getAttribute('data-k');toggle(dk2);var y3=scrollY;render();scrollTo(0,y3);if(S.log[dk2]===1){sfx('tap');afterCheck(dk2,$('.appc'))}break}
    case 'more':{e.preventDefault();var mk2=el.getAttribute('data-d');UI.moreK=UI.moreK===mk2?null:mk2;var dt=el.parentNode;dt.open=UI.moreK===mk2;break}
    case 'mvdrop':{var mm=el.getAttribute('data-m');S.moves[mm]={to:null,kind:'drop',trim:false};save();var yy=scrollY;render();scrollTo(0,yy);toast('Dropped. The rest of your week is back to normal.');break}
    case 'mxd':{var md=el.getAttribute('data-d'),ms=el.getAttribute('data-s');S.mxp[md+'|'+ms]=Object.assign({},S.mxp[md+'|'+ms]||{},{d:+el.getAttribute('data-v')});save();var y1=scrollY;render();scrollTo(0,y1);break}
    case 'mxmc':{var mk=el.getAttribute('data-k');S.mxp[mk].m=+el.getAttribute('data-v');var msg=mxStep(mk.split('|')[1],mk);save();var y2=scrollY;render();scrollTo(0,y2);if(msg)toast(msg);break}
    case 'mxset':{var sel=mxOn();if(S.ank&&S.ank.on)sel.push('ank');var sp=el.getAttribute('data-sp'),sd=el.getAttribute('data-side');
      if(sd!=null){S.ank=Object.assign({lvl:1},S.ank||{});if(sd)S.ank.side=sd;else delete S.ank.side}
      else if(sp&&mxToggle(sel,sp)){if(sp==='ank'){if(sel.indexOf('ank')>=0)S.ank=Object.assign({},S.ank||{},{on:true,lvl:(S.ank&&S.ank.lvl)||1,since:D.today()});else S.ank=Object.assign({},S.ank||{},{on:false})}else{if(sel.indexOf(sp)>=0)S.mx[sp]=Object.assign({lvl:1,good:0},S.mx[sp]||{},{on:true,since:D.today()});else S.mx[sp]=Object.assign({},S.mx[sp]||{},{on:false})}}
      changed();break}
    case 'mxlvl':{var lsp=el.getAttribute('data-sp'),lv=+el.getAttribute('data-v');if(lsp==='ank'){S.ank.lvl=lv;S.ank.since=D.today()}else{S.mx[lsp].lvl=lv;S.mx[lsp].good=0;S.mx[lsp].since=D.today()}changed();break}
    case 'mxpick':{var dr=UI.draft;dr.mx=dr.mx||[];var psp=el.getAttribute('data-sp'),psd=el.getAttribute('data-side');if(psd!=null){dr.ankSide=psd||null;if(psd&&dr.mx.indexOf('ank')<0&&dr.mx.length<2)dr.mx.push('ank');if(!psd&&dr.mx.indexOf('ank')>=0)dr.mx.splice(dr.mx.indexOf('ank'),1)}else if(psp)mxToggle(dr.mx,psp);dr.mxTouched=1;renderSetup();break}
    case 'ankyes':{S.ank=Object.assign({},S.ank||{},{on:true,lvl:(S.ank&&S.ank.lvl)||1,since:D.today()});S.flags['ankn:'+el.getAttribute('data-g')]=1;save();render();toast('Ankle routine added to your recovery days.');break}
    case 'ankno':{S.flags['ankn:'+el.getAttribute('data-g')]=1;save();render();break}
    case 'wrap':wrOpen();break;
    case 'wrnext':if(WR)wrGo(WR.i+1);break;
    case 'wrprev':if(WR)wrGo(WR.i-1);break;
    case 'wrclose':wrClose();break;
    case 'wrq':if(WR){S.flags['q:'+WR.d.c.n+':'+el.getAttribute('data-k')]=+el.getAttribute('data-v');save();var sc=$('.wrapd').scrollTop;wrGo(WR.i);$('.wrapd').scrollTop=sc}break;
    case 'wrrate':if(WR){S.flags['lr:'+WR.d.c.n]=+el.getAttribute('data-v');save();var sc2=$('.wrapd').scrollTop;wrGo(WR.i);$('.wrapd').scrollTop=sc2}break;
    case 'wrchg':if(WR){S.flags['chg:'+WR.d.c.n]=+el.getAttribute('data-v');save();var sc3=$('.wrapd').scrollTop;wrGo(WR.i);$('.wrapd').scrollTop=sc3}break;
    case 'wrtest':wrClose();UI.tslot='re';testSheet();break;
    case 'wrbuild':{var sg=WR.sg,cc0=curCyc(),pOn=cc0.focus==='plyo'||cc0.light==='plyo';UI.cc=Object.assign({},sg.cc);wrClose();if(pOn)cycleSheet();else cycleResult()}break;
    case 'wrdials':UI.cc=Object.assign({},WR.sg.cc);wrClose();cycleSheet();break;
    case 'logtest':if(el.getAttribute('data-v'))UI.tslot=el.getAttribute('data-v');UI.tslot=UI.tslot||(Math.floor(D.diff(curCyc().start,D.today())/7)>=3?'re':'base');testSheet();break;
    case 'tslot':UI.tslot=el.getAttribute('data-v');testSheet();break;
    case 'gp':{var g3=el.getAttribute('data-g');S.gp[g3]=+el.getAttribute('data-v');radio(el);save();break}
    case 'gc':{var g4=el.getAttribute('data-g'),bit=1<<(+el.getAttribute('data-v'));S.gc[g4]=(S.gc[g4]||0)^bit;var on=!!(S.gc[g4]&bit);el.setAttribute('aria-pressed',on);save();var cnt=0;GCHK.forEach(function(_,i){if(S.gc[g4]&1<<i)cnt++});var hq=el.closest('.hype').querySelector('.hq');if(hq)hq.textContent=cnt===GCHK.length?'All set. Sleep well.':cnt+' of '+GCHK.length+' done.';if(cnt===GCHK.length){var r=el.getBoundingClientRect();burst(r.left+20,r.top+10)}break}
    case 'steps':{var sk=el.getAttribute('data-k'),ol=el.closest('li').querySelector('.isteps'),op=ol.hidden;UI.open[sk]=op;ol.hidden=!op;el.setAttribute('aria-expanded',op);el.classList.toggle('on',op);break}
    case 'over':S.over[el.getAttribute('data-g')]=1;save();render();toast('Full plan restored.');break;
    case 'unover':delete S.over[el.getAttribute('data-g')];save();render();break;
    case 'cycle':UI.cc={};cycleSheet();break;
    case 'cc':{UI.cc[el.getAttribute('data-q')]=el.getAttribute('data-v');radio(el);var C=UI.cc,gb=$('[data-act=ccgo]',panel);if(gb)gb.disabled=!(C.legs&&C.sore&&C.pain&&C.focus);var tq=$('.tcq',panel);if(tq&&C.legs&&C.sore&&C.pain){tq.parentNode.innerHTML='<h3 class="disp tcq">'+tq.innerHTML+'</h3>'+tierCard(curCyc(),C,tierNext(curCyc(),C))}break}
    case 'ccgo':cycleResult();break;
    case 'yyopen':yySheet();break;
    case 'yygo':yyOpen();break;
    case 'yygo2':yyGo();break;
    case 'yymiss':yyMiss();break;
    case 'yystop':if(YY)yyEnd(YY.done*40);break;
    case 'yyadj':if(YY&&YY.end!=null){YY.end=Math.max(0,Math.min(4000,YY.end+(+el.getAttribute('data-v'))));yyPaint()}break;
    case 'yykeep':if(YY&&YY.end>=40){var ym=YY.end;yyClose();yyPut(ym)}break;
    case 'yyclose':yyClose();break;
    case 'yysave':{var yi=$('#yyin',panel),yv=parseInt(String(yi.value).replace(/[^0-9]/g,''),10),ye=$('.yyman .terr',panel);if(!(yv>=40&&yv<=4000)){ye.textContent='Enter a distance between 40 and 4,000 m.';break}yyPut(yv);yySheet();break}
    case 'filter':UI.filter=el.getAttribute('data-v');$$('.chips button').forEach(function(b){b.setAttribute('aria-pressed',b===el)});refreshGrid();break;
    case 'stmrw':UI.tmrw=1;setupNext(1);break;
    case 'set':onSet(el.getAttribute('data-f'),el.getAttribute('data-v'));break;
    case 'appx':{S.flags[el.getAttribute('data-f')]=+el.getAttribute('data-v');save();var y=scrollY;render();scrollTo(0,y);toast(el.getAttribute('data-v')==='1'?'Second Half exercises are back for today.':'Back to your app for today.')}break;
    case 'appt':{var tg=target(),c=el.getAttribute('data-v');tg.apps=Object.assign({},tg.apps||{});if(c in tg.apps)delete tg.apps[c];else tg.apps[c]='';changed()}break;
    case 'gwopen':case 'gwonce':gwOpen(el.getAttribute('data-m'),el.getAttribute('data-i'));break;
    case 'gwtap':gwTap(+el.getAttribute('data-i'));break;
    case 'gwsave':if(UI.gwd){var gm=UI.gwd.mon,gg=UI.gwd.g;UI.gwd=null;closeSheet();gwSave(gm,gg)}break;
    case 'gwcopy':{var cm=el.getAttribute('data-m')||(UI.gwd&&UI.gwd.mon);UI.gwd=null;closeSheet();gwSave(cm,weekGames(D.add(cm,-7)).slice())}break;
    case 'gwkeep':{var km=UI.gwd&&UI.gwd.mon;UI.gwd=null;closeSheet();if(km&&km>D.today()&&gwSet(km)){var gw2=Object.assign({},S.profile.gw);delete gw2[km];S.profile.gw=gw2;changed()}}break;
    case 'gwd':{var dm=el.getAttribute('data-m'),di=+el.getAttribute('data-i'),dg=weekGames(dm,dm<=D.today()?D.today():null).slice();dg[di]=gNext(dg[di]);gwSave(dm,dg)}break;
    case 'gday':{var tgt=target(),i=+el.getAttribute('data-i'),cur2=tgt.games[i];tgt.games=tgt.games.slice();tgt.games[i]=cur2==null?'league':cur2==='league'?'pickup':null;changed()}break;
    case 'spot':{var tg=target(),sp=el.getAttribute('data-v'),ix=tg.spots.indexOf(sp);tg.spots=tg.spots.slice();if(ix>=0)tg.spots.splice(ix,1);else tg.spots.push(sp);changed()}break;
    case 'restart':curCyc().start=D.monday(D.today());UI.week=null;save();render();toast('Cycle '+curCyc().n+' restarted from this week.');break;
    case 'erase':if(!UI.erase){UI.erase=true;render();setTimeout(function(){if(UI.erase){UI.erase=false;if(UI.tab==='settings')render()}},5000)}else{S=fresh();UI=Object.assign(UI,{erase:false,tab:'today',date:null,week:null,draft:null,step:0});save();render()}break;
    case 'snext':setupNext(1);break;
    case 'sback':setupNext(-1);break;
  }
});
function target(){return UI.draft||S.profile}
function onSet(f,v){
  if(f==='sfx'){if(v==='on')delete S.flags.sfx;else S.flags.sfx=v;changed();if(v!=='off')setTimeout(function(){sfx('finish')},120);return}
  if(f==='snd'){if(v==='loud')delete S.flags.snd;else S.flags.snd=v;changed();if(v!=='off'){alarmPrime();setTimeout(alarm,150)}return}
  if(f==='ank'){if(v==='0')S.ank=Object.assign({},S.ank||{},{on:false});else S.ank={on:true,lvl:+v,since:D.today()};changed();return}
  if(f==='an'){try{localStorage.setItem(AN_OFF,v==='0'?'0':'1')}catch(e){}var ya=scrollY;render();scrollTo(0,ya);return}
  if(f==='wl'){if(v==='1')S.flags.wl=1;else delete S.flags.wl;changed();return}
  if(f==='sched'){schedSet(v);return}
  if(f==='focus'||f==='light'||f==='plyo'){var cy=UI.draft||curCyc();cy[f]=f==='plyo'?+v:(v||null);if(cy.focus&&cy.light===cy.focus)cy.light=null;changed();return}
  var t=target();
  if(f==='days'||f==='len'||f==='rate'||f==='lr'||f.slice(0,5)==='feel_')v=+v;
  t[f]=v;changed();
}
function changed(){
  if(UI.draft){renderSetup();return}
  var mon=D.monday(D.today());Object.keys(S.moves).forEach(function(m){if(m.slice(0,10)>=mon)delete S.moves[m]});
  save();var y=scrollY;render();scrollTo(0,y);toast('Plan updated.');
}
function refreshGrid(){var g=$('#dgrid');if(!g)return;var mode=S.profile.mode,f=UI.filter,q=UI.q.trim().toLowerCase();
  var ids=Object.keys(EX).filter(function(id){var x=EX[id];return (f==='all'||x.c===f)&&(!q||(x.n+' '+CATS[x.c]+' '+x.eq).toLowerCase().indexOf(q)>=0)});
  FIG.unmountWithin(g);g.innerHTML=drillGrid(ids,mode);figs(g)}
var nmT=0;
document.addEventListener('input',function(e){
  if(e.target.id==='q'){UI.q=e.target.value;refreshGrid()}
  if(e.target.id==='nm'&&UI.draft){var hh=$('#setup .step h1.disp');if(hh&&STEPS[UI.step]==='ready')hh.textContent='Your first week'+(e.target.value.trim()?', '+e.target.value.trim().slice(0,24):'')}
  if(e.target.id==='nm'){var v=e.target.value.replace(/[\u0000-\u001f<>]/g,'').slice(0,24);target().name=v;if(!UI.draft){clearTimeout(nmT);nmT=setTimeout(function(){save()},400)}}
});
document.addEventListener('submit',function(e){
  var cf=e.target.closest&&e.target.closest('form.cuf');if(cf){e.preventDefault();if(UI.cuBusy)return;cuSubmit(cf.getAttribute('data-d'),$('textarea',cf).value);return}
  var f=e.target.closest&&e.target.closest('form.tin');if(!f)return;e.preventDefault();
  var inp=$('input',f),v=parseFloat(String(inp.value).replace(',','.')),tt=f.getAttribute('data-test'),err=f.parentNode.querySelector('.terr');
  var TL={d10:[1.2,4.5,'1.95','10 m'],d20:[2.4,7,'3.40','20 m'],a5105:[3.5,9,'5.10','5-10-5']}[tt]||[1,15,'5.00',''],lo=TL[0],hi=TL[1];
  if(!(v>=lo&&v<=hi)){if(err)err.textContent='Enter a time between '+lo+' and '+hi+' seconds,\u00a0like\u00a0'+TL[2]+'.';inp.focus();return}
  var n=+f.getAttribute('data-n'),sl=f.getAttribute('data-sl'),T=S.tests[n]=S.tests[n]||{},R=T[sl]=T[sl]||{};
  R[tt]=Math.round(v*100)/100;R.date=D.today();
  var key=f.getAttribute('data-k');if(key){S.log[key]=1;S.last=D.today()}
  save();
  var msg=TL[3]+' saved: '+R[tt].toFixed(2)+' s.';
  if(sl==='re'&&T.base&&T.base[tt]){var dd=T.base[tt]-R[tt];msg=TL[3]+': '+Math.abs(dd).toFixed(2)+' s '+(dd>=0?'faster':'slower')+' than week 1.';if(dd>0)celebrate([{type:'pb',t:tt==='5-10-5'?'5-10-5':TL[3]+' sprint',v:R[tt],d:dd}])}
  if(gym&&!gym.hidden){var GL2=gymItems(GYM.k),nx2=nextUndone(GL2,GYM.i);if(nx2<0){closeGym();afterCheck(key,null)}else{GYM.i=nx2;gymRender('r')}}else if(!sheet.hidden&&!key){testSheet()}else{var y=scrollY;render();scrollTo(0,y)}
  toast(msg);checkAch();
});
document.addEventListener('change',function(e){
  var t=e.target;if(!t.classList||!t.classList.contains('trin'))return;
  var b=t.closest('.tlog'),i=+t.getAttribute('data-i'),raw=String(t.value).trim(),v=raw===''?null:parseFloat(raw.replace(',','.')),tt=b.getAttribute('data-test'),err=$('.terr',b),L=TLIM[tt];
  if(v!=null&&!(v>=L[0]&&v<=L[1])){err.textContent='Enter a time between '+L[0]+' and '+L[1]+' seconds,\u00a0like\u00a0'+L[2]+'.';t.focus();return}
  err.textContent='';tryPut(b,i,v);
});
document.addEventListener('keydown',function(e){
  if(e.key==='Escape'){var hm=$('#hmenu');if(hm&&!hm.hidden){menuToggle(false);$('#gear').focus();return}}
  if(gym&&!gym.hidden&&sheet.hidden&&cel.hidden){if(e.key==='Escape'){closeGym();return}if(e.target.tagName!=='INPUT'){if(e.key==='ArrowRight'){var GL=gymItems(GYM.k);if(GYM.i<GL.length-1){GYM.i++;gymRender('r')}}else if(e.key==='ArrowLeft'&&GYM.i>0){GYM.i--;gymRender('l')}}
    if(e.key==='Tab'){var gf=$$('button,input,summary,[href]',gym).filter(function(x){return !x.disabled&&x.offsetParent!==null});if(gf.length){var ga=gf[0],gz=gf[gf.length-1];if(e.shiftKey&&document.activeElement===ga){e.preventDefault();gz.focus()}else if(!e.shiftKey&&document.activeElement===gz){e.preventDefault();ga.focus()}}}return}
  if(!cel.hidden){if(e.key==='Escape'){e.preventDefault();nextCel()}else if(e.key==='Tab'){e.preventDefault();celGo.focus()}return}
  if(!sheet.hidden&&e.key==='Escape'){closeSheet();return}
  if(!sheet.hidden&&e.key==='Enter'&&e.target.classList&&e.target.classList.contains('rmin')){e.preventDefault();var rb2=panel.querySelector('[data-act=runsave]');if(rb2)rb2.click();return}
  if(!sheet.hidden&&e.key==='Enter'&&e.target.classList&&e.target.classList.contains('srin')){e.preventDefault();var sb=$('[data-act=srtsave]',panel);if(sb)sb.click();return}
  if(!sheet.hidden&&e.key==='Tab'){var f=$$('button,input,[href],[tabindex]:not([tabindex="-1"])',panel).filter(function(x){return !x.disabled&&x.offsetParent!==null});if(!f.length)return;var a=f[0],z=f[f.length-1];
    if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus()}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus()}}
});
sheet.addEventListener('click',function(e){if(e.target.classList.contains('bd'))closeSheet()});
// drag down to close on phones
(function(){var y0=null,dy=0;
  panel.addEventListener('pointerdown',function(e){if(!e.target.closest('.grab'))return;y0=e.clientY;dy=0;sheet.classList.add('drag');try{panel.setPointerCapture(e.pointerId)}catch(_){}});
  panel.addEventListener('pointermove',function(e){if(y0==null)return;dy=Math.max(0,e.clientY-y0);panel.style.transform='translateY('+dy+'px)'});
  function end(){if(y0==null)return;y0=null;sheet.classList.remove('drag');if(dy>110)closeSheet();else panel.style.transform=''}
  panel.addEventListener('pointerup',end);panel.addEventListener('pointercancel',end);
})();
window.addEventListener('scroll',function(){$('#top').classList.toggle('scrolled',scrollY>4)},{passive:true});

/* ---- setup ---- */
var STEPS=['welcome','why1','whyp','why2','whyr','why3','mode','games','train','where','apps','body','heart','mx','rate','feel','build','promise','comeback','install','ready'];
function openSetup(){
  if(!UI.draft)UI.draft={mode:null,games:[null,'league',null,null,null,null,null],days:3,len:35,equip:'db',age:'35',spots:[],name:'',apps:{}};
  $('#setup').hidden=false;renderSetup();
}
/* ---- back up and restore: a JSON copy of S that survives deleting the app ---- */
function bkText(){return JSON.stringify({app:'second-half',v:1,exported:new Date().toISOString(),data:S})}
function bkDownload(name,txt){try{var u=URL.createObjectURL(new Blob([txt],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(u)},4000);toast('Backup file saved.')}catch(e){toast('Could not save a file here. Try Copy as text.')}}
function bkFile(name,txt){
  var go=function(dl){
    if(!dl){bkLegacy(name,txt);return}
    dl.save({filename:name,data:txt}).then(function(){toast('Backup saved.')}).catch(function(e){var c=e&&e.code;if(c==='declined')return;if(c==='rate_limited'){toast('One moment, then try again.');return}bkLegacy(name,txt)})};
  try{if(window.claude&&window.claude.use)window.claude.use('downloads').then(go,function(){go(null)});else go(null)}catch(e){go(null)}}
function bkLegacy(name,txt){
  var f=null;try{f=new File([txt],name,{type:'application/json'})}catch(e){}
  if(f&&navigator.canShare&&navigator.canShare({files:[f]})){navigator.share({files:[f],title:name}).then(function(){toast('Backup saved.')}).catch(function(e){if(!e||e.name!=='AbortError')bkDownload(name,txt)});return}
  bkDownload(name,txt)}
function bkCopy(txt){
  var show=function(){var ta=$('#bkout');if(ta){ta.hidden=false;ta.value=txt;ta.focus();ta.select()}toast('Copy the text below and keep it in Notes.')};
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(txt).then(function(){toast('Backup copied. Paste it into Notes to keep it.')}).catch(show);else show()}
function bkWhen(iso){var d=new Date(iso);return isNaN(d)?'an unknown date':d.toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})+' at '+d.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'})}
function bkCheck(txt){
  var c=$('#bkc'),o=null;if(!c)return;UI.bkp=null;
  try{o=JSON.parse(String(txt||'').trim())}catch(e){}
  var err='';if(!o||typeof o!=='object')err='That is not a Second Half backup. Pick the .json file you saved, or paste its full text.';
  else if(o.app&&o.app!=='second-half')err='That backup is from a different app.';
  var d=o&&o.app==='second-half'?o.data:o;
  if(!err&&(!d||typeof d!=='object'||!d.profile))err='That backup has no plan in it.';
  if(err){c.innerHTML='<p class="bkerr" role="alert">'+esc(err)+'</p>';return}
  UI.bkp=d;var n=Object.keys(d.log||{}).length;
  c.innerHTML='<div class="homec" style="margin-top:12px"><b>Restore this backup?</b><span>Saved '+esc(bkWhen(o.exported||d.updated))+(d.profile.name?' for '+esc(d.profile.name):'')+', with '+n+' logged item'+(n===1?'':'s')+'. It replaces everything in Second Half on this device'+(ref?' and in your synced copy':'')+'. Back up first if you want to keep what is here now.</span><div class="bkrow"><button type="button" class="btn blue" data-act="bkyes">Restore</button><button type="button" class="btn ghost" data-act="bkno">Cancel</button></div></div>';
  var b=$('[data-act=bkyes]',c);if(b)b.focus({preventScroll:true});c.scrollIntoView({block:'nearest',behavior:'smooth'})}
function bkRestore(){
  if(!UI.bkp)return;S=clean(UI.bkp);UI.bkp=null;
  Object.assign(UI,{tab:'today',date:null,week:null,draft:null,step:0,preview:false});
  var st=$('#setup');if(st&&!st.hidden){st.hidden=true;FIG.unmountWithin(st);st.innerHTML=''}
  save();closeSheet();render();scrollTo(0,0);toast('Backup restored.')}
function bkSheet(){
  var has=!!S.profile;UI.bkp=null;
  openSheet('<div class="exh"><div class="cat">Your data</div><h2 class="disp">Back up or restore</h2></div>'+
    '<div class="homec plain"><b>Back up</b><span>'+(has?'Save a copy of your plan, logs, weights, tests and progress. Keep the file in Files, or copy the text into Notes. Use it to bring everything back after deleting the app.':'Nothing to back up yet. Build your plan first.')+'</span>'+
    (has?'<div class="bkrow"><button type="button" class="btn blue" data-act="bksave">Save backup file</button><button type="button" class="btn ghost" data-act="bkcopy">Copy as text</button></div><textarea class="bkta" id="bkout" rows="4" readonly hidden aria-label="Backup text"></textarea>':'')+'</div>'+
    '<div class="homec plain"><b>Restore</b><span>Load a backup to bring everything back on this device. It replaces what is here now.</span>'+
    '<div class="bkrow"><label class="btn ghost" for="bkfile" style="cursor:pointer">Choose backup file</label><input type="file" id="bkfile" accept=".json,application/json,text/plain" hidden></div>'+
    '<textarea class="bkta" id="bkin" rows="3" placeholder="Or paste backup text here" aria-label="Paste backup text"></textarea><div class="bkrow"><button type="button" class="btn ghost" data-act="bkpaste">Restore pasted text</button></div><div id="bkc" aria-live="polite"></div></div>','Back up or restore');
}
document.addEventListener('change',function(e){
  if(!e.target||e.target.id!=='bkfile')return;var f=e.target.files&&e.target.files[0];if(!f)return;
  var r=new FileReader();r.onload=function(){bkCheck(r.result)};r.onerror=function(){bkCheck('')};r.readAsText(f);e.target.value='';
});
/* intro preview for testing: replays setup without touching the saved plan */
function pvBar(){return UI.preview?'<div class="pvbar"><span>Intro preview. Your plan is safe.</span><button type="button" data-act="pvexit">Exit</button></div>':''}
function endPreview(){UI.preview=false;UI.draft=null;UI.step=0;var el=$('#setup');el.hidden=true;FIG.unmountWithin(el);el.innerHTML='';render();toast('Intro preview closed. Your plan was not changed.')}
var stageFig=null;
/* ---- no short last lines: narrow a block until its last line has 3+ words ---- */
function lastLineWords(el){var tw=document.createTreeWalker(el,NodeFilter.SHOW_TEXT),n,tops=[];
  while(n=tw.nextNode()){var re=/\S+/g,m;while(m=re.exec(n.data)){var r=document.createRange();r.setStart(n,m.index);r.setEnd(n,m.index+m[0].length);var rc=r.getClientRects();if(rc.length)tops.push(Math.round(rc[rc.length-1].top))}}
  if(tops.length<4)return 9;var last=tops[tops.length-1],first=tops[0];if(last-first<4)return 9;return tops.filter(function(t){return Math.abs(t-last)<4}).length}
// Keep the last 3 words of each text block together, so no line ends with 1 or 2 stranded words.
// Wording is untouched; if the bound words would overflow, the block is left as it was.
function unwid(root){if(!root)return;var inl=function(e){return getComputedStyle(e).display==='inline'};
  var blocks=[],seen=new Set(),tw=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),n;
  while((n=tw.nextNode())){if(!n.data.trim())continue;var e=n.parentElement;while(e&&e!==root&&inl(e))e=e.parentElement;
    if(e&&!seen.has(e)&&!e.uw&&e.tagName!=='BUTTON'&&!e.closest('.xm,svg,input,textarea,.swatch')){seen.add(e);e.uw=1;blocks.push(e)}}
  blocks.forEach(function(el){
    // A block ending in an exercise link (an inline-block button): keep the 2 words before it on the same line.
    var cn=[].slice.call(el.childNodes),li=-1;for(var c=cn.length-1;c>=0;c--){var z=cn[c];if(z.nodeType===3&&!/\s/.test(z.data))continue;if(z.nodeType===1&&/^inline-/.test(getComputedStyle(z).display))li=c;break}
    if(li>0&&cn[li-1].nodeType===3){var pt=cn[li-1],m=pt.data.match(/(\S+\s+\S+\s*)$/);if(m){var cut=pt.splitText(pt.data.length-m[1].length),nw=document.createElement('span');nw.style.whiteSpace='nowrap';el.insertBefore(nw,cut);cn.slice(li).concat([cut]).forEach(function(z){nw.appendChild(z)});nw.insertBefore(cut,nw.firstChild);
      if(el.scrollWidth>el.clientWidth+1){while(nw.firstChild)el.insertBefore(nw.firstChild,nw);el.removeChild(nw)}return}}
    // A sentence ending in an exercise link plus 1 or 2 words ("calf raises 10 times."): keep them together.
    var lx=-1;for(var c2=cn.length-1;c2>=0;c2--){var z2=cn[c2];if(z2.nodeType===1&&z2.classList.contains('xm')){lx=c2;break}if(z2.nodeType===1&&!inl(z2))break}
    if(lx>=0){var trail=cn.slice(lx+1),tn=trail.map(function(z){return z.textContent}).join('').trim().split(/\s+/).filter(Boolean).length;
      if(tn>0&&tn<=2){var nw2=document.createElement('span');nw2.style.whiteSpace='nowrap';el.insertBefore(nw2,cn[lx]);[cn[lx]].concat(trail).forEach(function(z){nw2.appendChild(z)});
        if(el.scrollWidth>el.clientWidth+1){while(nw2.firstChild)el.insertBefore(nw2.firstChild,nw2);el.removeChild(nw2);el.uw=0}return}}
    var ts=[],w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT),t;
    while((t=w.nextNode())){var q=t.parentElement;while(q&&q!==el&&inl(q))q=q.parentElement;if(q===el)ts.push(t)}
    var need=2,ch=[],len=0;
    for(var i=ts.length-1;i>=0&&need>0;i--){var d=ts[i].data,end=d.length;
      if(!ch.length&&len===0){end=d.replace(/\s+$/,'').length}
      for(var j=end-1;j>=0&&need>0;j--){if(/[ \t\n]/.test(d[j])){if(len>0){ch.push([ts[i],j,i]);need--;len=0;while(j>0&&/[ \t\n]/.test(d[j-1]))j--}}else len++}}
    if(need>0||!ch.length)return;var last=ch[ch.length-1],tail=ts.slice(last[2]),old=tail.map(function(z){return z.data});
    ch.forEach(function(c){var d=c[0].data;c[0].data=d.slice(0,c[1])+' '+d.slice(c[1]+1)});
    // Hyphens inside the bound words become non-breaking too (two-leg, add-on).
    tail.forEach(function(z,k){var from=k===0?last[1]:0;z.data=z.data.slice(0,from)+z.data.slice(from).replace(/-/g,'\u2011')});
    var shortL=ts.map(function(z){return z.data}).join(' ').trim().split(/\s+/).length<=5; /* own words only, not a nested block like the minutes line */if(shortL)el.uwS=1;
    if(el.scrollWidth<=el.clientWidth+1){if(shortL)fitShort(el);return}
    if(/^(H[1-4]|B|STRONG)$/.test(el.tagName)||el.classList.contains('dt')||shortL){ /* headings, names and short labels may shrink up to 20% */var fs=parseFloat(getComputedStyle(el).fontSize),f=fs;while(f>fs*0.8&&el.scrollWidth>el.clientWidth+1){f-=1;el.style.fontSize=f+'px'}if(el.scrollWidth<=el.clientWidth+1)return;el.style.fontSize=''}
    tail.forEach(function(z,k){z.data=old[k]});el.uw=0})}
/* Keep the last 3 words of every wrapped line of text together, on every screen (not just guides). */
var uwT=0;function uwAll(late){uwT=0;if(late===1)setTimeout(fitAll,0);['#view','#gym','#celbody','#wrapd'].forEach(function(q){var r=$(q);if(r&&!r.hidden)unwid(r)})}
var uwT2=0;/* A short name that breaks after its first word ("Upper / body + bulletproof"): shrink it up to 20% to fit one line. */
function fitShort(el){var tx=[].filter.call(el.childNodes,function(z){return z.nodeType===3&&z.data.trim()});if(!tx.length||!el.offsetParent)return;
  var lines=function(){var tp=[];tx.forEach(function(z){var r=document.createRange();r.selectNodeContents(z);[].forEach.call(r.getClientRects(),function(q){if(q.width>1&&tp.every(function(y){return Math.abs(y-q.top)>4}))tp.push(q.top)})});return tp.length};
  if(el.style.fontSize&&!el.uwFit)return; /* already shrunk to stop an overflow */
  el.style.fontSize='';if(lines()<2)return;var fs=parseFloat(getComputedStyle(el).fontSize),f=fs;while(f>fs*0.8&&lines()>1){f-=0.5;el.style.fontSize=f+'px'}if(lines()>1)el.style.fontSize='';else el.uwFit=1}
function fitAll(){['#view','#gym','#celbody','#wrapd','#panel'].forEach(function(q){var r=$(q);if(r)[].forEach.call(r.querySelectorAll('*'),function(e){if(e.uwS)fitShort(e)})})}
function uwSoon(){if(!uwT)uwT=setTimeout(uwAll,30);clearTimeout(uwT2);uwT2=setTimeout(function(){uwAll(1)},700)} /* again once entry animations settle */
if(window.MutationObserver)new MutationObserver(uwSoon).observe(document.body,{childList:true,subtree:true});
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(uwSoon);
function rag(root){if(!root)return;var go=function(){root.querySelectorAll('h1,.sbody p,.unc p,.wrs p,.fql,.uncdef,.uncwhat p,.welcome p,.pillk span,.obwp span,.obrc span,.obpr li span,.hint').forEach(function(el){
  if(!el.offsetParent)return;el.style.maxWidth='';if(lastLineWords(el)>2)return;var w=el.getBoundingClientRect().width,k=0.96;
  while(k>0.55){el.style.maxWidth=Math.floor(w*k)+'px';if(lastLineWords(el)>2)return;k-=0.04}el.style.maxWidth=''})};
  go();if(document.fonts&&document.fonts.ready)document.fonts.ready.then(go)}
var PHASES=[['Why',['why1','whyp','why2','whyr','why3']],['You',['mode','games','train','where','apps','body','heart','mx','rate','feel']],['Plan',['build','promise','comeback','install','ready']]];
function phaseBar(st){
  var cur=0;PHASES.forEach(function(ph,i){if(ph[1].indexOf(st)>=0)cur=i});
  return '<div class="phz" aria-label="'+PHASES[cur][0]+', step '+(PHASES[cur][1].indexOf(st)+1)+' of '+PHASES[cur][1].length+'">'+PHASES.map(function(ph,i){var k=ph[1].indexOf(st),f=i<cur?1:i>cur?0:(k+1)/ph[1].length;
    return '<div class="ph'+(i===cur?' on':'')+'" style="flex:1"><i><em style="width:'+Math.round(f*100)+'%"></em></i><span>'+ph[0]+(i===cur?' \u00b7 '+(k+1)+' of '+ph[1].length:'')+'</span></div>'}).join('')+'</div>';
}
function renderSetup(){
  var el=$('#setup'),st=STEPS[UI.step],p=UI.draft,h='';
  anStep();
  FIG.unmountWithin(el);
  if(st==='welcome'){
    h='<div class="welcome"><div class="wtop">'+MARK+'<span class="disp" style="font-size:22px;text-transform:uppercase">Second Half</span></div>'+
      '<div class="hero2"><h1 class="big hook h2l">Soccer training<br>that adapts to<br>your adult life</h1><p class="tag tag3">Balance training and recovery. Always fresh on game day.</p><div class="slab" aria-label="You\u2019re not done with soccer. You\u2019re in the second half."><span>You\u2019re not done with soccer</span><b>You\u2019re in the second half</b></div>'+
      '</div>'+
      '<div class="cta"><button type="button" class="btn blue go" data-act="snext"><span>Let\u2019s go</span></button><span class="mut">Takes about a minute.'+(UI.preview?'':' <button type="button" class="bklink inl" data-act="mbk">Restore a backup</button>')+'</span></div></div>';
    el.innerHTML=pvBar()+h;figs(el);rag(el);return;
  }
  var n=STEPS.indexOf(st);
  h='<div class="sbar"><button type="button" class="link" data-act="sback" aria-label="Back">'+IC.left.replace('<svg','<svg style="width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:2.2"')+'</button>'+phaseBar(st)+'</div><div class="sbody"><div class="step'+(UI.dir<0?' back':'')+'">';
  var ok=true;
  if(st==='why1'){h+='<div class="pillk"><b>The problem</b><span>Grown-up soccer has a grown-up problem.</span></div><h1 class="disp">They call you Unc</h1><p>Soccer is a blast. But your body doesn\u2019t bounce back like it used to.</p><p class="uncdef"><i>Unc:</i> short for uncle. Slang for the older player everyone assumes is past it.</p>'}
  if(st==='whyp'){var TR=[['After the game','You play hard, then you\u2019re sore for days.'],['So you train more','You push harder in the week so your body adapts.'],['Game night','Your legs never fully recover. You show up at less than 100%.']];
    h+='<div class="pillk"><b>The trap</b><span>More training isn\u2019t the answer.</span></div><h1 class="disp">Sore for days,<br>flat on game night</h1><ol class="obwp">'+TR.map(function(w,i){return '<li style="animation-delay:'+(150+i*220)+'ms"><b>'+w[0]+'</b><span>'+w[1]+'</span></li>'}).join('')+'</ol><div class="obunc"><b>Other apps don\u2019t help</b><p>Their streaks and weekly plans don\u2019t take your games into account.</p></div>'}
  if(st==='why2'){var WK=[['Mon','Primer','bolt',''],['Tue','Game night','net','g'],['Wed','Recovery','moon',''],['Thu','Run','speed',''],['Fri','Rest','','o'],['Sat','Leg day','dumbbell',''],['Sun','Ball work','ball','']];
    h+='<div class="pillk"><b>The fix</b><span>A plan that fits your life.</span></div><h1 class="disp">A week built around your games</h1><p>Hard days early. A light day before. Fresh legs at kickoff. All of it around work, family and any training you already do.</p><ul class="obwk">'+WK.map(function(w,i){return '<li class="'+w[3]+'" style="animation-delay:'+(150+i*160)+'ms"><b>'+w[0]+'</b>'+(w[2]?icon(w[2]):'<i class="icn"></i>')+'<span>'+w[1]+'</span></li>'}).join('')+'</ul>'}
  if(st==='whyr'){var RC=[['moon','Sleep','Your number one recovery tool.'],['flame','Refuel','Protein and carbs after you play.'],['pulse','Move easy','Walks, light spins and foam rolling ease soreness.'],['cal','Plan it','Hard days land far from game night.']];
    h+='<div class="pillk"><b>The secret</b><span>Fresh legs are made between games.</span></div><h1 class="disp">Win the<br>48 hours after</h1><p>Soreness isn\u2019t lactic acid. It\u2019s tiny muscle damage your body repairs. Recovery sets the pace.</p><ul class="obrc">'+RC.map(function(r,i){return '<li style="animation-delay:'+(150+i*160)+'ms">'+icon(r[0])+'<div><b>'+r[1]+'</b><span>'+r[2]+'</span></div></li>'}).join('')+'</ul>'}
  if(st==='why3'){var PR=[['Nordic curls','About half as many hamstring injuries',51,'vandyk2019','van Dyk et al., 2019 \u00b7 British Journal of Sports Medicine'],['Copenhagen plank','41% fewer groin problems',41,'haroy2019','Har\u00f8y et al., 2019 \u00b7 British Journal of Sports Medicine'],['Balance training','35% fewer repeat ankle sprains',35,'hupperets2009','Hupperets et al., 2009 \u00b7 BMJ']];
    h+='<div class="pillk"><b>The proof</b><span>No fads. No guesswork.</span></div><h1 class="disp">Backed by<br>real sports science</h1><p>Every exercise shows the studies behind it. A few of the big ones:</p><ul class="obpr">'+PR.map(function(r,i){return '<li><b>'+r[0]+'</b><span>'+r[1]+'</span><i><em style="--w:'+r[2]+'%;animation-delay:'+(250+i*250)+'ms"></em></i>'+(REF[r[3]]?'<a class="cite" href="'+esc(REF[r[3]].u)+'" target="_blank" rel="noopener">'+esc(r[4])+'</a>':'')+'</li>'}).join('')+'</ul><p class="hint">From trials in soccer players and other athletes. More in each exercise guide.</p>'}
  if(st==='mode'){h+='<h1 class="disp">What do you play?</h1><p>Small-sided, full field and futsal ask different things of your legs. You can change this any time.</p>'+CTL.mode(p);ok=!!p.mode;
    if(p.mode)h+='<p class="hint" style="margin-top:14px">'+esc(MODES[p.mode].demand)+'</p>'}
  if(st==='games'){h+='<div class="pillk"><b>Crush your games</b><span>Stronger week by week. Best legs at kickoff.</span></div>'+'<h1 class="disp">When are your games?</h1><p>The whole week is built around these. League games are the ones that matter; pickup is where we pace you.</p>'+CTL.sched(p)+(p.sched==='weekly'?obWeekly(p):CTL.games(p));
    if(p.sched!=='weekly'&&!p.games.some(Boolean))h+='<p class="hint">No regular games right now? That works too. We will space your sessions evenly.</p>'}
  if(st==='train'){h+='<div class="pillk"><b>Train smarter</b><span>A plan that adapts to work, family and game night.</span></div>'+'<h1 class="disp">How much time do you have?</h1><p>Be realistic. A plan you finish beats a plan you skip.</p>'+field('Training days a week','Not counting games.',CTL.days(p))+field('Time per session','',CTL.len(p))+focusCtl(p,true)}
  if(st==='where'){h+='<h1 class="disp">Where do you train?</h1><p>We pick exercises that match what you have. Every gym exercise also has a no-equipment swap. You can change your equipment any time, for a single exercise or a whole day.</p>'+field('Equipment','',CTL.equip(p))}
  if(st==='apps'){h+='<div class="pillk"><b>Works with your plans</b><span>No more plans that fight each other.</span></div><h1 class="disp">Do you use other apps or workout plans?</h1><p>You might already follow a lifting app, a running plan or a ball-skills program. Tell us what you use. On those days we point you to it instead of piling on more, plus a short soccer add-on it probably skips.</p>'+field('I already use an app or plan for','Optional. Pick any that apply. You can change this in Settings any time.',CTL.apps(p))}
  if(st==='body'){h+='<div class="pillk"><b>Recover faster</b><span>Fewer aches. Fewer injuries. No burnout.</span></div>'+'<h1 class="disp">A bit about your body</h1><p>We use this to go easier where it counts and add protection for your weak spots.</p>'+field('Age','',CTL.age(p))+field('Trouble spots','Pick any that bothered you in the past two years.',CTL.spots(p))}
  if(st==='heart'){var ha=HQ.map(function(q,i){return p['hq'+i]==null?null:+p['hq'+i]});
    h+='<div class="pillk"><b>Play it safe</b><span>Five quick questions.</span></div><h1 class="disp">Heart check</h1><p>Hard exercise is safe for most people. These questions catch the few who should see a doctor first.</p>'+HQ.map(function(q,i){return field(esc(q),'',segList('hq'+i,p['hq'+i],[['0','No'],['1','Yes']]))}).join('')+
      (ha.some(function(x){return x===1})?'<div class="note blue"><div><p>'+HQYES+'</p></div></div>':'');ok=ha.every(function(x){return x!=null})}
  if(st==='mx'){if(!p.mxTouched){p.mx=[];if(p.spots.indexOf('calves')>=0)p.mx.push('ach');if(p.spots.indexOf('knees')>=0&&p.mx.length<2)p.mx.push('knee')}
    h+='<div class="pillk"><b>Optional</b><span>Six to eight minutes, three times a week.</span></div><h1 class="disp">Maintenance add-ons</h1><p>Slow, heavy loading that trials found helps tendon pain, plus balance work for ankles that roll. Skip this if nothing bothers you.</p>'+mxPicker(p.mx||[],p.ankSide,'mxpick')}
  if(st==='rate'){h+='<div class="pillk"><b>Be honest</b><span>Nobody sees this but you.</span></div><h1 class="disp">Rate yourself<br>as a player</h1><p>Compare yourself with the players in your league, not the pros.</p>'+ladHTML(LADR,p.lr,'data-act="set" data-f="lr"','Your rating compared with your league');ok=!!p.lr}
  if(st==='feel'){h+='<div class="pillk"><b>Your last few games</b><span>Five quick taps.</span></div><h1 class="disp">How do games feel right now?</h1><p>Think about your last 2 or 3 games. You\u2019ll answer again after each cycle to see what changed.</p>'+FEEL.map(function(q){return feelQ(q,p['feel_'+q[0]],'set','data-f="feel_'+q[0]+'"')}).join('');ok=FEEL.every(function(q){return p['feel_'+q[0]]})}
  if(st==='build'){var BL=['Mapping your game nights','Placing your hard days','Adding recovery','Picking your exercises'];
    h+='<div class="obbuild"><div class="spin" aria-hidden="true">'+MARK+'</div><h1 class="disp">Building your plan</h1><ul>'+BL.map(function(x,i){return '<li style="animation-delay:'+(300+i*550)+'ms">'+IC.check+'<span>'+x+'</span></li>'}).join('')+'</ul></div>';ok=false}
  if(st==='promise'){var WP=[['Week 1','A quick 20 m sprint test sets your starting numbers. You won\u2019t feel much yet, and\u00a0that\u2019s\u00a0normal.'],['Week 2','Less soreness after the same work. No one notices yet. They will.'],['Week 3','You start to notice. A quicker first step. More left late in games.'],['Week 4','Now they notice. Same sprint test again, so you see your gains in real numbers.']];
    h+='<div class="pillk"><b>What to expect</b><span>Change is quiet, then it isn\u2019t.</span></div><h1 class="disp">Give it 4 weeks</h1><ol class="obwp">'+WP.map(function(w,i){return '<li style="animation-delay:'+(150+i*220)+'ms"><b>'+w[0]+'</b><span>'+w[1]+'</span></li>'}).join('')+'</ol>'}
  if(st==='comeback'){h+='<div class="pillk"><b>The second half</b><span>Your comeback starts now.</span></div><h1 class="disp">Who\u2019s Unc now?</h1><p>Stronger and faster every week. Fresh when it counts.</p>'+(function(){if(UI.uncI==null)UI.uncI=Math.floor(Math.random()*UNC.length);return '<div class="obunc"><b>Big Unc energy</b><p>'+esc(UNC[UI.uncI].one)+'</p></div>'})()}
  if(st==='install'){var SH='<svg viewBox="0 0 24 24"><path d="M12 15V3M7.5 7.5L12 3l4.5 4.5M5 11v9h14v-9"/></svg>',DT='<svg viewBox="0 0 24 24"><circle cx="12" cy="5" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="12" cy="19" r="1.6"/></svg>',PL='<svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="3"/><path d="M12 8.5v7M8.5 12h7"/></svg>';
    h+='<h1 class="disp">Save it to<br>your Home Screen</h1><p>It opens like an app and keeps your plan safe.</p><ol class="obhs"><li><div class="fr br"><span class="bar">'+SH+DT+'</span></div><b>Tap Share or \u22ee</b></li><li><div class="fr mn"><i></i><span>'+PL+'</span><i></i></div><b>Add to Home Screen</b></li><li><div class="fr hs"><i></i><i class="me">'+MARK+'</i><i></i><i></i><i></i><i></i></div><b>Open it from the icon</b></li></ol><p class="hint">Works in any browser. On a computer, skip this step.</p>'}
  if(st==='ready'){
    var tmp=D.template(p);
    h+='<div class="pillk"><b>Every great comeback<br>happens in the second half</b><span>Yours starts now.</span></div><h1 class="disp">Your first week'+(p.name?', '+esc(p.name):'')+'</h1><p>Hard days land furthest from your games. Recovery comes the day after.</p>'+field('Your first name','Optional.','<input class="txt" id="nm" type="text" maxlength="24" autocomplete="given-name" value="'+esc(p.name)+'" placeholder="First name">')+'<ul class="preview">'+tmp.roles.map(function(r,i){var c={n:1,start:D.monday(D.today()),intensity:0,focus:null};var d=D.build(p,c,D.add(c.start,i));return '<li class="'+(r.k==='G'?'g':'')+'"><b>'+D.DOW[i]+'</b><span>'+esc(d.title)+'</span></li>'}).join('')+'</ul>'+
      (tmp.notes.length?'<p class="hint">'+tmp.notes.map(esc).join(' ')+'</p>':'');
  }
  if(st==='build')h+='</div></div>';else h+='</div></div><div class="sfoot"><button type="button" class="btn blue" data-act="snext"'+(ok?'':' disabled')+'>'+(st==='ready'?(UI.preview?'Finish preview':'Start today'):st==='install'?'Done, or I\u2019ll do it later':'Continue')+'</button>'+(st==='ready'&&!UI.preview?'<button type="button" class="link sfalt" data-act="stmrw">Start tomorrow</button>':'')+'</div>';
  el.innerHTML=pvBar()+h;el.scrollTop=0;rag(el);
  if(st==='build'){var bs=UI.step;setTimeout(function(){if(UI.step===bs&&!$('#setup').hidden)setupNext(1)},2900)}
}
function setupNext(dir){
  UI.dir=dir;
  if(dir>0&&STEPS[UI.step]==='welcome')an('onboarding_started');
  if(dir>0&&STEPS[UI.step]==='ready'&&UI.preview){endPreview();return}
  if(dir>0&&STEPS[UI.step]==='ready'){
    an('onboarding_completed',{start:UI.tmrw?'tomorrow':'today'});UI.anSt=null;
    var p=UI.draft;S=fresh();S.profile=clean({profile:p}).profile;if(S.profile.sched==='weekly'){var m0=D.monday(D.today());S.profile.gw={};S.profile.gw[m0]=[{from:m0,g:S.profile.games.slice()}]}if(p.lr>=1&&p.lr<=7)S.flags['lr:0']=+p.lr;(p.mx||[]).forEach(function(sp){if(sp==='ank')S.ank={on:true,lvl:1,since:D.today(),side:p.ankSide||'R'};else if(MXL[sp])S.mx[sp]={on:true,lvl:1,good:0,since:D.today()}});if(p.ankSide&&!(p.mx||[]).length)S.ank={on:false,lvl:1,side:p.ankSide};FEEL.forEach(function(q){var v=+p['feel_'+q[0]];if(v>=1&&v<=5)S.flags['q:0:'+q[0]]=v});var d1=UI.tmrw?D.add(D.today(),1):D.today();S.cyc=[{n:1,start:firstMon(d1),intensity:0,focus:FOCUS[p.focus]?p.focus:null,light:null,plyo:1}];
    S.heart={a:HQ.map(function(q,i){return p['hq'+i]==='1'?1:0}),d:D.today()};S.flags.since=d1;UI.draft=null;UI.step=0;UI.tab='today';UI.date=UI.tmrw?d1:null;var tm=UI.tmrw;UI.tmrw=0;save();
    var go=document.createElement('div');go.className='gameon';go.setAttribute('role','status');go.innerHTML='<div><b>Game on</b><span>'+(tm?'Day 1 is tomorrow':hasHS()?'Head start today':'Week 1 starts now')+'</span></div>';document.body.appendChild(go);
    $('#setup').hidden=true;FIG.unmountWithin($('#setup'));$('#setup').innerHTML='';render();
    setTimeout(function(){go.classList.add('out');setTimeout(function(){go.remove()},450)},FIG.reduce()?900:1600);return;
  }
  UI.step=Math.max(0,Math.min(STEPS.length-1,UI.step+dir));
  if(STEPS[UI.step]==='build'&&dir<0)UI.step=Math.max(0,UI.step-1);
  if(STEPS[UI.step]==='install'&&isStandalone()&&!UI.preview)UI.step=Math.max(0,Math.min(STEPS.length-1,UI.step+dir));
  renderSetup();
}

/* ---- merge two copies of the state so an older device never wipes newer data ---- */
function mergeState(n,o){
  var r=JSON.parse(JSON.stringify(n));
  function keys(f){if(!o[f]||typeof o[f]!=='object')return;r[f]=r[f]||{};Object.keys(o[f]).forEach(function(k){if(!(k in r[f]))r[f][k]=o[f][k]})}
  ['log','adj','fuel','run','yy','gl','srt','gc','gp','checks','moves','seen','ach','flags','over'].forEach(keys);
  if((!r.ret||!r.ret.from)&&o.ret&&o.ret.from)r.ret=JSON.parse(JSON.stringify(o.ret));
  if(o.rp){r.rp=r.rp||{};Object.keys(o.rp).forEach(function(e){var A=r.rp[e]||[],ds={};A.forEach(function(x){ds[x.d]=1});(o.rp[e]||[]).forEach(function(x){if(!ds[x.d])A.push(x)});A.sort(function(x,y){return x.d<y.d?-1:x.d>y.d?1:0});r.rp[e]=A})}
  if(o.wt){r.wt=r.wt||{};Object.keys(o.wt).forEach(function(e){var A=r.wt[e]||[],ds={};A.forEach(function(x){ds[x.d]=1});(o.wt[e]||[]).forEach(function(x){if(!ds[x.d])A.push(x)});A.sort(function(x,y){return x.d<y.d?-1:x.d>y.d?1:0});r.wt[e]=A})}
  if(o.tests){r.tests=r.tests||{};Object.keys(o.tests).forEach(function(c){r.tests[c]=r.tests[c]||{};Object.keys(o.tests[c]).forEach(function(sl){r.tests[c][sl]=Object.assign({},o.tests[c][sl],r.tests[c][sl])})})}
  ['cyc','ank','profile'].forEach(function(f){var a=(n.mt||{})[f]||0,b=(o.mt||{})[f]||0;if(b>a&&o[f]){r[f]=JSON.parse(JSON.stringify(o[f]));r.mt=r.mt||{};r.mt[f]=b}});
  var T=Object.assign({},o.tomb||{},n.tomb||{});Object.keys(o.tomb||{}).forEach(function(k){if((n.tomb||{})[k]==null||o.tomb[k]>n.tomb[k])T[k]=o.tomb[k]});
  Object.keys(T).forEach(function(k){var p=k.split('|'),f=p[0],key=p.slice(1).join('|');if(!r[f]||!(key in r[f]))return;
    var ad=Math.max((n.addt||{})[k]||0,(o.addt||{})[k]||0);if(ad<T[k])delete r[f][key]});
  var A=Object.assign({},o.addt||{},n.addt||{});Object.keys(A).forEach(function(k){if(T[k]&&T[k]>A[k])delete A[k];else delete T[k]});
  var ks=Object.keys(T);if(ks.length>500)ks.sort(function(a,b){return T[a]-T[b]}).slice(0,ks.length-500).forEach(function(k){delete T[k]});
  ks=Object.keys(A);if(ks.length>500)ks.sort(function(a,b){return A[a]-A[b]}).slice(0,ks.length-500).forEach(function(k){delete A[k]});
  r.tomb=T;r.addt=A;
  r.updated=Math.max(n.updated||0,o.updated||0)+1;
  return clean(r);
}

/* ---- boot + sync ---- */
track();
$('#brand').innerHTML=MARK+'<span class="wm">Second Half</span>';
$('#gear').innerHTML=IC.menu;
render();
setTimeout(checkAch,600);
setTimeout(anOpen,1500);
document.addEventListener('visibilitychange',function(){if(!document.hidden)anOpen()});
// refresh when the day rolls over or the tab comes back
var dayK=D.today();
setInterval(function(){if(D.today()!==dayK){dayK=D.today();bump();if(sheet.hidden&&!UI.draft)render()}},60000);
document.addEventListener('visibilitychange',function(){if(!document.hidden&&D.today()!==dayK){dayK=D.today();bump();if(sheet.hidden&&!UI.draft)render()}});
if(window.claude&&window.claude.use){
  Promise.all([window.claude.use('db'),window.claude.use('user')]).then(function(r){
    var db=r[0],user=r[1];if(!db||!user)return;
    return user.id().then(function(id){
      if(!id)return;
      OWNER=idHash(String(id))==='rs35n2';
      ref=db.doc('data/users/'+id+'/state');
      ref.onSnapshot(function(snap){
        if(!snap.exists){if(S.profile)save();return}
        var remote=clean(snap.data());
        if(mine[remote.updated]||remote.updated===S.updated)return;
        if(pending>0){stash=remote;return}
        var newer=remote.updated>S.updated?remote:S,older=newer===remote?S:remote;
        var H=healthOf(S),M=older.profile?mergeState(newer,older):newer;M=putHealth(JSON.parse(JSON.stringify(M)),H);var same=JSON.stringify(stripHealth(JSON.parse(JSON.stringify(M))))===JSON.stringify(stripHealth(JSON.parse(JSON.stringify(remote))));
        S=M;lastSnap=null;track();bump();try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}
        if(S.profile){$('#setup').hidden=true;UI.draft=null}
        if(sheet.hidden&&(!gym||gym.hidden))render();
        if(!same&&S.profile)save();
      },function(){});
    });
  }).catch(function(){});
}
})();
