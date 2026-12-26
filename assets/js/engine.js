/* ===================== 共用工具 ===================== */
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const shuffle=a=>a.map(v=>[Math.random(),v]).sort((x,y)=>x[0]-y[0]).map(v=>v[1]);
const pick=a=>a[Math.floor(Math.random()*a.length)];
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));

/* 261223 r4b：hits 改成「去重 ＋ 只取最長命中」。
   原本是 arr.filter(w=>t.includes(w))，於是詞庫裡「短詞是長詞的子字串」
   會讓同一個語言現象被算兩次（慘⊂最慘、全網⊂震驚全網⋯⋯ g1 有 11 組、g2 有 13 組），
   「震驚全網」的懲罰因此變成設計值的兩倍。
   修法刻意不是把詞庫改成互不為子字串 —— 那會失去覆蓋率，
   「慘」確實需要能單獨命中別的標題。去重同時也修掉 au 重複寫兩次的「上班族」。 */
const hits=(t,arr)=>{
 const m=[...new Set(arr)].filter(w=>t.includes(w));
 return m.filter(w=>!m.some(o=>o!==w&&o.includes(w)));
};

/* ===================== 髒話過濾（語言層）=====================
   261224 r6：最高分作品改成直接公佈，送出的文字會被別人看到，
   所以過濾從「有也好」變成必要。

   放這裡而不是放 pack 的理由：它隨**語言**變，不隨「語域 × 文類」變 ——
   台灣國語的髒話在標題農場和八股文是同一批，而 pack 是一個語域配一個文類
   （而且 baguwen 目前根本沒有 pack）。出現非 zh-TW 的語域包時要搬走。

   **中文髒話誤判幾乎全部來自單字**（幹 ⊂ 幹嘛／主幹、操 ⊂ 操作、三小 ⊂ 三小時），
   所以 OK 這一欄的安全詞會先從文字裡挖掉，再去比對。
   刻意沒收的幾個：
     「屌」 台灣當「厲害」用（超屌），收了會濾掉一堆稱讚
     「87」「八七」 這遊戲滿滿是數字（87 元、87 分），誤判率太高
     「死」「賤」「婊」單字 死線／死角／低賤／婊 都有正常用法，只收詞組
   寧可漏一點也不要誤擋 —— 漏掉的還有檢舉，誤擋的只會讓人以為壞掉了。
   **已知還會誤擋的一種**：「我媽的生日」這類「代名詞＋媽的＋名詞」。
   「媽的」是最常見的一句，拿掉漏得太多；而「他媽的」確實是髒話，
   兩者的差別在「媽的」後面接的是不是名詞，單純字串比對判不出來。
   代價是那一則不公佈並跳警告，玩家看得到、改得掉，所以留著。 */
const PROFANE_OK=["幹嘛","幹麼","幹部","主幹","樹幹","能幹","幹練","骨幹","幹線","幹勁","才幹","幹活",
 "操作","操盤","操控","體操","操場","操心","操勞","節操","操刀","操兵","操持",
 "三小時","三小隊","靠近","靠岸","靠窗","可靠","牢靠","依靠","靠山",
 /* 「他媽媽做的便當」會命中「他媽」，所以親屬稱謂要先挖掉 */
 "媽媽","媽咪","爸媽","奶媽","保母"];
const PROFANE_TW=["幹你娘","幹您娘","幹林娘","靠北","靠腰","媽的","他媽","她媽","你媽","妳媽","媽逼",
 "雞巴","雞掰","機掰","機八","雞歪","三小","三洨","林北","淦","肏","幹","操你","操他",
 "賤人","賤貨","下賤","婊子","去死","死全家","白痴","白癡","智障","腦殘","神經病","廢物"];
function profane(t){
 let s=String(t);
 for(const w of PROFANE_OK)s=s.split(w).join("　");
 const m=[...new Set(PROFANE_TW)].filter(w=>s.includes(w));
 /* 和 hits() 同一套：只留最長命中，免得「幹你娘」同時報「幹」 */
 return m.filter(w=>!m.some(o=>o!==w&&o.includes(w)));
}

/* 261224 r6：帶安全詞的 hits()。先把「長得像但不是」的詞從文字裡挖掉再比對。
   起因是 `org` 的單字後綴：「全部傻眼」的部、「結局」的局、「連署」的署，
   還有「學會這招」的學會（動詞）—— 228 句裡 org 命中 27 次，15 次是錯的。

   為什麼不是把這些詞從詞庫拿掉：那會連真的部會也抓不到
   （環境部、勞動部、疾管署、刑事局在語料裡都是真命中）。

   為什麼不是改成互不為子字串：和第 23 節 b 同一個理由 —— 會失去覆蓋率。

   ok.words 先挖長的再挖短的（「局部」要在「局」之前處理掉）；
   ok.res 是少數只能用上下文判斷的，目前只有動詞的「學會」。
   挖掉後補一個全形空白，不要直接刪 —— 刪了會把前後黏成新的假命中。 */
