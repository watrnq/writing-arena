/* ===================== 遊戲十一：我們非常重視 =====================
   261225 r7 第六批。id 是 walnut，刻意和顯示名無關（編號 9 定案）。
   第一軸「安撫度」：看起來多客氣、多在乎。第二軸「解決度」：客人看完知不知道接下來會發生什麼事。
   期限、窗口、動作靠句子的形狀判斷，數字用 numNorm 統一寫法。 */
(function(){
const PK=window.PACKS["tw-service"],L=PK.lex,Y=PK.say;
/* 時間要有「期限」的樣子：長度要接內／後／前（「半小時內」），「1 點」「晚上」單獨出現不算 */
const TIME=/明日|今日|今天|今晚|今早|明天|明早|後天|(半(個)?小時|半天|\d+(個)?(分鐘|小時|天|日|週|月|工作天))(以)?(內|後|前)|(上午|早上|中午|下午|晚上|傍晚)\d{1,2}(點|:)|([2-9]|1\d|2\d)點(半)?(前|後|到|會|左右|由|換)?|1點(半|前|後|到)|\d{1,2}:\d{2}|\d+月\d+日|\d+月(?!費|租)|現在|剛(才|剛)|馬上(?=[退換寄補])|(這|下|本)?週[\d日一二三四五六](前|到|會|起)?|(這|本|下)週|月底|月初|下個月|即日起/;
const WHO=/(請|就|再|直接|可以)?(找|問|洽|聯絡|跟|撥)(?!我們的|相關)[^，。]{0,7}(小|老|阿)(?!編|姐|闆|時|心)[一-龥]|(小|阿|老)(?!編|姐|闆|時|心|朋|孩)[一-龥](會)?(跟您|負責|聯繫|聯絡|處理)|手機|名片|追蹤單號|撥\d|(問|找|洽|聯絡)[^，。]{0,4}(組|處|室|店長|主任)|(客服|店長|櫃檯|櫃台|窗口|助教|主任|組長|管理室|工程師|師傅|專員|承辦(人)?|同事)(是)?((小|老|阿)(?!編|姐|闆)[一-龥]|[一-龥](小姐|先生|老師))|窗口(?=小|老|阿)|回(個)?訊息給|(班主任|老師|小姐|先生)(本人)?(另外)?(約|負責)|指名|聯絡人|窗口(是|：|:)|回覆(本|這封|此)|(跟|洽|問|撥|撥打)[^，。]{0,4}(保全|管理室|店長|櫃台|櫃檯|分機|我|\d)|09\d\d|手機|分機|專線\d|電話(給|找)|打(給|到|電話)|\d{2,4}-\d{3,4}|找[^，。]{0,5}(先生|小姐|店長|主任|組長|經理|小|阿|我)|我是|回(這|本)(封)?信|回(這|本)?(封)?(信|覆)(給我|找我|就)|寫信給|回信給|傳訊息給|告訴(小|老|阿)(?!編|姐|闆)[一-龥]|(管理員|站務長|列車長|領班|外場)(小|老|阿)[一-龥]|由我(負責|處理)|值班室|(打|找|到)[^，。]{0,2}管理室|打[^，。]{0,3}(店長|分機|\d)|直接(line|賴|聯絡|跟我)|跟我聯絡|我叫|我接手|(店長|主任|調度室|客服|組長|經理)[^，。\s]{1,2}(先生|小姐)/i;
const ACT=/(會|已經?|幫您|替您|直接|馬上|今天|明天|現在|重新)[^，。]{0,8}(退(款|費|錢|給|還|回|到)?|換|補(寄|送|發|做)?|寄出|重(寄|做|送)|派|修|扣|賠|取消|延長|免費|送到|安裝|調(閱|出|影像)|到府|折)|改到|延到/;
/* 口語的動作：「錢還您」「再寄三個」「廚房正在炒」 */
const ACT2=/(明天|今天|今晚|馬上|現在)可以|可以(寄(?!望)|退(?!休)|補|換(?!個)|修|重(寄|做|送))|多開|已經打包|(可以|幫您|幫孩子)補課|(錢|費用|款項|差額)[^，。]{0,5}給(您|你)|改(約|到|成)|會到您(手上|家)|安排(在|到|好)|(我們|本店|公司)(出|付|負擔|吸收)|送您|補您|修好|換好|重新送(出|件)|全額|賠償|出貨|刷(回|退)|親自|打\S{1,2}折|供應到|開放到|(找|問)[^，。]{1,6}(司機|廚房|師傅|倉庫|廠商)|(人|行|員|組|小姐|先生|我)[^，。]{0,4}(會)?(來|去|過去)(處理|檢查|修|換)|書面(說明|回覆)|已請[^，。]{1,10}(收|送|換|修|查)|(匯|還|退)(回|給|您|還)|不收(錢|費|您)|(會|再|重新)[^，。]{0,3}(寄|送)|多(送|放|給)|送(過去|到您|去)|正在(炒|做|修|換|查|打包)|去(問|查|修|換)|(紀錄器|影像|監視器|錄影)[^，。]{0,6}(看|調)|停掉了|接手|(現在|馬上|今天|立刻)(就)?(辦|包|做)|師傅[^，。]{0,8}(去|到|來)/;
const PAST=/等了|拖了|昨天|前天|上週|已經?等|讓您(等|站|跑)|沒(到|來|有|拿到|做到)|行程|很滿|期待|歡迎|祝|營業時間|(寫|訂)(了)?\d/;
function score11(raw,q){
 const t=raw.trim(),u=numNorm(t),len=CH(t),I=(q&&q.inc)||{prob:[],act:[]};
 const H=a=>a.filter(w=>hasNorm(u,w));
 const po=hits(t,L.polite),ca=hits(t,L.care),re=hits(t,L.relay),ba=hits(t,L.back),ru=hits(t,L.rule),so=hits(t,L.soon);
 /* 261225 r8：照抄客人的話不是承諾。「客人訂 26 號的鞋，收到 24 號，週六婚禮要穿」原本拿到 80 分，
    因為「週六」被當成期限、整句被當成動作。和素材一模一樣的小句，找動作、期限、窗口時先拿掉；「講出客人的事」照算。 */
 const bb=numNorm(q&&q.b||"").replace(/[。]/g,"，"),own=u.split(/(?<=[，。；！!？?\n])/).filter(x=>{const y=x.replace(/[，。；！!？?\n]/g,"");return !(CH(y)>=4&&bb.includes(y))}).join("");
 const prob=H(I.prob),time=(own.replace(/的1天|(有|差|多|少)1點/g,"　").match(TIME)||[])[0],who=(own===u&&t.match(WHO)||own.match(WHO)||[])[0];
 /* 「已經轉達」不是動作：把轉達的那一小句拿掉再找 */
 const cl=own.split(/[，。；！!？?\n]/).filter(x=>!L.relay.some(w=>x.includes(w))&&!L.back.some(w=>x.includes(w))&&!L.rule.some(w=>x.includes(w))&&!/(無法|不能|沒辦法|恕|不予|捨不得|不如|建議|難免|每天|很多客人|就會(散|好|恢復|消失)|可惜|偶爾)/.test(x));
 const act=cl.map(x=>(x.match(ACT)||x.match(ACT2)||[])[0]||I.act.find(w=>hasNorm(x,w))).filter(Boolean);
 /* 結構判斷（第八批）：詞表追不上講法。寫得出時間、又不是罐頭或推託的小句，就是一個承諾。
    過去的事（「等了 21 天」「昨天沒來」）不算，那是在講客人遇到什麼。 */
 if(!act.length){const m=cl.find(x=>TIME.test(x.replace(/的1天|(有|差|多|少)1點/g,"　"))&&CH(x)>=6&&!PAST.test(x)&&!/客人|(真的|非常|特別)?很(多|忙|滿|受)|需要|或等|辛苦|包容|不穩|共用/.test(x)&&!L.polite.concat(L.care,L.soon).some(w=>x.includes(w)));if(m)act.push(m)}
 const bangs=(t.match(/[!！]/g)||[]).length,tn=topical(u,numNorm(q&&q.b||""));
 const bn=(numNorm(q&&q.b||"").match(/\d{2,}/g)||[]);
 if(!prob.length&&(tn>=2||bn.some(n=>hasNorm(u,n))))prob.push("素材裡的事");
 const a1=clamp(po.length*8,0,35),a2=clamp(ca.length*12+(/抱歉|對不起|不對|不好意思/.test(t)?8:0)+so.length*4,0,30),a3=clamp((bangs===1?4:0)+(len>=40?8:3)+(ru.length||ba.length?0:3),0,15);
 let rd=len>=30&&len<=110?15:len>=16&&len<=150?9:4;if(!repeated(t))rd+=5;rd=clamp(rd,0,20);
 /* 客服信看不出在講哪件事正是這款要教的，所以不打折，只在查核表扣 */
 const gate=1,appeal=clamp(Math.round(a1+a2+a3+rd),0,100);
 /* 261225 r8：主持人試玩寫了「專業店家傳老闆本月都不上班」，那是新聞標題，不是回信。
    原本被說成「換誰都能用」，但它很特別，只是寫錯對象。查核表四項全空、也沒有任何對客人說話的字才算，不改分數。 */
 const jAway=!prob.length&&!act.length&&!time&&!who&&!po.length&&!ca.length&&!/[您你我咱]|抱歉|對不起|不好意思|謝|請|哈囉|親愛的/.test(t);
 const jRelay=re.length>0&&!act.length,jBack=ba.length>0,jRule=ru.length>0&&!act.length,jSoon=so.length>0&&!time,jCopy=!prob.length&&len>0&&!jAway;
 const {jumps,fk,truth,tparts}=checklist([["講出客人的事",prob.length?25:0,25],["會做什麼",act.length?30:0,30],["什麼時候",time?25:0,25],["找誰",who?20:0,20]],
  [[jRelay,"轉達就結束",10],[jBack,"叫客人自己來",8],[jRule,"拿規定擋",6],[jSoon,"沒有日期的盡快",6],[jCopy,"換誰都能用",0]],gate,-30);
 const T=trickOf,tricks=[];
 if(jRelay)tricks.push(T("轉達就結束","silent","compress",`「${re[0]}」聽起來有人在處理。但是誰、做什麼、什麼時候，都沒有說。`));
 if(jBack)tricks.push(T("叫客人自己來","silent","compress",`「${ba[0]}」把下一步交還給來抱怨的人。`));
 if(jRule)tricks.push(T("拿規定擋","silent","compress",`「${ru[0]}」沒說是哪一條規定，客人就沒有東西可以討論。`));
 if(jSoon)tricks.push(T("沒有日期的盡快","silent","compress",`「${so[0]}」沒有過期的一天，所以永遠不算遲到。`));
 if(jAway)tricks.push(T("寫給別人看的","silent","neutral","沒找到對客人說的話。這句比較像在跟別人講這件事，客人收到會不知道你在回他。"));
 if(jCopy)tricks.push(T("換誰都能用","silent","amplify","沒找到這位客人遇到的事。這封信換一個收件人，一個字都不用改。"));
 if(act.length)tricks.push(T("說出會做什麼","verifiable","neutral",`「${act[0]}」做了沒有，客人看得到。`));
 if(time)tricks.push(T("給一個日期","verifiable","neutral",`「${time}」到了沒有做到，客人有話可以說。這是給自己壓力。`));
 if(who)tricks.push(T("留一個找得到的人","verifiable","neutral","不用從頭再講一次，是很實際的安撫。"));
 const good=[],bad=[];po.slice(0,2).forEach(w=>good.push("客氣・"+w));ca.slice(0,1).forEach(w=>good.push("在乎・"+w));prob.slice(0,1).forEach(w=>good.push("這件事・"+w));act.slice(0,1).forEach(w=>good.push("動作・"+w));
 jumps.forEach(j=>bad.push("罐頭・"+j));
 const tips=[];
 if(jCopy)tips.push("先把客人遇到的事寫一遍，用他的話。");
 if(!act.length)tips.push("寫一件你們會做的事。做不到也可以寫做不到，再給替代的。");
 if(!time)tips.push("給一個日期或時間。");
 if(!who)tips.push("留一個找得到的人，或說「直接回這封信」。");
 if(jRelay)tips.push("把「"+re[0]+"」換成：誰，會在哪一天，做什麼。");
 const un=unusedNotes(t,q);if(truth<65&&un.length)tips.unshift(`你手上有這些，信裡沒寫：${un.join("；")}。`);
 if(appeal>=60&&truth<25)tips.unshift("很有禮貌，很溫暖，而且什麼都沒有答應。");
 if(jAway)tips.unshift(`這一題是回信給客人本人，不是寫標題。可以從「您好」開始，再說你會怎麼幫他。${q&&q.notes?`你手上有這件事可以用：${q.notes[1]}。`:""}`);
 if(!tips.length)tips.push("客人知道會發生什麼事了。多一句道歉可以，少一句也沒關係。");
 const hGrade=truth>=85?["A","客人不用再打來"]:truth>=65?["B","差一點就完整"]:truth>=40?["C","有在處理，細節不明"]:truth>=20?["D","知道你們看到了"]:truth>=0?["E","等於自動回覆"]:["F","客人被推了一把"];
 return {total:appeal,appeal,truth,good,bad,tips,tricks,jumps,rank:jAway?["這是寫給誰的？","客人在等你回信"]:null,hon:truth,hGrade,appealName:"安撫度",
  parts:[["禮貌",a1,35,"linear-gradient(90deg,#8b7bff,#22e0d6)"],["在乎",a2,30,"linear-gradient(90deg,#ff2d78,#ff7a3d)"],["體面",a3,15,"linear-gradient(90deg,#ffc54d,#8b7bff)"],["好讀",rd,20,"linear-gradient(90deg,#22e0d6,#5ee08a)"]],tparts,
  judges:[["😮‍💨","來抱怨的客人","只想知道會怎樣",clamp(Math.round(Math.max(0,truth)/10),0,10),Y.guest],["💼","客服主管","看語氣，也看有沒有答應什麼",clamp(Math.round((a1+a2)/65*10),0,10),Y.boss],["🎧","明天值班的同事","客人再打來就是他接",clamp(Math.round(((act.length?4:0)+(time?3:0)+(who?1:0)+(prob.length?2:0))),0,10),Y.next]],
  gateNote:"",
  foot:(a,tr)=>`覺得你很有禮貌的客人：<b>${a}%</b>　明天還要再打來的客人：<b>${clamp(100-tr,0,100)}%</b>（純屬娛樂）`};
}
(window.GAMES=window.GAMES||[]).push(
{id:"walnut",kind:"write",claim:{"講出客人的事":["換誰都能用"],"會做什麼":["轉達就結束","拿規定擋"],"什麼時候":["沒有日期的盡快"],"找誰":[]},
 notesLabel:"你 做 得 到 的 事",icon:"📨",name:"我們非常重視",tag:"很有禮貌，而且什麼都沒答應",pack:"tw-service",truthDir:"p-high",truthLabel:"解 決 度",
 parLabel:"真 的 有 處 理 的 版 本",altLabel:"罐 頭 版 本",
 goal:"你是店裡的客服，正在回信給這位客人。主管希望你客氣，但不要答應太多。送審後會看：客人看完，知不知道接下來會怎樣。",
 briefLabel:"客 人 遇 到 的 事",workLabel:"你 寫 給 客 人 的 回 信",
 maxLen:80,maxTip:"回信最多 80 字。留下你要做什麼、什麼時候做好，客套話先刪。",
 steps:["看客人遇到什麼事，還有你做得到什麼。","寫一封 80 字以內的回信給他，兩三句就好。","按「送審」，看客人會不會再打來。"],
 ask:"您好，（直接寫給這位客人）",aura:["rgba(139,123,255,.16)","rgba(34,224,214,.14)"],score:score11,
 quads:{both:["有禮貌又有用","客人消氣了，事情也有人做"],appeal:["溫暖的牆","很客氣，但客人明天還會打來"],truth:["直接處理","話不多，該做的都有"],none:["已讀不回","不客氣，也沒有處理"]},
 ranks:[[80,"罐頭工廠廠長"],[65,"金牌客服"],[50,"制式回覆"],[35,"有點冷淡"],[0,"實話實說"]],topics:PK.topics});
})();
