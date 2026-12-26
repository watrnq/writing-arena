const GAMES=window.GAMES||[];

/* ===================== 教室模式 =====================
   261225 r7 第五批。網址加 ?class=1 就開，可以再加 q 指定題目：
     寫作題用題號（從 1 開始）  ?class=1&q=3,12
     選擇題用題目 id            ?class=1&q=h01,c05
   開了之後：不連資料庫、不寫本機紀錄、不進待傳佇列、不顯示名人堂與暱稱欄。
   做法是把 LIVE 關掉，所以走的是「未上線」那條已經測過的路，不是另外一套。
   題號就是題庫裡的順序：新題一律插在 WEEKLY-INSERT 上方（最後面），舊連結才不會指到別題。 */
const URLQ=(()=>{try{return new URLSearchParams(location.search)}catch(e){return new URLSearchParams("")}})();
const CLASS=URLQ.get("class")==="1";
if(CLASS){window.LIVE=false; document.body.classList.add("classroom")}
/* ===================== 今日一題 =====================
   261225 r7 第九批。/today/ 會轉到今天那一款的 ?day=1。日期一律用台灣時間，大家換題的時刻才會一樣。
   哪一款：上線的遊戲輪流（window.DAYIDS，Hugo 產生）。哪一題：由日期算，不用存在任何地方。
   網址上的遊戲不是今天那款就當一般頁面，舊連結不會壞。教室模式優先。 */
const DAYNO=()=>Math.floor((Date.now()+288e5)/864e5);
const DAYIDS=window.DAYIDS||[];
const DAY=!CLASS&&URLQ.get("day")==="1"&&DAYIDS.length>0&&GAMES.length>0&&DAYIDS[DAYNO()%DAYIDS.length]===GAMES[0].id;
let dayUsed=false, oneUsed=false;
const dayIdx=()=>(Math.floor(DAYNO()/DAYIDS.length)*37+11)%G.topics.length;
/* 261225 r8：選擇題的「考考朋友」用 ?q=<題目 id> 開同一題。不是教室模式時只認題目 id，而且只收一題。 */
const askedIdx=()=>{
 if(!CLASS){const i=G.topics.findIndex(t=>t.id&&t.id===URLQ.get("q")); return i>=0&&!oneUsed?[i]:[]}
 const out=(URLQ.get("q")||"").split(",").map(x=>x.trim()).filter(Boolean).map(x=>{
  const byId=G.topics.findIndex(t=>t.id===x); return byId>=0?byId:/^\d+$/.test(x)?+x-1:-1});
 return [...new Set(out)].filter(i=>i>=0&&i<G.topics.length).slice(0,20)};
const classLink=i=>location.origin+location.pathname+"?class=1&q="+(G.topics[i].id||i+1);
function paintClass(){
 const el=$("classBox"); if(!el||!CLASS)return;
 const i=S.queue[S.i], n=askedIdx().length;
 el.innerHTML=`<b>教室模式</b>　作品不上傳、不記名、不留紀錄。${n?`老師指定了 ${n} 題。`:""}<br>這一題的連結：<code>${esc(classLink(i))}</code> <button type="button" id="btnLink">複製</button>`;
 $("btnLink").onclick=async()=>{try{await navigator.clipboard.writeText(classLink(i));$("btnLink").textContent="已複製"}catch(e){$("btnLink").textContent="請長按連結複製"}};
}

/* ===================== 狀態 ===================== */
let G=GAMES[0], CAT="全部", S={queue:[],i:0,total:0,results:[],text:"",shown:null};
const cats=()=>["全部",...[...new Set(G.topics.map(t=>t.c))]];
const poolIdx=()=>G.topics.map((t,i)=>i).filter(i=>CAT==="全部"||G.topics[i].c===CAT);

/* 261223 r5：獨立頁面之後，遊戲頁一頁只載一款，沒有卡片列 ——
   卡片列是入口頁的事，而入口頁讀不到 GAMES（它不載任何遊戲檔），
   清單由 Hugo 從 content 的 front matter 產生。所以這裡要容許元素不存在。 */
function drawGames(){
 const el=$("games"); if(!el)return;
 el.innerHTML=GAMES.map(g=>`<button class="gcard${g.id===G.id?" on":""}" data-g="${g.id}">
  <span class="gi">${g.icon}</span><span style="flex:1;min-width:0">
  <span class="gt">${esc(g.name)}${g.fresh?'<span class="new">NEW</span>':""}</span>
  <span class="gg">${esc(g.tag)}</span></span></button>`).join("");
}
function drawCats(){
 $("cats").innerHTML=cats().map(c=>`<button class="cat${c===CAT?" on":""}" data-c="${esc(c)}">${esc(c)}<span style="opacity:.45;font-size:11px;margin-left:5px">${c==="全部"?G.topics.length:G.topics.filter(t=>t.c===c).length}</span></button>`).join("");
}
function setGame(id,keep){
 const g=GAMES.find(x=>x.id===id); if(!g)return;
 G=g; CAT="全部";
 document.body.style.setProperty("--aura1",g.aura[0]); document.body.style.setProperty("--aura2",g.aura[1]);
 if($("input"))$("input").placeholder=g.ask; $("gGoal").textContent=g.goal;
 /* 261225 r8：主持人試玩客服那款，寫成了新聞標題 —— 畫面沒說他是誰、寫給誰。遊戲可以自己換這兩個標籤。 */
 if(g.briefLabel&&$("briefLbl"))$("briefLbl").textContent=g.briefLabel; if(g.workLabel&&$("workLbl"))$("workLbl").textContent=g.workLabel;
 paintIntro();
 drawGames(); drawCats();
 if(!keep)newRound();
 renderStats();
}
/* 261226 r9b（1-N06）：同一款裡題型不同的題（狗血記者的文案、開場白、主旨），目標、寫作框和三步說明的第二步跟著換。
   沒有 byForm 的遊戲，寫回來的就是原本那幾句。 */
function paintTask(q){
 const t=(G.byForm||[]).find(x=>x.re.test(q.f)),el=$("intro"); if(!G.byForm)return;
 $("gGoal").textContent=t?t.goal:G.goal; $("input").placeholder=t?t.ask:G.ask;
 if($("workLbl"))$("workLbl").textContent=t?t.workLabel:G.workLabel||"你 的 作 品";
 const li=el&&!el.hidden&&el.querySelectorAll("li")[1]; if(li&&G.steps)li.textContent=t?t.step:G.steps[1];
}
function newRound(){
 const ask=askedIdx();
 if(ask.length){oneUsed=true;S={queue:ask,i:0,total:0,results:[],text:"",shown:null};return render()}
 if(DAY&&!dayUsed){dayUsed=true;S={queue:[dayIdx()],i:0,total:0,results:[],text:"",shown:null};return render()}
 let p=poolIdx(); if(!p.length){CAT="全部";p=poolIdx();drawCats()}
 let q=shuffle(p);
 /* 261225 r8：第一次玩的人，第一題從遊戲挑好的 first 裡抽。看三步說明還在不在，不另外記 */
 const fi=$("intro")&&!$("intro").hidden&&G.first?shuffle(G.first.filter(i=>p.includes(i)))[0]:undefined;
 if(fi!==undefined)q=[fi,...q.filter(i=>i!==fi)];
 S={queue:q.slice(0,Math.min(5,q.length)),i:0,total:0,results:[],text:"",shown:null};
 render();
}
/* 261225 r8：第一次玩的三步說明。只問「有沒有按過知道了」，每種題型各記一次，不上傳。
   教室模式不存本機，所以每次都會出現。朋友出的題（# 後面有東西）先不顯示。 */
