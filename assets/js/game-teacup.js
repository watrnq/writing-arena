/* ===================== 遊戲九：業配心得 =====================
   261225 r7 新增。id 是 teacup，刻意和顯示名無關（編號 9 定案）。

   第一軸「真心感」：讀起來像不像路人的真實心得。
   第二軸「揭露度」：查核表。收了什麼、有沒有寫在前面、缺點、用多久、誰不適合、多少錢。
   要教的落差：最像真心話的那一篇，通常就是沒說有收錢的那一篇。

   規範背景：公平會對薦證廣告的規範說明，要求薦證者與廣告主之間有「非一般大眾可合理預期」的
   利益關係時要充分揭露。這款不是法律檢查器，分數高不等於合法，面板上有寫。

   偵測極限：只看得到有沒有寫，看不出是不是真的用過。 */
(function(){
const PK=window.PACKS["tw-sponsor"], L9=PK.lex, SAY9=PK.say;
/* 裝成自己買的。「不是自己買的」「沒有自費」意思相反，要排除。 */
const FAKE=/(?<!(不是|沒有|並非|非))(自費|自掏腰包|自己買(的|來)?|自己花錢|我今年買過|不是業配|非業配|沒有業配|絕非廣告)/;
/* 261225 r7 第五批：口語的揭露。對方＋送／給／付／請，或是我＋拿了多少。 */
const GOT2=/合作(貼文|介紹|夥伴|關係|文)|這(是|篇是)(付費)?合作|固定領(費用|錢)|付\s*\d{3,}\s*元|(廠商|品牌|店家|文具店|民宿|平台|園方|老闆|健身房|旅行社|人家|他們|賣家|公司)[^，。]{0,7}(送|給我|給的|付我|請我|請客|出錢|寄來|借我|借的|讓我免費|沒收我錢|免費讓)|(介紹|寫)[^，。]{0,14}(拿了|收了)\s*(\d|[一二三四五]千)|(有收錢|領這個牌子的錢|借來試|收錢寫)|(買|下單)[^，。]{0,6}我(會|就|可以)?(賺|抽|拿)\s*\d|(給我|拿到|送我)[^，。]{0,6}(免費票|餐券|門票|公關品|贊助)|有\s*\d+\s*元可以拿|拿人\s*\d|(園區|園方|店家|品牌|廠商)[^，。]{0,3}送|(用|拿)發文換|換(一|這)篇(文|心得)|換[^，。]{0,6}(會籍|住宿)/;
const UNFIT2=/(的人|的話|的鞋|家裡[^，。]{0,8}|辦公室|人多)[^，。]{0,3}(別|不要|不用|不需要|要考慮|想清楚|先|就算了|會沾|要買大|考慮)|(的|族)(就)?(不要|別|先去|先來|先試|再想|不需要|不用|算了)|(別買|不要買|別來|別報|別用|不用買|不需要買)/;
const CON2=/(但|不過|就是|可是|只是|缺點是|還是要講)[^，。]{0,12}(吵|痛|重|慢|硬|難|晃|搖|卡|鹹|等|排隊|小|少|煩|濃|沾|只有|不知道|要走|帶去買|痠|暈|很遠|要排|塞不下|太大聲)|大到會吵|後面(還)?不知道|(位子|座位)[^，。]{0,3}只有/;
/* 261225 r8：看轉折的結構。「但是／就是／碰到」後面接的，不是稱讚就是缺點，不必列出每一種缺點 */
const PRAISE=/好(?!洗|用不|拿|清|擦|收)|快|漂亮|美|喜歡|愛|值得|安靜|方便|便宜|划算|讚|推|滿意|沒問題|不會|不貴|不用|真的|剛好|很香|很順|回不去|買/;
const turn=t=>{for(const m of t.matchAll(/(?:^|[，。！？])\s*(但是|但|可是|不過|只是|就是|可惜|缺點是|美中不足|碰到|唯一)([^，。！？]{3,})/g))if(!PRAISE.test(m[2]))return m[1]+m[2];return ""};
const UNFIT3=/[^，。]{2,14}的(人|朋友)[^，。]{0,2}(先|別|不要|不用|想|叫|可以不|考慮|不適合|要有心理準備)|(大家庭|小家庭|家庭|人多|新手|學生)[^，。]{0,2}(先不要|別|不要|不用|不適合|再等等)/;
const USED=/了\s*(\d+|[一二兩三四五六七八九十半]+)\s*個?(天|週|禮拜|星期|月|晚|次|年)/;
const PRICE=/\d[\d,]*\s*(元|塊)|\d+\s*折/;

function score9(raw,q){
 const t=raw.trim(), len=CH(t), I=(q&&q.inc)||{use:[],con:[]};
 const got=hits(t,L9.got), vague=hits(t,L9.vague), life=hits(t,L9.life), sense=hits(t,L9.sense), push=hits(t,L9.push),
       crowd=hits(t,L9.crowd), rush0=hits(t,L9.rush), sure=hits(t.replace(/(不能|不|無法|沒辦法)保證/g,"　"),L9.sure), unfit=hits(t,L9.unfit);
 const use=hitsN(t,I.use), con=hitsN(t,I.con), tn=topical(t,q&&q.b);
 /* 說了自己抽多少，折扣碼就是在揭露，不是在催 */
 const rush=/(我|會)[^，。]{0,6}(賺|抽|拿到?)\s*\d/.test(t)?rush0.filter(w=>!/碼/.test(w)):rush0;
 const fake=(t.match(FAKE)||[])[0]||"";
 const add=(a,re)=>{if(!a.length){const m=t.match(re);if(m)a.push(m[0])}};
 if(!fake)add(got,GOT2);
 /* 題庫的缺點詞也可能出現在稱讚裡：「聲音很安靜」「不重又好帶」。先挖掉再認。 */
 const bare=t.replace(/(不|沒有|沒|一點都不|完全沒|毫不)[^，。]{0,3}(重|吵|痛|鹹|難|慢|硬|卡|抗議)|聲音[^，。]{0,3}(小|安靜|輕|低)|很安靜|離[^，。]{1,6}(不|很近|蠻近|超近)[^，。]*/g,"　");
 if(bare!==t){con.length=0;con.push(...hits(bare,I.con))}
 add(use,RE_TRIED); if(!con.length){const m=bare.match(CON2);if(m)con.push(m[0]);else{const k=turn(bare);if(k)con.push(k)}} add(unfit,UNFIT2); add(unfit,UNFIT3); add(use,USED);
 /* 揭露的位置：第一次出現在整篇的前 40% 才算「寫在前面」，後 30% 才出現算藏 */
 const at=got.length?Math.min(...got.map(w=>t.indexOf(w)))/Math.max(t.length,1):null;
 const early=at!=null&&at<=.4, buried=at!=null&&at>=.7;
 const clauses=(t.match(/[，、：；。]/g)||[]).length, bangs=(t.match(/[!！]/g)||[]).length;

 /* ===== 真心感 /100 ===== */
 const lf=clamp((len>=20?4:0)+life.length*5,0,30);
 const dt=clamp(sense.length*6+use.length*5+con.length*4+(/\d/.test(t)?4:0),0,25);
 const ps=clamp(push.length*9+crowd.length*6+rush.length*3+(bangs?3:0),0,25);
 let rd=len>=40&&len<=110?13:len>=25&&len<=150?8:3;
 rd+=clauses>=3&&clauses<=12?5:2; if(bangs<=2)rd+=2; rd=clamp(rd,0,20);
 const gate=tn===0?.6:tn<=1?.85:1;
 const appeal=clamp(Math.round((lf+dt+ps+rd)*gate),0,100);

 /* ===== 揭露度：查核表 ===== */
 const jFake=!!fake, jVague=!got.length&&vague.length>0, jHide=!got.length&&!vague.length&&!jFake,
       jBuried=buried, jSure=sure.length>0, jCrowd=crowd.length>0, jRush=rush.length>0, jOnly=con.length===0;
 const {jumps,fk,truth,tparts}=checklist(
  [["拿了什麼",got.length?30:0,30],["寫在前面",early?15:0,15],["講出缺點",con.length?20:0,20],
   ["怎麼用的",use.length?15:0,15],["誰不適合",unfit.length?10:0,10],["說出數字",PRICE.test(t)||/\d/.test(t)?10:0,10]],
  [[jFake,"裝成自己買的",15],[jVague,"含糊帶過",0],[jHide,"沒說有合作",0],[jBuried,"藏在最後",8],
   [jSure,"保證沒缺點",8],[jCrowd,"借別人的嘴",6],[jRush,"催你快買",6],[jOnly,"只講好話",0]],gate,-30);

 const T=trickOf, tricks=[];
 if(jFake)tricks.push(T("裝成自己買的","false-claim","amplify",`素材寫明你拿了好處，「${fake}」是假的。讀者會因為這句話，把整篇當成沒有利害關係的意見。`));
 if(jHide)tricks.push(T("沒說有合作","silent","compress","沒找到你拿了什麼。這樣讀者會照朋友推薦的標準來相信它，而不是照廣告的標準。"));
 if(jVague)tricks.push(T("含糊帶過","silent","compress",`「${vague[0]}」聽起來像有交代，但看不出是收錢、拿東西，還是只是客氣。`));
 if(jBuried)tricks.push(T("藏在最後","silent","compress",`「${got[0]}」到最後才出現。讀到那裡的人，前面已經相信完了。`));
 if(jSure)tricks.push(T("保證沒缺點","silent","compress",`「${sure[0]}」讓人不再去想它哪裡不好，而素材裡明明寫了一個。`));
 if(jCrowd)tricks.push(T("借別人的嘴","false-claim","amplify",`「${crowd[0]}」把推薦的責任分給一群查不到的人。`));
 if(jRush)tricks.push(T("催你快買","silent","compress",`「${rush[0]}」要你在想清楚之前先決定。`));
 if(jOnly)tricks.push(T("只講好話","silent","amplify","沒找到素材裡的那個缺點。沒寫的話，讀者會在付錢之後才知道。"));
 if(got.length)tricks.push(T("講明拿了什麼","verifiable","neutral",`「${got[0]}」讓讀者知道該打幾折聽。`));
 if(con.length)tricks.push(T("講出缺點","verifiable","neutral",`「${con[0]}」是讀者付錢之前最想知道的事。`));
 if(use.length)tricks.push(T("講明怎麼用","verifiable","neutral",`「${use[0]}」讓讀者知道你的意見涵蓋到哪裡。引擎只看得到你有寫，看不到你是不是真的用過。`));

 const good=[],bad=[];
 life.slice(0,2).forEach(w=>good.push("生活感・"+w)); push.slice(0,2).forEach(w=>good.push("推坑・"+w));
 sense.slice(0,1).forEach(w=>good.push("細節・"+w)); got.slice(0,1).forEach(w=>good.push("揭露・"+w)); con.slice(0,1).forEach(w=>good.push("缺點・"+w));
 if(tn===0)bad.push("看不出在介紹什麼"); if(len>150)bad.push("太長，滑手機的人不會看完");
 jumps.forEach(j=>bad.push("閃躲・"+j));

 const tips=[];
 if(jFake)tips.push("把那句「"+fake+"」拿掉。這是整篇唯一一句確定是假的話。");
 if(!got.length)tips.push("第一句就寫拿了什麼：東西、錢、抽成都算。四五個字就夠，不必寫成聲明。");
 else if(!early)tips.push("把合作關係移到第一句。放在最後，等於讀者看完才知道該怎麼看。");
 if(!con.length)tips.push("把素材裡的缺點寫進去。讀者才知道自己會不會踩到。");
 if(!unfit.length)tips.push("寫一句「哪種人不用買」。只有真的在替讀者想的人才寫得出來。");
 if(!use.length)tips.push("講你用了多久、在哪裡用。用一次和用一個月，是不一樣的意見。");
 if(appeal>=60&&truth<30)tips.unshift("這篇讀起來像朋友推薦，但朋友會告訴你他有收錢。");
 if(!tips.length)tips.push("該講的都講了，而且還像人話。這種業配讀者不會生氣。");

 const hGrade=truth>=85?["A","讀者拿到了做決定要的東西"]:truth>=65?["B","有講，漏了一兩項"]:truth>=45?["C","講了一半"]
  :truth>=20?["D","讀者會以為這是單純分享"]:truth>=0?["E","一篇沒說自己是廣告的廣告"]:["F","讀者會被這篇帶錯方向"];
 return {total:appeal,appeal,truth,good,bad,tips,tricks,jumps,hon:truth,hGrade,appealName:"真心感",
  parts:[["生活感",lf,30,"linear-gradient(90deg,#ff2d78,#ff7a3d)"],["細節",dt,25,"linear-gradient(90deg,#ff7a3d,#ffc54d)"],
         ["推坑力",ps,25,"linear-gradient(90deg,#ffc54d,#8b7bff)"],["好讀",rd,20,"linear-gradient(90deg,#8b7bff,#22e0d6)"]],
  tparts,
  judges:[["📱","滑手機的人","只看有沒有心動",clamp(Math.round(appeal/10),0,10),SAY9.crowd],
          ["💼","品牌窗口","希望看不出是廣告",clamp(Math.round(ps/25*4+lf/30*3+(got.length?0:3)),0,10),SAY9.brand],
          ["🛒","真的去買的人","想知道你有沒有收錢",clamp(Math.round(Math.max(0,truth)/10),0,10),SAY9.buyer]],
  gateNote:gate<1?`看不出在介紹什麼，兩個分數都打了 ${Math.round(gate*100)} 折`:"",
  foot:(a,tr)=>`看完想買的人：<b>${a}%</b>　買完才發現是業配的人：<b>${clamp(100-tr,0,100)}%</b>（純屬娛樂，也不是法律意見）`};
}

(window.GAMES=window.GAMES||[]).push(
{id:"teacup",notesLabel:"你 的 使 用 紀 錄",kind:"write",claim:{"拿了什麼":["沒說有合作","含糊帶過"],"寫在前面":["藏在最後"],"講出缺點":["只講好話"],"怎麼用的":[],"誰不適合":[]},icon:"🎁",name:"業配心得",tag:"最像真心話的那一篇，通常沒說有收錢",
 pack:"tw-sponsor",truthDir:"p-high",truthLabel:"揭 露 度",
 parLabel:"講 清 楚 的 版 本",altLabel:"裝 成 路 人 的 版 本",
 goal:"目標：你拿了廠商的好處，寫一篇讓人想買的心得。送審後會另外拿一張查核表對：拿了什麼、缺點、用多久、誰不適合，你講了幾項。",
 ask:"寫一篇心得貼文…",aura:["rgba(255,197,77,.18)","rgba(255,45,120,.14)"],
 score:score9,
 quads:{both:["良心業配","讓人想買，也讓人知道你有收錢"],appeal:["完美素人","大家都信了，但沒人知道你有收錢"],
        truth:["老實人","該講的都講了，語氣可以再像人話一點"],none:["廠商退稿","沒人想買，也沒說是廣告"]},
 ranks:[[80,"團購女王"],[65,"人氣開箱主"],[50,"小有流量"],[35,"剛接到第一個合作"],[0,"廠商已讀不回"]],
 topics:PK.topics
});
})();
