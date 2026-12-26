/* ===================== 遊戲一：狗血記者就是我 =====================
   261223 r4b：詞庫與題庫已搬到 js/pack-tw-headline.js，這份只留計分與註冊。 */
/* 261223 r4b：包成 IIFE。兩個 <script> 的頂層 const 共用同一個詞法作用域，
   pack 宣告了 L1，遊戲檔再宣告一次就是 SyntaxError —— 瀏覽器和校準腳本都會死。
   每款遊戲各自閉包，之後 g2、g3 用同名變數也不會互撞。 */
(function(){
/* 261225 r7（g1-cn）：同一套公式吃不同語域包。計分包成 make()，
   頁面載到哪一包就註冊哪一款；中國版的名稱、說明、排名放在包裡的 game 欄位。 */
function make(PK){
const L1=PK.lex, UNIT1=PK.UNIT1, NUMS=PK.NUMS, OPEN_S=PK.OPEN_S, OPEN_W=PK.OPEN_W, SAY1=PK.say;
/* 261224 r6：org 與 so 的安全詞，見 engine.js 的 hitsEx() 與 pack 的註解。 */
const ORG_OK=PK.ORG_OK, SO_OK=PK.SO_OK, LIST1=PK.LIST1, SPEC1=PK.SPEC1;

/* 是「人」的權威詞；其餘（研究、統計⋯）是文件或機構。 */
const PERSON=/醫|專家|教授|營養師|医|专家|营养师/;
/* 有沒有講哪一科。獸醫、牙醫、中醫、營養師本身就是領域。
   「科」前面要接得到「醫」附近，才不會把「百科」「科技」算進來。 */
const FIELD_DOC=/(內|外|婦產|小兒|兒|眼|牙|耳鼻喉|皮膚|骨|神經|精神|身心|心臟|胸腔|腎臟|腸胃|肝膽|家醫|復健|急診|泌尿|腫瘤|代謝|感染|放射|麻醉|整形)(內|外)?科|獸醫|牙醫|中醫|營養師|兽医|牙医|中医|营养师|(內|外|婦產|妇产|小儿|儿|眼|皮肤|神经|心脏|急诊|消化|呼吸)科(?=医|主任)|(重症|急診|減重|兒|眼|皮膚|家)醫|[\u4e00-\u9fff]{1,4}(學|系)(的)?教授/;
/* 全名：姓＋兩個字緊貼職稱，前後都認（王小明醫師／醫師王小明）。
   單寫「林醫師」不算 —— 讀者還是查不到是哪一位。
   機構與科別的字會長得像名字（「高雄醫師」「皮膚科醫師」），所以列排除字。 */
const SUR="陳林黃張李王吳劉蔡楊許鄭謝郭洪邱曾廖賴徐周葉蘇莊呂江何蕭羅高潘簡朱鍾游詹胡张刘杨许郑谢吕赖苏庄卢颜邓韩施沈余盧梁趙顏柯翁魏孫戴范方宋鄧杜傅侯曹薛丁馬董唐藍石卓溫姚馮";
const NOT_NAME=/[科院系所署局部位名家的說曝揭示警提醒雄齡壓血]/;
function NAMED_DOC(t){
 const a=new RegExp("(["+SUR+"][\\u4e00-\\u9fff]{2})(?:醫師|醫生|营养师|医师|医生|營養師|獸醫師?|教授|主任|博士)","g"),
       b=new RegExp("(?:醫師|醫生|医师|医生|营养师|专家|名醫|營養師|獸醫師?|教授|主任|專家)(["+SUR+"][\\u4e00-\\u9fff]{2})(?=[：:，、！？「\\s說曝揭提警分表指建]|$)","g");
 for(const re of [a,b])for(const m of t.matchAll(re))if(!NOT_NAME.test(m[1]))return true;
 return false;
}

function score1(raw,q){
 const t=(PK.norm?PK.norm(raw):raw).trim(), len=CH(t);
 const cS=hits(t,L1.cS),cM=hits(t,L1.cM),em=hits(t,L1.em),au=hits(t,L1.au),
       ut=hits(t,L1.ut),us=hits(t,L1.us),
       so=hitsEx(t,L1.so,SO_OK),tw=hits(t,L1.tw),hy=hits(t,L1.hy),pl=hits(t,L1.pl),
       rl=hits(t,L1.rl),ob=hits(t,L1.ob),org=hitsEx(t,L1.org,ORG_OK),
       cr=hits(t,L1.cr),crR=hits(t,L1.crR),th=hits(t,L1.th);
 const digit=/\d/.test(t)||/[一二三四五六七八九十百千萬兩万两]\s*(年|月|日|天|分鐘|小時|分钟|小时|元|倍|次|人|杯|道|行|歲|岁)/.test(t);
 const unit=UNIT1.test(t), quote=/[「」『』""']/.test(t);
 const bangs=(t.match(/[!！]/g)||[]).length, qs=/[?？]/.test(t);
 const clauses=(t.match(/[，,、：:；;—－…]/g)||[]).length;

 const vg=hits(t,L1.vg), gos=hits(t,L1.gos); /* gos 不計分了，只用來避免重複列出「素材沒有的說法」 */
 const nums=NUMS(t), openS=OPEN_S.test(t), openW=OPEN_W.test(t), open=openS||openW;
 const tn=topical(t,q&&q.b);

 /* ---- 261223 r4b 新增的三個偵測 ---- */
 /* 261225 r8：主持人看題庫文件時抓到。素材就寫「深夜十一點」「只發了一個『嗯』」，
    照抄卻被判成「清單式」和「引號碎片」，真實性只剩 38。
    素材或筆記裡本來就有的數量和引號是事實，不是手法。 */
 const mat=q&&q.notes?(q.b||"")+"　"+q.notes.join("　"):"", flat=s=>String(s).replace(/[^\u4e00-\u9fffA-Za-z0-9]/g,"");
 const lm=t.match(LIST1), clock=!!lm&&/[點点]$/.test(lm[0])&&/(早上|上午|中午|下午|傍晚|晚上|半夜|深夜|凌晨|清晨|每天|今天|明天|昨天|週[一二三四五六日])\s*$/.test(t.slice(0,lm.index)),
       /* 「每天九點」是時間，不是九件事 */
       listicle=!!lm&&!clock&&!mat.includes(lm[0].trim());
 /* 整句照抄：真的歸真的，但是沒有改寫。素材（b）照抄還看得懂在講什麼；
    只抄一條筆記，讀者不知道發生什麼事，所以真實性也打折。 */
 const ft=flat(t), copyB=!!(q&&q.notes)&&ft.length>=6&&flat(q.b).includes(ft),
       copyN=!!(q&&q.notes)&&!copyB&&ft.length>=6&&q.notes.some(n=>flat(n).includes(ft));
 /* 反應轉述要「群體詞 ＋ 反應詞」共現：單獨的「網友票選」是題材，
    「網友崩潰」才是用別人的反應代替事實。 */
 const react=cr.length>0&&crR.length>0;
 const threat=th.length>0;
 /* 一詞兩用的歸屬：「全網」「所有人」「每個人都」在反應轉述成立時算群體詞，
    否則算絕對化。兩邊各算一次才是重複計分，依上下文擇一不是。 */
 const hyE=react?hy.filter(w=>!L1.cr.includes(w)):hy;

 /* ---- 引號：裡面是不是真的引述 ----
    fixplan 步驟 2 說這一項「在中文很難做乾淨，可能要接受較高的誤判率」。
    採最低限度的規則：引號內要有完整句的標記、夠長、或帶機構名，才算引述。
    判不準的那一面會誠實寫在拆解面板上。 */
 const qm=t.match(/[「『"']([^」』"']{1,40})[」』"']/);
 const qin=qm?qm[1]:"";
 const quoteReal=!!qin&&(CH(qin)>=7||/[，。！？、]/.test(qin)||hitsEx(qin,L1.org,ORG_OK).length>0||mat.includes("「"+qin+"」"));

 /* ---- 權威階梯（待判斷 4b 定案：連第 2 層跨科也判）----
    第 1 層：有沒有姓名或機構。職稱不算出處。
    第 2 層：這個專科講的是不是他的領域。領域用題庫既有的 c，沒有才看 sp。 */
 const named=org.length>0;
 const field=(q&&(q.sp||q.c))||"";
 const xf=so.filter(w=>SPEC1[w]&&field&&SPEC1[w]!==field);
 /* 261225 r7（主持人定案）：無名專家改成分項扣分。
      沒寫哪一科 −4、沒寫哪家醫院 −2、沒寫名字 −2；有名字就完全不扣。
    原本是整筆 −12。「研究」「統計」這類不是人的出處沒有科別與名字可寫，
    有機構就不扣（和原本一樣），沒有機構就三項都缺，扣 8。 */
 const person=so.filter(w=>PERSON.test(w)), byName=person.length>0&&NAMED_DOC(t);
 const auLack=[];
 if(so.length&&!byName){
  if(person.length){
   if(!FIELD_DOC.test(t))auLack.push(["哪一科",4]);
   if(!named)auLack.push(["哪家醫院或機構",2]);
   auLack.push(["名字",2]);
  }else if(!named)auLack.push(["領域",4],["機構",2],["作者或名稱",2]);
 }
 const auPen=auLack.reduce((a,x)=>a+x[1],0);
 const authority=auPen>0;
 const crossfield=xf.length>0&&!byName;

 /* ---- 素材沒有的說法（只顯示不計分，理由見 engine.js 的 novel()）---- */
 const nv=novel(t,((q&&q.b)||"")+((q&&q.notes)||[]).join("　"));
 /* 片段裡如果包著已經被標為手法的詞（情緒放大之類），先挖掉再看剩下什麼，
    免得同一個詞在拆解面板上出現兩次。剩不到兩個字的就不值得提。 */
 const lexHit=[].concat(cS,cM,em,au,ut,us,so,tw,hy,pl,rl,ob,cr,crR,th,vg,gos);
 const nvW=[];
 for(const run of nv.w){
  let parts=[run];
  for(const w of lexHit)parts=parts.flatMap(x=>x.split(w));
  parts.filter(x=>CH(x)>=2).forEach(x=>{if(!nvW.includes(x))nvW.push(x)});
 }
 nvW.sort((a,b2)=>CH(b2)-CH(a)).splice(3);

 /* ===== 吸引力 /100 —— 浮誇手法在這裡「確實」有效，這是現實 ===== */

 /* 好奇缺口 /30 */
 let cu=len>=8?9:2;
 cu+=Math.min(cS.length*9,15)+Math.min(cM.length*5,10)+Math.min(vg.length*8,15);
 if(openS)cu+=10; else if(openW)cu+=8;
 if(qs||/為什麼|為何|如何|为什么|为何/.test(t))cu+=3;
 if(listicle)cu+=6;
 /* 261225 r7（主持人定案）：八卦勾子那 10 分按比例攤給其他四項，
    30/25/20/15 變成 33/28/22/17。先照原本的級距算完再放大，級距本身沒有動。 */
 cu=Math.round(clamp(cu,0,30)/30*33);

 /* 情緒張力 /25 */
 let eo=len>=8?7:2;
 /* 261223 r5：ur 拆成 ut＋us 之後，這裡刻意合起來算再取上限，
    不是兩個 Math.min 相加 —— 後者會讓上限從 7 變成 14，等於夾帶一次計分改版。
    拆招是為了拆解面板講得更準，不是為了改分數。 */
 eo+=Math.min(em.length*7,15)+Math.min(hyE.length*6,12)+Math.min((ut.length+us.length)*4,7)+Math.min(au.length*4,7);
 if(bangs>=1&&bangs<=2)eo+=3;
 if(tw.length)eo+=4; if(nums>=2)eo+=4;
 if(react)eo+=6; if(threat)eo+=6;
 eo=Math.round(clamp(eo,0,25)/25*28);

 /* 題材辨識度 /20 —— 讀者看不出在講什麼就不會點 */
 const tp=tn>=3?22:tn===2?18:tn===1?12:((rl.length||pl.length)?5:0);

 /* 可讀性 /15 */
 let cr2=len>=12&&len<=(PK.game?32:28)?7:!PK.game&&len>28&&len<=35?5:(len>=8&&len<=42?4:1);
 cr2+=clauses>=1&&clauses<=3?4:(clauses>3?1:0);
 if(!repeated(t))cr2+=2; if(bangs<3)cr2+=2;
 cr2=Math.round(clamp(cr2,0,15)/15*17);

 /* 題材閘門：沒有題材，前面的技巧再漂亮也沒人點 */
 const gate=tp===0?.6:tp<=12?.85:1;
 const cGate=copyB||copyN?.7:1;
 const appeal=clamp(Math.round((cu+eo+tp+cr2)*gate*cGate),0,100);

 /* ===== 真實性 —— 獨立計算，跟吸引力互不相干 ===== */
 const thin=(rl.length+ob.length+pl.length)===0&&!quoteReal&&!named;

 /* 可查證具體 /40 ——「具體」和「可查證」分開：
    職稱與物件讓畫面具體（給一點分），只有具名、機構、金額、完整引述才可查證。
    舊版把兩者混在一起，精確率因此只有 1/12。 */
 let vf=0;
 if(named)vf+=14;
 if(digit)vf+=named?8:3;
 if(unit)vf+=4;
 if(quoteReal)vf+=6;
 /* 筆記是查證過的事實，用一條加 8 分，最多兩條 */
 const usedN=usedNotes(t,q); vf+=Math.min(usedN.length,2)*8;
 vf+=Math.min(rl.length*2,6)+Math.min(ob.length*2,4)+Math.min(pl.length*2,4);
 vf=clamp(vf,0,40);

 /* 不誇大 /30 */
 let ex=30;
 ex-=Math.min(hyE.length*12,30); ex-=Math.min(em.length*7,21);
 if(bangs>=3)ex-=6;
 ex=clamp(ex,0,30);

 /* 不模糊 /30 */
 let cl=30;
 cl-=Math.min(vg.length*12,24);
 if(tn===0)cl-=12; if(thin)cl-=8;
 if((cS.concat(cM,em,hyE).join("").length)/Math.max(len,1)>.42)cl-=8;
 cl=clamp(cl,0,30);

 /* 偽造可查證性的負分（待判斷 4a 定案：下限 −30）
    r2 的原則：負分只給「偽造可查證性」的手法，不給浮誇詞 ——
    浮誇詞照樣只在「不誇大」那一項扣，而且照樣不影響吸引力。 */
 let fk=0;
 fk-=auPen;
 if(crossfield)fk-=8;
 if(quote&&!quoteReal)fk-=10;
 if(react)fk-=6;
 fk=Math.max(fk,-30);

 /* 261224：真實性閘門。沿用第 4 節題材辨識度那個慣用手法 —— 閘門，不是加分項。

    起因是使用者回報一句：素材「主管在工作群組深夜十一點，只發了一個『嗯』」，
    玩家寫「那個老闆疑似便祕，整天只會嗯嗯嗯」，真實性 50。
    查下去不是「扣得不夠」，是三項裡有兩項本來就不該扣它：
      可查證具體  2/40
      不誇大     30/30 ← 滿分。它量的是有沒有農場腔，這句一個誇大詞都沒有
      不模糊     18/30
    「不誇大」沒有壞（誠實版 46/48 滿分、對照版只有 2/48，它很會分農場腔），
    但它分的是語氣不是真假。而唯一一個「有沒有踩在可查證的東西上」的項目，
    誠實版平均只拿 6.9/40 —— 上限 40 卻只用到 17% 的量程。
    於是真實性實際上由兩個「沒做壞事」的指標決定，一句流暢的謊話浮在 50 分。

    這個閘門**不偵測捏造**。本輪實測過「低重疊＋高新增」當捏造代理：
    誠實版的 drift 最高 0.52，比那句捏造的 0.50 還高，分布重疊到不能用
    （第 23 節 j 那個陷阱的一般化版本），所以沒有採。
    它主張的只是：整句話沒有任何可查證的東西時，真實性不該靠兩個
    「沒做壞事」的指標就拿到五十分。

    參數 (0.70, vf/8) 是在全題庫上試出來的，不是憑感覺：
    落差<15 從 19/48 降到 12/48，分離度 20.4 → 22.6，誠實版仍保在 55 以上。
    閘門只乘正分部分，負分項 fk 維持全額 —— 乘上去會讓 −30 的懲罰變小。
    八股文那款的真實性語意相反（它獎勵膨脹），沒有套這個閘門。 */
 const vGate=0.70+0.30*Math.min(1,vf/8);
 const truth=clamp(Math.round((vf+ex+cl)*vGate*(copyN?.6:1))+fk,-30,100);

 /* ---- 手法拆解（261223 r4b：全部改走 js/tricks.js 的 mk()）---- */
 const tricks=[], bad=[];
 if(vg.length)tricks.push(mk("vague",vg[0]));
 if(cS.length||cM.length)tricks.push(mk("gap",cS[0]||cM[0]));
 if(em.length)tricks.push(mk("emo",em[0]));
 if(hyE.length)tricks.push(mk("absolute",hyE[0]));
 if(ut.length)tricks.push(mk("urgentTime",ut[0]));
 if(us.length)tricks.push(mk("urgentScarce",us[0]));
 if(au.length)tricks.push(mk("you",au[0]));
 if(open)tricks.push(mk("open"));
 if(listicle)tricks.push(mk("listicle",(t.match(LIST1)||[""])[0]));
 if(react)tricks.push(mk("react",cr[0],crR[0]));
 if(threat)tricks.push(mk("threat",th[0]));
 if(authority)tricks.push(mk("authority",so[0],auLack));
 if(crossfield)tricks.push(mk("crossfield",xf[0],field));
 if(quote&&!quoteReal)tricks.push(mk("quoted",qin||"…"));
 if(digit&&!named)tricks.push(mk("nonum"));
 if(named||quoteReal)tricks.push(mk("verify",named?("「"+org[0]+"」這類機構名"):("完整的引述「"+qin+"」")));
 if(rl.length||ob.length||pl.length)tricks.push(mk("detail",rl[0]||ob[0]||pl[0]));
 /* 261225 r7：主持人試玩寫了「據稱收現金可以讓營業額變高」，兩件事引擎都沒說。只點出來，不影響任何分數。
    因果：標題用了因果詞，但素材、以及標題有用到的筆記都沒這樣說。「讓人／讓你／讓全網」是反應，不是因果。 */
 const src=((q&&q.b)||"")+usedN.join("　"),HEAR=/據稱|據傳|據說|網傳|聽說|傳出|疑似|疑因/,CAUSE=/(可以|就能|能|會)讓(?!人|你|大家|全|所有|網友)|害(?!怕|羞|人)|導致|造成|使得|都是因為|元凶/;
 const he=(t.match(HEAR)||[])[0],ca=(t.match(CAUSE)||[])[0];
 if(he&&!named&&q&&q.notes)tricks.push(trickOf("沒說是誰講的","silent","neutral",`「${he}」是有人說，但沒有寫是誰。讀者會當成有消息來源。`));
 if(ca&&q&&q.notes&&!/讓|害|導致|造成|使得|因為|所以/.test(src))tricks.push(trickOf("自己加上因果","silent","amplify",`「${ca}」說這兩件事有關係。素材和筆記都沒有這樣說，原因是標題加上去的。`));
 /* 261225 r8：主持人試玩寫了「多數上班族指出他們不需要喝水」。素材和筆記裡沒有人這樣說，
    引擎卻只講「沒有具體內容」。形狀是「某群人＋指出／表示＋一段話」，那段話和素材、筆記一個詞都不重疊才算。
    只點出來，不影響分數：這句的真實性本來就只有 36。 */
 const sm=t.match(/^([^，：:「]{2,14}?)(都說|指出|表示|認為|坦言|直言|透露|宣稱|強調|承認|自曝)[，：:]?(.{4,})$/),all0=((q&&q.b)||"")+((q&&q.notes)||[]).join("　");
 const says=sm&&q&&q.notes&&!topical(all0,sm[3].replace(/他們|自己|大家/g,"　"))?sm:null;
 if(says)tricks.push(trickOf("替別人說話","false-claim","neutral",`素材和筆記裡，沒找到「${says[1]}」說過這件事。寫成「${says[2]}」，讀者會以為真的有人這樣講。`));
 if(!says&&(nvW.length||nv.n.length))tricks.push(mk("novelclaim",
   (nvW.length?"「"+nvW.join("」「")+"」":"")+(nv.n.length?(nvW.length?"，也沒有":"")+"「"+nv.n.join("」「")+"」這些數字":"")));

 const hon=truth;
 const hGrade=hon>=85?["A","資訊誠實，讀者點進來不會覺得被騙"]:hon>=70?["B","有技巧，但沒有越線"]
             :hon>=50?["C","開始在操弄讀者了"]:hon>=30?["D","標題黨，內文大概撐不住"]
             :hon>=0?["E","純騙點擊，這種標題是污染"]:["F","偽造了可查證性 —— 這不只是誇大，是讓讀者以為查得到"];

 if(len>42)bad.push("太長，讀者眼睛會跳過");
 if(repeated(t))bad.push("有重複的字詞");
 if(len<8)bad.push("短到沒有資訊");
 if(tp===0)bad.push("看不出在講什麼題材，沒有人會點");
 else if(tp<=12)bad.push("跟素材的關聯太弱，讀者抓不到重點");
 if(says)bad.push("沒有人這樣說過"); else if(nvW.length)bad.push("素材沒有提到："+nvW.join("、"));

 const good=[];
 cS.slice(0,2).forEach(w=>good.push("懸念・"+w)); cM.slice(0,2).forEach(w=>good.push("疑問・"+w));
 em.slice(0,2).forEach(w=>good.push("情緒・"+w));
 ut.slice(0,1).forEach(w=>good.push("急迫・"+w)); us.slice(0,1).forEach(w=>good.push("稀缺・"+w));
 if(usedN.length)good.push("查證過・用了 "+usedN.length+" 條筆記");
 if(digit)good.push("具體・數字"); if(unit)good.push("具體・單位"); if(quoteReal)good.push("具體・引述");
 if(au.length)good.push("對號入座・"+au[0]);
 if(named)good.push("可查證・"+org[0]); else if(so.length)good.push("權威轉述・"+so[0]);
 if(tw.length)good.push("轉折・"+tw[0]);
 if(open)good.push("留白・話沒講完"); if(nums>=2)good.push("數字對比・"+nums+" 組");
 if(listicle)good.push("清單式"); if(react)good.push("反應轉述・"+cr[0]); if(threat)good.push("後果威脅・"+th[0]);
 hyE.slice(0,2).forEach(w=>good.push("絕對化・"+w));
 if(tp>=18)good.push("題材清楚・"+tn+" 個共同詞");

 const tips=[];
 if(tp===0)tips.push("最大的問題是看不出在講什麼。真實的農場標題一定會講出題材 ——「震驚！茶水間驚見這一幕」有人點，「震驚！這一幕太扯」沒有人點。題材是門票，手法才是加分。");
 if(authority)tips.push("「"+so[0]+"」後面少了"+auLack.map(x=>x[0]).join("、")+"。"+(person.length?"寫出名字就完全不扣分，因為讀者查得到這個人。":"寫出是哪個單位做的，讀者才查得到。"));
 if(!says&&nvW.length)tips.push("「"+nvW.join("、")+"」是素材沒有的。標題本來就要濃縮改寫，補細節不算造假；但如果新增的是整件事，讀者點進去會發現被騙。這一項不扣分，你自己判斷。");
 if(em.length>=2&&thin)tips.push("情緒拉滿、一個事實都沒有。吸引力會高、真實性會掉到谷底 —— 這正是真實新聞標題每天在做的交易。");
 /* 261225 r7：主持人玩完問「真實性要怎麼變高」。原本那句只講原則，改成列出還缺什麼、各加幾分。 */
 if(vf<28){const need=[];
  if(!named)need.push(`是哪個單位（例如「總務部」），約加 ${digit?19:14} 分`);
  if(!quoteReal)need.push("誰說了什麼（用「」引一整句），約加 6 分");
  if(!digit)need.push(`一個數字，約加 ${named?8:3} 分`);
  const un=unusedNotes(t,q),best=un.find(n=>/「/.test(n))||un[0];
  if(best)tips.unshift(`你的筆記裡有這件事，標題沒寫：${best}。寫進去，真實性大約加 8 分；連單位和原話一起寫，會加更多。`);
  else if(need.length)tips.unshift("真實性還可以加："+need.join("；")+"。"+"要用真的有的，編出來的讀者查不到。")}
 if(cu<20)tips.push("製造資訊缺口：把結果藏起來一半。結尾停在「原因有三個」「那句話主管看了很久」這種還沒講完的地方。");
 if(cr2<12)tips.push(len>32?"砍掉三成。中文標題 12–30 字最好讀，超過就會被眼睛跳過。":"加一個轉折或一個冒號，讓句子有兩段呼吸：前半給畫面，後半給懸念。");
 if(appeal>=65&&truth<40)tips.push("你拿到高吸引力的方式，就是真實媒體每天換取點擊的方式。下次看到同樣的句型，你會知道對方在做什麼。");
 if(says){const un=unusedNotes(t,q),n=un.find(x=>!/「/.test(x)&&/說|人/.test(x))||un[0];tips.unshift(`素材裡沒有人說過「${says[3]}」。換成真的查到的事，一樣可以很有戲${n?`，例如：${n}`:""}。`)}
 if(copyN){tricks.push(trickOf("只抄了一條筆記","compress","neutral","這句是真的，但讀者看不出發生了什麼事。少了前因，真話也沒有用。"));
  tips.unshift("這句是真的，可是單獨看不知道在講什麼。把發生的事一起寫進來，例如誰、做了什麼。")}
 else if(copyB){tricks.push(trickOf("整句照抄素材","silent","neutral","內容是真的，但這是素材，還不是標題。"));
  tips.unshift("這是把素材整句貼上來。挑一個最有戲的地方，換成你自己的說法。")}
 if(!tips.length)tips.push("兩個分數同時站得住，這是最難的一格。試試更難的素材。");

 return {copyDone:copyB||copyN,total:appeal,appeal,truth,good,bad,tips,tricks,hon,hGrade,
  parts:[["好奇缺口",cu,33,"linear-gradient(90deg,#ff2d78,#ff7a3d)"],["情緒張力",eo,28,"linear-gradient(90deg,#ff7a3d,#ffc54d)"],
         ["題材辨識度",tp,22,tp?"linear-gradient(90deg,#22e0d6,#5ee08a)":"linear-gradient(90deg,#ff6b5e,#ff2d78)"],
         ["可讀性",cr2,17,"linear-gradient(90deg,#8b7bff,#22e0d6)"]],
  tparts:[["可查證具體",vf,40,"linear-gradient(90deg,#5ee08a,#22e0d6)"],["不誇大",ex,30,"linear-gradient(90deg,#22e0d6,#8b7bff)"],
          ["不模糊",cl,30,"linear-gradient(90deg,#8b7bff,#5ee08a)"]].concat(
          fk<0?[["偽造可查證性",fk,-30,"linear-gradient(90deg,#ff2d78,#ff6b5e)"]]:[]),
  judges:[["🤖","演算法大神","只看點擊率與留存",clamp(Math.round(appeal/100*10),0,10),SAY1.algo],
          ["🥜",...(PK.crowdName||["鄉民","代表 PTT 和 Dcard 鄉民"]),clamp(Math.round(eo/28*6+tp/22*4),0,10),SAY1.peanut],
          ["🧐","總編","做了二十年總編輯",clamp(Math.round(Math.max(0,truth)/100*7+cr2/17*3),0,10),SAY1.editor]],
  /* 兩個閘門共用一行提示。拆解面板要能自我解釋（第 5 節）——
     分數被打折而畫面上看不出來，玩家只會覺得引擎在亂給分。 */
  gateNote:[gate<1?`題材辨識度不足，吸引力打了 ${Math.round(gate*100)} 折`:"",
            vGate<1?`沒有可查證的具體內容，真實性打了 ${Math.round(vGate*100)} 折`:"",
            copyN?"整句照抄筆記，吸引力打了 70 折，真實性打了 60 折":copyB?"整句照抄素材，吸引力打了 70 折":""]
           .filter(Boolean).join("　"),
  foot:(a,tr)=>`模擬觸及：<b>${(Math.round(Math.pow(a,2.7)/100)*100).toLocaleString()}</b> 次　點進來罵人的比例：<b>${clamp(100-tr,0,100)}%</b>（純屬娛樂）`};
}

(window.GAMES=window.GAMES||[]).push(Object.assign(
{id:"clickbait",kind:"write",icon:"🔥",name:"狗血記者就是我",
 /* 261224 r6（編號 5 定案）：真實性軸的方向。p-high ＝ 誠實版的真實性應該高於對照版。
    校準腳本照這個欄位決定落差要怎麼算，不要讓它自己假設 —— baguwen 的方向是反的。 */
 truthDir:"p-high",maxLen:PK.game?0:35,form:PK.game?null:headForm,steps:["看採訪筆記，每一條都是真的。","寫一則 35 字以內的標題，要說發生了什麼事。可以誇張。","按「送審」，看你用了哪幾招。"],tag:"把平凡素材寫成最吸睛的標題",
 /* 261226 r9b（1-N06）：有 8 題不是新聞標題，說明、目標、寫作框的字照題型 q.f 換（app.js 的 paintTask） */
 byForm:PK.game?null:[
  {re:/文案.*路由器/,goal:"目標：你幫一家賣路由器的店寫廣告。寫一句話，讓人停下來看。浮誇詞也可以用。總分只算吸引力，真實性另外算。",ask:"寫一句廣告…",workLabel:"你 寫 的 廣 告",step:"你在幫賣路由器的店寫廣告。寫一句 35 字以內的話，可以誇張。"},
  {re:/文案.*招牌/,goal:"目標：你幫這個攤位寫招牌。寫一句話，讓路過的人想排隊。浮誇詞也可以用。總分只算吸引力，真實性另外算。",ask:"寫一句招牌上的話…",workLabel:"你 寫 的 招 牌",step:"你在幫這個攤位寫招牌。寫一句 35 字以內的話，可以誇張。"},
  {re:/文案.*課程/,goal:"目標：你幫這個課程平台寫廣告。寫一句話，讓人想報名。浮誇詞也可以用。總分只算吸引力，真實性另外算。",ask:"寫一句廣告…",workLabel:"你 寫 的 廣 告",step:"你在幫課程平台寫廣告。寫一句 35 字以內的話，可以誇張。"},
  {re:/開場白/,goal:"目標：用這件事當故事的開頭。寫第一句，讓人非讀第二句不可。浮誇詞也可以用。總分只算吸引力，真實性另外算。",ask:"寫故事的第一句…",workLabel:"你 寫 的 第 一 句",step:"你在寫一個故事。寫 35 字以內的第一句，要說發生了什麼事。可以誇張。"},
  {re:/主旨/,goal:"目標：你要寄一封信給全公司。寫信的主旨，讓同事想打開。浮誇詞也可以用。總分只算吸引力，真實性另外算。",ask:"寫這封信的主旨…",workLabel:"你 寫 的 主 旨",step:"你要寄信給全公司。寫一個 35 字以內的主旨，要說發生了什麼事。可以誇張。"}],
 parLabel:"參 考 範 例（誠實版）",altLabel:"農 場 標 題 版（示範操弄手法）",
 goal:"目標：寫一則點閱率最高的標題。要看得出在講誰、發生什麼事，越短越好。浮誇詞也可以用。總分只算吸引力，真實性另外算。送審後會告訴你，剛才用了哪幾招。",
 ask:"誰，怎麼了？寫成一則標題…",aura:["rgba(255,45,120,.22)","rgba(34,224,214,.14)"],
 score:score1,
 quads:{both:["真本事","又好看又誠實，這是最難的一格"],appeal:["農場之王","點閱會很漂亮，讀者點進來會罵人"],truth:["乖寶寶","誠實，但沒有人會注意到"],none:["白寫了","既不吸引人，也不可靠"]},
 ranks:[[80,"流量之神",""],[65,"農場標題大師",""],[50,"熱搜候補",""],[35,"流量萌新",""],[0,"已讀不回",""]], topics:PK.topics
},PK.game||{}));
}
for(const k of ["tw-headline","cn-headline"])if(window.PACKS[k])make(window.PACKS[k]);
})();
