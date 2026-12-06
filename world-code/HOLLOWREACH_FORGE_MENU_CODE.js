/* HOLLOWREACH · THE FORGE — the mock's menu, as masonry.
   .menu · .menuhere x y z · .menuclear · .f <n> */
const PB=["Black Concrete","Black Wool","Block of Coal","Block of Gold","Block of Iron","Brown Concrete","Cracked Stone Bricks","Cyan Concrete","Gray Concrete","Purple Concrete","Yellow Concrete"], ST=[13,"#e6ba65",26,"#ece7db",13,"#9ba5a8",13,"#83d1c1",14,"#ece7db",13,"#ece7db",13,"#94a0a5",13,"#1b2026",17,"#ece7db",13,"#d5c18e",14,"#1b2026",16,"#e6ba65",16,"#b99ce8"];
const Q=["Frayed","Even","Fine","Flawless"];
const AT=["Lined","Vented","Lightened","Reinforced","Grained","Biased"];
const DT=["Defence · effect draft","Silk recovery · effect draft","Movement · effect draft"];
const G=[["Mothwing Chestplate",2,"Chapter I · woven armour · two attributes bound"],
["Mothwing Boots",1,"Chapter I · woven armour · one attribute bound"],
["Needle",0,"Unwoven weapon · ready for its first stitch"]];
const Z=.06, LZ=.22, H=.01, KB=.00625;
/* standoff: the page has to fill the view, or its fine print lands at three pixels.
   the right number depends on the player's field of view, so .z n moves it. */
var SD=4.5;
/* the one block Bloxd will actually create and never draw: the proven anchor the
   hub world puts its floating tags on. "Air" is refused, so every tag was null. */
const AN="Invisible Solid";

function grid(t){var o=[],r=t.split("|"),a,i,j;
  for(i=0;i<r.length;i++){ a=r[i].split(","); for(j=0;j<a.length;j++) a[j]=+a[j]; o.push(a); } return o; }
function tags(t){return t.split("|").map(function(r){var a=r.split("="),f=a[0].split(",");
  return [f[0],+f[1],+f[2],+f[3],a[1]||""]})}
