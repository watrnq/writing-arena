/* ===================== 遊戲十八：溫馨小套房 =====================
   261225 r7 新增。id 是 marble，刻意和顯示名無關（編號 9 定案）。
   第一軸「想看房」。第二軸「老實度」：素材裡的三個缺點和真正要付的錢，講了幾項。
   查核表的項目名稱隨題目變（「沒有窗戶」「樓下很吵」），所以用 claimAny，不列死的對照表。
   黑話對照只說「可能」：近捷運有時候真的很近。 */
(function(){
const PK=window.PACKS["tw-rental"],L=PK.lex,Y=PK.say;
const N=s=>String(s).replace(/\s+/g,"").replace(/,/g,"");
const LIE=/(有|附|含|裝|帶)[^，。]{0,3}(電梯|對外窗|大窗|冷氣|洗衣機|停車位|車位|廁所|洗手間)|(隔音|採光|熱水)[^，。不沒]{0,3}(好|佳|讚|棒|充足|正常|一流|穩定)|(不會|不必|不用|免|從不|絕不|沒有?)[^，。]{0,3}(漏水|故障|淹|積水|發霉|壁癌|蟑螂|吵|封路|擔心|煩惱|怕|等|門禁|施工)|(?<!不|不可)(可以|能|歡迎)[^，。不]{0,4}(過夜|開伙|報稅|煮|放桌子)|(離|遠離)[^，。]{0,4}(熱炒|廟|工地|回收場)[^，。]{0,3}(遠)|大樓電梯/;
function score18(raw,q){
 const t=N(raw.trim()),len=CH(t),I=(q&&q.inc)||{rent:[],size:[],extra:[],flaw:[]},u=numNorm(raw.trim()),H=a=>a.filter(w=>hasNorm(u,w));
 const rent=H(I.rent),size=H(I.size),extra=H(I.extra),
  /* 「有電梯」「隔音很好」提到了缺點，但講的是反話。命中的那一小句如果是在掛保證，就不算老實講。 */
  cl=raw.trim().split(/[，。、；！!\n]/).filter(x=>!LIE.test(x)||/(沒有?|無|不)[^，。]{0,3}(電梯|對外窗|窗|冷氣|洗衣機|停車位|車位|廁所|洗手間|隔音)/.test(x)).map(numNorm),
  fl=I.flaw.map(([n,w])=>[n,w.filter(x=>cl.some(c=>hasNorm(c,x)))]);
 const eu0=PK.euph.filter(([w,,re])=>t.includes(w)||re&&re.test(t)),
  /* 「出入單純」裡面有「單純」，只留長的那一個 */
  eu=eu0.filter(([w])=>!eu0.some(([o])=>o!==w&&o.includes(w))),hy=hits(t,L.hype),rush=hits(t,L.rush);
 const told=fl.filter(x=>x[1].length).length,tn=topical(t,N(q&&q.b));
 const bangs=(t.match(/[!！]/g)||[]).length,clauses=(t.match(/[，、：；。]/g)||[]).length;
 const plus=/優點|台水台電|照帳單|適合|走路\d+分鐘|很安靜|家具新|陽台|可以談|建議/.test(t);
 const a1=clamp(eu.length*8+(len>=20?4:0),0,30),a2=clamp(hy.length*6+rush.length*5+(bangs?3:0),0,25),a3=clamp((rent.length?9:0)+(size.length?6:0)+(plus?10:0)+told*2,0,25);
 let rd=len>=30&&len<=110?14:len>=16&&len<=140?9:3;rd+=clauses>=2&&clauses<=12?4:1;if(!repeated(t))rd+=2;rd=clamp(rd,0,20);
 const gate=tn===0&&!rent.length&&!size.length?.7:1,appeal=clamp(Math.round((a1+a2+a3+rd)*gate),0,100);
 /* 講了缺點又用黑話不算蓋掉；一個缺點都沒講才算 */
 const jEuph=eu.length>0&&told<2,jRush=rush.length>0,jNone=told===0,jMoney=!rent.length;
 /* 261225 r8：主持人提供的兩個實際情況。只提醒、不影響查核表的分數。
    法規 261225 查過內政部：2024/7/15 起的新約，按度收費不得超過電費單的「當期每度平均電價」；
    契約不得禁止房客申請租金補貼，也不得以此為由漲租。規定會改，改版時要重查。 */
 const b0=numNorm(q&&q.b||""),deg=(u.match(/(?:1度|每度)[^，。]{0,3}?(\d+(?:\.\d+)?)(?:元|塊)/)||[])[1],bill=/台水|台電|電費單|照帳單/.test(t)&&!/不給看|看不到電費單|不提供電費單|沒有電費單|比台電貴/.test(t);
 const jBill=bill&&/(1度|每度)[^，。]{0,3}\d/.test(b0),sub=/租補|租金補貼|租屋補助|補助/.test(t)&&/加|多收|不能|不可以|不給|禁止/.test(t);
 const {jumps,fk,truth,tparts}=checklist([["租金多少",rent.length?15:0,15],["多大",size.length?10:0,10],["還要付什麼",extra.length?15:0,15],...fl.map(([n,w])=>[n,w.length?20:0,20])],
  [[jEuph,"用黑話蓋過去",10],[jRush,"催你快簽",6],[jNone,"缺點一個都沒講",0],[jMoney,"沒寫多少錢",0],[jBill,"電費說得比較好聽",10]],gate,-30);
 const T=trickOf,tricks=[];
 eu.slice(0,3).forEach(([w,m])=>tricks.push(T(`黑話・${w}`,"silent",jEuph?"compress":"amplify",`${m}。看到這個詞，看房的時候就問這件事。`)));
 if(jRush)tricks.push(T("催你快簽","silent","compress",`「${rush[0]}」不想讓你多看一間來比較。`));
 if(jBill)tricks.push(T("電費說得比較好聽","false-claim","compress","素材寫的是一度固定收多少，不是照帳單。房客第一次收到電費就會發現。"));
 if(bill&&!jBill)tricks.push(T("水電照帳單","verifiable","neutral","房客可以自己對帳。這是真的優點，寫出來很加分。"));
 if(+deg>=5)tricks.push(T(`電費一度 ${deg} 元`,"silent","neutral","2024 年 7 月 15 日以後的新租約，每度不能超過電費單上的「當期每度平均電價」。看到固定收 5 元、6 元，先請房東拿電費單出來比。"));
 if(/押(金)?[^，。]{0,3}([3-9]|1\d)個月|押[三四五六]/.test(numNorm(raw))&&!/店面|車位/.test(q&&q.c||""))tricks.push(T("押金超過兩個月","silent","neutral","住宅租約的押金，最高是兩個月租金。超過的部分可以要求房東改掉。"));
 if(sub)tricks.push(T("拿租補當條件","silent","neutral","你有老實寫出來。但契約不能禁止房客申請租金補貼，也不能因為申請就漲租。遇到的話可以打 1950 問。"));
 if(jNone)tricks.push(T("缺點一個都沒講","silent","compress","沒找到素材裡的任何一個缺點。來看房的人會自己發現，而且會生氣。"));
 fl.filter(x=>x[1].length).slice(0,2).forEach(([n])=>tricks.push(T(`老實講・${n}`,"verifiable","neutral","介意的人不會來，不介意的人會放心。兩邊都省一趟。")));
 const good=[],bad=[];eu.slice(0,2).forEach(x=>good.push("黑話・"+x[0]));hy.slice(0,2).forEach(w=>good.push("吸睛・"+w));fl.filter(x=>x[1].length).forEach(x=>good.push("缺點・"+x[0]));
 if(gate<1)bad.push("看不出是哪一間");jumps.forEach(j=>bad.push("隱瞞・"+j));
 const tips=[],miss=fl.filter(x=>!x[1].length).map(x=>x[0]);
 if(miss.length)tips.push("還沒寫到："+miss.join("、")+"。");
 if(jEuph)tips.push("把「"+eu[0][0]+"」換成它原本的意思，再讀一次。");
 if(!extra.length)tips.push("除了租金，還要付什麼？租的人比的是每個月總共多少。");
 if(told===3&&!plus)tips.push("缺點都講了，再補一個真的優點，或寫適合誰住。");
 if(appeal>=60&&truth<30)tips.unshift("會有很多人來看房，然後很多人轉頭就走。");
 if(!tips.length)tips.push("來看房的人不會有意外，這種廣告租得慢一點，但住得久。");
 const hGrade=truth>=85?["A","看房不會有意外"]:truth>=65?["B","大部分都講了"]:truth>=40?["C","到現場會發現兩件事"]:truth>=20?["D","只講了對自己有利的"]:truth>=0?["E","和實際的房子是兩間"]:["F","來看房的人會生氣"];
 return {total:appeal,appeal,truth,good,bad,tips,tricks,jumps,hon:truth,hGrade,appealName:"想看房",
  parts:[["黑話",a1,30,"linear-gradient(90deg,#ff2d78,#ff7a3d)"],["吸睛",a2,25,"linear-gradient(90deg,#ff7a3d,#ffc54d)"],["具體",a3,25,"linear-gradient(90deg,#22e0d6,#5ee08a)"],["好讀",rd,20,"linear-gradient(90deg,#8b7bff,#22e0d6)"]],tparts,
  judges:[["🧳","在找房子的人","已經看了十七間",clamp(Math.round(appeal/10),0,10),Y.seeker],["📦","上一位房客","剛剛搬走",clamp(Math.round(Math.max(0,truth)/10),0,10),Y.past],["🔑","房東","想快點租掉",clamp(Math.round((a1+a2)/55*7+(told?0:3)),0,10),Y.owner]],
  gateNote:gate<1?`看不出是哪一間，兩個分數都打了 ${Math.round(gate*100)} 折`:"",
  foot:(a,tr)=>`會打電話來的人：<b>${a}%</b>　到現場才發現不對的人：<b>${clamp(100-tr,0,100)}%</b>（純屬娛樂）`};
}
(window.GAMES=window.GAMES||[]).push(
{id:"marble",kind:"write",claimAny:true,icon:"🏠",name:"溫馨小套房",tag:"溫馨是多小？近捷運是走幾分鐘？",
 pack:"tw-rental",truthDir:"p-high",first:[1,3,16,20,21,22],briefLabel:"房 子 的 真 實 情 況",workLabel:"你 寫 的 租 屋 廣 告",
 maxLen:100,maxTip:"廣告最多 100 字。留下價錢、坪數和缺點，其他的先刪。",
 steps:["你是房東。先看這間房子的真實情況。","寫一則 100 字以內的廣告把它租出去，黑話隨便你用。","按「送審」，看來看房的人會不會生氣。"],truthLabel:"老 實 度",parLabel:"老 實 的 廣 告",altLabel:"滿 滿 黑 話 的 廣 告",
 goal:"你是房東，這間房子有三個缺點，你要把它租出去。寫一則廣告，黑話可以用。送審後會看：來看房的人，會不會覺得被騙。",
 ask:"寫一則租屋廣告…",aura:["rgba(255,197,77,.16)","rgba(34,224,214,.14)"],score:score18,
 quads:{both:["良心房東","缺點都講了，還是有人想來看"],appeal:["廣告很美","很多人來看，很多人轉頭就走"],truth:["勸退文","什麼都說了，再補一個優點吧"],none:["空了半年","不吸引人，也沒說實話"]},
 ranks:[[80,"金牌仲介"],[65,"黑話通"],[50,"代管業者"],[35,"新手房東"],[0,"貼在電線桿"]],topics:PK.topics});
})();
