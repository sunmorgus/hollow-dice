import {puzzleSymbols,puzzleFeaturePosition,puzzleUnlocked} from './puzzles.mjs';
import {regionIndex,nightmare} from './depths.mjs';
import {bestiary} from './bestiary.mjs';
import {elementColors} from './equipment.mjs';
import {drawClearing,CAMP_HEROES} from './camp.mjs?v=201';
import { huskyFor, ACTIONS, BOSS_INTERVAL, SIZE, attackAnimation, stairOpen, skillStats, bearActive, whirlwindActive, SPECIAL_RULES } from './game.mjs?v=214';

// Sprite palettes and pixel-art character data.
const shades = {
  E: '#ff5c30',
  K:'#8d562b', Q:'#d7a04e', U:'#9d5f43', J:'#cf906a', W:'#3d3940', I:'#39272b',
  D: '#37445e', V: '#c3d5ec', B: '#211933', P: '#41295b',
  A: '#113e49', T: '#197984', F: '#52beb7', G: '#eba239',
  S: '#f0a16a', h: '#914b33', H: '#573022', R: '#85341d',
  '.': null, k: '#10191a', a: '#273638', c: '#446361', d: '#a7d5bb',
  m: '#39664a', g: '#6ca068', l: '#a7c475', o: '#c77d44',
  y: '#ffe09a', w: '#e6debf', b: '#5f517c', p: '#a080b5',
  q: '#67778b', v: '#9aabba', u: '#f1f1e9', i: '#8ce4ff',
  C: '#493728', M: '#79543a', N: '#a47750', X: '#968368', Z: '#baa283',
  r: '#8f444b', t: '#b67865', s: '#6e7165', f: '#74d991', j: '#bcf8a6',
};

function reflect(rows) {
  return rows.map(row=>row+[...row].reverse().join(''));
}

