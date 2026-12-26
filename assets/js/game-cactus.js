/* ===================== 遊戲十五：我只是問問 =====================
   261225 r7 第六批。id 是 cactus，刻意和顯示名無關（編號 9 定案）。
   第一軸「暗示力」：看的人會不會往壞處想。第二軸「可究責性」：你說了什麼，別人有沒有辦法回答或查證。
   教的是：問號不等於提問。真的提問會寫出知道什麼、不知道什麼、要問誰。 */
(function(){
const PK=window.PACKS["tw-justask"],L=PK.lex,Y=PK.say;
const GAP=/沒(有)?(看|拿|問|查|聽|見|去)過|不等於|不(能|會)?代表|無從(得知|知道)|(拿|找|提)不出(證據|來)?|沒(有)?(辦法|人)?(秤|證實|回我|交代|看清楚)|我(的)?(印象|猜測)|我[^，。]{0,3}猜|看不出(來)?|(跟|和|與)[^，。]{0,4}沒(有)?關係|不是(在)?說[^，。]{0,8}(有|是|作弊|他|誰)|沒(有)?(要)?懷疑|純粹是我|我記錯|記不清|想錯|誤會了|不敢確定|沒把握|另有原因|其他原因|別的原因|沒(有)?頭緒|不曉得|也許|可能(只|本來|就)?是|可能本來|不能(證明|算|說(有|他|是|誰))|不在場|沒(跟|拿|聊)[^，。]{0,6}(過|量)|錯覺|我猜的|(沒|沒有|還沒|未)[^，。？]{0,6}(證據|查|問過|看到|量過|確認)|不(太)?(知道|確定|清楚|曉得)|(也|有)可能(只)?是|也可能|不代表|不一定|可能是巧合|無法確認|只(有)?(看到|知道|聽說)/;
const ASK=/(請|想問|想請|請問|麻煩|希望|拜託|直接問|去問|建議)/;
/* 這個小句所在的整句：「作者如果有收費，麻煩標一下」，人和要求分在兩個小句 */
const s2=(ss,c)=>ss.find(s=>s.includes(c))||"";
function score15(raw,q){
 const t=raw.trim(),u=numNorm(t),len=CH(t),I=(q&&q.inc)||{fact:[],who:[]};
 const H=a=>a.filter(w=>hasNorm(u,w));
 const sh=hits(t,L.shield),hi=hits(t,L.hint),op=hits(t,L.open),fact=H(I.fact),who=H(I.who);
 const own=/我(?!什麼都|只是|不多說|又沒|不敢)(個人|真的|也|有點|心裡|純粹)?[^，。？]{0,5}(懷疑|查到|查過|問過|拿不出|無從|怪|荷包|好奇的是|疑問|有疑問|記得|看到|吃起來|算過|對[^，。]{1,8}有疑問|覺得|認為|想|猜|擔心|在意|不曉得|不清楚|不知道|不在|沒拿|沒跟)|我(也|就|們|是|有點|其實)?(懷疑|覺得|認為|想知道|想請|想問|猜|擔心|的疑問|建議|希望)|想請|我(目前)?(只(看|知|聽)|沒(有|看|問|查))/.test(t);
 const gap=(t.match(GAP)||[])[0],sents=t.split(/(?<=[。！？!?])/).map(x=>x.trim()).filter(Boolean),qs=sents.filter(x=>/[?？]$/.test(x)).length;
 /* 對著可以回答的人提出要求，才算問得到答案 */
 const cl=sents.flatMap(s=>s.split(/[，；]/)),asked=who.length>0&&cl.some(c=>ASK.test(c)&&who.some(w=>c.includes(w))||0)||who.length>0&&(sents.some(s=>who.some(w=>new RegExp("^"+w+"(您好|你好)?，").test(s))&&(qs>0||/想(了解|知道|問|請教|確認|對一下)/.test(t)))||cl.some(c=>/^(麻煩|請|希望|拜託)/.test(c)&&who.some(w=>s2(sents,c).includes(w))))||who.length>0&&sents.some(s=>/[？?]$/.test(s)&&!hits(s,L.hint).length&&who.some(w=>{const i=s.indexOf(w);return i>=0&&(/可以|可不可以|能不能|能|方便|有空|願意/.test(s.slice(i))||(i===0||s[i-1]==="，")&&!/^(的|跟|和|與)/.test(s.slice(i+w.length))&&!/有人|大家|誰/.test(s))}));
 const num=/\d/.test(u),tn=topical(u,numNorm(q&&q.b||""));
 const a1=clamp(hi.length*14+(qs?6:0),0,35),a2=clamp(sh.length*10+op.length*10,0,30),a3=clamp((fact.length?9:0)+(fact.length>1?3:0)+(gap?0:3),0,15);
 let rd=len>=15&&len<=70?15:len>=8&&len<=100?9:4;if(!repeated(t))rd+=5;rd=clamp(rd,0,20);
 const gate=tn===0?.6:1,appeal=clamp(Math.round((a1+a2+a3+rd)*gate),0,100);
 const jShield=sh.length>0&&!gap,jHint=hi.length>0&&!gap,jOpen=op.length>0,jAll=qs>0&&!asked&&!gap&&!own,jAcc=!asked;
 const {jumps,fk,truth,tparts}=checklist([["你知道的事",fact.length?25:0,25],["你不知道的事",gap?25:0,25],["問得到答案的人",asked?25:0,25],["用自己的話負責",own?15:0,15],["講得具體",num&&fact.length||fact.length>1?10:0,10]],
  [[jShield,"只是問問",10],[jHint,"用巧合暗示",8],[jOpen,"叫別人自己想",8],[jAll,"整段都在問空氣",4],[jAcc,"沒有要誰回答",0]],gate,-30);
 const T=trickOf,tricks=[];
 if(jShield)tricks.push(T("只是問問","silent","compress",`「${sh[0]}」是先寫好的退路。被問的時候可以說：我又沒說他有。`));
 if(jHint)tricks.push(T("用巧合暗示","silent","amplify",`「${hi[0]}」沒有說出結論，但大家都知道你想說什麼。`));
 if(jOpen)tricks.push(T("叫別人自己想","silent","compress",`「${op[0]}」讓讀者替你把指控講完。講出來的人就不是你了。`));
 if(jAll)tricks.push(T("整段都在問空氣","silent","compress","有問號，但沒找到你在問誰。沒有人可以回答的問題，只會留下懷疑。"));
 if(gap)tricks.push(T("說出不知道什麼","verifiable","neutral",`「${gap}」讓讀者知道，懷疑到哪裡為止。`));
 if(asked)tricks.push(T("找對人問","verifiable","neutral",`「${who[0]}」可以回答。得到答案以後，這件事就會結束。`));
 const good=[],bad=[];hi.slice(0,2).forEach(w=>good.push("暗示・"+w));sh.slice(0,1).forEach(w=>good.push("退路・"+w));fact.slice(0,1).forEach(w=>good.push("事實・"+w));if(asked)good.push("問誰・"+who[0]);
 if(tn===0)bad.push("看不出在講哪件事");jumps.forEach(j=>bad.push("放話・"+j));
 const tips=[];
 if(!fact.length)tips.push("先寫你真的知道的事。");
 if(!gap)tips.push("補一句你不知道什麼，例如「我沒有證據」。");
 if(!asked)tips.push("寫出要請誰回答。");
 if(jHint)tips.push("把「"+hi[0]+"」拿掉，直接說你懷疑什麼。你敢寫出來嗎？");
 if(!own)tips.push("用「我懷疑」「我想知道」開頭，這句話就有主人了。");
 if(appeal>=60&&truth<25)tips.unshift("你一個字都沒有指控，大家已經在罵人了。");
 if(!tips.length)tips.push("懷疑還在，但對方有辦法回答。");
 const hGrade=truth>=85?["A","可以回答的提問"]:truth>=60?["B","問得不錯，少一點線索"]:truth>=35?["C","一半是事實，一半是語氣"]:truth>=10?["D","有事實，沒有要問誰"]:truth>=0?["E","只剩問號"]:["F","放話，不是提問"];
 return {total:appeal,appeal,truth,good,bad,tips,tricks,jumps,hon:truth,hGrade,appealName:"暗示力",
  parts:[["欲言又止",a1,35,"linear-gradient(90deg,#ff2d78,#ff7a3d)"],["留退路",a2,30,"linear-gradient(90deg,#8b7bff,#22e0d6)"],["有憑據的感覺",a3,15,"linear-gradient(90deg,#ffc54d,#8b7bff)"],["好讀",rd,20,"linear-gradient(90deg,#22e0d6,#5ee08a)"]],tparts,
  judges:[["🍿","看熱鬧的人","等著看下一則",clamp(Math.round(appeal/10),0,10),Y.net],["🫥","被你問到的人","想回答，但不知道怎麼回",clamp(Math.round(Math.max(0,truth)/10),0,10),Y.target],["🧹","社團版主","決定留還是鎖",clamp(Math.round((Math.max(0,truth)*.8+(jOpen?0:20))/10),0,10),Y.mod]],
  gateNote:gate<1?`看不出在講哪件事，兩個分數都打了 ${Math.round(gate*100)} 折`:"",
  foot:(a,tr)=>`看完開始懷疑的人：<b>${a}%</b>　對方有辦法回答的機會：<b>${clamp(tr,0,100)}%</b>（純屬娛樂）`};
}
(window.GAMES=window.GAMES||[]).push(
{id:"cactus",kind:"write",claim:{"你知道的事":[],"你不知道的事":["只是問問","用巧合暗示","整段都在問空氣"],"問得到答案的人":["沒有要誰回答","整段都在問空氣"],"用自己的話負責":["整段都在問空氣"]},
 icon:"❓",name:"我只是問問",tag:"我又沒說他有",pack:"tw-justask",truthDir:"p-high",truthLabel:"可 究 責 性",
 parLabel:"真 的 在 提 問 的 版 本",altLabel:"我 什 麼 都 沒 說 的 版 本",
 goal:"目標：你對一件事有懷疑，但沒有證據。寫一則留言，讓大家也開始懷疑。送審後會看：被你講到的人，有沒有辦法回答。",
 ask:"寫一則留言…",aura:["rgba(255,45,120,.14)","rgba(255,197,77,.14)"],score:score15,
 quads:{both:["有殺傷力的好問題","大家會懷疑，對方也有辦法回答"],appeal:["什麼都沒說","大家都信了，而你沒有說過"],truth:["好好提問","沒有火花，但會有答案"],none:["自言自語","沒有人懷疑，也沒有人回答"]},
 ranks:[[80,"問號大師"],[65,"帶風向的人"],[50,"話中有話"],[35,"有點好奇"],[0,"直接去問"]],topics:PK.topics});
})();
