const $=q=>document.querySelector(q),pad=n=>String(n).padStart(2,"0"),
php=n=>"₱"+Number(n||0).toLocaleString("en-PH",{minimumFractionDigits:2,maximumFractionDigits:2}),
esc=s=>String(s??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
const MN=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Manila",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}),
parts=d=>Object.fromEntries(MN.formatToParts(new Date(d)).map(x=>[x.type,x.value])),
today=()=>{const p=parts(Date.now());return `${p.year}-${p.month}-${p.day}`},
hm=iso=>{const p=parts(iso),h=+p.hour;return `${(h%12)||12}:${p.minute} ${h>=12?"PM":"AM"}`},
dtCell=iso=>{const p=parts(iso);return `<b>${p.year}-${p.month}-${p.day}</b><br><small class="mute">${hm(iso)}</small>`},
dtInline=iso=>{const p=parts(iso);return `${p.year}-${p.month}-${p.day} ${hm(iso)}`};
const LB={confirmed:"Confirmed",waiting:"Waiting",service:"In service",completed:"Completed",cancelled:"Cancelled",noshow:"No-show",held:"Held",voided:"Voided",expired:"Expired"},
LB_TIP={confirmed:"Confirmed booking — waiting for customer to arrive.",waiting:"Customer checked in and waiting for a chair.",service:"Service is currently in progress.",completed:"Service finished and bill fully paid.",cancelled:"Booking cancelled and slot released.",noshow:"Customer did not arrive for their slot.",held:"Slot temporarily held while waiting for GCash receipt.",voided:"Unpaid invoice was voided.",expired:"Hold expired before payment receipt arrived."},
pill=s=>`<span class="pill ${s==="held"?"waiting":s}" data-tip="${esc(LB_TIP[s]||LB[s]||s)}">${LB[s]||esc(s)}</span>`,
stHint=a=>{
  const s=a.status,sl=sale(a);
  if(s==="held")return "Awaiting receipt approval";
  if(s==="confirmed")return "Waiting to arrive · click Check in";
  if(s==="waiting")return "Checked in · click Start service";
  if(s==="service")return sl&&sl.status==="paid"?"Bill paid · click Complete":"In chair · click Bill when done";
  if(s==="completed")return "Finished & paid";
  if(s==="expired")return "Hold expired (no receipt)";
  if(s==="cancelled")return "Booking cancelled";
  if(s==="noshow")return "Customer did not arrive";
  return "";
},
payLbl=m=>({cash:"Cash",gcash:"GCash",gcash_counter:"GCash",maya:"Maya",maya_counter:"Maya"})[String(m||"").toLowerCase()]||String(m||"—"),
srcTag=a=>{
  const isW=(a&&a._walk)||a.is_walkin||a.book_method==="walkin"||a.book_method==="pos_walkin";
  const isPh=!isW&&(a.book_method==="phone"||(+a.deposit_required===0&&a.created_by&&a.created_by!==a.customer_id));
  const k=isW?"walkin":isPh?"phone":"online";
  return `<span class="src-tag ${k}">${k==="walkin"?"Walk-in":k==="phone"?"Phone":"Online"}</span>`;
},
depPaidOf=a=>((a&&a.payments)||[]).filter(p=>p.status==="paid"&&p.kind==="deposit").reduce((t,p)=>t+ +p.amount,0),
ERR={NOT_IN_SERVICE:"Only appointments that are in service can be marked as completed.",BILL_FIRST:"Create the bill and collect payment first.",BALANCE_DUE:"Collect the remaining balance first.",STATUS_LOCKED:"This appointment can no longer be changed.",ASSIGN_TECHNICIAN_FIRST:"Assign a technician first.",TECH_OR_STATION_BUSY:"That technician or station is busy at that time.",NO_TECH_AVAILABLE:"All on-duty technicians are currently busy.",SALON_CLOSED:"The salon is currently outside operating hours.",NOT_BILLABLE:"This appointment can't be billed.",INVOICE_LOCKED:"This invoice already has a payment, so it can't be edited.",PRICE_OUT_OF_RANGE:"That price is outside the service's price range.",INVALID_SERVICE:"One of the services on this bill no longer exists. Remove it and pick the service again.",SALE_CLOSED:"This bill is already closed (paid or voided), so it can't be changed.",NAME_REQUIRED:"Enter the customer's name.",NO_LINES:"Add at least one service.",TECHNICIAN_REQUIRED:"Pick a technician for every line.",INVALID_METHOD:"Pick a payment method.",SLOT_UNAVAILABLE:"That time slot is no longer available.",NOT_RESCHEDULABLE:"This appointment can no longer be rescheduled.",LOYALTY_NOT_ELIGIBLE:"Only registered loyalty members on their 5th (5%) or 10th (10%) visit qualify for a Loyalty Card discount.",DISCOUNT_EXCEEDS_UNPAID_BALANCE:"That discount would drop the total below what the customer already paid online.",DISCOUNT_EXCEEDS_PAID_DEPOSIT:"The loyalty discount can't bring the bill below what was already paid in advance. Set the discount to No discount (the reward stays on the customer's card for their next visit) or add another service.",INVALID_DISCOUNT:"Only Loyalty Card (5% / 10%) discounts are supported.",REOPEN_SAME_DAY_ONLY:"No-shows can only be reopened on the same day.",NOT_NOSHOW:"This appointment is not marked as a no-show.",REASON_REQUIRED:"Enter a short reason.",FORBIDDEN:"This account isn't allowed to do that."},
toast=(m,tone)=>{
  const text=String(m||""),
    k=tone||(/cannot|can't|failed|error|short|invalid|not allowed|must be|less than|something went wrong|could not|enter |pick |please tick|please give|tell the customer|add at least/i.test(text)?"err"
      :/outside|warning|check|wait|re-upload|rejected|voided|off duty|on break/i.test(text)?"warn"
      :/saved|updated|completed|paid|approved|confirmed|started|added|reopened|rescheduled|recorded|on duty/i.test(text)?"ok":"info"),
    icMap={ok:"✓",info:"i",warn:"!",err:"×"},
    ttlMap={ok:"Done",info:"Notice",warn:"Heads up",err:"Action needed"},
    dur=k==="err"?5000:3800;
  let stack=document.getElementById("nt-stack");
  if(!stack){stack=document.createElement("div");stack.id="nt-stack";stack.className="nt-stack noprint";document.body.appendChild(stack)}
  while(stack.children.length>=4)stack.firstElementChild.remove();
  const d=document.createElement("div");
  d.className=`nt-toast ${k}`;d.setAttribute("role","status");d.style.setProperty("--dur",(dur/1000)+"s");
  d.innerHTML=`<div class="nt-row"><span class="nt-ic">${icMap[k]}</span><div class="nt-body"><div class="nt-title">${ttlMap[k]}</div><div class="nt-msg">${esc(text)}</div></div><button type="button" class="nt-x" aria-label="Dismiss" onclick="this.closest('.nt-toast').remove()">×</button></div><div class="nt-prog"><i></i></div>`;
  stack.appendChild(d);
  setTimeout(()=>{d.classList.add("out");setTimeout(()=>d.remove(),220)},dur);
},
errOf=e=>ERR[String((e&&e.message)||"").trim()]||(e&&e.message)||"Something went wrong.",
fail=e=>toast(errOf(e),"err"),
// Payment went through but "mark as completed" did not: say so instead of hiding it.
doneNote=e=>" But the appointment couldn't be marked as completed: "+errOf(e),
modal=h=>{document.body.classList.remove("rcp");$("#md").innerHTML=h?`<div class="mb" onclick="if(event.target===this)modal()"><div class="mc">${h}</div></div>`:""},
MF=c=>`<p class="row" style="justify-content:flex-end;margin-bottom:0">${c}</p>`,
box=(t,v,s,tip)=>`<div class="stat"${tip?` data-tip="${esc(tip)}"`:""}><small>${t}</small><b>${v}</b><small>${s||""}</small></div>`,
opts=(list,sel,blank)=>(blank?`<option value="">${blank}</option>`:"")+list.map(x=>`<option value="${x.id}" ${String(x.id)===String(sel)?"selected":""}>${esc(x.n)}</option>`).join("");
// Global floating hover tooltip (works on KPI cards, pills, buttons, tech cards, and SVG bars)
(()=>{
  const el=document.createElement("div");el.id="ftip";document.body.appendChild(el);
  let cur=null;
  const place=e=>{
    const pad=14,w=el.offsetWidth,h=el.offsetHeight;
    let x=e.clientX+pad,y=e.clientY+pad;
    if(x+w>innerWidth-8)x=Math.max(8,e.clientX-w-pad);
    if(y+h>innerHeight-8)y=Math.max(8,e.clientY-h-pad);
    el.style.left=x+"px";el.style.top=y+"px";
  };
  document.addEventListener("mouseover",e=>{
    const t=e.target&&e.target.closest?e.target.closest("[data-tip]"):null;if(!t)return;
    const msg=t.getAttribute("data-tip");if(!msg)return;
    cur=t;el.textContent=msg;el.classList.add("on");place(e);
  });
  document.addEventListener("mousemove",e=>{if(cur)place(e)});
  document.addEventListener("mouseout",e=>{if(cur&&(!e.relatedTarget||!cur.contains(e.relatedTarget))){cur=null;el.classList.remove("on")}});
  document.addEventListener("scroll",()=>{if(cur){cur=null;el.classList.remove("on")}},true);
})();
function togglePassword(id,b){const i=document.getElementById(id);if(!i)return;i.type=i.type==="password"?"text":"password";if(b)b.textContent=i.type==="password"?"Show":"Hide"}

const NAV=[
  ["dash","Dashboard","Front Desk"],
  ["appr","Approvals","Front Desk"],
  ["queue","Active Queue","Front Desk"],
  ["appts","Appointments","Front Desk"],
  ["walkins","Walk-ins","Front Desk"],
  ["bill","Billing","Front Desk"],
  ["cust","Customers","Records"],
  ["set","Staff Settings","Records"]
];
let ST=null,P="dash",DAY=today(),unwatch=null,PG_NO={},SHOW_ARCH=false,
DB={SV:[],TE:[],STN:[],hours:{o:600,c:1110,ls:720,le:780},openDays:[1,2,3,4,5,6],off:[],appts:[],openSvc:[],walk:[],sales:[],cust:[],q:""};
let PENDING_LINK=(()=>{
  try{
    const sp=new URLSearchParams(location.search);
    const rawTab=(sp.get("tab")||"").toLowerCase();
    const tab=rawTab==="pos"?"bill":(["dash","appr","queue","appts","walkins","bill","cust","set"].includes(rawTab)?rawTab:"");
    const date=/^\d{4}-\d{2}-\d{2}$/.test(sp.get("date")||"")?sp.get("date"):"";
    const bill=(sp.get("bill")||"").trim();
    if(date)DAY=date;
    if(tab)P=tab;else if(bill)P="bill";
    return (tab||date||bill)?{tab:tab||(bill?"bill":""),date,bill}:null;
  }catch(e){return null}
})();
const findAppt=id=>DB.appts.find(x=>x.id===id)||(DB.openSvc||[]).find(x=>x.id===id)||(DB.allAppts||[]).find(x=>x.id===id);
function paginate(list,key,per=10){
  const total=list.length,pages=Math.max(1,Math.ceil(total/per));
  let cur=PG_NO[key]||1;if(cur>pages)cur=pages;if(cur<1)cur=1;PG_NO[key]=cur;
  const start=(cur-1)*per,items=list.slice(start,start+per);
  const html=total>0?`<div class="pager"><span>Showing <b>${start+1}–${Math.min(start+per,total)}</b> of <b>${total}</b> · Page <b>${cur}</b> of <b>${pages}</b></span><span class="pg-btns"><button type="button" class="pg-btn" aria-label="Previous page" data-tip="Previous page" ${cur<=1?"disabled":""} onclick="PG_NO['${key}']=${cur-1};render()">‹</button><button type="button" class="pg-btn" aria-label="Next page" data-tip="Next page" ${cur>=pages?"disabled":""} onclick="PG_NO['${key}']=${cur+1};render()">›</button></span></div>`:"";
  return {items,html};
}
const sale=a=>Array.isArray(a.sales)?a.sales[0]:a.sales,
svcs=a=>(a.appointment_items||[]).map(i=>i.name).join(", ")||"—",
who=id=>(DB.TE.find(t=>t.id===id)||{n:"Unassigned"}).n,
live=a=>["confirmed","waiting","service"].includes(a.status),
api=q=>q?FN.raw||FN:FN;

async function loadDay(q){
  await Promise.all([
    (FN.raw||FN).autoMarkNoshows().catch(()=>0),
    (FN.raw||FN).sendDueReminders().catch(()=>0),
  ]);
  const [a,w,s,os,allA]=await Promise.all([api(q).appointmentsForDay(DAY),api(q).walkinQueue(),api(q).todaysSales(DAY),api(q).openActiveAppointments().catch(()=>[]),api(q).allAppointments().catch(()=>[])]);
  DB.appts=a;DB.walk=w;DB.sales=s;DB.openSvc=os||[];DB.allAppts=allA||[];
}
let ST_FILT="",BILL_FILT="",APPT_TAB="active",APPT_TAB_USER=false,APPT_Q="",BILL_Q="",WALK_TAB="active",WALK_TAB_USER=false,WALK_Q="",Q_TAB="all",Q_Q="",SHOW_ARCH_USER=false;
const isWalkRec=a=>!!(a.is_walkin||a.book_method==="walkin"||a.book_method==="pos_walkin");
const fmtDayLong=iso=>{const dt=new Date(iso+"T00:00:00");return isNaN(dt)?iso:dt.toLocaleDateString("en-PH",{weekday:"short",month:"short",day:"numeric",year:"numeric"})};
function shiftDay(delta){
  const dt=new Date(DAY+"T00:00:00");
  dt.setDate(dt.getDate()+delta);
  const y=dt.getFullYear(),m=String(dt.getMonth()+1).padStart(2,"0"),d=String(dt.getDate()).padStart(2,"0");
  setDay(`${y}-${m}-${d}`);
}
function liveStaffInp(id,setter){
  const el=document.getElementById(id),pos=el&&typeof el.selectionStart==="number"?el.selectionStart:null;
  setter(el?el.value:"");
  render();
  const nx=document.getElementById(id);
  if(nx){nx.focus();if(pos!=null)try{nx.setSelectionRange(pos,pos)}catch(e){}}
}
function stSetTechStatus(id,val,force){
  const t=DB.TE.find(x=>x.id===id);
  if(!t||!window.FN_SYNC)return;
  const st=["on","break","off"].includes(val)?val:"on";
  // Warn before taking a technician off duty while they still have bookings today (Cancel leaves the dropdown as it was).
  if(st==="off"&&!force){
    const L=(DB.appts||[]).filter(a=>a.technician_id===id&&["confirmed","waiting","service"].includes(a.status)).sort((a,b)=>String(a.start_at).localeCompare(String(b.start_at)));
    if(L.length){
      modal(`<h3>Mark ${esc(t.n)} as Off Duty?</h3><p class="mute" style="margin-top:0">${esc(t.n)} still has ${L.length} active booking${L.length===1?"":"s"} today:</p><ul style="margin:.3rem 0 .7rem;padding-left:1.2rem">${L.map(a=>`<li><b>${hm(a.start_at)}</b> · ${esc(a.customer_name||"")} · ${esc(a.code||"")} <small class="mute">(${a.status==="confirmed"?"waiting to arrive":a.status==="waiting"?"checked in":"in service"})</small></li>`).join("")}</ul><div class="msg" style="margin:0 0 .6rem">Reassign or reschedule these bookings first (open each one in Appointments), or the customers will arrive with no technician.</div>${MF(`<button class="btn w" onclick="modal();render()">Cancel</button><button class="btn danger" onclick="modal();stSetTechStatus(${id},'off',true)">Mark Off Duty anyway</button>`)}`);
      return;
    }
  }
  FN_SYNC.setTechStatus(DAY,id,st);
  toast(`${t.n}: ${st==="on"?"On Duty":st==="break"?"On Break":"Off Duty"}`);
  render();
}
function goStage(screen,filt){
  if(screen==="appts"){AV.on=false;AV.grid=false;ST_FILT=filt||"";PG_NO.appts=1}
  else if(screen==="bill"){BILL_FILT=filt||"";PG_NO.bill=1}
  go(screen);
}
async function loadCat(){const c=await FN.loadCatalog();DB.SV=c.SV.filter(s=>s.on);DB.TE=(c.raw.techs||[]).filter(t=>t.active!==false).map(t=>({id:t.id,n:t.name,sp:t.specialty||"",off:t.day_off}));DB.hours=c.hours||{o:600,c:1110,ls:720,le:780};DB.openDays=c.openDays||[1,2,3,4,5,6];DB.off=c.off||[];DB.dep=+c.depositAmount||200;DB.STN=(c.raw.stations||[]).filter(s=>s.active!==false).map(s=>({id:s.id,n:s.name||"Station "+s.id}))}
async function afterLogin(){
  const [p,roles]=await Promise.all([FN.myProfile(),FN.myRoles().catch(()=>[])]);
  ST={name:p.full_name||p.username||p.email,full_name:p.full_name||"",username:p.username||"",email:p.email||"",phone:p.phone||"",avatar:p.avatar_path&&FN.avatarUrl?FN.avatarUrl(p.avatar_path):"",isOwner:roles.includes("owner")};
  await Promise.all([loadCat(),loadDay(),countsLoad()]);
  if(unwatch)unwatch();
  unwatch=FN.watchStaffBoard(async(table)=>{ // background refresh: fetch first, then redraw; no loading screen
    const jobs=[loadDay(true),countsLoad()];
    if(["services","technicians","business_settings","days_off"].includes(table))jobs.push(loadCat());
    await Promise.all(jobs);
    if(typeof pbRefreshSlots==="function")pbRefreshSlots();
    if(ST&&!$("#md").innerHTML&&!/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName))render();
  });
  if(window.FN_SYNC&&!window.__staffSyncBound){
    window.__staffSyncBound=true;
    FN_SYNC.on(async(msg)=>{
      if(!ST)return;
      if(msg.topic==="tech_status"){if(!$("#md").innerHTML)render();return}
      if(msg.topic==="catalog")await loadCat().catch(()=>{});
      else await Promise.all([loadDay(true),countsLoad()]).catch(()=>{});
      if(ST&&!$("#md").innerHTML&&!/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName))render();
    });
  }
}
async function refresh(){await loadDay();render()}
const act=async(fn,ok)=>{try{await fn();if(window.FN_SYNC)FN_SYNC.emit("appts",{day:DAY});if(ok)toast(ok);await refresh()}catch(e){fail(e)}};