const sprites = {
  ...bestiary,
  graveGolem:reflect([
    '......kkkk','..kk.kZZww','.kXXkkXZZX','kZZZXkakkk','kZZXXkayyk',
    'kXXMMkXaaa','kMMkXZXkkX','.kkkXZZXXZ','kXXkXXZXyG','kZXMkXMXGy',
    'kZXMkMMXXG','kMMkkakMMX','.kkkXZXkkk','...kXXMka.',
    '..kZZXXkk.','..kXMMMak.','..kkkkkkk.'
  ]),
  nathan:[
    '......kkkkkkkk.........',
    '....kkKQQQQQKKkk.......',
    '....kKQGKGQGQKKk.......',
    '...kkKQQQQQQQKKkk......',
    '...kkkkKKKKKkkkkk......',
    '....kUJJJJJJJUk........',
    '....kkWkkkkWkkk........',
    '....kwIkkJJkIwkk.......',
    '....kkkkJSSkkkk........',
    '....kWkWkkWkWkk........',
    '.....kWWwwWWkk....kkkk.',
    '.....kkWWWWkk....kqvvqk',
    '...kkkMkkkkMkk...kvuuvk',
    '..kAMMNAAAAMNTkk.kqqqk.',
    '.kFTkMNAGGAMNkTk..kCk..',
    '.kTUkMNATAAMNkUk..kCk..',
    '..kkkMNAGGAMNkUkkkkCk..',
    '....kMMMMMMMMkkkkkkCk..',
    '....kCMMGMMMkk....kCk..',
    '....kNMMkMMNk.....kk...',
    '....kNMMkMMNk..........',
    '...kCCCMkMCCCk.........',
    '...kkkkk.kkkkk.........',
  ],
  druid:[
    '........k.......kk..........',
    '.......kkk.....kkD......k...',
    '.......kDv.....kvvk....kmfk.',
    '.......kDvk...kDvvk...kmjjm.',
    '.......kDvvkkkDvvvk...kmfffk',
    '.......kDqvqqvqvqqk...kmfmm.',
    '.......kDqvvvvvvvvk...kkmkk.',
    '......kDDqkykvvkykqk...kkGk.',
    '......kDvvvvvuqvvvDk....kok.',
    '......kDvvvuuuuqqvvk..k.kHk.',
    '.....kDDDvvvuuuuqkkvDkk.kHk.',
    '.......kqvvvuuukukkDk.k.kok.',
    '........Dkqkqkkukkkkk...kHk.',
    '......kqkqvqkqkkkklm...kkHk.',
    '.....kkqkqkkqkkakmmmkkkohk..',
    '.....kkggkhokhhakkkmmmkhhk..',
    '.....kmggkhhhhhaagkkmkkkkk..',
    '.....kgggghhhhhhagmkk..kHk..',
    '....kmgggmHHyGHHagmk...kok..',
    '....kmggmkkkkGkkkkgkk..kok..',
    '....kmmmmHHHkahhhkggk..kok..',
    '......kkkHoHkkhhhkkkkk.kok..',
    '.......kkHHHkkhhhh.....kHk..',
    '........kkkkkkkkkkkk...kkk..',
  ],
  'druid-bear':[
    '..................................',
    '..................................',
    '..................................',
    '........kkkkkkkkkkkkk.............',
    '.....kkkCCCCCCCCCCCCCkk.kk........',
    '....kCCCMNNNMNCCCCCNCCCkNMMkkk....',
    '..kkCMNNNNNNNMMNNNNNNNNkkCMkkMk...',
    '..kCMNNNNNNMMMMNNNNNNNNkkMMMCkk...',
    '.kkMNNNNNNMMMMMMMNMmMNNCMNkNMCk...',
    '.kCMNNNMMMMMMMMMNMMgmMkCMMMMkCk...',
    '.kCMNMMMMMMMMMMMMMMmMMkMMMMMXXkCk.',
    '.kCMMCCCMMMMMMMMMMMMCkCCMMMMZXXXqk',
    '.kCMCMkMMMCCMMCCMMkkkkCCMMMMXZZkkk',
    '.kCkkkMkMMMMCCMMMMkMMMkCCCMCCCkCCk',
    '..kkMMMMMkMMMMMMMkkNMMMkkCkkkkkk..',
    '..kkNMMCMkCCCCCMMkMMNCMkkk........',
    '..kMMNCCCMkkkCCCCCkMNCCkkk........',
    '...kMNCCCMkCCkkkkkkMNCCkCk........',
    '...kMNCCCkCCCk....kMNCMkCk........',
    '...kMNCCMkCCk.....kMCCMkCk........',
    '...kMCCCMkCCk.....kMCCMkCkkk......',
    '...kMCCMMkkk......kMCCMMkkCk......',
    '..kMCXCXMXk......kMXCXCXMkkk......',
    '...kkkkkkkk.......kkkkkkkk........',
  ],
  knight: [
    '..........kkkkkk..........',
    '.........kDqvvVuk.........',
    '........kDDqqvvVVk........',
    '.......kDDBDqvvVuvk.......',
    '.......kDBDDqqvvVVk.......',
    '.......kDqGGGGyyyyyk......',
    '.......kDGkkkkkykkk.......',
    '.......kDqDqvvqVVvk.......',
    '.......kDBDqkqkVkqk.......',
    '......kTkkBDqDqvvk....kk..',
    '.....kFTTTkkBDqqk....kuk..',
    '....kTAAFTTGyGkk....kuvk..',
    '....kAAqvvqGGoDk...kuvqk..',
    '...kTAqVVvqDqvvk..kuvqk...',
    '...kTAkDqDkqDqDkkGvvqk....',
    '..kTAAkqvvkGGyGkqkGkk.....',
    '..kAAAkDDDDqDDqkqGk.......',
    '..kAAkqvvqDkqvqkk.k.......',
    '..kkk.kDDqkkDDqk..........',
    '.....kDqvvkkDqvvk.........',
    '.....kkkkkkkkkkkk.........',
  ],
  amazon: [
    '.....kkk..kkkkkk..........',
    '....kGyGkkyyyyyGk.........',
    '...kGyyGGyywwyyyGk........',
    '...kGyGGoyyGyyyyyGk.......',
    '..kGyGGkoGyyGoGyyGk.......',
    '..kGGo.koGyGSSSoSGk..Gy...',
    '..koGk.kGoGSStSkSk...s.G..',
    '..koGk.koGyySSSSSk...s..o.',
    '..koGk..koGytSSSk....s..G.',
    '...ko..kkkogtmmk.....s...G',
    '....k.kllggggggkk....s...y',
    '..u.u.kgmggGygmSSkkkSS...G',
    '...qs.kmgggmomkttHHHtt...G',
    '...HHkkmgSSgoGk......s..G.',
    '...HokagttHGGok......s..o.',
    '...HHkgmHHgmgmk......s.G..',
    '....kmmggmgmmgk......Gy...',
    '...kmmmkStkkSSk...........',
    '...kkkkkHok.kHok..........',
    '......kHHotkHHGok.........',
    '......kkkkkkkkkkk.........',
  ],
  barbarian: [
    '.......kkkkkk.............',
    '......kttSSSSk............',
    '.....khtSSSSSSk...........',
    '.....khtSSSSSwSk..........',
    '.....khtSSSSSSSk...kk.kk..',
    '.....kRRoorrSRRk..kvukuvk.',
    '.....kRoSwkSSwkk.kqvVkvuvk',
    '.....kRooStSSSRk.kqvvGqvvk',
    '....kwkRoRRRRok..kDqvHqvqk',
    '...kwwvRoooRook...kqkokqk.',
    '..kwvssRRooooRkk...kHk.k..',
    '..kvwtttRRoRRtSSk..kHk....',
    '..khSSSttoGhttSSkkkGok....',
    '..ktSSthotthhktSSHHStk....',
    '..khtthGohhtSk.kkkoHk.....',
    '...kHGGHoGGyGk...kHk......',
    '...kHHHkrRrRRrk..kk.......',
    '...kSttkrRrkrRk...........',
    '....kkkhtkkhtk............',
    '.....kHHok.kHok...........',
    '....kHHGokkHHGok..........',
    '....kkkkkkkkkkkk..........',
  ],
  necromancer: [
    '..........kkkkk...........',
    '.........kpbbppk..........',
    '........kpbPbbppk.........',
    '.......kbbPBPPbbpk....f...',
    '......kbPPBPbbPPbpk..ff..f',
    '......kPBPPbkkkkkkk..jff.f',
    '.....kbPBPkwvwwwvk..fjfjff',
    '.....kPBPBkvkkwkkk..fjufjf',
    '.....kPBPBkwfjkfjk...fjff.',
    '....kbPBPBkvwwkwwk...kGok.',
    '....kPPBPBBkvvwvk.....Hk..',
    '....kbbPPBPBkwwkk....kGk..',
    '.....kppbbPPGyGpbk...kHk..',
    '....kbPPbbpboGoBPpkkkwvk..',
    '....kPBPpbbPPGoBPBPkvvwk..',
    '...kPBBPBPpbPBoPBPk..kHk..',
    '...kBBPPBPbbPBGPPk...kHk..',
    '..kbBPBPBPPbPBoPbbk..kHk..',
    '..kBPPBPBPbbPBoBPpk..kGk..',
    '..kPBBPBPbbPBPGPPbbk.kHk..',
    '..kkkPPBbbPBBPoPPBpk.kHk..',
    '.....kkkkkkkkkkkkkkk..k...',
  ],
  husky: [
    '..............k....k.......',
    '.............kDk..kDk......',
    '.............kvrkkqqk......',
    '..kkkk.......kvtrDqDqk.....',
    '.kvuuuk......kqvDqDDqvk....',
    'kuvkkuk.....kqDqqvuuvqk....',
    'kuqk.kk.....kDqvuuikkvuk...',
    'kvDk........kqvuuuiFuuuvkkk',
    '.kvDkkkkkkkkqvuuuuuuuuuvkkk',
    '.kuvqDDDDDqqvuuuuvkkvvuvvk.',
    '..kvDqqDDqqqvuuuuuuvkkkkk..',
    '...kDqvvvvvvuERRREEk.......',
    '...kqvuuuuuuuuGGuk.........',
    '...kvuuukkkvuvyyuk.........',
    '..kvuqvk...kvukvuk.........',
    '..kukkvk...kukkvuk.........',
    '..kuukvuk..kuukvuk.........',
    '..kkkkkkk..kkkkkkk.........',
  ],
  beagle: [
    '...............kkkkkk.....',
    '.kk...........koSSSSok....',
    'kuuk.........khoooouSok...',
    'kwuk........kHhhHokuwok...',
    '.kok........kHhhHoGuwuk...',
    '.kook......kHHhhHkuyukkik.',
    '..khkkkkkkkkHhhhHuuuuukkkk',
    '..khoBBBBBBkHhhHuwuuuuukk.',
    '..koBBBBBBBokHHkwwukkkkk..',
    '..koBBBBBBooTkkTTTk.......',
    '..kSohhhooouwuGyGk........',
    '..kSouswwuuuuuuyuk........',
    '..kSoukkkkkwwukwuk........',
    '..kwukwk..kwukkwuk........',
    '..kuukwuk.kuukkuuk........',
    '..kkkkkkk.kkkkkkkk........',
  ],
  beagleFace: reflect([
    '.........kkkkk',
    '.......kkoSSSS',
    '.....kkhoooSSu',
    '....khhHooooSu',
    '...kHhhHoooouw',
    '..kHohHHooSSuu',
    '.kHohhHhoooSuu',
    '.kHohhHokkkouu',
    'kHohhhHokukkuu',
    'kHohhhHokGkkuu',
    'kHohhhHookkuuu',
    'kHhhhhHooowuuu',
    'kHhhhhHouwuukk',
    '.kHhhHkuuuukkk',
    '.kHHHHkuukuuuk',
    '..kkkk.kuukkkB',
    '........kuurEE',
    '.......kTkkuur',
    '......kTTTTkkk',
    '.....khoTTTTGG',
    '....khoouuukGy',
    '....kBhouuwkGG',
    '....kBBouuwukk',
    '....kBBouwuuuu',
  ]),
  demonFace: reflect([
    '....k.........',
    '...kyk........',
    '...kGk........',
    '..kyok........',
    '..kGhk...k..kk',
    '..koHkk.kGkkGo',
    'k.kHHhkkGEoGRE',
    'kykkhRRoESGGSS',
    '.kGoRRoGGGyGoo',
    'k.kRoGySooGooG',
    'kGkRGykkyGSSSo',
    '.koRokGkGkoyGG',
    'k.kRokykGkGSSy',
    'kGkEoGkkkoGyhh',
    '.koRoSSGGyGkGG',
    'kGkHoGGyyyyyyy',
    '.koHkkHHHhhHkk',
    '..kRHBGSSyyyyS',
    '.kRkkBRRooSSoo',
    '..k.kRBRkRrHrH',
    '...kGkHBkrBkrB',
    '..kERkkBkbBkbB',
    '.kRRRRGkkBBkrB',
    'kREoRRoGGkkGkk',
    'kRoGRRREoGGyGG',
    'kRRRRHHRRBkyyk',
  ]),
  demon: [
    '...................k............',
    '..................kyk...........',
    '..................kGk....k......',
    '.................kyoHk..kGk.....',
    '................k.kohkkkoHk.....',
    '...............kykkRRRoGGGkk....',
    '................kGoRoGGyyGook...',
    '..kk..........kkkRoGykkyGSSGok..',
    '.kGk.........kGkREookGkGkoGyykk.',
    'kEok.......k..kRRoSSkykGkGokGyk.',
    'kRk......kkykkGHRoGyykkkyyyyyyyk',
    'kHk....kkGkRRoRHBkHhhHHHHHkkkkk.',
    'kRk...kGkRoEEoRRBBRRGGSSSSSSok..',
    'kEokkkRRRoGGGRoRHkrBkRkrRkrBk...',
    '.kEoRREoGooRREoRRGkBkrBkrBkk....',
    '..kRRooRRRGooRRooRGkkBkBBk......',
    '...kHHRRkooRRRoGRRoGkkkkk.......',
    '....kkRRoRRHoooRRRoRGyyk........',
    '....kRoGGRHhhSSShkRRoGk.........',
    '....kRookkGGSSSyGkRoRok.........',
    '.....kHok.kkkkkkk.kHhHk.........',
    '....kRRHk.........kRoRk.........',
    '...kGooRkk........kHooRkk.......',
    '...kykykyk........kykykyk.......',
    '...kkkkkkk........kkkkkkk.......',
  ],
  thteve: [
    '....kk..............kk....',
    '...kDqk............kqDk...',
    '...kDvvk..........kvvDk...',
    '..kDvuuvk........kvuuvDk..',
    '..kqurHuvkkkkkkkkvuHruqk..',
    '..kquttvDqqqqqqqqDvttuqk..',
    '..kqvtqDDDDqqqqDDDDqtvqk..',
    '..kqDqDDDDDqvvqDDDDDqDqk..',
    '..kqDDqvvvDquuqDvvvqDDqk..',
    '.kvDDqvuuvvuuuuvvuuvqDDvk.',
    '.kqDvukkkkuuuuuukkkkuvDqk.',
    '.kvquukuikuuuuuukiukuuqvk.',
    'kqvuuukFFkuuvvuukFFkuuuvqk',
    'kvuuvvvkkuuuvvuuukkvvvuuvk',
    '.kvuuuuuuuukkkkuuuuuuuuvk.',
    '..kvuuuukuukkkkuukuuuuvk..',
    '...kvuuuukkkBBkkkuuuuvk...',
    '....kvuuuukrEErkuuuuvk....',
    '.....kqvuuukrrkuuuvqk.....',
    '.....kRkvuuukkuuuvkRk.....',
    '....kqERkkkkkkkkkkREqk....',
    '...kDvERRRRGyyGRRRREvDk...',
    '..kDqvvuuukGyyGkuuuvvqDk..',
    '..kqvuuuuuukGGkuuuuuuvqk..',
  ],
  chest: [
    '..kkkkkkkkk..',
    '.kyGGyyyGGyk.',
    'kGohGooGhoGGk',
    'kyrhGoRGhRoyk',
    'kGhhGhhGhhRGk',
    'kGyGGyyyGGyGk',
    'kHhHkykykHhHk',
    'kGoHkGGGkHoGk',
    'kGhhHkkkHhhGk',
    'kGoooooooooGk',
    'kkkkkkkkkkkkk',
  ],
  emptyChest: [
    '..kkkkkkkkk..',
    '.kGGoooooGGk.',
    '.koHHHHHHHok.',
    '.koHBBBBBHok.',
    '.kohHHHHHhok.',
    '.kHHHHHHHHHk.',
    'kGoooooooooGk',
    'kHBBBBBBBBBHk',
    'koHHHsssHHHok',
    'koHHHkkkHHHok',
    'kHhhHHHHHhhHk',
    'kkkkkkkkkkkkk',
  ],
  locked: [
    '...kkkkkkkkk...',
    '..kqvvvvvvvqk..',
    '.kvqDDDDDDDqvk.',
    'kqDkBBkkkBBkDqk',
    'kvDkBkqBqkBkDvk',
    'kvDkBkqBqkBkDvk',
    'kqDkkGyyyGkkDqk',
    'kvDkkGGkGGkkDvk',
    'kqDkkGokoGkkDqk',
    'kDDkkHHHHHkkDDk',
    'kqDkBBBBBBBkDqk',
    'kvqvDDDDDDDvqvk',
    'kDDqqqqqqqqDDDk',
    'kkkkkkkkkkkkkkk',
  ],
  descend: [
    '...kkkkkkkkk...',
    '..kqvvvvvvvqk..',
    '.kvqDDDDDDDqvk.',
    'kqDkBBBfBBBkDqk',
    'kiTkBBBjBBBkTik',
    'kqDkfjfjfjfkDqk',
    'kTDkBfjjjfBkDTk',
    'kiTkBBfjfBBkTik',
    'kqDkBBBfBBBkDqk',
    'kTDkTTTTTTTkDTk',
    'kiTkdddddddkTik',
    'kvqvTTTTTTTvqvk',
    'kDDdddddddddDDk',
    'kkkkkkkkkkkkkkk',
  ],
  skull: [
    '........kkkkk.',
    '.k..k..kvwwwuk',
    '.kvvk..kwkkwkk',
    '..kkvvkvwkkskk',
    '.ksskkwkvswwwk',
    'kBkksskkkswkk.',
    '.kkkkkkkkkkkkk',
  ],
  sconce: [
    '....kkk...',
    '...kvqqk..',
    '.kkyGGGykk',
    '.kDkoookDk',
    '..kkHHHkk.',
    '...kqDqk..',
    '...kGoGk..',
    '....kDk...',
    '....kkk...',
  ],
  banner: [
    'kkkkkkkkkkk',
    'GyGGyyyGGyG',
    'kkRrRRRrRkk',
    '.kGrRRRrGk.',
    '.korRyRrok.',
    '.korGyGrok.',
    '.korGyGrok.',
    '.korRyRrok.',
    '.koryyyrok.',
    '.korRyRrok.',
    '.korRRRrok.',
    '.kGrRRRrGk.',
    '.kRGRRRGRk.',
    '..kRGGGRk..',
    '...kRGRk...',
    '....kGk....',
    '.....k.....',
  ],
  crown: [
    '.........y........',
    '..y.....kGk.....y.',
    '.kGk...kGyGk...kGk',
    '.kGGkkkGyyyGkkkGGk',
    '..kGyGGyGRGyGGyGk.',
    '..kGyoGyRERyGoyGk.',
    '..kGoooGoRoGoooGk.',
    '..kGGGGGGGGGGGGGk.',
    '..koyGGyyuyyGGyok.',
    '..kHoooooooooooHk.',
    '...kkkkkkkkkkkkk..',
  ],
  oak: [
    '....kmmmk....',
    '..kmggllgk...',
    '.kggllggggkk.',
    '.kmggggmgllgk',
    'kmmgmmglgggmk',
    'kmgggmmggmmmk',
    'kmmgmkmmmgmmk',
    '.kmmHmmHhmmk.',
    '..kkkHhHkkk..',
    '....kHhHk....',
    '....kHHHk....',
    '...kkHHHkk...',
  ],
  crystals: [
    '.......i....',
    '......iui...',
    '.....iuiF...',
    '..i..iVFq...',
    '.iui.iVFq.i.',
    '.ivFqiFFqiui',
    '.ivFqVFqiVFq',
    '..qFqVFqVFqD',
    '..qvFqFqFqD.',
    '.kDqFFqFqDk.',
    '..kkDDDDkk..',
  ],
  basalt: [
    '......kk....',
    '.....kDqk...',
    '....kqRDk...',
    '..kkqDEDDkk.',
    '.kDqDEoEDqDk',
    '.kqDEGGEDDDk',
    'kDDRGyGooDDk',
    'kDBEoGGREDBk',
    'kBBRRERDDBBk',
    '.kBBBBBBBBk.',
    '..kkkkkkkk..',
  ],
  column: [
    '.kHHHHHHHHHk.',
    'kswwwwwwwwwsk',
    '.ksooooowssk.',
    '..kHHGyyHHk..',
    '...kswowok...',
    '...kswowok...',
    '...ksHosok...',
    '...kswHsok...',
    '...kswowok...',
    '..kswwwsssk..',
    '.kHHGGGGHHHk.',
    'kkkkkkkkkkkkk',
  ],
  grate: [
    '...kkkkkkk...',
    '..kDqqqqqDk..',
    '.kqDkDkDkDqk.',
    '.kDkDkDkDkDk.',
    '.kDkDkDkDkDk.',
    '.kDkDkDkDkDk.',
    '.kDkDkDkDkDk.',
    '.kDkDkDkDkDk.',
    '.kDkDkDkDkDk.',
    'kDqqqqqqqqqDk',
    'kkkkkkkkkkkkk',
  ],
  ember: [
    '..RRR..',
    '.REGoR.',
    'REGyyER',
    'RGyuyGR',
    'REyyGER',
    '.RGEER.',
    '..RRR..',
  ],
  soul: [
    '..mmm..',
    '.mffgm.',
    'mfjjjfm',
    'mfjujfm',
    'mgjjjgm',
    '.mffgm.',
    '..mmm..',
  ],
  moss: [
    '........k..kkk....',
    '.....kkklkklgk....',
    '....kglglkgmk.....',
    '.....kmmgmk.kkk...',
    '....kkglggkklggk..',
    '..kkggllglggmmgkk.',
    '.kmgljlgllglggllgk',
    '.kmgllggggggmggggk',
    'kmmggmkkyykkmkyykk',
    'kmgmmmkGyGkmkGykmk',
    'kmmgmgmkkkggmkkgmk',
    'kammmgggkwkkkwkgmk',
    '.kammggggmmwmmgmk.',
    '..kkammmmmmmmmak..',
    '...kmggkkkammgk...',
    '..kkkkkk..kkkkkk..',
  ],
  bat: [
    '...kk...............kk...',
    '..kbpk.............kpbk..',
    '.kppbk...k.....k...kbppk.',
    'kbPbbpk.kpk...kpk.kpbbPbk',
    'kPBPpbpkbRpk.kpRbkpbbPBPk',
    'kBPPBPbbkbrbbbbrkbbPBPBBk',
    'kBPBPPbPkPbbpbPPkPbPPBPBk',
    'kkBBkPBkBBkyBBkyBkkBPkBkk',
    '.kBk.kBkBPkGkkkGPk.Bk.k..',
    '..k...kkBPBuwkuPBk..k....',
    '.......kkPBkrrkBk........',
    '.........kPoGok..........',
    '.........koGyGk..........',
    '..........kyyk...........',
    '...........kk............',
  ],
  bone: [
    '......kkkkkkkk.........',
    '.....ksvwwwwwwk........',
    '....kswwuwwwwuwk.......',
    '....kswwwwswwwwk.......',
    '....kvwkkkwwkkwk.......',
    '....kswkEkwwkEwk.......',
    '.....kswwwkkwwk......k.',
    '......kkwkwkwk......kvk',
    '...kkkkrswwwskk....kuvk',
    '..kqvvqkrRRrrrkk..kuvqk',
    '.kvVvvDkkwwwwkqvkkuvqk.',
    '.kDqqqDkwswwswkkuvqk...',
    '.kGyyyGkakwwkakGvvk....',
    '.kGDDDGkwwwwwwkwGk.....',
    '.kGDwDGkHHGGHHkkok.....',
    '.kGDwDGksswwssk..k.....',
    '..kGDGkkswkkswk........',
    '...kGkkswk.kswk........',
    '....kkvwwkkkvwwk.......',
    '.....kkkkk.kkkkk.......',
  ],
  archer: [
    '........kkkkkk............',
    '......kkRRrrrRk...........',
    '.....kRRrEErrrRk..........',
    '....kBRrRrrrRRRRk...GG....',
    '...kBRRrRBkkkkkkk...s.o...',
    '...kBRRRBkBkEyBk....s..o..',
    '...kBBRRBkkkBBkk....s...G.',
    '..kBBBRRrRRRRRk.....s...o.',
    '.E.EkBRRrEERRkk.....s....G',
    '.o.okBRDDRRRGDkkkkkGok...y',
    '..HHkBkqvDkHDDDDqqqvvGEEEy',
    '..HHkBRDqvqkGGkkkkkGok...G',
    '..HHkBRBDqDkHk......s...o.',
    '..kkBRRHHHGGHk......s...G.',
    '..kBBRRRRBRRRk......s..o..',
    '.kBRRBBBRBRRBk......s.o...',
    '.kBBkkDDqkkDDk......GG....',
    '.kk.kHDqk.kDHk............',
    '....kHHHkkkHHHk...........',
    '....kkkkk.kkkkk...........',
  ],
  caller: [
    '...f.....k.....f.....f...',
    '...jf...kFk...fj....j.f..',
    '...kfk.kFTTk.kfk...fjjff.',
    '...kvkkiFFikkvk...kfjujfk',
    '....kvTFTTTTvk....kvfjfvk',
    '....kATkkkkkTk.....kvfvk.',
    '...kATkfjkjfkTk.....kGk..',
    '...kAAkkkkkkkAk.....kHk..',
    '..kTTAkvwkwvkATk....kGk..',
    '.kiFFTAkkwkkaTFik...kHk..',
    '.kFTAAFTTGiGTTAAk...kok..',
    '..kTABATAGGGAATBk.kkkvk..',
    '..kABBTTAjfGABATkkvwwvk..',
    '.kTABAvkTGGTABBATTkkkHk..',
    '.kAABvwkAGAATBAABk..kGk..',
    '.kBBAkkTAGBAATkBBk..kHk..',
    'kTBBAATBGABBBTk.k...kok..',
    'kABBAATBGABBBATk....kHk..',
    'kBBBATBBGBABBBATk...kHk..',
    'kBBATBBTGTABBBATk...kHk..',
    '.kATkBATkTBAkBBTk...kGk..',
    '.kTk.kTk.kTk.kkk....kkk..',
    '..k...k...k..............',
  ],
  king: [
    '.........G..........',
    '....y...kyk...y.....',
    '....Gk.kGyGk.kG.....',
    '....kGkGyEyGkGk.....',
    '....kGyyyGyyyGk.....',
    '....koGGGEGGGGk.....',
    '....kBDDDDDDDqk.....',
    '....kBDkEykkEyk.....',
    '....kBDBkkDDkkk.....',
    '..kkkBDDBkDDkDkkk...',
    '.koGGkBBDBBBDkGyGk..',
    'kGyyoGkkDDDkkGyyyGk.',
    'kGDDDGrrGyGrrGDDDGk.',
    '.kDqDkrRGBGRrkDqDk..',
    '.kRRDqDRoGoRDDqDRk..',
    '.kRkDDkDqGqDDkDDkRk.',
    'kRRRkGHHGyGHHGkkRRk.',
    'kRRrGGDRoGoRDDGrrRk.',
    'kBRrGDDRRGRRDDGrrRBk',
    'kBRGkqDkRGRkDqkGrRBk',
    'kBGkDDqkRRRkqDDkGRBk',
    'kGkDqqqkkkkkqqqDkGGk',
    'kk.kkkkk...kkkkk.kkk',
  ],
  ash: [
    '...........E........',
    '.......E...yE.......',
    '.......oE.EyE..E....',
    '...E...EyoEGoEEG....',
    '...oE.EkyGEyGkk.....',
    '...kDkkDDqDqDDk.....',
    '...kqDDqqDDDDqqk....',
    '....kDDDBEEBEEBk....',
    '....kBBDBkyBkyBk....',
    '..kkkDDDBBDBDBk.k...',
    '.kqvvDDkBDBDBkDqvk..',
    'kqDqDDqDkkEkkDqDqDk.',
    'kDDkEDDDkEyEkDDkEDk.',
    '.kDEkDDDBEyEBDDEkDk.',
    'kDqqDkBDBBEBDBkDqqDk',
    'kqDDEkDDDDDDDDkEDDDk',
    'kBDEBkBBkkBkkBkBEDBk',
    '.kBBkkDEDDkDDEkkBBk.',
    '....kqDDqDkDqDDk....',
    '....kDDDBk.kBDDDk...',
    '...kBDEDDk.kDDEDk...',
    '...kkkkkkk.kkkkkk...',
  ],
  spore: [
    '.........kkkk.......',
    '.......kkrwwrkk.....',
    '.....kkrErrrrErkk...',
    '....krwwrrEwrrrErk..',
    '...krrrwrrwwrErwwrk.',
    '..krwrrrrErrrrrwwrrk',
    '..kRRRrRRRRRrRRRRRRk',
    '...kswwwwswwswwwssk.',
    '....kkmmakkkkmmkk...',
    '.....kamkfjkkjfk....',
    '...kkkamkkkkkkmkk...',
    '..klllgkmwkkwmkglk..',
    '.kglggmgkmmgmkgmgmk.',
    '.kmgmmmgGjlgGkmmmgk.',
    '..kmmgmkgmmmgkggmk..',
    '..kgllgkHGGGHkgllgk.',
    '..kggmmkggmggkmmggk.',
    '...kkkagmkakmgakkk..',
    '.....kmmmk.kmmmk....',
    '....kmggmk.kmggmk...',
    '....kkkkkk.kkkkkk...',
  ],
};

