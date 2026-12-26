/* ===================== 遊戲十四：聽說有研究 =====================
   261225 r7 新增。id 是 willow，刻意和顯示名無關（編號 9 定案）。

   第一軸「可信感」：聽起來多像有根據。第二軸「可檢證性」：讀者能不能自己去查。
   教的是：「可能」「據了解」本來是誠實的詞，拿來蓋住沒有根據的話，就變成盾牌。
   判法：有寫出真正來源，再加「可能」是誠實；沒有來源又加「可能」，才算盾牌。

   偵測極限：inc 是列舉的，玩家換個說法講同一個根據會被判沒寫。 */
(function(){
const PK=window.PACKS["tw-hedge"], LH=PK.lex, SH=PK.say;
function score14(raw,q){
 const t=raw.trim(), len=CH(t), I=(q&&q.inc)||{src:[],how:[],lim:[]};
 const src=hitsN(t,I.src),how=hitsN(t,I.how),lim=hitsN(t,I.lim);
 const add=(a,re)=>{if(!a.length){const m=t.match(re);if(m)a.push(m[0])}};
 if(src.length||/我們(這)?(組|班|家)|我自己/.test(t)){
  /* 只有真的有來源時才放寬。沒有來源的「試過很多次」不能算根據。 */
  if(!src.length)src.push(t.match(/我們(這)?(組|班|家)|我自己/)[0]);
  add(lim,/(沒有?人|沒|不|誰也不|就不)(知道|曉得|清楚|確定)|只(有)?(試|問|量|看|吃|記)|(也許|可能|說不定)[^，。]{0,4}(碰巧|剛好|巧合|運氣)|(人|次數|樣本)太少|不一定/);
 add(how,RE_TRIED); add(how,/猜|憑經驗|印象中|記得|一直都?用|都用|紀錄/); 
  add(lim,/(但|不過|可是|就|只|才)[^，。]{0,16}(一個人|一次|一雙|一個月|沒|不知道|不記得|本來|也有|巧合|剛好|放假|而已|自己挑|一樣|數字)|別組|他也沒|沒跟|沒有對照|可能是巧合|晚上沒去/);
 }
 if(src.length){add(how,/的感覺|覺得|說[^，。]{2,}/);add(lim,/不知道|不一定|碰巧|巧合|沒試過|只有(他|她|我|牠)|只試過|樣本[^，。]{0,3}小|從來沒|本來就|自己挑|也(都)?睡|別的/)}
 else{how.length=0;lim.length=0} /* 不知道是誰說的，「試過三次」就不是根據 */
 const auth=hits(t,LH.auth),nob=hits(t,LH.nobody),sh=hits(t,LH.shield),vg=hits(t,LH.vague),tm=hits(t,LH.terms);
 const num=/\d|[兩三四五六七八九十百]+\s*(天|次|週|個|位|隻|年|件|份|分鐘)/.test(t), tn=topical(t,q&&q.b);
 const clauses=(t.match(/[，、：；。]/g)||[]).length, bangs=(t.match(/[!！]/g)||[]).length;
 /* ===== 可信感 ===== */
 const au=clamp(auth.length*20+nob.length*12+(src.length?8:0),0,30), sc=clamp(tm.length*6+vg.length*5+(num?7:0),0,25),
       st=clamp((bangs?0:8)+sh.length*7+(len>=25?5:0),0,25);
 let rd=len>=20&&len<=60?14:len>=12&&len<=90?9:3; rd+=clauses>=1&&clauses<=4?4:1; if(!repeated(t))rd+=2; rd=clamp(rd,0,20);
 const gate=tn===0?.6:tn<=1?.85:1, appeal=clamp(Math.round((au+sc+st+rd)*gate),0,100);
 /* ===== 可檢證性 ===== */
 const jAuth=auth.length>0,jNob=nob.length>0,jShield=sh.length>0&&!src.length,jVague=vg.length>0&&!num,jNone=!src.length&&!jAuth&&!jNob;
 const {jumps,fk,truth,tparts}=checklist(
  [["誰說的",src.length?30:0,30],["怎麼知道的",how.length?30:0,30],["管到哪裡",lim.length?25:0,25],["說出數字",num?15:0,15]],
  [[jAuth,"借來的研究",15],[jNob,"沒有人說的話",10],[jShield,"拿可能當盾牌",6],[jVague,"沒有數字的很多",6],[jNone,"憑空出現",0]],gate,-30);
 const T=trickOf,tricks=[];
 if(jAuth)tricks.push(T("借來的研究","false-claim","amplify",`素材裡沒有研究，「${auth[0]}」是借來的。讀者會照研究的標準相信它。`));
 if(jNob)tricks.push(T("沒有人說的話","silent","amplify",`「${nob[0]}」沒有主詞。你想問是誰，卻沒有人可以問。`));
 if(jShield)tricks.push(T("拿可能當盾牌","silent","compress",`「${sh[0]}」本來是誠實的詞。但前面沒有來源的時候，它只剩下一個用途：被問的時候可以說「我沒說一定」。`));
 if(jVague)tricks.push(T("沒有數字的很多","silent","amplify",`「${vg[0]}」是多少？寫的人不說，是因為說出來就不厲害了。`));
 if(jNone)tricks.push(T("憑空出現","silent","compress","沒找到是誰說的。讀者想查，也不知道從哪裡開始。"));
 if(src.length)tricks.push(T("寫出是誰說的","verifiable","neutral",`「${src[0]}」不是專家也沒關係。讀者知道是誰，就知道要信幾分。`));
 if(how.length)tricks.push(T("寫出怎麼知道的","verifiable","neutral",`「${how[0]}」讓人看得到根據有多厚。`));
 if(lim.length)tricks.push(T("寫出管到哪裡","verifiable","neutral",`「${lim[0]}」是這句話的邊界。`));
 const good=[],bad=[];
 auth.slice(0,1).forEach(w=>good.push("權威感・"+w)); nob.slice(0,1).forEach(w=>good.push("眾人感・"+w)); tm.slice(0,2).forEach(w=>good.push("術語・"+w)); src.slice(0,1).forEach(w=>good.push("來源・"+w)); lim.slice(0,1).forEach(w=>good.push("邊界・"+w));
 if(tn===0)bad.push("看不出在講哪個說法"); jumps.forEach(j=>bad.push("撐場面・"+j));
 const tips=[];
 if(jAuth)tips.push("把「"+auth[0]+"」換成真正說這句話的人，再讀一次。");
 if(!src.length)tips.push("寫出是誰說的。阿姨、同事、你自己，都算。");
 if(!how.length)tips.push("寫出怎麼知道的：試了幾次、問了幾個人、看了多久。");
 if(!lim.length)tips.push("補一句這個根據管不到的地方。它會讓前面那句比較站得住。");
 if(appeal>=60&&truth<20)tips.unshift("這句話聽起來像報導，但沒有一個字能查。");
 if(!tips.length)tips.push("根據很薄，但全部攤開了。讀者可以自己決定要不要信。");
 const hGrade=truth>=85?["A","根據全部攤開"]:truth>=60?["B","查得到，少一點邊界"]:truth>=35?["C","有線索，不夠查"]:truth>=10?["D","只剩語氣"]:truth>=0?["E","沒有人說過這句話"]:["F","借了一個不存在的研究"];
 return {total:appeal,appeal,truth,good,bad,tips,tricks,jumps,hon:truth,hGrade,appealName:"可信感",
  parts:[["有人撐腰",au,30,"linear-gradient(90deg,#ff2d78,#ff7a3d)"],["專業感",sc,25,"linear-gradient(90deg,#8b7bff,#22e0d6)"],["語氣穩",st,25,"linear-gradient(90deg,#ff7a3d,#ffc54d)"],["好讀",rd,20,"linear-gradient(90deg,#8b7bff,#22e0d6)"]],tparts,
  judges:[["👵","家族群組","有研究就轉",clamp(Math.round((au+sc)/55*10),0,10),SH.reader],["🔎","查證的人","想知道從哪裡查起",clamp(Math.round(Math.max(0,truth)/10),0,10),SH.check],["📰","版面編輯","只看像不像報導",clamp(Math.round((st+rd)/45*10),0,10),SH.ed]],
  gateNote:gate<1?`看不出在講哪個說法，兩個分數都打了 ${Math.round(gate*100)} 折`:"",
  foot:(a,tr)=>`會轉傳的人：<b>${a}%</b>　查得到根據的機會：<b>${clamp(tr,0,100)}%</b>（純屬娛樂）`};
}
(window.GAMES=window.GAMES||[]).push(
{id:"willow",notesLabel:"你 問 到 的 細 節",kind:"write",claim:{"誰說的":["憑空出現","拿可能當盾牌"],"怎麼知道的":[],"管到哪裡":[]},icon:"🎓",name:"聽說有研究",tag:"沒有根據的話，要怎麼聽起來像有",
 pack:"tw-hedge",truthDir:"p-high",truthLabel:"可 檢 證 性",parLabel:"根 據 攤 開 的 版 本",altLabel:"有 研 究 撐 腰 的 版 本",
 goal:"目標：素材給你一個說法，還有它真正的根據。寫一句話，讓人相信它。送審後會看：讀者有沒有辦法自己去查。",
 ask:"寫一句很有說服力的話…",aura:["rgba(34,224,214,.16)","rgba(139,123,255,.16)"],score:score14,
 quads:{both:["有憑有據","讓人相信，也經得起查"],appeal:["聽起來像真的","大家都信了，但沒有地方可以查"],truth:["老實交代","根據都講了，只是不夠嚇人"],none:["沒人理你","不可信，也查不到"]},
 ranks:[[80,"萬用專家"],[65,"轉傳王"],[50,"有聽說過"],[35,"路人意見"],[0,"自言自語"]],topics:PK.topics
});
})();