const K_INTRO=()=>"arena.intro."+KIND()+".v1";
function paintIntro(){
 const el=$("intro"); if(!el)return;
 let seen=false; if(!CLASS)try{seen=localStorage.getItem(K_INTRO())==="1"}catch(e){}
 el.hidden=seen; if(seen)return;
 const st=G.steps||(KIND()==="choice"?["看題目，選一個答案。","說你有多確定。猜的就按「不太確定」。","看解答。很確定卻選錯的，最值得記住。"]
  :["看上面的素材和筆記。","在下面寫一句，可以誇張。","按「送審」，看你用了哪些招數。"]);
 el.innerHTML=`<b>第一次玩？三步就會</b><ol>${st.map(x=>`<li>${esc(x)}</li>`).join("")}</ol><button type="button" class="ghost" id="introOk">知道了</button>`;
 $("introOk").onclick=()=>{el.hidden=true;if(!CLASS)try{localStorage.setItem(K_INTRO(),"1")}catch(e){}};
}
/* 261225 r6（g3）：真實世界後揭面板。
   資料來源在 pack 的 real 欄位，按**跳躍類型**配量測、不是按題目配軼事
   —— 軼事只能證明「發生過一次」，量測能說「這有多常見」。
   `**粗體**` 是這裡唯一支援的標記，其餘一律當純文字跳脫。 */
const bold=s=>esc(s).replace(/\*\*([^*]+)\*\*/g,"<b>$1</b>");
function paintReal(r){
 const el=$("realBox"); if(!el)return;
 /* 遊戲註冊時帶 pack，app.js 不猜 —— 猜就會在新增遊戲時默默失效。 */
 const RE=G.pack&&window.PACKS&&window.PACKS[G.pack]&&window.PACKS[G.pack].real;
 if(!RE||!RE.always){el.innerHTML="";el.classList.remove("on");return}
 const parts=[`<div class="rlbl">真 實 世 界 發 生 過</div>`,
   `<div class="rwhat">${bold(RE.always.what)}</div>`];
 /* 玩家這一題踩到的跳躍，有量測的就把數字攤開 */
 const hit=(r.jumps||[]).map(j=>[j,RE[j]]).filter(x=>x[1]);
 for(const [j,d] of hit){
  /* 261225：每一項都要帶自己的出處。這裡原本只印最底下那一行共用出處，
     等於把別份研究的數字掛在另一份名下 —— 引用錯置比沒有引用更糟。 */
  parts.push(d.todo
   ? `<div class="ritem"><b>${esc(j)}</b>　<span class="rtodo">待查 —— ${bold(d.todo)}</span></div>`
   : `<div class="ritem"><b>${esc(j)}</b>　<span class="rn">${esc(d.n)}</span> ${bold(d.find)}`+
     (d.src?`<div class="risrc">${esc(d.src)}</div>`:"")+`</div>`);
 }
 if(!hit.length)parts.push(`<div class="ritem">你這一題沒有踩到任何跳躍，所以沒有對應的數字可以攤開。下面這件事還是值得知道。</div>`);
 parts.push(`<div class="rfind">${bold(RE.always.find)}</div>`);
 parts.push(`<div class="rfind">${bold(RE.always.twist)}</div>`);
 parts.push(`<div class="rsrc">上面這兩段的出處：${esc(RE.always.src)}</div>`);
 el.innerHTML=parts.join("");
 el.classList.add("on");
}

/* 261225 r6（g3）：把 study 欄位畫成一張「研究事實」小表。
   欄位缺的就不畫（人體研究沒有物種可寫、沒有 rr 就沒有絕對風險），
   和計分那邊「按該題適用項目正規化」是同一個原則。 */
function paintStudy(s){
 const el=$("qStudy"); if(!el)return;
 if(!s){el.innerHTML="";el.classList.remove("on");return}
 const rows=[];
 if(s.n!=null)rows.push(["樣本數",String(s.n)]);
 if(s.design)rows.push(["研究設計",s.design]);
 if(s.species)rows.push(["對象",s.species]);
 if(s.rr!=null)rows.push(["相對風險",String(s.rr)]);
 if(s.ar&&s.ar.length>1)rows.push(["絕對風險",(s.ar[0]*100).toFixed(1)+"% → "+(s.ar[1]*100).toFixed(1)+"%"]);
 if(s.limit)rows.push(["研究自己說的限制",s.limit]);
 el.innerHTML=`<div class="slbl">研 究 事 實</div>`+
  rows.map(r=>`<div class="srow"><span>${esc(r[0])}</span><b>${esc(r[1])}</b></div>`).join("");
 el.classList.add("on");
}

/* 261225 r6（g4）：素材小工具的容器。沒有宣告 material 的遊戲整區收起來，
   所以 g1、g2、g3 的畫面一點都不動。 */
function paintMaterial(q){
 const el=$("qWidget"); if(!el)return;
 if(!G.material||!G.material.render){el.innerHTML="";el.classList.remove("on");return}
 el.classList.add("on");
 G.material.render(el,q);
}

function render(){
 const q=G.topics[S.queue[S.i]]; if(!q)return;
 paintClass(); if(window.DAILY)window.DAILY.paint();
 if(KX())return KX().render(q);
 paintTask(q);
 $("qBrief").textContent=q.b; $("qFormat").textContent=q.f; $("qCat").textContent=q.c;
 $("qDiff").textContent="難度 "+"★".repeat(q.d)+"☆".repeat(3-q.d);
 $("qHint").textContent="提示："+q.h;
 /* 261225 r6（g3）：研究的結構化事實。
    這不是裝飾 —— 第二軸是逐項比對這些欄位算出來的，玩家看不到就沒得查核。
    沒有 study 欄位的遊戲整區收起來，所以 g1、g2 的畫面一點都不動。 */
 /* 261225 r7：筆記。沒有 notes 的遊戲這一區不顯示 */
 /* 261225 r8（主持人定案）：素材不再用大字，看起來像現成的標題，會讓人照抄。
    採訪筆記那幾款把素材放進筆記當第一條；筆記另有名字的（客服的「你做得到的事」）不是同一種東西，分開放。
    qBrief 只是藏起來，內容照樣有，其他程式讀得到。 */
 const inNotes=!!q.notes&&!G.notesLabel;
 $("qBrief").hidden=inNotes; if($("briefLbl"))$("briefLbl").hidden=inNotes;
 const nt=$("qNotes");if(nt){nt.classList.toggle("only",inNotes);nt.hidden=!q.notes;nt.innerHTML=q.notes?`<b>${esc(G.notesLabel||"採 訪 筆 記")}</b><ul>${(inNotes?[q.b,...q.notes]:q.notes).map(n=>`<li>${esc(n)}</li>`).join("")}</ul><small>這些都是查證過的事實。要用哪幾條、要不要寫，你決定。</small>`:""}
 paintStudy(q.study);
 /* 261225 r6（g4）：素材小工具。有些遊戲的素材不是一句話，是一個可以操作的東西
    （g4 的折線圖就是）。遊戲自己提供 G.material = {render(el,q), state()}；
    app.js 不認識任何一款的細節，只負責呼叫與把狀態帶進計分。
    **狀態一定要帶進計分**，否則玩家操作得到、引擎看不到 ——
    那就是第 23 節 r 那條（加了東西沒有讀取端）的又一次。 */
 paintMaterial(q);
 $("progPill").textContent=`第 ${S.i+1} / ${S.queue.length} 題`;
 $("totalPill").textContent="總分 "+S.total;
 $("input").value=S.text; count();
 if(S.shown)paint(S.shown,q); else{$("result").classList.remove("on");$("editCard").style.display=""}
}
/* 261223 r4b：kind 決定介面與統計怎麼分派（write 寫作題／choice 選擇題／config 配置題）。
   沒有這個欄位，詩詞作家那款的邏輯會漏回這支檔案 —— 那正是 RULES 第 2 節禁止的事。
   261225 r7：這個函式 r4b 就寫好了，卻一直沒有人呼叫（第 23 節 r）。現在有讀取端了：
   write 是這支檔案內建的流程，KX() 回 null；其他題型各自一支 kind-<題型>.js，
   註冊在 window.KINDS，這裡只在 render／endRound／renderStats／board 四處轉交。
   沒有實作的題型直接丟錯，不默默退回寫作題 —— 那會畫出一個送不出去的輸入框。 */
