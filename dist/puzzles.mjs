// Independent floor-seeded environmental puzzles. Never consume combat RNG.
export const PUZZLE_RATE=.12;
export const PUZZLE_FIRST_FLOOR=7;
export const PUZZLE_AUTO_SECONDS=3;
export const puzzleSymbols={
  sun:{name:'Sun',color:'#ffc96b',clue:'the star that lights the day'},
  moon:{name:'Moon',color:'#b7d8ff',clue:'the crescent that lights the night'},
  leaf:{name:'Leaf',color:'#a6dc85',clue:'the part of a tree that falls in autumn'},
  star:{name:'Star',color:'#e2b3ff',clue:'the five-pointed light in the night sky'},
};
function seeded(seed,floor) {
  let s=(seed^Math.imul(floor,0x9e3779b1)^0x5eaf6ab3)>>>0;
  return ()=>{
    s=(s+0x6d2b79f5)>>>0;
    let x=Math.imul(s^(s>>>15),s|1);
    x^=x+Math.imul(x^(x>>>7),x|61);
    return ((x^(x>>>14))>>>0)/4294967296;
  };
}
function shuffled(items,random) {
  const result=[...items];
  for(let i=result.length-1;i>0;i--){
    const j=Math.floor(random()*(i+1));
    [result[i],result[j]]=[result[j],result[i]];
  }
  return result;
}
export function createPuzzle(seed,floor,exit,bossInterval=6) {
  if(floor<PUZZLE_FIRST_FLOOR || floor%bossInterval===0) return null;
  const random=seeded(seed,floor);
  if(random()>=PUZZLE_RATE) return null;
  const kind=random()<.5?'lanterns':'relic';
  const symbols=Object.keys(puzzleSymbols);
  const layout=shuffled(symbols,random);
  const solution=shuffled(symbols,random).slice(0,kind==='lanterns'?3:1);
  return {kind,layout,solution,master:{x:exit.x+2,y:exit.y-1},
    state:'waiting',progress:0,mistakes:0,autoTime:0,hintUsed:false,hint:null};
}
export const puzzleActive=run=>run?.puzzle?.state==='active';
export const puzzleUnlocked=run=>!run?.puzzle || ['solved','rewarded'].includes(run.puzzle.state);
export const puzzleReward=floor=>({gold:30+2*floor,mats:2});
export function puzzleClue(p) {
  return p.kind==='lanterns'
    ? 'The inscription reads: '+p.solution.map(s=>puzzleSymbols[s].name).join(' → ')+'. Light the lanterns in that order.'
    : 'The hidden key lies under the carving of '+puzzleSymbols[p.solution[0]].clue+'.';
}
export function puzzleFeaturePosition(exit,index) {
  const [dx,dy]=[[-3,-3],[3,-3],[-3,3],[3,3]][index];
  return {x:exit.x+dx,y:exit.y+dy};
}
export function beginPuzzle(run) {
  if(run.puzzle?.state!=='waiting') return false;
  run.puzzle.state='active';
  run.message='The Puzzle Master has sealed the exit.';
  run.goal=null;
  run.path=[];
  run.hero.walking=false;
  return true;
}
export function tapPuzzle(run,symbol) {
  const p=run.puzzle;
  if(!puzzleActive(run) || !p.layout.includes(symbol)) return false;
  p.autoTime=0;
  p.hint=null;
  if(symbol===p.solution[p.progress]){
    p.progress++;
    if(p.progress===p.solution.length){
      p.state='solved';
      run.message='Puzzle solved · Exit unlocked!';
      run.goal=null;
      run.path=[];
    } else run.message='Lantern lit · '+p.progress+'/'+p.solution.length;
  } else {
    p.mistakes++;
    p.progress=0;
    run.message=p.kind==='lanterns'?'Wrong order · Lanterns reset. Try again.':'Nothing beneath that carving. Try again.';
  }
  return true;
}
export function puzzleHint(run) {
  const p=run.puzzle;
  if(!puzzleActive(run)||p.hintUsed||!(run.petSkill?.rank>0))return false;
  p.hintUsed=true;
  p.hint=p.solution[p.progress];
  run.message='Your companion found a clue · '+puzzleSymbols[p.hint].name;
  return true;
}
export function advancePuzzle(run,dt) {
  if(!puzzleActive(run)||run.autoRoll===false)return;
  const p=run.puzzle;
  p.autoTime+=dt;
  if(p.autoTime>=PUZZLE_AUTO_SECONDS)tapPuzzle(run,p.solution[p.progress]);
}
export function claimPuzzleReward(run) {
  if(run.puzzle?.state!=='solved')return null;
  run.puzzle.state='rewarded';
  const reward=puzzleReward(run.floor);
  run.gold+=reward.gold;
  run.mats+=reward.mats;
  return reward;
}
// Restore only progress for the exact seed-generated puzzle. Old floors
// with no serialized puzzle stay unchanged, even if now eligible.
export function restorePuzzle(expected,saved) {
  if(saved==null || !expected)return null;
  const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  if(saved.kind!==expected.kind || !same(saved.layout,expected.layout) ||
    !same(saved.solution,expected.solution) || !same(saved.master,expected.master))return null;
  const {state,progress,mistakes,autoTime,hintUsed,hint}=saved;
  if(!['waiting','active','solved','rewarded'].includes(state)||
    !Number.isInteger(progress)||progress<0||progress>expected.solution.length||
    !Number.isSafeInteger(mistakes)||mistakes<0||
    !Number.isFinite(autoTime)||autoTime<0||autoTime>=PUZZLE_AUTO_SECONDS||
    typeof hintUsed!=='boolean'||(hint!==null && (!hintUsed||hint!==expected.solution[progress]))||
    (state==='waiting'&&(progress!==0||mistakes!==0||autoTime!==0||hintUsed))||
    (['waiting','active'].includes(state)===(progress===expected.solution.length)))return null;
  return {...expected,state,progress,mistakes,autoTime,hintUsed,hint};
}
