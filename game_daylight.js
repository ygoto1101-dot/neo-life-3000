/* NEO LIFE 3000 — single-player-device, two-person open-world prototype.
   Vanilla WebGL / no external libraries, paid APIs, or online accounts. */
'use strict';
const $ = s => document.querySelector(s);
const clamp = (v,a,b)=>Math.max(a,Math.min(b,v));
const rand=(a,b)=>Math.floor(a+Math.random()*(b-a+1));
const choice=a=>a[Math.floor(Math.random()*a.length)];
const money=n=>Math.round(n).toLocaleString('ja-JP');
const escapeHTML=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const JOBS=[
 ['ブラックホール清掃員',74,'吸い込まれたら最後の高危険職'],['銀河系大統領',92,'数百の惑星の統治を担う'],['タイムトラベル警察官',71,'時間犯罪を取り締まる'],
 ['AI心理カウンセラー',61,'悩むAIの心を治す'],['火星不動産王',87,'火星の不動産で一攫千金'],['惑星爆破解体士',82,'星を安全に解体する'],
 ['宇宙海賊',79,'宇宙航路の無法者'],['記憶販売商人',68,'他人の記憶を売買'],['恐竜復活ブリーダー',63,'絶滅種を育てる'],
 ['月面カジノオーナー',85,'月でカジノ経営'],['異星人通訳士',62,'異星文明の交渉役'],['人間クローン製造技師',75,'クローン技術の専門職'],
 ['太陽エネルギー採掘士',80,'太陽から燃料を採掘'],['夢世界建築家',66,'夢の中に街を建設'],['銀河系YouTuber',69,'銀河へ動画を配信'],
 ['人工惑星デザイナー',83,'惑星まるごと設計する'],['ロボット格闘技選手',74,'強化ボディで闘う'],['地球観光ガイド',52,'古い地球の名所を案内'],
 ['時空トンネル運転士',72,'時空を結ぶ路線の運転士'],['感情売買トレーダー',81,'感情を株式のように取引'],['重力コントロール技師',77,'都市の重力を調整'],
 ['宇宙刑務所長',73,'銀河最悪の犯罪者を監督'],['未来予知ビジネスマン',88,'未来の予測を商いにする'],['宇宙アイドル',67,'銀河を巡る人気者'],
 ['遺伝子改造美容師',64,'遺伝子単位で美容施術'],['エイリアン料理人',60,'未知の食材の調理'],['宇宙軍最高司令官',91,'銀河防衛軍を率いる'],
 ['不老不死研究者',76,'永遠の命を研究'],['並行世界の自分ハンター',84,'並行宇宙の自分を追跡'],['宇宙規模の詐欺師',78,'銀河を騒がせる詐欺の達人']
];
const LIFE_PATHS=['大学進学','予備校','専門学校','就職','ギャンブラー'];
const defaultPlayer=(i)=>({name:'プレイヤー'+(i+1),crime:rand(0,300),cash:500,debt:0,stocks:0,house:0,insured:false,married:false,children:0,retired:false,wanted:0,pos:0,x:-48+i*2.2,z:-48,path:null,job:null,courses:{},trophies:[],log:'出生審査完了',finished:false,turns:0});
const app={players:[defaultPlayer(0),defaultPlayer(1)],active:0,started:false,busy:false,spinning:false,spinAngle:0,autoMove:null,modalOpen:false,camMode:'third',camYaw:3.14159265,camPitch:.08,camDist:9,move:{forward:false,backward:false,left:false,right:false},joystick:{x:0,y:0},clock:0,location:'第7都市・境界区',sceneText:'あなたの人生は、出生時に裁定された。',wheelStop:0,stockPrice:20,turn:0,lastCrossing:'',pendingMarriage:false};
let gl=null,scene=null,worldCanvas=$('#world'),toastTimer;
const MAXPOS=104; // 約40分（2人交代）の想定。正確な所要時間は操作速度で変わる。
const STOP_POS=[14,28,42,54,64,70,76,86,94,104];
const PAYDAYS=[60,65,70,75,80,85,90,95,100];
const SUPPLY=()=>({cash:0,debt:0,stocks:0,house:0,insured:false,married:false,children:0,retired:false,turns:0});
const netWorth=p=>Math.round(p.cash+p.stocks*app.stockPrice+p.house-(p.debt*1.25));
function expense(p,amount){const pay=Math.max(0,amount);const gap=Math.max(0,pay-p.cash);p.cash=Math.max(0,p.cash-pay);p.debt+=gap;return gap;}
function salaryOf(p){if(p.retired)return 25; if(p.job==='専業ギャンブラー')return 35; return JOBS.find(j=>j[0]===p.job)?.[1]||35;}
function marketTick(){const v=[.84,.91,.97,1,1.03,1.09,1.17];app.stockPrice=Math.max(5,Math.min(90,Math.round(app.stockPrice*choice(v)*10)/10));}

function stageAt(pos){
 if(pos<=5)return {name:'赤ちゃん',age:Math.floor(pos*.8),key:'baby'};
 if(pos<=13)return {name:'入学前',age:4+Math.floor((pos-6)*2/7),key:'preschool'};
 if(pos<=27)return {name:'小学校',age:6+Math.floor((pos-14)*6/13),key:'elementary'};
 if(pos<=41)return {name:'中学校',age:13+Math.floor((pos-28)*2/13),key:'middle'};
 if(pos<=53)return {name:'高校',age:16+Math.floor((pos-42)*2/11),key:'high'};
 if(pos<=63)return {name:'進路選択',age:18+Math.floor((pos-54)*4/9),key:'path'};
 if(pos<=93)return {name:'社会人',age:23+Math.floor((pos-64)*42/29),key:'career'};
 return {name:'第二の人生',age:66+Math.floor((pos-94)*24/10),key:'late'};
}
function caption(str){app.sceneText=str;$('#sceneCaption').textContent=str;}
function toast(str){const el=$('#toast');el.textContent=str;el.classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('visible'),2600);}
function save(){try{localStorage.setItem('NEO_LIFE_3000_V3_SAVE',JSON.stringify({players:app.players,active:app.active,stockPrice:app.stockPrice,turn:app.turn}))}catch(e){}}
function load(){try{const d=JSON.parse(localStorage.getItem('NEO_LIFE_3000_V3_SAVE'));if(d?.players?.length===2){app.players=d.players.map((p,i)=>({...SUPPLY(),...p,x:p.x??(-48+i*2),z:p.z??-48}));app.active=d.active||0;app.stockPrice=d.stockPrice||20;app.turn=d.turn||0;return true}}catch(e){}return false}
function updateHUD(){app.players.forEach((p,i)=>{const card=$('#player'+i),s=stageAt(p.pos);card.classList.toggle('current',i===app.active);card.querySelector('.crime').textContent=p.crime;card.querySelector('.cash').textContent=money(p.cash);card.querySelector('.wanted').textContent=p.wanted;card.querySelector('.age').textContent=s.age+'歳';card.querySelector('.player-status').textContent=i===app.active?'● ACTIVE':'○ STANDBY';});
 const p=app.players[app.active],s=stageAt(p.pos);$('#stageName').textContent=s.name+' / '+s.age+'歳';$('#lifeProgressLabel').textContent=p.pos+' / '+MAXPOS;$('#lifeProgress').style.width=(p.pos/MAXPOS*100)+'%';$('#ageLabel').textContent=s.age+'歳 / '+s.name;$('#routeLabel').textContent=p.job?'職業：'+p.job:(p.path?'進路：'+p.path:'進路：未定');const lane=$('#courseNow');if(lane)lane.textContent=p.courses?.career||p.path||p.courses?.school||'人生のはじまり';$('#log').textContent=p.log;$('#spinBtn').disabled=app.busy||p.finished;$('#spinBtn').textContent=app.spinning?'◉ 回転中…':'◈ ルーレットを回す';
 const v=$('#assetsValue');if(v)v.textContent=money(netWorth(p));const debt=$('#debtValue');if(debt)debt.textContent=money(p.debt);const turn=$('#turnNumber');if(turn)turn.textContent=String(app.turn+1);}