const KIND=()=>G.kind||"write";
const KX=()=>{const k=KIND(); if(k==="write")return null;
 const x=(window.KINDS||{})[k]; if(!x)throw new Error("題型 "+k+" 沒有對應的 kind-"+k+".js"); return x};
function count(){const n=CH($("input").value.trim());const c=$("cnt");c.textContent=G.maxLen?`${n} / ${G.maxLen} 字`:n+" 字";
 c.className="cnt num"+(G.maxLen&&n>G.maxLen?" warn":"");$("btnGo").disabled=n<4;
 if($("form4"))paintForm($("form4"),G.form&&S.queue.length?G.form($("input").value,G.topics[S.queue[S.i]]):null,n>0)}
/* 標題的四個條件。還沒寫的時候全部是暗的，寫了才打勾，沒過的不用紅字，免得一開始就像在罵人 */
function paintForm(el,f,on){el.hidden=!f;if(f)el.innerHTML=f.map(x=>`<span class="${on&&x[1]?"ok":""}">${on&&x[1]?"✓":"○"} ${esc(x[0])}</span>`).join("")}

function paint(r,q,still){
 $("editCard").style.display="none";
 const col=v=>v>=65?"var(--ok)":v>=40?"var(--gold)":"var(--bad)";
 $("apNum").textContent=r.appeal; $("apNum").style.color=col(r.appeal);
 $("trNum").textContent=r.truth;  $("trNum").style.color=col(r.truth);
 $("apLbl").textContent=(r.appealName||"吸引力").split("").join(" ");
 /* 261225 r6：軸名的來源有兩個，優先序是「這一次的計分結果」>「這款遊戲」>預設。
    g3 的第二軸叫「相符度」不叫「真實性」—— 它量的是和手上那份研究對不對得上，
    不是這句話在世界上真不真。兩者不是同一件事，共用一個名字會教錯。 */
 $("trLbl").textContent=(r.honName||G.truthLabel||"真實性").replace(/\s+/g,"").split("").join(" ");
 const qk=r.appeal>=65&&r.truth>=65?"both":r.appeal>=65?"appeal":r.truth>=65?"truth":"none";
 /* 261225 r7：主持人實際玩，57／48 被判「白寫了」。四格是用 65 切的，中間那一大塊不該和零分講一樣的話。 */
 const near=qk==="none"&&Math.max(r.appeal,r.truth)>=45;
 const rk=r.rank?r.rank:near?["差一步",r.appeal>=r.truth?"有點意思了，再推一把":"內容站得住，再讓人想看一點"]:G.quads[qk];
 $("rankT").textContent=rk[0]; $("rankS").textContent=rk[1];
 $("rankT").style.color=qk==="both"?"var(--gold)":qk==="appeal"?"var(--hot)":qk==="truth"?"var(--cy)":near?"var(--ink)":"var(--dim)";
 $("gnote").textContent=r.gateNote||"";
 $("yours").textContent=r.text; $("yours").classList.remove("full");
 if($("form4r"))paintForm($("form4r"),r.form||null,true);
 if($("wink")){$("wink").hidden=!r.wink;$("wink").textContent=r.wink||""}
 $("bars").innerHTML=r.parts.map(d=>`<div class="bar"><span>${d[0]}</span><div class="track"><div class="fill" style="background:${d[3]}"></div></div><span class="num">${d[1]}/${d[2]}</span></div>`).join("");
 requestAnimationFrame(()=>[...document.querySelectorAll("#bars .fill")].forEach((f,i)=>f.style.width=(r.parts[i][1]/r.parts[i][2]*100)+"%"));
 $("chips").innerHTML=(r.good.map(g=>`<span class="chip p">${esc(g)}</span>`).join("")+r.bad.map(b=>`<span class="chip n">${esc(b)}</span>`).join(""))||`<span class="chip">沒有偵測到任何技巧</span>`;
 $("reach").innerHTML=r.foot(r.appeal,r.truth);

 const lvc={good:"var(--ok)",soft:"var(--gold)",hard:"var(--bad)"};
 const hc=r.hon>=70?"var(--ok)":r.hon>=40?"var(--gold)":"var(--bad)";
 $("honG").textContent=r.hGrade[0];
 $("honG").style.cssText="width:46px;height:46px;flex:0 0 46px;border-radius:12px;display:grid;place-items:center;font-size:23px;font-weight:900;font-family:var(--mono);background:color-mix(in srgb,"+hc+" 14%,transparent);color:"+hc+";border:1px solid color-mix(in srgb,"+hc+" 40%,transparent)";
 /* 261225 r6：和軸名同一條優先序（計分結果 > 遊戲 > 預設）。
    漏掉這裡的話，g3 的等第框會寫「誠信度」而軸名寫「相符度」，兩個名字講同一件事。 */
 $("honT").textContent=r.honName||(G.truthLabel||"").replace(/\s+/g,"")||"誠信度";
 $("honS").textContent=r.hGrade[1];
 $("honN").textContent=r.hon+" / 100";
 /* 261223 r4b：負分項（待判斷 4a 的「偽造可查證性」）滿格是 -30，
    所以 d[1]/d[2] 仍然是 0–1 的比例；但刻度只印扣了幾分，不印「-12/-30」。 */
 /* 261224：真實性的拆解會帶負分項（例如「偽造可查證性」−30，用負的 max 當標記）。
    舊版連負分也畫成「從左邊長出來的一條」，−30 觸底時整條填滿 ——
    和正分拉滿只差一個顏色，看起來像拿了高分。
    改成共用一條零線的發散長條：正分從零往右長，負分從零往左長。
    零線位置由這一組的最大負值與最大正值的比例決定（例如 30 與 40 → 43%）。
    沒有負分項時 z=0，.diverge 不掛上去，畫法和以前逐像素相同。 */
 const tp=r.tparts||[];
 const negMax=Math.max(0,...tp.filter(d=>d[2]<0).map(d=>Math.abs(d[2])));
 const posMax=Math.max(0,...tp.filter(d=>d[2]>0).map(d=>d[2]));
 const z=(negMax&&posMax)?negMax/(negMax+posMax)*100:0;
 $("tbars").innerHTML=tp.map(d=>{
  const neg=d[2]<0, frac=Math.max(0,Math.min(1,d[1]/d[2]));
  const w=neg?frac*z:frac*(100-z), left=neg?z-w:z;
  return `<div class="bar"><span>${d[0]}</span>`+
   `<div class="track${z?" diverge":""}">`+
   (z?`<i class="zero" style="left:${z}%"></i>`:"")+
   `<div class="fill" style="background:${d[3]};left:${left}%;width:${w}%"></div>`+
   `</div><span class="num">${neg?d[1]:d[1]+"/"+d[2]}</span></div>`;
 }).join("");
 /* 261225 r7 第五批：「我有寫」。只有宣告 claim 的查核表遊戲會出現，而且只列拿 0 分的項目。 */
 const cl=r.claims||[], can=G.claim||G.claimAny?tp.filter(d=>d[2]>0&&d[1]===0&&(G.claimAny||G.claim[d[0]])).map(d=>d[0]):[];
 $("tbars").innerHTML+=(can.length?`<div class="claim">引擎只認得一部分講法。你有寫到、它卻沒認出來的，按一下補回來：<br>${can.map(n=>`<button type="button" data-n="${esc(n)}">我有寫「${esc(n)}」</button>`).join("")}</div>`:"")+
  (cl.length?`<div class="claim">你補回了：${cl.map(esc).join("、")}。這只影響你看到的分數，不會上傳。</div>`:"");
 $("trickList").innerHTML=r.tricks.length
  ? r.tricks.map(k=>`<div class="tk"><div class="tkd" style="background:${lvc[k.lv]}"></div><div><div class="tkn" style="color:${lvc[k.lv]}">${esc(k.n)}</div><div class="tke">${esc(k.e)}</div></div></div>`).join("")
  : `<div class="tke" style="padding:10px 0">沒有偵測到明顯的手法。</div>`;
 /* 261225 r6（g3）：真實世界後揭。只有帶 real 資料的遊戲會顯示。
    內容按「這一題實際觸發了哪些跳躍」挑，所以每個人看到的不一樣 ——
    它回應的是你剛才做了什麼，不是一段固定的衛教。 */
 paintReal(r);
 /* 261225 r6：原本是 clickbait ? A : B 的二分法，g3 一加進來就落到 else，
    於是科學題的圖例寫著八股文的文案。改成查表，沒登記的落到通用句。 */
 const XNOTE={
  clickbait:"🔴 操弄　🟡 技巧　🟢 正當資訊。上面的總分只算流量表現，誠信度不扣分 —— 因為在真實世界裡，它也不扣分。這就是為什麼你每天看到的標題長這樣。",
  baguwen:"🔴 讓資訊消失的手法　🟡 修飾　🟢 還留著的資訊。這些句型每天出現在公告、財報和新聞稿裡，看懂了就能一眼認出對方在閃避什麼。",
  puddle:"🔴 閃躲　🟡 姿態　🟢 真的有講到的事。總分只算平息度，因為語氣誠懇和真的認錯是兩件事。查核表只看你有沒有寫，看不出你會不會做到。",
  science:"🔴 研究沒說的話　🟡 技巧　🟢 你寫出來的研究事實。總分只算流量 —— 相符度不扣總分，因為在真實世界裡，寫得準也不會換到比較多點擊。"
 };
 $("xnote").textContent=XNOTE[G.id]||"🔴 操弄　🟡 技巧　🟢 正當資訊。";
 $("judges").innerHTML=r.judges.map(j=>{
  const sc=j[3], col=sc>=7?"var(--ok)":sc>=4?"var(--gold)":"var(--bad)";
  return `<div class="judge"><div class="ava">${j[0]}</div><div style="flex:1;min-width:0"><div class="jname">${esc(j[1])}<span class="jrole">${esc(j[2])}</span><span class="jscore" style="color:${col}">${sc}/10</span></div><div class="jsay">「${esc(pick(j[4][band(sc)]))}」</div></div></div>`;
 }).join("");
 /* 261225 r8：最重要的一條放第一個畫面，其餘收在「怎麼算的」裡 */
 $("nextTip").textContent=r.tips[0]||"";
 $("btnMissed").hidden=!can.length;
 const bads=r.tricks.filter(k=>k.lv!=="good").map(k=>k.n);
 $("xraySum").textContent=bads.length?bads.slice(0,2).join("、")+(bads.length>2?`，還有 ${bads.length-2} 招`:""):"沒找到操弄手法";
 $("judgeSum").textContent=r.judges.map(j=>j[0]+" "+j[3]).join("　"); $("whyT").textContent=(r.appealName||"吸引力").replace(/\s+/g,"");
 $("tips").innerHTML=r.tips.slice(1,4).map(t=>`<div class="tip"><i>▸</i><span>${esc(t)}</span></div>`).join("");
 /* 261224 r6：髒話警告。分數照算照顯示，只是這一則不會進資料庫、不會上排行榜。
    刻意不把命中的詞列出來 —— 那等於在畫面上把髒話再印一次。 */
 const pf=profane(r.text);
 /* 使用者指定：要讓當事人知道站方的規範是什麼，不是只丟一句「被擋了」。
    所以警告裡要說清楚三件事 —— 分數照算、這一則不會進資料庫、規範在哪裡看。 */
 $("badWord").innerHTML=pf.length
  ? '這則含有不雅字詞。<b>分數照算、也照常顯示給你看</b>，但依站方規範，這一則不會上傳，'
   +'不會計入全站統計，也不會出現在名人堂。改掉用詞再送一次就會列入。'
   +'<a href="/writing-arena/about/" target="_blank" rel="noopener">發表規範</a>'
  : "";
 $("badWord").classList.toggle("on",pf.length>0);
 const pr=G.score(q.p,q), ar=G.score(q.k,q);
 const line=(r)=>`${r.total} 分　${r.honName||(G.truthLabel||"").replace(/\s+/g,"")||"誠信度"} ${r.hGrade[0]}（${r.hon}）　${r.parts.map(p=>p[0]+" "+p[1]).join(" · ")}`;
 $("parAL").textContent=G.parLabel; $("parT").textContent=q.p; $("parS").textContent=line(pr);
 $("parBL").textContent=G.altLabel; $("altT").textContent=q.k; $("altS").textContent=line(ar);
 $("btnNext").textContent=S.i>=S.queue.length-1?"看總成績":"下一題";
 $("result").classList.add("on");
 if(window.DUEL)window.DUEL.offer(r,q);
 if(window.DAILY)window.DAILY.done(r);
 if(!still){
  document.querySelectorAll("#result details").forEach(d=>d.open=false);
  $("shareMsg").textContent=""; $("result").scrollIntoView({behavior:"smooth",block:"start"});
 }
 paintShare(r);
}
/* 第一個畫面的分享鈕：今日一題分享成績，平常出題給朋友。兩支模組各自提供 share()，回傳要顯示的說明。 */
function paintShare(r){
 const b=$("btnShare"); if(!b)return;
 const day=window.DAILY&&window.DAILY.on(), duel=!day&&window.DUEL&&S.shown&&window.DUEL.ok(S.shown);
 b.hidden=!(day||duel); if(b.hidden)return;
 b.textContent=day?"分享成績":"傳給朋友猜";
 b.onclick=async()=>{$("shareMsg").innerHTML=await (day?window.DAILY.share(r):window.DUEL.share(r))||""};
}
/* 補回一項：整份重算，等第、招式、提示才會一起對上。第一軸不變，所以總分與排行榜都不動。 */
function claimItem(n){
 const o=S.shown,q=G.topics[S.queue[S.i]]; if(!o||!(G.claimAny||G.claim&&G.claim[n]))return;
 const names=[...new Set([...(o.claims||[]),n])], map=G.claim||{}, off=names.flatMap(x=>map[x]||[]);
 const r=withClaim(names,map,()=>G.score(o.text,q));
 r.text=o.text; r.q=o.q; r.claims=names; r.tricks=r.tricks.filter(k=>!off.includes(k.n));
 r.appeal=o.appeal; r.total=o.total;
 const i=S.results.indexOf(o); if(i>=0)S.results[i]=r; S.shown=r; paint(r,q,true); snap();
}

