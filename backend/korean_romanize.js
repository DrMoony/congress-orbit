/**
 * Korean name romanization module
 * Converts Korean names to possible romanized variants and vice versa.
 * Supports Revised Romanization + common variant spellings.
 */

// Korean Unicode decomposition
const CHO = ['ㄱ','ㄲ','ㄴ','ㄷ','ㄸ','ㄹ','ㅁ','ㅂ','ㅃ','ㅅ','ㅆ','ㅇ','ㅈ','ㅉ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ'];
const JUNG = ['ㅏ','ㅐ','ㅑ','ㅒ','ㅓ','ㅔ','ㅕ','ㅖ','ㅗ','ㅘ','ㅙ','ㅚ','ㅛ','ㅜ','ㅝ','ㅞ','ㅟ','ㅠ','ㅡ','ㅢ','ㅣ'];
const JONG = ['','ㄱ','ㄲ','ㄳ','ㄴ','ㄵ','ㄶ','ㄷ','ㄹ','ㄺ','ㄻ','ㄼ','ㄽ','ㄾ','ㄿ','ㅀ','ㅁ','ㅂ','ㅄ','ㅅ','ㅆ','ㅇ','ㅈ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ'];

// Initial consonant romanization variants
const CHO_ROMAN = {
  'ㄱ': ['g', 'k'],
  'ㄲ': ['kk'],
  'ㄴ': ['n'],
  'ㄷ': ['d', 't'],
  'ㄸ': ['tt'],
  'ㄹ': ['r', 'l'],
  'ㅁ': ['m'],
  'ㅂ': ['b', 'p'],
  'ㅃ': ['pp'],
  'ㅅ': ['s', 'sh'],
  'ㅆ': ['ss'],
  'ㅇ': [''],
  'ㅈ': ['j', 'ch'],
  'ㅉ': ['jj'],
  'ㅊ': ['ch'],
  'ㅋ': ['k'],
  'ㅌ': ['t'],
  'ㅍ': ['p'],
  'ㅎ': ['h'],
};

// Vowel romanization variants
const JUNG_ROMAN = {
  'ㅏ': ['a'],
  'ㅐ': ['ae', 'e'],
  'ㅑ': ['ya'],
  'ㅒ': ['yae'],
  'ㅓ': ['eo', 'o', 'u'],
  'ㅔ': ['e'],
  'ㅕ': ['yeo', 'yo', 'yu'],
  'ㅖ': ['ye', 'yae'],
  'ㅗ': ['o'],
  'ㅘ': ['wa'],
  'ㅙ': ['wae'],
  'ㅚ': ['oe', 'we'],
  'ㅛ': ['yo'],
  'ㅜ': ['u', 'oo', 'wu'],
  'ㅝ': ['wo', 'weo'],
  'ㅞ': ['we'],
  'ㅟ': ['wi'],
  'ㅠ': ['yu', 'yoo'],
  'ㅡ': ['eu', 'u'],
  'ㅢ': ['ui', 'eui'],
  'ㅣ': ['i', 'ee', 'ea'],
};

// Final consonant romanization
const JONG_ROMAN = {
  '': [''],
  'ㄱ': ['k', 'g'],
  'ㄲ': ['k'],
  'ㄳ': ['ks'],
  'ㄴ': ['n'],
  'ㄵ': ['n'],
  'ㄶ': ['n'],
  'ㄷ': ['t'],
  'ㄹ': ['l', 'r'],
  'ㄺ': ['k', 'lk'],
  'ㄻ': ['m'],
  'ㄼ': ['l'],
  'ㄽ': ['l'],
  'ㄾ': ['l'],
  'ㄿ': ['l'],
  'ㅀ': ['l'],
  'ㅁ': ['m'],
  'ㅂ': ['p', 'b'],
  'ㅄ': ['p'],
  'ㅅ': ['t', 's'],
  'ㅆ': ['t'],
  'ㅇ': ['ng'],
  'ㅈ': ['t'],
  'ㅊ': ['t'],
  'ㅋ': ['k'],
  'ㅌ': ['t'],
  'ㅍ': ['p'],
  'ㅎ': ['t', 'h'],
};