function showModal({kicker='AI SYSTEM / NOTICE',title,body='',note='',buttons=[]}){
 app.modalOpen=true;app.busy=true;updateHUD();const btnHtml=buttons.map((b,i)=>`<button class="${b.primary?'primary':''}" data-action="${i}">${escapeHTML(b.label)}</button>`).join('');
 $('#modalContent').innerHTML=`<div class="modal-kicker">${escapeHTML(kicker)}</div><h2 class="modal-title">${escapeHTML(title)}</h2><div class="modal-body">${escapeHTML(body)}</div>${note?'<div class="modal-note">'+escapeHTML(note)+'</div>':''}<div class="modal-buttons">${btnHtml}</div>`;
 $('#modal').classList.remove('hidden');window.__modalActions=buttons.map(b=>b.run||closeModal);
 $('#modalContent').onclick=(e)=>{let target=e.target.closest('[data-action]');if(!target)return;let fn=window.__modalActions?.[+target.dataset.action];if(fn)fn();};
}
function closeModal(){app.modalOpen=false;$('#modal').classList.add('hidden');app.busy=false;updateHUD();save();}
function lifeFlavor(p){if(p.crime<100)return 'AI統治局はあなたを「模範市民」と分類している。';if(p.crime<200)return '監視ドローンが遠くからあなたを観察している。';return '裏路地の人々が、なぜかあなたに親近感を抱く。';}
const COURSE_OPTIONS={
 school:{title:'中学校 ― 得意なことを選ぶ',kicker:'COURSE 01 / JUNIOR HIGH',list:[['技術・探究コース','研究所・科学館・AIコンテストへ。','🧪'],['文化・芸術コース','動画制作・演劇・創作活動へ。','🎭']]},
 high:{title:'高校 ― どんな青春を送る？',kicker:'COURSE 02 / HIGH SCHOOL',list:[['進学研究コース','AI学院と最先端の技術を学ぶ。','🎓'],['実践活動コース','都市で働き、社会と接する。','🛠']]},
 career:{title:'社会人 ― どの世界を歩く？',kicker:'COURSE 03 / SOCIETY',list:[['AI中央区コース','政府・大企業の未来都市で暮らす。','🏙'],['境界区コース','人情と裏市場が交差する街を生きる。','🌃'],['宇宙辺境コース','惑星を巡り、自由な人生を選ぶ。','🚀']]}
};
function courseModal(p,type){const spec=COURSE_OPTIONS[type];p.courses=p.courses||{};showModal({kicker:spec.kicker,title:spec.title,body:'人生の分かれ道です。選択したコースによって、これから起こるイベントと街の物語が変わります。\n\n※コースは固定の有利不利を生まず、収支イベントは共通の確率表から抽選されます。',buttons:spec.list.map(item=>({label:item[2]+' '+item[0]+' ｜ '+item[1],run:()=>{p.courses[type]=item[0];p.log='選んだコース：'+item[0];caption(item[0]+'で人生を進める。');lifeEvent(p,true)}}))});}
function routeModal(p){showModal({kicker:'STOP / AGE 18',title:'高校卒業。進路を選択せよ',body:'AIから届いた未来予測を捨て、自分の人生を選ぶ。大学、予備校、専門学校、就職、ギャンブラー。どの進路を選んでも、30種類の未来職業へ進む可能性がある。',note:'大学：学費150万CR（足りなければ借金）／予備校：70万CR／専門学校：90万CR／就職：学費なし／ギャンブラー：安定給与が低い。出生時の犯罪係数は進路選択に影響しない。',buttons:LIFE_PATHS.map(name=>({label:({'大学進学':'🎓 ','予備校':'📖 ','専門学校':'🛠 ','就職':'💼 ','ギャンブラー':'🎰 '}[name]||'')+name,run:()=>{const costs={'大学進学':150,'予備校':70,'専門学校':90,'就職':0,'ギャンブラー':0};let loan=expense(p,costs[name]);p.path=name;p.log=name+'を選択'+(loan?'／借金+'+loan+'万':'');if(name==='ギャンブラー'){p.job='専業ギャンブラー';caption('その人生を、カジノのテーブルへ賭けた。');lifeEvent(p,true)}else careerModal(p,true);}}))});}
function pickJobCards(count=3){const deck=[...JOBS];for(let i=deck.length-1;i>0;i--){const j=rand(0,i);[deck[i],deck[j]]=[deck[j],deck[i]];}return deck.slice(0,count)}
function careerModal(p,first=false){app.modalOpen=true;app.busy=true;updateHUD();$('#modal').classList.remove('hidden');
 const offers=pickJobCards(3);
 const render=()=>{$('#modalContent').innerHTML=`<div class="modal-kicker">AI LABOR BUREAU / JOB CARDS</div><h2 class="modal-title">${first?'職業カードを3枚引いた':'転職カードを3枚引いた'}</h2><div class="modal-body">3枚の中から1つ選択。職業カードは全30種類。職業の給料は「給料日」を通過したときのみ支払われます。</div><div class="job-list" id="jobsFound"></div><div class="smallprint">進路と犯罪係数はカードの当選率に影響しません。</div><div class="modal-buttons"><button id="jobPass">${first?'フリーターになる':'転職しない'}</button></div>`;
 const list=$('#jobsFound');offers.forEach((j,i)=>{const btn=document.createElement('button');btn.className='jobitem';btn.innerHTML=`<b>給料${j[1]}万</b><strong>JOB CARD ${i+1}<br>${escapeHTML(j[0])}</strong><small>${escapeHTML(j[2])}</small>`;btn.onclick=()=>{p.job=j[0];p.retired=false;p.log=j[0]+'に就職した！';caption('新しい職業：'+p.job);toast('職業カード獲得：'+p.job);if(first){closeModal();lifeEvent(p,true)}else{closeModal();updateHUD()}};list.appendChild(btn)});
 $('#jobPass').onclick=()=>{if(first){p.job='フリーター';closeModal();lifeEvent(p,true)}else closeModal()};};render();}
function paydaysBetween(p,from,to){let paid=0;for(let k=from+1;k<=to;k++){if(PAYDAYS.includes(k)){const n=salaryOf(p);p.cash+=n;paid+=n;}}app.lastCrossing=paid?`給料日を通過：+${money(paid)}万CR`:'給料日の通過なし';return paid;}
function houseModal(p){showModal({kicker:'STOP / REAL ESTATE',title:'マイホームを購入しますか？',body:'AIが住民の居住地まで設計する3000年。しかし、地下に自分の家を持つことは今も夢のひとつ。',note:'購入額 250万CR／決算時の評価額 290万CR。所持金が足りない場合は借金で購入。住宅を買わなくても勝利できる。',buttons:[{label:'🏠 購入する（250万CR）',primary:true,run:()=>{const loan=expense(p,250);p.house=290;p.log='住宅購入'+(loan?' 借金+'+loan+'万CR':'');lifeEvent(p,true)}},{label:'今回は買わない',run:()=>lifeEvent(p,true)}]});}
function marriageModal(p){showModal({kicker:'STOP / FAMILY',title:'人生の転機 — 結婚ルーレット',body:'AIは二人の相性を99.7%と判定した。しかし最後に決めるのは運命のルーレット。偶数なら結婚、奇数なら独身の道を進む。',note:'どちらの結果も失敗ではありません。家族イベントによる報酬・支出の期待値が一方に偏らないように設計します。',buttons:[{label:'💍 結婚ルーレットを回す',primary:true,run:()=>{const n=rand(1,8);p.married=n%2===0;p.log='結婚判定 '+n+'：'+(p.married?'結婚':'独身');showModal({kicker:'LIFE TURN / '+n,title:p.married?'結婚が決まった！':'独身の人生を選んだ',body:p.married?'人間同士の式に、宇宙人の来賓とAIの司会者まで参列した。':'AIの推奨とは違う道を選び、自由な生活を続ける。',note:p.married?'祝儀と式の費用は相殺。資産上の有利不利はなし。':'今後の人生で、別の人間関係に出会う可能性もある。',buttons:[{label:'人生を続ける',primary:true,run:()=>lifeEvent(p,true)}]});}}]});}
function retirementModal(p){p.retired=true;showModal({kicker:'STOP / RETIREMENT',title:'定年、そして第二の人生へ',body:'AIに管理された労働人生が終わった。年金を受け取りながら、最後の冒険へ。',note:'これ以降、給料日は年金25万CRとして処理されます。株・カジノ・所有する家の価値は継続します。',buttons:[{label:'老後の人生を始める',primary:true,run:()=>lifeEvent(p,true)}]});}
function financeModal(message=''){if(!app.started)return;const p=app.players[app.active];const afford=Math.min(100,p.cash);showModal({kicker:'PERSONAL LEDGER / FINANCE',title:'資産と借金を管理する',body:`現金：${money(p.cash)}万CR
株券：${p.stocks}株（1株 ${app.stockPrice}万CR）
マイホーム：${p.house?money(p.house)+'万CR':'なし'}
借金：${money(p.debt)}万CR（決算時1.25倍）
保険：${p.insured?'加入済み':'未加入'}

現在の推定純資産：${money(netWorth(p))}万CR`,note:message||'株価は各ターンで変動します。犯罪係数で株価や金融条件は変化しません。',buttons:[{label:'株を1株買う',run:()=>{if(p.cash<app.stockPrice)return financeModal('現金が不足しています。');p.cash-=app.stockPrice;p.stocks++;financeModal('1株購入しました。')}},{label:'株を1株売る',run:()=>{if(!p.stocks)return financeModal('保有株がありません。');p.stocks--;p.cash+=app.stockPrice;financeModal('1株売却しました。')}},{label:'借金を50万CR返す',run:()=>{const v=Math.min(50,p.cash,p.debt);p.cash-=v;p.debt-=v;financeModal(v?`${v}万CRを返済しました。`:'返済可能な借金、または現金がありません。')}},{label:'生命保険（30万CR）',run:()=>{if(p.insured)return financeModal('すでに加入しています。');const loan=expense(p,30);p.insured=true;financeModal('加入しました。' +(loan?' 保険料の一部を借金で補いました。':''))}},{label:'閉じる',primary:true,run:closeModal}]});}