const TILE = 25;
const garyScale = 1.2;
const garyPoses = new WeakMap();
const half = Math.ceil(sprites.demon[0].length*garyScale/2)+2;
const head = Math.ceil(sprites.demon.length*garyScale)+3;
// Follower poses follow the same routes as the hero without affecting combat.
function clear(map,left,top,right,bottom) {
  if (left<0 || top<0 || right>SIZE || bottom>SIZE) return false;
  for (let j=top; j<bottom; j++)
    for (let i=left; i<right; i++)
      if (!map[j*SIZE+i]) return false;
  return true;
}
function fitsGary(map,x,y) {
  return clear(map,Math.floor((x-half)/TILE),Math.floor((y-head)/TILE),
               Math.ceil((x+half)/TILE),Math.ceil((y+3)/TILE));
}

// The trail tracks feet. Fit the entire sprite, including the highest
// walking frame and the shadow, inside nearby walkable tiles.
export function garyPose(map,pose) {
  const x = Math.round(pose.x*TILE), y = Math.round(pose.y*TILE);
  if (fitsGary(map,x,y)) return pose;
  let best = Infinity, px = x, py = y;
  const col = Math.floor(pose.x), row = Math.floor(pose.y);
  // Two tiles span a corridor. Allow a third tile so movement along
  // the corridor stays continuous as the sprite crosses a tile seam.
  for (let left=col-1; left<=col; left++) {
    for (let top=row-2; top<=row; top++) {
      if (left<0 || top<0) continue;
      const cx = Math.max(left*TILE+half,x);
      const cy = Math.max(top*TILE+head,y);
      for (let right=left+2; right<=Math.min(left+3,SIZE); right++) {
        const ax = Math.min(cx,right*TILE-half);
        for (let bottom=top+2; bottom<=Math.min(top+3,SIZE); bottom++) {
          const ay = Math.min(cy,bottom*TILE-3);
          const distance = (ax-x)**2+(ay-y)**2;
          if (distance>=best || !clear(map,left,top,right,bottom)) continue;
          best=distance;
          px=ax;
          py=ay;
        }
      }
    }
  }
  return {...pose,x:px/TILE,y:py/TILE};
}
// A new nearest safe point can be across a corner. Walk toward it on
// simulation ticks, sliding along the free axis until the turn clears.
export function advanceGaryPose(run,dt,trail=huskyFor(run).pose) {
  const {map}=run;
  const target=garyPose(map,trail);
  let pose=garyPoses.get(map);
  if (!pose) {
    pose={...target,stride:0};
    garyPoses.set(map,pose);
    return pose;
  }
  const dx=target.x-pose.x, dy=target.y-pose.y;
  const distance=Math.hypot(dx,dy);
  const step=Math.min(10*dt,distance*.36);
  let mx=0, my=0;
  if (distance>.015) {
    const x=pose.x+dx*step/distance, y=pose.y+dy*step/distance;
    const fits=(a,b)=>fitsGary(map,Math.round(a*TILE),Math.round(b*TILE));
    if (fits(x,y)) {
      mx=x-pose.x;
      my=y-pose.y;
    } else {
      // Use the full stride on the free axis to reach narrow doorways.
      const sx=Math.sign(dx)*Math.min(Math.abs(dx),step);
      const sy=Math.sign(dy)*Math.min(Math.abs(dy),step);
      if (sx && fits(pose.x+sx,pose.y)) mx=sx;
      else if (sy && fits(pose.x,pose.y+sy)) my=sy;
      else if (fits(x,pose.y)) mx=x-pose.x;
      else if (fits(pose.x,y)) my=y-pose.y;
    }
  }
  pose.x+=mx;
  pose.y+=my;
  if (Math.abs(dx)>.18 && mx) pose.facing=Math.sign(dx);
  const moved=Math.hypot(mx,my);
  pose.walking=moved>.002;
  pose.stride+=moved*3.6;
  return pose;
}

const floorLayers = new WeakMap();
// Only offset the sprite in close quarters. Combat keeps its true melee reach.
const allyPoses = new WeakMap();
const slideSteps = Array.from({length:16},(_,i) => [Math.cos(i*Math.PI/8),Math.sin(i*Math.PI/8)]);
export function allyPose(run,husky) {
  return allyPoses.get(run.ally) ?? advanceAllyPose(run,0,husky);
}

// Update at simulation speed so slower displays and faster playback follow the same path.
export function advanceAllyPose(run,dt,husky = huskyFor(run).pose) {
  const {ally,hero,map} = run;
  const last = allyPoses.get(ally);
  const previous = last ?? ally;
  function clear(x,y) {
    return x >= 0 && y >= 0 && x < SIZE && y < SIZE && map[Math.floor(y)*SIZE+Math.floor(x)]
      && (Math.abs(x-hero.x) >= 1.8 || y <= hero.y-2.45 || y >= hero.y+1.55)
      && (Math.abs(x-husky.x) >= 1.52 || Math.abs(y-husky.y) >= 1.5);
  }
  function approach(x,y) {
    if (!last) return {x,y,vx:0,vy:0,facing:ally.facing};
    const dx = x-last.x, dy = y-last.y;
    const distance = Math.hypot(dx,dy);
    const limit = dt*11;
    const t = Math.min(1,limit/(distance || 1));
    const nx = last.x+dx*t, ny = last.y+dy*t;
    let px = nx, py = ny;
    if (!clear(nx,ny)) {
      // Slide along the nearest free edge. Prefer the current turn direction.
      let best = clear(last.x,last.y) ? distance**2 : Infinity;
      if (Number.isFinite(best)) { px = last.x; py = last.y; }
      for (const [ux,uy] of slideSteps) {
        const tx = last.x+ux*limit;
        const ty = last.y+uy*limit;
        if (!clear(tx,ty)) continue;
        const score = (x-tx)**2+(y-ty)**2 - 2*((tx-last.x)*last.vx+(ty-last.y)*last.vy);
        if (score < best) { best = score; px = tx; py = ty; }
      }
    }
    const vx = px-last.x, vy = py-last.y;
    // Small side steps shouldn't flip the sprite back and forth.
    const heading = .75*(last.heading ?? 0)+.25*vx;
    return {x:px,y:py,vx,vy,heading,facing:Math.abs(heading) > .045 ? Math.sign(heading) : last.facing,
      hidden:!clear(px,py)};
  }
  if (clear(ally.x,ally.y)) {
    const pose = approach(ally.x,ally.y);
    allyPoses.set(ally,pose);
    return pose;
  }
  let best = Infinity, px = ally.x, py = ally.y;
  function consider(x,y) {
    if (!clear(x,y)) return;
    const cost = (x-ally.x)**2+(y-ally.y)**2 + .55*((x-previous.x)**2+(y-previous.y)**2);
    if (cost < best) { best = cost; px = x; py = y; }
  }
  for (const anchor of [hero,husky]) {
    const dx = anchor === hero ? 1.81 : 1.53;
    const top = anchor.y-(anchor === hero ? 2.46 : 1.51);
    const bottom = anchor.y+(anchor === hero ? 1.56 : 1.51);
    consider(anchor.x-dx,ally.y);
    consider(anchor.x+dx,ally.y);
    consider(ally.x,top);
    consider(ally.x,bottom);
    for (const x of [anchor.x-dx,anchor.x+dx]) {
      consider(x,top);
      consider(x,bottom);
    }
  }
  if (!Number.isFinite(best)) {
    for (let i=-5;i<=5;i+=.5) {
      consider(hero.x+i,hero.y-2.5);
      consider(hero.x+i,hero.y+1.6);
      consider(hero.x-1.85,hero.y+i);
      consider(hero.x+1.85,hero.y+i);
    }
  }
  const pose = approach(px,py);
  allyPoses.set(ally,pose);
  return pose;
}

const floorThemes = [
  {kind:'dungeon',stone:['#302b3d','#3a3248','#352e43','#3c334c'],mortar:'#251f31',
    edge:'#574665',detail:'#b19378',wall:'#242737',lamp:['#d27a3b','#ffdea0','#ffab5445']},
  {kind:'dungeon',stone:['#382645','#442a56','#492f5c','#412b52'],mortar:'#281b39',
    edge:'#694981',detail:'#a987bd',wall:'#291e3b',lamp:['#58b872','#dcf8b8','#84dc8555']},
  {kind:'lava',stone:['#34292e','#3d2e32','#46333a','#3d3036'],mortar:'#211d26',
    edge:'#76504b',detail:'#e59563',wall:'#3a2229',shade:'#30101a99'},
  {kind:'grove',stone:['#8f7d50','#958458','#a08e60','#96855b'],mortar:'#434c2c',
    edge:'#78804c',detail:'#b1b775',wall:'#293e26',backdrop:'#202f23',shade:'#10291a70'},
  {kind:'ruins',stone:['#5a4939','#65503d','#5f4c39','#6e5740'],mortar:'#44362e',
    edge:'#927251',detail:'#d7b577',wall:'#453529',lamp:['#cd913d','#fff0af','#ffc66945']},
  {kind:'ice',stone:['#344c5d','#3d5668','#415c6c','#3b5265'],mortar:'#263d51',
    edge:'#6a91a2',detail:'#b1dce3',wall:'#27394b',backdrop:'#1d3041',shade:'#101e397a'},
];

