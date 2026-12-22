/* Shared engine for the vocabulary games (fet/, cet/).
   Each page sets window.COURSE = {code, key, title, intro, unitWord, levels:[3 modes], sections:[{id,num,name,unit?,words}]}
   words: one "english|part of speech|中文|simple English description" per line; a trailing "|複習" marks a review word.
   The capsule rewards and catch game follow multiplication/index.html. */
{
const CO=window.COURSE;
const MODES={ // t = seconds per question
  def:{label:'選單字',desc:'看英文說明，選出正確的單字',t:()=>25},
  gap:{label:'補字母',desc:'聽發音、看插圖和英文說明，把缺少的字母補上',t:()=>25},
  spell:{label:'拼單字',desc:'聽發音、看插圖和英文說明，用字母拼出整個單字',t:n=>20+3*n}};
const LV=CO.levels.map((m,i)=>({...MODES[m],mode:m,need:[10,7,5][i],name:`第 ${i+1} 級`}));
const POS={'n.':'名詞','*n.':'不可數名詞','v.':'動詞','*v.':'不規則動詞','adj.':'形容詞','adv.':'副詞','prep.':'介系詞','conj.':'連接詞','phr.':'片語','v. phr.':'動詞片語','n./v.':'名詞／動詞'};
const SEC={};
for(const s of CO.sections)SEC[s.id]={...s,words:s.words.trim().split('\n').map(l=>{const[w,p,z,d,r]=l.trim().split('|');return{w,p,z,d,rev:!!r}})};
document.body.innerHTML=`<!-- HOME -->
<section id="home">
  <div class="wrap">
    <div class="hero">
      <div>
        <a id="allLink" class="back" href="../">← 所有課程</a>
        <h1>${CO.title}</h1>
        <p>${CO.intro}</p>
        <div class="meter">
          <div class="lbl" id="mlbl">收集 5 顆扭蛋，就能跟爸爸媽媽換一顆真的扭蛋！</div>
          <div class="row"><div class="slots" id="slots"></div></div>
          <div class="btns">
            <button id="bBook">打開收藏冊</button>
            <button id="bRedeem" class="red">兌換真的扭蛋</button>
          </div>
          <div id="vouch"></div>
        </div>
      </div>
      <div class="cat" id="heroCat"></div>
    </div>
    <h2>選一關</h2>
    <div class="daily" id="daily"></div>
  </div>
  <div class="stages" id="stages"></div>
  <div class="wrap">
    <div class="miss">
      <div>
        <h2>最常答錯的單字</h2>
        <div class="misslist" id="missList"></div>
      </div>
      <div>
        <h2>給爸爸媽媽</h2>
        <p><button id="bParent">家長模式</button></p>
        <ul class="rules" id="rules"></ul>
      </div>
    </div>
  </div>
</section>

<!-- QUIZ -->
<section id="quiz" class="hidden">
  <div class="play">
    <div class="topbar">
      <button id="qBack">回首頁</button>
      <strong id="qTitle"></strong>
    </div>
    <div class="dots" id="dots"></div>
    <div class="cheer" id="cheer"><div class="ch" id="ch0"></div><div class="ch" id="ch1"></div><div class="ch" id="ch2"></div><div class="bubble" id="bubble">加油！</div></div>
    <div class="card" id="qCard">
      <div class="stamp" id="stamp"></div>
      <div class="prompt" id="prompt"></div>
      <div class="slots-w hidden" id="word"></div>
      <div class="tbar"><i id="tbar"></i></div>
      <div class="fb" id="fb"></div>
    </div>
    <div id="pad"></div>
    <div class="score"><span>答對 <b id="sOk">0</b></span><span>答錯 <b id="sBad">0</b></span></div>
  </div>
</section>

<!-- GAME -->
<section id="game" class="hidden">
  <div class="play">
    <div class="topbar"><button id="gBack">回首頁</button><strong>接扭蛋！</strong></div>
    <div class="hud">
      <div class="pbar"><i id="gBar"></i><span id="gScore">0 / 25</span></div>
      <div class="time" id="gTime">20</div>
    </div>
    <canvas id="cv" width="800" height="500"></canvas>
    <div class="tip">用手指或滑鼠左右拖，鍵盤可用 ← →。紅 +1、金 +3、黑 −3，躲開黑扭蛋！</div>
  </div>
</section>

<!-- WORD CARDS -->
<section id="cards" class="hidden">
  <div class="wrap">
    <div class="topbar"><button id="cBack">回首頁</button></div>
    <h1 id="cTitle" style="margin-top:12px"></h1>
    <p>點喇叭聽發音。背好之後，把中文或英文遮起來考考自己，點一下就會打開。</p>
    <div class="btns"><button data-hide="">全部顯示</button><button data-hide="hz">遮住中文</button><button data-hide="he">遮住英文</button></div>
    <div class="cards" id="cList"></div>
    <h2>背好了，開始挑戰！</h2>
    <div class="golv" id="cGo"></div>
  </div>
</section>

<!-- BOOK -->
<section id="bookPage" class="hidden">
  <div class="wrap">
    <div class="topbar"><button id="kBack">回首頁</button></div>
    <h1 style="margin-top:12px">我的扭蛋收藏冊</h1>
    <div class="stats" id="stats"></div>
    <div id="book"></div>
  </div>
</section>

<div class="modal hidden" id="modal"><div class="box" id="mbox"></div></div>
<div class="reveal hidden" id="reveal" role="dialog" aria-live="assertive"><div class="rays"></div><div class="rv-txt" id="rvTxt"></div><div class="rv-cap" id="rvCap"></div><div class="rv-name" id="rvName"></div><div class="rv-tip">點一下繼續</div></div>
<div class="snd"><button class="mute" id="bMusic">音樂：開</button><button class="mute" id="bMute">聲音：開</button></div>`;

const $=s=>document.querySelector(s);
const GAME=[ // capsule catch difficulty per level
  {gap:.3,vmin:150,vmax:200,black:.22,gold:.08,cat:820},
  {gap:.29,vmin:170,vmax:225,black:.24,gold:.08,cat:800},
  {gap:.28,vmin:195,vmax:255,black:.28,gold:.07,cat:780}];
const GOAL=25,GTIME=20,KEY='mewcapsule-'+CO.key;
const VKEYS=['mewcapsule-fet','mewcapsule-cet'],WKEY='mewcapsule99'; // the three games on this site share one wallet (daily tries, capsules, vouchers), kept in WKEY
const readKey=k=>{try{return JSON.parse(localStorage.getItem(k))||{}}catch(e){return {}}};
function absorb(){ // older fet/cet saves had their own wallet: move it into the shared one, once
  for(const k of VKEYS)try{const o=readKey(k);if(!Array.isArray(o.caps))continue;
    const w=readKey(WKEY),c=Array.isArray(w.caps)?w.caps:[],a=w.spent|0,b=o.spent|0;
    w.caps=[...c.slice(0,a),...o.caps.slice(0,b),...c.slice(a),...o.caps.slice(b)];w.spent=a+b;
    const v=Array.isArray(w.vouchers)?w.vouchers:Array.from({length:w.redeems|0},(_,i)=>({n:i+1,t:0,done:false,dt:0}));
    for(const x of o.vouchers||[])v.push({...x,n:v.reduce((m,y)=>Math.max(m,y.n),0)+1});
    w.vouchers=v;w.redeems=v.length;
    if(o.daily?.d===today())w.daily={d:today(),n:Math.min(DAILY,(w.daily?.d===today()?w.daily.n:0)+o.daily.n)};
    if(w.mute===undefined){w.mute=!!o.mute;w.music=o.music!==false}
    w.v=1;w.at=Date.now();localStorage.setItem(WKEY,JSON.stringify(w));
    for(const f of['caps','spent','vouchers','daily','mute','music'])delete o[f];localStorage.setItem(k,JSON.stringify(o))}catch(e){}}
const C='#2b1d3a';
const CAPS=[
 ['星星','#ffb703','<polygon points="50,31 56,44 70,45 59,54 63,68 50,60 37,68 41,54 30,45 44,44"/>'],
 ['愛心','#ff5d8f','<path d="M50 67C31 55 31 39 41 37c5-1 9 2 9 6 0-4 4-7 9-6 10 2 10 18-9 30z"/>'],
 ['小魚','#3fa7f5','<ellipse cx="46" cy="50" rx="14" ry="9"/><polygon points="58,50 70,41 70,59"/><circle cx="41" cy="48" r="2" fill="#fff" stroke="none"/>'],
 ['月亮','#8e7dff','<path d="M57 32a19 19 0 1 0 0 36a15 15 0 1 1 0-36z"/>'],
 ['花朵','#ff8a3d','<circle cx="50" cy="38" r="8"/><circle cx="61" cy="47" r="8"/><circle cx="57" cy="61" r="8"/><circle cx="43" cy="61" r="8"/><circle cx="39" cy="47" r="8"/><circle cx="50" cy="51" r="6" fill="#ffd23f"/>'],
 ['雲朵','#5cc3e6','<path d="M36 62a9 9 0 0 1 0-18a11 11 0 0 1 21-4a10 10 0 0 1 8 22z"/>'],
 ['閃電','#ffc400','<polygon points="55,30 38,53 49,53 44,70 63,45 51,45"/>'],
 ['蘑菇','#e8413c','<path d="M31 53Q50 24 69 53z"/><rect x="44" y="53" width="12" height="14" rx="3" fill="#fff"/><circle cx="50" cy="42" r="3.5" fill="#fff" stroke="none"/>'],
 ['皇冠','#f4a300','<polygon points="33,64 33,40 42,50 50,35 58,50 67,40 67,64"/>'],
 ['貓掌','#f59e3b','<ellipse cx="50" cy="58" rx="12" ry="10"/><circle cx="38" cy="44" r="5"/><circle cx="50" cy="39" r="5"/><circle cx="62" cy="44" r="5"/>'],
 ['鑽石','#2fc4b2','<polygon points="40,38 60,38 69,48 50,68 31,48"/><polyline points="31,48 69,48" fill="none"/>'],
 ['音符','#b05cff','<ellipse cx="44" cy="62" rx="8" ry="6"/><path d="M51 62V34l12 6" fill="none" stroke-width="4"/>'],
 ['蘋果','#e8413c','<circle cx="50" cy="54" r="14"/><path d="M50 40q2-8 8-9" fill="none"/><ellipse cx="58" cy="37" rx="5" ry="3" fill="#5bbf4a"/>'],
 ['草莓','#ff4d6d','<path d="M36 44q14-6 28 0q-2 18-14 26q-12-8-14-26z"/><path d="M40 43l5-6 5 4 5-4 5 6z" fill="#5bbf4a"/><circle cx="45" cy="52" r="1.4" fill="#fff" stroke="none"/><circle cx="55" cy="52" r="1.4" fill="#fff" stroke="none"/><circle cx="50" cy="60" r="1.4" fill="#fff" stroke="none"/>'],
 ['西瓜','#ff5d73','<path d="M30 44a20 20 0 0 0 40 0z"/><path d="M30 44a20 20 0 0 0 40 0" fill="none" stroke="#3a9d4a" stroke-width="4"/><circle cx="44" cy="51" r="1.8" fill="#2b1d3a" stroke="none"/><circle cx="56" cy="51" r="1.8" fill="#2b1d3a" stroke="none"/><circle cx="50" cy="57" r="1.8" fill="#2b1d3a" stroke="none"/>'],
 ['冰淇淋','#ff9ec4','<polygon points="41,50 59,50 50,71" fill="#e0a060"/><circle cx="50" cy="43" r="11"/>'],
 ['糖果','#ff7ab8','<polygon points="41,50 30,42 30,58"/><polygon points="59,50 70,42 70,58"/><circle cx="50" cy="50" r="10"/><path d="M45 44q5 6 0 12M51 41q5 9 0 18" fill="none" stroke="#fff" stroke-width="2"/>'],
 ['太陽','#ffb703','<path d="M50 29v7M50 64v7M29 50h7M64 50h7M35 35l5 5M60 60l5 5M65 35l-5 5M35 65l5-5" stroke-width="3.5"/><circle cx="50" cy="50" r="10"/>'],
 ['雪花','#4aa8ff','<path d="M50 31v38M34 40l32 20M34 60l32-20" fill="none" stroke-width="4"/><path d="M50 31v38M34 40l32 20M34 60l32-20" fill="none" stroke="#4aa8ff" stroke-width="1.5"/><circle cx="50" cy="50" r="4"/>'],
 ['四葉草','#46b356','<path d="M50 52q2 10 8 18" fill="none" stroke-width="3"/><circle cx="43" cy="43" r="7"/><circle cx="57" cy="43" r="7"/><circle cx="43" cy="57" r="7"/><circle cx="57" cy="57" r="7"/>'],
 ['火箭','#e8413c','<polygon points="42,50 35,63 44,59"/><polygon points="58,50 65,63 56,59"/><path d="M46 58l4 11 4-11z" fill="#ffb703"/><path d="M50 30q10 10 8 28h-16q-2-18 8-28z" fill="#fff"/><circle cx="50" cy="45" r="4" fill="#4aa8ff"/>',1],
 ['彩虹','#ff5d5d','<g fill="none" stroke-width="4" stroke-linecap="round"><path d="M31 62a19 19 0 0 1 38 0" stroke="#e8413c"/><path d="M37 62a13 13 0 0 1 26 0" stroke="#ffb703"/><path d="M43 62a7 7 0 0 1 14 0" stroke="#4aa8ff"/></g>',1],
 ['甜甜圈','#ff9ec4','<circle cx="50" cy="50" r="17" fill="#e0a060"/><path d="M34 47a16 16 0 0 1 32 0q-3 7-8 3q-4 5-8 1q-4 5-8-1q-5 4-8-3z"/><circle cx="50" cy="49" r="5" fill="#fff"/>',1],
 ['蛋糕','#ff8fab','<rect x="33" y="48" width="34" height="19" rx="3" fill="#fff3c2"/><path d="M33 48h34v5q-8 6-17 0q-9 6-17 0z"/><rect x="48" y="36" width="4" height="12" fill="#4aa8ff"/><path d="M50 29q4 4 0 7q-4-3 0-7z" fill="#ffb703"/>',1],
 ['小雞','#ffd23f','<path d="M47 37q3-6 6 0" fill="none"/><circle cx="50" cy="52" r="15"/><circle cx="45" cy="48" r="2" fill="#2b1d3a" stroke="none"/><circle cx="55" cy="48" r="2" fill="#2b1d3a" stroke="none"/><polygon points="46,53 54,53 50,58" fill="#ff8a3d"/>',1],
 ['兔子','#f7a8c8','<ellipse cx="43" cy="38" rx="4.5" ry="11" fill="#fff"/><ellipse cx="57" cy="38" rx="4.5" ry="11" fill="#fff"/><circle cx="50" cy="56" r="13" fill="#fff"/><circle cx="45" cy="54" r="2" fill="#2b1d3a" stroke="none"/><circle cx="55" cy="54" r="2" fill="#2b1d3a" stroke="none"/><ellipse cx="50" cy="59" rx="2.5" ry="2" fill="#ff6b8a" stroke="none"/>',1],
 ['蝴蝶','#8e7dff','<ellipse cx="40" cy="44" rx="9" ry="8"/><ellipse cx="60" cy="44" rx="9" ry="8"/><ellipse cx="42" cy="58" rx="7" ry="6"/><ellipse cx="58" cy="58" rx="7" ry="6"/><rect x="48" y="37" width="4" height="27" rx="2" fill="#2b1d3a"/>',1],
 ['金貓咪','#ffc400','<polygon points="36,46 37,30 48,39"/><polygon points="64,46 63,30 52,39"/><circle cx="50" cy="53" r="15"/><circle cx="45" cy="51" r="2.2" fill="#2b1d3a" stroke="none"/><circle cx="55" cy="51" r="2.2" fill="#2b1d3a" stroke="none"/><path d="M46 58q2 2 4 0q2 2 4 0" fill="none" stroke-width="2"/>',2],
 ['流星','#ffb703','<path d="M31 67l15-14M28 58l12-9M40 70l9-12" fill="none" stroke="#ff8fab" stroke-width="3.5" stroke-linecap="round"/><polygon points="57,30 61,41 72,42 63,49 66,60 57,54 48,60 51,49 42,42 53,41"/>',2],
 ['寶箱','#c47a2c','<rect x="33" y="46" width="34" height="21" rx="2"/><path d="M33 46q17-17 34 0z" fill="#d98c3a"/><rect x="33" y="45" width="34" height="4" fill="#ffd23f"/><rect x="47" y="47" width="6" height="9" fill="#ffd23f"/>',2]];

const RAR=['普通','稀有','超級稀有'];
const SPARK=(x,y,s)=>`<path d="M${x} ${y-s}Q${x} ${y} ${x+s} ${y}Q${x} ${y} ${x} ${y+s}Q${x} ${y} ${x-s} ${y}Q${x} ${y} ${x} ${y-s}z" fill="#ffd23f" stroke="${C}" stroke-width="1.5"/>`;
function capSvg(i){const [,col,ic,r=0]=CAPS[i];return `<svg viewBox="0 0 100 100" aria-label="${CAPS[i][0]}扭蛋（${RAR[r]}）">${r?`<circle cx="50" cy="50" r="47" fill="none" stroke="#ffb703" stroke-width="4"${r===1?' stroke-dasharray="7 5"':''}/>`:''}<path d="M8 50a42 42 0 0 1 84 0z" fill="${r===2?'#ffd23f':col}"/><path d="M8 50a42 42 0 0 0 84 0z" fill="#fff"/><circle cx="50" cy="50" r="42" fill="none" stroke="${C}" stroke-width="4"/><line x1="8" y1="50" x2="92" y2="50" stroke="${C}" stroke-width="4"/><circle cx="50" cy="50" r="24" fill="#fff" stroke="${C}" stroke-width="3"/><g fill="${col}" stroke="${C}" stroke-width="2.5" stroke-linejoin="round">${ic}</g><ellipse cx="30" cy="26" rx="8" ry="4" fill="#fff" opacity=".6" transform="rotate(-35 30 26)"/>${r===2?SPARK(14,14,9)+SPARK(88,20,7)+SPARK(86,86,8):''}</svg>`}
const starSvg=on=>`<svg viewBox="0 0 24 24"><polygon points="12,2 15,9 22,9.5 16.5,14 18.5,21 12,17 5.5,21 7.5,14 2,9.5 9,9" fill="${on?'#ffb703':'none'}" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>`;
const catSvg=`<svg viewBox="0 0 220 230" role="img" aria-label="拿著捕蟲網的橘色小貓">
<g stroke="${C}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
<path d="M150 205q40 0 40-35" fill="none" stroke="${C}" stroke-width="16"/><path d="M150 205q40 0 40-35" fill="none" stroke="#f59e3b" stroke-width="9"/>
<line x1="140" y1="150" x2="178" y2="52" stroke="#a0612b" stroke-width="7"/>
<path d="M146 40q24 55 54 2" fill="#fff" fill-opacity=".7"/><path d="M156 46l12 30M168 46l4 34M180 46l-4 32M190 44l-8 26" stroke-width="1.5" fill="none"/>
<ellipse cx="173" cy="40" rx="30" ry="11" fill="none" stroke-width="5"/>
<ellipse cx="100" cy="180" rx="58" ry="44" fill="#f59e3b"/><ellipse cx="100" cy="190" rx="32" ry="26" fill="#fff3c2" stroke="none"/>
<polygon points="56,84 60,36 92,64" fill="#f59e3b"/><polygon points="144,84 140,36 108,64" fill="#f59e3b"/>
<polygon points="64,74 66,50 82,64" fill="#ff9fb4" stroke="none"/><polygon points="136,74 134,50 118,64" fill="#ff9fb4" stroke="none"/>
<circle cx="100" cy="110" r="52" fill="#f59e3b"/>
<path d="M88 62l4 14M100 60v16M112 62l-4 14" fill="none"/>
<ellipse cx="80" cy="108" rx="7" ry="10" fill="${C}"/><ellipse cx="120" cy="108" rx="7" ry="10" fill="${C}"/>
<circle cx="82" cy="104" r="2.5" fill="#fff" stroke="none"/><circle cx="122" cy="104" r="2.5" fill="#fff" stroke="none"/>
<circle cx="66" cy="126" r="8" fill="#ff9fb4" stroke="none" opacity=".8"/><circle cx="134" cy="126" r="8" fill="#ff9fb4" stroke="none" opacity=".8"/>
<polygon points="95,120 105,120 100,126" fill="#ff6b8a" stroke-width="2"/>
<path d="M90 132q5 6 10 0q5 6 10 0" fill="none" stroke-width="3"/>
<path d="M60 116l-22-4M60 124l-22 4M140 116l22-4M140 124l22 4" stroke-width="2.5"/>
<circle cx="140" cy="152" r="13" fill="#f59e3b"/><circle cx="70" cy="214" r="14" fill="#f59e3b"/><circle cx="130" cy="214" r="14" fill="#f59e3b"/>
</g></svg>`;
const SPK='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5L12 18.5v-13L7.500 9.5z" fill="currentColor"/><path d="M15.500 9q2 3 0 6M18.500 6.500q4 5.500 0 11"/></svg>';

/* ---------- save ---------- */
const blank=()=>({v:1,at:0,clr:Object.fromEntries(Object.keys(SEC).map(k=>[k,[false,false,false]])),caps:[],spent:0,vouchers:[],miss:{},mute:false,music:true,daily:{d:'',n:0}});
function fix(s){const b=blank();if(!s||typeof s!=='object')return b;
  for(const k in SEC){const a=s.clr?.[k];if(Array.isArray(a))b.clr[k]=[0,1,2].map(i=>!!a[i])}
  if(Array.isArray(s.caps))b.caps=s.caps.filter(x=>Number.isInteger(x)&&x>=0&&x<CAPS.length);
  b.spent=Math.min(Math.max(0,s.spent|0),b.caps.length);
  // vouchers: one per real capsule earned; done=true once a parent has handed it over (核銷)
  if(Array.isArray(s.vouchers))b.vouchers=s.vouchers.filter(v=>v&&typeof v==='object').map((v,i)=>({n:Math.max(1,v.n|0)||i+1,t:+v.t||0,done:!!v.done,dt:+v.dt||0}));
  if(s.miss&&typeof s.miss==='object')for(const w of Object.keys(DICT))if(s.miss[w]>0)b.miss[w]=s.miss[w]|0;
  b.mute=!!s.mute;b.music=s.music!==false;b.at=+s.at||0;
  if(s.daily&&/^\d{4}-\d\d-\d\d$/.test(s.daily.d))b.daily={d:s.daily.d,n:Math.min(99,Math.max(0,s.daily.n|0))};return b}
const DICT={};for(const k in SEC)for(const x of SEC[k].words)DICT[x.w]=x;
const DAILY=8; // challenges per day; one is used when a round reaches the mini-game
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const triesLeft=()=>S.daily.d===today()?Math.max(0,DAILY-S.daily.n):DAILY;
function useTry(){if(S.daily.d!==today())S.daily={d:today(),n:0};S.daily.n++;save()}
let S=blank();
function loadLocal(){absorb();const o=readKey(KEY);return fix({...readKey(WKEY),clr:o.clr,miss:o.miss})}
function save(){S.at=Date.now();try{
  const {at,caps,spent,vouchers,mute,music,daily}=S;
  localStorage.setItem(WKEY,JSON.stringify({...readKey(WKEY),v:1,at,caps,spent,vouchers,redeems:vouchers.length,mute,music,daily})); // keeps the multiplication game's own fields
  localStorage.setItem(KEY,JSON.stringify({v:2,at,clr:S.clr,miss:S.miss}))}catch(e){}}

/* ---------- sound ---------- */
let AC;
function ac(){try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();return AC}catch(e){return null}}
function tone(f,d=.12,type='sine',v=.14,when=0){if(S.mute)return;try{if(!ac())return;
  const t=AC.currentTime+when,o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.value=f;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(AC.destination);o.start(t);o.stop(t+d)}catch(e){}}