/* ---------- sign in (unified via customer /#/login) ---------- */
const plHTML=()=>`<section class="sec"><div class="wrap" style="max-width:420px;text-align:center"><div class="lg" style="width:56px;height:56px;font-size:2rem;margin:0 auto 1rem">f</div><div class="card auth"><h2>Redirecting to sign in…</h2><p class="mute">All accounts sign in through the main Fairytale Nails login page.</p><p><a class="btn" style="width:100%" href="${FN.portalUrl("login")}">Go to login page</a></p></div></div></section>`;
async function doSignOut(){
  try{
    if(unwatch)unwatch();unwatch=null;
    await FN.signOut();
  }catch(e){/* always continue redirect */}
  ST=null;LAST_MOD="";DB.appts=[];
  if(window.Loader)Loader.begin("Signing you out…");
  location.replace(FN.portalUrl("login"));
}

/* ---------- screens ---------- */
function dashChart(list){
  if(!list.length){
    return '<div class="chart-empty"><b>No active bookings scheduled for this day yet.</b><small>Confirmed, waiting, in-service, and completed appointments will plot here by hour.</small></div>';
  }
  const h=DB.hours||{o:540,c:1140},h0=Math.floor(h.o/60),h1=Math.max(h0+1,Math.ceil(h.c/60));
  const hrs=[];for(let i=h0;i<h1;i++)hrs.push(i);
  const vals=hrs.map(hr=>list.filter(x=>+parts(x.start_at).hour===hr).length);
  const mx=Math.max(...vals,1),mid=Math.ceil(mx/2);
  const x0=36,x1=564,w=x1-x0,colW=w/Math.max(hrs.length,1),bw=Math.min(34,Math.max(16,Math.floor(colW*0.56)));
  const bars=vals.map((v,i)=>{
    const cx=x0+i*colW+colW/2,x=cx-bw/2,bh=Math.round((v/mx)*102),y=130-bh,
      lbl=hrs[i]>12?(hrs[i]-12)+"pm":hrs[i]===12?"12pm":hrs[i]===0?"12am":hrs[i]+"am",
      hrNames=list.filter(item=>+parts(item.start_at).hour===hrs[i]).map(item=>item.customer_name).slice(0,4).join(", "),
      tip=`${srFmtMin(hrs[i]*60)} — ${v} booking${v===1?"":"s"}${hrNames?"\n"+hrNames:""}`;
    return `<rect x="${x.toFixed(1)}" y="${y}" width="${bw}" height="${Math.max(bh,v?4:0)}" rx="5" fill="var(--deep)" data-tip="${esc(tip)}" style="cursor:pointer"></rect>${v?`<text x="${cx.toFixed(1)}" y="${y-5}" text-anchor="middle" font-size="10" fill="var(--ink)" font-weight="600">${v}</text>`:""}<text x="${cx.toFixed(1)}" y="150" text-anchor="middle" font-size="10" fill="var(--mute)">${lbl}</text>`;
  }).join("");
  return `<svg viewBox="0 0 580 168" style="width:100%;height:auto;display:block" role="img" aria-label="Hourly bookings chart">
    <line x1="${x0}" y1="28" x2="${x1}" y2="28" stroke="var(--line)" stroke-dasharray="3 3"/>
    <line x1="${x0}" y1="79" x2="${x1}" y2="79" stroke="var(--line)" stroke-dasharray="3 3"/>
    <line x1="${x0}" y1="130" x2="${x1}" y2="130" stroke="var(--line)"/>
    <text x="${x0-8}" y="32" text-anchor="end" font-size="10" fill="var(--mute)">${mx}</text>
    <text x="${x0-8}" y="83" text-anchor="end" font-size="10" fill="var(--mute)">${mid}</text>
    <text x="${x0-8}" y="134" text-anchor="end" font-size="10" fill="var(--mute)">0</text>
    ${bars}</svg>`;
}
function dash(){
  const a=DB.appts,liveList=a.filter(x=>!["cancelled","expired","noshow"].includes(x.status)),
  n=s=>a.filter(x=>x.status===s).length,
  otherOpen=(DB.openSvc||[]).filter(x=>!a.some(y=>y.id===x.id)),
  unbilledOther=otherOpen.filter(x=>{const sl=sale(x);return !(sl&&sl.status==="paid")}).length,
  paid=DB.sales.filter(s=>s.status==="paid").reduce((t,s)=>t+ +s.total,0),
  owing=DB.sales.filter(s=>s.status==="open").reduce((t,s)=>t+ +s.balance_due,0),
  openBills=DB.sales.filter(s=>s.status==="open").length+unbilledOther,
  pendingAppr=((typeof PCK!=="undefined"&&PCK.list)?PCK.list.length:0)+((typeof RSQ!=="undefined"&&RSQ.list)?RSQ.list.length:0),
  dow=new Date(DAY+"T00:00:00+08:00").getDay(),
  techOv=window.FN_SYNC?FN_SYNC.getTechStatuses(DAY):{},
  techState=t=>techOv[String(t.id)]||(t.off===dow?"off":"on"),
  working=DB.TE.filter(t=>techState(t)!=="off").length;
  const flowSteps=[
    ["1","Approvals",pendingAppr?pendingAppr+" waiting":"All clear","go('appr')",pendingAppr>0,"Review pending GCash receipts and reschedule requests."],
    ["2","Confirmed",n("confirmed")+" arriving","goStage('appts','confirmed')",false,"Confirmed bookings waiting to check in."],
    ["3","Waiting",n("waiting")+" in lobby","goStage('appts','waiting')",false,"Checked-in clients waiting for a chair."],
    ["4","In Chair",(n("service")+otherOpen.length)+" in service",otherOpen.length&&!n("service")?"goStage('bill','open')":"goStage('appts','service')",otherOpen.length>0,"Clients currently being served by a nail technician (including unfinished chairs from other dates)."],
    ["5","Open Bills",openBills?openBills+" to collect":"All settled","goStage('bill','open')",openBills>0,"Invoices with remaining counter balance or active services ready for checkout."],
    ["6","Completed",n("completed")+" finished","goStage('bill','paid')",false,"Services completed and paid today."]
  ].map(([num,title,sub,fn,al,tip])=>`<button type="button" class="flow-step${al?" alert":""}" onclick="${fn}" data-tip="${esc(tip)}"><span class="flow-num">${num}</span><span><b>${title}</b><small>${sub}</small></span></button>`).join("");
  const techCards=DB.TE.map(t=>{
    const ov=techState(t),isOff=ov==="off",isBreak=ov==="break",mine=liveList.filter(x=>x.technician_id===t.id),
      inSvc=mine.find(x=>x.status==="service"),
      init=(t.n||"?").split(/\s+/).map(x=>x[0]).join("").slice(0,2).toUpperCase(),
      cls=isOff?"off":isBreak?"break":inSvc?"busy":"on",
      stTxt=isOff?"Off duty today":isBreak?"On break":inSvc?"In service · "+esc(inSvc.customer_name):"Working · Available",
      curSt=isOff?"off":isBreak?"break":"on";
    const tip=isOff?`${t.n} is off duty today.`:isBreak?`${t.n} (${t.sp||"Nail Tech"}) is currently on break.`:inSvc?`${t.n} (${t.sp||"Nail Tech"}) is currently serving ${inSvc.customer_name}. ${mine.length} booking(s) assigned today.`:`${t.n} (${t.sp||"Nail Tech"}) is on duty and available. ${mine.length} booking(s) assigned today.`;
    return `<div class="tech-card ${cls}" data-tip="${esc(tip)}"><span class="tech-av">${esc(init)}</span><div class="tech-meta"><b>${esc(t.n)}</b><small>${esc(t.sp||"Nail Technician")} · ${mine.length} appt${mine.length===1?"":"s"}</small><span class="tech-st ${cls}"><i></i>${stTxt}</span><div><select class="tech-tog" aria-label="Shift status for ${esc(t.n)}" style="width:auto;padding:.24rem .55rem;font-size:.76rem" onchange="stSetTechStatus(${t.id},this.value)"><option value="on" ${curSt==="on"?"selected":""}>On Duty</option><option value="break" ${curSt==="break"?"selected":""}>On Break</option><option value="off" ${curSt==="off"?"selected":""}>Off Duty</option></select></div></div></div>`;
  }).join("");
  const totLive=Math.max(liveList.length,1),
  bars=[["Confirmed",n("confirmed"),LB_TIP.confirmed],["Waiting",n("waiting"),LB_TIP.waiting],["In service",n("service"),LB_TIP.service],["Completed",n("completed"),LB_TIP.completed]].map(([l,c,tp])=>`<div class="hbar-row" data-tip="${esc(`${l}: ${c} booking(s) — ${tp}`)}"><div class="hbar-top"><span>${l}</span><b>${c}</b></div><div class="hbar-track"><div class="hbar-fill" style="width:${Math.round((c/totLive)*100)}%"></div></div></div>`).join("");
  const showAllDash=SHOW_ARCH||(!SHOW_ARCH_USER&&liveList.length===0&&a.length>0);
  const pg=paginate(showAllDash?a:liveList,"dash_appts",8);
  return `<div class="row" style="justify-content:space-between;align-items:center;margin-bottom:.9rem;flex-wrap:wrap;gap:.5rem"><div><h3 style="margin:0">Front Desk Overview</h3><small class="mute">Follow the 6-step salon workflow below · <b>${DAY===today()?"Today ("+DAY+")":DAY}</b></small></div><div class="row" style="gap:.45rem"><input type="date" aria-label="Select schedule date" style="width:auto" value="${DAY}" onchange="setDay(this.value)">${DAY!==today()?'<button class="btn w sm" onclick="setDay(today())">Today</button>':""}<button class="btn sm" data-tip="Create a walk-in or confirmed phone booking" onclick="pbOpen()">+ New booking</button></div></div>
  <div class="flow-wrap"><div class="flow-head"><b>Daily Front-Desk Flow</b><small class="mute">Click any stage to jump straight to that screen</small></div><div class="flow-bar">${flowSteps}</div></div>
  ${otherOpen.length?`<div class="card" style="margin-bottom:1rem;border-color:#e6c78c;background:#fffbf0"><div class="row" style="justify-content:space-between;align-items:center;gap:.75rem;flex-wrap:wrap"><div><b>${otherOpen.length} active in-service appointment${otherOpen.length===1?"":"s"} from other dates need checkout</b><br><small class="mute">${otherOpen.slice(0,3).map(x=>esc(x.customer_name)+" ("+dOf(x.start_at)+")").join(" · ")}${otherOpen.length>3?" · +"+(otherOpen.length-3)+" more":""}</small></div><button class="btn sm" onclick="go('bill')">Open Billing →</button></div></div>`:""}
  <div class="stats"><div class="stat dk" data-tip="Total from paid invoices recorded today. Unpaid balance across open bills: ${php(owing)}."><small>Collected today</small><b>${php(paid)}</b><small>${owing>0?php(owing)+" still owed":"all bills settled"}</small></div>${box("Active bookings",liveList.length,`${a.length} total on ${DAY===today()?"today's":DAY} log`,"Active bookings scheduled for this date (excludes cancelled, expired, and no-show).")}${box("On the floor",n("waiting")+" / "+n("service"),"waiting · in chair","Clients currently checked in and waiting vs. currently in the chair.")}${box("Working technicians",working+"/"+DB.TE.length,"on today's roster","Technicians scheduled to work today (not on their weekly day off).")}</div>
  <div class="dash-grid">
    <div class="card"><div class="row" style="margin-bottom:.45rem"><b>Today's hourly schedule load</b><small class="mute">${liveList.length} active booking${liveList.length===1?"":"s"}</small></div>${dashChart(liveList)}</div>
    <div class="card"><div class="row" style="margin-bottom:.45rem"><b>Status breakdown</b><small class="mute">${DAY===today()?"Today":DAY}</small></div>${bars}</div>
  </div>
  <div class="card" style="margin-bottom:1rem"><div class="row" style="justify-content:space-between"><div><h3 style="margin:0">Working technicians today</h3><small class="mute">${working} of ${DB.TE.length} on duty</small></div><button class="btn w sm" onclick="AV.grid=true;go('appts')">Open schedule grid →</button></div><div class="tech-grid">${techCards||'<p class="mute">No technicians loaded.</p>'}</div></div>
  <div class="card"><div class="row" style="justify-content:space-between;margin-bottom:.6rem"><div><h3 style="margin:0">Appointed today (${liveList.length} active · ${a.length} total)</h3><small class="mute">${DAY===today()?"Today":DAY} · ${showAllDash?"showing all including expired/cancelled":"showing active bookings only"}</small></div><div class="row" style="gap:.4rem"><button class="btn w sm" onclick="SHOW_ARCH_USER=true;SHOW_ARCH=!${showAllDash};PG_NO.dash_appts=1;render()">${showAllDash?"Hide expired/cancelled":"Show expired/cancelled ("+(a.length-liveList.length)+")"}</button><button class="btn w sm" onclick="AV.grid=false;go('appts')">View full schedule →</button></div></div>
  ${pg.items.length?`<div class="tbl"><table><tr><th>Date / Time</th><th>Customer</th><th>Services</th><th>Technician</th><th>Status &amp; Next Step</th><th style="text-align:right">Actions</th></tr>${pg.items.map(x=>`<tr><td class="nowrap">${dtCell(x.start_at)}</td><td class="nowrap"><b>${esc(x.customer_name)}</b>${srcTag(x)}<br><small class="mute">Ref: ${esc(x.code)}${x.customer_phone?" · Tel: "+esc(x.customer_phone):""}</small></td><td class="svc-col">${esc(svcs(x))}${(x.appointment_references||[]).length?' <small class="mute">· photo</small>':""}${x.notes?' <small class="mute">· note</small>':""}</td><td class="nowrap">${esc(who(x.technician_id))}</td><td class="nowrap">${pill(x.status)}<span class="st-hint">${stHint(x)}</span></td><td><div class="row" style="justify-content:flex-end;gap:.35rem">${acts(x)}</div></td></tr>`).join("")}</table></div>${pg.html}`:`<p class="mute" style="margin:0">${a.length&&!SHOW_ARCH?'No active appointments right now. Click <b>Show expired/cancelled</b> above to view past holds/cancellations.':'No appointments scheduled for today.'}</p>`}</div>`;
}
function acts(a){
  const b=(l,s,tp)=> `<button class="btn sm" data-tip="${esc(tp)}" onclick="setSt('${a.id}','${s}')">${l}</button>`,
    det=`<button class="btn w sm" data-tip="View contact info, notes, nail reference photos, history, reschedule or cancel" onclick="apptInfo('${a.id}')">Details</button>`;
  if(a.status==="confirmed")return b("Check in","waiting","Mark customer as arrived and waiting at the salon")+`<button class="btn w sm" data-tip="Customer did not show up — requires 2-step confirmation" onclick="askNoshow1('${a.id}')">No-show</button>`+det;
  if(a.status==="waiting")return b("Start","service","Start the nail service")+det;
  if(a.status==="noshow"&&dOf(a.start_at)===today())return `<button class="btn w sm" data-tip="Customer arrived? Reopen from No-show and check them in (keeps paid deposit)" onclick="reopenNs('${a.id}')">Reopen</button>`+det;
  if(a.status==="service"){const s=sale(a);return (s&&s.status==="paid"?`<span class="pill completed" data-tip="Bill is fully paid — ready to mark completed.">Paid</span><button class="btn sm" data-tip="Finish and close this appointment" onclick="askDone('${a.id}')">Complete</button>`:s&&s.status==='open'&&+s.balance_due>0?`<button class="btn w sm" data-tip="Edit services or discounts on this open invoice" onclick="invoice('${a.id}')">Edit bill</button><button class="btn sm" data-tip="Record remaining counter payment (${php(s.balance_due)})" onclick="payM('${s.id}',${+s.balance_due},'${a.id}')">Pay ${php(s.balance_due)}</button>`:`<button class="btn sm" data-tip="Generate invoice and take payment" onclick="invoice('${a.id}')">Bill</button>`)+det}
  return det;
}
// Active Queue buttons: an unpaid in-service visit only gets its ticket (services and add-ons); payment is in Appointments.
function qActs(a){
  const s=sale(a);
  if(a.status!=="service"||(s&&s.status==="paid"))return acts(a);
  const tip='data-tip="Add services or add-ons. Take payment in Appointments."';
  return `<button class="btn sm" ${tip} onclick="invoice('${a.id}',true)">${s&&s.status==="open"?"Edit Ticket":"Open Ticket"}</button><button class="btn w sm" onclick="apptInfo('${a.id}')">Details</button>`;
}
function qHint(a){
  const s=sale(a);
  if(a.status!=="service"||(s&&s.status==="paid"))return stHint(a);
  return s&&s.status==="open"?"Ticket saved · take payment in Appointments":"In chair · open the ticket to add services";
}
function scheduleGrid(){
  const h=DB.hours||{o:540,c:1140,ls:720,le:780},step=30,
    cols=[{id:0,n:"Unassigned"},...DB.TE],
    active=DB.appts.filter(a=>!["cancelled","expired","noshow"].includes(a.status));
  const minOf=iso=>{const p=parts(iso);return +p.hour*60+ +p.minute};
  const byCell={},covered={};
  active.forEach(a=>{
    const col=a.technician_id||0,s0=Math.floor(minOf(a.start_at)/step)*step,
      dur=Math.max(step,Math.round((new Date(a.end_at)-new Date(a.start_at))/6e4)),
      span=Math.max(1,Math.ceil(dur/step));
    const k=col+"|"+s0;
    (byCell[k]=byCell[k]||[]).push({a,span});
    for(let i=1;i<span;i++)covered[col+"|"+(s0+i*step)]=1;
  });
  let trs="";
  for(let t=h.o;t<h.c;t+=step){
    const lunch=t>=h.ls&&t<h.le;
    trs+=`<tr class="${lunch?"sg-lunch":""}"><td class="sg-t">${srFmtMin(t)}</td>`+cols.map(c=>{
      const k=c.id+"|"+t;
      if(covered[k]&&!byCell[k])return "";
      const list=byCell[k];
      if(!list)return `<td>${lunch?'<span class="sg-open">Lunch</span>':""}</td>`;
      const span=Math.max(...list.map(x=>x.span));
      return `<td rowspan="${span}">${list.map(({a})=>`<button type="button" class="sg-blk ${a.status}" onclick="apptInfo('${a.id}')"><b>${esc(a.customer_name)}</b><small>${hm(a.start_at)}–${hm(a.end_at)} · ${esc(LB[a.status]||a.status)}</small><small>${esc(svcs(a))}</small></button>`).join('<div style="height:.25rem"></div>')}</td>`;
    }).join("")+"</tr>";
  }
  return `<div class="tbl"><table class="sgrid"><tr><th>Date / Time (${esc(DAY)})</th>${cols.map(c=>`<th>${esc(c.n)}</th>`).join("")}</tr>${trs}</table></div><small class="mute">Click any booking block to view details, nail reference photos, or reschedule.</small>`;
}
const stnName=id=>{if(!id)return "—";const s=(DB.STN||[]).find(x=>String(x.id)===String(id));return s?s.n:"Station "+id};
function appts(){
  if(AV.on)return allView();
  const schedOnly=DB.appts.filter(a=>!isWalkRec(a));
  const isAct=a=>["held","confirmed","waiting","service"].includes(a.status),
    isArch=a=>["cancelled","expired","noshow","voided"].includes(a.status);
  const upList=(DB.allAppts||[]).filter(a=>!isWalkRec(a)&&dOf(a.start_at)>=today()&&isAct(a)).sort((x,y)=>String(x.start_at).localeCompare(String(y.start_at)));
  const nAct=schedOnly.filter(isAct).length,nUp=upList.length,nDone=schedOnly.filter(a=>a.status==="completed").length,nArch=schedOnly.filter(isArch).length;
  if(!APPT_TAB_USER&&!ST_FILT&&APPT_TAB==="active"&&nAct===0){
    if(nUp>0)APPT_TAB="upcoming";
    else if(schedOnly.length>0)APPT_TAB="all";
  }
  let baseList=APPT_TAB==="upcoming"&&!ST_FILT?[...upList]:[...schedOnly];
  if(!ST_FILT){
    if(APPT_TAB==="active")baseList=baseList.filter(isAct);
    else if(APPT_TAB==="completed")baseList=baseList.filter(a=>a.status==="completed");
    else if(APPT_TAB==="archived")baseList=baseList.filter(isArch);
  }
  const q=(APPT_Q||"").trim().toLowerCase();
  let list=ST_FILT?baseList.filter(a=>a.status===ST_FILT):baseList;
  if(q)list=list.filter(a=>[a.customer_name,a.code,a.customer_phone,svcs(a),who(a.technician_id)].join(" ").toLowerCase().includes(q));
  const pg=paginate(list,"appts",10);
  const rows=pg.items.map(a=>{const refs=(a.appointment_references||[]).length,note=a.notes&&a.notes.trim();
    return `<tr><td class="nowrap">${dtCell(a.start_at)}</td><td class="nowrap"><b>${esc(a.customer_name)}</b>${srcTag(a)}<br><small class="mute">Ref: ${esc(a.code)}${a.customer_phone?" · Tel: "+esc(a.customer_phone):""}</small></td><td class="svc-col">${esc(svcs(a))}${refs||note?`<br><small class="mute">${refs?refs+" ref photo"+(refs>1?"s":""):""}${refs&&note?" · ":""}${note?"Has note":""}</small>`:""}</td>
  <td class="nowrap">${live(a)&&!a.technician_id?`<select onchange="assign('${a.id}',this.value,'')">${opts(DB.TE,a.technician_id,"Unassigned")}</select>`:`<b>${esc(who(a.technician_id))}</b>`}</td>
  <td class="nowrap">${pill(a.status)}<span class="st-hint">${stHint(a)}</span></td><td><div class="row" style="justify-content:flex-end;gap:.35rem">${acts(a)}</div></td></tr>`}).join("");
  const tabBar=`<div class="subtabs">${[["active",`Active (${nAct})`],["upcoming",`Upcoming (${nUp})`],["completed",`Completed (${nDone})`],["archived",`Cancelled / Expired (${nArch})`],["all",`All (${schedOnly.length})`]].map(([k,l])=>`<button type="button" class="subtab ${!ST_FILT&&APPT_TAB===k?"on":""}" onclick="APPT_TAB='${k}';APPT_TAB_USER=true;ST_FILT='';PG_NO.appts=1;render()">${l}</button>`).join("")}</div>`;
  const fBar=ST_FILT?`<div class="filter-banner"><span>Showing stage: <b>${esc(LB[ST_FILT]||ST_FILT)}</b> (${list.length})</span><button type="button" class="btn w sm" onclick="ST_FILT='';PG_NO.appts=1;render()">Show all</button></div>`:"";
  const dayCtl=`<div class="date-range"><button type="button" class="btn w sm" onclick="shiftDay(-1)" title="Previous day">←</button><span class="dr-lbl">Day</span><input type="date" aria-label="Appointment date" value="${DAY}" onchange="setDay(this.value)"><button type="button" class="btn w sm" onclick="shiftDay(1)" title="Next day">→</button>${DAY!==today()?'<button type="button" class="btn w sm" onclick="setDay(today())">Today</button>':""}</div>`;
  return `${tabBar}<div class="toolbar"><div class="toolbar-l">${dayCtl}<input id="st_ap_q" type="search" placeholder="Search name, ref code, phone, service…" value="${esc(APPT_Q)}" oninput="liveStaffInp('st_ap_q',v=>{APPT_Q=v;PG_NO.appts=1})"><select aria-label="Filter by status" onchange="ST_FILT=this.value;PG_NO.appts=1;render()"><option value="">All statuses</option>${["held","confirmed","waiting","service","completed","noshow","cancelled","expired"].map(k=>`<option value="${k}" ${ST_FILT===k?"selected":""}>${LB[k]}</option>`).join("")}</select></div><div class="row" style="gap:.4rem"><button class="btn sm ${AV.grid?"w":""}" onclick="AV.grid=false;render()">List</button><button class="btn sm ${AV.grid?"":"w"}" onclick="AV.grid=true;render()">Schedule grid</button><button class="btn w sm" onclick="openAll()">All dates</button><button class="btn sm" onclick="pbOpen('account')">+ New appointment</button></div></div>${fBar}
  <div class="card"><p class="mute" style="margin:0 0 .7rem">${APPT_TAB==="upcoming"&&!ST_FILT?"All upcoming scheduled appointments (today and future dates)":`Scheduled appointments for <b>${esc(fmtDayLong(DAY))}</b>${DAY===today()?" (Today)":""}`}</p>
  ${AV.grid?scheduleGrid():(rows?`<div class="tbl"><table><tr><th>Date / Time</th><th>Customer</th><th>Services</th><th>Technician</th><th>Status &amp; Next Step</th><th style="text-align:right">Actions</th></tr>${rows}</table></div>${pg.html}`:`<p class="mute" style="margin:0">${q?`No appointments match “${esc(APPT_Q)}”. <a class="pr" style="cursor:pointer" onclick="APPT_Q='';render()">Clear search</a>`:ST_FILT?`No ${esc(LB[ST_FILT]||ST_FILT).toLowerCase()} appointments on this day. <a class="pr" style="cursor:pointer" onclick="ST_FILT='';render()">Show all</a>`:APPT_TAB==="active"&&schedOnly.length?'No active appointments on this day. <a class="pr" style="cursor:pointer" onclick="APPT_TAB=\'all\';render()">View all ('+schedOnly.length+')</a>':"No scheduled appointments on this day."}</p>`)}</div>`;
}
function activeQueue(){
  const seen=new Set(),all=[];
  [...(DB.appts||[]),...(DB.openSvc||[]),...(DB.allAppts||[])].forEach(a=>{if(a&&["waiting","service"].includes(a.status)&&!seen.has(a.id)){seen.add(a.id);all.push(a);}});
  const nSvc=all.filter(a=>a.status==="service").length,
    nWait=all.filter(a=>a.status==="waiting").length,
    nOpen=all.filter(a=>{const s=sale(a);return a.status==="service"&&(!s||s.status!=="paid");}).length;
  let list=[...all];
  if(Q_TAB==="service")list=list.filter(a=>a.status==="service");
  else if(Q_TAB==="waiting")list=list.filter(a=>a.status==="waiting");
  const q=(Q_Q||"").trim().toLowerCase();
  if(q)list=list.filter(a=>[a.customer_name,a.code,a.customer_phone,svcs(a),who(a.technician_id)].join(" ").toLowerCase().includes(q));
  list.sort((a,b)=>a.status===b.status?String(a.start_at).localeCompare(String(b.start_at)):a.status==="service"?-1:1);
  const pg=paginate(list,"queue",10);
  const rows=pg.items.map(a=>{const s=sale(a);
    return `<tr><td class="nowrap">${dtCell(a.start_at)}</td><td class="nowrap"><b>${esc(a.customer_name)}</b>${srcTag(a)}<br><small class="mute">Ref: ${esc(a.code)}${a.customer_phone?" · Tel: "+esc(a.customer_phone):""}</small></td><td class="svc-col">${esc(svcs(a))}${s&&s.status==="open"?`<br><span class="pill waiting" style="font-size:.66rem;margin-top:.2rem">Open Ticket · Bal ${php(s.balance_due)}</span>`:s&&s.status==="paid"?'<br><span class="pill completed" style="font-size:.66rem;margin-top:.2rem">Ticket Paid</span>':""}</td>
    <td class="nowrap">${!a.technician_id?`<select onchange="assign('${a.id}',this.value,'')">${opts(DB.TE,a.technician_id,"Unassigned")}</select>`:`<b>${esc(who(a.technician_id))}</b>`}</td>
    <td class="nowrap">${pill(a.status)}<span class="st-hint">${qHint(a)}</span></td>
    <td><div class="row" style="justify-content:flex-end;gap:.35rem">${qActs(a)}</div></td></tr>`}).join("");
  const tabBar=`<div class="subtabs">${[["all",`All Active (${all.length})`],["service",`In Service (${nSvc})`],["waiting",`Waiting (${nWait})`]].map(([k,l])=>`<button type="button" class="subtab ${Q_TAB===k?"on":""}" onclick="Q_TAB='${k}';PG_NO.queue=1;render()">${l}</button>`).join("")}</div>`;
  const kpis=`<div class="stats" style="margin-bottom:.9rem"><div class="stat dk"><small>In Service</small><b>${nSvc}</b><small>currently being served</small></div><div class="stat"><small>Waiting (Checked-in)</small><b>${nWait}</b><small>ready to start service</small></div><div class="stat"><small>Open Service Tickets</small><b>${nOpen}</b><small>awaiting final checkout</small></div></div>`;
  return `${kpis}${tabBar}<div class="toolbar"><div class="toolbar-l"><input id="st_q_q" type="search" placeholder="Search active guest, ref code, phone, service, tech…" value="${esc(Q_Q)}" oninput="liveStaffInp('st_q_q',v=>{Q_Q=v;PG_NO.queue=1})"></div></div>
  <div class="card"><p class="mute" style="margin:0 0 .7rem">Unified floor queue combining checked-in <b>Appointments</b> and <b>Walk-ins</b>. Open a ticket to add services or add-ons while the customer is in the chair. Payment is taken in <b>Appointments</b>.</p>
  ${rows?`<div class="tbl"><table><tr><th>Time</th><th>Guest</th><th>Services &amp; Open Ticket</th><th>Technician</th><th>Status &amp; Next Step</th><th style="text-align:right">Actions</th></tr>${rows}</table></div>${pg.html}`:`<p class="mute" style="margin:0">${q?`No active guests match “${esc(Q_Q)}”. <a class="pr" style="cursor:pointer" onclick="Q_Q='';render()">Clear search</a>`:"No guests currently waiting or in service. Check in an appointment or walk-in to start the queue."}</p>`}</div>`;
}
function walkins(){
  const walkOnly=DB.appts.filter(isWalkRec);
  const isAct=a=>["waiting","service"].includes(a.status);
  const nAct=walkOnly.filter(isAct).length,nDone=walkOnly.filter(a=>a.status==="completed").length;
  if(!WALK_TAB_USER&&WALK_TAB==="active"&&nAct===0&&walkOnly.length>0)WALK_TAB="all";
  let list=[...walkOnly];
  if(WALK_TAB==="active")list=list.filter(isAct);
  else if(WALK_TAB==="completed")list=list.filter(a=>a.status==="completed");
  const q=(WALK_Q||"").trim().toLowerCase();
  if(q)list=list.filter(a=>[a.customer_name,a.code,a.customer_phone,svcs(a),who(a.technician_id)].join(" ").toLowerCase().includes(q));
  const pg=paginate(list,"walkins",10);
  const rows=pg.items.map(a=>{const note=a.notes&&a.notes.trim();
    return `<tr><td class="nowrap">${dtCell(a.start_at)}</td><td class="nowrap"><b>${esc(a.customer_name)}</b><br><small class="mute">Ref: ${esc(a.code)}${a.customer_phone?" · Tel: "+esc(a.customer_phone):""}</small></td><td class="svc-col">${esc(svcs(a))}${note?'<br><small class="mute">Has note</small>':""}</td>
    <td class="nowrap">${live(a)&&!a.technician_id?`<select onchange="assign('${a.id}',this.value,'')">${opts(DB.TE,a.technician_id,"Unassigned")}</select>`:`<b>${esc(who(a.technician_id))}</b>`}</td>
    <td class="nowrap">${pill(a.status)}<span class="st-hint">${stHint(a)}</span></td>
    <td><div class="row" style="justify-content:flex-end;gap:.35rem">${acts(a)}</div></td></tr>`}).join("");
  const tabBar=`<div class="subtabs">${[["active",`Active (${nAct})`],["completed",`Completed (${nDone})`],["all",`All (${walkOnly.length})`]].map(([k,l])=>`<button type="button" class="subtab ${WALK_TAB===k?"on":""}" onclick="WALK_TAB='${k}';WALK_TAB_USER=true;PG_NO.walkins=1;render()">${l}</button>`).join("")}</div>`;
  const dayCtl=`<div class="date-range"><button type="button" class="btn w sm" onclick="shiftDay(-1)" title="Previous day">←</button><span class="dr-lbl">Day</span><input type="date" aria-label="Walk-in date" value="${DAY}" onchange="setDay(this.value)"><button type="button" class="btn w sm" onclick="shiftDay(1)" title="Next day">→</button>${DAY!==today()?'<button type="button" class="btn w sm" onclick="setDay(today())">Today</button>':""}</div>`;
  return `${tabBar}<div class="toolbar"><div class="toolbar-l">${dayCtl}<input id="st_wk_q" type="search" placeholder="Search walk-in guest, ref code, phone, service…" value="${esc(WALK_Q)}" oninput="liveStaffInp('st_wk_q',v=>{WALK_Q=v;PG_NO.walkins=1})"></div><button class="btn sm" onclick="pbOpen('walkin')">+ New walk-in</button></div>
  <div class="card"><p class="mute" style="margin:0 0 .7rem">Walk-in guests for <b>${esc(fmtDayLong(DAY))}</b>${DAY===today()?" (Today)":""} · Walk-ins start <b>In Service</b> immediately and pay after service completion.</p>
  ${rows?`<div class="tbl"><table><tr><th>Arrived</th><th>Walk-in Guest</th><th>Services</th><th>Technician</th><th>Status &amp; Next Step</th><th style="text-align:right">Actions</th></tr>${rows}</table></div>${pg.html}`:`<p class="mute" style="margin:0">${q?`No walk-ins match “${esc(WALK_Q)}”. <a class="pr" style="cursor:pointer" onclick="WALK_Q='';render()">Clear search</a>`:WALK_TAB==="active"&&walkOnly.length?'No active walk-ins right now. <a class="pr" style="cursor:pointer" onclick="WALK_TAB=\'all\';render()">View all ('+walkOnly.length+')</a>':"No walk-ins on this day yet."}</p>`}</div>`;
}
function cust(){
  const dayCusts=[];
  const seen=new Set();
  DB.appts.forEach(a=>{
    const k=a.customer_id||((a.customer_name||"")+"|"+(a.customer_phone||""));
    if(!k||seen.has(k))return;
    seen.add(k);
    dayCusts.push({id:a.customer_id||"",full_name:a.customer_name,phone:a.customer_phone||"",email:a.customer_email||"",lastStatus:a.status,code:a.code});
  });
  const usingSearch=!!(DB.q||"").trim();
  const list=usingSearch?DB.cust:dayCusts;
  const pg=paginate(list,"cust",10);
  return `<div class="toolbar"><div class="toolbar-l"><input id="cq" type="search" placeholder="Search registered customer by name, email or phone…" value="${esc(DB.q)}" onkeydown="if(event.key==='Enter')findC()"><button class="btn sm" onclick="findC()">Search</button>${usingSearch?'<button class="btn w sm" onclick="DB.q=\'\';DB.cust=[];PG_NO.cust=1;render()">Clear</button>':""}</div><small class="mute">${usingSearch?list.length+" search result"+(list.length===1?"":"s"):list.length+" customer"+(list.length===1?"":"s")+" on "+fmtDayLong(DAY)}</small></div>
  <div class="card">${pg.items.length?`<div class="tbl"><table><tr><th>Name</th><th>Phone</th><th>Email</th>${usingSearch?"":'<th>Today\'s Status</th>'}<th style="text-align:right">Actions</th></tr>${pg.items.map(c=>`<tr><td class="nowrap"><b>${esc(c.full_name||c.username||"—")}</b>${c.code?`<br><small class="mute">Ref: ${esc(c.code)}</small>`:""}</td><td class="nowrap">${esc(c.phone||"—")}</td><td>${esc(c.email||"—")}</td>${usingSearch?"":`<td class="nowrap">${pill(c.lastStatus)}</td>`}<td style="text-align:right">${c.id?`<button class="btn w sm" onclick="viewC('${c.id}','${esc(c.full_name||c.username||"Customer")}')">History</button>`:'<span class="mute">Walk-in</span>'}</td></tr>`).join("")}</table></div>${pg.html}`:`<p class="mute" style="margin:0">${usingSearch?"No customers match that search.":"No customers scheduled on this day yet. Use the search bar above to look up any registered customer."}</p>`}</div>`;
}
function bill(){
  // Billing is always today's: if another day is selected elsewhere (Appointments, Walk-ins), switch back to today.
  if(DAY!==today()){setDay(today());return '<div class="card"><p class="mute" style="margin:0">Loading today\'s billing…</p></div>';}
  const otherOpen=(DB.openSvc||[]).filter(a=>!DB.appts.some(x=>x.id===a.id));
  const walkSales=DB.sales.filter(s=>!s.appointment_id).map(s=>({
    _walk:true,id:s.id,start_at:s.paid_at||s.created_at,customer_name:s.customer_name||"Walk-in customer",
    code:s.receipt_no||"Walk-in",svcs:(s.sale_items||[]).map(i=>i.name).join(", ")||"—",sale:s
  }));
  const apptRows=DB.appts.filter(a=>live(a)||sale(a)).map(a=>({
    _walk:false,id:a.id,start_at:a.start_at,customer_name:a.customer_name,code:a.code,svcs:svcs(a),appt:a,sale:sale(a)
  }));
  const allCombined=[...walkSales,...apptRows].sort((a,b)=>String(b.start_at).localeCompare(String(a.start_at)));
  const nOpen=allCombined.filter(x=>(x.sale&&x.sale.status==="open")||(x.appt&&x.appt.status==="service"&&(!x.sale||x.sale.status==="open"))).length;
  const nPaid=allCombined.filter(x=>(x.sale&&x.sale.status==="paid")||(x.appt&&x.appt.status==="completed")).length;
  const bq=(BILL_Q||"").trim().toLowerCase();
  let combined=BILL_FILT==="open"?allCombined.filter(x=>(x.sale&&x.sale.status==="open")||(x.appt&&x.appt.status==="service"&&(!x.sale||x.sale.status==="open"))):BILL_FILT==="paid"?allCombined.filter(x=>(x.sale&&x.sale.status==="paid")||(x.appt&&x.appt.status==="completed")):allCombined;
  if(bq)combined=combined.filter(x=>[x.customer_name,x.code,x.svcs].join(" ").toLowerCase().includes(bq));
  const pg=paginate(combined,"bill",10),
  row=x=>{const s=x.sale,a=x.appt,dep=s&&+s.deposit_applied>0?+s.deposit_applied:(a?depPaidOf(a):0),pastNf=a&&attn(a);
    return `<tr><td class="nowrap">${dtCell(x.start_at)}</td><td class="nowrap"><b>${esc(x.customer_name)}</b>${srcTag(x._walk?{_walk:true}:a)}<br><small class="mute">Ref: ${esc(x.code)}</small></td><td class="svc-col">${esc(x.svcs)}</td><td class="nowrap">${s?php(s.total):"—"}${dep>0?`<br><small style="color:var(--deep)">−${php(dep)} down payment</small>`:""}</td><td class="nowrap"><b>${s?php(s.balance_due):"—"}</b></td><td class="nowrap">${s?pill(s.status==="paid"?"completed":s.status==="open"?"waiting":s.status):pill(a.status)}${pastNf?' <span class="pill noshow" data-tip="Scheduled date passed without being completed.">Not finished</span>':""}</td>
    <td><div class="row" style="justify-content:flex-end;gap:.35rem">${!x._walk&&live(a)&&(!s||s.status==="open")?`<button class="btn w sm" onclick="invoice('${a.id}')">${s?"Edit":"Invoice"}</button>`:""}${s&&s.status==="open"&&+s.balance_due>0?`<button class="btn sm" onclick="payM('${s.id}',${+s.balance_due},'${a?a.id:""}')">Take payment</button><button class="btn w sm" onclick="voidM('${s.id}')">Void</button>`:""}${!x._walk&&a&&a.status==="service"&&s&&s.status==="paid"?`<button class="btn sm" onclick="askDone('${a.id}')">Complete</button>`:""}${s&&s.status==="paid"?`<button class="btn w sm" onclick="rcpt('${s.id}')">Receipt</button>`:""}</div></td></tr>`};
  const bTabs=`<div class="subtabs">${[["",`All (${allCombined.length})`],["open",`Open Bills (${nOpen})`],["paid",`Paid (${nPaid})`]].map(([k,l])=>`<button type="button" class="subtab ${BILL_FILT===k?"on":""}" onclick="BILL_FILT='${k}';PG_NO.bill=1;render()">${l}</button>`).join("")}</div>`;
  // Staff see today's billing only (past days' sales are owner-only, in the Owner Portal's Daily History).
  const dayCtl=`<div class="date-range"><span class="dr-lbl">Today</span><b style="white-space:nowrap">${esc(fmtDayLong(DAY))}</b></div>`;
  const otherCard=otherOpen.length&&BILL_FILT!=="paid"?`<div class="card" style="margin-bottom:1rem;border-color:#e6c78c;background:#fffdf7"><div class="row" style="justify-content:space-between;margin-bottom:.65rem"><div><b>Active in-chair bills from other dates (${otherOpen.length})</b><br><small class="mute">In-service appointments from past or upcoming days — bill and close them directly here.</small></div></div>
  <div class="tbl"><table><tr><th>Date / Time</th><th>Customer</th><th>Services</th><th>Total</th><th>Balance</th><th>Status</th><th style="text-align:right">Actions</th></tr>${otherOpen.map(a=>row({_walk:false,id:a.id,start_at:a.start_at,customer_name:a.customer_name,code:a.code,svcs:svcs(a),appt:a,sale:sale(a)})).join("")}</table></div></div>`:"";
  return `${otherCard}${bTabs}<div class="toolbar"><div class="toolbar-l">${dayCtl}<input id="st_bl_q" type="search" placeholder="Search receipt, customer, service…" value="${esc(BILL_Q)}" oninput="liveStaffInp('st_bl_q',v=>{BILL_Q=v;PG_NO.bill=1})"></div><button class="btn w sm" onclick="openEod()">End-of-Day Closing</button></div>
  <div class="card"><p class="mute" style="margin:0 0 .7rem">Billing for <b>${esc(fmtDayLong(DAY))}</b>${DAY===today()?" (Today)":""}</p>
  ${pg.items.length?`<div class="tbl"><table><tr><th>Date / Time</th><th>Customer</th><th>Services</th><th>Total</th><th>Balance</th><th>Status</th><th style="text-align:right">Actions</th></tr>${pg.items.map(row).join("")}</table></div>${pg.html}`:`<p class="mute" style="margin:0">${bq?`No bills match “${esc(BILL_Q)}”. <a class="pr" style="cursor:pointer" onclick="BILL_Q='';render()">Clear search</a>`:"Nothing to bill on this date yet."}</p>`}</div>`;
}
/* ---------- "Show all appointments": every booking across dates, so staff can find where one is ---------- */
let AV={on:false,list:[],f:"attn",q:""};
const dOf=iso=>{const p=parts(iso);return `${p.year}-${p.month}-${p.day}`},
 dLabel=iso=>new Date(iso).toLocaleDateString("en-PH",{timeZone:"Asia/Manila",weekday:"short",month:"short",day:"numeric",year:"numeric"}),
 attn=a=>["confirmed","waiting","service"].includes(a.status)&&dOf(a.start_at)<today();
