/* ===================== 從哪裡來的 =====================
   261225 r8。網址帶 ?from=line 這種字，就記下「第一次是從哪個管道來的」。
   只收下面這張白名單，其他的字一律當作沒有。不讀 referrer，不記是誰傳的，也不記時間。
   先放在這台裝置（arena.src.v1）。等玩家第一次有成績要上傳時，app.js 才把它寫進 g.__src，之後不覆蓋。
   所以數的是「有玩的人」，不是「點進來的人」。教室模式不記。擂台每一頁都載，因為分享的連結不一定是遊戲頁。 */
window.SRC=(function(){
const OK=["line","threads","ig","fb","dcard","ptt","teacher","friend","daily"],K="arena.src.v1";
const pick=s=>OK.includes(s)?s:"";
const get=()=>{try{return pick(localStorage.getItem(K))}catch(e){return ""}};
try{const q=new URLSearchParams(location.search);
 if(q.get("class")!=="1"&&!get()){const v=pick(q.get("from"));if(v)localStorage.setItem(K,v)}}catch(e){}
return {OK,get,pick};
})();
