/* ===================== 今日一題：連續天數與成績分享 =====================
   261225 r7 第九批。哪一題由 app.js 的 DAY／dayIdx 決定，這裡只管畫面、連續天數和分享文字。
   連續天數只存在這台裝置：arena.daily.v1 = {d 最後玩的那天, n 連續幾天, best 最長}。不上傳。
   分享文字不放作品、不放答案，還沒玩的人看到也不會被劇透。 */
(function(){
const KEY="arena.daily.v1", nm=s=>String(s||"").replace(/\s+/g,"");
const load=()=>{try{const x=JSON.parse(localStorage.getItem(KEY)||"{}");return x&&typeof x==="object"?x:{}}catch(e){return {}}};
const on=()=>DAY&&S.queue.length===1&&S.queue[0]===dayIdx();
const date=()=>{const d=new Date(DAYNO()*864e5);return (d.getUTCMonth()+1)+"/"+d.getUTCDate()};
const bar=v=>{const n=Math.max(0,Math.min(5,Math.round(v/20)));return "🟩".repeat(n)+"⬛".repeat(5-n)};
function paint(){
 const el=$("dayBox"); if(!el)return; el.hidden=!on(); if(el.hidden)return;
 const x=load(), live=x.d===DAYNO()||x.d===DAYNO()-1;
 el.innerHTML=`<b>今日一題　${date()}</b>　今天大家都是這一題。${live&&x.n>1?`你已經連續玩了 ${x.n} 天。`:""}`;
}
function text(r,n){
 const head=`寫作擂台・今日一題 ${date()}\n${G.icon} ${G.name}`, tail=(n>1?`\n連續 ${n} 天`:"")+"\n"+location.origin+"/writing-arena/today/?from=daily";
 if(G.kind==="choice")return head+"\n"+(r.right?"✅ 答對":"❌ 答錯")+(r.sure?"，而且我很確定":"，我不太確定")+tail;
 return `${head}\n${bar(r.appeal)} ${nm(r.appealName)||"吸引力"} ${r.appeal}\n${bar(r.truth)} ${nm(r.honName||G.truthLabel)||"真實性"} ${r.truth}${tail}`;
}
function done(r){
 const el=$("dayShare"); if(!el)return; el.hidden=!on(); if(el.hidden)return;
 const t=DAYNO(), x=load();
 if(x.d!==t){x.n=x.d===t-1?(x.n|0)+1:1;x.d=t;x.best=Math.max(x.best|0,x.n);try{localStorage.setItem(KEY,JSON.stringify(x))}catch(e){}}
 const s=text(r,x.n);
 el.innerHTML=`<div class="lbl">今 日 成 績</div><pre class="dcard">${esc(s)}</pre><button type="button" class="go" id="dayGo">分享成績</button><p class="dnote" id="dayMsg">裡面沒有你寫的內容，也沒有答案。明天會換一題。</p>`;
 $("dayGo").onclick=async()=>{$("dayMsg").textContent=await share(r)};
}
/* 回傳要顯示的說明；取消分享就回原本那句 */
async function share(r){
 const s=text(r,load().n|0), base="裡面沒有你寫的內容，也沒有答案。明天會換一題。";
 if(navigator.share){try{await navigator.share({text:s});return base}catch(e){if(e&&e.name==="AbortError")return base}}
 try{await navigator.clipboard.writeText(s);return "已複製，貼到任何地方都可以。"}catch(e){return "請長按下面的文字複製。"}
}
window.DAILY={paint,done,text,on,share};
paint();
})();