const TAB=grid("1,900,516,0,292,0|1,110,16,394,531,10|7,4,4,347,532,10|6,156,296,-373,349,1|0,153,294,-373,349,4|1,153,22,-373,485,7|2,143,39,-373,448,7,3|2,143,39,-373,404,7,4|2,143,39,-373,361,7,5|4,12,10,-430,456,13|4,4,6,-438,462,13|4,4,6,-422,462,13|4,6,12,-433,409,13|4,6,12,-425,409,13|4,17,4,-430,398,13|4,3,15,-430,361,13|4,3,5,-423,365,13|6,551,465,-15,265,1|0,548,462,-15,265,4|2,548,24,-15,484,7|3,116,16,-227,484,10,1|2,116,16,-107,484,7,2|0,533,46,-15,442,7|4,35,35,-259,442,13|1,71,14,211,448,10|6,185,170,359,412,1|0,183,168,359,412,4|1,183,22,359,485,7|2,172,43,359,446,7|10,19,19,287,453,10|2,40,15,415,446,7,8|2,172,43,359,399,7|5,19,19,287,406,10|2,40,15,415,399,7,9|6,185,290,359,178,1|0,183,288,359,178,4|1,183,22,359,310,7|2,172,35,359,275,7|10,20,20,288,276,10|2,172,35,359,235,7|9,20,20,288,236,10|8,168,1,359,209,7"), SCW=grid("2,12,12,-256,386,7,30|2,12,12,-126,386,7,31|2,12,12,4,386,7,32|2,12,12,134,386,7,33|0,233,156,-165,266,7|0,231,156,137,266,7|5,21,11,-33,268,10|4,35,35,-162,285,13|4,35,35,139,285,13|2,173,36,-195,159,7|2,173,36,-15,159,7|2,173,36,165,159,7|5,533,28,-15,121,7|10,110,20,-226,91,10,6|2,110,20,-110,91,7,7"), SCA=grid("0,262,336,-150,224,4|0,264,336,120,224,4|1,70,12,-61,380,10|8,245,1,-150,356,7|2,245,36,-150,318,7|2,245,36,-150,277,7|2,245,36,-150,236,7|2,249,18,120,358,7,10|2,249,18,120,338,7,11|2,249,18,120,317,7,12|2,249,18,120,297,7,13|2,249,18,120,276,7,14|2,249,18,120,255,7,15|2,60,18,25,208,7,16|2,60,18,88,208,7,17|2,60,18,151,208,7,18|2,60,18,214,208,7,19|10,108,21,49,148,10,20"), NS=ST.length/2;
const LB={b:tags("eyebrow,-449,543,0=Sanctuary services · 04|h1,-449,526,1=The Forge|tagline,-449,509,2=Every stitch preserves the history of the piece. Nothing is replaced.|smith,395,531,16=THE SMITH IS READY|gearh,-442,485,4=Your gear|gearc,-304,485,28=3 ITEMS|g0n,-410,455,5=|g0m,-410,444,2=|g0t,-309,444,26=|g1n,-410,411,5=|g1m,-410,400,2=|g1t,-309,400,26=|g2n,-410,368,5=|g2m,-410,356,2=|g2t,-309,356,26=|note,-442,335,6=Choose a piece to inspect its weave,|note2,-442,326,6=attributes, and available catalysts.|tab1,-227,484,20=01 · WEAVE|tab2,-107,484,15=02 · ATTRIBUTES|iname,-234,450,8=|idesc,-234,435,2=|ichip,211,448,16=|cath,275,485,5=Stitch catalysts|catc,442,485,28=ONE USE EACH|ci0,287,453,23=✦|cn0,303,455,5=First Stitch|cs0,303,445,2=+1 slot · one bonus|cc0,303,435,0=×1|cb0,415,446,13=STAGE|ci1,287,406,23=╳|cn1,303,408,5=Last Stitch|cs1,303,398,2=+1 step above cap|cc1,303,388,0=×1|cb1,415,399,13=STAGE|crule,275,368,6=First Stitch: available after natural|crule2,275,359,6=slots are filled. Last Stitch: only|crule3,275,350,6=consumed for an above-cap application.|lgh,275,310,5=Smith's ledger|lgc,442,310,28=DRAFT RULES|ri0,288,276,23=Ⅰ|rl0,303,280,5=Chapter I · Tether Shard|rs0,303,270,2=Boss material · proposed forge cost|rn0,440,275,37=|ri1,288,236,23=Ⅱ|rl1,303,240,5=Chapter II · Veil Heart|rs1,303,230,2=Boss material · proposed forge cost|rn1,440,235,38=|lt1,275,200,2=T1 cap  Frayed   ·   T2 cap  Even|lt2,275,190,2=T3 cap  Fine    ·   launch ceiling  T3|lgdim,275,171,6=All quantities here are illustrative draft|lgdim2,275,162,6=values, not a final economy approval."),w:tags("p0,-256,371,15=T0|p1,-126,371,15=T1|p2,4,371,15=T2|p3,134,371,15=T3|arrow,-33,268,13=→|fcap,-165,315,15=CURRENT WEAVE|tcap,136,315,15=NEXT STITCH|flev,-165,254,18=|tlev,136,254,13=|fnam,-165,240,18=|tnam,136,240,15=|fstat,-165,225,15=|tstat,136,225,15=|c0,-275,167,2=Tether Shards|cv0,-275,154,4=|ck0,-114,155,32=|c1,-95,167,2=Veil Hearts|cv1,-95,154,4=|ck1,66,155,32=|c2,85,167,2=Recipe status|cv2,85,154,4=|ck2,246,155,32=|notice,-272,126,9=PROPOSED  Shard recipes are draft values; T0 → T1 is not set.|note3,-272,116,6=|wbtn,-226,91,20=|nbtn,-110,91,15=Recipe notes|micro,-12,70,19=Guaranteed weave · no failure roll · current two-chapter cap: T3"),a:tags("ah1,-272,380,4=|ahcap,-61,380,16=|adesc,-272,365,2=|ahcount,-272,346,2=|sL0,-262,325,5=|sD0,-262,314,2=|sQ0,-35,320,26=|sL1,-262,284,5=|sD1,-262,272,2=|sQ1,-35,279,26=|sL2,-262,243,5=|sD2,-262,231,2=|sQ2,-35,238,26=|ahint,-272,196,6=A piece keeps every bound trait when woven.|ahint2,-272,186,6=First Stitch opens only one bonus slot, ever.|ah2,-4,380,4=Choose an attribute|ac0,2,361,5=Lined|ac1,2,340,5=Vented|ac2,2,319,5=Lightened|ac3,2,299,5=Reinforced|ac4,2,278,5=Grained|ac5,2,258,5=Biased|ah3,-4,228,5=Quality · normal cap|qcap,237,228,26=|q0,25,208,15=FRAYED|q1,88,208,15=EVEN|q2,151,208,15=FINE|q3,214,208,15=FLAWLESS|qhint,-4,189,6=|qhint2,-4,179,6=|abtn,49,148,20=")};

