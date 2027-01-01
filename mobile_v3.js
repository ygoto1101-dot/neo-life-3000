/* NEO LIFE 3000 — mobile-first presentation, course atlas and explorable interiors.
   All photography was reviewed as visual reference only; no third-party photos are embedded. */
'use strict';
(function(){
const overlay=document.getElementById('courseOverlay');
const focusSegments=[
 {n:'01',name:'誕生〜入学前',range:[0,13],description:'出生犯罪係数は物語だけに影響'},
 {n:'02',name:'小学校',range:[14,27],description:'人生の思い出と初めての事件'},
 {n:'03',name:'中学校',range:[28,41],description:'技術・探究 / 文化・芸術',course:'school'},
 {n:'04',name:'高校',range:[42,53],description:'進学研究 / 実践活動',course:'high'},
 {n:'05',name:'18歳・人生の岐路',range:[54,63],description:'大学 / 予備校 / 専門 / 就職 / ギャンブラー',course:'path'},
 {n:'06',name:'社会人',range:[64,93],description:'中央AI区 / 境界区 / 宇宙辺境',course:'career'},
 {n:'07',name:'第二の人生',range:[94,104],description:'年金・資産運用・最後の大勝負'}
];
function courseAtlas(){const p=app.players[app.active];const current=p.pos;
 const progress=Math.min(100,Math.round(current/MAXPOS*100));
 overlay.innerHTML=`<div class="course-dim"></div><section class="course-sheet" role="dialog" aria-modal="true" aria-label="人生のコース"><div class="sheet-handle"></div><header class="sheet-top"><div><small>運命の道筋 / LIFE MAP</small><h2>あなたの人生コース</h2></div><button id="closeCourse" aria-label="閉じる">×</button></header><div class="sheet-summary"><img src="assets/face${app.active+1}.png" alt=""/><div><strong>${escapeHTML(p.name)}</strong><span>${stageAt(p.pos).age}歳　/　${p.pos}マス目</span></div><b>${progress}%</b></div><div class="course-rail"><div style="width:${progress}%"></div></div><div class="course-list">${focusSegments.map((s,i)=>{
 const [a,b]=s.range,done=current>b,active=current>=a&&current<=b,chosen=s.course==='path'?p.path:p.courses?.[s.course];
 return `<article class="course-step ${active?'playing':done?'complete':''}"><div class="step-index">${done?'✓':s.n}</div><div><div class="step-age">${a}〜${b}マス</div><h3>${s.name}</h3><p>${chosen?'選択済：'+escapeHTML(chosen):s.description}</p></div>${active?'<span class="playing-badge">現在地</span>':''}</article>`}).join('')}</div><p class="course-note">◆ ストップマスは出目が余っても必ず停止。◆ 犯罪係数は選択肢・収入・カジノ確率を変えません。◆ 約40分は2人交代プレイの目安です。</p><button class="sheet-done" id="closeCourseBottom">街に戻る</button></section>`;
 overlay.classList.remove('hidden');
 const close=()=>overlay.classList.add('hidden');
 overlay.querySelector('#closeCourse').onclick=close;overlay.querySelector('#closeCourseBottom').onclick=close;overlay.querySelector('.course-dim').onclick=close;
}
document.getElementById('mapToggle').onclick=courseAtlas;

const INTERIORS={
 casino:{name:'月面カジノ・東京地下支店',tag:'CASINO / AREA-07',color:'#a0774e'},
 market:{name:'境界区・地下ラウンジ',tag:'GHOST NETWORK / LOUNGE',color:'#7c4545'},
 court:{name:'中央AI管理局・受付',tag:'CENTRAL AI / BUREAU',color:'#526d76'},
 store:{name:'24時間商店・第7区店',tag:'LATE NIGHT SHOP / 24H',color:'#566e5a'}
};
function buildRoom(type){
 const b=new Builder(),base=INTERIORS[type],isCasino=type==='casino',isMarket=type==='market',isCourt=type==='court';
 const floor=isCasino?'#202127':isMarket?'#272020':isCourt?'#4e5657':'#6a665e';
 const wall=isCasino?'#23242b':isMarket?'#282321':isCourt?'#6c7777':'#797d73';
 b.box(0,-.18,0,18,.28,18,floor);b.box(0,2.24,-9,18,4.6,.45,wall);b.box(-9,2.24,0,.45,4.6,18,wall);b.box(9,2.24,0,.45,4.6,18,wall);b.box(0,4.55,0,18,.24,18,isCasino?'#1b1b25':'#454e4b');
 // Floor tessellation and stained wall skirting.
 for(let i=-8;i<=8;i+=1.5){b.box(i,-.014,0,.02,.01,17,isCasino?'#554b43':'#504f49');b.box(0,-.013,i,17,.01,.02,isCasino?'#554b43':'#504f49')}
 for(let i=-7;i<=7;i+=3.4){b.box(i,4.34,-.5,2.1,.1,.7,isCasino?'#b9a57a':isMarket?'#a77a5b':'#dce0ce');b.box(-8.6,.9,i,.22,1.7,.2,'#3c4644');}
 // Character-height relative objects, not giant abstract blocks.
 const counter=(x,z,w,c)=>{b.box(x,.83,z,w,1.62,1.1,c);b.box(x,1.67,z,w+.23,.12,1.36,'#87817a')};
 const stool=(x,z)=>{b.box(x,.52,z,.64,.10,.64,'#5c5350');b.box(x,.26,z,.14,.48,.13,'#55565c')};
 if(isCasino){
   b.box(0,.65,-3.5,7.8,1.22,3,'#251c22');b.box(0,1.30,-3.5,7.9,.16,3.1,'#236056');
   for(let q=-3;q<=3;q+=1.1)b.box(q,1.39,-4.55,.55,.018,.24,'#d9ccb3');
   b.disc(-2,1.41,-3.1,1.18,'#26212b');b.disc(-2,1.45,-3.1,.90,'#5c2027');b.disc(-2,1.48,-3.1,.67,'#222e31');
   for(let k=0;k<12;k++){let a=k*Math.PI/6;b.box(-2+Math.sin(a)*.79,1.51,-3.1+Math.cos(a)*.79,.20,.06,.21,k%2?'#a9967f':'#962f36')}
   for(let k=0;k<5;k++){stool(-3.2+k*1.6,-1.6);b.box(6.4,1.6,-6.7+k*2,1.15,2.7,1.0,'#3f3748');b.box(5.78,2.05,-6.7+k*2,.05,1.13,.69,'#928bc5');b.box(5.74,1.17,-6.7+k*2,.06,.32,.56,'#d9a252')}
   b.box(0,3.8,-8.4,8,.28,.35,'#a2884f');b.box(0,2.9,-8.3,5.7,.13,.2,'#ad8650');
 } else if(isMarket){
   counter(0,-6.6,11,'#3d2b29');b.box(0,2.15,-8.3,8.4,2.3,.33,'#3b3730');
   for(let k=-5;k<=5;k++){b.box(k*.66,2.25,-8,.18,.7,.20,k%3?'#86765d':'#6b7853')}
   for(let k=0;k<6;k++){stool(-5+k*2,-4.35);b.box(-6.8,1.15,4.7-k*1.5,1.5,1.8,1.15,'#3b3032')}
   b.box(0,3.8,-8.2,6,.36,.28,'#a56d5e');b.box(0,1.1,2,3.2,.2,2.2,'#65544a');
 } else if(isCourt){
   counter(0,-5.9,13,'#aab4ae');b.box(0,2.2,-8.6,11,1.7,.25,'#2e4549');
   for(let k=-2;k<=2;k++){b.box(k*2.3,1.92,-5.33,1.4,.95,.08,'#20353b');b.box(k*2.3,1.2,-5.28,.7,.14,.13,'#6e8b91')}
   for(let k=-3;k<=3;k+=2){b.box(k,1.05,2.3,2.2,.12,.8,'#747e7b');b.box(k,.5,2.3,2.2,.82,.10,'#636d68')}
   b.box(6.9,1.65,-3.5,1.2,3.3,.5,'#b0b9b4');
 } else {
   counter(-1.8,-6.6,7,'#96998e');
   for(let row of [-4,-1,2,5]){b.box(3.5,1.1,row,5.1,2.16,.90,'#4b5f58');for(let k=-1;k<=1;k++)for(let j=0;j<3;j++)b.box(1.9+k*1.3,.72+j*.54,row+.48,.72,.24,.32,k%2?'#b69869':'#c3d0a0')}
   b.box(-7.4,1.7,-2,2.1,3.3,.76,'#465a60');for(let k=0;k<4;k++)b.box(-6.97,.7+k*.65,-2,1.1,.10,.55,'#b4bec1');
   b.box(-1.8,2.2,-8.15,8.5,.65,.19,'#dae5ca');
 }
 // Exit door / sensor panel / emergency light common to Japanese interiors.
 b.box(7.9,1.7,7.8,1.24,3.3,.24,'#2a3335');b.box(7.9,3.56,7.8,1.2,.17,.18,'#b6ddaf');b.box(7.18,1.2,7.7,.16,.42,.12,'#c4c8be');
 return uploadMesh(b.toBuffer());
}
function enterInterior(type){
 if(!app.started){toast('まずゲームを開始してください');return}
 if(app.interior)exitInterior();
 const p=app.players[app.active];p._street={x:p.x,z:p.z,yaw:app.camYaw,camMode:app.camMode};
 app.interior=type;p.x=0;p.z=3.1;app.camYaw=0;app.camPitch=.14;app.camMode='first';
 scene.interiorMesh=buildRoom(type);
 document.getElementById('interiorHUD').classList.remove('hidden');
 document.getElementById('interiorTitle').textContent=INTERIORS[type].name;
 caption(INTERIORS[type].name+'。ここにも、誰かの人生がある。');
 document.getElementById('minimap').classList.add('hidden');
 updateHUD();toast('施設に入りました。見回してみましょう');
}
function exitInterior(){
 if(!app.interior)return;
 const p=app.players[app.active];
 const v=p._street||{x:-48,z:-48,yaw:0,camMode:'third'};
 p.x=v.x;p.z=v.z;app.camYaw=v.yaw;app.camMode=v.camMode;delete p._street;
 app.interior=null;document.getElementById('interiorHUD').classList.add('hidden');
 caption('街へ戻った。ルーレットで次の人生を進めよう。');
}
document.getElementById('exitInterior').onclick=exitInterior;
function placesMenu(){if(!app.started){toast('まず人生を開始してください');return}
 const p=app.players[app.active];showModal({kicker:'第7管理区 / 施設案内',title:'どの建物に入りますか？',body:'新宿の雑居ビル、コンビニ、ラウンジ、役所など日本の街の内装を参考にした施設です。室内も歩けます。',note:'施設の内見は無料。街の探索中は年齢が進みません。',buttons:[
 {label:'🎰 地下カジノの中へ',primary:true,run:()=>{closeModal();enterInterior('casino')}},
 {label:'🌃 境界区のラウンジへ',run:()=>{closeModal();enterInterior('market')}},
 {label:'👁 中央AI管理局の中へ',run:()=>{closeModal();enterInterior('court')}},
 {label:'🏪 24時間商店の中へ',run:()=>{closeModal();enterInterior('store')}},
 {label:'街に戻る',run:closeModal}]});
}
document.getElementById('moveCasinoBtn').onclick=placesMenu;
// First inspect a physical building, then use its interior-specific interactions.
function interactInRoom(){if(app.interior==='casino')casinoModal();else if(app.interior==='market')undergroundEvent();else if(app.interior==='court')aiCourtEvent();else if(app.interior==='store')showModal({kicker:'24時間商店',title:'深夜の買い物',body:'冷蔵庫には栄養ドリンク、棚には宇宙食。店員はAIだが、支払いは今も必要だ。',buttons:[{label:'食材を購入（5万CR）',run:()=>{expense(app.players[app.active],5);closeModal();updateHUD();save();toast('食材を購入した')}},{label:'店を出る',primary:true,run:closeModal}]});}
function roomInteract(){if(app.interior)interactInRoom();else {const a=nearestArea(app.players[app.active]);if(a)enterInterior(a.name);else placesMenu();}}
document.getElementById('mobileInteractBtn').onclick=roomInteract;
document.getElementById('interactBtn').onclick=roomInteract;
// Hook existing keyboard interactions carefully: replace only the desired keys.
document.addEventListener('keydown',e=>{if(e.code==='KeyR'&&app.started&&!app.modalOpen){e.preventDefault();placesMenu()}if(e.code==='KeyM'&&!app.modalOpen)courseAtlas();},true);
const spinOriginal=spin;
spin=function(){if(app.interior)exitInterior();spinOriginal()};
document.getElementById('spinBtn').onclick=spin;
document.getElementById('spinWheelArea').onclick=spin;
// Real elapsed timer, shown without imposing a deadline.
let begin=0;
const badge=document.getElementById('elapsedBadge');
const originalStart=document.getElementById('startBtn').onclick;
document.getElementById('startBtn').onclick=(e)=>{begin=performance.now();originalStart(e)};
setInterval(()=>{if(!app.started)return;const m=Math.floor((performance.now()-begin)/60000);badge.textContent='プレイ '+m+'分 ／ 目安40分';},30000);
window.NeoLifeDebug={get board(){return {max:MAXPOS,stops:STOP_POS,days:PAYDAYS,segments:focusSegments,players:app.players}},openMap:courseAtlas,enter:enterInterior,leave:exitInterior};
})();