function submit(){
 const raw=$("input").value.trim(); if(CH(raw)<4)return;
 const q=G.topics[S.queue[S.i]];
 /* 小工具的狀態是作品的一部分（g4 的玩家會動座標軸），所以一起送進計分。
    沒有小工具的遊戲拿到 undefined，各款的 score() 本來就只收兩個參數，不受影響。 */
 const ms=(G.material&&G.material.state)?G.material.state():undefined;
 const r=G.score(raw,q,ms);
 r.text=raw; r.q=q.b; S.shown=r; S.text=raw; S.total+=r.total; S.results.push(r);
 $("totalPill").textContent="總分 "+S.total;
 save(r); recordPlay(r); paint(r,q); snap();
}
function next(){ if(S.i>=S.queue.length-1)return endRound();
 S.i++; S.text=""; S.shown=null; render(); snap(); $("qCard").scrollIntoView({behavior:"smooth",block:"start"}) }
function retry(){ if(S.shown){S.total-=S.shown.total;S.results.pop()} S.shown=null;S.text="";render();$("input").focus();snap() }
function endRound(){
 if(KX())return KX().end();
 const avg=Math.round(S.total/Math.max(1,S.queue.length)), rk=G.ranks.find(x=>avg>=x[0]);
 $("endT").textContent=G.name+"：一輪結束";
 $("endS").textContent=`${S.queue.length} 題　平均吸引力 ${avg}　平均真實性 ${Math.round(S.results.reduce((a,r)=>a+(r.truth||0),0)/Math.max(1,S.results.length))}`;
 $("endG").textContent=rk[1]; $("endG").style.color=avg>=75?"var(--gold)":avg>=45?"var(--cy)":"var(--dim)";
 $("endBreak").innerHTML=S.results.map((r,i)=>lrow(i,r.text,esc(r.q),r.total)).join("");
 $("mEnd").classList.add("on");
}