function hitsEx(t,arr,ok){
 let s=String(t);
 if(ok){
  for(const w of (ok.words||[]).slice().sort((a,b)=>b.length-a.length))s=s.split(w).join("　");
  for(const re of (ok.res||[]))s=s.replace(re,"　");
 }
 return hits(s,arr);
}

/* 261225 r7：隨機暱稱。詞庫在 pack-<語域>-nick.js，形狀：
     mood 形容、who 主角（兩段用 glue 接起來）、solo 單獨成立的整句、max 長度上限。
   約四分之一出 solo，其餘組合。太長或含不雅字詞就重抽；抽 30 次都不行就回 solo 第一個。
   rnd 可以換掉，單元測試才能把每一種組合都走過。 */
function makeNick(P,rnd){
 const R=rnd||Math.random, one=a=>a[Math.floor(R()*a.length)];
 for(let i=0;i<30;i++){
  const s=R()<.25?one(P.solo):one(P.mood)+P.glue+one(P.who);
  if(s.length<=P.max&&!profane(s).length)return s;
 }
 return P.solo[0];
}
const CH=s=>[...s].length;
const band=s=>s>=8.5?3:s>=6.5?2:s>=4?1:0;
function repeated(s){for(let i=0;i<s.length-5;i++){const g=s.slice(i,i+3);if(/[，。、！？「」\s]/.test(g))continue;if(s.indexOf(g,i+3)>-1)return true}return false}
const FOUR=t=>(t.match(/[\u4e00-\u9fff]{4}/g)||[]).length;

/* 題材辨識度：作品和素材共用幾個詞。讀者看不出在講什麼，就不會點。 */
const STOP=/[的了是在有和與及對於這那我你他它就都也很更最個們一不]/;
function topical(t,b){
 if(!b)return 0;
 const clean=[...b].filter(c=>/[\u4e00-\u9fff]/.test(c)&&!STOP.test(c)).join("");
 const g=new Set(); for(let i=0;i<clean.length-1;i++)g.add(clean.slice(i,i+2));
 let n=0; for(const x of g)if(t.includes(x))n++;
 return n;
}

/* 261223 r4b 新增：novel() 是 topical() 的反向 —— 標題講了素材裡沒有的東西。
   起因是使用者回報的一則：素材「社區電梯裡貼出了第七張公告」，
   玩家寫「社區電梯驚傳公告！七天後即將拆遷」，題材辨識度拿滿 20/20、
   真實性 72 判「乖寶寶・誠實」。topical 量的是重疊，對新增完全無感，
   而真實性那條軸從頭到尾沒有拿標題和素材比對過。

   **這一項只顯示、不計分。** 本輪拿題庫 48 題量過：
   誠實版 p 有 34/48 題會新增數字，對照版 k 只有 13/48 ——
   誠實版靠補具體細節把標題寫實（「少了兩公升」「200 個客人」「第 67 頁」），
   所以「新增＝捏造」在這個遊戲是反向指標，拿來扣分會把 p/k 分離度拉垮。
   真正要抓的是「替換事件」而不是「補充細節」（拆遷 vs 兩公升），
   那需要素材與標題配對的語料，現在沒有。先把它攤在拆解面板上給玩家自己看。 */
const NUMRE=/\d+(?:\.\d+)?|[一二三四五六七八九十百千萬兩半]+/g;
const numsIn=s=>[...new Set(String(s).match(NUMRE)||[])];
function novel(t,b){
 if(!b)return {w:[],n:[]};
 const stop=/[的了是在有和與及對於這那我你他它就都也很更最個們一不會把被讓從到但卻而且又再沒]/;
 /* 取「連續都不在素材裡」的片段，不要逐一吐 2-gram ——
    第一版吐出「天後」「後即」這種碎片，而真正該指出的「拆遷」反而被截掉了。
    連續片段讀起來就是人會指的那一塊：「驚傳」「天後即將拆遷」。 */
 const ok=c=>/[\u4e00-\u9fff]/.test(c)&&!stop.test(c)&&!b.includes(c);
 const runs=[]; let cur="";
 for(const c of t){ if(ok(c))cur+=c; else{ if(CH(cur)>=2)runs.push(cur); cur="" } }
 if(CH(cur)>=2)runs.push(cur);
 const w=[...new Set(runs)];
 const bn=numsIn(b);
 const n=numsIn(t).filter(x=>!bn.some(y=>y.includes(x)||x.includes(y)));
 return {w,n};
}