const EVENTS={
 baby:[['出生AIが「笑顔の確率」を計測。なぜかスポンサー契約が成立。',28],['時空型ゆりかごの修理で家計が大変だ。',-25],['遠い星の親戚から謎の誕生祝いが届く。',38],['育児アンドロイドを破壊。修理代が請求された。',-30],['赤ちゃん人気コンテストで特別賞を受賞！',32],['宇宙紙おむつが欠品し割高になった。',-28]],
 preschool:[['保育AIの発明大会で入賞した。',35],['ワープおもちゃが暴走し弁償することに。',-26],['街の配達ドローンを助けて感謝された。',32],['宇宙動物園で子ども用の宇宙服をなくす。',-30],['お絵描きがNFT展示され報奨金が出た。',36],['幼稚園の演奏会で機材修理の寄付をした。',-22]],
 elementary:[['給食配達AIのバグを発見して表彰された。',38],['月面遠足で希少鉱石を拾った。',52],['超重力ランドセルが故障し修理代発生。',-42],['異星人の友達の誕生日会へ。交通費がかかった。',-35],['学校の自由研究で夢を解析する装置を作った。',45],['体育祭でホバーボードを壊した。',-38],['転校生のロボットと宇宙ゲーム大会で準優勝。',30],['ネットで買った流行のAR文具が模造品だった。',-25]],
 middle:[['部活のAI大会で優勝。奨励金を獲得！',44],['短編映像が街のホログラム広告に採用された。',40],['時空遠足で弁当をなくしてしまった。',-27],['全自動制服洗濯機が故障してしまった。',-36],['友人のロボット修理を手伝い謝礼をもらう。',30],['VR部活動の機材を壊してしまった。',-32],['学校の壁画を描いて表彰された。',38],['文化祭の屋台で赤字が出た。',-28]],
 high:[['宇宙進路博で奨学金が当選した。',52],['AIの予測問題集が売れ、著作料が入る。',42],['友達と作ったアプリが学校で話題になる。',38],['中古の反重力バイクが大故障した。',-46],['海外惑星へ修学旅行。予想外の追加費用が発生。',-38],['文化祭の立体投影装置が故障した。',-32],['星間ディベート大会で入賞した。',36],['試験会場を間違え、移動費が高額に。',-25]],
 path:[['新生活の家具をAIオークションで安く買えた。',30],['未来都市の共同研究で副賞が出た。',46],['新居の保証金が突然値上がりした。',-42],['サブスクリプションを解約し忘れた。',-28],['自作の宇宙レシピが話題になり収益化した。',35],['研究用ワープデバイスが破損した。',-35],['先輩から中古のホバーバイクを譲り受けた。',32],['火星への引っ越しで追加費用が発生した。',-39]],
 career:[['街の複合施設がオープンし、臨時ボーナスを獲得。',78],['太陽嵐で家電が壊れ、修理費が発生。',-70],['知人の事業が成功し出資金が戻る。',92],['古いスマート住宅の設備を交換した。',-83],['AI監査の誤請求が発覚し還付金が入る。',65],['星間旅行が中止になりキャンセル料がかかった。',-64],['銀河万博の入場券が転売で高額に。',77],['物流停止で生活用品が高騰した。',-72],['生産ロボットが副業を手伝い報酬が発生。',69],['父母の記念日を祝う豪華食事会を開く。',-66],['旧式AI端末を修復して販売した。',73],['火星の地価暴落で修繕費用が急増。',-80]],
 late:[['昔集めた懐かしのゲーム機が高額で売れた。',110],['不老装置の検査費が必要になった。',-96],['孫が宇宙研究賞を獲得し謝礼が届く。',98],['老朽化した住宅に大規模な修繕が必要。',-102],['古い地球の切手が文化財と認定される。',88],['銀河一周旅行の追加料金が発生。',-100],['銀河博物館へ資料を寄贈し記念報酬。',100],['長寿AIのメンテナンス費が発生した。',-89]]
};
// コースごとに物語だけが変わる。「金額・当選率」は共通の確率分布。
const COURSE_FLAVOR={
 '技術・探究コース':['学内の量子研究室で', 'AI実験棟で', '小型衛星の発表会で'],
 '文化・芸術コース':['銀河文化祭で', '地下劇場で', 'ライブ配信スタジオで'],
 '進学研究コース':['研究都市のキャンパスで', 'AI予備校で', '宇宙科学フォーラムで'],
 '実践活動コース':['職業訓練センターで', '未来工場で', '職場実習で'],
 'AI中央区コース':['中央政府の高層区画で', 'AI管理オフィスで', '企業本部で'],
 '境界区コース':['雨の裏通りで', '怪しい雑居ビルで', '人情あふれる商店街で'],
 '宇宙辺境コース':['小惑星の港で', '宇宙旅客船で', '火星の旧市街で']
};
function lifeEvent(p,fromRoute=false){const s=stageAt(p.pos);let entry=choice(EVENTS[s.key]||EVENTS.career),delta=entry[1],bonus=0;
 const chosen=s.key==='middle'?p.courses?.school:s.key==='high'?p.courses?.high:(s.key==='career'||s.key==='late')?p.courses?.career:null;
 let prefix=chosen?choice(COURSE_FLAVOR[chosen]||[]):'';
 let text=entry[0];if(prefix)text=prefix+' '+text;
 if((s.key==='career'||s.key==='late')&&p.job&&Math.random()<.25){delta=choice([68,-62,82,-75]);text=`「${p.job}」の仕事中に大きな依頼が届いた。${delta>=0?'成功して臨時収入を得た。':'設備のトラブルで支払いが生じた。'}`;}
 if(delta>0)p.cash+=delta;else expense(p,-delta);
 if(p.insured&&delta<0&&Math.random()<.28){bonus=Math.floor(-delta*.65);p.cash+=bonus;}
 p.log=`${delta>=0?'+':''}${delta}万CR ${bonus?'／保険給付+'+bonus+'万CR':''}`;
 const note=`${app.lastCrossing?app.lastCrossing+'\n':''}イベント：${delta>=0?'+':''}${delta}万CR${bonus?'\n保険給付：+'+bonus+'万CR':''}\n現金：${money(p.cash)}万CR ／ 借金：${money(p.debt)}万CR\n純資産：${money(netWorth(p))}万CR\n\n${lifeFlavor(p)}`;
 app.lastCrossing='';updateHUD();save();showModal({kicker:'人生イベント / '+s.age+'歳',title:text,body:`${s.name}で起きた出来事。`+(chosen?`\n現在のルート：${chosen}`:''),note,buttons:[{label:'次のプレイヤーへ',primary:true,run:()=>{closeModal();nextTurn()}}]});
}
function nextTurn(){app.turn++;marketTick();const alive=app.players.map((p,i)=>!p.finished?i:-1).filter(i=>i>=0);if(!alive.length){endGame();return}app.active=alive.includes(1-app.active)?1-app.active:alive[0];const p=app.players[app.active];caption(p.name+'の番。街を探索するか、ルーレットで人生を進めよう。');toast(p.name+'のターン');updateHUD();save();}
function onLanding(p,rolled){const s=stageAt(p.pos);if(p.pos>=MAXPOS){p.finished=true;const score=netWorth(p);p.log='決算 '+money(score)+'万CR';showModal({kicker:'FINAL AUDIT / LIFE COMPLETE',title:p.name+'の人生が完結',body:`職業：${p.job||'未就職'}\n現金：${money(p.cash)}万CR\n家の評価額：${money(p.house)}万CR\n株券：${p.stocks}株 × ${app.stockPrice}万CR\n借金（利息込み）：−${money(Math.round(p.debt*1.25))}万CR\n──────────────\n最終純資産：${money(score)}万CR`,note:'出生時の犯罪係数は決算に加算されません。全員がゴールすると勝者が確定します。',buttons:[{label:'次へ →',primary:true,run:()=>{closeModal();nextTurn()}}]});return}
 if(p.pos===28&&!p.courses?.school){courseModal(p,'school');return}if(p.pos===42&&!p.courses?.high){courseModal(p,'high');return}if(p.pos===54&&!p.path){routeModal(p);return}if(p.pos===70&&!p.courses?.career){courseModal(p,'career');return}if(p.pos===76&&!p.houseOffered){p.houseOffered=true;houseModal(p);return}if(p.pos===86&&!p.marriageDone){p.marriageDone=true;marriageModal(p);return}if(p.pos===94&&!p.retired){retirementModal(p);return}lifeEvent(p)}
function endGame(){const a=app.players,b=[...a].sort((x,y)=>netWorth(y)-netWorth(x)),winner=netWorth(b[0])===netWorth(b[1])?'引き分け':b[0].name+' の勝利！';showModal({kicker:'NEXUS / FINAL ASSET SETTLEMENT',title:'最終決算 — '+winner,body:a.map(p=>`${p.name}\n職業：${p.job||'職業なし'}\n現金 ${money(p.cash)}万／株 ${money(p.stocks*app.stockPrice)}万／住宅 ${money(p.house)}万／借金 -${money(Math.round(p.debt*1.25))}万\n純資産：${money(netWorth(p))}万CR\n犯罪係数：${p.crime} ・ AI手配：${p.wanted}`).join('\n\n'),note:'勝敗は純資産で決まります。犯罪係数は物語にしか影響しません。',buttons:[{label:'新しい人生を始める',primary:true,run:()=>{if(confirm('保存した人生を消して最初から始めますか？')){try{localStorage.removeItem('NEO_LIFE_3000_V3_SAVE')}catch(e){}location.reload()}}},{label:'街を探索する',run:closeModal}]});}
function modalInfo(){showModal({kicker:'RULEBOOK / NEO LIFE 3000',title:'基本ルールは人生ゲーム',body:'2人で約40分のボリューム（操作速度で変動）。全104マス。\n\n① 2人交互に1〜8のルーレットを回し、出た数だけマスを進む。\n② STOPマスでは出目が余っても必ず停止。進路・マイホーム・結婚・退職は人生の節目。\n③ 給料日は通過するだけでも給料が発生。毎ターンの自動給与はありません。\n④ 職業は30種類からランダムに3枚引き、そのうち1枚を選択。転職にもチャレンジできる。\n⑤ 結婚ルーレット、家、株、保険、借金、カジノ、AI管理社会のイベントを体験。\n⑥ 学生の分岐・18歳の進路・社会人コースを選択でき、ルートごとにイベントの物語が変わります。\n⑦ 全員ゴールで決算（現金＋株＋住宅価値−利息込み借金）。最も純資産が多い人が勝ち。\n⑧ 街は自由に探索可能。探索しても年齢は増えない。',note:'スマホ：スティック移動／スワイプ視点／タップでルーレット。PC：WASD移動／マウス視点／スペースでルーレット。これは本家のゲーム性を参考にした独自の30世紀版であり、公式作品ではありません。',buttons:[{label:'街に戻る',primary:true,run:closeModal},{label:'新しく始める',run:()=>{if(confirm('現在のセーブデータを削除しますか？')){try{localStorage.removeItem('NEO_LIFE_3000_V3_SAVE')}catch(e){}location.reload()}}}]});}
function showJobsView(){const p=app.players[app.active];if(!p.path){showModal({kicker:'JOBS DATABASE / 30',title:'30世紀の職業30種類',body:JOBS.map((j,i)=>`${i+1}. ${j[0]}　給料 ${j[1]}万CR`).join('\n'),note:'成人後、職業カードを3枚引いて職業を選択します。',buttons:[{label:'閉じる',primary:true,run:closeModal}]});return}careerModal(p,false)}
function teleportCasino(){if(app.busy)return;const p=app.players[app.active];p.x=-12;p.z=21;app.camYaw=3.15;caption('第7都市の高級カジノに到着した。');toast('カジノ区画に到着');}
function casinoModal(message=''){if(!app.started)return;const p=app.players[app.active];app.modalOpen=true;app.busy=true;updateHUD();$('#modal').classList.remove('hidden');
 $('#modalContent').innerHTML=`<button class="modal-close" id="casinoClose">×</button><div class="modal-kicker">LUNAR CASINO / TOKYO BRANCH</div><h2 class="modal-title">♢ 月面カジノ・地下支店</h2><div class="casino-layout"><div class="casino-wheel">♠</div><div class="casino-control"><div>所持金：<b style="color:#efc28d">${money(p.cash)}万CR</b></div><label>賭け金（万CR）<select id="casinoStake" class="casino-stake"><option value="10">10万</option><option value="50">50万</option><option value="100">100万</option><option value="200">200万</option></select></label><label>ルーレットの賭け方<select id="casinoBet" class="casino-select"><option value="red">赤（的中時2倍）</option><option value="black">黒（的中時2倍）</option><option value="7">数字 7（的中時36倍）</option></select></label></div></div>${message?`<div class="modal-note">${escapeHTML(message)}</div>`:''}<div class="modal-buttons"><button id="betRoulette" class="primary">♢ ルーレットに賭ける</button><button id="betSlots">🎰 スロットを回す</button></div><div class="smallprint">全額ゲーム内通貨。ルーレットは欧州式（0〜36）、0は赤黒どちらも負け。スロットは同じ絵柄が2個で1.5倍、3個で10倍。</div>`;
 $('#casinoClose').onclick=closeModal;$('#betRoulette').onclick=()=>casinoBet('roulette');$('#betSlots').onclick=()=>casinoBet('slots');}