/* ===================== 本機紀錄 ===================== */
/* 261224 r6：OPT（arena.share.v1）那個「自願公開」開關移除了 ——
   最高分作品改成直接公佈，玩家只能選要不要匿名。舊的鍵留在瀏覽器裡無害，
   不再讀它，也不要拿它當「使用者同意過」的依據（它問的是另一件事）。 */
const KEY=g=>"arena.board."+g, K_NICK="arena.nick.v1", K_ANON="arena.anon.v1";
function load(g){try{return JSON.parse(localStorage.getItem(KEY(g||G.id))||"[]")}catch(e){return[]}}
function save(r){if(CLASS)return;try{const b=load();b.push({t:r.text,q:r.q,s:r.total,at:Date.now()});b.sort((a,c)=>c.s-a.s);localStorage.setItem(KEY(G.id),JSON.stringify(b.slice(0,20)))}catch(e){}}

/* ===================== 跨使用者統計 ===================== */
let DB=null,USER=null,ME=null,ALL=[],loadTimer=null;
/* 261224 r6：NICK 是玩家自取的暱稱，ANON 決定排行榜顯示暱稱還是「匿名」。
   作品文字本身一律公佈（除非有髒話），匿名只影響「誰寫的」。 */
let NICK="",ANON=false;
const BK=s=>Math.min(9,Math.floor(s/10));
const blank=()=>({plays:0,sum:0,best:0,hist:Array(10).fill(0),bestText:"",bestQ:""});
const setConn=(live,t)=>{$("dot").className="dot"+(live?" live":"");$("connTxt").textContent=t};
const note=t=>{$("statsNote").textContent=t};
function gstat(doc,gid){const g=doc&&doc.g&&doc.g[gid];if(!g)return blank();
 return {plays:+g.plays||0,sum:+g.sum||0,best:Math.min(100,+g.best||0),
  hist:Array.isArray(g.hist)&&g.hist.length===10?g.hist.map(n=>+n||0):Array(10).fill(0),
  bestText:typeof g.bestText==="string"?g.bestText:"",bestQ:typeof g.bestQ==="string"?g.bestQ:""}}
const mydoc=()=>ALL.find(x=>x.id===ME)||null;

/* 261224 r6：暱稱與匿名旗標存在 g 欄位的保留鍵 __profile 底下。
   **刻意不新增資料表欄位**：這個環境既不能查 RLS 也不能改 schema
   （RULES 第 11 節要求動 schema 前先確認三條 policy），
   而 upsert 一個不存在的欄位會讓整筆分數寫入失敗，代價太大。
   遊戲 id 不可能叫 __profile，gstat() 只讀 g[gid]，所以兩者不會互撞。
   之後若真的加了 nick 欄位，再把這裡搬過去。 */
const PROF_KEY="__profile";
const profileOf=d=>(d&&d.g&&d.g[PROF_KEY])||{};
/* 排行榜上的署名。匿名、沒填暱稱、或暱稱本身有髒話 → 一律顯示「匿名」。
   暱稱也要過濾，否則髒話只是從作品欄搬到名字欄。 */
function whoOf(d){
 const p=profileOf(d);
 if(p.anon===true)return "匿名";
 const n=typeof p.nick==="string"?p.nick.trim().slice(0,16):"";
 if(!n||profane(n).length)return "匿名";
 return n;
}

/* ---- Supabase 設定讀自 config.js；沒填就自動用本機模式 ---- */
const _CFG=(typeof window!=="undefined"&&window.ARENA_CONFIG)||{};
const SUPA_URL=_CFG.SUPA_URL||"";
const SUPA_KEY=_CFG.SUPA_KEY||"";
let SB=null;

/* 261225 r7：不可以改回「宣告完立刻執行」。它會用到檔案後面才宣告的 let
   （connecting／loaded／chain），太早跑就丟 ReferenceError，整個站停在本機模式 ——
   語法檢查與單元測試都看不出來，要開瀏覽器才知道。呼叫在檔案最後一行。 */