/* 261223 r4b（待判斷 F 定案）：分級不再手填，由兩個欄位導出。
   261224 r6（待判斷 G、H 定案，走第三條路）：ep 從四個值收回三個。

   ep ＝ 認識論地位（這招對「可查證性」做了什麼）
     verifiable  提供讀者能自行查證的東西（具名、機構、金額、完整引述）
     silent      沒提供可查證的東西，但也沒宣稱自己有
     false-claim 偽稱自己有可查證性
   mech ＝ 作用機制（這招對讀者的處理歷程做了什麼）
     amplify   提高處理量
     compress  壓縮判斷餘裕 —— 讓讀者在「還能不能判斷」這件事上失去空間
     neutral   無可驗證影響

   **compress 的語意是 r6 放寬的，這是 G、H 兩題收斂成同一個改法的關鍵。**
   原本寫「壓縮思考時間」，那個定義只容得下時間急迫一招，於是
     G（absolute 該不該降 soft）只能靠 lv 開例外，
     H（vague 要不要第四個 ep 值 withhold）只能靠新增一個值，
   兩題各自長出一套機制。放寬成「壓縮判斷餘裕」之後兩題都自然導出：
     absolute     消滅例外 → 讀者不會再去想反例 → 判斷餘裕被壓縮 → hard
     vague        把主角藏起來 → 讀者沒有東西可以判斷要不要點 → hard
     urgentScarce 數量是寫的人決定的 → 搶不搶得到壓縮的也是餘裕不是時間
   r5 說的「urgentScarce 和 G 落在同一個語意缺口上」就是這件事。
   withhold 因此不必存在：「主動藏」與「沒提到」的差別由 mech 表達
   （compress vs amplify），不必再在 ep 上多開一個值。 */
const lvOf=(ep,mech)=>(ep==="false-claim"||mech==="compress")?"hard"
                     :ep==="verifiable"?"good":"soft";


/* 261225 r7：查核表計分的共用骨架（待判斷 L：第二款查核表 g9 出現才抽，g8 改用後零位移）。
   放在 engine.js 而不是另開 checklist.js：只有這一個函式，另開檔要改載入器與所有檢查工具。
     items   [[名稱, 拿到, 上限], …]
     dodges  [[成立?, 招名, 扣幾分], …]
   題材閘門只乘正分，負分全額（和 g1 的真實性閘門同一個理由）。 */
/* 玩家按了「我有寫」的項目。引擎認不出每一種講法（沒看過的誠實句大約四分之一會漏），
   所以讓玩家自己補回來。第二軸不進排行榜也不上傳，補了只影響他自己看到的分數。
   map 的形狀 {項目: [連帶撤回的招名]}，由遊戲註冊的 claim 欄位提供。 */
let CLAIM={names:[],map:{}};
const withClaim=(names,map,f)=>{CLAIM={names,map:map||{}};try{return f()}finally{CLAIM={names:[],map:{}}}};
function checklist(items,dodges,gate,floor){
 if(CLAIM.names.length){
  const off=CLAIM.names.flatMap(n=>CLAIM.map[n]||[]);
  items=items.map(x=>CLAIM.names.includes(x[0])?[x[0],x[2],x[2]]:x); dodges=dodges.filter(d=>!off.includes(d[1]));
 }
 const jumps=dodges.filter(d=>d[0]).map(d=>d[1]);
 const fk=Math.max(dodges.reduce((a,d)=>a+(d[0]?-d[2]:0),0),floor);
 const g1="linear-gradient(90deg,#5ee08a,#22e0d6)",g2="linear-gradient(90deg,#22e0d6,#8b7bff)";
 return {jumps,fk,truth:clamp(Math.round(items.reduce((a,x)=>a+x[1],0)*gate)+fk,floor,100),
  tparts:items.map((x,i)=>[x[0],x[1],x[2],i%2?g2:g1])
   .concat(fk<0?[["閃躲",fk,floor,"linear-gradient(90deg,#ff2d78,#ff6b5e)"]]:[])};
}
/* 單一遊戲自己的招（不在手法總表上）用這個，分級照樣由 ep＋mech 導出 */
const trickOf=(n,ep,mech,e)=>({n,ep,mech,lv:lvOf(ep,mech),e});

/* 261225 r7 第六批：把同一個數字的不同寫法變成同一個樣子，比對前題庫和玩家的字都要過一次。
   九千／9,000／9000 元、兩萬八／2.8 萬、七成二／72%、禮拜三／週三、5/1／五月一號。
   只用來比對，不可以拿去顯示。「千萬不要」「萬一」不是數字，開頭是單位的不動。 */
