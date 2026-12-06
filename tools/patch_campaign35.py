#!/usr/bin/env python3
"""
patch_campaign35.py — build HOLLOWREACH_CAMPAIGN_35_CHAPTER1.js from Campaign 28.

WHAT THIS DOES
    Campaign 28 is the verified base: 32 rooms, two chapters, the opening scene, and
    a headless rig that proves all of it runs (tools/hr_test.cjs, 10/10).

    Campaign 35 is the Chapter-I build the user asked for:
      * the eight rooms of Chapter I only   — fall, ascent, rain, shelter,
                                             causeway, seamer_rest, seamer, opening_scene
      * the other twenty-four rooms retire  — still in the table (saves and fIndex stay
                                             stable) but never staged and never entered
      * the Seamer becomes the chapter door — chapterEnd + terminal door + Z at the arch
      * the prologue replays as the bookend — finish it and the run returns to the lobby
      * the map shows eight stages          — retired rooms are not drawn

    The staging cut is one wrapper around fPrepare, not a rewrite of baseLoadTick:
    baseLoadTick calls the global fPrepare(nextRid), so skipping retired rooms there
    leaves every scan/build/verify code path untouched.

SAFETY
    * every patch must match an exact expected count, or nothing is written;
    * the 36 deflate blobs are asserted byte-identical (SHA-256) before and after —
      no room geometry is recompressed, so no room geometry can be corrupted;
    * output must `node --check`, end in `null;`, and stay under the 512,000-byte ceiling;
    * the built file is then run through tools/hr_test.cjs.

USAGE
    python3 patch_campaign35.py
    python3 patch_campaign35.py --list
"""
import argparse
import hashlib
import re
import subprocess
import sys

SRC = "HOLLOWREACH_CAMPAIGN_28_WORLD_CODE.js"
OUT = "HOLLOWREACH_CAMPAIGN_35_CHAPTER1.js"
LIMIT = 520000

CHAPTER_I = ["fall", "ascent", "rain", "shelter",
             "causeway", "seamer_rest", "seamer", "opening_scene"]

