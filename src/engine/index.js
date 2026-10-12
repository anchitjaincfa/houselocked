// Houselocked browser demo puzzle engine. Browser bundles expose answers; keep real games server-side.
export const TEMPLATE_LIBRARY = Object.freeze([
  ['color_name','The Color Lock','color','copy','Read the color of the object.','color'],
  ['color_initial','First Tint','color','first','Enter the first letter of its color.','color'],
  ['color_length','Color Count','color','length','Count the letters in its color.','color'],
  ['color_reverse','Backward Shade','color','reverse','Spell its color backward.','color'],
  ['word_copy','Hidden Word','word','copy','Read the word on the object.','word'],
  ['word_reverse','Mirror Message','word','reverse','Enter the word backward.','word'],
  ['word_first','Opening Letter','word','first','Enter the first letter of the word.','word'],
  ['word_last','Final Letter','word','last','Enter the last letter of the word.','word'],
  ['word_length','Word Measure','word','length','Count the letters in the word.','word'],
  ['word_vowels','Vowel Vault','word','vowels','Count the vowels in the word.','word'],
  ['word_edges','Bookends','word','edges','Enter its first and last letters together.','word'],
  ['word_alphabet','Alphabet Code','word','alphabet','Add the alphabet positions of its letters (A=1).','word'],
  ['number_copy','Number Lock','number','copy','Read the number on the object.','number'],
  ['number_plus','One Step Ahead','number','plus','Add one to its number.','number'],
  ['number_double','Twin Digits','number','double','Double its number.','number'],
  ['number_digits','Digit Sum','number','digits','Add the digits of its number.','number'],
  ['number_parity','Odd or Even','number','parity','Is its number odd or even?','number'],
  ['number_reverse','Reverse Dial','number','reverse','Write the digits of its number backward.','number'],
  ['shape_name','Shape Seal','shape','copy','Name the shape on the object.','shape'],
  ['shape_first','Shape Key','shape','first','Enter the first letter of its shape.','shape'],
  ['material_name','Material Mark','material','copy','Name the material of the object.','material'],
  ['pattern_name','Pattern Path','pattern','copy','Name the pattern on the object.','pattern'],
  ['count_copy','Object Census','count','copy','Count the marked items on the object.','count'],
  ['count_plus','One More','count','plus','Add one to the number of marked items.','count']
].map(([id,title,field,op,instruction,family]) => Object.freeze({id,title,field,op,instruction,family})));

export const DEMO_HOUSE = Object.freeze({
  rooms: [
    {id:'entry',name:'Entryway',confirmed:true,accessible:true},
    {id:'living',name:'Living room',confirmed:true,accessible:true},
    {id:'kitchen',name:'Kitchen',confirmed:true,accessible:true},
    {id:'study',name:'Study',confirmed:true,accessible:true},
    {id:'bedroom',name:'Bedroom',confirmed:true,accessible:true}
  ],
  objects: [
    ['mat','entry','Welcome mat','red','HELLO',12,'rectangle','fabric','stripes',4],
    ['clock','entry','Wall clock','black','TIME',8,'circle','metal','dots',6],
    ['lamp','entry','Table lamp','blue','GLOW',15,'cone','ceramic','stars',5],
    ['sofa','living','Sofa cushion','green','REST',24,'square','cotton','checks',3],
    ['frame','living','Picture frame','gold','HOME',17,'rectangle','wood','stripes',4],
    ['vase','living','Flower vase','white','BLOOM',21,'oval','ceramic','dots',7],
    ['mug','kitchen','Coffee mug','yellow','WARM',13,'circle','ceramic','stars',5],
    ['towel','kitchen','Tea towel','orange','BAKE',19,'rectangle','cotton','checks',4],
    ['jar','kitchen','Cookie jar','red','SWEET',26,'circle','glass','dots',8],
    ['book','study','Blue book','blue','SECRET',14,'rectangle','paper','stripes',6],
    ['desk','study','Desk plaque','silver','THINK',23,'square','metal','checks',5],
    ['globe','study','Desk globe','green','WORLD',18,'sphere','plastic','dots',7],
    ['pillow','bedroom','Bed pillow','purple','DREAM',16,'rectangle','cotton','stars',4],
    ['box','bedroom','Keepsake box','brown','MEMORY',25,'square','wood','stripes',6],
    ['poster','bedroom','Wall poster','pink','NIGHT',31,'rectangle','paper','stars',9]
  ].map(([id,roomId,name,color,word,number,shape,material,pattern,count]) => ({
    id,roomId,name,confirmed:true,safe:true,
    attributes:{color,word,number,shape,material,pattern,count}
  }))
});