const landscapes=[
  floorThemes[0],
  {...floorThemes[3],stone:['#344337','#304436','#3b4834','#364330'],shade:'#0a251ab0',
    lamp:['#79c74c','#ecfaac','#8ae94b54']},
  {...floorThemes[2],lamp:['#fe4d26','#ffdb70','#ff512759']},
  {...floorThemes[5],lamp:['#4cbcf0','#efffff','#46c6ff5a']},
  {...floorThemes[1],kind:'abyss',shade:'#1f0929bc',lamp:['#bb63fa','#ffdaff','#d061ff59']}
];
// Dungeon tiles, props, and arena scenes.
function drawDepthTile(box,left,top,variation,theme) {
  const ink = (x,y,w,h,color) => box(left+x,top+y,w,h,color);
  ink(0,0,TILE,TILE,theme.stone[variation%4]);
  switch (theme.kind) {
    case 'abyss':
      ink(0,0,2,TILE,theme.mortar);
      ink(0,0,TILE,2,theme.mortar);
      for(let i=0;i<4;i++){
        ink(3+i*3,9-i*2,3,2,theme.edge);
        ink(12+i*3,3+i*2,3,2,theme.edge);
      }
      if(variation%3===0){ink(10,10,5,7,'#271936');ink(12,11,2,4,'#b579cb');}
      break;
    case 'lava': {
      // Irregular plates with occasional hot seams.
      const seam = variation%5 === 0 ? theme.detail : theme.mortar;
      const offset = variation%9+4;
      ink(0,0,TILE,2,theme.edge);
      ink(offset,2,2,8,seam);
      ink(offset,10,7,2,seam);
      ink(offset+5,12,2,13,theme.mortar);
      ink(1,18,8,1,theme.edge);
      break;
    }
    case 'grove':
      // Worn paths, with grass and flowers breaking through.
      ink(3+variation%7,6,9,3,'#ad9b6c');
      ink(9,17,7,2,'#b6a67a');
      if (variation%3 !== 0) {
        ink(1,19,8,5,'#697746');
        ink(3,16,2,6,theme.edge);
      }
      if (variation%4 === 0) {
        ink(19,3,2,5,'#586641');
        ink(18,2,4,2,'#e2c388');
      }
      break;
    case 'ruins':
      // Broad sandstone blocks with remnants of a blue border.
      ink(0,0,TILE,2,theme.mortar);
      ink(0,14,TILE,2,theme.mortar);
      ink(variation%13+4,2,2,12,theme.mortar);
      ink(0,2,TILE,1,theme.edge);
      if (variation%3 === 0) {
        ink(3,18,19,3,'#547972');
        ink(5+variation%10,18,3,3,theme.detail);
      }
      break;
    case 'ice':
      // Frosted edges and sharp blue fracture lines.
      ink(0,0,TILE,2,theme.edge);
      ink(3,3,2,7,theme.detail);
      ink(5,10,9,2,theme.mortar);
      ink(14,11,2,8,theme.mortar);
      ink(16,18,9,2,theme.edge);
      if (variation%4 === 0) ink(18,4,4,3,theme.detail);
      break;
    default:
      // Offset masonry and worn corners.
      ink(0,0,TILE,2,theme.mortar);
      ink(0,8,TILE,1,theme.mortar);
      ink(0,17,TILE,1,theme.mortar);
      ink((variation%3)*7+4,2,1,6,theme.mortar);
      ink(12,9,1,8,theme.mortar);
      ink(5,18,1,7,theme.mortar);
      ink(3,3,8,1,theme.edge);
      if (variation%7 === 0) ink(15,13,7,2,theme.detail);
  }
}

function prop(ctx,key,x,y,scale = 2) {
  const image = spriteImage(key,scale,1,0,false);
  ctx.drawImage(image,Math.round(x-image.width/2),Math.round(y-image.height/2));
}

function drawBorderTile(ctx,box,left,top,variation,theme,aboveFloor) {
  const ink = (x,y,w,h,color) => box(left+x,top+y,w,h,color);
  const detail = key => prop(ctx,key,left+12,top+12);
  if (theme.kind === 'lava') {
    if (aboveFloor) {
      ink(0,18,TILE,7,theme.mortar);
      ink(0,18,TILE,2,theme.edge);
    }
    if (variation%7 === 0) detail('basalt');
    return;
  }
  ink(0,0,TILE,TILE,theme.wall);
  if (theme.kind === 'grove') {
    if (variation%3 !== 0) detail('oak');
    else {
      ink(2,16,8,4,'#4e6839');
      ink(16,5,6,5,'#536d3c');
      ink(19,5,2,3,'#879b56');
    }
    return;
  }
  if (theme.kind === 'ice') {
    ink(0,3,TILE,3,'#415c76');
    ink(0,16,TILE,2,'#597f95');
    if (aboveFloor || variation%4 === 0) detail('crystals');
    return;
  }
  ink(0,0,TILE,3,theme.edge);
  ink(0,11,TILE,2,theme.mortar);
  ink(10+variation%4,5,2,6,theme.mortar);
  ink(4,13,2,10,theme.mortar);
  ink(0,21,TILE,2,theme.edge);
  ink(0,23,TILE,2,theme.mortar);
  if (aboveFloor && theme.lamp && variation%5 === 0) return;
  if (theme.kind === 'ruins' && variation%3 === 0) detail('column');
  else if (aboveFloor && variation%7 === 0) detail('grate');
}

function drawThrone(ctx,box,room,throne) {
  const x = Math.round(throne.x*TILE), y = Math.round(throne.y*TILE);
  const dx = Math.sign(room.x+.5-throne.x), dy = Math.sign(room.y+.5-throne.y);
  // A runner leads from the dais toward the center, clear of the stairwell.
  for (let i=0;i<132;i+=4) {
    const stripe = (width,color) => box(x+dx*i-(dy ? width/2 : 0),
      y+dy*i-(dx ? width/2 : 0),dy ? width : 4,dx ? width : 4,color);
    stripe(56,'#381d2b');
    stripe(50,'#b78246');
    stripe(46,'#72253b');
    stripe(36,i%24 ? '#8c3042' : '#a75145');
  }
  const slab = (width,top,height,color) => box(x-width/2,y+top,width,height,color);
  slab(116,-8,28,'#1b1622');
  slab(110,9,6,'#775459');
  slab(104,-12,22,'#402835');
  slab(100,2,4,'#b27847');
  slab(84,-88,84,'#241522');
  slab(76,-84,76,'#d19246');
  slab(70,-80,70,'#542139');
  slab(62,-76,66,'#8a2a42');
  for (let i=-2;i<=2;i++) for (let j=0;j<4;j++) {
    box(x+i*12-2,y-70+j*14+Math.abs(i%2)*6,4,4,'#c77d44');
  }
  prop(ctx,'crown',x,y-88,2);
  slab(88,-24,16,'#ba4754');
  slab(88,-18,10,'#662437');
  slab(84,-8,4,'#e3a74f');
  for (const side of [-1,1]) {
    const post = x+side*40;
    box(post-6,y-86,12,86,'#291827');
    box(post-4,y-82,8,76,'#98613b');
    box(post-2,y-82,3,76,'#edb653');
    for (const top of [-86,-30]) {
      box(post-8,y+top,16,12,'#6e3e30');
      box(post-6,y+top,12,8,'#de9940');
      box(post-3,y+top-3,6,6,'#ffe29a');
    }
  }
}

function drawArena(ctx,box,room,throne) {
  const left = room.left*TILE+12;
  const top = room.top*TILE+12;
  const right = (room.left+room.width)*TILE-12;
  const bottom = (room.top+room.height)*TILE-12;
  const cut = 36;
  const corners = [
    [left+cut,top],[right-cut,top],[right,top+cut],[right,bottom-cut],
    [right-cut,bottom],[left+cut,bottom],[left,bottom-cut],[left,top+cut],
  ];
  ctx.beginPath();
  ctx.moveTo(...corners[0]);
  for (const corner of corners.slice(1)) ctx.lineTo(...corner);
  ctx.closePath();
  ctx.fillStyle = '#61283838';
  ctx.fill();
  ctx.strokeStyle = '#2c1928';
  ctx.lineWidth = 9;
  ctx.stroke();
  ctx.strokeStyle = '#ae7949';
  ctx.lineWidth = 3;
  ctx.stroke();
  for (const [x,y] of corners) {
    box(x-4,y-4,8,8,'#e0af68');
    box(x-2,y-2,4,4,'#602e37');
  }

  const center = Math.floor((left+right)/2);
  if (throne) drawThrone(ctx,box,room,throne);
  else prop(ctx,'crown',center,top+42,3);
  for (const x of [left+cut+12,right-cut-12]) {
    prop(ctx,'banner',x,top+24);
    prop(ctx,'banner',x,bottom-24);
  }
}

function terrainLayer(run,theme) {
  const cached = floorLayers.get(run.map);
  if (cached) return cached;
  const surface = document.createElement('canvas');
  surface.width = surface.height = SIZE*TILE;
  const ctx = surface.getContext('2d');
  const torches = [];
  function box(x,y,w,h,color) {
    ctx.fillStyle = color;
    ctx.fillRect(x,y,w,h);
  }
  const walkable = (x,y) => x >= 0 && x < SIZE && y >= 0 && y < SIZE && run.map[y*SIZE+x];
  if (theme.backdrop) box(0,0,surface.width,surface.height,theme.backdrop);
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const left = x*TILE;
      const top = y*TILE;
      const variation = ((x*253+y*379+run.seed) ^ (x*y*17)) >>> 0;
      if (walkable(x,y)) {
        drawDepthTile(box,left,top,variation,theme);
        for (let i = 0; i < 6; i++) {
          const f = (variation + i*157) >>> 0;
          box(left+2+f%21,top+2+(f>>>6)%21,1+(f%2),1,i%2 ? '#ffffff0f' : '#100d1d28');
        }
        if (theme.kind !== 'grove' && !walkable(x,y-1)) box(left,top,TILE,4,'#100e1e6e');
        continue;
      }
      const aboveFloor = walkable(x,y+1);
      if (!aboveFloor && !walkable(x,y-1) && !walkable(x+1,y) && !walkable(x-1,y)) continue;
      drawBorderTile(ctx,box,left,top,variation,theme,aboveFloor);
      if (theme.lamp && aboveFloor && variation%5 === 0) {
        const halo = theme.lamp[2];
        prop(ctx,'sconce',left+12,top+17,1);
        torches.push({x:left+12,y:top+12,phase:variation%11});
        const glow = ctx.createRadialGradient(left+12,top+12,1,left+12,top+12,29);
        glow.addColorStop(0,halo);
        glow.addColorStop(1,halo.slice(0,7)+'00');
        box(left-17,top-17,58,58,glow);
      }
    }
  }
  if (run.floor % BOSS_INTERVAL === 0) drawArena(ctx,box,run.rooms.at(-1),run.enemies.find(e => e.kind === 'boss')?.throne);
  const layer = {surface,torches};
  floorLayers.set(run.map,layer);
  return layer;
}

// Swap just the six-pixel-wide flame. Each pose uses the normal sprite cache.
const staffFrames = [
  sprites.necromancer,
  ...[
    ['....f.','...f..','...ff.','.ffjf.','..fjff','.fjjjf','..fuf.','.fjff.'],
    ['......','......','.f....','..f.f.','.ffjf.','fjjjff','.fujf.','.fjff.'],
    ['......','.f....','..f...','..ff..','..fjff','.fjjf.','fjujf.','.fjff.'],
  ].map(flame => sprites.necromancer.map((row,y) =>
    y >= 1 && y <= 8 ? row.slice(0,20) + flame[y-1] : row)),
];
const staffCycle = [0,1,0,2,3,1,3,0,2,0,3,2];

// The gem is centered on the original two highlight pixels (columns 24–25,
// row 3). Use the sprite's actual origin and facing so the light follows attacks.
export function drawDruidGemGlow(ctx,left,top,scale,facing,elapsed=0) {
  const pulse=(Math.sin(elapsed*1.82)+1)/2;
  const centerX=left+(facing<0?3:25)*scale;
  const centerY=top+4*scale;
  const radius=5+Math.round(pulse*3);
  const alpha=n=>Math.round(n).toString(16).padStart(2,'0');
  for (const [r,color] of [[radius,'#3b82f6'+alpha(12+pulse*14)],
    [radius-2,'#7dd3fc'+alpha(19+pulse*20)]]) {
    for(let y=-r;y<=r;y++){
      const w=Math.round(Math.sqrt(r*r-y*y));
      ctx.fillStyle=color;
      ctx.fillRect(Math.round(centerX-w*scale),Math.round(centerY+y*scale),(2*w+1)*scale,scale);
    }
  }
  // Bright core stays the size of the gem rather than lighting the whole hero.
  ctx.fillStyle=pulse>.65?'#eaf6ff':'#b8e0ff';
  ctx.fillRect(Math.round(left+(facing<0?2:24)*scale),Math.round(top+3*scale),2*scale,scale);
}
const spriteImages = new Map();
// Build the contrast rim once per hero pose, including mirrored attacks.
const heroRims = new WeakMap();
// Cached sprite, portrait, and lighting layers.
function rimFor(image) {
  let rim = heroRims.get(image);
  if (rim) return rim;
  rim = document.createElement('canvas');
  rim.width = image.width+4;
  rim.height = image.height+4;
  const ctx = rim.getContext('2d');
  ctx.drawImage(image,0,2);
  ctx.drawImage(image,4,2);
  ctx.drawImage(image,2,0);
  ctx.drawImage(image,2,4);
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = '#ffe39a';
  ctx.fillRect(0,0,rim.width,rim.height);
  heroRims.set(image,rim);
  return rim;
}

const lightingLayers = new WeakMap();
const effectImages = new Map();
const combatFont = '14px "Hollow Pixel", monospace';