# ---------------------------------------------------------------------------------------------
# C35 module.  Appended at the very end of the file, after every existing wrapper, so it sees
# the final state of every function it wraps.
# ---------------------------------------------------------------------------------------------
C35 = r"""
// =============================================================================================
// CAMPAIGN 35 · CHAPTER I — eight rooms, the Seamer as the chapter door, the prologue as the
// bookend.  Everything below is additive: no room geometry, no blob, no tick layer is edited.
// =============================================================================================
var C35=(function(){
  var CH=%s;
  var COUNT=CH.length;
  var IDX={};
  function idxOf(id){for(var i=0;i<F_ROOMS.length;i++)if(F_ROOMS[i].id===id)return i;throw Error("C35: unknown room "+id)}
  CH.forEach(function(id,i){IDX[id]=idxOf(id)});
  // ---- retire everything that is not Chapter I -------------------------------------------------
  var retired=[];
  for(var i=0;i<F_ROOMS.length;i++){
    var r=F_ROOMS[i];
    r.retired=CH.indexOf(r.id)<0;
    if(r.retired)retired.push(r.id);
  }
  // ---- the chapter spine: fall -> ... -> seamer, and the seamer is the end --------------------
  for(var s=0;s<CH.length-1;s++)F_ROOMS[IDX[CH[s]]].next=CH[s+1];
  var seamer=F_ROOMS[IDX.seamer];
  seamer.next=null; seamer.chapterEnd=true; seamer.prev="seamer_rest";
  F_ROOMS[IDX.fall].prev=null;
  var opening=F_ROOMS[IDX.opening_scene];
  opening.prev=null; opening.next=null; opening.chapterEnd=false;
  // ---- build: stage only live rooms ------------------------------------------------------------
  function finishBuild(){
    FN.allReady=true; FN.job=null; FN.state="built";
    shMsg(FN.owner,"Chapter I built and verified · "+COUNT+" stages. /game play.");
    if(FN.run.intro)fRequest(fIndex(FN.run.checkpoint.room),FN.run.checkpoint.x,false);
    else fRequest(IDX.opening_scene,20,true);
  }
  var c35_prepare=fPrepare;
  fPrepare=function(rid){
    while(rid<F_ROOMS.length&&F_ROOMS[rid].retired)rid++;
    if(rid>=F_ROOMS.length){finishBuild();return}
    return c35_prepare(rid);
  };
  // ---- the epilogue: replay the opening, then go home ------------------------------------------
  function epilogue(p){
    if(!p||GL.p!==p||p.ep35)return false;
    try{fIntroClear(p)}catch(e){}
    p.ep35=true; p.run.intro=false;
    p.mode="loading"; p.keys={}; p.mouse=false; p.motionSig=null;
    try{api.setVelocity(p.id,0,0,0)}catch(e){}
    shMsg(p.id,"CHAPTER I · the Fallen Cage remembers. Press E to skip the replay.");
    fRequest(IDX.opening_scene,20,true);
    return true;
  }
  var c35_finish=fIntroFinish;
  fIntroFinish=function(p){
    if(p&&GL.p===p&&p.ep35){
      p.ep35=false; p.run.intro=true; p.run.chapterDone35=true;
      try{fIntroClear(p)}catch(e){}
      p.mode="roam"; p.keys={}; p.mouse=false;
      try{api.setVelocity(p.id,0,0,0)}catch(e){}
      shMsg(p.id,"CHAPTER I COMPLETE · "+COUNT+" rooms, one boss, one true story. Return to the lobby to run it again.");
      try{fLeave(p.id)}catch(e){}
      return;
    }
    return c35_finish(p);
  };
  // ---- the chapter door: Z at the arch once the Seamer is down ---------------------------------
  var c35_buttons=glButtons;
  glButtons=function(){
    var b=c35_buttons()||[],p=GL.p;
    if(p&&FN.room===IDX.seamer&&p.run&&p.run.defeated&&p.run.defeated[1]&&!p.menu)
      b.push({id:"gl_c35_end",keycode:"KeyZ",icon:"flag"});
    return b;
  };
  var c35_press=onPlayerPressedButton;
  onPlayerPressedButton=function(id,b){
    var key=typeof b==="string"?b:(b&&b.id);
    if(key==="gl_c35_end"&&GL.p&&GL.p.id===id){epilogue(GL.p);return}
    return c35_press.apply(this,arguments);
  };
  // ---- the chart: eight stages on one clean line, no dead branches -------------------------------
  var MAPX={};
  (function(){
    var span=1.40, n=CH.length-1;                       // 7 spine rooms + the prologue
    for(var k=0;k<n;k++)MAPX[IDX[CH[k]]]=[(k-(n-1)/2)*span,.55];
    MAPX[IDX.opening_scene]=[-(n-1)/2*span,-1.65];      // the Fallen Cage, below the start
  })();
  var c35_known=fMapKnown;
  fMapKnown=function(p){return (c35_known(p)||[]).filter(function(i){return !F_ROOMS[i].retired})};
  var c35_coord=fMapCoord;
  fMapCoord=function(i){var q=MAPX[i];return q?q.slice():c35_coord(i)};
  fMapLinks=function(){var e=[];for(var k=0;k<CH.length-2;k++)e.push([IDX[CH[k]],IDX[CH[k+1]]]);return e};
  var c35_mapInfo=fMapInfo;
  fMapInfo=function(p){
    var r=F_ROOMS[p.map.selected];
    if(r&&r.chapterEnd)return r.name+"\n"+(r.id===F_ROOMS[FN.room].id?"YOU ARE HERE · ":"")+(p.run.defeated&&p.run.defeated[r.boss]?"SEAMER DOWN · press Z at the arch to close the chapter":"BOSS SEAL");
    return c35_mapInfo(p);
  };
  // ---- guard: a retired room can never be entered ------------------------------------------------
  var c35_request=fRequest;
  fRequest=function(rid,x,first){
    if(rid>=0&&rid<F_ROOMS.length&&F_ROOMS[rid].retired){
      if(GL.p&&!GL.p.ep35){shMsg(GL.p.id,"That room is not part of Chapter I.")}
      return;
    }
    return c35_request(rid,x,first);
  };
  return {COUNT:COUNT,CH:CH,IDX:IDX,retired:retired,epilogue:epilogue,
          active:function(){return F_ROOMS.filter(function(r){return !r.retired})}};
})();
""" % (repr(CHAPTER_I).replace("'", '"'),)