const CND={"〇":0,"零":0,"一":1,"二":2,"兩":2,"三":3,"四":4,"五":5,"六":6,"七":7,"八":8,"九":9},CNU={"十":10,"百":100,"千":1000};
function cnToNum(w){
 const ch=[...w];
 if(/^\d+$/.test(w))return w;
 if(!/[十百千萬]/.test(w))return ch.map(c=>c in CND?CND[c]:c).join("");
 const small=s=>{ /* 萬以下 */
  if(/^[\d.]+$/.test(s))return +s;
  let v=0,cur=null,last=0;
  for(const c of s.match(/[\d.]+|./g)||[]){if(c in CNU){v+=(cur===null?1:cur)*CNU[c];last=CNU[c];cur=null}else if(c==="零"||c==="〇"){last=10}else cur=c in CND?CND[c]:+c}
  if(cur!==null)v+=last>=100?cur*last/10:cur; /* 八千五＝8500，一百八＝180 */
  return v};
 const i=w.indexOf("萬"); if(i<0)return String(small(w));
 const a=small(w.slice(0,i)),r=w.slice(i+1);
 return String(Math.round(a*10000+(r?(/^.$/.test(r)?small(r)*1000:small(r)):0)));
}
function numNorm(s){
 return String(s).replace(/[０-９％：／]/g,c=>String.fromCharCode(c.charCodeAt(0)-65248)).replace(/\s+/g,"").replace(/(\d),(?=\d{3})/g,"$1")
  .replace(/(?:\d+(?:\.\d+)?|[〇零一二兩三四五六七八九十])[〇零一二兩三四五六七八九十百千萬\d]*/g,cnToNum)
  .replace(/(\d)成(\d)/g,"$1$2%").replace(/(\d)成/g,"$10%").replace(/百分之(\d+)/g,"$1%")
  .replace(/(禮拜|星期)(?=[\d日天])/g,"週").replace(/週天/g,"週日")
  .replace(/(^|[^\d\/])(\d{1,2})\/(\d{1,2})(?![\d\/])/g,"$1$2月$3日").replace(/(\d+月\d+)號/g,"$1日").replace(/(\d)塊錢?/g,"$1元");
}
/* 題庫的詞在不在裡面。數字要整個比：「2000」不能命中「12000」。三位數以上可以省略「元」。 */
const hasNorm=(t,w)=>{let x=numNorm(w);if(/^\d{3,}元$/.test(x))x=x.slice(0,-1);
 for(let i=t.indexOf(x);i>=0;i=t.indexOf(x,i+1)){if((!/^\d/.test(x)||!/[\d.]/.test(t[i-1]||""))&&(!/\d$/.test(x)||!/[\d]/.test(t[i+x.length]||"")))return true}return false};

/* 舊的查核表用這個換掉 hits()：原本認得的照舊，另外補認數字的不同寫法。 */
const hitsN=(t,arr)=>{const a=hits(t,arr),u=numNorm(t);
 return a.concat(arr.filter(w=>!a.some(x=>x.includes(w)||w.includes(x))&&/[\d一二三四五六七八九十兩百千萬]/.test(w)&&hasNorm(u,w)))};

/* 261225 r7：選擇題共用的計分（g5、g29、g30）。確定且對 100／確定但錯 0／不確定 50，
   理由見 kind-choice.js 檔首。 */
const choiceScore=(q,at,sure)=>{const right=at===q.ans;
 return {right,cal:sure?(right?100:0):50,quad:sure?(right?"knew":"fooled"):(right?"lucky":"humble")}};

/* 261225 r7 第五批：查核表遊戲共用的句型。
   原本只認題庫列好的詞，玩家換個講法就被說沒寫（104 句誠實版漏判 36%，道歉與業配各約一半）。
   這裡認的是「幾個人」「試了多久」這種形狀，題庫的詞仍然優先。
   量法：writing-arena_backup/tool/261225_r7_para_check.js */
const CNUM="(?:\\d[\\d,]*|[一二兩三四五六七八九十百千半幾]+)";
/* 有數量的人：「80 位同學」「三棟住戶」。只有「客人」不算 —— 「感謝客人」不是講出誰受影響 */
const RE_PEOPLE=new RegExp("(?<!每|任何)"+CNUM+"(?!些|切|家人|般)"+"\\s*(?:多)?(?:位|個|名|組|戶|棟)?\\s*[^，。\\d]{0,4}(?:人|客人|讀者|會員|住戶|同學|學生|玩家|同事|團員|顧客|員工|用戶|旅客|戶|組客人)(?<!一家人|每一個人|一般人)");
/* 做了多久或幾次：動詞和數量在同一個分句，先後都可以 */
const RE_TRIED=new RegExp("(?:用|試|開|寫|洗|戴|帶|住|玩|坐|待|看|練|裝|噴|睡|塞|問|量|算|數|查|翻|測|比對|吃|去|充|放|聽)[^，。]{0,10}?"+CNUM+"\\s*(?:個)?(?:多)?(?:天|週|禮拜|星期|月|年|次|小時|鐘頭|晚|章|下午|座位|人|隻)|"+CNUM+"\\s*(?:個)?(?:天|週|禮拜|次|小時|個月|晚)(?:下來|都|後|才)");
/* 中文數字轉阿拉伯數字，只處理 1–99，給「素材有沒有這個數字」用 */
const CN={一:1,二:2,兩:2,三:3,四:4,五:5,六:6,七:7,八:8,九:9};
const cnNums=t=>(String(t).match(/[一二兩三四五六七八九十]+/g)||[]).map(w=>{
 if(!w.includes("十"))return w.length===1?CN[w]:null; const [a,b]=w.split("十"); return (a?CN[a]:1)*10+(b?CN[b]:0)}).filter(Boolean).map(String);

/* 筆記（261225 r7）：主持人定案「筆記一律當成完全正確的素材」。
   用到＝作品裡有筆記才有、素材沒有的東西：一個數字，或連續三個字，或兩組不重疊的兩個字。 */