function casinoBet(type){const p=app.players[app.active],stake=+$('#casinoStake').value,bet=$('#casinoBet').value;if(p.cash<stake){casinoModal('残高が不足しています。人生を進めて資金を増やしましょう。');return}
 p.cash-=stake;let payout=0,txt='';if(type==='roulette'){let n=rand(0,36),reds=new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]);let color=n===0?'緑':reds.has(n)?'赤':'黒';let win=bet==='7'?n===7:(bet==='red'&&color==='赤')||(bet==='black'&&color==='黒');payout=win?stake*(bet==='7'?36:2):0;txt=`出目：${n}（${color}）\n${win?'的中！':'ハズレ…'} ${payout?'+'+money(payout-stake):'-'+money(stake)}万CR`;
 }else{let symbols=['💎','🍒','🍋','🔔','⭐','7️⃣'],out=[choice(symbols),choice(symbols),choice(symbols)];if(out[0]===out[1]&&out[1]===out[2])payout=stake*10;else if(out[0]===out[1]||out[0]===out[2]||out[1]===out[2])payout=Math.floor(stake*1.5);txt=out.join(' | ')+'\n'+(payout?`当選！ ${payout}万CR払い戻し`:'ハズレ…')} p.cash+=payout;p.log='カジノ：'+(payout-stake>=0?'+':'')+(payout-stake)+'万CR';updateHUD();save();casinoModal(txt+'\n残高：'+money(p.cash)+'万CR');}
function modifyWanted(p,amount){p.wanted=clamp(p.wanted+amount,0,5);updateHUD();save()}
function undergroundEvent(){const p=app.players[app.active];showModal({kicker:'GHOST NETWORK / BLACK MARKET',title:'裏市場で匿名の男に声をかけられた',body:'「AIが決めた人生を歩くのか？ それとも金を稼ぐか？」\n男は怪しいデータケースを差し出してきた。\n\n'+lifeFlavor(p),note:'裏社会に関わるかどうかは、犯罪係数に関係なく自分で決められます。',buttons:[{label:'危険な依頼を引き受ける',run:()=>{const gain=rand(40,110);p.cash+=gain;modifyWanted(p,1);p.log='裏社会の仕事：+'+gain+'万CR / AI手配+1';showModal({kicker:'GHOST NETWORK',title:'取引成立',body:`報酬として${gain}万CRを獲得。\nしかしAIの捜査対象になり、手配度が1上がった。`,buttons:[{label:'街へ戻る',primary:true,run:closeModal}]})}},{label:'無視して立ち去る',primary:true,run:()=>{p.log='裏社会の誘いを断った。';closeModal();toast('危険な取引から離れた')}}]});}
function aiCourtEvent(){const p=app.players[app.active];showModal({kicker:'AI COURT / OMNISCIENT SYSTEM',title:'中央AI裁判所',body:`出生犯罪係数：${p.crime}\nAI手配度：${p.wanted}\n\nAIはあなたの過去の行動を表示した。先天的犯罪係数は、逮捕の理由にはならない。`,note:'手配度は実際の犯罪行為でのみ増加します。',buttons:[{label:'手配解除を申請（30万CR）',run:()=>{if(p.wanted===0){closeModal();toast('現在手配されていません');return}if(p.cash<30){closeModal();toast('費用が足りません');return}p.cash-=30;p.wanted--;p.log='手配解除申請 -30万CR';closeModal();toast('手配度が1低下した')}},{label:'街へ戻る',primary:true,run:closeModal}]});}
function actionAtZone(){let area=nearestArea(app.players[app.active]);if(!area)return;if(area.name==='casino')casinoModal();if(area.name==='market')undergroundEvent();if(area.name==='court')aiCourtEvent();}

// Deterministic board path, traversing several districts of the city.
const knots=[[-48,-48],[48,-48],[48,0],[-48,0],[-48,48],[48,48]];
const route=[];
(function makeRoute(){let cum=[0],sum=0;for(let i=1;i<knots.length;i++){sum+=Math.hypot(knots[i][0]-knots[i-1][0],knots[i][1]-knots[i-1][1]);cum.push(sum)}for(let j=0;j<=MAXPOS;j++){const distance=j/MAXPOS*sum;let k=1;while(k<cum.length-1&&cum[k]<distance)k++;const t=(distance-cum[k-1])/(cum[k]-cum[k-1]);route.push([knots[k-1][0]+(knots[k][0]-knots[k-1][0])*t,knots[k-1][1]+(knots[k][1]-knots[k-1][1])*t]);}})();
const areas=[{name:'casino',title:'♢ 月面カジノ',x:-12,z:12,range:17},{name:'market',title:'◆ ゴースト・ネット裏市場',x:-36,z:12,range:16},{name:'court',title:'◎ AI中央裁判所',x:12,z:-12,range:17}];
function nearestArea(p){let near=null,dmin=1e9;for(let a of areas){const d=Math.hypot(p.x-a.x,p.z-a.z);if(d<a.range&&d<dmin){near=a;dmin=d}}return near;}
function updateArea(){if(app.interior){$('#areaPrompt').classList.add('hidden');return}const a=nearestArea(app.players[app.active]);$('#areaPrompt').classList.toggle('hidden',!a||app.modalOpen||!app.started);if(a){$('#areaPromptText').textContent=a.title;$('#locationName').textContent=a.title}else $('#locationName').textContent='第7都市・境界区';}

// ---- Dependency-free WebGL city engine ----
const vsColor=`attribute vec3 aPos; attribute vec3 aCol; uniform mat4 uVP; uniform vec3 uEye; varying vec3 vCol; varying float vFog; void main(){gl_Position=uVP*vec4(aPos,1.0);vCol=aCol;vFog=clamp((distance(aPos,uEye)-10.0)/115.0,0.0,0.96);}`;
const fsColor=`precision mediump float; varying vec3 vCol; varying float vFog; void main(){vec3 fog=vec3(0.038,0.052,0.055);vec3 lit=pow(max(vCol,vec3(0.0)),vec3(0.80))*1.12;gl_FragColor=vec4(mix(lit,fog,vFog*.84),1.0);}`;
const vsTex=`attribute vec3 aPos;attribute vec2 aUv;uniform mat4 uVP; varying vec2 vUv; void main(){gl_Position=uVP*vec4(aPos,1.0);vUv=aUv;}`;
const fsTex=`precision mediump float; varying vec2 vUv;uniform sampler2D uTexture;void main(){vec4 c=texture2D(uTexture,vUv);if(c.a<0.035)discard;gl_FragColor=c;}`;
function shader(type,src){const o=gl.createShader(type);gl.shaderSource(o,src);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(o));return o}
function program(v,f){const p=gl.createProgram();gl.attachShader(p,shader(gl.VERTEX_SHADER,v));gl.attachShader(p,shader(gl.FRAGMENT_SHADER,f));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))console.error(gl.getProgramInfoLog(p));return p}
function matPerspective(fov,aspect,near,far){let f=1/Math.tan(fov/2),nf=1/(near-far);return new Float32Array([f/aspect,0,0,0,0,f,0,0,0,0,(far+near)*nf,-1,0,0,2*far*near*nf,0])}
function matLookAt(eye,center){let z=normalize(sub(eye,center)),x=normalize(cross([0,1,0],z)),y=cross(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1])}
function matMul(a,b){let o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)for(let k=0;k<4;k++)o[c*4+r]+=a[k*4+r]*b[c*4+k];return o}
const sub=(a,b)=>a.map((v,i)=>v-b[i]);const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];const normalize=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l)};
function hexColor(h,scale=1){const n=parseInt(h.replace('#',''),16);return [((n>>16)&255)/255*scale,((n>>8)&255)/255*scale,(n&255)/255*scale]}
class Builder{constructor(){this.p=[];this.c=[]} tri(a,b,c,col){for(let v of [a,b,c]){this.p.push(...v);this.c.push(...col)}}quad(a,b,c,d,col){this.tri(a,b,c,col);this.tri(a,c,d,col)}box(x,y,z,w,h,d,col){const x0=x-w/2,x1=x+w/2,y0=y-h/2,y1=y+h/2,z0=z-d/2,z1=z+d/2,c=typeof col==='string'?hexColor(col):col,s=k=>c.map(v=>v*k);
 this.quad([x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],s(.87));this.quad([x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0],s(.68));this.quad([x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],s(.72));this.quad([x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],s(.80));this.quad([x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0],s(1.09));this.quad([x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1],s(.64));}
 plane(x,y,z,w,d,c){let col=typeof c==='string'?hexColor(c):c;this.quad([x-w/2,y,z-d/2],[x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],col)}
 disc(x,y,z,r,c){const col=typeof c==='string'?hexColor(c):c;for(let a=0;a<8;a++){const t=a*Math.PI/4,u=(a+1)*Math.PI/4;this.tri([x,y,z],[x+Math.cos(t)*r,y,z+Math.sin(t)*r],[x+Math.cos(u)*r,y,z+Math.sin(u)*r],col)}}
 ellipsoid(x,y,z,rx,ry,rz,col,segments=12,rings=7){
 const c=typeof col==='string'?hexColor(col):col;
 const at=(phi,theta)=>[x+rx*Math.sin(phi)*Math.cos(theta),y+ry*Math.cos(phi),z+rz*Math.sin(phi)*Math.sin(theta)];
 for(let i=0;i<rings;i++)for(let j=0;j<segments;j++){
 const a=Math.PI*i/rings,an=Math.PI*(i+1)/rings,t=2*Math.PI*j/segments,tn=2*Math.PI*(j+1)/segments;
 const v=at(a,t),w=at(an,t),q=at(an,tn),r=at(a,tn);this.quad(v,w,q,r,c.map(k=>k*(.88+.12*Math.sin((a+an)/2))))}
 }
 tapered(x,y,z,top,bottom,height,depth,col,sides=10){
 const c=typeof col==='string'?hexColor(col):col;
 for(let j=0;j<sides;j++){const a=j*2*Math.PI/sides,an=(j+1)*2*Math.PI/sides;
 const v=[x+Math.cos(a)*bottom/2,y-height/2,z+Math.sin(a)*depth/2],w=[x+Math.cos(an)*bottom/2,y-height/2,z+Math.sin(an)*depth/2],
 q=[x+Math.cos(an)*top/2,y+height/2,z+Math.sin(an)*depth/2],r=[x+Math.cos(a)*top/2,y+height/2,z+Math.sin(a)*depth/2];
 this.quad(v,w,q,r,c.map(k=>k*(.77+.23*Math.abs(Math.cos(a)))))
 }}
 toBuffer(){return {pos:new Float32Array(this.p),col:new Float32Array(this.c),n:this.p.length/3}}}
