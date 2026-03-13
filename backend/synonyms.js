// 의학 용어 동의어/유사어 사전
// 검색 시 하나를 검색하면 관련된 모든 용어가 함께 검색됨

export const SYNONYM_GROUPS = [
  // 간질환
  ['MASH', 'NASH', 'MASLD', 'NAFLD', '비알코올성지방간', '비알코올지방간염', '대사기능이상관련지방간', '대사기능이상관련지방간염', '지방간염', 'metabolic steatohepatitis', 'nonalcoholic steatohepatitis', 'steatotic liver disease'],
  ['간경변', '간경변증', 'liver cirrhosis', 'cirrhosis', 'LC'],
  ['간세포암', '간암', 'HCC', 'hepatocellular carcinoma', '간세포암종'],
  ['간섬유화', 'liver fibrosis', 'hepatic fibrosis', '섬유화'],

  // 비만/대사
  ['비만', 'obesity', '고도비만', 'morbid obesity', '병적비만'],
  ['대사증후군', 'metabolic syndrome', 'MetS'],
  ['비만대사수술', 'bariatric surgery', 'metabolic surgery', '위소매절제술', '루와이위우회술', '대사수술'],
  ['GLP-1', 'GLP-1 RA', 'GLP-1 수용체작용제', 'GLP-1 receptor agonist'],
  ['세마글루타이드', 'semaglutide', '위고비', 'Wegovy', '오젬픽', 'Ozempic'],
  ['리라글루타이드', 'liraglutide', '삭센다', 'Saxenda', '빅토자', 'Victoza'],
  ['티르제파타이드', 'tirzepatide', '마운자로', 'Mounjaro', '젭바운드', 'Zepbound'],
  ['듀라글루타이드', 'dulaglutide', '트루리시티', 'Trulicity'],

  // 심혈관
  ['심혈관', 'cardiovascular', 'CV', '심혈관질환', 'CVD'],
  ['심부전', 'heart failure', 'HF', 'HFrEF', 'HFpEF', '심부전증'],
  ['고혈압', 'hypertension', 'HTN', '혈압'],
  ['관상동맥질환', 'coronary artery disease', 'CAD', '관상동맥', '허혈성심질환'],
  ['부정맥', 'arrhythmia', '심방세동', 'atrial fibrillation', 'AF', 'AFib'],
  ['SGLT2', 'SGLT-2', 'SGLT2 억제제', 'SGLT2 inhibitor', 'SGLT2i', 'SGLT-2i'],
  ['다파글리플로진', 'dapagliflozin', '포시가', 'Forxiga'],
  ['엠파글리플로진', 'empagliflozin', '자디앙', 'Jardiance'],
  ['카나글리플로진', 'canagliflozin', '인보카나', 'Invokana'],
  ['에르투글리플로진', 'ertugliflozin', '스테글라트로', 'Steglatro'],

  // 당뇨
  ['당뇨', '당뇨병', 'diabetes', 'DM', 'T2DM', '2형당뇨', '제2형당뇨병', 'type 2 diabetes'],
  ['인슐린', 'insulin', '인슐린저항성', 'insulin resistance'],

  // 종양
  ['면역항암', '면역치료', 'immunotherapy', 'IO', '면역관문억제제', 'immune checkpoint inhibitor', 'ICI', '면역항암제'],
  ['표적치료', 'targeted therapy', '표적항암제'],
  ['유방암', 'breast cancer', 'BC'],
  ['위암', 'gastric cancer', 'GC', '위선암'],
  ['대장암', 'colorectal cancer', 'CRC', '직장암', '결장암', '결직장암'],
  ['폐암', 'lung cancer', 'NSCLC', 'SCLC', '비소세포폐암'],
  ['담도암', 'cholangiocarcinoma', 'CCA', '담관암', '담낭암'],

  // 감염
  ['CMV', 'Cytomegalovirus', '거대세포바이러스', '사이토메갈로바이러스'],
  ['감염', 'infection', 'infectious disease', '감염병'],
  ['백신', 'vaccine', '예방접종', 'immunization', 'vaccination'],
  ['항생제', 'antibiotics', '항균제', 'antimicrobial'],

  // 호흡기
  ['COPD', '만성폐쇄성폐질환', 'chronic obstructive pulmonary disease'],
  ['천식', 'asthma', '기관지천식'],
  ['폐섬유화', 'pulmonary fibrosis', 'IPF', '특발성폐섬유증', 'interstitial lung disease', 'ILD'],
  ['PAH', '폐동맥고혈압', 'pulmonary arterial hypertension', '폐고혈압', 'pulmonary hypertension', 'PH'],

  // 류마티스
  ['류마티스관절염', 'RA', 'rheumatoid arthritis', '류마티스'],
  ['JAK 억제제', 'JAK inhibitor', 'JAKi'],
  ['토파시티닙', 'tofacitinib', '젤잔즈', 'Xeljanz'],
  ['바리시티닙', 'baricitinib', '올루미언트', 'Olumiant'],
  ['우파다시티닙', 'upadacitinib', '린버크', 'Rinvoq'],
  ['자가면역', 'autoimmune', '자가면역질환'],

  // 신장
  ['만성신장질환', 'CKD', 'chronic kidney disease', '만성콩팥병', '만성신부전'],
  ['당뇨병성신장질환', 'DKD', 'diabetic kidney disease', '당뇨신장병증', 'diabetic nephropathy'],
  ['Finerenone', '피네레논', 'MRA', '미네랄코르티코이드수용체길항제'],

  // 신경과
  ['알츠하이머', 'Alzheimer', '알츠하이머병', "Alzheimer's disease", 'AD'],
  ['치매', 'dementia', '인지장애', 'cognitive impairment', 'MCI'],
  ['뇌졸중', 'stroke', '뇌경색', '뇌출혈', 'cerebrovascular'],
  ['레카네맙', 'lecanemab', '아밀로이드', 'amyloid', '항아밀로이드', 'anti-amyloid'],

  // 피부
  ['아토피', 'atopic dermatitis', 'AD', '아토피피부염'],

  // 내분비
  ['갑상선', 'thyroid', '갑상선질환', '갑상선암', 'thyroid cancer'],
  ['골다공증', 'osteoporosis', '골밀도', 'bone density', 'BMD'],
  ['부신', 'adrenal', '부신질환', '쿠싱증후군', 'Cushing'],

  // 소화기
  ['위식도역류', 'GERD', 'gastroesophageal reflux', '역류성식도염'],
  ['크론병', "Crohn's disease", 'Crohn', '크론', '염증성장질환', 'IBD', 'inflammatory bowel disease', '궤양성대장염', 'ulcerative colitis'],
  ['췌장', 'pancreas', '췌장염', 'pancreatitis', '췌장암', 'pancreatic cancer'],
  ['B형간염', 'hepatitis B', 'HBV', 'B형간염바이러스'],
  ['C형간염', 'hepatitis C', 'HCV', 'C형간염바이러스'],
  ['헬리코박터', 'Helicobacter', 'H. pylori', '헬리코박터파일로리'],

  // 정형외과/재활
  ['골관절염', 'osteoarthritis', 'OA', '퇴행성관절염', '관절염'],
  ['척추', 'spine', '척추질환', '요통', 'low back pain', '추간판', 'disc'],
  ['어깨', 'shoulder', '회전근개', 'rotator cuff'],

  // 안과
  ['녹내장', 'glaucoma', '안압'],
  ['백내장', 'cataract', '수정체'],
  ['황반변성', 'macular degeneration', 'AMD', '망막', 'retina'],

  // 이비인후과
  ['수면무호흡', 'sleep apnea', 'OSA', '수면장애', 'sleep disorder'],
  ['어지럼증', 'vertigo', 'dizziness', '이석증', 'BPPV'],

  // 비뇨기
  ['전립선', 'prostate', '전립선암', 'prostate cancer', '전립선비대증', 'BPH'],
  ['요로감염', 'UTI', 'urinary tract infection'],
  ['신장암', 'renal cell carcinoma', 'RCC', '신세포암'],

  // 산부인과
  ['자궁경부암', 'cervical cancer', 'HPV', '인유두종바이러스'],
  ['난소암', 'ovarian cancer', '난소'],
  ['폐경', 'menopause', '호르몬대체요법', 'HRT'],

  // 소아
  ['소아', 'pediatric', '소아과', '소아청소년'],
  ['예방접종', 'vaccination', '소아백신', '영유아'],

  // 통증
  ['통증', 'pain', '만성통증', 'chronic pain', '통증의학'],
  ['편두통', 'migraine', '두통', 'headache'],
  ['신경병증', 'neuropathy', '신경병성통증', 'neuropathic pain'],

  // 정신건강
  ['우울증', 'depression', 'MDD', 'major depressive disorder', '우울장애'],
  ['불안', 'anxiety', '불안장애', 'anxiety disorder'],
  ['ADHD', '주의력결핍', 'attention deficit', '과잉행동'],
  ['조현병', 'schizophrenia', '정신분열'],

  // 영상/진단
  ['초음파', 'ultrasound', 'US', '초음파검사'],
  ['MRI', '자기공명영상', 'magnetic resonance imaging'],
  ['CT', '컴퓨터단층촬영', 'computed tomography'],
  ['PET', '양전자방출단층촬영', 'PET-CT', 'PET/CT'],

  // 기타 약물/개념
  ['바이오마커', 'biomarker', '생체표지자'],
  ['FIB-4', 'FIB4', '엘라스토그래피', 'elastography', 'Fibroscan', '파이브로스캔'],
  ['Resmetirom', '레스메티롬', 'THR-β agonist', '갑상선호르몬수용체'],
  ['인공지능', 'AI', 'artificial intelligence', '딥러닝', 'deep learning', '머신러닝', 'machine learning'],
  ['원격의료', 'telemedicine', 'telehealth', '비대면진료', '디지털헬스', 'digital health'],
  ['항응고제', 'anticoagulant', 'DOAC', 'NOAC', '와파린', 'warfarin'],
  ['스타틴', 'statin', '이상지질혈증', 'dyslipidemia', '고지혈증', 'hyperlipidemia', '고콜레스테롤'],
  ['항혈소판', 'antiplatelet', '아스피린', 'aspirin', '클로피도그렐', 'clopidogrel'],
];