const sfx={ok:(n=1)=>{const k=2**(Math.min(n-1,8)/12);tone(660*k,.1);tone(990*k,.15,'sine',.14,.08);if(n>=3)tone(1320*k,.15,'sine',.1,.16)}, // pitch climbs with the streak
  tap:()=>tone(1200,.035,'triangle',.06),
  tick:(hi)=>tone(hi?1320:990,.07,'square',.05),
  clear:()=>{[523,659,784,1047,784,1047,1319].forEach((f,i)=>tone(f,i===6?.6:.18,'triangle',.15,i*.13));[262,392,523].forEach(f=>tone(f,.9,'sine',.07,.78))},
  rare:(r,w=.7)=>{const n=r===2?12:6;for(let i=0;i<n;i++)tone(1568+i*(r===2?180:140),.12,'sine',.08,w+i*.06);if(r===2)[1047,1319,1568,2093].forEach(f=>tone(f,1,'triangle',.06,w+n*.06))},
  roll:(sec)=>{for(let t=0,i=0;t<sec;i++){tone(t>sec*.6?520:392,.06,'square',.05,t);t+=Math.max(.05,.16-i*.006)}}, // speeding drumroll before a rare reveal
  burst:()=>{tone(1047,.5,'triangle',.14);tone(1568,.6,'triangle',.1,.05);[523,659,784,1047].forEach((f,i)=>tone(f,.25,'sine',.08,.1+i*.07))},no:()=>tone(180,.3,'square',.08),
  catch:()=>tone(880,.08,'triangle'),gold:()=>{tone(880,.08);tone(1320,.12,'sine',.14,.06)},bad:()=>tone(140,.25,'sawtooth',.08),
  win:()=>[523,659,784,1047].forEach((f,i)=>tone(f,.2,'triangle',.15,i*.12)),lose:()=>[392,330,262].forEach((f,i)=>tone(f,.25,'triangle',.12,i*.15))};