var S={}, IDS=[], BASE=null, GI={}, GK={}, BK={}, KM={}, KI={}, ZS={}, LI={}, LS={}, ER=[1,0], EN=[0,1];
var EP={}, ES={}, ET={}, KP={}, NM={};
var PL=0, LK=0, EF=0, BT=-1, BC=0;
function st(pi){var s=S[pi];
  if(!s) s=S[pi]={i:0,t:[2,1,0],a:[[[0,1],[1,1]],[[2,0]],[]],th:164,vh:74,fs:1,ls:1,sf:0,sl:0,at:2,q:1,tab:"w"};
  return s}
function ci(t){return t<=0?-1:Math.min(t-1,2)}
function cap(t){return t?Q[ci(t)]:"—"}
function mx(s){return s.t[s.i]+(s.sf?1:0)}
function fl(s){return s.a[s.i].length>=s.t[s.i]}
function tell(pi,m){ if(m) try{ api.queueMiddleTextLower(pi,m,2600); }catch(e){} }

function mk(b,w,h,d,x,y,z){
  var id=null;
  try{ id=api.attemptCreateMeshEntity("BloxdBlock",{blockName:b,size:[w,h,d]},""); }catch(e){}
  if(!id) try{ id=api.attemptCreateMeshEntity("BloxdBlock",{blockName:b,size:[w,h,d]}," "); }catch(e){}
  if(!id) return null;
  try{ api.setPosition(id,x,y,z); }catch(e){}
  try{ api.setTargetedPlayerSettingForEveryone(id,"nameTagInfo",{content:[]}); }catch(e){}
  IDS.push(id);
  return id;
}
/* Bloxd hands us the aimed entity, and it will aim at a mesh entity — the client even draws its
   "E <name>" prompt. So the whole board is aimable: every plate and every tag is bound to the
   control whose square it sits in, and a press on any of them presses that control. */
