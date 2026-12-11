/* Live homepage countdown: reads the same record selected by renderNextFight.
   A date-only fight has no confirmed bell time, so count to the UK calendar date. */
(function(){
  "use strict";
  const box=document.getElementById("wolfpackCountdown");
  if(!box)return;
  const byId=id=>document.getElementById(id);
  const fields=["Days","Hours","Minutes","Seconds"].map(x=>byId("wolfpackCountdown"+x));
  let target=null, timer=null;
  function parseDate(f){
    if(!f||f.dateTba===true||String(f.status||"").trim().toUpperCase()!=="UPCOMING")return null;
    const raw=String(f.date||f.fightDate||"").trim();
    const match=raw.match(/^(\d{4})-(\d{2})-(\d{2})(?:T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})?)?$/);
    if(raw.includes("T")&&!Number.isFinite(Date.parse(raw)))return null;
    if(!match)return null;
    const y=Number(match[1]),m=Number(match[2]),d=Number(match[3]);
    const check=new Date(Date.UTC(y,m-1,d));
    if(check.getUTCFullYear()!==y||check.getUTCMonth()!==m-1||check.getUTCDate()!==d)return null;
    // Date-only records: UK midnight, accounting for British Summer Time.
    const utcMidnight=Date.UTC(y,m-1,d);
    const ukHour=new Intl.DateTimeFormat("en-GB",{timeZone:"Europe/London",hour:"2-digit",hourCycle:"h23"}).format(new Date(utcMidnight));
    return utcMidnight+(ukHour==="01"?-3600000:0);
  }
  function ukDay(time){
    const parts=new Intl.DateTimeFormat("en-GB",{timeZone:"Europe/London",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date(time));
    return ["year","month","day"].map(type=>parts.find(p=>p.type===type).value).join("-");
  }
  function tick(){
    if(target===null)return;
    const remaining=Math.max(0,target-Date.now());
    const seconds=Math.floor(remaining/1000);
    const values=[Math.floor(seconds/86400),Math.floor(seconds%86400/3600),Math.floor(seconds%3600/60),seconds%60];
    values.forEach((v,i)=>{const text=String(v).padStart(2,"0");if(fields[i].textContent!==text)fields[i].textContent=text});
    if(remaining===0){
      byId("wolfpackCountdownNote").textContent="Fight date reached — check the fight details for the latest updates.";
      stopTimer();
    }
  }
  /* V47 COUNTDOWN LIFECYCLE START */
  function stopTimer(){if(timer!==null){clearInterval(timer);timer=null}}
  function resumeTimer(){
    stopTimer();
    if(target===null||box.hidden||document.hidden===true)return;
    tick();
    if(target>Date.now())timer=setInterval(tick,1000);
  }
  document.addEventListener?.("visibilitychange",()=>{if(document.hidden)stopTimer();else resumeTimer()});
  window.addEventListener?.("pagehide",stopTimer);
  window.addEventListener?.("pageshow",resumeTimer);
  /* V47 COUNTDOWN LIFECYCLE END */
  window.wolfpackSetCountdownFight=function(f){
    stopTimer();target=parseDate(f);
    if(target===null||ukDay(target)<ukDay(Date.now())){target=null;box.hidden=true;return;}
    const opponent=String(f.opponent||f.opponentName||"TBA").trim()||"TBA";
    const fighter=String(f.fighterName||f.fighter||"MRS WOLFIE").trim()||"MRS WOLFIE";
    byId("wolfpackCountdownFight").textContent=fighter.toUpperCase()+" VS "+opponent.toUpperCase();
    byId("wolfpackCountdownNote").textContent="Counting down to the fight date (UK midnight). Exact fight time has not been confirmed.";
    box.hidden=false;resumeTimer();
  };
})();