// Common Korean surname romanizations (surname -> all known romanized forms)
const SURNAME_MAP = {
  '김': ['kim', 'gim'],
  '이': ['lee', 'yi', 'li', 'rhee', 'ri'],
  '박': ['park', 'pak', 'bak'],
  '최': ['choi', 'choe'],
  '정': ['jung', 'jeong', 'chung', 'cheong'],
  '강': ['kang', 'gang', 'kahng'],
  '조': ['cho', 'jo'],
  '윤': ['yoon', 'yun', 'youn'],
  '장': ['jang', 'chang'],
  '임': ['lim', 'im', 'yim', 'rim'],
  '한': ['han'],
  '오': ['oh', 'o'],
  '서': ['seo', 'suh', 'sur'],
  '신': ['shin', 'sin'],
  '권': ['kwon', 'kweon', 'gwon'],
  '황': ['hwang'],
  '안': ['ahn', 'an'],
  '송': ['song'],
  '류': ['ryu', 'ryoo', 'yoo', 'yu'],
  '유': ['yoo', 'yu', 'you'],
  '전': ['jeon', 'jun', 'chun', 'chon'],
  '홍': ['hong'],
  '고': ['ko', 'go', 'koh'],
  '문': ['moon', 'mun'],
  '양': ['yang'],
  '손': ['son', 'sohn'],
  '배': ['bae', 'pae', 'bai'],
  '백': ['baek', 'back', 'paek', 'baik'],
  '허': ['huh', 'hur', 'heo', 'her'],
  '남': ['nam'],
  '심': ['shim', 'sim'],
  '노': ['noh', 'no', 'roh'],
  '하': ['ha'],
  '곽': ['kwak', 'gwak'],
  '성': ['sung', 'seong'],
  '차': ['cha'],
  '주': ['joo', 'ju', 'chu'],
  '우': ['woo', 'wu'],
  '민': ['min'],
  '구': ['koo', 'ku', 'goo', 'gu'],
  '원': ['won', 'weon'],
  '탁': ['tak'],
  '천': ['chun', 'cheon'],
  '방': ['bang', 'pang', 'bahng'],
  '공': ['kong', 'gong'],
  '현': ['hyun', 'hyeon'],
  '변': ['byun', 'byeon'],
  '염': ['yeom', 'yum'],
  '여': ['yeo', 'yuh'],
  '추': ['choo', 'chu', 'chyu'],
  '도': ['do', 'doh'],
  '소': ['so', 'soh'],
  '석': ['seok', 'suk'],
  '선': ['sun', 'seon'],
  '설': ['seol', 'sul'],
  '마': ['ma'],
  '길': ['gil', 'kil'],
  '연': ['yeon', 'yun'],
  '위': ['wi'],
  '표': ['pyo'],
  '명': ['myung', 'myeong'],
  '기': ['ki', 'gi', 'kee'],
  '반': ['ban', 'pan'],
  '피': ['pi', 'pee'],
  '왕': ['wang'],
  '금': ['keum', 'geum', 'kum'],
  '옥': ['ok'],
  '육': ['yuk', 'yook'],
  '인': ['in'],
  '맹': ['maeng'],
  '제': ['je', 'jae'],
  '모': ['mo'],
  '탄': ['tan'],
  '경': ['kyung', 'kyeong', 'gyeong'],
  '봉': ['bong'],
  '국': ['kook', 'guk'],
  '사': ['sa'],
  '가': ['ga', 'ka'],
};

function decomposeKorean(char) {
  const code = char.charCodeAt(0);
  if (code < 0xAC00 || code > 0xD7A3) return null;
  const offset = code - 0xAC00;
  const cho = Math.floor(offset / (21 * 28));
  const jung = Math.floor((offset % (21 * 28)) / 28);
  const jong = offset % 28;
  return { cho: CHO[cho], jung: JUNG[jung], jong: JONG[jong] };
}

function isKorean(char) {
  const code = char.charCodeAt(0);
  return code >= 0xAC00 && code <= 0xD7A3;
}