function bind(ids){
  var i,e,k,bu,bv,du,dv,d,dd,best,tx,sz;
  for(i=0;i<ids.length;i++){
    e=ids[i]; if(!e||!EP[e]||BK[e]) continue;
    sz=ES[e];
    if(sz&&(sz[0]>2.6||sz[1]>.9)) continue;      /* a page or a panel is scenery, not a control */
    bu=EP[e][0]; bv=EP[e][1]; best=0; dd=.85;
    for(k in KP){ du=KP[k][0]-bu; dv=KP[k][1]-bv; d=Math.sqrt(du*du+dv*dv); if(d<dd){ dd=d; best=+k; } }
    if(!best) continue;
    BK[e]=best; (KM[best]=KM[best]||[]).push(e);
    tx=ET[e];
    if(tx&&tx.length<26&&(!NM[best]||tx.length>NM[best].length)) NM[best]=tx;
  }
  for(k in KM){
    for(i=0;i<KM[k].length;i++) try{
      api.setTargetedPlayerSettingForEveryone(KM[k][i],"interactable",true,true);
      if(NM[k]) api.setTargetedPlayerSettingForEveryone(KB[k][i],"interactionPrompt",NM[k],true);
    }catch(e){}
  }
}
function grp(g){
  var t=g==="b"?TAB:(g==="w"?SCW:SCA), ids=[], lk=[], i,r,id,w,h,x,y,z,ax;
  for(i=0;i<t.length;i++){
    r=t[i]; w=r[1]*H; h=r[2]*H; x=r[3]*H; y=r[4]*H; z=r[5]*H; ax=ER[0]?1:0;
    /* the table is already centre-based: x about the page's middle, y up from the floor */
    id=mk(PB[r[0]],ax?w:Z,h,ax?Z:w,BASE[0]+ER[0]*x+EN[0]*z,BASE[1]+y,BASE[2]+ER[1]*x+EN[1]*z);
    if(id&&r[6]>0&&r[6]<30){ KI[r[6]]=id; KP[r[6]]=[x,y]; ZS[r[6]]=[ax?w:Z,h,ax?Z:w]; }
    EP[id]=[x,y]; ES[id]=[w,h];
    ids.push(id);
  }
  var ls=LB[g]||[];
  for(i=0;i<ls.length;i++){
    r=ls[i];
    id=mk(AN,.02,.02,.02,BASE[0]+ER[0]*r[1]*H+EN[0]*LZ,BASE[1]+r[2]*H,BASE[2]+ER[1]*r[1]*H+EN[1]*LZ);
    if(id){ LI[r[0]]=id; LS[r[0]]=r; lk.push(r[0]); EP[id]=[r[1]*H,r[2]*H]; ES[id]=[0,0]; ET[id]=r[4]; lab(r[0],r[4]); }
    ids.push(id);
  }
  bind(ids);
  GI[g]=ids; GK[g]=lk;
}
function drop(g){
  var ids=GI[g]||[], lk=GK[g]||[], i;
  for(i=0;i<ids.length;i++) if(ids[i]){ var k=BK[ids[i]]; if(k&&KI[k]===ids[i]){ delete KI[k]; delete KP[k]; } delete BK[ids[i]]; delete EP[ids[i]]; delete ES[ids[i]]; delete ET[ids[i]]; try{ api.deleteMeshEntity(ids[i]); }catch(e){} }
  for(i=0;i<lk.length;i++){ delete LI[lk[i]]; delete LS[lk[i]]; }
  GI[g]=[]; GK[g]=[];
}
function bd(x,y,z){
  cl();
  BASE=[x,y,z];
  grp("b"); grp("w");
  return IDS.length;
}
function cl(){
  for(var i=0;i<IDS.length;i++) try{ api.deleteMeshEntity(IDS[i]); }catch(e){}
  IDS=[]; GI={}; GK={}; BK={}; KM={}; KI={}; ZS={}; LI={}; LS={}; EP={}; ES={}; ET={}; KP={}; NM={};
}
function lab(k,v){
  var r=LS[k], id=LI[k];
  if(!r||!id) return;
  /* a tag is centred on its body, so an aligned line moves by half its own width.
     That width is the mock's own text width: characters x px x .45, in blocks. */
  var s=v==null?"":String(v), c=r[3], n=(c%NS)*2, sz=ST[n], o=r[1]*H, w=s.length*sz*KB*.45;
  if(c<NS) o+=w/2; else if(c>=2*NS) o-=w/2;
  try{
    api.setPosition(id,BASE[0]+ER[0]*o+EN[0]*LZ,BASE[1]+r[2]*H,BASE[2]+ER[1]*o+EN[1]*LZ);
    api.setTargetedPlayerSettingForEveryone(id,"nameTagInfo",{backgroundColor:"transparent",minLighting:1,
      content:[{str:s.length?s:" ",style:{fontSize:sz+"px",color:ST[n+1]}}]});
  }catch(e){ EF++; }
}

function hi(k,b){
  var id=KI[k], sz=ZS[k];
  if(id&&sz) try{ api.updateMeshEntity(id,"BloxdBlock",{blockName:b,size:sz}); }catch(e){}
}
function hot(k,on,p){
  var a=KM[k]||[], i;
  for(i=0;i<a.length;i++) try{
    api.setTargetedPlayerSettingForEveryone(a[i],"interactable",!!on,true);
    api.setTargetedPlayerSettingForEveryone(a[i],"interactionPrompt",on?p:"Not this one",true);
  }catch(e){}
}