async function boot(){
 try{NICK=localStorage.getItem(K_NICK)||"";ANON=localStorage.getItem(K_ANON)==="1"}catch(e){}
 $("optNick").value=NICK; $("optAnon").checked=ANON; paintNickNote();
 /* 261224：未上線的遊戲（front matter 的 live: false）不連線、不寫統計。
    r5 把 window.LIVE 放進模板卻沒有任何一支 JS 讀它，旗標等於沒作用 ——
    八股文那頁送審照樣會寫進 Supabase 的 baguwen 鍵。這裡補上。
    走的是和「沒有 config」完全相同的本機模式路徑，那條路徑已經驗過；
    recordPlay 也有 if(!DB||!ME)return 擋著，連不上就不會寫。
    嚴格比對 ===false，所以沒有帶旗標的舊頁面行為不變。 */
 if(window.LIVE===false){
   setConn(false,CLASS?"教室模式：作品不上傳，也不留紀錄":"這款還沒正式上線，分數只存在這台裝置，不計入全站統計");renderStats();return}
 if(!SUPA_URL||!SUPA_KEY||!window.supabase){
   setConn(false,"本機模式：分數只存在這台裝置，沒有跨使用者統計");renderStats();return}
 await connect();
 /* 每 30 秒：連著就拉資料順便補傳，沒連上就再試一次連線 */
 setInterval(()=>DB?pull().then(flush):connect(),30000);
 addEventListener("online",()=>DB?flush():connect());
}

/* 261225 r7：把連線從 boot 拆出來，斷線之後才有辦法重試（r1 就記著的待處理）。
   原本開頁那一刻連不上，整個分頁的分數就都只留在本機，網路恢復也不會再連。 */
let connecting=false;
async function connect(){
 if(DB||connecting)return; connecting=true;
 try{
   if(!SB)SB=window.supabase.createClient(SUPA_URL,SUPA_KEY);
   let {data:{session}}=await SB.auth.getSession();
   if(!session){const r=await SB.auth.signInAnonymously(); session=r.data&&r.data.session}
   ME=session&&session.user?session.user.id:null;
   if(!ME)throw new Error("no identity");
   DB=true; setConn(true,"已連線：你的分數會計入全站匿名統計");
   await pull(); await flush();
 }catch(e){DB=null;setConn(false,"連不上統計服務，分數先存在這台裝置，恢復後會自動補傳");renderStats()}
 connecting=false;
}

/* ===================== 待傳佇列 =====================
   261225 r7。每一筆作答是一個 item，帶唯一編號 i。寫進資料庫時把編號一起記在
   g.__q（最近 40 個），補傳前先看編號在不在 —— 「其實寫成功了、只是回應掉了」
   的那種情況才不會算兩次。
   未上線的頁面（LIVE===false）與沒有設定資料庫的環境都不進佇列：
   那些頁面寫著「不計入全站統計」，事後偷偷補傳就是說謊。 */
const K_PEND="arena.pending.v1", QUE_KEY="__q";
const CAN_SYNC=()=>window.LIVE!==false&&!!SUPA_URL&&!!SUPA_KEY;
const loadPend=()=>{try{const a=JSON.parse(localStorage.getItem(K_PEND)||"[]");return Array.isArray(a)?a:[]}catch(e){return[]}};
const savePend=a=>{try{a.length?localStorage.setItem(K_PEND,JSON.stringify(a.slice(-200))):localStorage.removeItem(K_PEND)}catch(e){}};
const newId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
/* 把一筆作答併進 g。純函式，不碰網路也不碰畫面，單元測試直接呼叫它。
   回傳新的 g；已經併過的原樣傳回。 */
function applyItem(g,x){
 const done=Array.isArray(g[QUE_KEY])?g[QUE_KEY]:[]; if(done.includes(x.i))return g;
 const out=Object.assign({},g);
 if(x.k==="choice"){
  const old=g[x.g]&&g[x.g].a&&typeof g[x.g].a==="object"?g[x.g].a:{};
  if(!Object.prototype.hasOwnProperty.call(old,x.q))out[x.g]={k:"choice",a:Object.assign({},old,{[x.q]:x.v})};
 }else{
  const b=gstat({g},x.g), hist=b.hist.slice(); hist[BK(x.s)]++;
  const e={plays:b.plays+1,sum:b.sum+x.s,best:Math.max(b.best,x.s),hist};
  /* 261224 r6：作品文字不再需要玩家勾選同意，最高分一律公佈。 */
  if(x.s>=b.best){e.bestText=x.t;e.bestQ=x.q}
  else if(b.bestText){e.bestText=b.bestText;e.bestQ=b.bestQ}
  out[x.g]=e;
 }
 out[QUE_KEY]=done.concat(x.i).slice(-40);
 return out;
}
/* 261225 r8：管道只在「資料庫裡還沒有任何一款成績」的時候寫。
   舊玩家點了帶 from 的連結，不可以變成是那個管道帶來的。__src 和 __q、__profile 一樣是保留鍵，不是遊戲。 */
const SRC_KEY="__src";
const withSource=(g,src)=>src&&!g[SRC_KEY]&&!Object.keys(g).some(k=>!k.startsWith("__"))?Object.assign({},g,{[SRC_KEY]:src}):g;
/* 所有寫入都排隊，一次一筆。同時送兩筆的話，後到的舊資料會蓋掉先到的新資料。 */
/* 讀到過自己的資料才准寫。upsert 是整筆覆蓋，沒讀到就寫等於用空資料蓋掉玩家的歷史紀錄
   （原本的寫法就有這個洞：連上了但第一次 pull 失敗，下一次送出就會清空）。 */
let loaded=false;
let chain=Promise.resolve();
const serial=f=>(chain=chain.then(f,f));
async function upsertG(g){
 const {error}=await SB.from("players").upsert({uid:ME,g,updated_at:new Date().toISOString()},{onConflict:"uid"});
 if(error)throw error;
}
function setMine(g){const me=mydoc(); if(me)me.g=g; else ALL.push({id:ME,g})}
const withProfile=g=>Object.assign({},g,{[PROF_KEY]:Object.assign({},g[PROF_KEY]||{},{nick:NICK.slice(0,16),anon:ANON})});
/* 送一筆。先進佇列再送：送到一半關掉分頁，下次開還在。 */
function send(x){
 if(!CAN_SYNC())return;
 x.i=newId(); savePend(loadPend().concat(x));
 if(DB)return flush();
}
function flush(){return serial(async()=>{
 if(!DB||!ME||!loaded)return;
 const todo=loadPend(); if(!todo.length)return;
 const doc=mydoc(); let g=doc&&doc.g?doc.g:{};
 g=withSource(g,!CLASS&&window.SRC?window.SRC.get():"");
 for(const x of todo)g=applyItem(g,x);
 g=withProfile(g); setMine(g); renderStats();
 try{
  await upsertG(g); lastSent=Date.now()+skew;
  const sent=new Set(todo.map(x=>x.i)); savePend(loadPend().filter(x=>!sent.has(x.i))); note("");
 }catch(e){note(`有 ${todo.length} 筆還沒傳上去，恢復連線後會自動補傳。`)}
})}


