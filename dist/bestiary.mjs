// Left halves of the monster sprites. Mirrored on load, cached by the renderer.
const glyphs={
  brood:[
    '...k...kk','..kPk.kpp','..kPPkPbb','k..kPbbpp','Pk.kykPbr','kPkkbkykE','.kPPkPPkk','kkkbkkpwp','k.PkPkPkw','..k.kPk.k','.k..k.k..','...k.....'],
  doctor:[
    '....kkkk','...kbbpp','...kbPbb','..kkkkkk','.kkPkkGG','...kPwkk','...kPqww','.kkkPPqw','kmgkbPPk','klgkbbPG','kkkqPbPP','..kbPPbk','.kPPbbPk','.kkkkkkk'],
  devour:[
    'k.....kkk','kwk.kkggl','.kwkgggmm','..kggkkkg','.kgmkkEkk','kkmmmgmgm','kgmkkkkkk','kmkwkwkwk','kgkkkrrrr','kmkwHrrrr','kkgkwkwkw','.kmmkkkkk','..kgmmmgm','..kcckkkk','..kkkk...'],
  colossus:[
    '.....kkkk','....kqqvv','..k.ksqqq','.kvkkkSEE','kvqqkkkss','kqqsvqqkk','kskkqssGE','kkvkssGEE','kvqkkqssG','kqskkssqq','kkk.kGkkk','...kqqssk','...kkkkkk'],
  twins:[
    '..k..kkk','.kEk.kSE','kESkkkEr','kErkrrEE','.krkkykk','..kkrrkr','.kkEkGGE','kErkkEry','krkkkkrE','kk.kEkkk','..kErk..','..kkk...'],
  queen:[
    '...k..ki','..kik.ki','..kVikkV','...kVVuu','k..kTVik','ik.kTVkk','kikkTVVk','.kkVTkwi','..kTTVki','.kikTVVk','kikTTVik','kkTVVkii','kVVkiiVu','kkkkkkkk'],
  shattered:[
    '....k..kk','k..kvkkqs','vk.kqqqqs','qkkqkkiik','kskqqkkks','kqskksqqk','kqsqvvksi','kskkqqkik','kvkkksikk','kk.kqkkss','..kqskkqq','..kkk..kk'],
  keeper:[
    '..k..kkk','..kGkkuu','...kGuku','...kGuuu','kk.kGukk','kukkGuuu','kk.kGukk','..kPGuuu','.kPpGkkk','kPPbPGyk','kkPbPbbb','..kkPkPk'],
  god:[
    'k...k...k','pk..kp.kk','kpk.kikPk','.kppkPppi','kkkPpkiky','kppPkPkkk','.kppPkGyi','..kkPpPGy','.kpkPpPPk','kpk.kPppP','kk..kPkik','...kpkkPk','...k..kk.'],
  ascended:[
    'k...k...kk','ik..kwkkGy','kik.kiGyiw','.kikkGikkk','kkiGwkkEyy','kGwikEyyww','.kGwiikkkk','..kGGwiyyy','.kiwkGwwii','kik.kGwiGk','kk..kwikkk','...kik.kiw','...kk...kk'],
  shaman:['.k.kkk','kwkkww','kkkwkk','..kwfk','..kqwk','.kgkgg','kgmkmm','kk.kgg','..kkmk'],
  breaker:['...kkk','k.kqqv','qkkkEE','skksqq','qkqksG','qkqksq','kk.kkk','..kqsk'],
  rat:['kk...k','ktkkks','kssssk','.ksEkk','kqsstr','.krrkk'],
  mimic:['.kkkkkk','koGGGoo','kHkEkkk','kwkwkwk','kHrrrrr','kwkwkwk','koGGGoo','.kkkkkk'],
  bomb:['...kE.','..kkSk','.kgkgk','.kEykk','kkggkk','kgkkqq','kkkqsk','..kqqs','..kkks','.kgkkk'],
  warden:['....kkk','kk.kvvq','kGkkqqq','kvkkkik','kvGkqqk','kvsksqG','kGkkqss','kk.kvkk','..kqsk.'],
  wraith:['...kkk','..kTVi','.kTVkk','.kTkiu','kikTTk','kTTTVi','.kkTVV','..kikT','.kk.k.'],
  assassin:['...kkk','..kbbP','.kPPkk','ikPkEk','kikkPP','.kkbPG','..kPPk','.kbbkk'],
  leech:['..kkk','.krrE','krtkk','krkyk','.krrE','..krr','.krkk','kk...'],
  void:['k...kk','pk.kpp','kpkPkb','.kkkik','..kPkP','.kpPkG','kPkbPP','kk.kpp','..kkPk'],
  double:['...kkk','..kpbb','.kpkkk','.kPkii','k.kbPk','pkkPPp','kkkbkP','..kPPk','.kPPk.'],
  egg:['..kk','.kwu','.kwg','kwgw','kgww','kmgg','.kkk']
};
export const bestiary=Object.fromEntries(Object.entries(glyphs).map(([key,rows])=>
  [key,rows.map(row=>row+[...row].reverse().join(''))]));