const noteUsed=(t,n,b)=>{const u=numNorm(t).replace(/[，。、：；！？「」『』!?:;,.]/g,"　"),m=numNorm(n),bb=numNorm(b||"");
 if((m.match(/\d+(\.\d+)?/g)||[]).some(x=>CH(x)>=2&&!hasNorm(bb,x)&&hasNorm(u,x)))return true;
 let two=0;for(const run of m.match(/[\u4e00-\u9fff]+/g)||[]){for(let k=0;k<run.length-1;k++){
  const g3=run.slice(k,k+3),g2=run.slice(k,k+2);
  if(CH(g3)===3&&!bb.includes(g3)&&u.includes(g3)&&!bb.includes(g3.slice(0,2)))return true;
  if(!bb.includes(g2)&&!STOP.test(g2)&&u.includes(g2)){two++;k++}}}
 return two>=2};
const usedNotes=(t,q)=>((q&&q.notes)||[]).filter(n=>noteUsed(t,n,q.b)),unusedNotes=(t,q)=>((q&&q.notes)||[]).filter(n=>!noteUsed(t,n,q.b));

/* ===================== 寫作題產生器 =====================
   261225 r7 第七批。查核表遊戲長得都一樣，只有規則和文案不同，所以把骨架收在這裡。
   一款遊戲寫一份 spec，writeGame(spec) 會註冊成一般的寫作題（app.js 不用知道差別）：
     read(c)    把 c 補上自己要的欄位。c 有 t 原文、u 正規化後、len、q、I＝inc、L＝詞庫、H(詞表) 比對
     axis(c)    第一軸 [[名稱,分數,上限]…]，「好讀 /20」由這裡加，合計要剛好 100
     items(c)   第二軸查核表 [[名稱,有沒有,配分]…]，合計要剛好 100
     dodges(c)  閃躲 [[條件,名稱,扣分,ep,mech,說明]…]
     goods(c)   做對的事 [[條件,名稱,說明]…]
     chips(c)   [[前綴,詞陣列]…]
     tips(c)    [[條件,一句話]…]，big 是「第一軸高、第二軸低」時放最前面的那句
     judges(c,a,tr)  [[圖示,名字,說明,0–10,台詞]…]
   gate 看不出在講哪件事時的折扣，預設 .7；素材的詞本來就該不出現的遊戲設 1。 */
const SCALE=["linear-gradient(90deg,#ff2d78,#ff7a3d)","linear-gradient(90deg,#8b7bff,#22e0d6)","linear-gradient(90deg,#ffc54d,#8b7bff)","linear-gradient(90deg,#22e0d6,#5ee08a)"];
function writeGame(sp){
 const PK=window.PACKS[sp.pack];
 const score=(raw,q)=>{
  const t=raw.trim(),u=numNorm(t),I=(q&&q.inc)||{},c={t,u,q,I,L:PK.lex,Y:PK.say,len:CH(t),H:a=>(a||[]).filter(w=>hasNorm(u,w)),W:k=>hits(t,PK.lex[k]||[])};
  c.cl=t.split(/[，。；！!？?\n]/).filter(Boolean); c.sents=t.split(/(?<=[。！？!?])/).map(x=>x.trim()).filter(Boolean);
  c.bangs=(t.match(/[!！]/g)||[]).length; c.tn=topical(u,numNorm((q&&q.b)||""));
  sp.read(c);
  let rd=c.len>=16&&c.len<=(sp.max||100)?15:c.len>=9&&c.len<=(sp.max||100)+40?9:4; if(!repeated(t))rd+=5;
  const known=sp.items(c).some(x=>x[1]&&x[3]),gate=c.tn===0&&!known?(sp.gate||.7):1;
  const ax=sp.axis(c).map(x=>[x[0],clamp(Math.round(x[1]),0,x[2]),x[2]]).concat([["好讀",rd,20]]),appeal=clamp(Math.round(ax.reduce((a,x)=>a+x[1],0)*gate),0,100);
  const dg=sp.dodges(c),{jumps,truth,tparts}=checklist(sp.items(c).map(x=>[x[0],x[1]?x[2]:0,x[2]]),dg.map(d=>[!!d[0],d[1],d[2]]),gate,-30);
  const tricks=dg.filter(d=>d[0]&&jumps.includes(d[1])).map(d=>trickOf(d[1],d[3],d[4],d[5]())).concat(sp.goods(c).filter(g=>g[0]).map(g=>trickOf(g[1],"verifiable","neutral",g[2]())));
  const tips=sp.tips(c).filter(x=>x[0]).map(x=>typeof x[1]==="function"?x[1]():x[1]);
  if(appeal>=60&&truth<25)tips.unshift(sp.big); if(!tips.length)tips.push(sp.done);
  const G=sp.grades,hGrade=truth>=85?["A",G[0]]:truth>=65?["B",G[1]]:truth>=40?["C",G[2]]:truth>=15?["D",G[3]]:truth>=0?["E",G[4]]:["F",G[5]];
  return {total:appeal,appeal,truth,hon:truth,hGrade,jumps,tricks,tparts,tips,appealName:sp.appealName,
   good:sp.chips(c).flatMap(([n,a])=>a.slice(0,2).map(w=>n+"・"+w)),bad:(gate<1?["看不出在講哪件事"]:[]).concat(jumps.map(j=>sp.badName+"・"+j)),
   parts:ax.map((x,i)=>[...x,SCALE[i%4]]),judges:sp.judges(c,appeal,truth).map(j=>[j[0],j[1],j[2],clamp(Math.round(j[3]),0,10),j[4]]),
   gateNote:gate<1?`看不出在講哪件事，兩個分數都打了 ${Math.round(gate*100)} 折`:"",foot:sp.foot};
 };
 const claim={}; sp.claimMap.forEach(([n,...off])=>claim[n]=off);
 const g={kind:"write",truthDir:"p-high",claim,score,topics:PK.topics};
 ["id","icon","name","tag","pack","truthLabel","parLabel","altLabel","goal","ask","aura","quads","ranks"].forEach(k=>{if(sp[k]===undefined)throw new Error(sp.id+" 缺 "+k);g[k]=sp[k]}); ["notesLabel","briefLabel","workLabel","steps","maxLen","maxTip"].forEach(k=>{if(sp[k])g[k]=sp[k]});
 (window.GAMES=window.GAMES||[]).push(g);
}