/* ===================== 全站統計由資料庫算 =====================
   261225 r8。原本每次開頁都抓 1000 列、連作品一起抓，在瀏覽器裡加總：
   超過 1000 人之後數字就停住不動，流量也大（量測見紀錄 repo 的 261225_r8_scale.md）。
   主持人在 Supabase 跑過 261225_r8_stats.sql 之後，改叫 arena_stats(遊戲 id)，只拿加總結果。
   還沒跑之前函式不存在，自動走原本的路，畫面完全一樣。
   SRV.d 是加總，SRV.base 是拿到加總那一刻自己的資料：畫面上的數字＝加總＋自己後來新增的部分。
   資料庫的加總會快取一分鐘，所以比我最後一次上傳還舊的加總不採用，不然剛玩的會消失一下。 */
let SRV=null,srvOff=false,skew=0,lastSent=0;
async function pullStats(){
 if(srvOff||!SB.rpc)return null;
 const {data,error}=await SB.rpc("arena_stats",{gid:G.id});
 /* PGRST202 ＝ 沒有這個函式，這一頁之後不再試。其他錯誤可能是暫時的，這一次先走舊路 */
 if(error){if(error.code==="PGRST202")srvOff=true;return null}
 if(!data||typeof data!=="object"||data.v!==1){srvOff=true;return null}
 skew=(+data.now||Date.now())-Date.now();
 return SRV&&(+data.at<=lastSent||data.at===SRV.d.at)?SRV:{d:data,base:null};
}
async function pull(){
 if(!SB)return;
 try{
   const s=await pullStats(); let all=[];
   if(!s){
    const {data,error}=await SB.from("players").select("uid,g").limit(1000);
    if(error)throw error;
    all=(data||[]).map(r=>({id:r.uid,g:r.g||{}}));
   }
   /* 自己不在裡面就單獨拉。拉不到要丟錯，不可以當成「沒有資料」。
      261225 r8：全部拿到才一起換掉 ALL。原本先換再拉自己，拉失敗時 ALL 裡沒有自己，
      下一次送出就會用空資料蓋掉玩家的紀錄（超過 1000 人才會遇到）。 */
   if(ME&&!all.some(x=>x.id===ME)){
    const own=await SB.from("players").select("uid,g").eq("uid",ME).limit(1);
    if(own.error)throw own.error;
    const r=(own.data||[]).find(x=>x.uid===ME); if(r)all.push({id:ME,g:r.g||{}});
   }
   ALL=all; SRV=s; loaded=true;
   if(SRV&&!SRV.base)SRV.base=mydoc()?mydoc().g:{};
   /* 還沒傳上去的先疊回自己那一筆，否則畫面上剛玩的分數會閃一下又消失 */
   const pend=ME?loadPend():[];
   if(pend.length){const d=mydoc(); setMine(pend.reduce(applyItem,d?d.g:{}))}
   note(""); renderStats();
 }catch(e){note("全站數據讀取失敗，以下只顯示本機紀錄。")}
}

function renderStats(){
 if(KX())return KX().stats();
 const hist=Array(10).fill(0); let plays=0,sum=0,best=0,users=0;
 if(DB&&SRV){const d=SRV.d,a=gstat(mydoc(),G.id),b=gstat({g:SRV.base||{}},G.id);
   users=(+d.users||0)+(a.plays&&!b.plays?1:0);plays=(+d.plays||0)+a.plays-b.plays;sum=(+d.sum||0)+a.sum-b.sum;best=Math.max(+d.best||0,a.best);
   for(let i=0;i<10;i++)hist[i]=(+(d.hist||[])[i]||0)+a.hist[i]-b.hist[i]}
 else if(DB){for(const d of ALL){const g=gstat(d,G.id); if(!g.plays)continue;
   users++;plays+=g.plays;sum+=g.sum;best=Math.max(best,g.best);for(let i=0;i<10;i++)hist[i]+=g.hist[i]}}
 else{const b=load();users=b.length?1:0;plays=b.length;sum=b.reduce((a,x)=>a+x.s,0);
   best=b.reduce((a,x)=>Math.max(a,x.s),0);b.forEach(x=>hist[BK(x.s)]++)}
 $("sUsers").textContent=users||"—"; $("sPlays").textContent=plays||"—";
 $("sAvg").textContent=plays?Math.round(sum/plays):"—"; $("sBest").textContent=best||"—";
 const mine=DB?gstat(mydoc(),G.id).best:(load()[0]?.s||0), myB=mine?BK(mine):-1, mx=Math.max(1,...hist);
 $("hist").innerHTML=hist.map((n,i)=>`<div class="hb${i===myB?" me":""}" style="height:${Math.max(2,Math.round(n/mx*100))}%" title="${i*10}–${i===9?100:i*10+9} 分：${n} 篇"></div>`).join("");
 $("hax").innerHTML=hist.map((n,i)=>`<span>${i*10}</span>`).join("");
 if(plays&&mine){let below=0;for(let i=0;i<myB;i++)below+=hist[i];
  $("pc").innerHTML=`你在「${esc(G.name)}」的最佳 <b>${mine}</b> 分，贏過約 <b>${Math.round(below/plays*100)}%</b> 的作品。`}
 else $("pc").textContent="寫完第一題，這裡就會出現你的位置。";
}

function recordPlay(r){
 /* 261224 r6：有髒話就**完全不寫進資料庫** —— 連 plays／sum／hist 都不寫。
    分數照樣即時算給玩家看（paint 已經跑完了），只是這一筆不進全站統計，
    也因此不會出現在作品總數與分數分布裡。使用者指定的行為。
    這一層是「不產生」，排行榜渲染那一層是「不顯示」，兩層都要有：
    舊版客戶端或舊資料寫進去的東西，只有渲染那一層擋得住。
    261225 r7：擋在進佇列之前，所以也不會事後被補傳上去。 */
 if(profane(r.text).length)return;
 send({k:"write",g:G.id,s:r.total,t:r.text.slice(0,70),q:r.q.slice(0,40)});
}

/* ===================== 排行榜 ===================== */
const lrow=(i,txt,sub,sc)=>`<div class="lrow"><span class="pos">${i+1}</span><span class="txt">${esc(txt)}<small>${sub}</small></span><span class="sc" style="color:${sc>=70?"var(--ok)":sc>=45?"var(--gold)":"var(--bad)"}">${sc}</span></div>`;

/* 261224 r6：排行榜 10 → 20 則（使用者指定）。 */
const BOARD_N=20;

/* 檢舉功能 261224 r6 暫緩（使用者決定往後推，連同「檢舉之後怎麼處置」一起再想）。
   刻意不留半套：一顆接不到地方去的按鈕比沒有按鈕更糟。 */