async function openAll(){try{AV.list=await FN.allAppointments();AV.on=true}catch(e){return fail(e)}render()}
async function goDay(d){AV.on=false;await setDay(d)}
function allView(){
  const q=AV.q.toLowerCase(),F={attn:["Needs attention",attn],up:["Upcoming",a=>dOf(a.start_at)>=today()&&["held","confirmed","waiting","service"].includes(a.status)],all:["All",()=>true]},
  L=AV.list.filter(F[AV.f][1]).filter(a=>!q||[a.customer_name,a.code,svcs(a),who(a.technician_id)].join(" ").toLowerCase().includes(q));
  if(AV.f!=="up")L.reverse();
  const n=AV.list.filter(attn).length,pg=paginate(L,"all",15);
  return `<div class="card"><div class="row" style="justify-content:space-between"><b>All appointments</b><button class="btn w sm" onclick="AV.on=false;render()">Back to day view</button></div>
  <div class="row" style="margin:.6rem 0">${Object.entries(F).map(([k,[l]])=>`<button class="btn ${AV.f===k?"":"w"} sm" onclick="AV.f='${k}';PG_NO.all=1;render()">${l}${k==="attn"?" ("+n+")":""}</button>`).join("")}<input id="avq" placeholder="Search name, booking no., service or technician" value="${esc(AV.q)}" oninput="AV.q=this.value;PG_NO.all=1;render();const i=$('#avq');i.focus();i.setSelectionRange(i.value.length,i.value.length)" style="flex:1;min-width:12rem"></div>
  ${AV.f==="attn"?'<p class="mute" style="margin-top:0">Bookings whose day has passed but were never finished. Open the day to check them in, bill them and mark them completed, or mark them as no-show.</p>':""}
  ${pg.items.length?`<div class="tbl"><table><tr><th>Date / Time</th><th>Customer</th><th>Services</th><th>Technician</th><th>Status</th><th style="text-align:right">Actions</th></tr>${pg.items.map(a=>`<tr><td class="nowrap">${dtCell(a.start_at)}</td><td class="nowrap"><b>${esc(a.customer_name)}</b><br><small class="mute">${esc(a.code)}</small></td><td class="svc-col">${esc(svcs(a))}</td><td class="nowrap">${esc(who(a.technician_id))}</td><td class="nowrap">${pill(a.status)}${attn(a)?' <span class="pill noshow">Not finished</span>':""}</td><td style="text-align:right"><button class="btn sm" onclick="goDay('${dOf(a.start_at)}')">Open day</button></td></tr>`).join("")}</table></div>${pg.html}<small class="mute">Showing bookings from the last 60 days and the next 90 days.</small>`:'<p class="mute">No appointments here.</p>'}</div>`;
}
function stSet(){
  const p=ST||{},ini=esc((p.name||"S").trim().split(/\s+/).map(x=>x[0]).join("").slice(0,2).toUpperCase());
  const av=p.avatar?`<img src="${esc(p.avatar)}" alt="${esc(p.name||"Staff")}">`:ini;
  return `<div class="set-grid"><div class="card">
    <h3 style="margin:0 0 .2rem">Staff profile</h3>
    <p class="mute" style="margin:0 0 .85rem">Signed in as <b>${esc(p.name||"Staff")}</b>${p.email?" ("+esc(p.email)+")":""}.</p>
    <div class="st-av-row">
      <div class="st-av-big">${av}</div>
      <div class="row" style="gap:.45rem;flex-wrap:wrap">
        <label class="btn w sm" style="cursor:pointer;margin:0">Upload photo<input type="file" accept="image/jpeg,image/png,image/webp" hidden onchange="staffAvUp(this)"></label>
        ${p.avatar?'<button type="button" class="btn w sm" onclick="staffAvRm()">Remove</button>':""}
      </div>
    </div>
    <label for="ss_fn">Full name</label><input id="ss_fn" maxlength="80" value="${esc(p.full_name||"")}" placeholder="Your full name">
    <label for="ss_ph">Mobile number</label><input id="ss_ph" inputmode="numeric" maxlength="15" value="${esc(p.phone||"")}" placeholder="09XXXXXXXXX">
    <div id="ss_ae"></div>
    <p class="row" style="margin:.85rem 0 0;justify-content:space-between;flex-wrap:wrap;gap:.5rem"><button class="btn" onclick="saveStaffProfile()">Save profile</button><button class="btn w" onclick="doSignOut()">Sign out of Staff Portal</button></p>
  </div>
  <div class="card">
    <h3 style="margin:0 0 .2rem">Change password</h3>
    <p class="mute" style="margin:0 0 .8rem">Use at least 8 characters with uppercase, lowercase, a number, and a special character.</p>
    <label for="ss_p1">New password</label><div class="pwrow"><input id="ss_p1" type="password" autocomplete="new-password" maxlength="72" placeholder="Enter new password"><button class="eye" type="button" onclick="togglePassword('ss_p1',this)">Show</button></div>
    <label for="ss_p2">Confirm new password</label><div class="pwrow"><input id="ss_p2" type="password" autocomplete="new-password" maxlength="72" placeholder="Re-enter new password" onkeydown="if(event.key==='Enter')saveStaffPw()"><button class="eye" type="button" onclick="togglePassword('ss_p2',this)">Show</button></div>
    <div id="ss_pe"></div>
    <p style="margin:.85rem 0 0"><button class="btn" onclick="saveStaffPw()">Update password</button></p>
  </div></div>`;
}
async function staffAvUp(inp){
  const f=inp.files&&inp.files[0];if(!f)return;
  try{const p=await FN.setAvatar(f);ST.avatar=FN.avatarUrl(p.avatar_path);toast("Profile photo updated");render()}catch(e){fail(e)}
}
async function staffAvRm(){
  try{await FN.removeAvatar();ST.avatar="";toast("Profile photo removed");render()}catch(e){fail(e)}
}
async function saveStaffProfile(){
  const fn=($("#ss_fn").value||"").trim().replace(/\s+/g," "),ph=($("#ss_ph").value||"").trim().replace(/\D/g,"");
  const err=m=>($("#ss_ae").innerHTML=`<div class="msg">${esc(m)}</div>`);
  $("#ss_ae").innerHTML="";
  if(fn.length<2)return err("Enter your full name (at least 2 characters).");
  if(ph&&!/^09\d{9}$/.test(ph))return err("Mobile number must be 11 digits starting with 09.");
  try{
    const p=await FN.saveProfile({full_name:fn,phone:ph||null});
    ST.full_name=p.full_name||fn;ST.phone=p.phone||"";ST.name=ST.full_name||ST.username||ST.email;
    toast("Profile saved");render();
  }catch(e){err((e&&e.message)||"Could not save profile.")}
}
async function saveStaffPw(){
  const a=$("#ss_p1").value,b=$("#ss_p2").value,err=m=>($("#ss_pe").innerHTML=`<div class="msg">${esc(m)}</div>`);
  $("#ss_pe").innerHTML="";
  const rules=typeof PWR_RULES!=="undefined"?PWR_RULES:[["at least 8 characters",p=>p.length>=8],["an uppercase letter",p=>/[A-Z]/.test(p)],["a lowercase letter",p=>/[a-z]/.test(p)],["a number",p=>/\d/.test(p)],["a special character",p=>/[^A-Za-z0-9\s]/.test(p)]];
  const missing=rules.filter(r=>!r[1](a)).map(r=>r[0]);
  if(missing.length)return err("Your password still needs "+missing.join(", ")+".");
  if(a!==b)return err("The two passwords do not match.");
  try{await FN.updatePassword(a);$("#ss_p1").value="";$("#ss_p2").value="";$("#ss_pe").innerHTML='<div class="msg ok">Password updated successfully.</div>';toast("Password updated")}
  catch(e){err((e&&e.message)||"Could not update password.")}
}
const PG={dash,queue:activeQueue,appts,walkins,appr:()=>apprHTML(),pay:()=>pckHTML(),resched:()=>rsqHTML(),cust,bill,set:stSet};