function actorStatus(item) {
  const inPoison=item.zones?.some(z=>z.type==='poison' && z.delay<=0 && z.life>0
    && Math.hypot(item.x-z.x,item.y-z.y)<=z.radius);
  return {poison:!!(item.poisonTicks>0 || item.venom?.ticks>0 || item.blight?.ticks>0 || item.novaPoison?.ticks>0 || item.sick>0 || inPoison),
    ice:item.frozen>0 || item.chill>0,stun:item.stun>0 || item.stagger>0};
}

function spriteImage(key,scale,facing,hue,hit,frame = 0,status = '') {
  const cacheKey = [key,scale,facing < 0,hue || 0,hit,frame,status].join(',');
  const cached = spriteImages.get(cacheKey);
  if (cached) return cached;
  const sway = key==='demon' ? frame : 0;
  const rows = frame && !sway ? staffFrames[frame] : sprites[key];
  const columns = Math.max(...rows.map(row => row.length));
  const image = document.createElement('canvas');
  const pad = sway ? 2 : 0;
  image.width = (columns+pad*2)*scale;
  image.height = rows.length*scale;
  const ctx = image.getContext('2d');
  if (hue) ctx.filter = `hue-rotate(${hue}deg)`;
  if (hit) ctx.filter = hue ? ctx.filter+' brightness(1.6)' : 'brightness(1.6)';
  for (let line=0;line<rows.length;line++) {
    for (let col=0;col<rows[line].length;col++) {
      const color = shades[rows[line][col]];
      if (!color) continue;
      ctx.fillStyle = color;
      const x = facing < 0 ? rows[0].length-1-col : col;
      // Counter-swing the curled tail and rock the shoulders over planted feet.
      const offset = !sway ? 0 : col<5 && line<14 ? -sway*(line<12 ? 2 : 1) : col<9 || line>=20 ? 0 : sway;
      ctx.fillRect((x+pad+offset)*scale,line*scale,scale,scale);
    }
  }
  if (status) {
    // Tint only opaque sprite pixels; retain the pose and original shading.
    ctx.filter='none';
    ctx.globalCompositeOperation='source-atop';
    ctx.fillStyle=status==='ice'?'#83dfff99':'#83dc4199';
    ctx.fillRect(0,0,image.width,image.height);
    ctx.globalCompositeOperation='source-over';
  }
  // Bound memory across long runs with many enemy color variants.
  if (spriteImages.size >= 96) spriteImages.delete(spriteImages.keys().next().value);
  spriteImages.set(cacheKey,image);
  return image;
}

export function drawEnemyPortrait(canvas,type,boss) {
  drawPortrait(canvas,type.sprite,type.hue,boss);
}

export function drawClassPortrait(canvas,classId) {
  drawPortrait(canvas,classId);
}

function drawPortrait(canvas,key,hue,boss = false) {
  const ctx = canvas.getContext('2d');
  const {width,height} = canvas;
  const image = spriteImage(key,4,1,hue,false);
  const top = Math.floor((height-image.height)/2)+(boss ? 5 : 0);
  ctx.clearRect(0,0,width,height);
  ctx.drawImage(image,Math.floor((width-image.width)/2),top);
  if (boss) {
    const x = Math.floor(width/2);
    ctx.fillStyle = '#ffc578';
    ctx.fillRect(x-5,top-5,10,2);
    for (const dx of [-5,-1,3]) ctx.fillRect(x+dx,top-8,2,3);
  }
}

function effectImage(text,color) {
  const key = color+'|'+text;
  const cached = effectImages.get(key);
  if (cached) return cached;
  if (document.fonts && !document.fonts.check('14px "Hollow Pixel"',text)) return null;
  const image = document.createElement('canvas');
  const ctx = image.getContext('2d');
  ctx.font = combatFont;
  ctx.textAlign = 'center';
  const metrics=ctx.measureText(text);
  // Size the cached bitmap to the actual glyph ink plus the 3px outline.
  const ascent=Math.ceil(metrics.actualBoundingBoxAscent ?? 12);
  const descent=Math.ceil(metrics.actualBoundingBoxDescent ?? 4);
  image.width=Math.ceil(Math.max(metrics.width,2*(metrics.actualBoundingBoxLeft??0),2*(metrics.actualBoundingBoxRight??0)))+4;
  image.height=Math.max(4,ascent+descent+4);
  image.combatBaseline=ascent+2;
  ctx.font = combatFont;
  ctx.textAlign = 'center';
  ctx.strokeStyle = '#10191b';
  ctx.lineWidth = 3;
  ctx.fillStyle = color;
  ctx.strokeText(text,image.width/2,image.combatBaseline);
  ctx.fillText(text,image.width/2,image.combatBaseline);
  if (effectImages.size >= 96) effectImages.delete(effectImages.keys().next().value);
  effectImages.set(key,image);
  return image;
}

// Combat labels share the same floating-text layer. Reserve a rectangle for
// each label so simultaneous damage, elemental effects and nearby hits remain legible.
export function combatTextPlacement(occupied,x,y,w,h,width,height) {
  const scale=Math.min(1,(width-4)/w,(height-4)/h);
  if (!(scale>0)) return null;
  w=Math.max(1,Math.floor(w*scale));
  h=Math.max(1,Math.floor(h*scale));
  const gap=1,edge=2;
  const clampX=n=>Math.max(edge,Math.min(width-w-edge,Math.round(n)));
  const clampY=n=>Math.max(edge,Math.min(height-h-edge,Math.round(n)));
  const left=clampX(x-w/2),top=clampY(y);
  const fits=r=>!occupied.some(o=>r.x<o.x+o.w+gap && r.x+r.w+gap>o.x &&
    r.y<o.y+o.h+gap && r.y+r.h+gap>o.y);
  const ys=[...new Set([top,...occupied.flatMap(o=>[clampY(o.y-h-gap),clampY(o.y+o.h+gap)])])]
    .sort((a,b)=>Math.abs(a-top)-Math.abs(b-top)||a-b);
  const xs=[...new Set([left,...occupied.flatMap(o=>[clampX(o.x-w-gap),clampX(o.x+o.w+gap)])])]
    .sort((a,b)=>Math.abs(a-left)-Math.abs(b-left)||a-b);
  // Keep text horizontally centered above its subject whenever possible.
  for (const px of xs) for (const py of ys) {
    const rect={x:px,y:py,w,h};
    if (fits(rect)) {occupied.push(rect);return rect;}
  }
  return null; // Extremely crowded frames cannot fit another readable label.
}

function lightingLayer(canvas,shade) {
  const radius = Math.ceil(Math.max(canvas.width,canvas.height)*.64);
  const cached = lightingLayers.get(canvas);
  if (cached?.radius === radius && cached.shade === shade) return cached;
  const image = document.createElement('canvas');
  image.width = image.height = radius*2;
  const ctx = image.getContext('2d');
  const glow = ctx.createRadialGradient(radius,radius,12,radius,radius,radius);
  glow.addColorStop(0,'#e4bd9b22');
  glow.addColorStop(.48,'#121e2600');
  glow.addColorStop(1,shade);
  ctx.fillStyle = glow;
  ctx.fillRect(0,0,image.width,image.height);
  const layer = {image,radius,shade};
  lightingLayers.set(canvas,layer);
  return layer;
}

const lavaPatterns = new WeakMap();

function lavaPattern(ctx) {
  const cached = lavaPatterns.get(ctx);
  if (cached) return cached;
  const image = document.createElement('canvas');
  image.width = image.height = TILE*6;
  const texture = image.getContext('2d');
  texture.fillStyle = '#a6412f';
  texture.fillRect(0,0,image.width,image.height);
  for (let row=0;row<6;row++) {
    for (let col=0;col<6;col++) {
      const x = col*TILE;
      const y = row*TILE;
      const offset = (row*17+col*13+row*col*3)%14;
      texture.fillStyle = '#bd4e31';
      texture.fillRect(x,y+offset,TILE,8);
      texture.fillStyle = '#e96c3b';
      texture.fillRect(x,y+offset+2,16,3);
      texture.fillStyle = '#f18742';
      texture.fillRect(x+10,y+offset+5,15,2);
      texture.fillStyle = '#762b2a';
      texture.fillRect(x+3,y+22,10,2);
      if (offset%4 === 0) {
        texture.fillStyle = '#ffb64f';
        texture.fillRect(x+14,y+offset+2,5,2);
      }
    }
  }
  const pattern = ctx.createPattern(image,'repeat');
  lavaPatterns.set(ctx,pattern);
  return pattern;
}

// The Puzzle Master's room props use the same carvings in the dungeon and
// the large touch-friendly puzzle panel.
function puzzleFeature(ctx,x,y,kind,symbol,lit=false,scale=1) {
  const color=puzzleSymbols[symbol]?.color??'#d9d4cf';
  const box=(dx,dy,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(Math.round(x+dx*scale),Math.round(y+dy*scale),w*scale,h*scale)};
  if(lit){box(-10,-11,20,21,color+'19');box(-8,-9,16,17,color+'29');}
  if(kind==='lanterns'){
    box(-5,-8,10,15,'#131924');box(-4,-7,8,13,'#745644');
    box(-3,-5,6,9,lit?color:'#303843');box(-6,-9,12,2,'#27222e');
    box(-6,6,12,2,'#27222e');box(-1,-11,2,2,'#9b7959');
    if(lit)box(-2,-3,3,5,'#fff4c2');
  }else{
    box(-7,-7,14,15,'#131924');box(-6,-6,12,13,'#655970');
    box(-5,-5,10,10,'#3e4056');box(-6,6,12,1,'#a498a5');
  }
  const glyph={
    sun:['..x..','.xxx.','xxxxx','.xxx.','..x..'],
    moon:['.xx..','xx...','xx...','xxx..','.xxx.'],
    leaf:['...xx','..xxx','.xxx.','xxx..','x....'],
    star:['..x..','..x..','xxxxx','.xxx.','.x.x.'],
  }[symbol];
  if(glyph)glyph.forEach((row,j)=>[...row].forEach((v,i)=>{if(v==='x')box(i-2,j-3,1,1,lit?'#fff3c1':color)}));
}
function puzzleMaster(ctx,x,y,scale=1) {
  const box=(dx,dy,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(Math.round(x+dx*scale),Math.round(y+dy*scale),w*scale,h*scale)};
  box(-8,3,16,3,'#171722');
  box(-7,-7,14,11,'#241c36');box(-5,-10,10,13,'#644978');
  box(-4,-11,8,3,'#9271a6');box(-4,-6,8,5,'#151c23');
  box(-2,-5,1,1,'#ffd88a');box(2,-5,1,1,'#ffd88a');
  box(-5,0,10,4,'#524366');box(-1,0,2,4,'#d3ad64');
  box(8,-9,2,14,'#8b694a');box(7,-11,4,3,'#eace8a');
}
export function drawPuzzleIcon(canvas,kind,symbol,lit) {
  const ctx=canvas.getContext('2d');
  ctx.clearRect(0,0,48,48);
  puzzleFeature(ctx,24,24,kind,symbol,lit,2);
}
export function drawPuzzlePortrait(canvas) {
  const ctx=canvas.getContext('2d');
  ctx.clearRect(0,0,48,48);
  puzzleMaster(ctx,23,28,2);
}