/* Bloxd only ever reports interact hits on world blocks, never on mesh plates, so the picture
   and the controls are separate: the board is the picture, these are the keys. */
function kc(k){ return k<=9?"Digit"+k:"Key"+String.fromCharCode(55+k); }
/* one legible icon per kind of control: gold commits, yellow is quality, stone selects */
function ic(k){ return k===2?"Purple Concrete":k===1||k===6||k===8||k===20?"Block of Gold":
  k>15&&k<20?"Yellow Concrete":"Cracked Stone Bricks"; }
function btns(pi){
  var s=st(pi), t=s.tab, m=[], ks=Object.keys(KI).map(Number).filter(function(k){return k<30}).sort(function(a,b){return a-b}), i, k;
  for(i=0;i<ks.length;i++){ k=ks[i]; m.push({id:"k"+k,icon:ic(k),keycode:kc(k)}); }
  m.push({id:"x",icon:"Block of Coal",keycode:"KeyX"});
  try{ api.setClientOptions(pi,{customButtons:m}); BC=m.length; }catch(e){ BC=0; }
}
function pn(s){
  var i=s.i, t=s.t[i], a=s.a[i], n=a.length, m=mx(s), nx=Math.min(t+1,3), it=G[i], k;
  if(BT!==s.tab){ BT=s.tab; btns(SEAT); }
  for(k=0;k<3;k++){
    lab("g"+k+"n",G[k][0]);
    lab("g"+k+"m","T"+s.t[k]+" · "+s.a[k].length+"/"+s.t[k]+" slots");
    lab("g"+k+"t",k===i?"IN USE":"SELECT");
    hi(3+k,k===i?"Brown Concrete":"Black Wool");
    hot(3+k,true,"Inspect");
  }
  lab("iname",it[0]); lab("idesc",it[2]);
  lab("ichip","T"+t+" · "+(t?cap(t).toUpperCase():"UNWOVEN"));
  for(k=0;k<4;k++) hi(30+k,k<t?"Yellow Concrete":k===t?"Gray Concrete":"Black Wool");
  if(s.tab==="a"){
    var bs=ci(t), mq=bs+(s.sl?1:0);
    lab("ah1",it[0]);
    lab("ahcap",t?cap(t).toUpperCase()+" CAP":"UNWOVEN");
    lab("adesc","T"+t+" · "+(t?cap(t)+" quality cap":"unwoven")+" · attributes are preserved on weave");
    lab("ahcount",n+" / "+m+" bound");
    for(k=0;k<3;k++){
      if(k<n){ lab("sL"+k,AT[a[k][0]]); lab("sD"+k,DT[a[k][0]]||"Effect values remain draft"); lab("sQ"+k,Q[a[k][1]].toUpperCase()); }
      else if(k<m){ lab("sL"+k,"+ Open attribute slot"); lab("sD"+k,s.sf?"Unlocked by First Stitch":"Natural slot / stage First Stitch"); lab("sQ"+k,"EMPTY"); }
      else { lab("sL"+k,""); lab("sD"+k,""); lab("sQ"+k,""); }
    }
    for(k=0;k<6;k++){ lab("ac"+k,AT[k]); hi(10+k,AT[k]===AT[s.at]?"Brown Concrete":"Black Wool"); hot(10+k,true,AT[k]); }
    for(k=0;k<4;k++){ hi(16+k,k===s.q?"Brown Concrete":(k>mq?"Block of Coal":"Black Wool")); hot(16+k,k<=mq||s.sl,Q[k]); }
    lab("qcap",t?cap(t).toUpperCase():"NONE");
    var hint=t?"Normal cap: "+cap(t)+". Last Stitch permits one step above it, up to Flawless.":"Weave this item first.",
        cut=hint.indexOf(" Last");
    lab("qhint",cut>0?hint.slice(0,cut):hint); lab("qhint2",cut>0?hint.slice(cut+1):"");
    var dup=a.some(function(x){return x[0]===s.at});
    lab("abtn",dup?"Attribute already bound":(fl(s)&&!s.sf)?"Stage First Stitch":"Apply "+AT[s.at]);
    hot(20,t>0&&!dup&&!(fl(s)&&!s.sf)&&s.q<=mq,dup?"Already bound":"Apply "+AT[s.at]);
  }else{
    var can=t<3, ok=can&&((nx===2&&s.th>=60)||(nx===3&&s.th>=120&&s.vh>=60));
    lab("flev",t?"T"+t+" · "+cap(t).toUpperCase():"T0 · UNWOVEN");
    lab("fnam",t?"Carrying the woven history":"Ready for first stitch");
    lab("fstat",t?n+" bound · "+t+" natural slot"+(t===1?"":"s"):"No attribute slots yet");
    lab("tlev",can?"T"+nx+" · "+cap(nx).toUpperCase():"T3 · LAUNCH CAP");
    lab("tnam",can?(nx===1?"First weave":"Next weave"):"Two chapters joined");
    lab("tstat",can?nx+" natural slot"+(nx===1?"":"s")+" · "+cap(nx)+" quality cap":"Release ceiling reached");
    lab("cv0",nx===2?"60":nx===3?"120":"—"); lab("ck0",s.th+" held");
    lab("cv1",nx===3?"60":"—"); lab("ck1",s.vh+" held");
    lab("cv2",nx===1?"PENDING":"PROPOSED");
    lab("note3",nx===1?"T0 → T1 recipe is intentionally left unset.":nx===2?
      "Draft proposal: 60 Tether Shards for T1 → T2.":"Draft proposal: 120 Tether Shards + 60 Veil Hearts for T2 → T3.");
    lab("wbtn",can?"Weave to T"+nx:"Launch cap reached");
    hi(6,ok?"Yellow Concrete":"Brown Concrete");
    hot(6,ok,can?"Weave to T"+nx:"Launch cap reached");
    hot(7,true,"Recipe notes");
  }
  lab("cb0",s.sf?"STAGED":"STAGE"); lab("cb1",s.sl?"STAGED":"STAGE");
  hot(8,s.fs>0&&t>0&&(fl(s)||s.sf),"First Stitch"); hot(9,s.ls>0&&t>0,"Last Stitch");
  hi(1,s.tab==="w"?"Block of Gold":"Black Wool");
  hi(2,s.tab==="a"?"Block of Gold":"Black Wool");
  hot(1,true,"Weave"); hot(2,true,"Attributes");
  lab("cc0","×"+s.fs); lab("cc1","×"+s.ls);
  lab("rn0",""+s.th); lab("rn1",""+s.vh);
}