/* ---------- background music (original loops, synthesized) ---------- */
const _=null,SONGS={
  quiz:{bpm:126,swing:0,roots:[48,45,41,43,48,45,41,43],
    mel:[72,_,76,79,76,_,72,74, 76,_,72,69,72,_,_,_, 77,_,76,74,72,_,69,72, 74,76,74,71,67,_,_,_,
         79,_,76,79,84,_,79,76, 81,_,79,76,72,_,76,_, 77,79,81,77,76,_,72,_, 74,_,79,_,72,_,_,_],
    kick:[1,0,0,0,1,0,0,0],snare:[0,0,1,0,0,0,1,0],hat:[0,1,0,1,0,1,0,1],bass:[0,_,12,_,0,_,12,7]},
  game:{bpm:160,roots:[45,41,48,43],
    mel:[69,72,76,72,81,76,72,76, 77,72,69,72,77,79,81,77, 79,76,72,76,84,79,76,79, 79,74,71,74,79,_,83,_],
    kick:[1,0,1,0,1,0,1,0],snare:[0,0,1,0,0,0,1,1],hat:[1,1,1,1,1,1,1,1],bass:[0,12,0,12,0,12,7,12]}};
let NOISE;
function noise(){if(!NOISE){const b=AC.createBuffer(1,AC.sampleRate*.3,AC.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;NOISE=b}return NOISE}
const mf=m=>440*2**((m-69)/12);
function mnote(out,m,t,d,type,v){const o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.value=mf(m);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(out);o.start(t);o.stop(t+d+.02)}
function drum(out,kind,t){
  if(kind==='k'){const o=AC.createOscillator(),g=AC.createGain();o.frequency.setValueAtTime(150,t);o.frequency.exponentialRampToValueAtTime(45,t+.12);g.gain.setValueAtTime(.45,t);g.gain.exponentialRampToValueAtTime(.001,t+.16);o.connect(g).connect(out);o.start(t);o.stop(t+.18);return}
  const s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain(),hat=kind==='h';s.buffer=noise();f.type='highpass';f.frequency.value=hat?7000:1200;
  g.gain.setValueAtTime(hat?.05:.16,t);g.gain.exponentialRampToValueAtTime(.001,t+(hat?.035:.13));s.connect(f).connect(g).connect(out);s.start(t);s.stop(t+.15)}
const bgm={cur:null,want:null,timer:0,
  play(name){if(this.cur===name)return;this.stop();if(S.mute||!S.music||!ac())return;
    this.cur=name;this.song=SONGS[name];this.step=0;this.next=AC.currentTime+.08;
    const lp=AC.createBiquadFilter();lp.frequency.value=3200;this.out=AC.createGain();this.vol=name==='quiz'?.3:.55;this.out.gain.value=this.vol;this.out.connect(lp).connect(AC.destination);
    this.timer=setInterval(()=>this.tick(),25);this.tick()},
  tick(){const s=this.song,e=60/s.bpm/2,n=s.mel.length;
    if(this.next<AC.currentTime)this.next=AC.currentTime+.05; // tab was throttled: skip instead of bursting
    while(this.next<AC.currentTime+.15){const i=this.step%n,b=i%8,t=this.next,root=s.roots[Math.floor(i/8)%s.roots.length];
      if(s.mel[i]!=null)mnote(this.out,s.mel[i],t,e*1.6,'square',.035);
      if(s.bass[b]!=null)mnote(this.out,root+s.bass[b]-12,t,e*.9,'triangle',.16);
      if(s.kick[b])drum(this.out,'k',t);if(s.snare[b])drum(this.out,'s',t);if(s.hat[b])drum(this.out,'h',t);
      this.step++;this.next+=e}},
  duck(sec){if(!this.out)return;try{const g=this.out.gain,t=AC.currentTime;g.cancelScheduledValues(t);g.setTargetAtTime(this.vol*.25,t,.03);g.setTargetAtTime(this.vol,t+sec,.15)}catch(e){}}, // quieter while a word is spoken
  stop(){clearInterval(this.timer);this.timer=0;const o=this.out;this.out=null;this.cur=null;
    if(o){try{o.gain.setTargetAtTime(0,AC.currentTime,.04)}catch(e){}setTimeout(()=>o.disconnect(),400)}}};
function musicFor(){return G&&G.run&&G.count<=0?'game':Q&&!$('#quiz').classList.contains('hidden')?'quiz':null}
document.addEventListener('visibilitychange',()=>{if(document.hidden){bgm.want=bgm.cur;bgm.stop()}else{const w=bgm.want;bgm.want=null;if(w&&w===musicFor())bgm.play(w)}});
function syncMusic(){const w=musicFor();if(w&&!S.mute&&S.music)bgm.play(w);else bgm.stop()}

/* ---------- speech (the device's own voices) ---------- */
const TTS=window.speechSynthesis;
function voice(lang){const v=(TTS?.getVoices()||[]).filter(x=>x.lang.replace('_','-').toLowerCase()===lang.toLowerCase());
  return v.find(x=>/Samantha|Google|Aria|Jenny|Ava|Mei-?Jia|Meijia|美佳/i.test(x.name))||v.find(x=>x.default)||null}
function say(text,lang='en-US'){if(!TTS||S.mute)return;try{TTS.cancel();const u=new SpeechSynthesisUtterance(text.replace(/…/g,' ').replace(/[（(].*?[）)]/g,''));
  u.lang=lang;const v=voice(lang);if(v)u.voice=v;u.rate=lang==='en-US'?.85:1;bgm.duck(Math.max(1.4,text.length*.085));TTS.speak(u)}catch(e){}}
TTS?.getVoices(); // starts loading the voice list
function hush(){try{TTS?.cancel()}catch(e){}}

/* ---------- screens ---------- */
function show(id){for(const s of['home','quiz','game','bookPage','cards'])$('#'+s).classList.toggle('hidden',s!==id);scrollTo(0,0)}
function modal(html){$('#mbox').innerHTML=html;$('#modal').classList.remove('hidden');$('#mbox').querySelector('button,input')?.focus()}
function closeModal(){$('#modal').classList.add('hidden')}
const avail=()=>S.caps.length-S.spent;
const lvBtn=(k,l)=>`<button class="lv${S.clr[k][l]?' done':''}" data-k="${k}" data-l="${l}" ${triesLeft()?'':'disabled'} aria-label="${SEC[k].name} ${LV[l].name} ${LV[l].label}"><b>Lv${l+1}</b>${LV[l].label}</button>`;
const stage=k=>{const s=SEC[k];return `<div class="stage"><div class="num">${s.num}</div><div class="sn">${s.name}</div><div class="stars">${S.clr[k].map(starSvg).join('')}</div>
    <button class="study" data-study="${k}" aria-label="${s.name} 單字卡">先背單字卡</button><div class="lvls">${LV.map((L,l)=>lvBtn(k,l)).join('')}</div></div>`};

function renderHome(){
  $('#heroCat').innerHTML=catSvg;
  const own=S.caps.slice(S.spent,S.spent+5);
  $('#slots').innerHTML=[0,1,2,3,4].map(i=>own[i]!=null?`<div class="slot on">${capSvg(own[i])}</div>`:'<div class="slot"></div>').join('');
  const n=avail();
  $('#mlbl').textContent=n>=5?'集滿 5 顆了！可以找爸爸媽媽兌換真的扭蛋！':`已收集 ${n} / 5 顆，再 ${5-n} 顆就能換一顆真的扭蛋！`;
  $('#bRedeem').disabled=n<5;
  const pv=pending();
  $('#vouch').innerHTML=pv.length?`<div class="tickets">${pv.map(v=>`<div class="ticket"><span>兌換券 ${vno(v)}<small>${fmtT(v.t)} 兌換・等爸爸媽媽給扭蛋</small></span></div>`).join('')}<div><button id="bVerify" class="blue">爸爸媽媽核銷</button></div></div>`:'';
  const t=triesLeft();
  $('#daily').innerHTML=`<span>今日挑戰（三個遊戲合計）</span><div class="pips" aria-hidden="true">${Array.from({length:DAILY},(_,i)=>`<i class="pip${i<DAILY-t?' used':''}"></i>`).join('')}</div><span${t?'':' class="out"'}>${t?`還可以挑戰 ${t} 次`:'今天的挑戰用完了，明天再來玩！（單字卡還是可以看喔）'}</span>`;
  const units=[...new Set(CO.sections.map(s=>s.unit||''))];
  $('#stages').innerHTML=`<div class="units${units.length<2?' flat':''}">${units.map(u=>`<div class="unit">${u?`<h3>${u}</h3>`:''}<div class="ugrid">${CO.sections.filter(s=>(s.unit||'')===u).map(s=>stage(s.id)).join('')}</div></div>`).join('')}</div>`;
  const m=Object.entries(S.miss).sort((a,b)=>b[1]-a[1]).slice(0,10);
  $('#missList').innerHTML=m.length?m.map(([w,v])=>`<button class="chip" data-say="${w}">${w}<span>錯 ${v} 次</span></button>`).join(''):'<p style="margin:0;color:var(--mute)">還沒有答錯的單字，開始玩吧！</p>';
  $('#bMute').textContent='聲音：'+(S.mute?'關':'開');$('#bMusic').textContent='音樂：'+(S.music&&!S.mute?'開':'關');$('#bMusic').disabled=S.mute;
}
function renderBook(){
  const cnt=CAPS.map((_,i)=>S.caps.filter(x=>x===i).length);
  $('#stats').innerHTML=`<div class="stat"><b>${S.caps.length}</b>總共抽到的扭蛋</div><div class="stat"><b>${cnt.filter(Boolean).length} / ${CAPS.length}</b>收集到的種類</div><div class="stat"><b>${S.vouchers.filter(v=>v.done).length}</b>已領到的真扭蛋</div>${pending().length?`<div class="stat"><b>${pending().length}</b>張兌換券等待核銷</div>`:''}`;
  $('#book').innerHTML=[0,1,2].map(r=>{const ids=CAPS.map((c,i)=>i).filter(i=>(CAPS[i][3]||0)===r);return `<h2 class="bh">${RAR[r]}<small>${ids.filter(i=>cnt[i]).length} / ${ids.length}</small></h2><div class="book">${ids.map(i=>`<div class="item${cnt[i]?'':' no'}">${capSvg(i)}<b>${cnt[i]?CAPS[i][0]:'？？？'}</b><small>${cnt[i]?'× '+cnt[i]:'還沒抽到'}</small></div>`).join('')}</div>`}).join('');
}
let CK=null;
function openCards(k){CK=k;const s=SEC[k];
  $('#cTitle').textContent=(s.unit?s.unit+' · ':'')+s.name;$('#cList').className='cards';
  $('#cList').innerHTML=s.words.map(x=>`<div class="wc">${PICS.pic(x.w)}<button class="say" data-say="${x.w}" aria-label="聽 ${x.w} 的發音">${SPK}</button><div class="w"><b>${x.w}</b>${x.rev?'<span class="rev">複習</span>':''}<div><span class="pos">${x.p} ${POS[x.p]}</span></div><div class="d" lang="en">${x.d}</div><span class="z">${x.z}</span></div></div>`).join('');
  $('#cGo').innerHTML=LV.map((L,l)=>lvBtn(k,l)).join('');show('cards')}

/* ---------- quiz ---------- */
let Q=null;
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const isL=c=>/[a-z]/i.test(c);
function startQuiz(k,l){
  if(triesLeft()<=0){renderHome();show('home');modal(`<div class="big">明天見！</div><div class="prize">${catSvg}</div><p>今天的 ${DAILY} 次挑戰都用完了。</p><p>休息一下，明天再來挑戰吧！</p><div class="btns"><button class="red" data-act="close">好！</button></div>`);return}
  Q={k,l,mode:LV[l].mode,deck:[],last:-1,cur:0,x:null,ok:0,bad:0,streak:0,hurry:false,t0:0,lim:1,lock:true,raf:0,to:0,slots:[],tiles:[]};cheer('','準備好了嗎？');clearFx();
  $('#qTitle').textContent=`${SEC[k].name} · ${LV[l].name} ${LV[l].label}`;
  $('#dots').innerHTML=Array.from({length:LV[l].need},()=>'<div class="dot"></div>').join('');
  $('#sOk').textContent=0;$('#sBad').textContent=0;show('quiz');bgm.play('quiz');
  $('#prompt').innerHTML=`<span class="zh" style="font-size:24px">${LV[l].desc}</span>`;$('#word').className='slots-w hidden';$('#pad').innerHTML='';$('#fb').textContent='準備好了嗎？';$('#fb').className='fb';
  $('#tbar').style.transform='scaleX(1)';$('#tbar').className='';
  Q.to=setTimeout(nextQ,2000);
}
const sayBtn=t=>`<button class="say" data-say="${t}" aria-label="再聽一次">${SPK}</button>`;
function nextQ(){
  if(!Q)return;
  const W=SEC[Q.k].words;
  if(!Q.deck.length)Q.deck=shuffle(W.map((_,i)=>i));
  let i=Q.deck.length-1;if(Q.deck[i]===Q.last&&Q.deck.length>1)i--;
  Q.cur=Q.deck.splice(i,1)[0];Q.last=Q.cur;const x=Q.x=W[Q.cur],m=Q.mode;
  $('#fb').textContent='';$('#fb').className='fb';Q.slots=[];Q.tiles=[];
  if(m==='def'){
    const opts=shuffle([x,...shuffle(W.filter(o=>o!==x&&o.z!==x.z)).slice(0,3)]);Q.opts=opts;
    $('#prompt').innerHTML=`${sayBtn(x.d)}<span class="def" lang="en">${x.d}</span><span class="pos">${x.p}</span>`;
    $('#word').className='slots-w hidden';
    $('#pad').innerHTML=`<div class="choices en">${opts.map((o,j)=>`<button data-c="${j}">${o.w}</button>`).join('')}</div>`;
    say(x.d);
  }else{
    $('#prompt').innerHTML=`${PICS.pic(x.w)}${sayBtn(x.w)}<span class="def tap" lang="en" role="button" data-say="${x.d}">${x.d}</span><span class="pos">${x.p}</span>`;
    const ch=[...x.w],pos=ch.map((c,j)=>isL(c)?j:-1).filter(j=>j>=0);
    // gap mode hides 2-4 letters and always keeps the first one
    const hide=new Set(m==='spell'?pos:shuffle(pos.slice(1)).slice(0,Math.min(4,Math.max(2,Math.round(pos.length*.4)))));
    Q.slots=ch.map((c,j)=>hide.has(j)?{c,t:-1}:{c,fix:true});
    const extra=shuffle([...'abcdefghiklmnoprstuwy'].filter(c=>!x.w.toLowerCase().includes(c))).slice(0,2);
    Q.tiles=shuffle([...Q.slots.filter(s=>!s.fix).map(s=>s.c),...extra]);
    $('#pad').innerHTML=`<div class="tiles">${Q.tiles.map((c,j)=>`<button class="t" data-t="${j}">${c}</button>`).join('')}</div><div class="tools"><button data-t="back">退一格</button><button data-t="clr">清除</button></div>`;
    drawWord();say(x.w);
  }
  Q.hurry=false;Q.beep=0;cheer('',pick(CHEER.idle));$('#stamp').className='stamp';
  Q.lim=LV[Q.l].t([...x.w].filter(isL).length);
  Q.lock=false;Q.t0=performance.now();cancelAnimationFrame(Q.raf);Q.raf=requestAnimationFrame(tick);
}
function drawWord(full){
  $('#word').className='slots-w';
  $('#word').innerHTML=Q.slots.map(s=>s.fix?`<span class="sl ${isL(s.c)?'fix':'gap'}">${s.c===' '?'&nbsp;':s.c}</span>`:`<span class="sl${full||s.t>=0?' fill':''}">${full?s.c:s.t>=0?Q.tiles[s.t]:''}</span>`).join('');
  document.querySelectorAll('.tiles .t').forEach((b,j)=>b.classList.toggle('used',Q.slots.some(s=>s.t===j)));
}
function tick(now){
  if(!Q||Q.lock)return;
  const left=Math.max(0,1-(now-Q.t0)/(Q.lim*1000));
  const b=$('#tbar');b.style.transform=`scaleX(${left})`;b.className=left<.3?'low':'';
  if(left<.3&&!Q.hurry){Q.hurry=true;cheer('','時間快到囉！','hurry')}
  {const rem=left*Q.lim,sec=Math.ceil(rem);if(rem>0&&rem<=3&&sec!==Q.beep){Q.beep=sec;sfx.tick(sec===1)}} // last-seconds beeps
  if(left<=0)return judge(false,true);
  Q.raf=requestAnimationFrame(tick);
}
function choose(j){
  if(!Q||Q.lock||!Q.opts?.[j])return;const right=Q.opts[j]===Q.x;
  if(!right)$(`#pad [data-c="${j}"]`).classList.add('wrong');judge(right)}
function tile(t){
  if(!Q||Q.lock)return;sfx.tap();
  if(t==='clr')Q.slots.forEach(s=>{if(!s.fix)s.t=-1});
  else if(t==='back'){const f=Q.slots.filter(s=>s.t>=0).pop();if(f)f.t=-1}
  else{t=+t;if(Q.slots.some(s=>s.t===t))return;const e=Q.slots.find(s=>s.t===-1);if(!e)return;e.t=t}
  drawWord();
  if(!Q.slots.some(s=>s.t===-1)){Q.lock=true;const q=Q,right=Q.slots.every(s=>s.fix||Q.tiles[s.t]===s.c);Q.to=setTimeout(()=>{if(Q===q)judge(right)},250)}
}
function typeKey(key){ // physical keyboard: 1-4 picks an answer, letters use a matching tile
  if(!Q||Q.lock)return false;
  if(!Q.slots.length){if(/^[1-4]$/.test(key)){choose(key-1);return true}return false}
  if(key==='Backspace'){tile('back');return true}
  if(/^[a-z]$/i.test(key)){const j=Q.tiles.findIndex((c,i)=>c.toLowerCase()===key.toLowerCase()&&!Q.slots.some(s=>s.t===i));if(j>=0)tile(j);return true}
  return false}
const pick=a=>a[Math.random()*a.length|0];
const CHEER={idle:['加油！','你可以的！','慢慢想～','喵～加油！','相信自己！'],ok:['答對了！','好棒！','太厲害了！','大家為你拍手！','超級棒！'],no:['再接再厲！','沒關係，下次會更好！','記住這個字喔！','錯了也很勇敢！']};
function face(kind){ // cheering friends: cat, chick, bunny
  const body={cat:['#f59e3b','<polygon points="16,36 18,10 36,24" fill="#f59e3b"/><polygon points="64,36 62,10 44,24" fill="#f59e3b"/>'],
    chick:['#ffd23f','<path d="M36 20q4-10 8 0" fill="none"/>'],
    bunny:['#fff','<ellipse cx="29" cy="16" rx="7" ry="17" fill="#fff"/><ellipse cx="51" cy="16" rx="7" ry="17" fill="#fff"/><ellipse cx="29" cy="17" rx="3" ry="11" fill="#ff9fb4" stroke="none"/><ellipse cx="51" cy="17" rx="3" ry="11" fill="#ff9fb4" stroke="none"/>']}[kind];
  const nose=kind==='chick'?'<polygon points="35,52 45,52 40,58" fill="#ff8a3d"/>':'<ellipse cx="40" cy="53" rx="3" ry="2.2" fill="#ff6b8a" stroke="none"/>';
  return `<svg viewBox="0 0 80 92" aria-hidden="true"><g stroke="${C}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${body[1]}
  <ellipse cx="40" cy="80" rx="20" ry="10" fill="${body[0]}"/><circle cx="40" cy="50" r="27" fill="${body[0]}"/>
  <g class="e-n" fill="${C}" stroke="none"><ellipse cx="30" cy="46" rx="3.5" ry="4.5"/><ellipse cx="50" cy="46" rx="3.5" ry="4.5"/></g>
  <g class="e-ok" fill="none"><path d="M25 47q5-6 10 0M45 47q5-6 10 0"/></g>
  <g class="e-no" fill="#7cc8ff" stroke="none"><path d="M60 38q4 6 0 9q-4-3 0-9z"/></g>
  <circle cx="22" cy="56" r="4.5" fill="#ff9fb4" stroke="none" opacity=".8"/><circle cx="58" cy="56" r="4.5" fill="#ff9fb4" stroke="none" opacity=".8"/>${nose}
  <path class="m-idle" d="M34 61q6 6 12 0" fill="none"/><path class="m-ok" d="M32 60h16q-1 11-8 11t-8-11z" fill="#e8413c"/><path class="m-no" d="M34 66q6-6 12 0" fill="none"/>
  <path d="M14 70l-8-14M66 70l8-14" stroke-width="6"/><circle cx="6" cy="55" r="6" fill="#e8413c"/><circle cx="74" cy="55" r="6" fill="#2f7fe0"/></g></svg>`}
function cheer(state,msg,cls=state){const c=$('#cheer'),b=$('#bubble');c.className='cheer';void c.offsetWidth;if(state)c.classList.add(state);b.className='bubble';void b.offsetWidth;if(cls)b.classList.add(cls);b.textContent=msg}
function stamp(txt,cls){const s=$('#stamp');s.className='stamp';void s.offsetWidth;s.textContent=txt;s.classList.add(cls)}
function confetti(n,el=$('#qCard')){const r=el.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,cols=['#e8413c','#ffb703','#2f7fe0','#ff5d8f','#8e7dff','#2fc4b2'];
  for(let i=0;i<n;i++){const e=document.createElement('i');e.className='cf';const a=Math.random()*Math.PI*2,d=90+Math.random()*220;
    e.style.cssText=`left:${cx}px;top:${cy}px;background:${pick(cols)};--x:${Math.cos(a)*d}px;--y:${Math.sin(a)*d+80}px;--r:${Math.random()*720-360}deg`;
    document.body.appendChild(e);setTimeout(()=>e.remove(),1200)}}
function judge(right,timeout){
  if(!Q)return;Q.lock=true;cancelAnimationFrame(Q.raf);
  const x=Q.x,fb=$('#fb'),spelled=Q.slots.length>0,label=x.w;
  if(spelled)drawWord(true);else $(`#pad [data-c="${Q.opts.indexOf(x)}"]`)?.classList.add('good');
  document.querySelectorAll('#pad button').forEach(b=>b.disabled=true);
  if(right){
    Q.ok++;Q.streak++;fb.className='fb ok';fb.textContent=label;
    const done=Q.ok>=LV[Q.l].need;done?sfx.clear():sfx.ok(Q.streak);
    cheer('ok',done?'過關了！':Q.streak>=3?`連續答對 ${Q.streak} 題！`:pick(CHEER.ok),'ok');stamp(done?'過關！':pick(['好棒！','答對了！','100 分！']),'ok');confetti(done?60:22);
    $('#dots').children[Q.ok-1]?.classList.add('on');$('#sOk').textContent=Q.ok;
    if(!done)say(x.w);
    if(done){bgm.stop();Q.to=setTimeout(()=>{fb.textContent='準備接扭蛋！';Q.to=setTimeout(()=>{const k=Q.k,l=Q.l;Q=null;clearFx();startGame(k,l)},1300)},500);return}
    Q.to=setTimeout(nextQ,1300);
  }else{
    Q.bad++;Q.streak=0;sfx.no();$('#sBad').textContent=Q.bad;
    cheer('no',timeout?'時間到了，沒關係！':pick(CHEER.no),'no');stamp('再接再厲！','no');
    S.miss[x.w]=(S.miss[x.w]||0)+1;save();
    Q.deck.splice(Math.random()*(Q.deck.length+1)|0,0,Q.cur);
    fb.className='fb no';fb.textContent=(timeout?'時間到！':'答案是')+' '+label;
    const c=$('#qCard');c.classList.remove('shake');void c.offsetWidth;c.classList.add('shake');
    setTimeout(()=>say(x.w),350);
    Q.to=setTimeout(nextQ,3000);
  }
}
function stopQuiz(){if(Q){clearTimeout(Q.to);cancelAnimationFrame(Q.raf)}Q=null;clearFx();bgm.stop();hush()}
// a hidden section replays its CSS animations when shown again, so leftover stamp/cheer states must be cleared
function clearFx(){const s=$('#stamp');s.className='stamp';s.textContent='';$('#cheer').className='cheer';document.querySelectorAll('.cf').forEach(e=>e.remove())}

/* ---------- catch game ---------- */
const cv=$('#cv'),W=800,H=500,FLOOR=H-36;let G=null;
function fitCanvas(){const r=Math.min(devicePixelRatio||1,2);cv.width=W*r;cv.height=H*r;cv.getContext('2d').setTransform(r,0,0,r,0,0)}
function startGame(k,l){
  useTry();
  fitCanvas();show('game');
  G={k,l,d:GAME[l],score:0,t:GTIME,x:W/2,target:W/2,caps:[],fx:[],spawn:0,count:3.5,run:true,last:performance.now(),keys:{},raf:0,over:false};
  updHud();G.raf=requestAnimationFrame(loop);
}
function updHud(){$('#gScore').textContent=`${G.score} / ${GOAL}`;$('#gBar').style.width=Math.min(100,G.score/GOAL*100)+'%';$('#gTime').textContent=Math.ceil(G.t)}
function loop(now){
  if(!G||!G.run)return;
  const dt=Math.min(.05,(now-G.last)/1000);G.last=now;
  if(G.keys.l)G.target=G.x-200;if(G.keys.r)G.target=G.x+200;
  const mv=G.d.cat*dt;G.x+=Math.max(-mv,Math.min(mv,G.target-G.x));G.x=Math.max(48,Math.min(W-48,G.x));
  if(G.count>0){G.count-=dt;if(G.count<=0){tone(1047,.2,'triangle');bgm.play('game')}}
  else{
    G.t-=dt;G.spawn-=dt;
    if(G.t<=5&&G.t>0){const sec=Math.ceil(G.t);if(sec!==G.beep){G.beep=sec;sfx.tick(sec<=1)}}
    if(G.spawn<=0){G.spawn=G.d.gap*(.7+Math.random()*.6);const r=Math.random();
      G.caps.push({x:30+Math.random()*(W-60),y:-24,vy:G.d.vmin+Math.random()*(G.d.vmax-G.d.vmin),type:r<G.d.black?'b':r<G.d.black+G.d.gold?'g':'r',rot:Math.random()*6,vr:(Math.random()-.5)*4})}
    const HY=FLOOR-178;
    for(const c of G.caps){const py=c.y;c.y+=c.vy*dt;c.rot+=c.vr*dt;
      if(!c.gone&&py<HY&&c.y>=HY&&Math.abs(c.x-G.x)<54){c.gone=1;const v={r:1,g:3,b:-3}[c.type];G.score=Math.max(0,G.score+v);
        G.fx.push({x:c.x,y:HY-20,t:1,txt:(v>0?'+':'−')+Math.abs(v),col:v>0?(c.type==='g'?'#ffb703':'#e8413c'):'#26202f'});
        (c.type==='b'?sfx.bad:c.type==='g'?sfx.gold:sfx.catch)();}
      if(c.y>FLOOR)c.gone=1}
    G.caps=G.caps.filter(c=>!c.gone);
    if(G.score>=GOAL||G.t<=0){G.t=Math.max(0,G.t);updHud();draw();return endGame(G.score>=GOAL)}
  }
  for(const f of G.fx){f.t-=dt;f.y-=50*dt}G.fx=G.fx.filter(f=>f.t>0);
  updHud();draw();G.raf=requestAnimationFrame(loop);
}
function draw(){
  const c=cv.getContext('2d');
  const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'#7cc8ff');g.addColorStop(1,'#d9f2ff');c.fillStyle=g;c.fillRect(0,0,W,H);
  c.fillStyle='rgba(255,255,255,.85)';for(const[x,y,s]of[[90,80,1],[380,50,.8],[640,110,1],[250,190,.6],[560,230,.5]]){c.beginPath();c.arc(x,y,22*s,0,7);c.arc(x+26*s,y-10*s,28*s,0,7);c.arc(x+56*s,y,22*s,0,7);c.fill()}
  c.fillStyle='#ffd23f';c.fillRect(0,FLOOR,W,H-FLOOR);c.fillStyle='#e8413c';for(let x=-20;x<W;x+=40){c.beginPath();c.moveTo(x,H);c.lineTo(x+20,FLOOR);c.lineTo(x+40,FLOOR);c.lineTo(x+20,H);c.fill()}
  c.strokeStyle=C;c.lineWidth=4;c.beginPath();c.moveTo(0,FLOOR);c.lineTo(W,FLOOR);c.stroke();
  for(const k of G.caps)capsule(c,k);
  cat(c,G.x);
  c.textAlign='center';
  for(const f of G.fx){c.globalAlpha=Math.max(0,f.t);c.font='800 34px "Baloo 2",sans-serif';c.lineWidth=6;c.strokeStyle='#fff';c.strokeText(f.txt,f.x,f.y);c.fillStyle=f.col;c.fillText(f.txt,f.x,f.y)}
  c.globalAlpha=1;
  if(G.count>0){const n=Math.ceil(G.count-.5);const s=n>0?String(n):'開始！';c.fillStyle='rgba(43,29,58,.35)';c.fillRect(0,0,W,H);
    c.font=`900 ${n>0?120:72}px "Baloo 2","Chiron GoRound TC",sans-serif`;c.lineWidth=10;c.strokeStyle=C;c.strokeText(s,W/2,H/2);c.fillStyle='#ffd23f';c.fillText(s,W/2,H/2)}
}
function capsule(c,k){
  const r=22,top={r:'#e8413c',g:'#ffb703',b:'#26202f'}[k.type],bot=k.type==='b'?'#5a5466':'#fff';
  c.save();c.translate(k.x,k.y);c.rotate(k.rot);c.lineWidth=3;c.strokeStyle=C;
  c.beginPath();c.arc(0,0,r,Math.PI,0);c.closePath();c.fillStyle=top;c.fill();
  c.beginPath();c.arc(0,0,r,0,Math.PI);c.closePath();c.fillStyle=bot;c.fill();
  c.beginPath();c.arc(0,0,r,0,7);c.moveTo(-r,0);c.lineTo(r,0);c.stroke();
  c.fillStyle='rgba(255,255,255,.55)';c.beginPath();c.ellipse(-8,-11,6,3,-.6,0,7);c.fill();
  c.rotate(-k.rot);c.font='800 15px "Baloo 2",sans-serif';c.textAlign='center';c.fillStyle=k.type==='b'?'#fff':C;
  c.fillText({r:'+1',g:'+3',b:'−3'}[k.type],0,r*.62);c.restore();
}
function cat(c,x){
  const y=FLOOR,HY=y-178,O='#f59e3b';c.save();c.lineWidth=4;c.strokeStyle=C;c.lineJoin='round';c.lineCap='round';
  // tail
  c.lineWidth=14;c.beginPath();c.moveTo(x+40,y-20);c.quadraticCurveTo(x+80,y-20,x+76,y-60);c.stroke();c.lineWidth=8;c.strokeStyle=O;c.stroke();c.strokeStyle=C;c.lineWidth=4;
  // net bag
  c.fillStyle='rgba(255,255,255,.75)';c.beginPath();c.moveTo(x-48,HY);c.quadraticCurveTo(x,HY+70,x+48,HY);c.fill();c.stroke();
  c.lineWidth=1.5;for(let i=-3;i<=3;i++){c.beginPath();c.moveTo(x+i*14,HY+2);c.lineTo(x+i*7,HY+34-Math.abs(i)*5);c.stroke()}c.lineWidth=4;
  // arms
  for(const s of[-1,1]){c.lineWidth=16;c.beginPath();c.moveTo(x+s*30,y-62);c.lineTo(x+s*46,HY+8);c.stroke();c.lineWidth=9;c.strokeStyle=O;c.stroke();c.strokeStyle=C;c.lineWidth=4}
  // body
  c.fillStyle=O;c.beginPath();c.ellipse(x,y-34,44,36,0,0,7);c.fill();c.stroke();
  c.fillStyle='#fff3c2';c.beginPath();c.ellipse(x,y-28,24,22,0,0,7);c.fill();
  // ears + head
  c.fillStyle=O;for(const s of[-1,1]){c.beginPath();c.moveTo(x+s*34,y-110);c.lineTo(x+s*32,y-146);c.lineTo(x+s*8,y-128);c.closePath();c.fill();c.stroke()}
  c.beginPath();c.arc(x,y-98,38,0,7);c.fill();c.stroke();
  c.fillStyle=C;for(const s of[-1,1]){c.beginPath();c.ellipse(x+s*14,y-100,5,7,0,0,7);c.fill()}
  c.fillStyle='#fff';for(const s of[-1,1]){c.beginPath();c.arc(x+s*14+1.5,y-103,1.8,0,7);c.fill()}
  c.fillStyle='#ff9fb4';for(const s of[-1,1]){c.beginPath();c.arc(x+s*25,y-86,6,0,7);c.fill()}
  c.fillStyle='#ff6b8a';c.beginPath();c.moveTo(x-4,y-90);c.lineTo(x+4,y-90);c.lineTo(x,y-85);c.closePath();c.fill();
  c.lineWidth=2.5;c.beginPath();c.moveTo(x-8,y-80);c.quadraticCurveTo(x-4,y-76,x,y-81);c.quadraticCurveTo(x+4,y-76,x+8,y-80);c.stroke();
  c.lineWidth=2;for(const s of[-1,1])for(const d of[-3,3]){c.beginPath();c.moveTo(x+s*22,y-90+d);c.lineTo(x+s*42,y-92+d*2);c.stroke()}
  // paws on rim + hoop
  c.lineWidth=5;c.beginPath();c.ellipse(x,HY,48,12,0,0,7);c.stroke();
  c.fillStyle=O;c.lineWidth=4;for(const s of[-1,1]){c.beginPath();c.arc(x+s*46,HY+6,10,0,7);c.fill();c.stroke()}
  c.restore();
}
const ODDS=[[.05,.25],[.08,.30],[.12,.38]]; // per level: [super rare, rare]; the rest is common
function drawPrize(l){ // harder levels give better odds; prefers a kind not owned yet
  const [sr,rr]=ODDS[l];
  const pick=()=>{const x=Math.random(),r=x<sr?2:x<sr+rr?1:0,ids=CAPS.map((c,i)=>i).filter(i=>(CAPS[i][3]||0)===r);return ids[Math.random()*ids.length|0]};
  const a=pick();if(!S.caps.includes(a))return a;const b=pick();return S.caps.includes(b)?a:b}