function uploadMesh(data){let mesh={n:data.n,buf:gl.createBuffer(),col:gl.createBuffer()};gl.bindBuffer(gl.ARRAY_BUFFER,mesh.buf);gl.bufferData(gl.ARRAY_BUFFER,data.pos,gl.STATIC_DRAW);gl.bindBuffer(gl.ARRAY_BUFFER,mesh.col);gl.bufferData(gl.ARRAY_BUFFER,data.col,gl.STATIC_DRAW);return mesh}
function updateMesh(mesh,data){gl.bindBuffer(gl.ARRAY_BUFFER,mesh.buf);gl.bufferData(gl.ARRAY_BUFFER,data.pos,gl.DYNAMIC_DRAW);gl.bindBuffer(gl.ARRAY_BUFFER,mesh.col);gl.bufferData(gl.ARRAY_BUFFER,data.col,gl.DYNAMIC_DRAW);mesh.n=data.n}
function bindColorMesh(mesh){gl.bindBuffer(gl.ARRAY_BUFFER,mesh.buf);gl.vertexAttribPointer(scene.aPos,3,gl.FLOAT,false,0,0);gl.enableVertexAttribArray(scene.aPos);gl.bindBuffer(gl.ARRAY_BUFFER,mesh.col);gl.vertexAttribPointer(scene.aCol,3,gl.FLOAT,false,0,0);gl.enableVertexAttribArray(scene.aCol);gl.drawArrays(gl.TRIANGLES,0,mesh.n)}
function makeTexture(img){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,1);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return t}
function makeTextTexture(title,sub,color){let cv=document.createElement('canvas');cv.width=512;cv.height=160;let c=cv.getContext('2d');c.clearRect(0,0,512,160);c.fillStyle='#08131de0';c.fillRect(8,8,496,144);c.strokeStyle=color;c.lineWidth=7;c.strokeRect(8,8,496,144);c.shadowColor=color;c.shadowBlur=20;c.fillStyle='#f5f5f5';c.textAlign='center';c.font='bold 59px sans-serif';c.fillText(title,256,82);c.shadowBlur=0;c.fillStyle=color;c.font='bold 23px sans-serif';c.fillText(sub,256,124);return makeTexture(cv)}
function makeBuildings(b){
 // Nighttime residential / industrial ward of an automated Japanese city.
 const seed=(x,z)=>{const v=Math.sin(x*83.771+z*12.945)*43758.5453;return v-Math.floor(v)};
 const road=[-48,-24,0,24,48],blocks=[-36,-12,12,36];
 b.plane(0,-.30,0,260,260,'#15191a');
 // Pavement surfaces: broad sidewalks with raised curbs and rain-wet tarmac.
 for(let x of blocks)for(let z of blocks){b.box(x,-.02,z,21.1,.3,21.1,'#303331');b.box(x,.19,z,20.3,.12,20.3,'#42433b');
  for(let i=0;i<15;i++){let sx=x-9.2+seed(x*i,z+12)*18.4,sz=z-9.2+seed(x+3,z*i)*18.4;b.box(sx,.266,sz,.02,.005,.3,'#252a2b');}}
 for(let x of road){b.box(x,-.06,0,9,.12,160,'#161b1f');b.box(x,-.003,0,8.5,.014,160,'#20282b');
  b.box(x-3.6,.016,0,.06,.01,156,'#aab0a3');b.box(x+3.6,.016,0,.06,.01,156,'#8a8d80');
  for(let z=-75;z<=75;z+=6.5){b.box(x,.023,z,.09,.016,2.2,'#85897e');b.box(x-2.7,.028,z,.018,.02,4,'#394c4c');
    if(seed(x,z)>.58)b.box(x-2.6,.026,z,2.3,.009,1.1,seed(z,x)>.5?'#28434b':'#3f332e');}
 }
 for(let z of road){b.box(0,-.045,z,160,.13,9,'#151c20');b.box(0,0,z,160,.012,8.5,'#20272a');
  for(let x=-75;x<=75;x+=6.5)b.box(x,.023,z,2.4,.01,.09,'#a2a69d');
 }
 // Zebra crossings, bus stops and bicycle markings.
 for(let x of road)for(let z of road){for(let k=0;k<5;k++){b.box(x+3.2-k*1.2,.027,z-6.5,.57,.017,2.5,'#898d83');
   b.box(x-6.5,.028,z+3.1-k*1.2,2.5,.017,.55,'#8d8980');}
  b.box(x+5.4,.016,z+5.6,1.8,.012,1.3,'#273942');}
 // Curbs / drain grates / potholes on sidewalks.
 for(let x of road)for(let z=-62;z<=63;z+=14){b.box(x-4.7,.20,z,.45,.14,1.2,'#555951');b.box(x+4.7,.20,z,.45,.14,1.2,'#555951');b.box(x-4.1,.28,z+2.1,.38,.018,1.1,'#20282a');}
 for(let z of road)for(let x=-62;x<=63;x+=14){b.box(x,.20,z-4.7,1.2,.14,.45,'#4a514e');b.box(x,.20,z+4.7,1.2,.14,.45,'#4a514e');}
 // Buildings built out of tinted concrete, glass, steel, paneling and balconies.
 const buildings=['#414442','#383c3e','#343a3b','#57524a','#293538','#404545','#484841','#31393d'];
 for(let xi=0;xi<4;xi++)for(let zi=0;zi<4;zi++){
  let x=blocks[xi],z=blocks[zi],r=seed(x,z),r2=seed(z,x),w=13+r*2.2,d=13+r2*2.5,h=16+Math.floor(r*34);
  if(x===12&&z===-12){h=52;w=17;d=16}
  if(x===-12&&z===12){h=21;w=16;d=15}
  if(x===-36&&z===12){h=25;w=16;d=15}
  if(x===36&&z===36)h=63;
  let col=buildings[(xi+zi*2)%buildings.length];
  // Building base and individual floors.
  b.box(x,h/2+.3,z,w,h,d,col);b.box(x,h+.65,z,w+.6,.7,d+.6,'#545d57');b.box(x,h+.95,z,w-.8,.16,d-.8,'#2e3535');
  b.box(x,h+2,z,2,2.5,3,'#363e3f');b.box(x+2,h+2.2,z-1.1,1.7,2.8,2.2,'#444b4a');
  if(seed(x+20,z)<.65){b.box(x-2,h+4.7,z,.28,7,.3,'#626c68');b.box(x-2,h+8.1,z,.88,.06,.8,'#697b79')}
  // Vertical drainage pipes / facade grooves.
  for(let f of [-1,1]){b.box(x+f*(w/2-.35),h/2,z+d/2+.13,.18,h,.14,'#66665e');b.box(x+f*(w/2-.26),h/2,z-d/2-.14,.17,h,.14,'#565b5a')}
  // High density irregular residential windows with metal sills, shutters, A/C units.
  for(let y=3;y<h-1;y+=3.7){
   b.box(x,y-1.6,z+d/2+.13,w,.12,.17,'#696962');
   for(let xx=x-w/2+1.4;xx<x+w/2-.7;xx+=2.95){
     const lit=seed(xx*1.2+y,z)>.37;const warm=seed(xx,y*2.4)>.45;
     const glass=lit?(warm?'#c2ab78':'#749b9a'):'#182427';
     b.box(xx,y,z+d/2+.07,1.53,1.93,.07,'#1c292a');
     b.box(xx,y,z+d/2+.126,1.24,1.61,.038,glass);
     b.box(xx,y,z+d/2+.16,.065,1.7,.06,'#65706b');b.box(xx,y-.86,z+d/2+.19,1.5,.13,.12,'#555d58');
     if(seed(xx,y+z)>.74){b.box(xx,y-1.11,z+d/2+.48,1.68,.11,.64,'#565a54');b.box(xx-.65,y-.57,z+d/2+.72,.06,1.1,.08,'#747873');b.box(xx+.65,y-.57,z+d/2+.72,.06,1.1,.08,'#747873');}
     if(seed(xx,y*7)>.82)b.box(xx+.95,y-.25,z+d/2+.27,.55,.55,.4,'#929088');
     b.box(xx,y,z-d/2-.10,1.2,1.57,.08,seed(xx,z+y)>.4?'#a4997b':'#19272a');
   }
   for(let zz=z-d/2+1.7;zz<z+d/2-1;zz+=3.6){let light=seed(zz+y,x)>.5;
     b.box(x+w/2+.08,y,zz,.08,1.5,1.2,light?'#7b9292':'#162326');
     b.box(x-w/2-.08,y,zz,.08,1.5,1.2,seed(zz-y,x)>.52?'#aca07d':'#182a2d');}
  }
  // Street level businesses: arcade storefronts, metal shutter or glass entry.
  b.box(x,1.75,z+d/2+.14,5.1,3.4,.22,'#161e21');b.box(x,2.04,z+d/2+.35,3.3,2.55,.11,(xi+zi)%2?'#24454a':'#455049');
  b.box(x-.75,1.7,z+d/2+.42,.09,3,.2,'#76837a');b.box(x,3.85,z+d/2+.85,6,.55,1.65,(x===-12&&z===12)?'#875d38':'#384e50');
  b.box(x,4.17,z+d/2+1.34,6,.04,.55,'#a89675');
  // Street shop fabric shutters / vending machines / utility blocks.
  if((xi+zi)%2===0){b.box(x+w/2+1,1.36,z+d/2-2,1.18,2.55,1.24,'#8e423a');b.box(x+w/2+1,1.69,z+d/2-1.33,.93,1.02,.055,'#b2c9b5');b.box(x+w/2+1,.29,z+d/2-1.32,.82,.2,.07,'#242b29')}
  if(seed(xi,zi)>.38){b.box(x-w/2-.6,.65,z+d/2-2,1,1.1,1.1,'#656a63');b.box(x-w/2-.7,1.21,z+d/2-2,.4,.13,1.2,'#a9ac9e')}
  b.box(x+w/2+.45,1.9,z+d/2+.35,.1,2.6,.1,'#565e58');
  b.box(x+w/2+.45,3.26,z+d/2+.35,1.2,.22,.22,'#b2a578');
 }
 // Alleys: fire exits, stairs, fences, bicycles and power boxes.
 for(let x=-60;x<=60;x+=12)for(let z=-60;z<=60;z+=12){
   if((Math.abs(x)%24<4)&&(Math.abs(z)%24<4)){b.box(x+4.7,.75,z-3.4,1.1,1.5,.85,'#5c6864');b.box(x+4.7,1.53,z-3.4,1.2,.2,.95,'#313f42')}
   if(seed(x,z)>.81){b.box(x+3.7,.56,z+3.2,1.3,1.05,.4,'#414b49');b.box(x+3.7,.9,z+3.42,1.15,.07,.08,'#d1c6ae');}
 }
 // Street lights: poles, sodium lamps, traffic cameras and surveillance displays.
 for(let x of road)for(let z of road){
  b.box(x+5.15,3.8,z+6.4,.19,7.6,.22,'#4e615e');b.box(x+4.1,7.6,z+6.4,2.3,.14,.24,'#687671');
  b.box(x+3.10,7.42,z+6.4,.78,.28,.62,'#cfb07d');b.box(x+3.1,7.11,z+6.4,1.4,.2,.92,'#9e8b6b');
  b.box(x-5.20,3.9,z-5.3,.20,7.6,.23,'#4e6261');b.box(x-5.2,6.65,z-5.3,.70,.9,.55,'#434d48');b.box(x-5.2,6.68,z-4.98,.45,.22,.04,seed(x,z)>.4?'#c66b62':'#69bdaf');
  b.box(x-5.20,7.4,z-5.3,.78,.48,.74,'#2e373a');
 }
 // Wet asphalt pools: random disconnected reflections from street lamps and signboards.
 for(let i=0;i<90;i++){
  let axis=seed(i,8)>.5,x=-70+seed(i,17)*140,z=-70+seed(i,31)*140;
  if(axis){let a=road.reduce((a,b)=>Math.abs(x-a)<Math.abs(x-b)?a:b);x=a+(-2.4+seed(i,43)*4.8)}
  else{let a=road.reduce((a,b)=>Math.abs(z-a)<Math.abs(z-b)?a:b);z=a+(-2.4+seed(i,43)*4.8)}
  let color=seed(i,52)>.67?'#55534b':seed(i,53)>.5?'#38545a':'#273b3c';
  b.box(x,.036,z,.20+seed(i,11)*.75,.007,1.0+seed(i,4)*3.2,color);
 }
 // Tokyo observational details: busy pedestrian street scale, signage supports, service fixtures.
 for(let xi=0;xi<4;xi++)for(let zi=0;zi<4;zi++){
  const x=blocks[xi],z=blocks[zi];const front=z+8.8;
  // Back-of-house air conditioning, piping, narrow facade lights, shutters, awnings.
  for(let j=0;j<3;j++){const xx=x-4+j*3.7;
   b.box(xx,2.9,front,1.9,.13,.54,'#858c82');b.box(xx,1.30,front+.08,1.7,2.3,.07,j%2?'#303e3c':'#464746');
   for(let s=0;s<5;s++)b.box(xx,1.25+s*.38,front+.125,1.56,.025,.018,'#66716a');
   b.box(xx+1.17,2.2,front+.05,.18,3.3,.18,'#7f817c');
   b.box(xx+1.12,4.5,front+.06,.42,.4,.36,'#989d93');
  }
  // Waste bins, bicycle frames, off-wall substations, mailboxes.
  b.box(x-6.4,.62,front+.4,.9,1.05,.84,'#525d5b');
  b.box(x+6.6,1.1,front+.2,.5,2.1,.5,'#52645b');
  for(let y=.3;y<=2.1;y+=.45)b.box(x+6.6,y,front+.45,.46,.08,.08,'#86918b');
  for(let k=0;k<4;k++)b.box(x-5.8+k*.37,.5,front+1.1,.14,.95,.2,'#667e76');
  // Lighted pedestrian way and tactile paving.
  for(let k=-8;k<=8;k+=1.2){b.box(x+k,.32,z+10.0,.6,.012,.28,'#8d8666')}
 }
 // Guardrails, traffic bollards, ground utility hatches and bus-stop posts.
 for(let x of road)for(let z=-60;z<=65;z+=14){
  b.box(x+5.2,.68,z,.12,1.25,.12,'#647276');
  b.box(x+5.2,.97,z+1.8,.12,.10,3.6,'#8d9891');
  b.box(x+5.2,.39,z+1.8,.1,.09,3.6,'#737e7a');
  b.box(x-5.45,.06,z+4,.82,.035,1.1,'#3d4a4e');
  b.box(x-5.4,.1,z+4,.64,.018,.92,'#636963');
 }
 // Slender telephone poles, overhead wire segments, and small signs.
 for(let i=0;i<19;i++){let x=-52+(i%7)*16,z=-55+Math.floor(i/7)*38;
   b.box(x,6.6,z,.14,13,.14,'#555957');b.box(x,11.4,z,4.0,.12,.12,'#777a74');
   for(let s=0;s<4;s++)b.box(x-1.8+s*.85,11.45,z,.11,.11,.3,'#b4a68e');
 }
  // Distant heavy skyline: taller buildings beyond the playable map.
 for(let i=0;i<56;i++){let t=i/56*Math.PI*2,rad=94+seed(i,3)*50,x=Math.sin(t)*rad,z=Math.cos(t)*rad,h=25+seed(i,8)*66,w=9+seed(i,11)*17;
  b.box(x,h/2-2,z,w,h,w*.84,seed(i,10)>.5?'#202a2d':'#283034');
  for(let k=8;k<h-2;k+=9){b.box(x,k,z+w*.43,w*.7,.16,.08,seed(i,k)>.7?'#7f7660':'#303f42');}}
 // Road route marks, muted like markings on pavement.
 route.forEach((point,i)=>{let col=i%5===0?'#b6815c':'#678786';b.disc(point[0],.07,point[1],i%5===0?.63:.39,col)});
 for(let a of [[-12,19],[-36,19],[12,-3.4]])b.box(a[0],4,a[1],8.5,1.0,.18,'#232f33');
 // Hovering security and logistics vehicles.
 for(let i=0;i<10;i++){let x=-55+seed(i*13,11)*110,z=-55+seed(i*4,99)*110;b.box(x,17+seed(x,z)*21,z,1.8,.7,3.4,i%2?'#7b7670':'#4f6f72')}
}
function glowTexture(hex){const cv=document.createElement('canvas');cv.width=cv.height=128;const cx=cv.getContext('2d'),g=cx.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,hex+'aa');g.addColorStop(.12,hex+'58');g.addColorStop(.44,hex+'18');g.addColorStop(1,hex+'00');cx.fillStyle=g;cx.fillRect(0,0,128,128);return makeTexture(cv)}
function moonTexture(){let cv=document.createElement('canvas');cv.width=cv.height=256;let c=cv.getContext('2d');let r=c.createRadialGradient(128,128,9,128,128,123);r.addColorStop(0,'#d6d3b9bb');r.addColorStop(.52,'#c3c5b4a4');r.addColorStop(.66,'#dddfc299');r.addColorStop(.7,'#c1c7ab20');r.addColorStop(1,'#b7c2a100');c.fillStyle=r;c.fillRect(0,0,256,256);return makeTexture(cv)}
function sceneSetup(){gl=worldCanvas.getContext('webgl',{alpha:false,antialias:true,premultipliedAlpha:false})||worldCanvas.getContext('experimental-webgl');if(!gl){$('#intro .intro-body').textContent='お使いのブラウザーではWebGLが利用できません。ChromeなどのWebGL対応ブラウザーで開いてください。';return false}
 const p=program(vsColor,fsColor),tp=program(vsTex,fsTex);scene={program:p,texProgram:tp,aPos:gl.getAttribLocation(p,'aPos'),aCol:gl.getAttribLocation(p,'aCol'),vpU:gl.getUniformLocation(p,'uVP'),eyeU:gl.getUniformLocation(p,'uEye'),texAPos:gl.getAttribLocation(tp,'aPos'),texAUV:gl.getAttribLocation(tp,'aUv'),texVP:gl.getUniformLocation(tp,'uVP'),texU:gl.getUniformLocation(tp,'uTexture'),signs:[],faces:[],glows:[],texBuf:gl.createBuffer(),texUVBuf:gl.createBuffer(),lastTime:0};
 let b=new Builder();makeBuildings(b);scene.staticMesh=uploadMesh(b.toBuffer());scene.dynamicMesh=uploadMesh(new Builder().toBuffer());
 const assets=['assets/face1.png','assets/face2.png'];assets.forEach((path,i)=>{const img=new Image();img.onload=()=>scene.faces[i]=makeTexture(img);img.src=path});
 for(let row of [['AI 中央局','SYSTEM / JUDGEMENT',12,-3,15,'#92d6ea'],['月面 CASINO','LUCK IS YOUR ONLY GOD',-12,20.5,7,'#e6c58c'],['裏 市 場','GHOST NETWORK',-36,20.5,7,'#df6b89'],['NEO TOKYO','DISTRICT 07 / 3000',-48,-39,10,'#d2a5aa'],['MEMORY LAB','PERSONALITY TRADE',36,43,15,'#ac8fc9']]){const t=makeTextTexture(row[0],row[1],row[5]);scene.signs.push({texture:t,x:row[2],y:row[4],z:row[3],w:9,h:2.8})}

 const shopSigns=[['24時間商店','日用品 / FOOD','#d0c09e'],['共同病院','診療 / CLINIC','#92cabe'],['相談窓口','AI SERVICE','#a3bcca'],['電脳修理','REPAIR','#d6af6e'],['ラーメン','深夜営業','#db8866'],['居酒屋','路地裏','#c97d73'],['学習塾','ACADEMY','#bdbd99'],['パチンコ','GAMES','#cb846b'],['質屋','24H','#d2bd7e'],['物件案内','ROOMS','#a5b4bf'],['カラオケ','MUSIC','#c59ba6'],['薬局','PHARMACY','#a0c8a9']];
 shopSigns.forEach((r,i)=>{let xi=i%4,zi=Math.floor(i/4),x=[-36,-12,12,36][xi],z=[-36,-12,12][zi];const tex=makeTextTexture(r[0],r[1],r[2]);scene.signs.push({texture:tex,x:x+2,y:5.7,z:z+8.6,w:4.6,h:1.5});});
 gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.clearColor(.011,.015,.018,1);
 const warm=glowTexture('#f7bb77'),cool=glowTexture('#76d9bf'),red=glowTexture('#f16c75');
 for(let x of [-48,-24,0,24,48])for(let z of [-48,-24,0,24,48]){scene.glows.push({texture:warm,x:x+3.1,y:7.4,z:z+6.4,w:6,h:6});if((x+z)%48===0)scene.glows.push({texture:cool,x:x-5.2,y:6.6,z:z-5.3,w:3,h:3});}
 scene.glows.push({texture:warm,x:-12,y:7,z:20.9,w:10,h:7},{texture:red,x:-36,y:7,z:20.9,w:9,h:7},{texture:cool,x:12,y:12,z:-3,w:8,h:7},{texture:moonTexture(),x:-20,y:100,z:-155,w:55,h:55});
 requestAnimationFrame(render);return true;}