/* the mock's rules */
function weave(s){
  var t=s.t[s.i], nx=t+1;
  if(t>2) return "Launch cap reached";
  if(nx===2){ if(s.th<60) return "Not enough held."; s.th-=60; s.t[s.i]=2; }
  else if(nx===3){ if(s.th<120||s.vh<60) return "Not enough held."; s.th-=120; s.vh-=60; s.t[s.i]=3; }
  else return "T0 → T1 recipe is intentionally left unset.";
  s.sf=0; s.sl=0;
  return "Draft weave complete · "+G[s.i][0]+" is now T"+nx+".";
}
function sg(s,w){
  var t=s.t[s.i];
  if(!t) return "Weave this item first.";
  if(w===8){
    if(!s.fs) return "No First Stitch left.";
    if(!fl(s)&&!s.sf) return "First Stitch needs every natural slot filled.";
    s.sf=s.sf?0:1;
    return s.sf?"First Stitch staged.":"First Stitch unstaged.";
  }
  if(!s.ls) return "No Last Stitch left.";
  s.sl=s.sl?0:1;
  return s.sl?"Last Stitch staged.":"Last Stitch unstaged.";
}
function ql(s,q){
  var mq=ci(s.t[s.i])+(s.sl?1:0);
  if(q>mq) return s.sl?"Last Stitch raises quality by one step only.":"Stage Last Stitch to go above the normal cap.";
  s.q=q;
  return "";
}
function ap(s){
  var i=s.i, t=s.t[i], a=s.a[i], bs=ci(t), f=fl(s);
  if(!t) return "Weave this item first.";
  if(a.some(function(x){return x[0]===s.at})) return AT[s.at]+" is already bound to this piece.";
  if(f&&!s.sf) return "Stage First Stitch to open one bonus slot.";
  if(s.q>bs+(s.sl?1:0)) return "Above the normal cap needs the Last Stitch.";
  a.push([s.at,s.q]);
  if(f){ s.fs--; s.sf=0; }
  if(s.q>bs){ s.ls--; s.sl=0; }
  return AT[s.at]+" · "+Q[s.q]+" bound to "+G[i][0]+".";
}
function pr(pi,k){
  var s=st(pi), m="";
  if(k===1||k===2){
    var g=k===1?"w":"a";
    if(s.tab!==g){ drop(s.tab); s.tab=g; grp(g); }
  }
  else if(k>2&&k<6){ var j=k-3; s.i=j; s.sf=0; s.sl=0; s.q=Math.max(0,ci(s.t[j])); m=G[j][0]+" selected."; }
  else if(k===6) m=weave(s);
  else if(k===7) m="Draft shard recipes only · no failure roll · T3 launch cap.";
  else if(k===8||k===9) m=sg(s,k);
  else if(k>9&&k<16) s.at=k-10;
  else if(k>15&&k<20) m=ql(s,k-16);
  else if(k===20) m=ap(s);
  tell(pi,m);
  pn(s);
}
/* ---- taking the seat ---- */
var SEAT=null, SN=[0,64,0], HLD=0, GRIP=0;
function seat(){
  BT=-1;
  try{ api.setCameraDirection(SEAT,[-EN[0]*SD,1.15,-EN[1]*SD]); }catch(e){}
  bd(Math.round((SN[0]-EN[0]*SD)*10)/10, SN[1], Math.round((SN[2]-EN[1]*SD)*10)/10);
}
function sit(pi){
  if(SEAT!==null&&SEAT!==pi) return "The forge is occupied.";
  var p=[0,64,0], h=0, v, fx, fz;
  try{ p=api.getPosition(pi)||p; }catch(e){}
  try{ v=api.getEntityHeading(pi); if(typeof v==="number"&&isFinite(v)) h=v; }catch(e){}
  fx=Math.sin(h); fz=Math.cos(h);
  if(Math.abs(fx)>Math.abs(fz)) EN=[fx>0?-1:1,0]; else EN=[0,fz>0?-1:1];
  ER=[EN[1],-EN[0]];
  SEAT=pi; SN=[p[0],Math.floor(p[1]),p[2]];
  try{ api.setClientOptions(pi,{canAltAction:true}); }catch(e){}
  /* lean in to read the fine print, pull back to see the whole page */
  try{ api.setClientOptions(pi,{canUseZoomKey:true,maxPlayerZoom:6}); }catch(e){}
  /* the board's middle goes on the axis line through the player: snapped normal, never the
     raw diagonal heading, or the whole page stands off to one side of the crosshair.
     the player is never moved: they walk, the board does not. */
  seat();
  pn(st(pi));
  try{ api.sendMessage(pi,"Walk freely. HUD 1-9 press, X stands, .grip pins you.",{color:"gray"}); }catch(e){}
  return "";
}
function rise(pi){
  if(SEAT!==pi) return "You are not at the forge.";
  try{ api.setClientOptions(pi,{speedMultiplier:1,jumpMultiplier:1,customButtons:[]}); }catch(e){}
  GRIP=0;
  SEAT=null; cl(); BASE=null; BT=-1;
  return "You step back from the loom.";
}
function say(pi,m){ if(m) try{ api.sendMessage(pi,m,{color:"orange"}); }catch(e){} }
function diag(pi){
  var q=SN||[0,0,0], d=-1, hh=-999, rt="-";
  try{ var g=api.getPosition(pi); d=Math.round(Math.sqrt((g[0]-q[0])*(g[0]-q[0])+(g[1]-q[1])*(g[1]-q[1])+(g[2]-q[2])*(g[2]-q[2]))*10)/10; }catch(e){}
  try{ hh=Math.round(api.getEntityHeading(pi)*57.3); }catch(e){}
  try{ var rr=api.getEntityRotation(pi); rt=rr?rr.map(function(v){return Math.round(v*57.3)}).join("/"):"-"; }catch(e){}
  say(pi,"plates "+IDS.length+" · tags "+Object.keys(LI).length+" · refused "+EF+" · aim "+Object.keys(BK).length+" · keys "+
  Object.keys(KI).length+" · base "+BASE+" · seat "+SEAT+" · off "+d+" · btns "+BC+" · sd "+SD+" · grip "+GRIP+" · hd "+hh+" · rot "+rt);
}
/* code-block bridge. the dungeon saves do exactly this: the block is a button, the state
   lives in one place. a station block is therefore always one line: HRF(myId,"weave") */