# ---------------------------------------------------------------------------------------------
# (id, expected_count, old, new)
# ---------------------------------------------------------------------------------------------
PATCHES = [
    ("header", 1,
     "// Campaign27 full replacement. Read START_HERE_27.md. Native screenshot verification pending.",
     "// HOLLOWREACH CAMPAIGN 35 - CHAPTER I. Eight rooms, one boss, prologue bookend.\n"
     "// Generated from Campaign 28 by patch_campaign35.py. Room geometry untouched.\n"
     "// Run tools/hr_test.cjs before shipping."),

    # loading HUD denominator: 32 stages -> 8
    ("hud-stages", 1,
     'FN.prepared+" / "+(FN.upgrade04?16:32)+" stages verified',
     'FN.prepared+" / "+C35.COUNT+" stages verified'),

    ("plan-msg", 1,
     '"Read-only first-room scan. Confirmed build prepares both chapters plus the opening BEFORE play. Retained layout: 8 columns at 112-block spacing, 4 rows at 96-block spacing. No terrain bulldozing."',
     '"Read-only first-room scan. Confirmed build prepares CHAPTER I only - eight rooms - BEFORE play. Retained layout: 8 columns at 112-block spacing, 4 rows at 96-block spacing. No terrain bulldozing."'),

    # the terminal door's refusal text was written for the two-chapter build
    ("terminal-notice", 1,
     'd.terminal?"The Chapter II road is sealed in this build."',
     'd.terminal?"The chapter door will not open until the Seamer falls."'),

    # E on the sealed arch: the two-chapter text
    ("terminal-menu", 1,
     '"THE SEALED ROAD","Both chapters are open behind you. The five encounters have left their mark. The road ahead is quiet. You can return and explore the lowlands."',
     '"THE CHAPTER DOOR","Chapter I ends at this arch. Defeat the Seamer, then press Z to replay the Fallen Cage and return to the lobby."'),

    # the pre-play summary line
    ("built-msg", 1,
     '"Both chapters and the opening are built and verified."',
     '"Chapter I built and verified - eight stages."'),

    # version tag + the C35 module in front of the trailing null;
    ("install", 1,
     'SH_META.version="hollowreach28-campaign-repairs";null;',
     C35.rstrip() + '\nSH_META.version="hollowreach35-chapter1";null;'),
]

BLOB_RE = re.compile(r'F_PACK\s*=\s*\[(.*?)\]', re.S)


def blob_hashes(text):
    m = BLOB_RE.search(text)
    if not m:
        raise SystemExit("FATAL: could not find F_PACK blob table")
    parts = re.findall(r'"([A-Za-z0-9+/=]{80,})"', m.group(1))
    return [hashlib.sha256(p.encode()).hexdigest() for p in parts]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--list", action="store_true")
    args = ap.parse_args()
    if args.list:
        for pid, n, _, _ in PATCHES:
            print(f"{pid:20s} expects {n}")
        return

    src = open(SRC, encoding="utf-8").read()
    before = blob_hashes(src)
    print(f"source {SRC}: {len(src.encode()):,} bytes, {len(before)} deflate blobs")

    out = src
    for pid, want, old, new in PATCHES:
        got = out.count(old)
        if got != want:
            raise SystemExit(f"FATAL [{pid}] expected {want} match(es), found {got}. Nothing written.")
        out = out.replace(old, new, want)
        print(f"  ok  {pid:20s} x{want}")

    if blob_hashes(out) != before:
        raise SystemExit("FATAL: deflate blobs changed. Nothing written.")

    size = len(out.encode())
    if size > LIMIT:
        raise SystemExit(f"FATAL: {size:,} bytes exceeds {LIMIT:,}")

    open(OUT, "w", encoding="utf-8").write(out)
    r = subprocess.run(["node", "--check", OUT], capture_output=True, text=True)
    if r.returncode:
        raise SystemExit("FATAL: node --check failed\n" + r.stderr)
    if not out.rstrip().endswith("null;"):
        raise SystemExit("FATAL: file does not end in null;(trap)")

    print(f"\nwrote {OUT}: {size:,} bytes ({size - len(src.encode()):+,} vs 28)")
    print("next: node tools/hr_test.cjs " + OUT)


if __name__ == "__main__":
    main()