const unsafeWords = /\\b(knife|blade|gun|weapon|medicine|medication|pills|prescription|outlet|socket|breaker|stove|oven|flame|fireplace|window|balcony|stairs|ladder|cash|wallet|passport|address|password|key|lockbox)\\b/i;
const normalize = value => String(value ?? '').trim().toLowerCase().replace(/\\s+/g,' ');
const hash = value => {
  let h = 2166136261;
  for (const char of String(value)) { h ^= char.charCodeAt(0); h = Math.imul(h,16777619); }
  return h >>> 0;
};
const rng = seed => {
  let x = hash(seed) || 1;
  return () => { x += 0x6D2B79F5; let t=x; t=Math.imul(t^(t>>>15),t|1); t^=t+Math.imul(t^(t>>>7),t|61); return ((t^(t>>>14))>>>0)/4294967296; };
};
const validRoom = room => room && typeof room.id==='string' && typeof room.name==='string' && room.confirmed===true && room.accessible===true && room.offLimits!==true && room.hazardous!==true && room.sensitive!==true && !unsafeWords.test(room.name);
const validObject = (object,roomIds) => object && typeof object.id==='string' && typeof object.name==='string' && roomIds.has(object.roomId) && object.confirmed===true && object.safe===true && object.offLimits!==true && object.hazardous!==true && object.sensitive!==true && object.private!==true && !unsafeWords.test(object.name);
const fact = (object,field) => {
  if (object.confirmedAttributes && !object.confirmedAttributes.includes(field)) return null;
  const value=object.attributes?.[field];
  if (field==='number') return Number.isSafeInteger(value) && value>=0 && value<=99 ? String(value) : null;
  if (field==='count') return Number.isSafeInteger(value) && value>=1 && value<=20 ? String(value) : null;
  if (typeof value!=='string') return null;
  const clean=value.trim().toLowerCase();
  return /^[a-z]{3,12}$/.test(clean) ? clean : null;
};
const derive = (value,op) => {
  if (op==='copy') return value;
  if (op==='first') return value[0];
  if (op==='last') return value.at(-1);
  if (op==='length') return String(value.length);
  if (op==='reverse') return [...value].reverse().join('');
  if (op==='vowels') return String((value.match(/[aeiou]/g)||[]).length);
  if (op==='edges') return value[0]+value.at(-1);
  if (op==='alphabet') return String([...value].reduce((sum,c)=>sum+c.charCodeAt(0)-96,0));
  if (op==='plus') return String(Number(value)+1);
  if (op==='double') return String(Number(value)*2);
  if (op==='digits') return String([...value].reduce((sum,c)=>sum+Number(c),0));
  if (op==='parity') return Number(value)%2 ? 'odd' : 'even';
  throw new Error('Unknown transformation');
};
const buildPuzzle = (template,object,room,index) => {
  const value=fact(object,template.field);
  if (value===null) return null;
  const answer=derive(value,template.op);
  const noun=template.field==='word' ? 'printed word' : template.field==='number' ? 'printed number' : template.field==='count' ? 'marked items' : template.field;
  return {
    id:'p'+String(index+1),templateId:template.id,title:template.title,
    roomId:room.id,roomName:room.name,objectId:object.id,objectName:object.name,
    prompt:'Go to the '+room.name+'. Find the '+object.name+'. '+template.instruction,
    hints:[
      'Look closely at the '+object.name+' in the '+room.name+'.',
      'Focus on its '+noun+'.',
      template.op==='copy' ? 'Enter the '+noun+' exactly as you see it.' : 'Apply this rule: '+template.instruction
    ],
    answer,explanation:'The confirmed '+noun+' is '+value+'. The answer is '+answer+'.',
    estimatedMinutes:3
  };
};