/**
 * Generate romanized variants for a single Korean syllable
 */
function romanizeSyllable(decomposed) {
  const { cho, jung, jong } = decomposed;
  const choVariants = CHO_ROMAN[cho] || [''];
  const jungVariants = JUNG_ROMAN[jung] || [''];
  const jongVariants = JONG_ROMAN[jong] || [''];

  const results = [];
  for (const c of choVariants) {
    for (const v of jungVariants) {
      for (const f of jongVariants) {
        results.push(c + v + f);
      }
    }
  }
  return results;
}

/**
 * Generate top romanization variants for a Korean name.
 * Returns array of possible romanized strings (limited to avoid explosion).
 */
export function romanizeKoreanName(koreanName) {
  const name = koreanName.trim();
  if (!name || !isKorean(name[0])) return [];

  // Split into surname + given name
  // Most Korean names: 2-char surname possibility (남궁, 선우, etc.) but usually 1-char
  let surname = name[0];
  let givenName = name.slice(1);

  // Check if first char is a known surname
  const surnameRomans = SURNAME_MAP[surname];

  if (!surnameRomans || givenName.length === 0) {
    // Just romanize the whole thing syllable by syllable
    return romanizeFullName(name);
  }

  // Romanize given name syllables
  const givenSyllables = [];
  for (const char of givenName) {
    if (isKorean(char)) {
      const d = decomposeKorean(char);
      if (d) givenSyllables.push(romanizeSyllable(d));
    }
  }

  if (givenSyllables.length === 0) return surnameRomans;

  // Combine: take top 2 variants per syllable to limit explosion
  const givenCombos = combineVariants(givenSyllables.map(s => s.slice(0, 3)));

  // Generate variants per surname romanization to ensure all surname forms are represented
  const results = [];
  const seen = new Set();
  for (const sr of surnameRomans) {
    const srCap = capitalize(sr);

    // Hyphenated variants first (most common in academic papers)
    if (givenSyllables.length === 2) {
      const g1Variants = givenSyllables[0].slice(0, 3);
      const g2Variants = givenSyllables[1].slice(0, 3);
      for (const g1 of g1Variants) {
        for (const g2 of g2Variants) {
          for (const v of [
            `${capitalize(g1)}-${capitalize(g2)} ${srCap}`,
            `${srCap} ${capitalize(g1)}-${capitalize(g2)}`,
            `${srCap}, ${capitalize(g1)}-${capitalize(g2)}`,
          ]) {
            if (!seen.has(v)) { seen.add(v); results.push(v); }
          }
        }
      }
    }

    // Concatenated variants
    for (const gn of givenCombos.slice(0, 4)) {
      const gnCap = capitalize(gn);
      for (const v of [`${srCap} ${gnCap}`, `${gnCap} ${srCap}`]) {
        if (!seen.has(v)) { seen.add(v); results.push(v); }
      }
    }
  }

  return results.slice(0, 60);
}

function combineVariants(syllableVariants) {
  if (syllableVariants.length === 0) return [''];
  if (syllableVariants.length === 1) return syllableVariants[0];

  const rest = combineVariants(syllableVariants.slice(1));
  const results = [];
  for (const first of syllableVariants[0]) {
    for (const r of rest) {
      results.push(first + r);
    }
  }
  return results.slice(0, 20);
}

function romanizeFullName(name) {
  const syllables = [];
  for (const char of name) {
    if (isKorean(char)) {
      const d = decomposeKorean(char);
      if (d) syllables.push(romanizeSyllable(d).slice(0, 2));
    }
  }
  return combineVariants(syllables).slice(0, 10);
}

function capitalize(s) {
  return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
}

/**
 * Given a search query, if it's Korean, return romanized variants.
 * If it's English and looks like a Korean name, return possible Korean names.
 */
export function expandNameVariants(query) {
  const q = query.trim();
  if (!q) return [];

  // If query contains Korean chars, generate romanized forms
  if (isKorean(q[0])) {
    return romanizeKoreanName(q);
  }

  return [];
}