/* rare capsule reveal: a mystery capsule shakes faster and faster, then bursts open */
let RV=null;
function mystery(r){return `<svg viewBox="0 0 100 100" aria-label="神秘扭蛋">${r===2?'<defs><linearGradient id="rbw" x1="0" x2="1"><stop offset="0" stop-color="#ff5d8f"/><stop offset=".33" stop-color="#ffd23f"/><stop offset=".66" stop-color="#4cc9f0"/><stop offset="1" stop-color="#8e7dff"/></linearGradient></defs>':''}<path d="M8 50a42 42 0 0 1 84 0z" fill="${r===2?'url(#rbw)':'#ffd23f'}"/><path d="M8 50a42 42 0 0 0 84 0z" fill="#fff"/><circle cx="50" cy="50" r="42" fill="none" stroke="${C}" stroke-width="4"/><line x1="8" y1="50" x2="92" y2="50" stroke="${C}" stroke-width="4"/><text x="50" y="66" text-anchor="middle" font-size="44" font-weight="900" fill="${C}" font-family="sans-serif">?</text><ellipse cx="30" cy="26" rx="8" ry="4" fill="#fff" opacity=".6" transform="rotate(-35 30 26)"/></svg>`}
function reveal(p,done){
  const r=CAPS[p][3],el=$('#reveal'),T=r===2?2.4:1.7;hideReveal();
  el.className='reveal r'+r+' shake';$('#rvCap').innerHTML=mystery(r);$('#rvTxt').textContent=r===2?'超級稀有！！':'稀有扭蛋！';$('#rvName').textContent='';
  RV={done,open:false,ts:[]};sfx.roll(T);
  RV.ts.push(setTimeout(()=>el.classList.add('fast'),T*600));
  RV.ts.push(setTimeout(()=>{el.className='reveal r'+r+' open';RV.open=true;$('#rvCap').innerHTML=capSvg(p);$('#rvName').textContent=CAPS[p][0]+'扭蛋';
    const f=document.createElement('div');f.className='flash';el.appendChild(f);setTimeout(()=>f.remove(),700);
    sfx.burst();sfx.rare(r,.25);confetti(r===2?90:50,el);if(r===2)RV.ts.push(setTimeout(()=>confetti(60,el),700))},T*1000));
  RV.ts.push(setTimeout(finishReveal,T*1000+4500));
}
function finishReveal(){if(!RV)return;const d=RV.done;hideReveal();d()}
function hideReveal(){if(RV)RV.ts.forEach(clearTimeout);RV=null;$('#reveal').className='reveal hidden'}
function endGame(win){
  G.run=false;const {k,l}=G;
  const t=triesLeft(),tl=`<p>${t?`今天還可以挑戰 <b>${t}</b> 次`:'今天的挑戰用完了，明天再來玩！'}</p>`;
  if(win){
    const p=drawPrize(l);S.clr[k][l]=true;S.caps.push(p);save();sfx.win();
    const n=avail(),isNew=S.caps.indexOf(p)===S.caps.length-1;
    const box=()=>modal(`<div class="big">過關！</div><p>得到 ${G.score} 分，抽到一顆扭蛋：</p><div class="prize">${capSvg(p)}</div>${CAPS[p][3]?`<p class="rare">${RAR[CAPS[p][3]]}！</p>`:''}<h2>${CAPS[p][0]}扭蛋</h2>${isNew?'<p><b>新的種類！</b></p>':''}
      <p>${n>=5?'已經集滿 5 顆！可以找爸爸媽媽兌換真的扭蛋囉！':`收集進度 ${n} / 5`}</p>${tl}
      <div class="btns">${triesLeft()?`<button class="red" data-act="again" data-k="${k}" data-l="${l}">再玩一次</button>${l<2?`<button class="blue" data-act="again" data-k="${k}" data-l="${l+1}">挑戰 ${LV[l+1].name}</button>`:''}`:''}<button data-act="home">回首頁</button></div>`);
    CAPS[p][3]?setTimeout(()=>G&&reveal(p,box),500):box();
  }else{
    sfx.lose();
    modal(`<div class="big">差一點！</div><p>這次接到 ${G.score} 分，要 ${GOAL} 分才能過關。</p><p>再答一輪題目，就能再玩一次接扭蛋！</p>${tl}
      <div class="btns">${triesLeft()?`<button class="red" data-act="again" data-k="${k}" data-l="${l}">再答一輪</button>`:''}<button data-act="home">回首頁</button></div>`);
  }
}
function stopGame(){if(G){G.run=false;cancelAnimationFrame(G.raf)}G=null;bgm.stop();hideReveal()}
function toX(e){const r=cv.getBoundingClientRect();return (e.clientX-r.left)/r.width*W}
cv.addEventListener('pointerdown',e=>{if(G){G.target=toX(e);cv.setPointerCapture?.(e.pointerId)}});
cv.addEventListener('pointermove',e=>{if(G&&(e.pointerType==='mouse'||e.buttons))G.target=toX(e)});