/** Compile a deterministic, physically grounded sample game from confirmed facts. */
export function compileGame({house,rooms,objects,seed='houselocked',length=8}={}) {
  const source=house || {rooms,objects};
  if (![5,8,12].includes(length)) throw new RangeError('Length must be 5, 8, or 12.');
  if (!source || !Array.isArray(source.rooms) || !Array.isArray(source.objects)) throw new TypeError('A house needs rooms and objects arrays.');
  const validRooms=source.rooms.filter(validRoom);
  const roomMap=new Map(validRooms.map(room=>[room.id,room]));
  if (roomMap.size!==validRooms.length) throw new Error('Duplicate room IDs.');
  const usable=source.objects.filter(object=>validObject(object,new Set(roomMap.keys())));
  if (new Set(usable.map(object=>object.id)).size!==usable.length) throw new Error('Duplicate object IDs.');
  const candidates=[];
  for (const object of usable) for (const template of TEMPLATE_LIBRARY) {
    const puzzle=buildPuzzle(template,object,roomMap.get(object.roomId),0);
    if (puzzle) candidates.push({template,puzzle});
  }
  if (new Set(candidates.map(item=>item.puzzle.objectId)).size<length) throw new Error('Not enough safe, confirmed objects for this game length.');
  const random=rng(String(seed));
  for (let i=candidates.length-1;i>0;i--) { const j=Math.floor(random()*(i+1)); [candidates[i],candidates[j]]=[candidates[j],candidates[i]]; }
  const chosen=[],usedObjects=new Set(),familyCounts=new Map(),roomCounts=new Map(),usedTemplates=new Set();
  while (chosen.length<length) {
    let best=null,bestScore=-Infinity;
    for (const item of candidates) {
      const p=item.puzzle,family=item.template.family;
      if (usedObjects.has(p.objectId) || usedTemplates.has(p.templateId)) continue;
      const score=100 - (familyCounts.get(family)||0)*20 - (roomCounts.get(p.roomId)||0)*12 + random();
      if (score>bestScore) {best=item;bestScore=score;}
    }
    if (!best) throw new Error('Not enough distinct eligible templates and objects.');
    chosen.push({...best.puzzle,id:'p'+String(chosen.length+1)});
    usedObjects.add(best.puzzle.objectId);
    usedTemplates.add(best.puzzle.templateId);
    familyCounts.set(best.template.family,(familyCounts.get(best.template.family)||0)+1);
    roomCounts.set(best.puzzle.roomId,(roomCounts.get(best.puzzle.roomId)||0)+1);
  }
  const version=hash(JSON.stringify({seed:String(seed),length,puzzles:chosen.map(p=>[p.templateId,p.roomId,p.objectId,p.answer])})).toString(16).padStart(8,'0');
  return {seed:String(seed),length,version,puzzles:chosen};
}
export function verifyAnswer(puzzle,answer) {
  if (!puzzle || typeof puzzle.answer!=='string' || typeof answer!=='string') return false;
  return normalize(answer)===normalize(puzzle.answer);
}
export function getHint(puzzle,level=1) {
  if (!puzzle || !Array.isArray(puzzle.hints)) return '';
  return puzzle.hints[Math.max(0,Math.min(2,Math.trunc(level)-1))] || '';
}