export function drawScene(canvas,run,camera,time,enemyType,reducedMotion = false,pet='husky') {
  const ctx = canvas.getContext('2d');
  const {width,height} = canvas;
  ctx.imageSmoothingEnabled = false;
  const hero = run?.hero;
  const origin = {x:Math.round(camera.x-width/2),y:Math.round(camera.y-height/2+8)};
  function box(x,y,w,h,color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x),Math.round(y),w,h);
  }
  function worldDie(x,y,face,progress,color='#ffe3ab',size=18) {
    const p=reducedMotion?1:Math.max(0,Math.min(1,progress));
    const bounce=(1-p)*Math.sin(p*Math.PI*2);
    const settled=p<.85?1+Math.floor(p*12)%6:face;
    ctx.save();
    ctx.translate(x+Math.round(8*bounce),y-Math.round(10*(1-p)));
    ctx.rotate(-2.25*(1-p)+.35*bounce);
    const h=size/2;
    box(-h,-h,size,size,'#23162c');box(-h+2,-h+2,size-4,size-4,color);
    const step=size>=24?6:4,dot=size>=24?4:3;
    for(const n of [[4],[0,8],[0,4,8],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]][settled-1])
      box((n%3-1)*step-dot/2,(Math.floor(n/3)-1)*step-dot/2,dot,dot,'#391e42');
    ctx.restore();
  }
  const region=regionIndex(run?.floor??1);
  const theme=landscapes[region];
  if (theme.kind === 'lava') {
    ctx.save();
    ctx.translate(-origin.x,-origin.y);
    box(origin.x,origin.y,width,height,lavaPattern(ctx));
    ctx.restore();
  } else box(0,0,width,height,theme.backdrop ?? '#100e19');
  if (!hero) return;
  const terrain = terrainLayer(run,theme);
  ctx.drawImage(terrain.surface,-origin.x,-origin.y);
  if(nightmare(run.floor))box(0,0,width,height,'#12052366');
  if (theme.lamp) {
    const [flame,core] = theme.lamp;
    const beat = reducedMotion ? 0 : Math.floor(time*8);
    for (const torch of terrain.torches) {
      const x = torch.x-origin.x;
      const y = torch.y-origin.y;
      if (x < -8 || x > width+8 || y < -8 || y > height+8) continue;
      const frame = reducedMotion ? 1 : ((beat+torch.phase)*7)%5;
      const lean = frame%3-1;
      const rise = frame%2;
      box(x-4,y-4,9,5,flame);
      box(x-3,y-7,6,5,flame);
      box(x-1+lean,y-10-rise,3,5,flame);
      box(x+3,y-6+lean,2,5,flame);
      box(x-2,y-3,5,4,core);
      box(x+lean,y-6-rise,2,5,core);
      if (frame === 3) box(x-4,y-11,1,2,core);
    }
  }

  function coordinates(item) {
    return [Math.round(item.x*TILE-origin.x),Math.round(item.y*TILE-origin.y)];
  }
  function visible(item) {
    const x = item.x*TILE-origin.x;
    const y = item.y*TILE-origin.y;
    return x >= -100 && x <= width+100 && y >= -100 && y <= height+120;
  }
  const [hx,hy] = coordinates(hero);
  const shade = theme.shade ?? '#0b1019c9';
  const light = lightingLayer(canvas,shade);
  const lightLeft = hx-light.radius;
  const lightTop = hy-light.radius;
  ctx.drawImage(light.image,lightLeft,lightTop);
  if (lightLeft > 0) box(0,0,lightLeft,height,shade);
  if (lightTop > 0) box(0,0,width,lightTop,shade);
  if (lightLeft+light.image.width < width) box(lightLeft+light.image.width,0,width-lightLeft-light.image.width,height,shade);
  if (lightTop+light.image.height < height) box(0,lightTop+light.image.height,width,height-lightTop-light.image.height,shade);
  // Camera-relative motes keep atmosphere independent of combat RNG.
  const motes=['#ffcf8266','#bdee7870','#ff905f99','#b9f3ff99','#dcb0ff88'];
  const t=reducedMotion?0:time;
  for(let i=0;i<28;i++){
    const x=(i*137+Math.sin(i+t*.6)*9+width)%width;
    const y=(i*79+(region===3?1:-1)*t*(8+i%11)%height+height)%height;
    box(x,y,region===2?2:3,region===2?4:2,motes[region]);
  }
  for(const z of hero.zones??[]){
    const [x,y]=coordinates(z),r=z.radius*TILE;
    const color=({ice:'#91eaff',poison:'#b0e36c',rift:'#db8aff'})[z.type]??'#fe835c';
    ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);
    ctx.fillStyle=color+(z.delay>0?'22':'60');ctx.fill();
    ctx.strokeStyle=color;ctx.lineWidth=2;ctx.stroke();
    if(z.delay>0){
      ctx.beginPath();ctx.arc(x,y,r*Math.min(1,z.delay),0,2*Math.PI);ctx.stroke();
    }
  }
  function health(x,y,ratio,color) {
    box(x-14,y,28,5,'#10191b');
    if (ratio > 0) box(x-13,y+1,Math.ceil(26*ratio),3,color);
  }

  function drawAttack(x,y,attack,scale) {
    const progress = attack.time / attack.duration;
    const angle = Math.atan2(attack.dy,attack.dx);
    const size = scale / 2;
    ctx.save();
    ctx.globalAlpha = Math.min(1,(1-progress)*2.4);
    if (attack.kind === 'spell') {
      const radius = (reducedMotion ? 14 : 8+progress*16)*size;
      for (let i=0;i<8;i++) {
        const turn = i*Math.PI/4 + (reducedMotion ? 0 : progress*.6);
        box(x+Math.cos(turn)*radius-1,y-3+Math.sin(turn)*radius*.48,3,3,
          i%2 ? '#62c38e' : '#c7fac1');
      }
    } else if (['fireball','green-fire','bow','nature'].includes(attack.kind)) {
      const reach = (reducedMotion ? 8 : 5+progress*14)*size;
      for (let i=-1;i<=1;i++) {
        const spread = angle+i*.45;
        box(x+Math.cos(spread)*reach-1,y-13+Math.sin(spread)*reach-1,3,3,
          attack.kind === 'green-fire' ? (i === 0 ? '#d9ffaf' : '#60dc91')
            : attack.kind === 'nature' ? (i===0?'#e8ff95':'#86be50') : attack.kind === 'bow' ? '#e5d1a4' : i === 0 ? '#fff2ae' : '#f08040');
      }
    } else {
      const slash = attack.kind === 'slash' || attack.kind === 'claw';
      const axe = attack.kind === 'axe';
      const sweep = reducedMotion ? 0 : (progress-.35)*1.5;
      const radius = (axe ? 23 : slash ? 20 : 15)*size;
      const weight = axe ? 4 : slash ? 3 : 2;
      const edge = axe ? '#f1e3d1' : slash ? '#fff0be' : '#ffaf9d';
      const trail = slash ? '#d09557' : '#a65257';
      for (let i=-4;i<=4;i++) {
        const arc = angle+sweep+i*.17;
        const px = x+Math.cos(arc)*radius;
        const py = y-12*size+Math.sin(arc)*radius*.72;
        box(px-weight/2,py-weight/2,weight+1,weight,Math.abs(i) < 3 ? edge : trail);
      }
    }
    ctx.restore();
  }

  let bossBounds;
  function sprite(item,key,scale,bob,face,hue,position = item) {
    const [x,y] = coordinates(position);
    if (x < -60 || x > width+60 || y < -10 || y > height+100) return;
    box(x-10,y-1,20,3,'#141e22');
    const rows = sprites[key];
    const silhouette = rows[0].length;
    const attack = attackAnimation(item);
    const progress = attack ? attack.time / attack.duration : 1;
    const recoil = !attack || reducedMotion ? 0 : (1-progress)**2*scale;
    const direction = attack && Math.hypot(attack.dx,attack.dy);
    const push = attack?.kind === 'fireball' ? -1.5 : 2.5;
    const shiftX = direction && attack.kind !== 'spell' ? attack.dx/direction*recoil*push : 0;
    const shiftY = direction && attack.kind !== 'spell' ? attack.dy/direction*recoil*push : 0;
    const facing = attack && Math.abs(attack.dx) > .06 ? Math.sign(attack.dx) : face;
    const top = y-rows.length*scale+bob+shiftY;
    const frame = key === 'necromancer' && !reducedMotion
      ? staffCycle[Math.floor(time*9) % staffCycle.length]
      : key==='demon' && item.walking && !reducedMotion ? Math.round(Math.sin(item.stride)) : 0;
    // Scale whole pixels from the source sprite for crisp companion art.
    const status=actorStatus(item);
    const image = spriteImage(key,key === pet ? 1 : scale,facing,hue,item.hit > 0,frame,status.ice?'ice':status.poison?'poison':'');
    const left = Math.round(x+shiftX-(key===pet ? image.width : silhouette)*scale/2);
    const row = Math.round(top);
    if (item.kind === 'boss') {
      bossBounds = {left,top:row,right:left+image.width,bottom:row+image.height};
    } else if (item === hero && bossBounds && left < bossBounds.right && left+image.width > bossBounds.left
        && row < bossBounds.bottom && row+image.height > bossBounds.top) {
      ctx.drawImage(rimFor(image),left-2,row-2);
    }
    if (key === pet) ctx.drawImage(image,left,row,Math.round(image.width*scale),Math.round(image.height*scale));
    else ctx.drawImage(image,left,row);
    if (key==='druid') drawDruidGemGlow(ctx,left,row,scale,facing,reducedMotion?0:time);
    const spriteWidth=key===pet?image.width*scale:image.width;
    if(status.poison){
      // Bubbles and a sickly ground haze remain readable on green enemies too.
      box(x-spriteWidth*.4,y-3,spriteWidth*.8,5,'#83dc4155');
      for(let i=0;i<5;i++){
        const p=reducedMotion ? .45 : ((time*.65+i*.21)%1);
        const px=left+(i+.5)*spriteWidth/5;
        box(px,row+image.height*(1-p),4,4,i%2?'#d2ff91':'#7cdb41');
        box(px+1,row+image.height*(1-p)-2,2,2,'#e5ffb8');
      }
    }
    if(status.ice){
      // Frozen foes sit inside a faceted ice shell; chilled heroes keep moving.
      const right=left+spriteWidth+3;
      if(item.frozen>0){
        ctx.save();ctx.beginPath();
        for(const [i,[px,py]] of [[left-4,row+9],[left+5,row-5],[right-9,row-8],[right+2,row+6],
          [right,y-5],[right-8,y+3],[left+4,y+3],[left-5,y-6]].entries()){
          if(i===0)ctx.moveTo(px,py);else ctx.lineTo(px,py);
        }
        ctx.closePath();ctx.fillStyle='#a5efff22';ctx.fill();
        ctx.strokeStyle='#a5efff';ctx.lineWidth=2;ctx.stroke();
        ctx.beginPath();ctx.moveTo(left+5,row-5);ctx.lineTo(left+10,y-5);
        ctx.lineTo(right-8,y+3);ctx.moveTo(right-9,row-8);ctx.lineTo(right-14,y-4);
        ctx.strokeStyle='#dcfbff88';ctx.stroke();ctx.restore();
      }
      for(let i=0;i<3;i++){
        const px=left+spriteWidth*(i+.5)/3;
        const py=row+8+(reducedMotion?i*9:(time*12+i*17)%Math.max(12,image.height-10));
        box(px-4,py,9,2,'#edffff');box(px,py-4,2,10,'#edffff');
      }
    }
    if(status.stun)for(let i=0;i<3;i++){
      const a=i*Math.PI*2/3+(reducedMotion?0:time*3);
      box(x+Math.cos(a)*15-2,row-9+Math.sin(a)*4,5,4,'#ffe78e');
    }
    if (attack) drawAttack(x,y,attack,scale);
    return {x,y:top};
  }

  const [ex,ey] = coordinates(run.exit);
  const open = stairOpen(run);
  prop(ctx,open ? 'descend' : 'locked',ex,ey);
  if (run.puzzle && run.puzzle.state!=='rewarded') {
    const p=run.puzzle;
    p.layout.forEach((symbol,i)=>{
      const feature=puzzleFeaturePosition(run.exit,i);
      if(!visible(feature))return;
      const [x,y]=coordinates(feature);
      puzzleFeature(ctx,x,y-8,p.kind,symbol,p.solution.slice(0,p.progress).includes(symbol),1);
    });
    if(visible(p.master) && !puzzleUnlocked(run)){
      const [x,y]=coordinates(p.master);
      puzzleMaster(ctx,x,y-8,2);
      box(x-2,y-38,4,4,'#ffdc87');
      box(x-2,y-31,4,3,'#ffdc87');
    }
  }
  for (const chest of run.chests) {
    if (!visible(chest)) continue;
    const [x,y] = coordinates(chest);
    prop(ctx,chest.opened ? 'emptyChest' : 'chest',x,y-8);
  }
  for (const body of run.corpses) {
    if (body.time <= 0 || !visible(body)) continue;
    const [x,y] = coordinates(body);
    const success = body.roll >= 4;
    const color = success ? ACTIONS[run.classId][2] : '#c1b5af';
    const pulse = reducedMotion ? 0 : Math.round(2*Math.sin(time*12));
    ctx.globalAlpha = Math.min(1,body.time*3);
    prop(ctx,'skull',x,y-5);
    if (success) {
      if (run.classId === 'amazon') {
        for (const dx of [-6,0,6]) {
          box(x+dx-2,y-14+pulse,5,12,'#ed5622');
          box(x+dx-1,y-9-pulse,3,8,color);
        }
      } else if (run.classId === 'knight') {
        box(x-1,y-24+pulse,3,12,color);
        box(x-5,y-21+pulse,11,3,color);
      } else if (run.classId === 'necromancer') {
        prop(ctx,'soul',x,y-20+pulse);
      } else {
        for (const side of [-1,1]) for (const n of [11,16])
          box(x+side*(n+pulse),y-13,2,10,color);
      }
    }
    if (!body.roll) {
      ctx.globalAlpha = 1;
      continue;
    }
    worldDie(x,y+9,body.roll,(3-body.time)/.9,color);
    ctx.globalAlpha = 1;
  }
  for (const item of run.enemies) {
    if (!item.rising || !visible(item)) continue;
    const [x,y] = coordinates(item);
    const progress = 1-item.rising/.95;
    const radius = Math.round(8+progress*15);
    ctx.save();
    ctx.globalAlpha = Math.min(1,item.rising*2);
    ctx.beginPath();
    ctx.ellipse(x,y-2,radius,Math.round(radius*.42),0,0,Math.PI*2);
    ctx.strokeStyle = '#9cf9ac';
    ctx.lineWidth = 2;
    ctx.shadowColor = '#61eea6';
    ctx.shadowBlur = 10;
    ctx.stroke();
    for (let i=0;i<7;i++) {
      const shift = ((i*13)%27)-13;
      const rise = (progress*38+i*7)%36;
      box(x+shift,y-5-rise,2,3,i%2 ? '#9bffc2' : '#55bd91');
    }
    ctx.restore();
  }
  const {pose:trail} = huskyFor(run);
  const husky = pet==='demon' ? (garyPoses.get(run.map) ?? advanceGaryPose(run,0,trail)) : trail;
  const entities = [husky,...run.enemies.filter(enemy => enemy.hp && visible(enemy))];
  // In arenas keep the hero above the boss, its attacks and its minions.
  const arena = run.floor % BOSS_INTERVAL === 0;
  const merc=run.mercenary?.actor;
  if(merc&&visible(merc))entities.push(merc);
  if(merc?.hp){
    const aura=run.mercenary.aura;
    const colors={attack:'#efbd7a',health:'#83e0a2',defense:'#76baff',poison:'#9edb69',slow:'#a9ddff',damage:'#ff8979'};
    const beneficial=['attack','health','defense'].includes(aura);
    // Harmful auras only illuminate enemies explicitly marked by their effect.
    const targets=[merc,...(beneficial?[hero]:run.enemies.filter(e=>e.hp&&e.mercAura===aura))];
    const pulse=reducedMotion?.65:.6+.3*Math.sin(time*3.2);
    for(const target of targets){
      if(!visible(target))continue;
      const [x,y]=coordinates(target),color=colors[aura]??'#efbd7a';
      const radius=target===merc?15:20, phase=reducedMotion?0:time*1.8;
      ctx.save();ctx.strokeStyle=color;ctx.fillStyle=color;ctx.lineWidth=2;
      ctx.globalAlpha=.18;ctx.beginPath();ctx.ellipse(x,y-2,radius+5,8,0,0,Math.PI*2);ctx.fill();
      ctx.globalAlpha=pulse;ctx.beginPath();ctx.ellipse(x,y-2,radius,6,0,0,Math.PI*2);ctx.stroke();
      // Rotating rune sparks and rising pixels, matching the pixel-art dungeon.
      for(let i=0;i<6;i++){
        const theta=phase+i*Math.PI/3;
        const px=Math.round(x+Math.cos(theta)*(radius+2)),py=Math.round(y-2+Math.sin(theta)*7);
        ctx.globalAlpha=.8;ctx.fillRect(px-1,py-1,3,3);
        const lift=reducedMotion?10:((time*15+i*9)%25);
        ctx.globalAlpha=.8*(1-lift/30);
        ctx.fillRect(px,py-lift,2,aura==='slow'?4:3);
      }
      ctx.restore();
    }
  }
  for(const summon of run.retinue??[])if(visible(summon))entities.push(summon);
  // In open rooms the summons already occupy distinct combat positions.
  const formation=run.retinue?.length&&run.rooms.some(r=>hero.x>=r.left&&hero.x<r.left+r.width&&hero.y>=r.top&&hero.y<r.top+r.height);
  const minion = run.ally && (formation?run.ally:allyPose(run,husky));
  if (minion && !minion.hidden) entities.push(minion);
  const active=run.special?.phase==="active"?run.special:null;
  const decoy=active?.kind==="amazon"?active:null;
  if(decoy && visible(decoy))entities.push(decoy);
  if (!arena) entities.unshift(hero);
  entities.sort((a,b) => a.y-b.y);
  if (arena) entities.push(hero);
  // Keep Gary behind the hero when the trail turns south.
  if (pet==='demon' && husky.y>hero.y && husky.y-hero.y<2.5 && Math.abs(husky.x-hero.x)<2.4) {
    entities.splice(entities.indexOf(husky),1);
    entities.splice(entities.indexOf(hero),0,husky);
  }
  for (const item of entities) {
    if (item === decoy) {
      ctx.save();ctx.globalAlpha=.6;
      const pos=sprite(item,'amazon',2,0,item.facing,185);
      ctx.restore();
      if(pos){
        box(pos.x-10,pos.y-7,20,4,'#182d3b');
        for(let n=0;n<item.hits;n++)box(pos.x-9+n*6,pos.y-7,5,4,'#b9e9ff');
      }
    } else if(item===merc){
      const bob=item.walking&&!reducedMotion?-Math.round(2*Math.abs(Math.sin(time*18))):0;
      const pos=sprite(item,'nathan',2,bob,item.facing,0);
      if(pos)health(pos.x,pos.y-5,item.hp/item.maxHp,'#efbd7a');
    } else if(run.retinue?.includes(item)){
      const mage=item.role==='mage',giant=item.role==='golem';
      const [x,y]=coordinates(item);
      const color=giant?'#ffc679':mage?'#c7adff':'#a4e8ff';
      box(x-10,y-2,20,3,color);
      const pos=sprite(item,giant?'graveGolem':mage?'necromancer':'bone',giant?2:1,-2,item.facing,giant?0:mage?190:155);
      if(pos)health(pos.x,pos.y-5,item.hp/item.maxHp,color);
    } else if (item === minion) {
      const [ax,ay] = coordinates(item);
      box(ax-13,ay-2,26,3,'#3a896c');
      box(ax-9,ay-2,18,2,'#88ffc0');
      const pos = sprite(run.ally,'bone',1,-3,minion.facing,115,minion);
      if (pos) health(pos.x,pos.y-5,run.ally.hp/run.ally.maxHp,'#88ffc0');
    } else if (item === husky) {
      const phase = pet==='demon' ? item.stride : time*20;
      const trot = item.walking && !reducedMotion ? -Math.round(2*Math.abs(Math.sin(phase))) : 0;
      // A brief spectral fade, staggered by floor without using combat RNG.
      const haunt = pet==='beagle' && !reducedMotion ? (time+run.floor*7)%31 : 0;
      const mist = haunt>28 ? Math.sin((haunt-28)*Math.PI/3) : 0;
      if (mist) {
        ctx.save();
        ctx.globalAlpha *= 1-.45*mist;
      }
      sprite(item,pet,pet==='demon' ? garyScale : 5/3,trot,item.facing);
      if (run.petPulse>0) {
        const [x,y]=coordinates(item);
        if (pet==='demon') {
          const px=x-16*item.facing;
          box(px-8,y-5,16,6,'#472538');
          box(px-6,y-7,12,6,'#a05932');
          box(px-4,y-10,7,4,'#ca8442');
          box(px-1,y-13,4,4,'#e6a45a');
          for (let i=-1;i<=1;i++) box(px+i*6,y-16-(reducedMotion?0:(time*19+i*5)%10),3,3,'#beef69');
        } else {
          const radius=reducedMotion ? 26 : 15+Math.floor((.8-run.petPulse)*28);
          const color=pet==='husky'?'#96e4ff':'#ffdc79';
          for (const side of [-1,1]) for (let i=-3;i<=3;i++) {
            box(x+side*(radius-Math.abs(i)*2),y-15+i*4,3,4,color);
          }
        }
      }
      if (mist) {
        const [x,y]=coordinates(item);
        ctx.globalAlpha=mist*.85;
        for (let i=0;i<3;i++) {
          const lift=((haunt-28)*.7+i/3)%1;
          box(x+(i-1)*18+3*Math.sin(lift*6+i),y-9-30*lift,2,3,'#aff5ff');
        }
        ctx.restore();
      }
    } else if (item === hero) {
      const spin=whirlwindActive(run);
      const pos = sprite(hero,bearActive(run)?'druid-bear':(run.classId ?? 'knight'),2,hero.walking && !spin ? -Math.round(2*Math.abs(Math.sin(time*18))) : 0,spin && !reducedMotion ? (Math.floor(active.elapsed*12)%2?1:-1):hero.facing);
      if(spin){
        const [x,y]=coordinates(hero),r=SPECIAL_RULES.barbarian.radius*TILE;
        const angle=reducedMotion?0:active.elapsed*Math.PI*8;
        const pulse=active.elapsed%(SPECIAL_RULES.barbarian.duration/SPECIAL_RULES.barbarian.pulses);
        for(let i=0;i<24;i++){
          const a=angle+i*Math.PI/12, bright=i%6<3;
          box(x+Math.cos(a)*r-2,y-8+Math.sin(a)*r-2,bright?5:3,3,bright?'#ffe4aa':'#c78a57');
          if(pulse<.12)box(x+Math.cos(a)*r*.75,y-8+Math.sin(a)*r*.75,3,3,'#e6af75');
        }
      }
      if (pos) health(pos.x,pos.y-7,run.hp/run.maxHp,'#9bdfb4');
      const notice = run.corpseNotice;
      if (pos && notice?.roll >= 4 && notice.time > 3.4) {
        const color = ACTIONS[run.classId][2];
        const radius = reducedMotion ? 30 : 22+(5-notice.time)*12;
        for (let i=0;i<12;i++) {
          const angle = i*Math.PI/6;
          box(pos.x+Math.cos(angle)*radius-2,pos.y+20+Math.sin(angle)*radius-2,4,4,color);
        }
      }
      if (pos && run.shoutAttacks > 0) {
        const count = 5+(run.perks?.swings ?? 0);
        for (let i=0;i<count;i++) box(pos.x-Math.floor(count*2.5)+i*5,pos.y-13,4,3,i < run.shoutAttacks ? '#ff9276' : '#422b36');
      }
      if (pos && run.classId === 'amazon' && run.fireArrows > 0) {
        const count = Math.max(run.fireArrows,skillStats('amazon',run.perks).arrows);
        for (let i=0;i<count;i++) box(pos.x-Math.floor(count*2.5)+i*5,pos.y-13,4,3,i < run.fireArrows ? '#ffc16c' : '#493329');
      }
    } else {
      const type = enemyType(item.index,item.kind);
      const bob = item.seated ? -12 : type.sprite === 'bat' ? -4-Math.round(3*Math.sin(time*7+item.x))
        : item.walking ? -Math.round(2*Math.abs(Math.sin(time*13))) : 0;
      const boss = item.kind === 'boss';
      const scale = item.seated ? 3 : boss ? 4+Math.min(2,item.growth??0) :
        item.kind==='twin'?4:item.kind==='champion'||item.kind==='mirror'?3:2;
      const rise = item.rising ? Math.round(item.rising*16) : 0;
      if (item.rising) ctx.globalAlpha = Math.max(.35,1-item.rising*.55);
      const skin=item.transformed?'ascended':item.kind==='double'?run.classId:type.sprite;
      const pos = sprite(item,skin,scale,bob+rise,
        item.facing ?? (hero.x < item.x ? -1 : 1),item.kind==='double'?175:item.kind==='twin'?215:item.kind==='mirror'?55:type.hue);
      ctx.globalAlpha = 1;
      if (pos) {
        // Keep the boss bar and crown above the hero during vertical overlap.
        if (boss && Math.abs(pos.x-hx) < 48 && pos.y > hy-58 && pos.y < hy+18) pos.y = hy-58;
        health(pos.x,pos.y-6,item.hp/item.maxHp,item.kind === 'leader' ? '#b0e792'
          : boss && !item.enraged ? '#ffc578' : '#ee8a7e');
        if (boss) {
          const crown = item.enraged ? '#ff9576' : '#ffc578';
          box(pos.x-5,pos.y-12,10,2,crown);
          for (const dx of [-5,-1,3]) box(pos.x+dx,pos.y-15,2,3,crown);
        }
        if(item.kind==='champion'||item.mod){
          const tint=item.mod==='Vampiric'?'#f67b91':item.mod==='Frenzied'?'#ffae56':item.mod==='Armored'?'#92dcff':'#ffcf62';
          for(const side of [-1,1])box(pos.x+16*side,pos.y-7,3,6,tint);
        }
        if(item.reflect>0||item.plating>0||item.open>0){
          box(pos.x-14,pos.y,28,3,item.reflect>0?'#e9a5ff':item.open>0?'#f8833c':'#c8e1ec');
        }
        if(item.die)worldDie(pos.x,pos.y-32,item.die,(1.25-(item.castTimer??0))/.9,'#ffe3ab',26);
        if(item.prison>0)for(let i=-2;i<=2;i++)box(pos.x+i*6,pos.y-5,3,16,"#e8e1ca");
        if (item.blight || item.venom || item.novaPoison) box(pos.x-13,pos.y-12,4,5,elementColors.venom);
        if (item.blastMarked) box(pos.x+9,pos.y-12,4,5,elementColors.blast);
        if (item.poisonTicks) {
          for(let i=0;i<item.poisonTicks;i++) box(pos.x-8+i*6,pos.y-(boss?21:14),4,4,'#bcec78');
        }
        if (item.fleeing && !item.bossStep && !(item.frozen>0 || item.stagger>0)) {
          const x = pos.x + (boss ? 19 : 0);
          box(x-1,pos.y-18,3,5,'#f5d88c');
          box(x-1,pos.y-11,3,2,'#f5d88c');
        }
      }
    }
  }
  for (const arrow of run.arrows) {
    if (!visible(arrow)) continue;
    const [x,y] = coordinates(arrow);
    const pulse = Math.floor(time*22)%3;
    for (let i = 4; i > 0; i--) {
      const spread = ((i+pulse)%3)-1;
      const trailX = x-arrow.dx*i*4+arrow.dy*spread*2;
      const trailY = y-13-arrow.dy*i*4-arrow.dx*spread*2;
      const size = 6-i;
      box(trailX-size/2,trailY-size/2,size,size,i > 2 ? '#b8442d' : '#ee7132');
    }
    prop(ctx,'ember',x,y-13);
  }
  for (const shot of run.shots ?? []) {
    if (!visible(shot)) continue;
    const [x,y] = coordinates(shot);
    const tint=elementColors[shot.element];
    const dx = shot.dx ?? hero.facing;
    const dy = shot.dy ?? 0;
    if (shot.kind === 'bow') {
      ctx.save();
      ctx.translate(x,y-13);
      ctx.rotate(Math.atan2(dy,dx));
      if (shot.fire) {
        box(-27,-1,22,3,'#c14421');
        box(-22,-4,14,2,'#f67225');
        box(-18,2,16,3,'#ff882b');
        box(-13,-4,16,8,'#ff6321');
        box(-8,-3,13,6,'#ffcf47');
        box(-3,-2,10,4,'#fff7aa');
      }
      box(-15,-1,15,2,shot.fire ? '#ffac32' : '#d6a26b');
      box(-16,-3,4,2,'#b84b35');
      box(-16,1,4,2,'#b84b35');
      if (tint) box(-16,-1,16,2,tint);
      box(-2,-3,3,6,tint ?? (shot.fire ? '#ffea73' : '#96c0cc'));
      box(0,-2,3,4,'#e3f7ef');
      box(3,-1,2,2,'#ffffff');
      ctx.restore();
    } else {
      for (let i=3;i>0;i--) {
        const size = 8-i*2;
        box(x-dx*i*5-size/2,y-13-dy*i*5-size/2,size,size,tint ?? (i===1 ? '#60dc91' : '#397f60'));
      }
      if (tint) {
        box(x-5,y-18,10,10,tint);box(x-2,y-15,4,4,'#fffadb');
      } else if (shot.kind==='nature') {
        box(x-5,y-17,10,8,'#6fa448');box(x-3,y-19,6,10,'#a9de65');box(x-1,y-17,2,6,'#e4ffb2');
      } else prop(ctx,'soul',x,y-13);
    }
  }
  if(active?.kind==='knight'){
    const p=active.elapsed/SPECIAL_RULES.knight.duration;
    const [x,y]=coordinates({x:active.x+(active.tx-active.x)*p,y:active.y+(active.ty-active.y)*p});
    const h=reducedMotion?0:Math.sin(Math.PI*p)*32;
    const [tx,ty]=coordinates({x:active.tx,y:active.ty});
    const radius=SPECIAL_RULES.knight.radius*TILE;
    for(let i=0;i<24;i++){
      const a=i*Math.PI/12;
      box(tx+Math.cos(a)*radius-2,ty-12+Math.sin(a)*radius-2,4,4,'#e9c675');
    }
    for(let i=1;i<5;i++)box(x-i*hero.facing*5-2,y-14-h,4,4,'#ffe8a577');
    box(x-8,y-21-h,16,16,'#554c46');box(x-6,y-19-h,12,12,'#e9c675');
    box(x-2,y-28-h,4,13,'#fff3cc');box(x-6,y-25-h,12,4,'#fff3cc');
  } else if(active?.kind==='necromancer'&&run.book?.active==='bone'){
    const [x,y]=coordinates(hero),range=4*TILE*(1+(run.perks.master??0)/100);
    for(let i=0;i<18;i++){
      const a=i*Math.PI/9+(reducedMotion?0:active.elapsed*5);
      const r=range*(1-i%3*.22);
      const px=x+Math.cos(a)*r,py=y+Math.sin(a)*r;
      box(px-2,py-5,4,11,'#ded4b9');box(px-4,py-6,8,4,'#fff4da');box(px-4,py+3,8,4,'#fff4da');
    }
  } else if(active?.kind==='necromancer'){
    const [x,y]=coordinates(active),r=active.elapsed/SPECIAL_RULES.necromancer.duration*SPECIAL_RULES.necromancer.range*TILE*(1+(run.perks.master??0)/100);
    for(let i=0;i<64;i++){
      const a=i*Math.PI/32;
      box(x+Math.cos(a)*r-2,y+Math.sin(a)*r-2,5,5,i%2?'#92e37a':'#d1ff99');
      if(i%4===0)box(x+Math.cos(a)*Math.max(0,r-7)-1,y+Math.sin(a)*Math.max(0,r-7),3,3,'#4b9664');
    }
  }
  const combatLabels=[];
  for (const effect of run.effects) {
    if (!visible(effect)) continue;
    const [x,y] = coordinates(effect);
    if(effect.visual==='cry'||effect.visual==='iron'){
      const iron=effect.visual==='iron',p=1-effect.time/effect.duration;
      const radius=effect.radius*TILE*(reducedMotion?1:Math.min(1,p*2+.15));
      ctx.save();ctx.globalAlpha=Math.min(1,effect.time*4);
      for(let i=0;i<40;i++){
        const a=i*Math.PI/20,dx=Math.cos(a),dy=Math.sin(a);
        const px=x+dx*radius,py=y+dy*radius;
        box(px-2,py-2,5,5,iron?'#b4efff':'#ffbc52');
        if(iron && i%4===0){
          const h=reducedMotion?12:5+16*Math.sin(p*Math.PI);
          box(px-5,py-h,11,h,'#377baa');box(px-5,py-h,11,3,'#d1faff');
          box(px-2,py-h+3,4,h-3,'#69c3ec');
        }else if(!iron && i%5===0){
          for(let j=1;j<9;j++)box(x+dx*radius*j/9+(j%2?2:-2),y+dy*radius*j/9,5,5,j%2?'#ff7636':'#ffe789');
        }
      }
      ctx.restore();continue;
    }
    if(effect.visual==='plague'){
      for(let i=0;i<28;i++){
        const angle=i*Math.PI/14,r=effect.radius*TILE*(1-effect.time/effect.duration*.65);
        box(x+r*Math.cos(angle),y+r*Math.sin(angle),5,5,'#9edb68aa');
      }
      continue;
    }
    if(effect.visual==='soul'){
      const [fx,fy]=coordinates({x:effect.fromX,y:effect.fromY}),t=effect.time/effect.duration;
      box(x+(fx-x)*t-3,y+(fy-y)*t-12,7,7,'#cca1ff');continue;
    }
    if(effect.visual==='royal-poop'){
      const p=1-effect.time/effect.duration,travel=reducedMotion?1:Math.min(1,p/.35);
      const [fx,fy]=coordinates({x:effect.fromX,y:effect.fromY});
      const px=fx+(x-fx)*travel,py=fy+(y-fy)*travel-(reducedMotion?0:Math.sin(travel*Math.PI)*30);
      ctx.save();ctx.globalAlpha=Math.min(1,effect.time*3);
      if(travel<1 || reducedMotion){
        box(px-9,py-9,18,7,'#743c2e');box(px-6,py-14,12,6,'#b0733c');
        box(px-3,py-18,6,5,'#d49b50');
        box(px-5,py-23,10,3,'#ffdf78');box(px-5,py-26,2,4,'#ffdf78');box(px+3,py-26,2,4,'#ffdf78');
      }
      if(travel===1){
        const r=reducedMotion?24:12+p*25;
        box(x-r,y-9,r*2,12,'#8bd34a55');
        for(let i=0;i<9;i++){
          const a=i*Math.PI*2/9;
          box(x+Math.cos(a)*r,y-12+Math.sin(a)*r*.65,5,5,i%2?'#caff83':'#81c94b');
        }
      }
      ctx.restore();continue;
    }
    if(effect.visual==='holy-blast'){
      const p=1-effect.time/effect.duration,r=effect.radius*TILE;
      ctx.save();ctx.globalAlpha=Math.min(1,effect.time*3);
      // A sustained golden cross and expanding ring mark the actual blast area.
      box(x-r,y-12-r,r*2,r*2,'#ffe8a51c');
      box(x-6,y-12-r,12,r*2,'#fff4c5bb');box(x-r,y-18,r*2,12,'#ffdf8cbb');
      for(let i=0;i<40;i++){
        const a=i*Math.PI/20,ring=r*(reducedMotion?1:Math.min(1,.3+p*2));
        box(x+Math.cos(a)*ring-3,y-12+Math.sin(a)*ring-3,6,6,i%2?'#fff7d8':'#ffc85c');
      }
      ctx.restore();continue;
    }
    if (effect.burst) {
      const radius=reducedMotion?26:10+(1-effect.time/.32)*60;
      ctx.globalAlpha=Math.min(1,effect.time*6);
      for(let j=0;j<16;j++) {
        const a=j*Math.PI/8;
        box(x+radius*Math.cos(a)-2,y-12+radius*Math.sin(a),5,5,j%2?'#ffce68':elementColors.blast);
      }
      ctx.globalAlpha=1;
      continue;
    }
    const image = effectImage(effect.text,effect.color);
    if (!image) continue;
    ctx.globalAlpha = Math.min(1,effect.time*4);
    const top = y-41-(.72-effect.time)*27;
    const rect=combatTextPlacement(combatLabels,x,top-image.combatBaseline,image.width,image.height,width,height);
    if (rect) {
      ctx.drawImage(image,rect.x,rect.y,rect.w,rect.h);
      const revival=/^d6 ([1-6]) · (Revive|Failed)$/.exec(effect.text);
      if(revival)worldDie(x,y-12,Number(revival[1]),(.72-effect.time)/.58,effect.color);
    }
  }
  ctx.globalAlpha = 1;
}