/* ---------- redeem ---------- */
let RQ=null;
function gate(desc,okLabel,next){ // a sum grade-2 kids can't do yet keeps parent actions for parents
  RQ={a:12+(Math.random()*8|0),b:3+(Math.random()*7|0),next};
  modal(`<h2>請爸爸媽媽確認</h2><p>${desc}</p><p>請爸爸或媽媽回答：</p><div class="big">${RQ.a} × ${RQ.b} = ?</div>
    <p><input id="rIn" inputmode="numeric" autocomplete="off" aria-label="家長確認答案"></p><p id="rMsg" style="color:var(--red);min-height:1.5em"></p>
    <div class="btns"><button class="red" data-act="rOk">${okLabel}</button><button data-act="close">取消</button></div>`);
}
function gateOk(){if(+$('#rIn').value!==RQ.a*RQ.b){$('#rMsg').textContent='答案不對喔，請爸爸媽媽再算一次。';return}RQ.next()}
function parentPanel(msg='',vmsg=''){
  const used=DAILY-triesLeft();
  modal(`<h2>家長模式</h2><h3 style="margin:0">每日挑戰</h3><p>今天已經挑戰 <b>${used}</b> / ${DAILY} 次，還剩 <b>${DAILY-used}</b> 次。</p>
    ${msg?`<p class="rare" style="color:var(--blue)">${msg}</p>`:''}
    <div class="btns" style="margin-top:4px"><button data-act="pReset" ${used?'':'disabled'}>重置今日挑戰次數</button></div>
    ${verifyList(vmsg)}
    <h3 style="margin:18px 0 0">清除紀錄</h3><p class="vdone">把三個遊戲的扭蛋、過關星星、兌換券、常錯題目和今日次數全部清空，重新開始。</p>
    <div class="btns" style="margin-top:4px"><button data-act="pWipe">清除三個遊戲的所有紀錄</button></div>
    <div class="btns"><button data-act="close">關閉</button></div>`);
}
function wipeAsk(){modal(`<h2>確定要清除嗎？</h2><p>三個遊戲的扭蛋、過關星星、兌換券、常錯題目和今日次數都會清空，<b>無法復原</b>。</p><div class="btns"><button class="red" data-act="pWipeOk">確定清除</button><button data-act="pBack">取消</button></div>`)}
function wipe(){const m=S.mute,mu=S.music;[WKEY,...VKEYS].forEach(k=>localStorage.removeItem(k));S=blank();S.mute=m;S.music=mu;save();renderHome();parentPanel('三個遊戲的紀錄都清除了，可以重新開始！')}
function parentReset(){S.daily={d:today(),n:0};save();renderHome();parentPanel(`已重置！今天又可以挑戰 ${DAILY} 次。`)}
const pending=()=>S.vouchers.filter(v=>!v.done);
const fmtT=t=>{if(!t)return '較早之前';const d=new Date(t);return `${d.getMonth()+1}/${d.getDate()} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`};
const vno=v=>'#'+String(v.n).padStart(3,'0');
function redeem(){ // kids redeem by themselves; a parent writes the voucher off when handing over the real capsule
  if(avail()<5)return;
  modal(`<h2>要兌換嗎？</h2><p>用 5 顆扭蛋換一張<b>兌換券</b>，拿給爸爸媽媽，就能領一顆真的扭蛋！</p><p>收藏冊裡的扭蛋不會不見。</p><div class="btns"><button class="red" data-act="rGo">兌換！</button><button data-act="close">再想想</button></div>`);
}
function verifyList(msg=''){
  const pv=pending(),done=S.vouchers.filter(v=>v.done).slice(-5).reverse();
  return `<h3 style="margin:18px 0 0">兌換券核銷</h3>${msg?`<p class="rare" style="color:var(--blue)">${msg}</p>`:''}
    ${pv.length?`<p class="vdone">給孩子真的扭蛋之後，按「已給扭蛋」核銷，同一張券就不能再用。</p><div class="vlist">${pv.map(v=>`<div class="ticket"><span>兌換券 ${vno(v)}<small>${fmtT(v.t)} 兌換</small></span><button class="red" data-act="vDone" data-n="${v.n}">已給扭蛋</button></div>`).join('')}</div>`:'<p class="vdone">目前沒有等待核銷的兌換券。</p>'}
    ${done.length?`<p class="vdone"><b>最近核銷：</b><br>${done.map(v=>`${vno(v)}・${fmtT(v.t)} 兌換・${fmtT(v.dt)} 核銷`).join('<br>')}</p>`:''}`;
}
function voucherDone(n){const v=S.vouchers.find(x=>x.n===n&&!x.done);if(!v)return;v.done=true;v.dt=Date.now();save();renderHome();parentPanel('',`兌換券 ${vno(v)} 已核銷！`)}
function redeemOk(){
  if(avail()<5)return;
  const v={n:S.vouchers.reduce((m,x)=>Math.max(m,x.n),0)+1,t:Date.now(),done:false,dt:0};
  S.spent+=5;S.vouchers.push(v);S.redeems=S.vouchers.length;save();renderHome();sfx.win();
  modal(`<div class="big">兌換成功！</div><div class="prize">${catSvg}</div><div class="ticket" style="justify-content:center"><span>兌換券 ${vno(v)}<small>${fmtT(v.t)} 兌換</small></span></div><p>拿給爸爸媽媽看，領一顆真的扭蛋吧！</p><p>收藏冊裡的扭蛋都還在，繼續收集下一個 5 顆吧！</p><div class="btns"><button class="red" data-act="close">好！</button></div>`);
}