var AK={w:1,a:2,attrs:2,weave:6,notes:7,first:8,last:9,apply:20};
var STN=["build","w","a","first","last","weave","apply","stand","diag"];
function HRF(pi,a){
  if(pi===null||pi===undefined) return;      /* player 0 is a real player */
  if(a==="build"){ var r=sit(pi); if(r) say(pi,r); return; }
  if(a==="stand"){ say(pi,rise(pi)); return; }
  if(a==="diag"){ diag(pi); return; }
  if(!AK[a]) return;
  if(SEAT!==pi){ var m=sit(pi); if(m){ say(pi,m); return; } }
  pr(pi,AK[a]);
}
onPlayerChat=function(pi,msg){
  var b=String(msg||"").trim().toLowerCase().split(/\s+/), r;
  if(b[0]===".forge"){ r=sit(pi); if(r) say(pi,r); return false; }
  if(b[0]===".stand"){ say(pi,rise(pi)); return false; }
  if(b[0]===".f"&&b[1]){ if(SEAT===pi) pr(pi,+b[1]); return false; }
  if(b[0]===".grip"){ if(SEAT!==pi) return false; GRIP=GRIP?0:1;
    try{ api.setClientOptions(pi, GRIP?{speedMultiplier:0,jumpMultiplier:0}:{speedMultiplier:1,jumpMultiplier:1}); }catch(e){}
    if(GRIP) try{ api.setPosition(pi,SN[0],SN[1],SN[2]); }catch(e){}
    say(pi,GRIP?"pinned to the mark":"free to walk"); return false; }
  if(b[0]===".face"){ if(SEAT===pi) try{ api.setCameraDirection(pi,[-EN[0]*SD,1.15,-EN[1]*SD]); say(pi,"squared up"); }catch(e){} return false; }
  if(b[0]===".z"&&b[1]){ var v=+b[1]; if(SEAT===pi&&v>2&&v<9){ SD=v; seat(); pn(st(pi)); say(pi,"standoff "+SD); } return false; }
  if(b[0]===".diag"){ diag(pi); return false; }
  /* the rig: where to put the station blocks for the way this player is facing */
  if(b[0]===".rig"){ if(SEAT!==pi) return false; var i, u;
    say(pi,"station blocks, in order, at y "+BASE[1]);
    for(i=0;i<STN.length;i++){ u=-4+i;
      say(pi,STN[i]+"  "+Math.round(BASE[0]+ER[0]*u)+" "+BASE[1]+" "+Math.round(BASE[2]+ER[1]*u)); }
    return false; }
};
onPlayerPressedButton=function(pi,id){
  if(SEAT!==pi) return;
  id=String(id||"");
  if(id.charAt(0)==="x"){ say(pi,rise(pi)); return; }
  var k=+id.slice(1);
  if(k) pr(pi,k);
};
onPlayerAltAction=function(pi,x,y,z,block,targetEId){
  if(SEAT!==pi) return;
  var n=0,k=targetEId?BK[targetEId]||0:0;
  if(!k) return;
  try{ n=api.now(); }catch(e){}
  if(k===LK&&n&&n-PL<260) return;
  LK=k; PL=n;
  pr(pi,k);
};
onPlayerLeave=function(pi){ if(SEAT===pi){ SEAT=null; cl(); BASE=null; } };
/* the seat holds: a shove, a mob, a bad tick, and you are back on your mark */
tick=function(){
  if(SEAT===null||!GRIP) return;
  var n=0;
  try{ n=api.now(); }catch(e){}
  if(n&&n-HLD>600){
    HLD=n;
    try{ api.setPosition(SEAT,SN[0],SN[1],SN[2]); }catch(e){}
  }
};