// Normalize: strip hyphens, spaces, slashes, dots for fuzzy matching
function normalize(s) {
  return s.toLowerCase().replace(/[-\s\/.·]/g, '');
}

// Simple typo tolerance: swap adjacent chars, common letter substitutions
function generateTypoVariants(q) {
  const variants = new Set([q]);
  const lower = q.toLowerCase();

  // Swap adjacent characters (catches 'slgt2' -> 'sglt2')
  for (let i = 0; i < lower.length - 1; i++) {
    const swapped = lower.slice(0, i) + lower[i + 1] + lower[i] + lower.slice(i + 2);
    variants.add(swapped);
  }

  return [...variants];
}

// 검색어를 받아서 동의어 그룹에 해당하는 모든 용어를 반환
export function expandSynonyms(query) {
  const q = query.trim().toLowerCase();
  const qNorm = normalize(q);
  const expanded = new Set([query.trim()]);

  // Generate typo variants of the query
  const typoVariants = generateTypoVariants(qNorm);

  for (const group of SYNONYM_GROUPS) {
    const lowerGroup = group.map(t => t.toLowerCase());
    const normGroup = group.map(t => normalize(t));

    // Match using:
    // 1. Original: query <-> term substring match (min 4 chars to avoid false positives like "uti" in "semaglutide")
    // 2. Normalized: ignore hyphens/spaces (sglt-2 == sglt2)
    // 3. Typo variants: swapped chars (slgt2 -> sglt2)
    const MIN_SUB = 4; // minimum length for substring matching
    const match = lowerGroup.some((term, i) =>
      term === q || q === term ||
      (term.length >= MIN_SUB && q.includes(term)) || (q.length >= MIN_SUB && term.includes(q)) ||
      normGroup[i] === qNorm || qNorm === normGroup[i] ||
      (normGroup[i].length >= MIN_SUB && qNorm.includes(normGroup[i])) || (qNorm.length >= MIN_SUB && normGroup[i].includes(qNorm)) ||
      typoVariants.some(tv => (normGroup[i].length >= MIN_SUB && tv.includes(normGroup[i])) || (tv.length >= MIN_SUB && normGroup[i].includes(tv)))
    );

    if (match) {
      for (const term of group) {
        expanded.add(term);
      }
    }
  }

  return [...expanded];
}