function texQuad(texture,x,y,z,w,h,vp,camX,camZ){if(!texture)return;const dx=camX-x,dz=camZ-z,len=Math.hypot(dx,dz)||1,rx=dz/len,rz=-dx/len;const pos=new Float32Array([x-rx*w/2,y-h/2,z-rz*w/2,x+rx*w/2,y-h/2,z+rz*w/2,x+rx*w/2,y+h/2,z+rz*w/2,x-rx*w/2,y-h/2,z-rz*w/2,x+rx*w/2,y+h/2,z+rz*w/2,x-rx*w/2,y+h/2,z-rz*w/2]);const uv=new Float32Array([0,0,1,0,1,1,0,0,1,1,0,1]);gl.useProgram(scene.texProgram);gl.uniformMatrix4fv(scene.texVP,false,vp);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);gl.uniform1i(scene.texU,0);gl.bindBuffer(gl.ARRAY_BUFFER,scene.texBuf);gl.bufferData(gl.ARRAY_BUFFER,pos,gl.DYNAMIC_DRAW);gl.enableVertexAttribArray(scene.texAPos);gl.vertexAttribPointer(scene.texAPos,3,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ARRAY_BUFFER,scene.texUVBuf);gl.bufferData(gl.ARRAY_BUFFER,uv,gl.DYNAMIC_DRAW);gl.enableVertexAttribArray(scene.texAUV);gl.vertexAttribPointer(scene.texAUV,2,gl.FLOAT,false,0,0);gl.drawArrays(gl.TRIANGLES,0,6)}
function personModel(b,x,z,i,walk=false,t=0,scale=1){
 // Human silhouette based on an adult ~7.5 heads high, tapered limbs and fabric folds.
 const sway=walk?Math.sin(t*7+i)*.21:0;
 const dress=i===0?'#30343b':'#c6c5bd',pants=i===0?'#292e37':'#343a40',skin=i===0?'#c4a48c':'#d1ab94';
 const sc=scale;
 // Waist, barrel chest and sloped, rounded shoulders.
 b.ellipsoid(x,1.31*sc,z,.46*sc,.59*sc,.29*sc,dress,12,8);
 b.ellipsoid(x,1.63*sc,z,.55*sc,.18*sc,.31*sc,dress,12,6);
 b.tapered(x,1.24*sc,z,.87*sc,.74*sc,.68*sc,.50*sc,dress);
 b.tapered(x,1.76*sc,z,.21*sc,.20*sc,.24*sc,.20*sc,skin);
 // Rounded scalp behind the photographed face surface.
 b.ellipsoid(x,2.15*sc,z,.39*sc,.47*sc,.33*sc,skin,14,9);
 b.ellipsoid(x,2.48*sc,z-.07*sc,.38*sc,.19*sc,.32*sc,'#222529',12,6);
 // Shirt collar, lapels and necktie: photo-derived formal vs casual outfit.
 b.tapered(x,1.47*sc,z+.293*sc,.35*sc,.26*sc,.47*sc,.085*sc,i===0?'#e5e3df':'#f0ede5',8);
 if(i===0){b.tapered(x,1.27*sc,z+.339*sc,.14*sc,.11*sc,.58*sc,.03*sc,'#263b55',8);
  b.box(x-.22*sc,1.49*sc,z+.316*sc,.17*sc,.48*sc,.040*sc,'#464650');b.box(x+.22*sc,1.49*sc,z+.316*sc,.17*sc,.48*sc,.040*sc,'#464650');}
 else{b.ellipsoid(x,1.48*sc,z+.30*sc,.19*sc,.18*sc,.05*sc,'#eae8e3',10,6)}
 for(const side of [-1,1]){
  // Sleeves taper from shoulder to cuff, hands slightly articulated.
  b.ellipsoid(x+side*.54*sc,1.58*sc,z,.21*sc,.20*sc,.22*sc,dress,10,6);
  b.tapered(x+side*.56*sc,(1.20-side*sway)*sc,z, .36*sc,.26*sc,.79*sc,.38*sc,dress,10);
  b.ellipsoid(x+side*.58*sc,(.74-side*sway)*sc,z+.024*sc,.14*sc,.20*sc,.15*sc,skin,10,6);
  // Leg taper and cuffs, heel-to-toe shoes.
  b.tapered(x+side*.23*sc,(.54+side*sway*.2)*sc,z,.37*sc,.27*sc,.99*sc,.33*sc,pants,12);
  b.ellipsoid(x+side*.23*sc,.105*sc,z+.155*sc,.18*sc,.11*sc,.33*sc,'#16191c',12,6);
 }
}