/* ---------- handlers ---------- */
const askDone=id=>{const a=findAppt(id);modal(`<h3>Mark as completed?</h3><p>${a?esc(a.customer_name)+" · "+esc(svcs(a)):""}</p><p class="mute">Do this once the customer's service is finished. The bill is already paid.</p>${MF(`<button class="btn w" onclick="modal()">Not yet</button><button class="btn" onclick="modal();act(()=>FN.completeAppointment('${id}'),'Appointment completed')">Mark as completed</button>`)}`)};
function askNoshow1(id){
  const a=findAppt(id);if(!a)return;
  modal(`<h3>Mark as No-Show? <small class="mute" style="font-size:.78rem;font-weight:500">(Step 1 of 2)</small></h3>
  <p style="margin:.25rem 0 .6rem"><b>${esc(a.customer_name)}</b> · Ref: <b>${esc(a.code)}</b><br><small class="mute">${dtInline(a.start_at)} · ${esc(svcs(a))}</small></p>
  <div class="msg" style="margin:.6rem 0">Marking this booking as <b>No-Show</b> will close the appointment, release the time slot, and forfeit any paid down payment (non-refundable).</div>
  <p class="mute" style="margin:.4rem 0 0">Click continue only if you are sure the customer did not arrive.</p>
  ${MF(`<button class="btn w" onclick="apptInfo('${a.id}')">Back</button><button class="btn" onclick="askNoshow2('${a.id}')">Continue to final confirmation →</button>`)}`);
}
function askNoshow2(id){
  const a=findAppt(id);if(!a)return;
  modal(`<h3>Final Confirmation: Mark as No-Show <small class="mute" style="font-size:.78rem;font-weight:500">(Step 2 of 2)</small></h3>
  <p style="margin:.25rem 0 .6rem"><b>${esc(a.customer_name)}</b> · Ref: <b>${esc(a.code)}</b> (${dtInline(a.start_at)})</p>
  <p class="mute" style="margin:0 0 .7rem">Please double-check that this was not an accidental click. Same-day no-shows can still be reopened if the customer arrives later today.</p>
  <label style="display:flex;align-items:flex-start;gap:.55rem;padding:.7rem .85rem;border:1px solid #e6b8b5;border-radius:10px;background:#fff7f6;cursor:pointer;margin:.4rem 0 .8rem;font-weight:400">
    <input id="s_ns_chk" type="checkbox" style="width:auto;margin:.2rem 0 0;flex:0 0 auto;accent-color:var(--red)" onchange="var b=$('#s_ns_go');if(b)b.disabled=!this.checked">
    <span>I confirm that <b>${esc(a.customer_name)}</b> did not arrive and I want to mark this booking as <b>No-Show</b>.</span>
  </label>
  ${MF(`<button class="btn w" onclick="askNoshow1('${a.id}')">← Back</button><button class="btn" onclick="modal()">Keep appointment</button><button class="btn danger" id="s_ns_go" disabled onclick="confirmNoshow('${a.id}')">Yes, mark as No-Show</button>`)}`);
}
function confirmNoshow(id){
  const chk=$("#s_ns_chk");
  if(!chk||!chk.checked)return toast("Please tick the confirmation box first.");
  modal();setSt(id,"noshow",true);
}
const askSt=(id,s)=>{
  if(s==="noshow")return askNoshow1(id);
  const a=findAppt(id),lbl="Cancel this booking";
  modal(`<h3>${lbl}?</h3><p>${a?esc(a.customer_name)+" · "+esc(a.code)+" · "+esc(svcs(a)):""}</p><p class="mute">The booking will be cancelled, the time slot released, and the customer notified.</p>${a&&depPaidOf(a)>0?`<div class="msg" style="margin:.4rem 0">This booking has a paid down payment of <b>${php(depPaidOf(a))}</b>. Cancelling does not refund it automatically, so settle any refund with the customer.</div>`:""}${MF(`<button class="btn w" onclick="apptInfo('${id}')">Keep booking</button><button class="btn danger" onclick="modal();setSt('${id}','${s}')">${lbl}</button>`)}`);
};
function salonClosedReason(){
  const t=today(),p=parts(Date.now()),nowM=+p.hour*60+ +p.minute,dow=new Date(t+"T00:00:00+08:00").getDay();
  const h=DB.hours||{o:600,c:1110};
  if((DB.off||[]).includes(t))return "Today is marked as a salon day off.";
  if(!(DB.openDays||[1,2,3,4,5,6]).includes(dow))return "The salon is closed today.";
  if(nowM<h.o||nowM>=h.c)return `Salon operating hours are ${srFmtMin(h.o)} – ${srFmtMin(h.c)}.`;
  return "";
}
function setSt(id,s,force){
  const a=findAppt(id);
  if(s==="noshow"&&!force)return askNoshow1(id);
  if(a&&["waiting","service"].includes(s)&&!force){
    const pNow=parts(Date.now()),nowM=+pNow.hour*60+ +pNow.minute;
    const pSt=parts(a.start_at),stM=+pSt.hour*60+ +pSt.minute;
    const isFutureDay=dOf(a.start_at)>today();
    const isEarlyToday=dOf(a.start_at)===today()&&nowM<stM;
    if(isFutureDay||isEarlyToday){
      const schedLbl=`${dLabel(a.start_at)} at ${hm(a.start_at)}`;
      const actLbl=s==="service"?"Start service anyway":"Check in anyway";
      return modal(`<h3>Early check-in warning</h3><p><b>${esc(a.customer_name)}</b>'s appointment is scheduled for <b>${esc(schedLbl)}</b> — it is not its scheduled time yet.</p><p class="mute">Are you sure you want to ${s==="service"?"start this service":"check them in"} now?</p>${MF(`<button class="btn w" onclick="modal()">Cancel</button><button class="btn" onclick="modal();setSt('${id}','${s}',true)">${actLbl}</button>`)}`);
    }
  }
  if(s==="service"&&!force){
    const why=salonClosedReason();
    if(why){
      return modal(`<h3>Outside salon hours</h3><p>${esc(why)}</p><p class="mute">Are you sure you want to start this service now (overtime or testing)?</p>${MF(`<button class="btn w" onclick="modal()">Cancel</button><button class="btn" onclick="modal();setSt('${id}','${s}',true)">Start anyway</button>`)}`);
    }
  }
  act(()=>FN.setStatus(id,s),s==="service"?"Service started":"Updated");
}
const reopenNs=id=>act(()=>FN.reopenNoshow(id),"Reopened from No-show and checked in"),
assign=async(id,t,s)=>{
  const a=findAppt(id);
  const finalTech=a&&a.technician_id?a.technician_id:(t?+t:null);
  const finalStn=a&&a.station_id?a.station_id:(s?+s:null);
  if(a&&((a.technician_id&&t&&+t!==+a.technician_id)||(a.station_id&&s&&+s!==+a.station_id))){
    return toast("Technician and station are locked once assigned.");
  }
  const startOnStation=!!(a&&a.status==="waiting"&&!a.station_id&&finalStn&&finalTech);
  try{
    await FN.assign(id,finalTech,finalStn);
    if(window.FN_SYNC)FN_SYNC.emit("appts",{day:DAY});
    await loadDay();
    if(startOnStation){render();return setSt(id,"service")}
    toast(a&&a.status==="waiting"&&finalStn&&!finalTech?"Station assigned — assign a technician to start service":"Assignment saved");
  }catch(e){fail(e)}
  render();
},
act2=(fn,m)=>act(fn,m);
async function setDay(d){if(!d)return;DAY=d;PG_NO.appts=1;PG_NO.bill=1;APPT_TAB="active";APPT_TAB_USER=false;WALK_TAB="active";WALK_TAB_USER=false;SHOW_ARCH=false;SHOW_ARCH_USER=false;try{await loadDay()}catch(e){fail(e)}render()}
function addW(){const n=$("#wn").value.trim(),s=$("#ws").value;if(n.length<2||!s)return toast("Enter a name and pick a service.");act(()=>FN.addWalkin(n,+s),"Added to the queue")}
async function findC(){DB.q=$("#cq").value.trim();PG_NO.cust=1;try{DB.cust=await FN.customers(DB.q)}catch(e){return fail(e)}render()}
async function viewC(id,name){
  try{
    const r=await FN.customerAppointments(id);
    const doneCnt=r.filter(a=>a.status==="completed").length;
    const rows=r.map(a=>{
      const s=sale(a);
      const paid=(a.payments||[]).filter(p=>p.status==="paid").reduce((t,p)=>t+ +p.amount,0);
      const amt=s&&+s.total>0?php(s.total):paid>0?php(paid):a.est_subtotal?`<span class="mute">est. ${php(a.est_subtotal)}</span>`:"—";
      const rcptBtn=s&&(s.status==="paid"||a.status==="completed")?`<button type="button" class="btn sm w" onclick="rcpt('${s.id}')">Receipt</button>`:"";
      return `<tr>
        <td class="nowrap"><b>${dtInline(a.start_at)}</b><br><small class="mute">${esc(a.code||"")}</small></td>
        <td class="svc-col">${esc(svcs(a))}</td>
        <td class="nowrap">${esc(who(a.technician_id))}</td>
        <td class="nowrap"><b>${amt}</b></td>
        <td class="nowrap">${pill(a.status)}</td>
        <td style="text-align:right;white-space:nowrap">${rcptBtn||"—"}</td>
      </tr>`;
    }).join("");
    modal(`<div class="cust-hist">
      <div class="row" style="justify-content:space-between;align-items:baseline;margin-bottom:.6rem">
        <div><h3 style="margin:0">${esc(name)} · Appointment History</h3><small class="mute">${r.length} record${r.length===1?"":"s"} · ${doneCnt} completed</small></div>
      </div>
      ${r.length?`<div class="tbl" style="max-height:60vh;overflow:auto"><table><tr><th>Date / Time</th><th>Services</th><th>Technician</th><th>Amount</th><th>Status</th><th style="text-align:right">Receipt</th></tr>${rows}</table></div>`:'<p class="mute">No appointments yet.</p>'}
      ${MF('<button class="btn w" onclick="modal()">Close</button>')}
    </div>`);
  }catch(e){fail(e)}
}
let LN=[];
function invSvcOpts(sel){
  return '<option value="">Select service…</option>'+DB.SV.map(s=>`<option value="${s.id}" ${String(s.id)===String(sel)?"selected":""}>${esc(s.n)} (${php(s.p)}${s.px>s.p?"–"+php(s.px):""})</option>`).join("");
}
function lineRow(l,i){
  const sv=DB.SV.find(s=>s.id===+l.service_id),rng=sv&&sv.px>sv.p;
  const priceCol=rng
    ?`<input type="number" min="${sv.p}" max="${sv.px}" placeholder="${sv.p}–${sv.px}" value="${esc(l.unit_price||sv.p)}" aria-label="Service price" oninput="LN[${i}].unit_price=this.value;invSumDraw()">`
    :`<div class="inv-price">${sv?php(sv.p):"—"}</div>`;
  if(l.locked){
    const svcLbl=sv?esc(sv.n):esc(l.name||"Booked service");
    const techCol=l.technician_id
      ?`<div class="mute" style="font-size:.84rem;padding:.45rem .6rem;background:var(--card);border:1px solid var(--line);border-radius:10px">${esc(who(+l.technician_id))}</div>`
      :`<select aria-label="Technician" onchange="LN[${i}].technician_id=this.value">${opts(DB.TE,l.technician_id,"Technician…")}</select>`;
    return `<div class="inv-line">
      <div style="padding:.45rem .6rem;background:var(--card);border:1px solid var(--line);border-radius:10px;font-size:.86rem"><b>${svcLbl}</b> <small class="mute">· booked</small></div>
      ${techCol}
      ${priceCol}
      <span style="text-align:center;color:var(--mute);font-size:.75rem" title="Booked service cannot be removed">Locked</span>
    </div>`;
  }
  return `<div class="inv-line">
    <select aria-label="Service" onchange="LN[${i}].service_id=this.value;LN[${i}].unit_price='';invDraw()">${invSvcOpts(l.service_id)}</select>
    <select aria-label="Technician" onchange="LN[${i}].technician_id=this.value">${opts(DB.TE,l.technician_id,"Technician…")}</select>
    ${priceCol}
    <button type="button" class="inv-rm" ${LN.length<=1?"disabled":""} onclick="LN.splice(${i},1);invDraw()" aria-label="Remove line" title="Remove service">${ic("x")}</button>
  </div>`;
}
let INV=null,DISC={type:"none"};
function invSumDraw(){
  const box=$("#invs");if(!box)return;
  const sub=LN.reduce((sum,l)=>{
    const sv=DB.SV.find(s=>s.id===+l.service_id);if(!sv)return sum;
    const u=sv.px>sv.p&&+l.unit_price>0?+l.unit_price:+sv.p;
    return sum+u;
  },0);
  let discAmt=0,discLbl="";
  if(DISC.type==="loyalty5"){discAmt=Math.round(sub*5)/100;discLbl="Loyalty Card (5% · 5th visit)";}
  else if(DISC.type==="loyalty10"){discAmt=Math.round(sub*10)/100;discLbl="Loyalty Card (10% · 10th visit)";}
  const est=Math.max(0,sub-discAmt),paidOnline=INV&&INV.dep?INV.dep:0,overDisc=discAmt>0&&est<paidOnline;
  const dep=Math.min(paidOnline,est),due=Math.max(0,est-dep);
  const isFullyPaidOnline=due<=0&&paidOnline>0&&est>0;
  const payBox=$("#inv_paybox");if(payBox)payBox.style.display=due>0&&!(INV&&INV.ticket)?"block":"none";
  const saveOnlyBtn=$("#inv_saveonly");if(saveOnlyBtn)saveOnlyBtn.style.display=due>0?"":"none";
  const payBtn=$("#inv_paybtn");if(payBtn)payBtn.textContent=due>0?"Pay & Show Receipt":"Complete & Show Receipt";
  const isCash=!INV||INV.method==="cash";
  const gWrap=$("#inv_gwrap");if(gWrap)gWrap.style.display="block";
  const gLbl=$("#inv_glbl");if(gLbl)gLbl.textContent=isCash?"Customer money given (₱)":"GCash payment amount (₱)";
  const gInp=$("#inv_given");
  if(gInp){
    if(!isCash){
      gInp.readOnly=true;
      gInp.value=due>0?String(due):"0";
    }else{
      gInp.readOnly=false;
      gInp.value=INV?INV.given:"";
    }
  }
  const rWrap=$("#inv_rwrap");if(rWrap)rWrap.style.display=due>0&&!isCash?"block":"none";
  const hasGiven=due>0&&isCash&&INV&&INV.given!=="",given=hasGiven?Math.max(0,+INV.given||0):0,diff=given-due;
  const chgHtml=due<=0
    ?`<div class="inv-sum-row" style="color:var(--deep);font-weight:600"><span>Payment status</span><span>✓ Fully Paid</span></div>`
    :!isCash
      ?`<div class="inv-sum-row" style="color:var(--deep)"><span>Exact payment via ${payLbl(INV.method)}</span><b>${php(due)}</b></div>`
      :hasGiven
        ?(diff>=0
          ?`<div class="inv-sum-row"><span>Money given by customer</span><span>${php(given)}</span></div><div class="inv-sum-row" style="color:var(--deep);font-weight:600"><span>Change (${php(given)} − ${php(due)})</span><b>${php(diff)}</b></div>`
          :`<div class="msg" style="margin:.45rem 0 0">Money given (${php(given)}) is short by <b>${php(Math.abs(diff))}</b>.</div>`)
        :"";
  box.innerHTML=`<div class="inv-sum">
    <div class="inv-sum-row"><span>Services subtotal</span><span>${php(sub)}</span></div>
    ${discAmt>0?`<div class="inv-sum-row"><span>Discount (${esc(discLbl)})</span><span style="color:var(--red)">−${php(discAmt)}</span></div>`:""}
    <div class="inv-sum-row"${paidOnline>0?' style="font-weight:600;color:var(--ink)"':""}><span>Service total</span><span>${php(est)}</span></div>
    ${paidOnline>0?`<div class="inv-sum-row" style="color:var(--deep)"><span>${isFullyPaidOnline?"Less: Full payment already paid":"Less: Down payment already paid"}</span><b>−${php(dep)}</b></div>`:""}
    <div class="inv-sum-row tot"><span>${paidOnline>0?"Remaining balance to pay":"Total to pay"}</span><b>${php(due)}</b></div>
    ${overDisc?`<div class="msg" style="margin:.45rem 0 0">Loyalty discount cannot reduce the total below the <b>${php(paidOnline)}</b> already paid online (no-refund policy).</div>`:""}
    ${chgHtml}
  </div>`;
}
function invDraw(){
  $("#invl").innerHTML=LN.map(lineRow).join("")||'<p class="mute" style="margin:0">No services added yet.</p>';
  invSumDraw();
}
function discDraw(){
  const w=$("#invd");if(!w)return;
  const t=DISC.type;
  if(t==="loyalty5"||t==="loyalty10"){
    const pct=t==="loyalty10"?10:5;
    w.innerHTML=`<small class="mute" style="display:block;margin-top:.35rem">Applies <b>${pct}% Loyalty Card discount</b> (${pct===10?"10th":"5th"} visit) and records it directly on the receipt.</small>`;
  }else w.innerHTML="";
  invSumDraw();
}
function applyLoyalty(pct){
  DISC.type=pct===10?"loyalty10":"loyalty5";
  const el=$("#d_tp");if(el)el.value=DISC.type;
  discDraw();
}
let INV_QT=null;
function invLoadLoy(custId,phone=""){
  const box=$("#invloy"),o5=$("#d_opt5"),o10=$("#d_opt10");
  if(!INV)return;
  INV.loyReward=0;
  if(o5)o5.disabled=true;
  if(o10)o10.disabled=true;
  const cleanPhone=String(phone||"").replace(/\D/g,"");
  if((!custId&&!/^09\d{9}$/.test(cleanPhone))||!FN.customerLoyaltyStatus){if(box)box.innerHTML="";return}
  if(box)box.innerHTML='<small class="mute" style="display:block;margin-bottom:.4rem">Checking Loyalty Card eligibility…</small>';
  (FN.raw||FN).customerLoyaltyStatus(custId||null,cleanPhone).then(loy=>{
    if(!INV||(custId&&INV.custId!==custId))return;
    const b=$("#invloy");if(!b||!loy)return;
    INV.loyReward=loy.reward_percent||0;
    const x5=$("#d_opt5"),x10=$("#d_opt10");
    if(x5)x5.disabled=INV.loyReward!==5;
    if(x10)x10.disabled=INV.loyReward!==10;
    if(loy.reward_percent){
      const subNow=LN.reduce((sum,l)=>{const s=DB.SV.find(x=>x.id==l.service_id);return sum+(l.unit_price!==""&&+l.unit_price>=0?+l.unit_price:(s?+s.p:0));},0);
      const afterDisc=subNow-Math.round(subNow*loy.reward_percent)/100;
      const canAuto=!(INV.dep>0&&subNow>0&&afterDisc<INV.dep);
      if(canAuto){
        b.innerHTML=`<div class="msg ok" style="margin:.4rem 0;display:flex;justify-content:space-between;align-items:center;gap:.5rem"><span>★ <b>Loyalty Reward Auto-Applied!</b> ${loy.carried?`${loy.reward_percent}% OFF kept from visit #${loy.carried_from_visit}`:`Visit #${loy.next_visit_no} (${loy.reward_percent}% OFF)`}</span><button type="button" class="btn sm" onclick="applyLoyalty(${loy.reward_percent})">Apply ${loy.reward_percent}%</button></div>`;
        if(DISC.type==="none")applyLoyalty(loy.reward_percent);
      }else{
        b.innerHTML=`<small class="mute" style="display:block;margin-bottom:.4rem">★ Loyalty Reward (${loy.reward_percent}% OFF) can't be taken off today because this visit was already paid in full in advance. It stays on the customer's Loyalty Card for their next visit. To use it today instead, add another service.</small>`;
      }
    }else{
      b.innerHTML=`<small class="mute" style="display:block;margin-bottom:.4rem">Loyalty Card: ${loy.cycle_stamps}/10 stamps (${loy.completed_visits} completed visit${loy.completed_visits===1?"":"s"} — 5% unlocks on 5th, 10% on 10th)</small>`;
    }
  }).catch(()=>{});
}
function invFindCust(q){
  clearTimeout(INV_QT);
  const res=$("#iw_res");if(!res)return;
  const s=(q||"").trim();
  if(s.length<2){res.innerHTML="";return}
  INV_QT=setTimeout(async()=>{
    try{
      const L=await (FN.raw||FN).customers(s);
      const box=$("#iw_res");if(!box||!INV)return;
      if(!L||!L.length){box.innerHTML='<small class="mute">No matching customer account found — type a guest name below.</small>';return}
      box.innerHTML=`<div class="pb-found">${L.slice(0,5).map(c=>{
        const nm=c.full_name||c.username||c.email||"Customer";
        return `<button type="button" class="pb-cust" onclick="invPickCust('${c.id}','${esc(nm).replace(/'/g,"&#39;")}')"><b>${esc(nm)}</b> <small class="mute">${esc(c.phone||c.email||"")}</small></button>`;
      }).join("")}</div>`;
    }catch(e){}
  },220);
}
function invPickCust(id,name){
  if(!INV)return;
  INV.custId=id;
  const iw=$("#iw"),iq=$("#iw_q"),res=$("#iw_res"),pillBox=$("#iw_link");
  if(iw)iw.value=name;
  if(iq)iq.value="";
  if(res)res.innerHTML="";
  if(pillBox)pillBox.innerHTML=`<div class="msg ok" style="margin:.35rem 0;display:flex;justify-content:space-between;align-items:center;gap:.5rem"><span>Linked account: <b>${esc(name)}</b> (earns Loyalty stamp)</span><button type="button" class="btn w sm" onclick="invClearCust()">Unlink</button></div>`;
  invLoadLoy(id);
}
function invClearCust(){
  if(!INV)return;
  INV.custId=null;DISC.type="none";
  const sel=$("#d_tp"),pillBox=$("#iw_link");
  if(sel)sel.value="none";
  if(pillBox)pillBox.innerHTML="";
  invLoadLoy(null);discDraw();
}
// ticket=true when opened from Active Queue: services and add-ons only; payment is taken in Appointments.
function invoice(id,ticket){
  const a=id&&findAppt(id),s=a&&sale(a);
  const depPaid=s&&+s.deposit_applied>0?+s.deposit_applied:(a?depPaidOf(a):0);
  INV={id:id||null,ticket:!!(ticket&&id),dep:depPaid,method:"cash",given:"",gcashRef:"",loyReward:0,autoDone:true,custId:a?(a.customer_id||null):null,phone:a?(a.customer_phone||""):""};
  // A saved bill/ticket is reopened with all its lines (booked services locked, added ones editable), so saving again keeps the add-ons.
  const left=a?(a.appointment_items||[]).map(i=>String(i.service_id)):[];
  LN=a&&s&&(s.sale_items||[]).length
    ?s.sale_items.map(l=>{const k=left.indexOf(String(l.service_id));if(k>=0)left.splice(k,1);return {service_id:l.service_id,name:l.name,technician_id:l.technician_id||a.technician_id||"",unit_price:String(+l.unit_price),locked:k>=0};})
    :a?(a.appointment_items||[]).map(i=>({service_id:i.service_id,name:i.name,technician_id:a.technician_id||"",unit_price:"",locked:true})):[{service_id:"",technician_id:"",unit_price:"",locked:false}];
  const initType=s&&s.discount_type==="loyalty"?(/10%/.test(s.discount_reason||"")?"loyalty10":"loyalty5"):"none";
  DISC={type:initType};
  modal(`<div class="inv-pos">
    <div class="inv-head"><h3>${a?(INV.ticket?"Ticket · ":"Invoice · ")+esc(a.customer_name):"Direct Counter Sale (POS)"}</h3><small class="mute">${a?(INV.ticket?"Add services or add-ons for this visit. Payment is taken in Appointments.":"Review services, enter the customer's payment, and generate the receipt."):"Skip the schedule — record services, optionally link a Loyalty member, enter money given, and print a Fairytale Nails receipt right away."}</small></div>
    <div id="invloy"></div>
    ${a?"":'<label for="iw_q">Link registered customer <small class="mute">(optional — for Loyalty Card stamps &amp; 5%/10% discount)</small></label><input id="iw_q" type="search" placeholder="Search name, phone or email…" oninput="invFindCust(this.value)"><div id="iw_res"></div><div id="iw_link"></div><label for="iw">Customer name</label><input id="iw" placeholder="e.g. Maria Santos">'}
    <div class="inv-sec">
      <div class="inv-sec-h"><b>Services &amp; Technicians</b><button type="button" class="btn w sm" onclick="LN.push({service_id:\'\',technician_id:\'\',unit_price:\'\',locked:false});invDraw()">${a?"+ Add extra / add-on":"+ Add service"}</button></div>
      <div id="invl"></div>
    </div>
    <label for="d_tp">Loyalty Card discount</label>
    <select id="d_tp" onchange="DISC.type=this.value;discDraw()">
      <option value="none" ${DISC.type==="none"?"selected":""}>No discount</option>
      <option id="d_opt5" value="loyalty5" ${DISC.type==="loyalty5"?"selected":""} ${DISC.type==="loyalty5"?"":"disabled"}>Loyalty Card — 5% off (5th visit)</option>
      <option id="d_opt10" value="loyalty10" ${DISC.type==="loyalty10"?"selected":""} ${DISC.type==="loyalty10"?"":"disabled"}>Loyalty Card — 10% off (10th visit)</option>
    </select>
    <div id="invd">${a&&(a.customer_id||a.customer_phone)?'<small class="mute" style="display:block;margin-top:.3rem">Checking Loyalty Card eligibility…</small>':'<small class="mute" style="display:block;margin-top:.3rem">Loyalty discounts (5% on 5th visit, 10% on 10th visit) are tracked by account or mobile number.</small>'}</div>
    <div id="inv_paybox"${INV.ticket?' style="display:none"':""}>
      <div class="pb-two" style="margin-top:.4rem">
        <div><label for="inv_pm">Payment method</label><select id="inv_pm" onchange="INV.method=this.value;invSumDraw()"><option value="cash">Cash</option><option value="gcash_counter">GCash (at counter)</option></select></div>
        <div id="inv_gwrap"><label id="inv_glbl" for="inv_given">Customer money given (₱)</label><input id="inv_given" type="number" min="0" step="0.01" placeholder="e.g. 1000" value="${esc(INV.given)}" oninput="if(INV&&INV.method==='cash'){INV.given=this.value;invSumDraw()}"></div>
      </div>
      <div id="inv_rwrap" style="display:none;margin-top:.4rem"><label for="inv_ref">GCash Reference No. (13 digits)</label><input id="inv_ref" inputmode="numeric" maxlength="13" placeholder="13-digit GCash reference number" value="${esc(INV.gcashRef)}" oninput="this.value=this.value.replace(/\\D/g,'').slice(0,13);INV.gcashRef=this.value"></div>
    </div>
    ${a&&!INV.ticket?'<label style="display:flex;align-items:center;gap:.5rem;margin:.6rem 0 0;cursor:pointer;font-weight:400;font-size:.84rem"><input type="checkbox" checked style="width:auto;margin:0;accent-color:var(--deep)" onchange="if(INV)INV.autoDone=this.checked"><span>Mark appointment as <b>Completed</b> once fully paid (awards Loyalty stamp)</span></label>':""}
    <div id="invs"></div>
    ${MF(INV.ticket?`<button class="btn w" onclick="modal()">Cancel</button><button class="btn" id="inv_saveonly" onclick="saveInv(false)">Save ticket</button>`:`<button class="btn w" onclick="modal()">Cancel</button>${a?'<button class="btn w" id="inv_saveonly" onclick="saveInv(false)">Save bill only</button>':""}<button class="btn" id="inv_paybtn" onclick="saveInv(true)">Pay &amp; Show Receipt</button>`)}
  </div>`);
  invDraw();discDraw();
  if(a&&(a.customer_id||a.customer_phone))invLoadLoy(a.customer_id,a.customer_phone);
}
async function saveInv(payNow=true){
  const lines=LN.filter(l=>l.service_id).map(l=>{
    const sv=DB.SV.find(x=>x.id==l.service_id);
    const unit=l.unit_price!==""&&+l.unit_price>=0?+l.unit_price:(sv?+sv.p:0);
    return {service_id:+l.service_id,name:l.name||(sv?sv.n:"Service"),technician_id:l.technician_id?+l.technician_id:null,unit_price:unit};
  });
  if(!lines.length)return toast(ERR.NO_LINES);
  if(lines.some(l=>!l.technician_id))return toast(ERR.TECHNICIAN_REQUIRED);
  // The price must stay inside the service's range (the database refuses it otherwise).
  for(const l of lines){
    const sv=DB.SV.find(x=>x.id==l.service_id);if(!sv)continue;
    const lo=+sv.p,hi=Math.max(+sv.p,+(sv.px||sv.p));
    if(l.unit_price<lo||l.unit_price>hi)return toast(lo===hi?`The price for ${sv.n} must be ${php(lo)}.`:`The price for ${sv.n} must be between ${php(lo)} and ${php(hi)}.`);
  }
  const isDirectPos=!INV.id,shouldAutoDone=isDirectPos||!!INV.autoDone;
  const m=INV.method||"cash",hasGiven=m==="cash"&&INV.given!=="",givenVal=hasGiven?+INV.given:0;
  const gcashRef=m==="gcash_counter"?String(INV.gcashRef||"").replace(/\D/g,""):"";
  const subEst=lines.reduce((sum,l)=>sum+(+l.unit_price||0),0);
  const discPct=DISC.type==="loyalty10"?10:DISC.type==="loyalty5"?5:0;
  const estDue=Math.max(0,subEst-Math.round(subEst*discPct)/100-(INV&&INV.dep?INV.dep:0));
  if(payNow&&estDue>0&&m==="gcash_counter"&&!/^\d{13}$/.test(gcashRef))return toast("Enter the 13-digit numeric GCash Reference No.");
  const disc=DISC.type==="none"?null
    :DISC.type==="loyalty5"?{type:"loyalty",value:5,reason:"Loyalty Card (5th visit - 5%)"}
    :DISC.type==="loyalty10"?{type:"loyalty",value:10,reason:"Loyalty Card (10th visit - 10%)"}:null;
  try{
    const r=await FN.createInvoice(INV.id,INV.id?null:($("#iw")||{}).value,lines,disc,isDirectPos?INV.custId:null);
    let doneErr=null;
    if(payNow&&r&&r.status==="open"&&+r.balance_due>0){
      const due=+r.balance_due;
      if(hasGiven&&givenVal<due){
        await refresh();
        toast("Bill saved, but cash given is less than "+php(due)+". Enter full payment below.");
        return payM(r.id,due,r.appointment_id||INV.id);
      }
      FN.newPaymentAttempt();
      await FN.recordCounterPayment(r.id,due,m,gcashRef);
      FN.newPaymentAttempt();
      const tend=m==="cash"?(hasGiven?givenVal:due):0,chg=m==="cash"?Math.max(0,tend-due):0;
      if(m==="cash"&&FN.recordSaleCashTender)await (FN.raw||FN).recordSaleCashTender(r.id,tend,chg);
      if(shouldAutoDone&&r.appointment_id)await (FN.raw||FN).completeAppointment(r.appointment_id).catch(e=>{doneErr=e});
      if(window.FN_SYNC)FN_SYNC.emit("sales",{day:DAY,sid:r.id});
      await refresh();
      const doneOk=shouldAutoDone&&!doneErr;
      toast((chg>0?`Paid${doneOk?" & completed":""} · Change: ${php(chg)}`:doneOk?"Paid & appointment completed":"Payment recorded")+(doneErr?"."+doneNote(doneErr):""),doneErr?"err":undefined);
      return await rcpt(r.id,{method:m,paid:due,tendered:tend,change:chg,refNo:gcashRef});
    }
    if(payNow&&shouldAutoDone&&r&&r.status==="paid"&&r.appointment_id){
      await (FN.raw||FN).completeAppointment(r.appointment_id).catch(e=>{doneErr=e});
    }
    if(window.FN_SYNC)FN_SYNC.emit("sales",{day:DAY,sid:r&&r.id});
    await refresh();
    if(r&&r.status==="paid"){
      toast(doneErr?"Bill fully paid."+doneNote(doneErr):payNow&&shouldAutoDone?"Bill settled & appointment completed":"Bill fully paid.",doneErr?"err":undefined);
      return await rcpt(r.id);
    }
    if(INV&&INV.ticket)return ticketSaved(INV.id);
    modal();
    toast("Bill saved");
  }catch(e){fail(e)}
}
// After Save ticket: offer to go straight to the bill in Appointments, or stay in the queue.
function ticketSaved(id){
  const a=findAppt(id),s=a&&sale(a),items=(s&&s.sale_items)||[];
  const rows=items.map(l=>`<div class="row" style="justify-content:space-between;padding:.15rem 0"><span>${esc(l.name)}</span><b>${php(+l.unit_price*(l.quantity||1))}</b></div>`).join("");
  modal(`<h3>Ticket saved</h3><p class="mute" style="margin-top:0">${a?esc(a.customer_name)+" · "+esc(a.code):""}</p>${rows?`<div class="card" style="margin:0 0 .6rem;padding:.6rem .85rem">${rows}${s&&s.status==="open"?`<div class="row" style="justify-content:space-between;border-top:1px solid var(--line);margin-top:.3rem;padding-top:.35rem"><span>Balance to pay</span><b>${php(s.balance_due)}</b></div>`:""}</div>`:""}<p class="mute">When the service is done, proceed to the bill in Appointments to take payment.</p>${MF(`<button class="btn w" onclick="modal()">Back to queue</button><button class="btn" onclick="toBill('${id}')">Proceed to bill →</button>`)}`);
}
// Opens Appointments with this visit's bill ready for payment.
function toBill(id){
  modal();go("appts");
  const a=findAppt(id),s=a&&sale(a);
  if(!a)return toast("This appointment could not be found. Refresh and try again.");
  if(s&&s.status==="paid")return toast("This bill is already paid.");
  setTimeout(()=>invoice(id),0);
}
function payCalc(){
  const m=$("#pm")&&$("#pm").value,w=$("#pt_wrap"),rw=$("#pr_wrap"),chg=$("#p_chg");
  if(!w||!chg)return;
  const isCash=m==="cash";
  w.style.display=isCash?"block":"none";
  if(rw)rw.style.display=isCash?"none":"block";
  if(!isCash){chg.innerHTML="";return}
  const amt=Math.max(0,+$("#pa").value||0),tend=Math.max(0,+$("#pt").value||0),diff=tend-amt;
  if(!$("#pt").value){chg.innerHTML='<small class="mute">Enter cash received from customer to calculate change.</small>';return}
  chg.innerHTML=diff>=0
    ?`<div class="inv-sum" style="margin:.6rem 0 0;padding:.6rem .85rem"><div class="inv-sum-row tot" style="margin:0;padding:0;border:0"><span>Change due</span><b>${php(diff)}</b></div></div>`
    :`<div class="msg" style="margin:.6rem 0 0">Cash tendered is short by <b>${php(Math.abs(diff))}</b>.</div>`;
}
function payM(sid,bal,apptId){
  FN.newPaymentAttempt();
  // Summary of what is being paid, shown before the payment is recorded.
  const ps=(DB.sales||[]).find(x=>x.id===sid),pa=apptId?findAppt(apptId):null,dep=ps&&+ps.deposit_applied>0?+ps.deposit_applied:0;
  const sr=(l,v,st)=>`<div class="row" style="justify-content:space-between;padding:.2rem 0${st?";"+st:""}"><span>${l}</span><b>${v}</b></div>`;
  const summary=`<div class="card" style="margin:0 0 .7rem;padding:.7rem .9rem">${ps&&(ps.sale_items||[]).length?`<div style="margin-bottom:.3rem">${pa?`<small class="mute">${esc(pa.customer_name||"")} · ${esc(pa.code||"")}</small><br>`:""}<b>${esc(ps.sale_items.map(i=>i.name).join(", "))}</b></div>`:""}${ps&&+ps.total>0?sr("Bill total",php(ps.total)):""}${dep?sr("Less: down payment paid online","− "+php(dep),"color:var(--deep)"):""}${sr("Balance due",php(bal),"border-top:1px solid var(--line);margin-top:.2rem;padding-top:.35rem")}</div>`;
  modal(`<h3>Take payment</h3>${summary}
  <label for="pm">Payment method</label>
  <select id="pm" onchange="payCalc()"><option value="cash">Cash</option><option value="gcash_counter">GCash (at counter)</option></select>
  <label for="pa">Amount to apply (balance ${php(bal)})</label>
  <input id="pa" type="number" min="1" step="0.01" value="${bal}" oninput="payCalc()">
  <div id="pt_wrap"><label for="pt">Cash tendered (₱)</label><input id="pt" type="number" min="0" step="0.01" value="${bal}" placeholder="e.g. 1000" oninput="payCalc()"><div id="p_chg"></div></div>
  <div id="pr_wrap" style="display:none"><label for="pr">GCash Reference No. (13 digits)</label><input id="pr" inputmode="numeric" maxlength="13" placeholder="13-digit GCash reference number" oninput="this.value=this.value.replace(/\\D/g,'').slice(0,13)"></div>
  ${apptId?'<label style="display:flex;align-items:center;gap:.5rem;margin:.6rem 0 0;cursor:pointer;font-weight:400;font-size:.84rem"><input id="p_done" type="checkbox" checked style="width:auto;margin:0;accent-color:var(--deep)"><span>Mark appointment as <b>Completed</b> once balance is settled</span></label>':""}
  ${MF(`<button class="btn w" onclick="modal()">Cancel</button><button class="btn" onclick="savePay('${sid}',${bal},'${apptId||""}')">Record payment</button>`)}`);
  payCalc();
}
async function savePay(sid,bal,apptId){
  const amt=+$("#pa").value,m=$("#pm").value,tend=$("#pt")&&$("#pt").value!==""?+$("#pt").value:0;
  const gcashRef=m==="gcash_counter"?String(($("#pr")||{}).value||"").replace(/\D/g,""):"";
  const doDone=!!(apptId&&$("#p_done")&&$("#p_done").checked&&amt>=+bal);
  if(!(amt>0))return toast("Enter an amount.");
  if(m==="cash"&&$("#pt")&&$("#pt").value!==""&&tend<amt)return toast("Cash tendered is less than the amount to apply.");
  if(m==="gcash_counter"&&!/^\d{13}$/.test(gcashRef))return toast("Enter the 13-digit numeric GCash Reference No.");
  try{
    const cashIn=m==="cash"?(tend||amt):0,chg=m==="cash"&&cashIn>amt?cashIn-amt:0;
    await FN.recordCounterPayment(sid,amt,m,gcashRef);FN.newPaymentAttempt();
    if(m==="cash"&&FN.recordSaleCashTender)await (FN.raw||FN).recordSaleCashTender(sid,cashIn,chg);
    let doneErr=null;
    if(doDone)await (FN.raw||FN).completeAppointment(apptId).catch(e=>{doneErr=e});
    if(window.FN_SYNC)FN_SYNC.emit("sales",{day:DAY,sid});
    const doneOk=doDone&&!doneErr;
    toast((chg>0?`Payment recorded${doneOk?" & completed":""} · Change: ${php(chg)}`:doneOk?"Payment recorded & completed":"Payment recorded")+(doneErr?"."+doneNote(doneErr):""),doneErr?"err":undefined);
    await refresh();
    await rcpt(sid,{method:m,paid:amt,tendered:cashIn,change:chg,refNo:gcashRef});
  }catch(e){fail(e)}
}
const voidM=sid=>modal(`<h3>Void this invoice?</h3><p class="mute">Only unpaid invoices can be voided.</p><label>Reason</label><input id="vr" placeholder="Reason">${MF(`<button class="btn w" onclick="modal()">Keep</button><button class="btn" onclick="doVoid('${sid}')">Void invoice</button>`)}`);
async function doVoid(sid){const r=$("#vr").value.trim();if(r.length<3)return toast("Please give a reason.");try{await FN.voidOpenSale(sid,r);if(window.FN_SYNC)FN_SYNC.emit("sales",{day:DAY,sid});modal();toast("Invoice voided");await refresh()}catch(e){fail(e)}}

/* ---------- appointment details (notes, contact, nail reference photos, history) ---------- */
async function apptInfo(id){
  const a=findAppt(id);if(!a)return;
  const refs=a.appointment_references||[];
  const [hist,urls]=await Promise.all([
    (FN.raw||FN).appointmentHistory(id).catch(()=>[]),
    Promise.all(refs.map(r=>(FN.raw||FN).referenceUrl(r.storage_path).catch(()=>"")))
  ]);
  const paid=(a.payments||[]).filter(p=>p.status==="paid"),paidSum=paid.reduce((t,p)=>t+ +p.amount,0);
  const when=iso=>new Date(iso).toLocaleString("en-PH",{timeZone:"Asia/Manila",month:"short",day:"numeric",hour:"numeric",minute:"2-digit"});
  const row=(k,v)=>v?`<dt>${k}</dt><dd>${v}</dd>`:"";
  const photos=urls.filter(Boolean).map(u=>`<a href="${esc(u)}" target="_blank" rel="noopener"><img src="${esc(u)}" alt="Nail design reference" style="display:block;width:100%;max-height:360px;object-fit:contain;border:1px solid var(--line);border-radius:10px;background:#fff;margin-top:.4rem"></a>`).join("");
  const canMove=["confirmed","waiting"].includes(a.status);
  modal(`<h3>Booking ${esc(a.code)}</h3><p style="margin-top:0">${pill(a.status)}</p>
  <dl class="sumlist">${row("Customer","<b>"+esc(a.customer_name)+"</b>")}${row("Phone",esc(a.customer_phone||""))}${row("Email",esc(a.customer_email||""))}${row("Schedule",dLabel(a.start_at)+" · "+hm(a.start_at)+" to "+hm(a.end_at))}${row("Services",esc(svcs(a)))}${row("Technician",esc(who(a.technician_id)))}${row("Estimated total",a.est_subtotal?php(a.est_subtotal):"")}${row("Paid so far",paidSum?php(paidSum)+" ("+paid.map(p=>esc(p.method||p.kind)).join(", ")+")":"None yet")}</dl>
  ${a.notes&&a.notes.trim()?`<div class="card" style="margin:.8rem 0;background:var(--bg)"><small class="mute">Customer notes</small><p style="margin:.25rem 0 0">${esc(a.notes)}</p></div>`:""}
  ${photos?`<h4 style="margin:.9rem 0 .2rem">Nail design reference</h4>${photos}<small class="mute">Tap the photo to open full size.</small>`:""}
  ${hist.length?`<h4 style="margin:.9rem 0 .3rem">History</h4>${hist.map(h=>`<div style="border-top:1px solid var(--line);padding:.35rem 0"><small class="mute">${when(h.created_at)}${h.actor?" · "+esc(h.actor):""}</small><br>${esc(h.action)}</div>`).join("")}`:""}
  ${MF(`${canMove?`<button class="btn w" onclick="staffReschedM('${a.id}')">Reschedule</button>`:""}${a.status==="noshow"&&dOf(a.start_at)===today()?`<button class="btn w" onclick="modal();reopenNs('${a.id}')">Reopen &amp; Check in</button>`:""}${a.status==="confirmed"?`<button class="btn w" onclick="askSt('${a.id}','noshow')">No-show</button>`:""}${canMove?`<button class="btn w" onclick="askSt('${a.id}','cancelled')">Cancel booking</button>`:""}<button class="btn" onclick="modal()">Close</button>`)}`);
}

/* ---------- staff-initiated reschedule (keeps paid deposit intact) ---------- */
let SR=null;
function srFmtMin(m){const h=Math.floor(m/60),mi=m%60;return ((h%12)||12)+":"+pad(mi)+" "+(h>=12?"PM":"AM")}
function staffReschedM(id){
  const a=findAppt(id);if(!a)return;
  const dur=Math.max(15,Math.round((new Date(a.end_at)-new Date(a.start_at))/6e4));
  SR={id:a.id,code:a.code,name:a.customer_name,dur,date:dOf(a.start_at)>=today()?dOf(a.start_at):today(),tech:a.technician_id||0,slots:[],slot:null,busy:false};
  modal(`<h3>Reschedule ${esc(a.code)}</h3><p class="mute" style="margin-top:0">${esc(a.customer_name)} · ${esc(svcs(a))} (${dur} min). Any paid deposit stays linked to this booking.</p>
  <label for="sr_d">New date</label><input id="sr_d" type="date" min="${today()}" value="${SR.date}" onchange="SR.date=this.value;SR.slot=null;srLoadSlots()">
  <label for="sr_t">Technician</label><select id="sr_t" onchange="SR.tech=+this.value;SR.slot=null;srLoadSlots()"><option value="0">Any available technician</option>${DB.TE.map(t=>`<option value="${t.id}" ${SR.tech===t.id?"selected":""}>${esc(t.n)}</option>`).join("")}</select>
  <label for="sr_s">Available time</label><div id="sr_sw"><small class="mute">Loading available times…</small></div>
  <label for="sr_r">Note for customer (optional)</label><input id="sr_r" maxlength="200" placeholder="e.g. Requested via phone call">
  ${MF('<button class="btn w" onclick="modal()">Cancel</button><button class="btn" id="sr_go" onclick="srSave()">Move booking</button>')}`);
  srLoadSlots();
}
async function srLoadSlots(){
  const w=$("#sr_sw");if(!SR||!w)return;
  w.innerHTML='<small class="mute">Checking available times…</small>';
  try{
    const list=await (FN.raw||FN).slotsFor(SR.date,SR.dur,SR.tech);
    SR.slots=list||[];
    if(!SR.slots.length){w.innerHTML='<div class="msg">No open slots on this date for that technician. Try another date or technician.</div>';SR.slot=null;return}
    SR.slot=SR.slots[0];
    w.innerHTML=`<select id="sr_s" onchange="SR.slot=+this.value">${SR.slots.map(m=>`<option value="${m}">${srFmtMin(m)}</option>`).join("")}</select>`;
  }catch(e){w.innerHTML=`<div class="msg">${esc((e&&e.message)||"Could not load times.")}</div>`}
}
async function srSave(){
  if(!SR||SR.slot==null)return toast("Pick an available time first.");
  const r=($("#sr_r")&&$("#sr_r").value||"").trim();
  try{
    await FN.rescheduleAppointment(SR.id,SR.date,SR.slot,SR.tech,r);
    if(window.FN_SYNC)FN_SYNC.emit("appts",{day:SR.date});
    const d=SR.date;SR=null;modal();toast("Booking rescheduled");
    if(d!==DAY)await setDay(d);else await refresh();
  }catch(e){fail(e)}
}
async function rcpt(sid,payInfo){
  try{
    const s=await FN.receipt(sid),disc=+s.discount_amount>0;
    const items=s.sale_items||[],blankCount=Math.max(0,5-items.length);
    const custName=s.customer_name||(s.appointments&&s.appointments.customer_name)||"Walk-in Guest";
    const refNo=s.receipt_no||(s.appointments&&s.appointments.code)||"Walk-in";
    const rawPays=[...(s.payments||[]),...((s.appointments&&s.appointments.payments)||[])];
    const seenPay=new Set(),paidRows=rawPays.filter(p=>p.status==="paid"&&(!p.id||(!seenPay.has(p.id)&&seenPay.add(p.id))));
    const paidTot=paidRows.reduce((t,p)=>t+ +p.amount,0)||(payInfo?+payInfo.paid:(s.status==="paid"?Math.max(0,(+s.total||0)-(+s.balance_due||0)):0));
    const methods=[...new Set(paidRows.map(p=>payLbl(p.method)))].join(", ")||(payInfo?payLbl(payInfo.method):(s.status==="paid"?"Paid":"—"));
    const whenTxt=dtInline(s.paid_at||s.created_at||Date.now());
    const tulips='<svg class="rcp-tulips" width="46" height="44" viewBox="0 0 48 46" fill="none" aria-hidden="true"><path d="M14 42V22" stroke="#85a170" stroke-width="2" stroke-linecap="round"/><path d="M14 35C9 33 7 29 7 26C10 27 13 30 14 35Z" fill="#99b484"/><path d="M14 37C19 35 21 31 21 28C18 29 15 32 14 37Z" fill="#85a170"/><path d="M9 13C9 20 11 23 14 23C17 23 19 20 19 13L16.5 16.5L14 11L11.5 16.5L9 13Z" fill="#ead089"/><path d="M33 42V25" stroke="#85a170" stroke-width="2" stroke-linecap="round"/><path d="M33 36C29 34 27 31 27 28C30 29 32 32 33 36Z" fill="#99b484"/><path d="M33 38C37 36 39 33 39 30C36 31 34 34 33 38Z" fill="#85a170"/><path d="M28.5 17C28.5 23 30.5 26 33 26C35.5 26 37.5 23 37.5 17L35.2 20L33 15L30.8 20L28.5 17Z" fill="#e9b9b9"/></svg>';
    const rowsHtml=items.map(l=>`<tr><td>${esc(l.name)}</td><td>${l.quantity||1}</td><td>${php(l.unit_price)}</td><td>${php((+l.unit_price||0)*(l.quantity||1))}</td></tr>`).join("")
      +Array.from({length:blankCount}).map(()=>'<tr><td>&nbsp;</td><td></td><td></td><td></td></tr>').join("");
    const cashTend=payInfo&&payInfo.tendered>0?+payInfo.tendered:(+s.cash_tendered||0);
    const cashChg=payInfo&&payInfo.tendered>0?(+payInfo.change||0):(+s.change_given||0);
    const counterPaid=payInfo&&payInfo.paid>0?+payInfo.paid:Math.max(0,paidTot-(+s.deposit_applied||0));
    const gcashRefs=[...new Set([...paidRows.map(p=>p.reference_no).filter(Boolean),...(payInfo&&payInfo.refNo?[payInfo.refNo]:[])])];
    modal(`<div class="rcp-sheet">
      <div class="rcp-top">
        <div class="rcp-meta">
          <div><b>Date:</b> ${esc(whenTxt)}</div>
          <div><b>Receipt No.:</b> ${esc(refNo)}</div>
          <div><b>Customer:</b> ${esc(custName)}</div>
          ${+s.balance_due<=0?'<div><b>Payment Status:</b> <span style="color:var(--deep);font-weight:600">Fully Paid</span></div>':""}
          ${gcashRefs.length?`<div><b>GCash Ref No.:</b> ${esc(gcashRefs.join(", "))}</div>`:""}
        </div>
        <div class="rcp-brand">
          <h3>fairytale nails</h3>
          <small>NAIL ART STUDIO</small>
        </div>
      </div>
      <table class="rcp-tbl">
        <tr><th>Description</th><th>Qty</th><th>Price</th><th>Total</th></tr>
        ${rowsHtml}
      </table>
      <div class="rcp-foot">
        ${tulips}
        <div class="rcp-totals">
          <div class="rcp-trow"><span>Sub Total</span><span>${php(s.subtotal)}</span></div>
          ${disc?`<div class="rcp-trow"><span>Discount (${esc(s.discount_reason||s.discount_type)})</span><span style="color:var(--red)">−${php(s.discount_amount)}</span></div>`:""}
          <div class="rcp-trow sub"><span>Total</span><span>${php(s.total)}</span></div>
          ${+s.deposit_applied>0?`<div class="rcp-trow" style="color:var(--deep)"><span>${+s.deposit_applied>=+s.total&&+s.total>0?"Less: Full payment paid online":"Less: Down payment paid"}</span><b>−${php(s.deposit_applied)}</b></div>`:""}
          <div class="rcp-trow pay"><span>Total Paid (${esc(methods)})</span><b>${php(paidTot)}</b></div>
          ${cashTend>0?`<div class="rcp-trow"><span>Cash Given</span><span>${php(cashTend)}</span></div><div class="rcp-trow" style="color:var(--deep);font-weight:600"><span>Change (${php(cashTend)} − ${php(counterPaid)})</span><b>${php(cashChg)}</b></div>`:""}
          ${+s.balance_due>0?`<div class="rcp-trow"><span style="color:var(--red)">Remaining Balance</span><b style="color:var(--red)">${php(s.balance_due)}</b></div>`:""}
        </div>
      </div>
      <p class="rcp-note">16 Holy Spirit Drive, Don Antonio, Quezon City · Thank you for visiting Fairytale Nails!</p>
    </div>
    ${MF('<button class="btn w noprint" onclick="modal()">Done</button><button class="btn noprint" onclick="document.body.classList.add(\'rcp\');print()">Print Receipt</button>')}`);
  }catch(e){fail(e)}
}

/* ---------- End-of-Day (EOD) Cash & Shift Reconciliation ---------- */
let EOD=null;
async function openEod(){
  try{
    const d=await FN.eodExpected(DAY);
    const e=d.expected||{cash:0,gcash:0,total:0,count:0},c=d.closing;
    const expTot=(+e.cash||0)+(+e.gcash||0);
    EOD={day:DAY,exp:{cash:+e.cash||0,gcash:+e.gcash||0,total:expTot,count:e.count||0}};
    const row=(k,lbl)=>`<tr><td>${lbl}</td><td style="text-align:right">${php(EOD.exp[k])}</td><td><input id="eod_${k}" type="number" min="0" step="0.01" value="${c?c["actual_"+k]:EOD.exp[k]}" oninput="eodCalc()" style="width:110px"></td></tr>`;
    const dayA=(DB.appts||[]),doneN=dayA.filter(x=>x.status==="completed").length,openA=dayA.filter(x=>["pending","confirmed","waiting","service"].includes(x.status));
    const daySum=`<div class="card" style="margin:0 0 .7rem;padding:.7rem .9rem"><div class="row" style="justify-content:space-between"><span>Total collected (expected)</span><b>${php(EOD.exp.total)}</b></div><div class="row" style="justify-content:space-between"><span>Completed visits</span><b>${doneN}</b></div><div class="row" style="justify-content:space-between"><span>Bookings still open</span><b style="color:${openA.length?"var(--red)":"inherit"}">${openA.length}</b></div></div>${openA.length?`<div class="msg" style="margin:0 0 .7rem">${openA.length} booking${openA.length===1?" is":"s are"} still open: ${openA.slice(0,5).map(x=>`${hm(x.start_at)} ${esc(x.customer_name||"")}`).join(", ")}${openA.length>5?"…":""}. Finish, mark as no-show or cancel ${openA.length===1?"it":"them"} before closing so the day is complete.</div>`:""}`;
    modal(`<h3>End-of-Day Closing · ${esc(DAY)}</h3>${daySum}<p class="mute" style="margin-top:0">${EOD.exp.count} paid payment${EOD.exp.count===1?"":"s"} recorded.${c?" Previously closed on "+new Date(c.closed_at).toLocaleTimeString("en-PH",{timeZone:"Asia/Manila",hour:"numeric",minute:"2-digit"})+" (you can update it below).":""}</p>
    <div class="tbl"><table><tr><th>Method</th><th style="text-align:right">Expected</th><th>Counted / Actual</th></tr>${row("cash","Cash")}${row("gcash","GCash")}<tr><td><b>Total</b></td><td style="text-align:right"><b>${php(EOD.exp.total)}</b></td><td><b id="eod_at">${php(c?(+c.actual_cash||0)+(+c.actual_gcash||0):EOD.exp.total)}</b></td></tr></table></div>
    <p id="eod_var" style="margin:.6rem 0;font-weight:600"></p>
    <label for="eod_n">Closing notes (optional)</label><input id="eod_n" maxlength="500" placeholder="e.g. Petty cash, drawer notes, or variance explanation" value="${esc(c?c.notes:"")}">
    ${MF('<button class="btn w" onclick="modal()">Cancel</button><button class="btn" onclick="saveEod()">Save EOD closing</button>')}`);
    eodCalc();
  }catch(e){fail(e)}
}
function eodCalc(){
  if(!EOD)return;
  const g=k=>Math.max(0,+($("#eod_"+k)&&$("#eod_"+k).value)||0);
  const at=g("cash")+g("gcash"),v=at-EOD.exp.total;
  if($("#eod_at"))$("#eod_at").textContent=php(at);
  if($("#eod_var"))$("#eod_var").innerHTML=Math.abs(v)<0.01?'<span style="color:var(--deep)">Balanced (₱0 variance)</span>':`<span style="color:var(--red)">Variance: ${v>0?"+":""}${php(v)} (${v>0?"over":"short"})</span>`;
}
async function saveEod(){
  if(!EOD)return;
  const g=k=>Math.max(0,+($("#eod_"+k)&&$("#eod_"+k).value)||0);
  try{
    await FN.closeShift({day:EOD.day,cash:g("cash"),gcash:g("gcash"),maya:0,card:0,bank:0,notes:($("#eod_n")&&$("#eod_n").value||"").trim()});
    if(window.FN_SYNC)FN_SYNC.emit("sales",{day:EOD.day,eod:true});
    modal();toast("End-of-Day closing saved");
  }catch(e){fail(e)}
}

// New receipts, reschedule requests, and auto no-shows also update without a refresh, even if live updates are off.
// Receipts are re-checked every 15 s (live updates normally arrive first); auto no-shows once a minute.
let SAFETY_TICK=0;
setInterval(async()=>{
  if(!ST||document.hidden)return;
  const ns=(SAFETY_TICK++%4===0)?await (FN.raw||FN).autoMarkNoshows().catch(()=>0):0;
  const chg=await countsLoad();
  if(chg||ns>0)await loadDay(true);
  if((chg||ns>0)&&!$("#md").innerHTML&&!/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName))render();
},15000);
// Coming back to the tab: catch up at once instead of waiting for the next tick.
document.addEventListener("visibilitychange",async()=>{
  if(document.hidden||!ST)return;
  await Promise.all([loadDay(true),countsLoad()]).catch(()=>{});
  if(!$("#md").innerHTML&&!/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName))render();
});

/* ---------- shell ---------- */
let MOD_ANIM=false,LAST_MOD="";
const go=p=>{MOD_ANIM=p!==P;P=p;render();scrollTo(0,0)};
function render(){
  if(!ST){$("#app").innerHTML=plHTML();return}
  const logo='<span class="logo" onclick="go(\'dash\')"><img class="portal-logo-img" src="/img/logo.png" alt="Fairytale Nails — Nail Art Studio"></span>',
  nm=esc(ST.name),init=esc((ST.name||"S").trim().split(/\s+/).map(x=>x[0]).join("").slice(0,2).toUpperCase()),
  pg=(PG[P]||dash)(),
  titleRow=NAV.find(x=>x[0]===P)||NAV[0],
  animCls=MOD_ANIM||(LAST_MOD&&LAST_MOD!==P)?" mod-in":"";
  MOD_ANIM=false;LAST_MOD=P;
  let lastGrp="";
  const navHtml=NAV.map(([k,l,g])=>{
    const hdr=g&&g!==lastGrp?`<span class="nav-grp">${g}</span>`:"";
    if(g)lastGrp=g;
    return `${hdr}<div class="nv ${P===k?"on":""}" onclick="go('${k}')">${l}${navCount(k)}</div>`;
  }).join("");
  const meAv=ST.avatar?`<img src="${esc(ST.avatar)}" alt="${nm}">`:init;
  const profMenu=`<div class="prof"><button type="button" class="prof-b" aria-haspopup="true" onclick="event.stopPropagation();this.parentNode.classList.toggle('open')"><span class="av">${meAv}</span><span class="prof-n">${nm}</span>${ic("chevron-down")}</button><div class="prof-m" role="menu"><div class="prof-h"><b>${nm}</b><small>${ST.isOwner?"Owner (Front Desk)":"Staff"}${ST.email?" · "+esc(ST.email):""}</small></div><a role="menuitem" onclick="go('set')">Staff Settings</a><a role="menuitem" class="prof-out" onclick="doSignOut()">Sign out</a></div></div>`;
  $("#app").innerHTML=`<div class="shell"><aside class="noprint">${logo}<button class="mnav" aria-label="Menu" onclick="this.closest('aside').classList.toggle('open')">${ic("menu")} Menu</button><div class="portal-badge"><span class="pb-ic">●</span><div><b>STAFF PORTAL</b><small>Front Desk &amp; Floor</small></div></div>${navHtml}</aside><section><div class="bar noprint"><div><div class="bar-title"><span class="ttl" style="font-size:1.4rem">${titleRow[1]}</span><span class="bar-portal">● STAFF PORTAL</span></div><small>${new Date().toLocaleDateString("en",{weekday:"long",month:"long",day:"numeric",year:"numeric"})}</small></div>${profMenu}</div><div class="pad${animCls}">${pg}</div></section></div>`;
}
if(!window.__staffProfBound){window.__staffProfBound=true;document.addEventListener("click",()=>document.querySelectorAll(".prof.open").forEach(x=>x.classList.remove("open")));}
function applyPendingLink(){
  if(!PENDING_LINK||!ST)return;
  const link=PENDING_LINK;PENDING_LINK=null;
  try{history.replaceState(null,"",location.pathname)}catch(e){}
  if(link.bill){
    const a=findAppt(link.bill);
    if(a)invoice(a.id);
    else toast("Selected appointment was not found on this date.");
  }
}
async function boot(){
  $("#app").innerHTML="";
  const rec=await (FN.raw||FN).recoveryFromUrl().catch(()=>"expired");
  if(rec){render();window.Loader&&Loader.endInitial();return pwrStart(rec,boot)}
  try{
    const u=await FN.currentUser();
    if(!u){location.replace(FN.portalUrl("login"));return}
    if(!(await FN.requirePortalRole("staff"))){location.replace(FN.portalUrl("customer"));return}
    await afterLogin();
  }
  catch(e){console.error(e);$("#app").innerHTML='<p style="text-align:center;padding:5rem 1rem">Could not reach the salon system. <a class="pr" style="cursor:pointer" onclick="boot()">Try again</a></p>';window.Loader&&Loader.endInitial();return}
  render();applyPendingLink();window.Loader&&Loader.endInitial();
}
FNready.then(boot);

    