/* ---------- events ---------- */
$('#rules').innerHTML=[
  ...LV.map((L,i)=>`${L.name}「${L.label}」：${L.desc}。${L.mode==='spell'?'時間依單字長短給 29～53 秒':`每題 ${L.t()} 秒`}，答對 ${L.need} 題進小遊戲。`),
  ...(CO.notes||[]),
  `每天可以挑戰 ${DAILY} 次：答完題目進入小遊戲才算一次，看單字卡不算。次數、扭蛋和兌換券是九九乘法、FET、CET 三個遊戲共用的。`,
  '孩子集滿 5 顆可以自己換一張兌換券；爸爸媽媽給了真的扭蛋後，在家長模式按「已給扭蛋」核銷，同一張券不能重複領。',
  '第 2、3 級的喇叭會唸單字；點一下英文說明，會唸出整句說明。','中文意思只放在單字卡裡，答題時不會出現。','答錯或超時會顯示並唸出正確答案，這個字稍後會再出現。',
  '小遊戲 20 秒：紅扭蛋 +1、金扭蛋 +3、黑扭蛋 −3，到 25 分就過關。',
  '越難的等級越容易抽到稀有扭蛋：超級稀有的機率是第 1 級 5%、第 2 級 8%、第 3 級 12%；稀有是 25%、30%、38%。',
  '單字由平板或電腦內建的語音唸出，右下角可以分別關掉「音樂」和「聲音」。',
  '進度記在這台裝置的瀏覽器裡。'].map(t=>`<li>${t}</li>`).join('');