function buildDynamic(dt){let b=new Builder(),t=app.clock;app.players.forEach((p,i)=>{if(app.interior&&i!==app.active)return;if(app.camMode==='first'&&i===app.active)return;let walk=app.autoMove?.player===i||Math.hypot(app.playerMotion?.dx||0,app.playerMotion?.dz||0)>.005&&i===app.active;personModel(b,p.x,p.z,i,walk,t,1);b.disc(p.x,.06,p.z,.58,i===0?'#a77359':'#4e9aa6')});
 if(!app.interior){for(let i=0;i<6;i++){let v=((t*(2+i*.12)+i*28)%140)-70,x=i%2?24:-24;b.box(x,9+i%3*2,v,2.5,.55,4,i%2?'#b77a63':'#466e7d');b.box(x,9.4+i%3*2,v+1.5,1.5,.15,.4,'#e4c6a2');}}
 if(!app.interior){
 // Decorative ground traffic and pedestrians; no effect on game rules.
 for(let i=0;i<8;i++){const x=(i%2?24:-24)+(i%2?2:-2),z=((t*(4+i*.18)+i*17)%136)-68;const color=['#ab344d','#c9c8bd','#324d70','#b58b42'][i%4];b.box(x,.55,z,1.75,.65,3.6,color);b.box(x,.99,z-.25,1.43,.55,1.65,'#263c50');for(const a of [-1,1])for(const q of [-1,1])b.ellipsoid(x+a*.82,.33,z+q*1.15,.20,.32,.32,'#121619',8,5);for(const a of [-1,1]){b.box(x+a*.57,.57,z+1.81,.38,.15,.04,'#e9e4c6');b.box(x+a*.57,.57,z-1.81,.38,.15,.04,'#b32b43');}}
 for(let i=0;i<8;i++){const x=(i%2?24:-24)+(i%2?5.1:-5.1),z=((t*(.65+i*.03)+i*15)%118)-59;const c=['#424e68','#784b60','#50665e','#a28a69'][i%4];b.ellipsoid(x,1.55,z,.18,.22,.18,'#bd9279',8,5);b.box(x,1.04,z,.43,.65,.26,c);for(const a of [-1,1]){b.box(x+a*.13,.37,z+Math.sin(t*5+i)*a*.11,.18,.66,.19,'#242a35');b.box(x+a*.29,1.04,z,.12,.52,.15,c);}}
 }
 updateMesh(scene.dynamicMesh,b.toBuffer())}
