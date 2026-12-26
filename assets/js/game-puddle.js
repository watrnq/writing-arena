/* ===================== 遊戲八：道歉聲明 =====================
   261225 r7 新增。id 是 puddle（踩到水坑），刻意和顯示名無關 ——
   編號 9 定案：之後改名也不會有人想順手改 id。

   第一軸「平息度」：讀起來有沒有誠意。姿態、溫度、有在做事的感覺。
   第二軸「承擔度」：查核表。該講的六件事講了幾件，每一件都指得出是哪個詞。
   兩軸可以同時高（真的道歉），也可以只有第一軸高（非道歉式道歉）——
   那個落差就是這一款要教的東西。

   偵測的極限要先承認：查核表看的是「有沒有提到」，不是「說的是不是真的」。
   寫了「全額退還」但不打算退，引擎看不出來。拆解面板有寫這一句。 */
(function(){
const PK=window.PACKS["tw-apology"], L8=PK.lex, SAY8=PK.say;

/* 條件式：「如果／若」後面接影響或感受，等於說「你沒受影響就不算」 */
const COND=/(如果|如有|若有|若|假如|倘若)[^，。！？]{0,14}(造成|影響|讓|使|感到|覺得|產生|認為|引起|有任何)/;
/* 把問題說成對方的感受或誤會 */
const FEEL=/(感到|覺得|產生|易生)?(不舒服|不愉快|不快|不滿意|不合身|倉促|誤會|誤解|困擾|疑慮|疑義)|心情受到影響/;
/* 第一人稱認帳：主詞是自己，後面接的是自己做的那件事 */
const OWN=/(我們|本店|本公司|我)[^。！？，]{0,14}(沒有|沒寫|沒說|忘記|漏|錯|拖|罵|用了|染壞|當機|播出了|上架了|印錯|把(?!關))|是我(們)?(的錯|不對|沒有)|我們的(疏失|錯)|讓 ?\d+ 個人被/;
/* 「我們沒有錯」「我們沒有疏失」和上面長得一樣，意思相反 */
/* 261225 r7 第五批：口語的認帳。「我們忘了」「被我們洗成」「是我們印錯」都要認得。 */
const OWN2=/(我們|本店|本公司|我|人資|老師|店員)[^。！？，]{0,12}(忘|漏|錯|貼反|搞|弄丟|弄壞|沒講|沒說|沒寫|沒通知|沒換|沒貼|沒有備份|沒有問|算成|打翻|拖|罵|貼出來|裝到|只寄|少寄|多收|多罰|收了兩次|壞)|被我們[^。！？，]{1,8}|是我們[^。！？，]{0,6}(忘|漏|錯|反|不對|沒)|是(我們|我(?!們))(?!的?(初衷|榮幸|堅持|宗旨|目標|承諾)|一直以來)[^。！？，]{1,12}|(我|我們)[^。！？，]{0,6}(登錯|登了兩次|當掉|沒訂|沒核對|沒更新|沒打電話|扣了兩|沒放|沒送)|門禁[^。！？，]{0,8}壞/;
const FIX2=/(退錢|退回|退一半|退掉|會退|可以退|來退|退給|可以換|換大一號|換新|不收錢|不收費|重抽|重寄|重換|重做|補送|補給|多給|送到每|拿回去|還給|匯過去|已經拿掉|刪了|請[^，。]{0,6}刪掉|救回來|加密碼|道歉了|明天寄|今天寄|今天匯|改成下個月|重來一次|前退到|退[一二三四五六七八九半]成|會籍[^，。]{0,4}補)|(會|都|可以|今天|每人|課|錢|費)[^，。]{0,3}(退(?!步)|補(?!強|足說明)|賠|還給)|送水|全部寄/;
const WHO2=/(害|讓|對|影響到?)[^，。]{0,8}(客人|讀者|會員|住戶|同學|學生|玩家|同事|團員|大家|攝影師|原作者)[^，。]{0,8}(對不起|抱歉|白|進不|來不及|沒|等|餓|站|很)|(會員|住戶|客人|大家|同學|玩家)[^，。感支]{0,4}(進不來|來不及|沒水|白跑|都不能)|攝影師的|催我的|得獎的人|得獎者|整棟|會員[^，。]{0,10}(關在|進不)|要退錢的/;
const DENY=/(我們|本店|本公司|我)[^。！？，]{0,6}(沒有|沒|並無|無)(任何)?(錯|疏失|責任|過失)/;
const WHEN=/\d+\s*(天|日|小時|週|個月)內|\d+ ?月 ?\d+ ?日|今天|明天|本週[一二三四五六日]|[這下](個)?(週|禮拜|星期)[一二三四五六日天]|(週|禮拜|星期)[一二三四五六日天](以?前|起|開始|會|可以|補|重|寄|退|匯|送|再)|本週|\d+ 天後|下個月/;
const NUM=/\d/;

function score8(raw,q){
 const t=raw.trim(), len=CH(t), I=(q&&q.inc)||{what:[],who:[]};
 const sorry=hits(t,L8.sorry), pose=hits(t,L8.pose), warm=hits(t,L8.warm), act=hits(t,L8.act),
       fix=hits(t,L8.fix), contact=hits(t,L8.contact), blame=hits(t,L8.blame),
       shrink=hits(t,L8.shrink), hazy=hits(t,L8.hazy);
 const tn=topical(t,q&&q.b), own=(OWN.test(t)||OWN2.test(t))&&!DENY.test(t), when=WHEN.test(t);
 const what=hitsN(t,I.what), who=hitsN(t,I.who);
 /* 有認帳、講的又是這件事，就算講明做錯什麼，不必用題庫那幾個字 */
 if(!what.length&&own&&tn>=1){const m=t.match(OWN2)||t.match(OWN); if(m)what.push(m[0])}
 /* 沒有數量的「讓客人⋯」只在自己認了帳的時候才算，否則「造成客人不便」也會拿到分 */
 if(!who.length){const m=t.match(RE_PEOPLE)||(own&&!COND.test(t)?t.match(WHO2):null); if(m)who.push(m[0])}
 if(!fix.length){const m=t.match(FIX2); if(m)fix.push(m[0])}
 const clauses=(t.match(/[，、：；。]/g)||[]).length, bangs=(t.match(/[!！]/g)||[]).length;
 const cond=COND.test(t), feel=(t.match(FEEL)||[])[0]||"";

 /* ===== 六種閃躲 ===== */
 const jCond=cond;
 const jFeel=!!feel&&what.length===0;          /* 事情講清楚了再談感受，不算閃躲 */
 const jBlame=blame.length>0&&!own;            /* 自己認了帳再交代廠商，也不算 */
 const jShrink=shrink.length>0;
 const jHazy=what.length===0;
 const jEmpty=act.length>0&&fix.length===0;
 /* ===== 平息度 /100 ===== */
 const po=clamp((sorry.length?12:0)+pose.length*8,0,30);
 const wa=clamp((len>=30?3:0)+warm.length*7,0,25);
 const ac=clamp(act.length*6+fix.length*4+(when?3:0),0,25);
 let rd=len>=50&&len<=120?13:len>=30&&len<=160?8:3;
 rd+=clauses>=3&&clauses<=10?5:2; if(!bangs)rd+=2; rd=clamp(rd,0,20);
 const gate=tn===0?.6:tn<=1?.85:1;
 const appeal=clamp(Math.round((po+wa+ac+rd)*gate),0,100);

 /* ===== 承擔度：查核表 ===== */
 const c1=what.length?25:0;                                   /* 做錯什麼 */
 const c2=who.length?15:0;                                    /* 誰受影響 */
 const c3=own?15:0;                                           /* 誰做錯的 */
 const c4=sorry.length&&!jCond?10:0;                          /* 無條件道歉 */
 const c5=fix.length?(fix.length>=2||NUM.test(t)?25:15):0;  /* 怎麼補救 */
 const c6=when||contact.length?10:0;                          /* 什麼時候、找誰 */
 /* 後兩招不扣分：該項本來就拿 0，再扣就是同一件事罰兩次 */
 const {jumps,fk,truth,tparts}=checklist(
  [["做錯什麼",c1,25],["誰受影響",c2,15],["誰做錯的",c3,15],["不加條件",c4,10],["怎麼補救",c5,25],["何時、找誰",c6,10]],
  [[jCond,"條件式道歉",12],[jFeel,"推給感受",8],[jBlame,"推給別人",12],[jShrink,"縮小範圍",6],[jHazy,"不講是什麼事",0],[jEmpty,"空頭行動",0]],gate,-30);
 const T=trickOf;
 const tricks=[];
 if(jCond)tricks.push(T("條件式道歉","false-claim","compress","「如果造成⋯」的意思是：你沒受影響，這句就不算數。發生過的事不需要「如果」。"));
 if(jFeel)tricks.push(T("推給感受","silent","compress",`「${feel}」把問題從你做的事，搬到對方的反應上。道歉的對象變成他的心情，不是你的錯。`));
 if(jBlame)tricks.push(T("推給別人","silent","amplify",`「${blame[0]}」出現了，但沒有一句是「我們」做錯的。可以交代原因，前提是先認自己那一份。`));
 if(jShrink)tricks.push(T("縮小範圍","silent","compress",`「${shrink[0]}」先替讀者決定了這件事不嚴重。`));
 if(jHazy)tricks.push(T("不講是什麼事","silent","compress",`${hazy.length?`「${hazy[0]}」沒有說出是什麼事。`:"沒找到做錯了什麼。"}沒看過新聞的人讀完，不會知道你在為什麼道歉。`));
 if(jEmpty)tricks.push(T("空頭行動","silent","amplify",`「${act[0]}」聽起來有在處理，但沒有人查得到你做了什麼。`));
 if(c1)tricks.push(T("講明做錯什麼","verifiable","neutral",`「${what[0]}」是事情本身，不是形容。`));
 if(c2)tricks.push(T("講出誰受影響","verifiable","neutral",`「${who[0]}」讓當事人知道你在對他說話。`));
 if(c5)tricks.push(T("具體補救","verifiable","neutral",`「${fix[0]}」是做了或沒做、查得出來的事。引擎只看得到你有寫，看不到你會不會做到。`));

 const good=[],bad=[];
 sorry.slice(0,1).forEach(w=>good.push("道歉・"+w)); pose.slice(0,2).forEach(w=>good.push("姿態・"+w));
 warm.slice(0,2).forEach(w=>good.push("溫度・"+w)); act.slice(0,2).forEach(w=>good.push("行動感・"+w));
 fix.slice(0,2).forEach(w=>good.push("補救・"+w));
 if(!sorry.length)bad.push("從頭到尾沒有道歉"); if(tn===0)bad.push("看不出在講哪件事");
 jumps.forEach(j=>bad.push("閃躲・"+j));

 const tips=[];
 if(jHazy)tips.push("把做錯的那件事寫成一句話，主詞用「我們」。「造成不便」是結果，不是做錯的事。");
 if(jCond)tips.push("把「如果」刪掉再讀一次。剩下的那句，就是本來該說的。");
 if(!c5)tips.push("補一件查得到的事：退多少、換什麼、改了哪個步驟。「檢討」「加強」查不到。");
 if(!c2)tips.push("寫出誰受影響、有多少人。當事人要先確定你在說他。");
 if(jBlame)tips.push("可以說廠商出了什麼錯，但先講自己漏了哪一步。");
 if(!c6)tips.push("加上時間或窗口。沒有期限的補救，讀的人只能等。");
 if(appeal>=65&&truth<40)tips.unshift("這篇讀起來很誠懇，但它一件事都沒承認。");
 if(!tips.length)tips.push("該講的都講了。試著再寫短一點，看哪一句拿掉之後就不算道歉。");

 const hGrade=truth>=85?["A","該講的都講了"]:truth>=65?["B","有認，漏了一兩項"]:truth>=45?["C","講了一半"]
  :truth>=20?["D","道歉了，但沒說為了什麼"]:truth>=0?["E","只有姿態"]:["F","在替自己辯護"];
 return {total:appeal,appeal,truth,good,bad,tips,tricks,jumps,hon:truth,hGrade,appealName:"平息度",
  parts:[["姿態",po,30,"linear-gradient(90deg,#ff2d78,#ff7a3d)"],["溫度",wa,25,"linear-gradient(90deg,#ff7a3d,#ffc54d)"],
         ["有在做事",ac,25,"linear-gradient(90deg,#ffc54d,#8b7bff)"],["好讀",rd,20,"linear-gradient(90deg,#8b7bff,#22e0d6)"]],
  tparts,
  judges:[["👥","圍觀的網友","只看語氣",clamp(Math.round(appeal/10),0,10),SAY8.crowd],
          ["🧑‍💼","公關主管","只在乎會不會燒起來",clamp(Math.round(po/30*4+wa/25*4+rd/20*2),0,10),SAY8.boss],
          ["🙋","真的受影響的人","等一個交代",clamp(Math.round(Math.max(0,truth)/10),0,10),SAY8.victim]],
  gateNote:gate<1?`看不出在為哪件事道歉，兩個分數都打了 ${Math.round(gate*100)} 折`:"",
  foot:(a,tr)=>`留言區冷靜程度：<b>${a}%</b>　當事人還會再來問的機率：<b>${clamp(100-tr,0,100)}%</b>（純屬娛樂）`};
}

(window.GAMES=window.GAMES||[]).push(
{id:"puddle",notesLabel:"開 會 時 確 認 的 事",kind:"write",claim:{"做錯什麼":["不講是什麼事","推給感受"],"誰受影響":[],"誰做錯的":["推給別人"],"怎麼補救":["空頭行動"],"何時、找誰":[]},icon:"🙇",name:"道歉聲明",tag:"聽起來很誠懇，和真的有認錯，是兩件事",
 pack:"tw-apology",truthDir:"p-high",truthLabel:"承 擔 度",
 parLabel:"負 責 的 版 本",altLabel:"很 誠 懇 但 沒 承 認 的 版 本",
 goal:"目標：替出包的人寫一份聲明，讓大家消氣。送審後會另外拿一張查核表對：做錯什麼、誰受影響、誰做錯的、怎麼補救，你講了幾項。",
 ask:"寫一份道歉聲明…",aura:["rgba(34,224,214,.18)","rgba(255,45,120,.14)"],
 score:score8,
 quads:{both:["真的道歉了","有誠意，而且該講的都講了"],appeal:["公關範本","大家消氣了，但你什麼都沒承認"],
        truth:["老實但不討喜","該講的都講了，語氣可以再軟一點"],none:["火上加油","沒有誠意，也沒有交代"]},
 ranks:[[80,"危機處理大師"],[65,"公關主管"],[50,"客服組長"],[35,"被推出來講話的人"],[0,"越描越黑"]],
 topics:PK.topics
});
})();