$('#pad').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;if(b.dataset.c)choose(+b.dataset.c);else if(b.dataset.t)tile(b.dataset.t)});
document.addEventListener('click',e=>{const b=e.target.closest('[data-say]');if(b)say(b.dataset.say)});
$('#stages').addEventListener('click',e=>{const s=e.target.closest('[data-study]');if(s)return openCards(s.dataset.study);const b=e.target.closest('button.lv');if(b&&!b.disabled)startQuiz(b.dataset.k,+b.dataset.l)});
$('#cGo').addEventListener('click',e=>{const b=e.target.closest('button.lv');if(b&&!b.disabled)startQuiz(b.dataset.k,+b.dataset.l)});
$('#cBack').onclick=()=>{hush();renderHome();show('home')};
$('#cards').addEventListener('click',e=>{const h=e.target.closest('[data-hide]');if(h){$('#cList').className='cards '+h.dataset.hide;document.querySelectorAll('.peek').forEach(p=>p.classList.remove('peek'));return}
  if(e.target.matches('.wc .z,.wc .w b'))e.target.classList.toggle('peek')});
['cat','chick','bunny'].forEach((k,i)=>$('#ch'+i).innerHTML=face(k));
$('#qBack').onclick=()=>{stopQuiz();renderHome();show('home')};
$('#gBack').onclick=()=>{stopGame();renderHome();show('home')};
$('#kBack').onclick=()=>{renderHome();show('home')};
$('#bBook').onclick=()=>{renderBook();show('bookPage')};
$('#bRedeem').onclick=redeem;
$('#reveal').onclick=()=>{if(RV?.open)finishReveal()};
$('#bParent').onclick=()=>gate('進入家長模式，可以重置今天的挑戰次數、核銷兌換券、清除紀錄。','進入',()=>parentPanel());
$('#vouch').addEventListener('click',e=>{if(e.target.closest('#bVerify'))gate('給孩子真的扭蛋之後，在這裡核銷兌換券。','進入',()=>parentPanel())});
$('#bMute').onclick=()=>{S.mute=!S.mute;save();renderHome();syncMusic()};
$('#bMusic').onclick=()=>{S.music=!S.music;save();renderHome();syncMusic()};
$('#mbox').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const a=b.dataset.act;
  if(a==='close')closeModal();
  if(a==='home'){closeModal();stopGame();renderHome();show('home')}
  if(a==='again'){closeModal();stopGame();startQuiz(b.dataset.k,+b.dataset.l)}
  if(a==='rOk')gateOk();
  if(a==='pReset')parentReset();
  if(a==='pWipe')wipeAsk();
  if(a==='pWipeOk')wipe();
  if(a==='pBack')parentPanel();
  if(a==='rGo')redeemOk();
  if(a==='vDone')voucherDone(+b.dataset.n)});