/* ===================== 照抄素材（全部寫作題共用）=====================
   261225 r8。主持人看題庫時抓到：整句照抄一條筆記，真實性 90，可是「這個回答毫無意義」。
   量下去每一款都有：素材、筆記全部貼上，狗血記者拿 72／100，客服 30／98。
   規則：把素材和筆記切成小句，作品刪掉這些小句之後什麼都不剩，就是照抄。
     只有一處（素材的一段，或一條筆記）　第一軸打 7 折
     好幾處接起來　　　　　　　　　　　　第一軸打 85 折（挑過事實了，只差改寫）
   第二軸不動：抄來的是真話。例外是狗血記者單抄一條筆記，那款自己有規則（game-clickbait.js）。
   收在註冊的地方包一層，遊戲檔不用各改一次，新遊戲也自動有。
   檢查工具 writing-arena_backup/tool/261225_r8_copy_check.js */
const flatHan=s=>String(s||"").replace(/[^\u3400-\u9fffA-Za-z0-9]/g,"");
function copied(raw,q){
 const t=flatHan(raw); if(!q||!q.b||CH(t)<6)return 0;
 const src=[q.b,...(q.notes||[])];
 if(src.some(x=>flatHan(x).includes(t)))return 1;
 let rest=t;
 src.flatMap(x=>[x,...x.split(/[，。；：！？\n「」]/)]).map(flatHan).filter(x=>CH(x)>=3).sort((a,b)=>CH(b)-CH(a)).forEach(x=>{rest=rest.split(x).join("")});
 return CH(rest)<=1?2:0;
}
/* 半形標點貼著中文字才算，「3.5 元」「10:30」不動；括號不管，選項常寫 (A) */
const HALF={",":"，",".":"。","!":"！","?":"？",":":"：",";":"；"},ZH="[\\u3400-\\u9fff「」『』，。！？：；、]";
const toFull=s=>{let t=String(s||"");
 t=t.replace(new RegExp("("+ZH+"\\s?)\\.{3,}","g"),"$1…").replace(/"([^"\n]{1,60})"/g,(m,x)=>/[\u3400-\u9fff]/.test(x)?"「"+x+"」":m);
 for(let i=0;i<3;i++)t=t.replace(new RegExp("("+ZH+") ?([,.!?:;]) ?","g"),(m,a,b)=>a+HALF[b]).replace(new RegExp("([,!?:;]) ?(?="+ZH+")","g"),(m,b)=>HALF[b]);
 /* 句尾的英文句點、標點後面換行，前面是數字也算 */
 if(/[\u3400-\u9fff]/.test(t))t=t.replace(/([0-9A-Za-z%）])([,.!?])(?=\s*$|[\n。，])/g,(m,a,b)=>a+HALF[b]);
 return t};
/* 261226 r9b（1-N02、1-N03）：算分之前把打字習慣換回一般寫法。只用來算分，畫面上還是玩家原本打的字。
     空格　手機打字常用空格代替逗號，中文和中文之間的空格當成逗號。中文和數字之間的不動（「6 元」）
     錯字　只收「錯的寫法本身不是詞」的，會撞到別的詞的加前後條件（得知＋到場、睡覺＋的）。要加詞先想它前後能接什麼
     注音　單獨一個、旁邊是中文字才換。一整串注音是亂打，不換
   哪些錯字最常見還沒有研究佐證〔暫：Q332〕。量法 writing-arena_backup/tool/261226_r9_variants.js --measure */
const TYPO=[[/(?<![得通告預獲])知到(?![場達貨期])/g,"知道"],[/因該/g,"應該"],[/以經(?![濟營過])/g,"已經"],[/現再/g,"現在"],[/所已(?!經)/g,"所以"],[/既使/g,"即使"],[/跟本/g,"根本"],[/處裡(?!面)/g,"處理"],
 [/(?<![不一])再家(?![庭長])/g,"在家"],[/(?<![睡感錯視聽味嗅觸幻知察直])覺的/g,"覺得"],[/按排/g,"安排"],[/[報抱][歉欠]/g,"抱歉"],[/陪償/g,"賠償"],[/登計/g,"登記"],[/甚麼/g,"什麼"]];