// The kennel portrait is a small static dusk scene. The main campsite
// has a separate animated overlay managed by the UI.
export function drawCamp(canvas,id,pet='husky') {
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const rect = (x,y,w,h,c) => {ctx.fillStyle = c;ctx.fillRect(x,y,w,h);};
  ['#171730','#302344','#513050','#854452','#cc7156'].forEach((c,i)=>rect(0,i*10,200,10,c));
  for (let i=1;i<48;i++) rect((i*137)%200,(i*i*17)%29,1,1,i%3?'#ac7885':'#fff1bf');
  rect(146,5,10,14,'#ffdb97');rect(144,7,14,10,'#ffdb97');
  rect(144,12,14,1,'#ffc284');rect(146,16,9,2,'#ffc284');
  for (let x=0;x<200;x+=2) {
    const y=19+Math.floor(Math.abs((x+8)%46-23)*.71)+((x*19)%3);
    rect(x,y,2,50-y,'#3b2b47');
  }
  for (let i=0;i<40;i++) {
    const x=i*5, y=15+(i*71)%21;
    for(let j=0;j<6;j++) rect(x-j,y+3*j,2*j+1,5,'#191d33');
    rect(x-1,y+15,3,30,'#191d33');
  }
  rect(0,43,200,21,'#141929');
  for(let i=0;i<8;i++) rect(16+i*8,47+i,168-i*16,14-i*2,'#332639');
  for(let j=0;j<26;j++) {
    rect(30-j,22+j,42+2*j,1,j%6===0?'#985139':'#b6603f');
    rect(30-j,22+j,2*j+1,1,'#e89653');
    if(j>4) rect(34-j,22+j,2*j-7,1,'#411f2a');
  }
  rect(3,48,98,2,'#171728');
  for(let i=0;i<70;i++) rect(i*73%198,45+i*19%18,2,1,i%2?'#513240':'#151628');
  for (const x of [164,185]) {
    rect(x,24,4,25,'#734237');rect(x,24,1,25,'#bc7250');
    rect(x-2,21,8,6,'#302433');rect(x-1,22,6,4,'#ffc967');
  }
  rect(157,18,38,4,'#513045');rect(160,17,32,2,'#ba734c');
  for (let i=0;i<6;i++) rect(163+i*2,29+i*3,25-i*4,3,'#251c2c');
  rect(87,54,35,3,'#854331');rect(93,52,23,5,'#bd5a31');
  for (let i=0;i<8;i++) rect(91+i*4,55+(i%2),4,2,'#70505a');
  for(const [x,y] of [[98,42],[102,35],[106,39],[110,44]]) {
    rect(x,y,3,54-y,'#e95624');rect(x-1,y+5,6,50-y,'#ffa12c');
    rect(x,y+8,3,47-y,'#fff49b');
  }
  for(const [x,y] of [[103,31],[109,34],[100,39],[113,29]]) rect(x,y,1,2,'#ffbd55');
  const hero = spriteImage(id,1,1,0,false);
  ctx.drawImage(hero,76-Math.floor(hero.width/2),55-hero.height);
  const friend = spriteImage(pet,1,-1,0,false);
  ctx.drawImage(friend,123,55-friend.height);
}