$('#mbox').addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='rIn')gateOk()});
addEventListener('keydown',e=>{
  if(RV){if(RV.open&&(e.key==='Enter'||e.key===' '||e.key==='Escape')){e.preventDefault();finishReveal()}return}
  if(!$('#modal').classList.contains('hidden')){if(e.key==='Escape'&&!G)closeModal();return}
  if(Q&&!$('#quiz').classList.contains('hidden')){
    if(!e.metaKey&&!e.ctrlKey&&!e.altKey&&typeKey(e.key))e.preventDefault()}
  if(G){if(e.key==='ArrowLeft')G.keys.l=1;else if(e.key==='ArrowRight')G.keys.r=1;else return;e.preventDefault()}
});
addEventListener('keyup',e=>{if(G){if(e.key==='ArrowLeft'){G.keys.l=0;G.target=G.x}if(e.key==='ArrowRight'){G.keys.r=0;G.target=G.x}}});

/* ---------- boot ---------- */
// another tab, or a page restored by the back button, may hold an old copy of the shared wallet
function resync(){S=loadLocal();renderHome();if(!$('#bookPage').classList.contains('hidden'))renderBook()}
addEventListener('storage',e=>{if(e.key===null||e.key===WKEY)resync()});
addEventListener('pageshow',e=>{if(e.persisted)resync()});
S=loadLocal();renderHome();
}