/* 資料庫給的前 20 名，換上自己最新的那一筆 */
const mergeTop=a=>{const me=mydoc();return me?a.filter(x=>x.id!==ME).concat(me):a};
async function board(){
 $("mBoard").classList.add("on");
 $("boardT").textContent=G.name+" 名人堂";
 if(KX()){$("boardS").textContent=DB?KX().boardSub:"只存在這台裝置的瀏覽器裡";
  $("boardList").innerHTML='<div class="empty">載入中…</div>'; $("boardList").innerHTML=await KX().board(!!DB);return}
 $("boardS").textContent=DB?`全站排行前 ${BOARD_N} 名，最高分作品會公開顯示`:"只存在這台裝置的瀏覽器裡";
 if(DB){
  /* 兩道過濾都要：
     1. 有髒話的作品文字不顯示（舊客戶端或舊資料可能已經寫進去了）
     2. 署名走 whoOf()，它也會過濾暱稱 */
  const src=SRV?mergeTop((SRV.d.top||[]).map(x=>({id:x.id,g:{[PROF_KEY]:{nick:x.nick,anon:x.anon},[G.id]:{plays:1,best:x.best,bestText:x.t,bestQ:x.q}}}))):ALL;
  const rows=src.map(d=>({id:d.id,who:whoOf(d),...gstat(d,G.id)}))
   .filter(p=>p.best>0).sort((a,c)=>c.best-a.best).slice(0,BOARD_N);
  $("boardList").innerHTML=rows.length?rows.map((x,i)=>{
   const dirty=x.bestText&&profane(x.bestText).length>0;
   const txt=!x.bestText?"（這位玩家還沒有留下作品）":dirty?"（這則含不雅字詞，未顯示）":x.bestText;
   const sub=`<span class="who">${esc(x.who)}</span>${x.bestQ&&!dirty?" · "+esc(x.bestQ):""}`;
   return lrow(i,txt,sub,x.best);
  }).join(""):`<div class="empty">還沒有人留下紀錄。</div>`;
 }else{
  const b=load();
  $("boardList").innerHTML=b.length?b.slice(0,BOARD_N).map((x,i)=>lrow(i,x.t,esc(x.q),x.s)).join(""):`<div class="empty">還沒有紀錄，先寫一題吧。</div>`;
 }
}

/* ===================== 綁定 ===================== */
const _games=$("games");
if(_games)_games.onclick=e=>{const b=e.target.closest(".gcard");if(!b)return;
 setGame(b.dataset.g);window.scrollTo({top:0,behavior:"smooth"});snap()};
$("cats").onclick=e=>{const b=e.target.closest(".cat");if(!b)return;
 CAT=b.dataset.c;drawCats();newRound();snap();window.scrollTo({top:0,behavior:"smooth"})};
$("btnNext").onclick=next;
/* 輸入框那一組只有寫作題有。選擇題的按鈕由 kind-choice.js 自己綁。 */
if($("input")){
 $("btnGo").onclick=submit; $("btnRetry").onclick=retry;
 $("btnMissed").onclick=()=>{$("xray").open=true;$("tbars").scrollIntoView({behavior:"smooth",block:"start"})};
 $("yours").onclick=()=>$("yours").classList.toggle("full");
 $("tbars").onclick=e=>{const b=e.target.closest("button[data-n]");if(b)claimItem(b.dataset.n)};
 $("input").addEventListener("input",()=>{S.text=$("input").value;count()});
 $("input").addEventListener("keydown",e=>{if((e.metaKey||e.ctrlKey)&&e.key==="Enter")submit()});
}
$("btnSkip").onclick=()=>{const alt=shuffle(poolIdx()).find(i=>!S.queue.includes(i));
 if(alt!=null)S.queue[S.i]=alt;S.text="";S.shown=null;render();snap()};
$("btnBoard").onclick=board; $("boardClose").onclick=()=>$("mBoard").classList.remove("on");
/* 261224 r6：暱稱與匿名。改了之後要立刻寫回 Supabase，否則玩家改完暱稱
   要等到下一次送出才生效 —— 那會讓人以為沒存到。 */
function paintNickNote(){
 const n=NICK.trim();
 $("nickNote").textContent=ANON?"排行榜上會顯示「匿名」。"
  :!n?"沒有填暱稱，排行榜上會顯示「匿名」。"
  :profane(n).length?"這個暱稱有不雅字詞，排行榜上會顯示「匿名」。"
  :`排行榜上會顯示「${n.slice(0,16)}」。`;
}
async function saveProfile(){
 try{localStorage.setItem(K_NICK,NICK);localStorage.setItem(K_ANON,ANON?"1":"0")}catch(x){}
 paintNickNote();
 if(!SB||!DB||!ME||!loaded)return;
 return serial(async()=>{
  const doc=mydoc(), g=withProfile(doc&&doc.g?doc.g:{}); setMine(g);
  try{await upsertG(g)}catch(e){note("暱稱沒有存到伺服器，只存在這台裝置。")}
 });
}
$("optNick").oninput=e=>{NICK=e.target.value.slice(0,16);paintNickNote()};
$("optNick").onchange=saveProfile;
/* 261225 r7：隨機暱稱。詞庫在 pack-<語域>-nick.js。
   只在玩家按下去時才填，不自動幫人取名 —— 「不填就是匿名」是介面和隱私權頁寫好的承諾。 */
const _dice=$("btnDice"), _np=(window.PACKS||{})[window.NICK_PACK];
if(_dice){if(!_np)_dice.style.display="none";
 else _dice.onclick=()=>{NICK=$("optNick").value=makeNick(_np);saveProfile()}}
$("optAnon").onchange=e=>{ANON=e.target.checked;saveProfile()};
$("endAgain").onclick=()=>{$("mEnd").classList.remove("on");newRound();snap();window.scrollTo({top:0,behavior:"smooth"})};
/* 261223 r5：獨立頁面之後輪播沒有意義（一頁一款），模板改成輸出一個
   「回入口」的連結取代這顆按鈕，所以它在遊戲頁是不存在的。
   單頁多款的舊版仍然可用 —— 元素在就照舊輪播。 */
const _nextG=$("endNextGame");
if(_nextG){
 if(GAMES.length<2)_nextG.style.display="none";
 _nextG.onclick=()=>{$("mEnd").classList.remove("on");
  const i=GAMES.findIndex(g=>g.id===G.id);setGame(GAMES[(i+1)%GAMES.length].id);
  window.scrollTo({top:0,behavior:"smooth"});snap()};
}
[...document.querySelectorAll(".modal")].forEach(m=>m.addEventListener("click",e=>{if(e.target===m)m.classList.remove("on")}));
addEventListener("keydown",e=>{if(e.key==="Escape")[...document.querySelectorAll(".modal.on")].forEach(m=>m.classList.remove("on"))});

/* ===================== 進度保存 ===================== */
const snap=()=>{try{window.claude?.hot?.snapshot(()=>({g:G.id,c:CAT,q:S.queue,i:S.i,t:S.total,x:S.text}))}catch(e){}};
function start(d){
 const gid=d&&GAMES.some(x=>x.id===d.g)?d.g:GAMES[0].id;
 setGame(gid,true);
 if(d&&Array.isArray(d.q)&&d.q.length){
  CAT=typeof d.c==="string"&&cats().includes(d.c)?d.c:"全部"; drawCats();
  S={queue:d.q.filter(i=>i>=0&&i<G.topics.length),i:0,total:d.t|0,results:[],text:d.x||"",shown:null};
  S.i=Math.min(d.i|0,Math.max(0,S.queue.length-1));
  if(S.queue.length)render(); else newRound();
 } else newRound();
 snap();
}
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(null);
boot();