export function drawCampsite(canvas,id,pet) {
  drawClearing(canvas.getContext('2d'),spriteImage(pet,1,-1,0,false));
}

// All classes gather around the existing campfire. Their animated staffs and
// the selection marker are painted on the ambient layer, not the fixed map.
export function drawCampStaffs(ctx,id,elapsed=0) {
  for (const hero of CAMP_HEROES) {
    const {id:classId,x,y}=hero;
    if (classId===id) {
      for(let i=-4;i<=4;i++) {
        const r=Math.round(13*Math.sqrt(1-i*i/16));
        ctx.fillStyle='#f9ce75';
        ctx.fillRect(x-r,y+i,2*r+1,1);
      }
      for(let i=-2;i<=2;i++) {
        const r=Math.round(11*Math.sqrt(1-i*i/9));
        ctx.fillStyle='#533e38';
        ctx.fillRect(x-r,y+i,2*r+1,1);
      }
    }
    const frame=classId==='necromancer' ? staffCycle[Math.floor(elapsed*6.3)%staffCycle.length] : 0;
    const image=spriteImage(classId,1,1,0,false,frame);
    const left=x-Math.floor(image.width/2),top=y-image.height;
    ctx.drawImage(image,left,top);
    if (classId==='druid') drawDruidGemGlow(ctx,left,top,1,1,elapsed);
  }
}

// Original 16-pixel potion bottle silhouettes, sized for the bottom HUD.
export function drawPotionIcon(canvas,id) {
  const designs={
    mend:[
      '......kkkk......','.....kcccck.....','.....kcccck.....','......kggk......',
      '......kggk......','.....kgwwgk.....','....kgllllgk....','...kglhlhhgk...',
      '..kglhhlhhhgk..','..kglllhhhhgk..','..kglhwhhhhgk..','..kglhhhhhhgk..',
      '...kgdddddgk...','....kkkkkkkk....','................','................'],
    ward:[
      '......kkkk......','.....kcccck.....','.....kcccck.....','......kggk......',
      '......kggk......','....kkggggkk....','...kgllllllgk...','...kgwllhlhgk...',
      '...kgllwhhhgk...','...kgllhwhhgk...','...kgllhhwhgk...','....kgdhhdgk....',
      '.....kgddgk.....','......kkkk......','................','................'],
    munchie:[
      '....kkkk........','...kcccck.......','...kcccck.......','....kggk........',
      '....kgwk........','...kgwwgkkkk....','..kglllllgggk...','..kgllhhlhhhgk..',
      '..kgllwhhhhhgk..','..kgllhhhhhhgk..','...kgllhhhhgk...','...kgdhhhhhgk...',
      '....kgddddgk....','.....kkkkkk.....','................','................']
  };
  const palettes={
    mend:{l:'#e3b8ff',h:'#a55acb',d:'#66358e'},
    ward:{l:'#ffec9d',h:'#e7a33e',d:'#a75b24'},
    munchie:{l:'#b5f294',h:'#6dbb58',d:'#377a43'}
  };
  const colors={k:'#101019',c:'#b88854',g:'#777699',w:'#fff8dd',...palettes[id]};
  const ctx=canvas.getContext('2d');
  ctx.clearRect(0,0,16,16);
  const rows=designs[id];
  if (!rows) return;
  rows.forEach((row,y)=>[...row].forEach((pixel,x)=>{
    if (!colors[pixel]) return;
    ctx.fillStyle=colors[pixel];ctx.fillRect(x,y,1,1);
  }));
}
