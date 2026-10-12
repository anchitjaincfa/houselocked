import { DEMO_HOUSE, compileGame, verifyAnswer, getHint, TEMPLATE_LIBRARY } from "./engine/index.js";

const root = document.getElementById("app");
const state = {
  screen: "home", mode: "demo", photos: [], length: 5, theme: "Halloween",
  intensity: "Playful", title: "The House That Remembers", game: null,
  index: 0, score: 0, hints: 0, attempts: 0, hintLevel: 0,
  paused: false, consent: false, notice: "", feedback: "", busy: false
};
const esc = value => String(value ?? "").replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
const mark = '<span class="brand-mark" aria-hidden="true">H</span><span>houselocked</span>';
const button = (label, action, kind = "primary", extra = "") => '<button class="btn btn-' + kind + '" data-action="' + action + '" ' + extra + '>' + label + '</button>';
const notice = () => state.notice ? '<div class="notice ' + (state.notice.startsWith("Error:") ? "error" : "") + '" role="status">' + esc(state.notice) + '</div>' : "";
const banner = () => '<div class="demo-banner"><strong>On-device prototype.</strong> Photos stay in this browser session. Rooms and objects are entered by you; no AI image analysis, account, remote sharing, or live multiplayer is active.</div>';
const header = () => '<div class="shell"><header class="topbar"><a class="brand" href="#" data-action="home">' + mark + '</a><nav class="top-links"><a href="#how" data-action="how">How it works</a><span class="pill"><span class="dot"></span> Browser prototype</span></nav></header></div>';
const footer = () => '<div class="shell"><footer class="footer"><span>Houselocked - a house-sized Halloween mystery</span><span>Move carefully. Keep doors, exits, and accessible paths clear.</span></footer></div>';
function render() {
  document.title = (state.screen === "home" ? "Houselocked - your home, a new mystery" : "Houselocked - " + state.screen.replace(/^\w/, m => m.toUpperCase()));
  root.innerHTML = state.screen === "home" ? home() :
    state.screen === "setup" ? setup() :
    state.screen === "facts" ? facts() :
    state.screen === "review" ? review() :
    state.screen === "intro" ? intro() :
    state.screen === "play" ? play() :
    state.screen === "finish" ? finish() : home();
}
function home() {
  return header() + '<main><div class="shell"><section class="hero"><div><span class="eyebrow">THE ESCAPE ROOM IS ALREADY HOME</span><h1>Your home.<br><span class="accent">A new mystery.</span></h1><p class="lede">A room-to-room puzzle adventure made from the familiar things around you. Try a sample game, or turn 10 to 15 photos into a game you tag and test yourself.</p><div class="actions">' + button('Try the sample game <span aria-hidden="true">-&gt;</span>',"demo") + button('Build from my photos',"create","secondary") + '</div><p class="hero-note">Free browser prototype. No upload or account. Each player uses this device.</p></div><div class="hero-art" aria-hidden="true"><div class="art-glow"></div><div class="house"><div class="moon"></div><div class="roof"></div><div class="house-face"><div class="window left"></div><div class="window right"></div><div class="door"></div></div></div><div class="art-caption">The clues are closer than you think.</div></div></section></div><section class="section" id="how"><div class="shell"><div class="section-head"><span class="eyebrow">HOW IT WORKS</span><h2>One ordinary house.<br>One extraordinary evening.</h2><p>The host checks every clue before anyone plays. Guests follow the room prompts on the same device.</p></div><div class="steps"><div class="step-card"><span class="step-number">01 / CAPTURE</span><div class="step-icon">1</div><h3>Choose your photos</h3><p>Select 10 to 15 photos of rooms and objects in your home. The browser makes fresh image copies and removes embedded metadata.</p></div><div class="step-card"><span class="step-number">02 / CONFIRM</span><div class="step-icon">2</div><h3>Name the clues</h3><p>Enter each room, object, and visible fact yourself. Mark only safe, accessible clues as ready for play.</p></div><div class="step-card"><span class="step-number">03 / ESCAPE</span><div class="step-icon">3</div><h3>Play room to room</h3><p>Preview a puzzle route, follow clues in the physical space, unlock hints, and finish together.</p></div></div></div></section><section class="section"><div class="shell"><div class="section-head"><span class="eyebrow">BUILT FOR THE HOST</span><h2>You know the house best.</h2></div><div class="feature-grid"><div class="feature-card"><div class="step-icon">+</div><div><h3>Review every answer</h3><p>Inspect the generated route and answer key before handing the device to guests.</p></div></div><div class="feature-card"><div class="step-icon">!</div><div><h3>Keep play comfortable</h3><p>Use ordinary, reachable objects. Pause or skip a clue if the space changes during play.</p></div></div></div></div></section></main>' + footer();
}
function appTop(step, back) {
  return '<div class="subnav"><button class="back" data-action="' + back + '">&larr; Back</button><div class="progress" aria-label="Build progress"><span class="' + (step >= 1 ? "on" : "") + '"></span><span class="' + (step >= 2 ? "on" : "") + '"></span><span class="' + (step >= 3 ? "on" : "") + '"></span></div><span class="pill">Step ' + step + ' of 3</span></div>';
}
function setup() {
  return header() + '<main class="app-layout">' + appTop(1,"home") + banner() + '<span class="eyebrow">LET US SET THE SCENE</span><h1 class="page-title">Build your escape.</h1><p class="intro">Pick your own photos. Nothing leaves this browser, and the game disappears when this tab is closed or refreshed.</p><div class="setup-grid"><div><div class="panel"><h2>1. Give it a name</h2><div class="field"><label for="game-title">Game title</label><input id="game-title" data-setting="title" maxlength="60" value="' + esc(state.title) + '"></div><h2>2. Choose the route</h2><p class="fine">Each puzzle points to one confirmed object. More puzzles need more distinct objects.</p><div class="choice-grid">' + [5,8,12].map(n => '<button class="choice ' + (state.length===n?"active":"") + '" data-length="' + n + '"><strong>' + n + '</strong> clues</button>').join("") + '</div><div class="inline-fields"><div class="field"><label for="theme">Theme</label><select id="theme" data-setting="theme"><option>Halloween</option></select></div><div class="field"><label for="intensity">Tone</label><select id="intensity" data-setting="intensity"><option' + (state.intensity==="Playful"?" selected":"") + '>Playful</option><option' + (state.intensity==="Spooky"?" selected":"") + '>Spooky</option></select></div></div><p class="fine">Tone changes the setup label only in this prototype; puzzle text is the same.</p></div><div class="panel"><h2>3. Add 10 to 15 photos</h2><label class="upload"><span class="upload-icon" aria-hidden="true">+</span><strong>Choose photos from your device</strong><small>JPG, PNG, or HEIC if your browser supports it. Up to 15 photos, 20 MB each.</small><input id="photo-input" type="file" accept="image/*" multiple></label>' + (state.photos.length ? '<div class="photo-grid">' + state.photos.map((p,i) => '<div class="photo-tile"><img src="' + esc(p.url) + '" alt="Selected photo ' + (i+1) + '"><span>' + (i+1) + '</span></div>').join("") + '</div>' : "") + '<p class="fine">' + state.photos.length + ' of 10 minimum selected. Selecting again replaces the current set.</p>' + notice() + '</div><div class="actions">' + button(state.busy?"Preparing photos...":"Continue to room facts","to-facts","primary",state.busy||state.photos.length<10?"disabled":"") + '</div></div><aside class="panel sticky"><h2>Your privacy, plainly</h2><ul class="side-list"><li><b>01</b><span>Images are decoded and redrawn in your browser, which removes embedded camera metadata from these copies.</span></li><li><b>02</b><span>No photos are uploaded by this prototype. Image previews are held in this tab only.</span></li><li><b>03</b><span>A person must type and confirm each fact. No image AI is running here.</span></li><li><b>04</b><span>Avoid faces, personal documents, private screens, keys, medicines, heat, sharp items, stairs, and exits.</span></li></ul></aside></div></main>' + footer();
}
function factCard(p,i) {
  const field = (key,label,placeholder,wide=false) => '<div class="field ' + (wide?"wide":"") + '"><label for="' + key + '-' + i + '">' + label + '</label><input id="' + key + '-' + i + '" data-photo="' + i + '" data-field="' + key + '" value="' + esc(p[key] || "") + '" placeholder="' + placeholder + '"></div>';
  return '<div class="fact-card"><div class="fact-head"><img src="' + esc(p.url) + '" alt="Photo ' + (i+1) + '"><div><h3>Photo ' + (i+1) + '</h3><small>' + esc(p.name) + '</small></div></div><div class="fact-fields">' + field("room","Room","e.g. Living room",true) + field("object","Object to find","e.g. Red cushion",true) + field("color","Color","e.g. red") + field("word","Visible word","e.g. hello") + field("number","Visible number","0-99") + field("shape","Shape","e.g. square") + field("material","Material","e.g. wood") + field("pattern","Pattern","e.g. stripes") + field("count","Marked item count","1-20") + '</div><label class="check"><input type="checkbox" data-photo="' + i + '" data-field="safe" ' + (p.safe?"checked":"") + '><span>This clue is reachable and safe. It does not involve restricted spaces or sensitive items.</span></label><label class="check"><input type="checkbox" data-photo="' + i + '" data-field="confirmed" ' + (p.confirmed?"checked":"") + '><span>I checked these facts against the physical object and will check again before play.</span></label></div>';
}
function facts() {
  return header() + '<main class="app-layout">' + appTop(2,"setup") + banner() + '<span class="eyebrow">THE HOUSE IS THE PUZZLE</span><h1 class="page-title">Confirm the clues.</h1><p class="intro">Name a room and one object for each photo. Enter at least one fact printed or visible on each object. Use simple English words for text facts. You can repeat a room name across photos.</p><div class="setup-grid"><div><div class="fact-list">' + state.photos.map(factCard).join("") + '</div>' + notice() + '<div class="actions">' + button('Compile game preview',"to-review") + '</div></div><aside class="panel sticky"><h2>Check the room first</h2><p class="fine">A puzzle may use any confirmed fact you enter. Only confirm what guests can actually see and reach. Never place clues near doors, stairs, outlets, flames, sharp objects, private belongings, or fragile items.</p><p class="fine">Text facts use 3 to 12 letters. Numbers use 0 to 99. Counts use 1 to 20. Blank facts are ignored.</p><p class="fine">The browser engine needs at least ' + state.length + ' distinct safe objects for your chosen route.</p></aside></div></main>' + footer();
}
function makeHouse() {
  const rooms = [], objects = [], ids = new Map();
  state.photos.forEach((p,i) => {
    const name = p.room.trim();
    const key = name.toLowerCase();
    if (!ids.has(key)) { const id = "room" + rooms.length; ids.set(key,id); rooms.push({id,name,confirmed:true,accessible:true}); }
    const attrs = {};
    for (const field of ["color","word","shape","material","pattern"]) if (p[field].trim()) attrs[field] = p[field].trim().toLowerCase();
    for (const field of ["number","count"]) if (p[field].trim() !== "") attrs[field] = Number(p[field]);
    objects.push({id:"object"+i,roomId:ids.get(key),name:p.object.trim(),confirmed:p.confirmed,safe:p.safe,attributes:attrs,confirmedAttributes:Object.keys(attrs)});
  });
  return {rooms,objects};
}
function review() {
  const puzzles = state.game?.puzzles || [];
  const roomCount = new Set(puzzles.map(p=>p.roomId)).size;
  return header() + '<main class="app-layout">' + appTop(3,"facts") + banner() + '<span class="eyebrow">HOST PREVIEW</span><h1 class="page-title">The route is ready.</h1><p class="intro">Read every answer and walk the physical route yourself. The answer key is visible here because this is a single-device prototype. Hand the device to guests only after you finish reviewing.</p><div class="review-stats"><div class="stat"><strong>' + puzzles.length + '</strong><small>puzzles</small></div><div class="stat"><strong>' + roomCount + '</strong><small>rooms</small></div><div class="stat"><strong>' + (puzzles.length*3) + '</strong><small>estimated minutes</small></div></div><div class="panel"><h2>Route and answer key</h2>' + puzzles.map((p,i)=>'<div class="puzzle-preview"><span class="num">' + String(i+1).padStart(2,"0") + '</span><div><strong>' + esc(p.title) + ' - ' + esc(p.roomName) + '</strong><small>' + esc(p.prompt) + '<br>Answer: <strong>' + esc(p.answer) + '</strong>. ' + esc(p.explanation) + '</small></div></div>').join("") + '</div><div class="notice">Before play, recheck every object and clear the route. Guests should walk, keep exits open, and stop if a clue requires unsafe movement.</div><div class="actions">' + button('Start guest play',"guest-intro") + button('Edit facts',"facts","secondary") + '</div></main>' + footer();
}
function intro() {
  return '<main class="game-shell"><div class="game-top"><div class="brand">' + mark + '</div><span class="pill">' + (state.mode==="demo"?"Sample game":"On-device game") + '</span></div><div class="panel center" style="padding:clamp(25px,5vw,50px)"><span class="eyebrow">YOUR INVITATION</span><h1 class="page-title">' + esc(state.title) + '</h1><p class="intro" style="margin-left:auto;margin-right:auto">Find the named objects in the real rooms. Enter each answer here to unlock the next clue. The host can help if a clue is blocked.</p><div class="notice"><strong>Play safely:</strong> Walk, do not run. Keep exits clear. Do not open drawers, climb, move heavy objects, touch electrical items, or enter off-limits rooms. Stop and ask the host whenever a clue feels unsafe.</div><label class="check" style="justify-content:center;text-align:left"><input id="safety-check" type="checkbox" ' + (state.consent?"checked":"") + '><span>I have read the play rules.</span></label><div class="actions" style="justify-content:center">' + button('Begin the mystery',"begin","primary",state.consent?"":"disabled") + button('Back to host',"back-to-host","secondary") + '</div></div><p class="game-note center">This prototype runs on one device. Answers are inside the browser code, so it is for a host-guided trial rather than secure remote play.</p></main>';
}
function play() {
  const p = state.game?.puzzles[state.index];
  if (!p) return finish();
  const percent = Math.round(state.index/state.game.puzzles.length*100);
  return '<main class="game-shell"><div class="game-top"><div class="brand">' + mark + '</div><div class="game-progress"><span>Clue ' + (state.index+1) + ' / ' + state.game.puzzles.length + '</span><span>Score ' + state.score + '</span></div></div><div class="game-progress-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + percent + '"><span style="width:' + percent + '%"></span></div>' + (state.mode==="demo"?'<div class="demo-banner">Sample house and clues. No real home photos or AI analysis are used.</div>':'<div class="demo-banner">Manual, on-device game. The host entered all room and object facts.</div>') + (state.paused?'<div class="game-card center"><span class="eyebrow">HOST PAUSE</span><h1 class="paused">Take a breath.</h1><p class="intro" style="margin:auto">The clock is not running. Resume when the route is clear and everyone is ready.</p>' + button('Resume play',"resume") + '</div>':'<section class="game-card"><span class="room-chip">ROOM ' + esc(p.roomName) + '</span><h1>' + esc(p.title) + '</h1><p class="game-prompt">' + esc(p.prompt) + '</p><form id="answer-form"><label class="label" for="answer">Your answer</label><div class="answer-row"><input id="answer" class="answer-input" name="answer" autocomplete="off" spellcheck="false" placeholder="Type what you found" required><button class="btn btn-primary" type="submit">Unlock clue &rarr;</button></div></form><div class="feedback ' + (state.feedback.startsWith("Correct")?"good":"bad") + '" role="status">' + esc(state.feedback) + '</div><div class="hint-list">' + Array.from({length:state.hintLevel},(_,i)=>'<div class="hint"><strong>Hint ' + (i+1) + ':</strong> ' + esc(getHint(p,i+1)) + '</div>').join("") + '</div><div class="game-tools">' + button(state.hintLevel<3?"Reveal hint (" + (state.hintLevel+1) + "/3)":"All hints shown","hint","quiet",state.hintLevel>=3?"disabled":"") + '<span class="fine">A hint costs 2 points. Wrong answers cost 1.</span></div></section>') + '<details class="host-drawer"><summary>Host controls</summary><p>Use only if you are the host. This prototype has no host login; keep this control out of guests hands.</p><div class="host-actions">' + button(state.paused?"Resume":"Pause",state.paused?"resume":"pause","secondary") + button('Skip this clue',"skip","secondary") + button('End game',"end","danger") + '</div></details><p class="game-note">Need to stop? Ask the host. Keep walking paths and exits clear.</p></main>';
}
function finish() {
  const total = state.game?.puzzles.length || 0;
  return '<main class="game-shell"><div class="game-top"><div class="brand">' + mark + '</div><span class="pill">Adventure complete</span></div><div class="game-card center"><div class="finish-icon" aria-hidden="true">*</div><span class="eyebrow">THE HOUSE IS YOURS AGAIN</span><h1>You escaped.</h1><p class="game-prompt">Every room had a story. You found yours.</p><div class="score">' + state.score + '</div><p class="fine">points across ' + total + ' clues | ' + state.hints + ' hints | ' + state.attempts + ' wrong answers</p><div class="actions" style="justify-content:center">' + button('Play again',"again") + button('Back home',"home","secondary") + '</div></div><p class="game-note center">The game and photos are held in this tab only. Close or refresh to clear them.</p></main>';
}
function startGame(mode) {
  state.mode = mode; state.index = 0; state.score = 0; state.hints = 0; state.attempts = 0;
  state.hintLevel = 0; state.paused = false; state.consent = false; state.feedback = ""; state.notice = "";
  if (mode === "demo") { state.title = "The House That Remembers"; state.game = compileGame({house:DEMO_HOUSE,seed:"sample-house",length:5}); }
  state.screen = "intro"; render(); window.scrollTo(0,0);
}
function compileManual() {
  if (state.photos.length < 10 || state.photos.length > 15) throw new Error("Choose 10 to 15 photos.");
  for (let i=0;i<state.photos.length;i++) {
    const p=state.photos[i];
    if (!p.room.trim() || !p.object.trim()) throw new Error("Photo " + (i+1) + " needs a room and object.");
    if (!p.safe || !p.confirmed) throw new Error("Confirm safety and facts for photo " + (i+1) + ".");
    const hasFact=["color","word","number","shape","material","pattern","count"].some(field=>p[field].trim()!=="");
    if (!hasFact) throw new Error("Photo " + (i+1) + " needs at least one visible fact.");
  }
  const house=makeHouse();
  const seed=JSON.stringify(house)+state.length;
  state.game=compileGame({house,seed,length:state.length});
  state.screen="review"; state.notice=""; render(); window.scrollTo(0,0);
}
async function processPhotos(files) {
  if (files.length<10 || files.length>15) throw new Error("Choose 10 to 15 photos in one selection.");
  const next=[];
  try {
    for (const file of files) {
      if (!file.type.startsWith("image/")) throw new Error("Every selected file must be an image.");
      if (file.size>20*1024*1024) throw new Error(file.name + " is over 20 MB.");
      const source=URL.createObjectURL(file);
      try {
        const img=await new Promise((resolve,reject)=>{const el=new Image();el.onload=()=>resolve(el);el.onerror=()=>reject(new Error("Could not read " + file.name + "."));el.src=source;});
        const scale=Math.min(1,1600/Math.max(img.naturalWidth,img.naturalHeight));
        const canvas=document.createElement("canvas");
        canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));
        canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
        canvas.getContext("2d").drawImage(img,0,0,canvas.width,canvas.height);
        const blob=await new Promise(resolve=>canvas.toBlob(resolve,"image/jpeg",.83));
        canvas.width=canvas.height=0;
        if (!blob) throw new Error("Could not prepare " + file.name + ".");
        const url=URL.createObjectURL(blob);
        next.push({url,name:file.name,room:"",object:"",color:"",word:"",number:"",shape:"",material:"",pattern:"",count:"",safe:false,confirmed:false});
      } finally { URL.revokeObjectURL(source); }
    }
  } catch(error) { next.forEach(p=>URL.revokeObjectURL(p.url)); throw error; }
  state.photos.forEach(p=>URL.revokeObjectURL(p.url));
  state.photos=next;
}
root.addEventListener("click",event=>{
  const lengthButton=event.target.closest("[data-length]");
  if (lengthButton) {state.length=Number(lengthButton.dataset.length);render();return;}
  const el=event.target.closest("[data-action]");
  if (!el) return;
  event.preventDefault();
  const action=el.dataset.action;
  try {
    if (action==="home") {state.screen="home";state.notice="";render();}
    if (action==="how") {state.screen="home";render();document.getElementById("how")?.scrollIntoView();}
    if (action==="create") {state.screen="setup";state.notice="";render();}
    if (action==="demo") startGame("demo");
    if (action==="setup" || action==="facts") {state.screen=action;state.notice="";render();}
    if (action==="to-facts") {if(state.photos.length>=10){state.screen="facts";state.notice="";render();}}
    if (action==="to-review") compileManual();
    if (action==="guest-intro") startGame("manual");
    if (action==="back-to-host") {state.screen=state.mode==="manual"?"review":"home";render();}
    if (action==="begin" && state.consent) {state.screen="play";render();}
    if (action==="hint" && state.hintLevel<3) {state.hintLevel++;state.hints++;state.score=Math.max(0,state.score-2);render();}
    if (action==="pause") {state.paused=true;render();}
    if (action==="resume") {state.paused=false;render();}
    if (action==="skip") {if(window.confirm("Skip this clue? The team will not earn its points.")){state.index++;state.hintLevel=0;state.feedback="";state.screen=state.index>=state.game.puzzles.length?"finish":"play";render();}}
    if (action==="end") {if(window.confirm("End this game now?")){state.screen="finish";render();}}
    if (action==="again") {if(state.mode==="demo")startGame("demo");else{state.screen="review";render();}}
    if (["home","create","setup","facts","to-facts","to-review","guest-intro","back-to-host","begin","hint","pause","resume","skip","end","again"].includes(action)) window.scrollTo(0,0);
  } catch(error) {state.notice="Error: "+error.message;render();}
});
root.addEventListener("change",async event=>{
  const el=event.target;
  if (el.id==="photo-input") {
    state.busy=true;state.notice="";render();
    try {await processPhotos([...el.files]);state.notice=state.photos.length+" photos prepared on this device. Embedded image metadata was removed from the new copies.";}
    catch(error){state.notice="Error: "+error.message;}
    state.busy=false;render();return;
  }
  if (el.id==="safety-check") {state.consent=el.checked;render();return;}
  if (el.dataset.photo!==undefined && el.type==="checkbox") state.photos[Number(el.dataset.photo)][el.dataset.field]=el.checked;
  if (el.dataset.setting) state[el.dataset.setting]=el.value;
});
root.addEventListener("input",event=>{
  const el=event.target;
  if (el.dataset.photo!==undefined && el.type!=="checkbox") state.photos[Number(el.dataset.photo)][el.dataset.field]=el.value;
  if (el.dataset.setting) state[el.dataset.setting]=el.value;
});
root.addEventListener("submit",event=>{
  if (event.target.id!=="answer-form") return;
  event.preventDefault();
  const answer=event.target.elements.answer.value;
  const puzzle=state.game.puzzles[state.index];
  if (verifyAnswer(puzzle,answer)) {
    state.score+=Math.max(2,10-state.hintLevel*2);
    state.index++;state.hintLevel=0;state.feedback="";
    state.screen=state.index>=state.game.puzzles.length?"finish":"play";
    render();window.scrollTo(0,0);
  } else {
    state.attempts++;state.score=Math.max(0,state.score-1);
    state.feedback="Not quite. Look at the named object and try again.";
    const feedback=root.querySelector(".feedback");
    if(feedback) feedback.textContent=state.feedback;
    event.target.elements.answer.select();
  }
});
render();