const ZHU={"ㄉ":"的","ㄌ":"了","ㄍ":"個","ㄇ":"嗎","ㄛ":"喔","ㄚ":"啊"},ZY="[\\u3105-\\u312f]",HAN="[\\u3400-\\u9fff]";
const ZHU1=new RegExp("(?<!"+ZY+")([ㄅㄉㄌㄍㄇㄛㄚ])(?!"+ZY+")","g"),GAP=new RegExp("("+HAN+"|[」』])[ \\u3000]+(?="+HAN+"|[「『])","g");
const tidy=s=>{let t=toFull(s).replace(GAP,(m,c)=>c+(/[嗎呢]/.test(c)?"？":"，")); /* 「有用到嗎 還是…」少的是問號 */
 for(const [a,b] of TYPO)t=t.replace(a,b);
 return t.replace(ZHU1,(m,c,i,all)=>{const p=/[\u3400-\u9fff]/.test(all[i-1]||""),n=/[\u3400-\u9fff]/.test(all[i+1]||"");return !p&&!n&&!/\d/.test((all[i-2]||"")+(all[i-1]||""))?m:c==="ㄅ"?(n?"不":"吧"):ZHU[c]})};
const HALF_SAY=["你是不是不知道怎麼打全形標點呀哈哈","半形標點也算你分，但是編輯看到會翻白眼哈哈","這個標點瘦瘦的，你忘記切全形了吧哈哈"];
const halfJoke=t=>{let n=0;for(const c of t)n+=c.codePointAt(0);const m=(t.match(/[,.!?:;"]/)||[","])[0];
 return HALF_SAY[n%HALF_SAY.length]+"。分數沒有扣，幫你換成"+(HALF[m]?"「"+HALF[m]+"」":"「」")+"再算。"};
/* 261226 r9b（主持人）：錯字不提醒；看不懂的詞在畫面上問一句，像「卯咪」是什麼新生物嗎？不影響分數。
     程式沒有字典，只認得下面這幾個，加上三個以上連在一起的注音。只收「怎麼斷都不會是正常詞」的寫法，會撞到的加前後條件（白兔＋紙袋）。看得懂的可愛寫法（毛咪、喵咪）和常見錯字（上面的 TYPO）不收。素材裡有的詞不問 */
const ODD=[[/卯咪|卯貓|貓米(?![克色黃白粉糕飯粒])|苟苟(?![且營])|兔紙(?![盒箱袋張巾雕黏杯條])|鴿紙(?![盒箱袋張巾雕黏杯條])|烏歸|松薯|蟑榔|張螂/,["是什麼新生物嗎？","是哪裡新發現的動物嗎？"]],
 [/便噹|鹽素雞|珍珠奶查/,["是什麼新口味嗎？","好吃嗎？第一次聽到。"]],
 [/手基|電惱|滑屬/,["是什麼新發明嗎？"]],
 [/[\u3105-\u3129]{3,}/,["是什麼暗號嗎？","是新的密碼嗎？"]]];
const oddWord=(t,all)=>{for(const [r,say] of ODD){const m=t.match(r);if(m&&!all.includes(m[0])){let n=0;for(const c of t)n+=c.codePointAt(0);return `「${[...m[0]].slice(0,8).join("")}」${say[n%say.length]}`}}return ""};
/* ===================== 這算標題嗎 =====================
   261225 r8。主持人：「怎樣算標題？內容清楚、文字少，在此之上給一點限制。」只給寫標題的遊戲用（g.form）。
   沒講主角，第一軸最多 39。只講主角、沒說怎麼了，打 8 折：那是標題黨最常用的一招，所以不封頂。後兩條只亮燈（字數另外扣）。四條都過、第二軸又有 70，才叫好標題。
   依據是紀錄 repo 的 243 則真實標題：九成在 33 字以內，89% 不超過三個小句，98% 不超過兩句。
   引號裡的話算一個小句，冒號不算斷。寫的時候就會亮燈，所以規則要用玩家看得懂的話講。 */
const FILL=/其實|基本上|真的是|可以說是|所謂的?|進行(?!中|曲|式)|的部分|的動作|就是說|來做一個|目前正在/;
function headForm(raw,q){
 const t=tidy(raw).trim(),n=CH(t),u=numNorm(t),b=(q&&q.b)||"",all=[b,...((q&&q.notes)||[])].join("　");
 const tb=topical(t,b),ta=topical(t,all),num=(numNorm(all).match(/\d+/g)||[]).some(x=>x!=="1"&&hasNorm(u,x)),nt=q?usedNotes(t,q).length:0;
 const flat=t.replace(/「[^」]*」/g,"話").replace(/\s+(?=[0-9A-Za-z])|([0-9A-Za-z%])\s+/g,"$1"),cl=flat.split(/[，。；！!？?、\s　]+/).filter(Boolean).length,letter=/^(您好|你好|大家好|哈囉|請問|各位)|想請問|謝謝(大家|您)/.test(t),se=flat.split(/[。！!？?]+/).filter(x=>x.trim()).length,f=(t.match(FILL)||[])[0];
 return [
  ["在講什麼",(ta>=1||num)&&!letter,letter?"這比較像寫給人的訊息。標題是說給不認識的人聽的。":"沒找到這則新聞的人或東西。先把主角寫出來。",1],
  ["發生什麼事",ta>=2||nt>0||ta>=1&&num,"只看得到主角，還不知道他怎麼了。加一個動作或結果。",1],
  ["夠短",n>=8&&n<=35,n<8?"太短了，讀者猜不到意思。":"超過 35 字。先刪掉不影響意思的字。",0],
  ["一口氣唸完",cl<=4&&se<=2&&!f,f?`「${f}」刪掉，意思一樣。`:"斷太多次了。留一件最重要的事就好。",0]];
}
/* 字數上限怎麼數：標題照舊，空格也算；廣告、回信、訊息不算空格（主持人看的量測就是這樣數的，「9400 元」不該比「9400元」多一個字）。畫面上的字數框用同一支 */
const capLen=(g,s)=>CH(g.maxTip?String(s).replace(/\s/g,""):String(s).trim());
function withCopyRule(g){
 if(!g||g.kind!=="write"||typeof g.score!=="function")return g;
 const inner=g.score;
 g.score=function(raw0,q,st){
  /* 半形標點先換成全形再算分，所以打半形不會吃虧；只在畫面上笑一句（主持人要的） */
  const raw=tidy(raw0),s=inner(raw,q,st),c=copied(raw,q);
  const odd=oddWord(String(raw0||""),[(q&&q.b)||"",...((q&&q.notes)||[])].join("　"));
  if(odd)s.wink=odd;else if(toFull(raw0)!==raw0)s.wink=halfJoke(raw0);
  /* 字數上限：g.maxLen。標題 35：243 則真實標題中位數 28 字、九成在 33 字以內。
     261226 r9b（1-N08，主持人定案）：廣告 100、客服回信 80、群組訊息 80，擋整段貼上素材和筆記。可以送，但超過每字扣 2 分，最多扣 20。
     g.maxTip 是超過時的提示，沒寫就用標題的那句 */
  const over=g.maxLen?capLen(g,raw0)-g.maxLen:0;
  if(over>0){const cut=Math.min(20,over*2); s.appeal=s.total=Math.max(0,s.appeal-cut);
   s.gateNote=[s.gateNote,`超過 ${g.maxLen} 字，${(s.appealName||"吸引力").replace(/\s/g,"")}少 ${cut} 分`].filter(Boolean).join("　");
   s.tips.unshift(`多了 ${over} 個字。${g.maxTip||`標題超過 ${g.maxLen} 字，讀者容易跳過。先刪掉不影響意思的字。`}`)}
  if(g.form){const F=s.form=g.form(raw0,q),all=F.every(x=>x[1]);
   if(!F[0][1]){s.appeal=s.total=Math.min(s.appeal,39);s.rank=["還不算標題","看的人不知道在講什麼"];s.tips.unshift(F[0][2]);s.gateNote=[s.gateNote,"沒講主角，吸引力最多 39"].filter(Boolean).join("　")}
   else if(!F[1][1]){s.appeal=s.total=Math.round(s.appeal*.8);s.tips.unshift(F[1][2]);s.gateNote=[s.gateNote,"沒說發生什麼事，吸引力打了 80 折"].filter(Boolean).join("　")}
   else if(all&&!c&&!s.copyDone){const n=CH(raw.trim()),plus=s.truth<50?0:n<=20?10:n<=28?5:0; /* 清楚又短，主持人說的好標題。真實性不到 50 不加：編出來的話再短也不算清楚 */
    if(plus){s.appeal=s.total=Math.min(100,s.appeal+plus);s.gateNote=[s.gateNote,`清楚又只有 ${n} 個字，吸引力加 ${plus} 分`].filter(Boolean).join("　")}}
   if(all&&!c&&!s.copyDone&&s.truth>=70&&s.appeal>=50)s.rank=["好標題","清楚、不長，也沒有騙人"];
   else if(!F[3][1])s.tips.splice(1,0,F[3][2])}
  if(!c||s.copyDone)return s;
  const f=c===1?.7:.85; s.appeal=s.total=Math.round(s.appeal*f);
  s.tricks.push(trickOf(c===1?"整句照抄素材":"只把素材接起來","silent","neutral","內容是真的，但每個字都是素材原本的，還沒有你的寫法。"));
  s.tips.unshift(c===1?"這是把素材整句貼上來。挑最重要的那件事，換成你自己的說法。":"事實挑對了，但都是原句。試著合成一句，用你平常說話的方式講。");
  s.gateNote=[s.gateNote,`${c===1?"整句照抄素材":"都是素材的原句"}，${(s.appealName||"第一個分數").replace(/\s/g,"")}打了 ${Math.round(f*100)} 折`].filter(Boolean).join("　");
  return s};
 return g;
}
window.GAMES=(a=>{a.forEach(withCopyRule);const push=a.push;a.push=(...g)=>push.apply(a,g.map(withCopyRule));return a})(window.GAMES||[]);