function drawCity(dt){let W=worldCanvas.clientWidth,H=worldCanvas.clientHeight;if(!W||!H)return;let density=Math.min(devicePixelRatio||1,window.innerWidth<720?1:1.24);const goalW=Math.round(W*density),goalH=Math.round(H*density);if(worldCanvas.width!==goalW||worldCanvas.height!==goalH){worldCanvas.width=goalW;worldCanvas.height=goalH;gl.viewport(0,0,goalW,goalH)}
 let p=app.players[app.active];const cameraDist=app.camDist;let eye=app.camMode==='first'?[p.x,2.32,p.z]:[p.x+Math.sin(app.camYaw)*cameraDist,4.65+app.camPitch*4.5,p.z+Math.cos(app.camYaw)*cameraDist],target=app.camMode==='first'?[p.x-Math.sin(app.camYaw)*10,2.32-app.camPitch*7,p.z-Math.cos(app.camYaw)*10]:[p.x,1.4,p.z],vp=matMul(matPerspective(1.04,goalW/goalH,.15,700),matLookAt(eye,target));
 gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(scene.program);gl.uniformMatrix4fv(scene.vpU,false,vp);gl.uniform3fv(scene.eyeU,eye);if(!app.interior&&typeof shibuya!=='undefined'&&shibuya.mesh)bindColorMesh(shibuya.mesh);bindColorMesh(app.interior?scene.interiorMesh:scene.staticMesh);buildDynamic(dt);bindColorMesh(scene.dynamicMesh);
 // Put photos directly onto 3D human figures, facing the camera.
 gl.depthMask(false);if(!app.interior){scene.signs.forEach(s=>texQuad(s.texture,s.x,s.y,s.z,s.w,s.h,vp,eye[0],eye[2]));scene.glows.forEach(s=>texQuad(s.texture,s.x,s.y,s.z,s.w,s.h,vp,eye[0],eye[2]));}app.players.forEach((p,i)=>{if(app.camMode==='first'&&i===app.active)return;(()=>{let dx=eye[0]-p.x,dz=eye[2]-p.z,l=Math.hypot(dx,dz)||1;texQuad(scene.faces[i],p.x+dx/l*.375,2.19,p.z+dz/l*.375,.76,.96,vp,eye[0],eye[2])})()});gl.depthMask(true);
}
function update(dt){app.clock+=dt;const p=app.players[app.active];app.playerMotion={dx:0,dz:0};if(app.started&&!app.busy){let f=Number(app.move.forward)-Number(app.move.backward)-app.joystick.y,r=Number(app.move.right)-Number(app.move.left)+app.joystick.x,scale=Math.hypot(f,r);if(scale){f/=scale;r/=scale;let speed=9*dt,dx=(-Math.sin(app.camYaw)*f+Math.cos(app.camYaw)*r)*speed,dz=(-Math.cos(app.camYaw)*f-Math.sin(app.camYaw)*r)*speed;function collide(x,z){if(app.interior)return Math.abs(x)>7.3||Math.abs(z)>7.3;if(Math.abs(x)>995||Math.abs(z)>995)return true;if(app.realCityVisible)return false;if(typeof shibuyaCollision==='function'&&shibuyaCollision(x,z))return true;for(let bx of [-36,-12,12,36])for(let bz of [-36,-12,12,36])if(Math.abs(x-bx)<8.9&&Math.abs(z-bz)<8.9)return true;return false}if(!collide(p.x+dx,p.z+dz)){p.x+=dx;p.z+=dz;app.playerMotion={dx,dz}}}}if(app.autoMove){const m=app.autoMove;m.elapsed+=dt;const t=clamp(m.elapsed/m.duration,0,1),walk=t*m.steps,index=Math.min(m.steps-1,Math.floor(walk)),subt=walk-index,start=index===0?m.start:route[m.oldPos+index],end=route[Math.min(MAXPOS,m.oldPos+index+1)];const smooth=subt*subt*(3-2*subt);p.x=start[0]+(end[0]-start[0])*smooth;p.z=start[1]+(end[1]-start[1])*smooth;if(t>=1){p.x=route[p.pos][0];p.z=route[p.pos][1];app.autoMove=null;onLanding(p,m.steps)}}updateArea();}
function render(t){requestAnimationFrame(render);if(t-(scene.lastTime||0)<30)return;let dt=Math.min(.045,Math.max(0,(t-scene.lastTime)/1000||.016));scene.lastTime=t;update(dt);if(!app.realCityVisible)drawCity(dt);drawMiniMap();}
function spin(){if(!app.started||app.busy||app.spinning||app.players[app.active].finished)return;const p=app.players[app.active];let step=rand(1,8);app.wheelStop=step;app.busy=true;app.spinning=true;updateHUD();const idx=step-1,full=Math.PI*2,sector=full/8,baseAngle=-idx*sector-sector/2,rot0=app.spinAngle;let delta=full*5+((baseAngle-rot0)%full+full)%full;let start=performance.now();const duration=1750;function tick(now){let k=clamp((now-start)/duration,0,1),ease=1-Math.pow(1-k,4);app.spinAngle=rot0+delta*ease;drawWheel();if(k<1){requestAnimationFrame(tick)}else{app.spinning=false;app.spinAngle=baseAngle%full;drawWheel();const old=p.pos;const target=Math.min(MAXPOS,p.pos+step);p.pos=STOP_POS.find(k=>k>old&&k<=target)??target;let actual=p.pos-old;paydaysBetween(p,old,p.pos);p.turns++; p.log='ルーレット '+step+'マス / '+p.pos+'マス目';caption('運命の数字は '+step+'。'+p.name+'は人生を進む。');toast('運命の出目：'+step+'マス');updateHUD();app.autoMove={player:app.active,start:[p.x,p.z],oldPos:old,steps:Math.max(1,actual),elapsed:0,duration:Math.max(.9,Math.min(2.3,.8+actual*.16))};if(!actual){app.autoMove=null;onLanding(p,step)}}}requestAnimationFrame(tick)}
function drawWheel(){let canvas=$('#wheel'),ctx=canvas.getContext('2d'),S=canvas.width,R=S/2;ctx.clearRect(0,0,S,S);ctx.save();ctx.translate(R,R);ctx.rotate(app.spinAngle);let colors=['#a34046','#1d303c','#a34046','#1d303c','#a34046','#1d303c','#a34046','#1d303c'];for(let i=0;i<8;i++){let a=-Math.PI/2+i*Math.PI/4,b=a+Math.PI/4;ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,R-8,a,b);ctx.closePath();ctx.fillStyle=colors[i];ctx.fill();ctx.strokeStyle='#cbb89a';ctx.lineWidth=1.4;ctx.stroke();ctx.save();ctx.rotate((a+b)/2+Math.PI/2);ctx.translate(0,-R*.75);ctx.fillStyle='#f9f6e9';ctx.font='bold 25px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(String(i+1),0,0);ctx.restore()}ctx.beginPath();ctx.arc(0,0,R-7,0,Math.PI*2);ctx.lineWidth=10;ctx.strokeStyle='#ae8b60';ctx.stroke();ctx.beginPath();ctx.arc(0,0,R-18,0,Math.PI*2);ctx.lineWidth=1.5;ctx.strokeStyle='#efe1c8';ctx.stroke();ctx.restore();}
function drawMiniMap(){if(app.interior)return;let c=$('#mapCanvas'),ctx=c.getContext('2d'),w=c.width,h=c.height;ctx.clearRect(0,0,w,h);ctx.fillStyle='#07101a';ctx.fillRect(0,0,w,h);const range=Math.max(70,Math.abs(app.players[app.active].x)+20,Math.abs(app.players[app.active].z)+20);const X=x=>(x+range)/(2*range)*w,Z=z=>(z+range)/(2*range)*h;ctx.strokeStyle='#536571';ctx.lineWidth=7;for(let n of [-48,-24,0,24,48]){ctx.beginPath();ctx.moveTo(X(n),Z(-63));ctx.lineTo(X(n),Z(63));ctx.stroke();ctx.beginPath();ctx.moveTo(X(-63),Z(n));ctx.lineTo(X(63),Z(n));ctx.stroke()}ctx.fillStyle='#1a2b3b';for(let x of [-36,-12,12,36])for(let z of [-36,-12,12,36])ctx.fillRect(X(x-8),Z(z-8),X(16)-X(0),Z(16)-Z(0));ctx.strokeStyle='#cf7775';ctx.lineWidth=1.2;ctx.setLineDash([3,3]);ctx.beginPath();route.forEach((p,i)=>i?ctx.lineTo(X(p[0]),Z(p[1])):ctx.moveTo(X(p[0]),Z(p[1])));ctx.stroke();ctx.setLineDash([]);areas.forEach(a=>{ctx.fillStyle=a.name==='casino'?'#e7bf77':a.name==='market'?'#d97e9f':'#76cad3';ctx.fillRect(X(a.x)-3,Z(a.z)-3,6,6)});app.players.forEach((p,i)=>{ctx.beginPath();ctx.arc(X(p.x),Z(p.z),i===app.active?5.2:4,0,Math.PI*2);ctx.fillStyle=i===0?'#ed626a':'#68d6d6';ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=1;ctx.stroke()})}
function toggleCamera(){app.camMode=app.camMode==='third'?'first':'third';$('#cameraBtn').textContent=app.camMode==='first'?'◌':'◉';toast(app.camMode==='first'?'一人称視点：街の中を見回そう':'三人称視点：キャラクター表示');}
function initControls(){drawWheel();$('#startBtn').onclick=()=>{app.started=true;$('#intro').classList.add('hidden');caption('AIはあなたの出生情報を記録した。だが、人生は自分で選べる。');updateHUD();toast('プレイヤー1の人生が始まる');};$('#spinBtn').onclick=spin;$('#spinWheelArea').onclick=spin;$('#spinWheelArea').addEventListener('keydown',e=>{if(e.code==='Enter'){e.preventDefault();spin()}});$('#casinoBtn').onclick=()=>casinoModal();$('#careersBtn').onclick=showJobsView;$('#financeBtn').onclick=()=>financeModal();$('#moveCasinoBtn').onclick=teleportCasino;$('#helpBtn').onclick=modalInfo;$('#interactBtn').onclick=actionAtZone;$('#fullscreenBtn').onclick=()=>{if(!document.fullscreenElement)document.documentElement.requestFullscreen?.();else document.exitFullscreen?.()};$('#mapToggle').onclick=()=>$('#minimap').classList.toggle('hidden');$('#cameraBtn').onclick=toggleCamera;$('#mobileCameraBtn').onclick=toggleCamera;$('#mobileInteractBtn').onclick=()=>{if(!app.started||app.modalOpen)return;const a=nearestArea(app.players[app.active]);if(a)actionAtZone();else toast('施設に近づくと調べられます');};
 let down=false,prevX=0,prevY=0;worldCanvas.addEventListener('pointerdown',e=>{down=true;prevX=e.clientX;prevY=e.clientY;worldCanvas.setPointerCapture?.(e.pointerId)});worldCanvas.addEventListener('pointermove',e=>{if(!down)return;let dx=e.clientX-prevX,dy=e.clientY-prevY;prevX=e.clientX;prevY=e.clientY;app.camYaw-=dx*.006;app.camPitch=clamp(app.camPitch+dy*.002,-.38,.58);if(Math.abs(dx)+Math.abs(dy)>3)$('#swipeHint').classList.add('dismissed')});worldCanvas.addEventListener('pointerup',()=>down=false);worldCanvas.addEventListener('pointercancel',()=>down=false);
 worldCanvas.addEventListener('wheel',e=>{app.camDist=clamp(app.camDist+Math.sign(e.deltaY)*.75,5,20)},{passive:true});const keyMap={KeyW:'forward',ArrowUp:'forward',KeyS:'backward',ArrowDown:'backward',KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right'};document.addEventListener('keydown',e=>{if(e.target.matches('input,select,textarea'))return;if(keyMap[e.code]){app.move[keyMap[e.code]]=true;e.preventDefault()}if(e.code==='KeyV')toggleCamera();if(e.code==='KeyE'&&!app.modalOpen)actionAtZone();if(e.code==='Space'&&!app.modalOpen){e.preventDefault();spin()}if(e.code==='Escape'&&app.modalOpen){closeModal()}});document.addEventListener('keyup',e=>{if(keyMap[e.code])app.move[keyMap[e.code]]=false});window.addEventListener('blur',()=>Object.keys(app.move).forEach(k=>app.move[k]=false));
 // An analogue touch joystick; desktop keyboard movement stays fully available.
 const joy=$('#joystick'),thumb=$('#joystickThumb');let joyPointer=null;
 function joystickSet(e){const box=joy.querySelector('.joystick-ring').getBoundingClientRect(),cx=box.left+box.width/2,cy=box.top+box.height/2,radius=box.width*.32;
   let x=(e.clientX-cx)/radius,y=(e.clientY-cy)/radius,m=Math.max(1,Math.hypot(x,y));x/=m;y/=m;
   // Small deadzone prevents unintentional drift.
   if(Math.hypot(x,y)<.12){x=0;y=0;}
   app.joystick.x=x;app.joystick.y=y;thumb.style.transform=`translate(${x*radius}px,${y*radius}px)`;}
 function joystickReset(){joyPointer=null;app.joystick.x=0;app.joystick.y=0;thumb.style.transform='translate(0,0)'}
 joy.addEventListener('pointerdown',e=>{e.preventDefault();if(joyPointer!==null)return;joyPointer=e.pointerId;joy.setPointerCapture?.(e.pointerId);joystickSet(e)});
 joy.addEventListener('pointermove',e=>{if(e.pointerId===joyPointer){e.preventDefault();joystickSet(e)}});
 ['pointerup','pointercancel','lostpointercapture'].forEach(k=>joy.addEventListener(k,e=>{if(joyPointer===e.pointerId)joystickReset()}));
 window.addEventListener('blur',joystickReset);
 if(window.matchMedia('(pointer: coarse)').matches||window.innerWidth<=700){$('#minimap').classList.add('hidden');}
 let loaded=load();if(loaded){$('#startBtn').innerHTML='保存した人生を再開する <span>▶</span>';$('#intro .intro-foot').textContent='前回のプレイを再開します。新しい人生はゲームクリア後に開始できます。';}updateHUD();}
initControls();sceneSetup();
