/**
 * Topic Tagger for Congress Analysis
 *
 * Rule-based tagger built from LLM-analyzed keyword patterns.
 * Assigns topic tags to events based on:
 *   1. Organization name → specialty mapping
 *   2. Title keyword matching → topic tags
 *   3. Combined scoring for multi-topic events
 *
 * Run once on full DB, then weekly on new scrapes.
 * "Unknown" tags accumulate for periodic LLM batch review.
 */

// ===== ORGANIZATION → SPECIALTY MAPPING =====
export const ORG_SPECIALTY = {
  // === 기간학회 (36개) ===
  '대한내과학회': '내과',
  '대한외과학회': '외과',
  '대한소아청소년과학회': '소아청소년과',
  '대한소아청소년과학회(19.3 명칭변경 대한소아과학회)': '소아청소년과',
  '대한산부인과학회': '산부인과',
  '대한정형외과학회': '정형외과',
  '대한신경외과학회': '신경외과',
  '대한심장혈관흉부외과학회': '흉부외과',
  '대한성형외과학회': '성형외과',
  '대한마취통증의학회': '마취통증의학',
  '대한영상의학회': '영상의학',
  '대한방사선종양학회': '방사선종양학',
  '대한병리학회': '병리학',
  '대한진단검사의학회': '진단검사의학',
  '대한재활의학회': '재활의학',
  '대한핵의학회': '핵의학',
  '대한가정의학회': '가정의학',
  '대한응급의학회': '응급의학',
  '대한비뇨의학회': '비뇨의학',
  '대한비뇨의학회(19.2 명칭변경 대한비뇨기과학회)': '비뇨의학',
  '대한안과학회': '안과',
  '대한이비인후과학회': '이비인후과',
  '대한피부과학회': '피부과',
  '대한신경정신의학회': '정신건강의학',
  '대한신경과학회': '신경과',
  '대한결핵및호흡기학회': '호흡기내과',
  '대한직업환경의학회': '직업환경의학',

  // === 주요 세부/전문학회 ===
  '대한소화기학회': '소화기내과',
  '대한소화기내시경학회': '소화기내시경',
  '대한간학회': '간질환',
  '대한심장학회': '심장내과',
  '대한당뇨병학회': '당뇨/내분비',
  '대한내분비학회': '내분비',
  '대한신장학회': '신장내과',
  '대한혈액학회': '혈액종양',
  '대한종양내과학회(17.5 명칭변경 한국임상암학회)': '종양내과',
  '대한류마티스학회': '류마티스',
  '대한천식알레르기학회': '알레르기',
  '대한감염학회': '감염내과',
  '대한비만학회': '비만',
  '대한통증학회': '통증의학',
  '대한대장항문학회': '대장항문외과',
  '대한뇌전증학회': '뇌전증/신경과',
  '대한갑상선학회': '갑상선',
  '대한갑상선내분비외과학회': '갑상선/내분비외과',
  '대한척추외과학회': '척추외과',
  '대한척추신경외과학회': '척추신경외과',
  '대한관절경학회': '관절경/정형외과',
  '대한골대사학회': '골대사',
  '대한노인병학회': '노인병',
  '대한치매학회': '치매/신경과',
  '대한두통학회': '두통/신경과',
  '대한뇌졸중학회': '뇌졸중',
  '대한신생아학회': '신생아학',
  '대한부정맥학회': '부정맥/심장',
  '대한고혈압학회': '고혈압',
  '대한이식학회': '이식',
  '대한소화기암학회': '소화기암',
  '대한유방암학회': '유방암',
  '대한폐암학회': '폐암',
  '대한두경부종양학회': '두경부종양',
  '대한항균요법학회': '감염/항균',
  '대한생활습관병학회': '생활습관병',

  // === 병원 ===
  '세브란스병원': '종합병원',
  '서울대학교병원': '종합병원',
  '서울아산병원': '종합병원',
  '삼성서울병원': '종합병원',
  '분당서울대학교병원': '종합병원',
  '경희대학교병원': '종합병원',
  '중앙대학교병원': '종합병원',
  '한양대학교병원': '종합병원',

  // === 기타 ===
  '대한개원의협의회': '일반/개원의',
  '대한의사협회': '의학일반',
  '국가생명윤리정책원': '윤리/정책',
  '한국여자의사회': '의학일반',
};

// ===== KEYWORD → TOPIC TAGS =====
// Each entry: [keywords[], topic_tag, weight]
// Keywords are matched case-insensitively against event title
export const TOPIC_RULES = [
  // === 간질환 / Hepatology ===
  [['간', 'liver', 'hepat', 'KASL', 'Liver Week', 'HCC', 'HBV', 'HCV', '간암', '간경변', '간염'], '간질환', 1.0],
  [['MASH', 'NASH', 'MASLD', 'NAFLD', 'MAFLD', '지방간', 'steatotic', 'steatohepatitis'], '지방간질환/MASH', 1.0],
  [['간이식', 'liver transplant'], '간이식', 1.0],

  // === 당뇨/내분비 ===
  [['당뇨', 'diabetes', 'DM', 'KDA', 'ICDM', 'insulin', '인슐린', 'glycem'], '당뇨병', 1.0],
  [['내분비', 'endocrin', '갑상선', 'thyroid', '부신', 'adrenal', '뇌하수체', 'pituitary'], '내분비', 1.0],

  // === 심혈관 ===
  [['심장', 'cardio', 'heart', '관상동맥', 'coronary', '심부전', 'heart failure', '심근'], '심장질환', 1.0],
  [['부정맥', 'arrhythm', '심방세동', 'atrial fibrillation', 'AF'], '부정맥', 1.0],
  [['고혈압', 'hypertension', 'blood pressure'], '고혈압', 1.0],
  [['동맥경화', 'atherosclerosis', '지질', 'lipid', 'cholesterol', '콜레스테롤', 'statin'], '이상지질혈증', 1.0],
  [['뇌졸중', 'stroke', '뇌경색', '뇌출혈'], '뇌졸중', 1.0],

  // === 종양/암 ===
  [['암', 'cancer', 'oncol', '종양', 'tumor', 'carcinoma', 'malignant'], '종양/암', 0.8],
  [['유방암', 'breast cancer'], '유방암', 1.0],
  [['폐암', 'lung cancer'], '폐암', 1.0],
  [['대장암', 'colorectal', 'colon cancer'], '대장암', 1.0],
  [['위암', 'gastric cancer', 'stomach cancer'], '위암', 1.0],
  [['면역항암', 'immunotherapy', 'checkpoint', 'PD-1', 'PD-L1', 'CAR-T'], '면역항암치료', 1.0],

  // === 비만/대사 ===
  [['비만', 'obesity', 'obese', 'bariatric', 'weight'], '비만', 1.0],
  [['대사', 'metabol', '대사증후군'], '대사질환', 0.8],
  [['GLP-1', 'semaglutide', 'tirzepatide', 'incretin'], 'GLP-1/비만치료제', 1.0],

  // === 호흡기 ===
  [['호흡기', 'respiratory', 'pulmon', '폐', 'lung', '천식', 'asthma', 'COPD'], '호흡기질환', 0.8],
  [['결핵', 'tuberculosis', 'TB'], '결핵', 1.0],
  [['알레르기', 'allergy', 'allergic'], '알레르기', 1.0],

  // === 소화기 ===
  [['소화기', 'gastro', 'GI', '위장', '내시경', 'endoscop', 'IBD', '염증성장질환'], '소화기', 0.8],
  [['Helicobacter', '헬리코박터'], '헬리코박터', 1.0],

  // === 신장 ===
  [['신장', 'kidney', 'renal', 'nephro', '투석', 'dialysis', 'CKD', '사구체'], '신장질환', 1.0],

  // === 신경과/정신과 ===
  [['뇌전증', 'epilep', '발작', 'seizure'], '뇌전증', 1.0],
  [['치매', 'dementia', 'Alzheimer', '알츠하이머', '인지'], '치매', 1.0],
  [['파킨슨', 'Parkinson', '운동장애'], '파킨슨/운동장애', 1.0],
  [['두통', 'headache', 'migraine', '편두통'], '두통', 1.0],
  [['우울', 'depression', '정신치료', 'psychotherapy', '정신건강'], '정신건강', 0.8],
  [['수면', 'sleep', '불면'], '수면장애', 1.0],

  // === 류마티스/면역 ===
  [['류마티스', 'rheumat', '관절염', 'arthritis', '자가면역', 'autoimmune', '루푸스', 'lupus'], '류마티스/면역', 1.0],

  // === 감염 ===
  [['감염', 'infect', '항생제', 'antibiotic', 'antimicrob', '패혈', 'sepsis', 'COVID', '코로나'], '감염', 0.8],

  // === 정형외과/척추 ===
  [['척추', 'spine', 'spinal', '요통', 'back pain'], '척추', 1.0],
  [['관절', 'joint', '무릎', 'knee', '어깨', 'shoulder', '고관절', 'hip'], '관절', 1.0],
  [['골절', 'fracture', '외상', 'trauma'], '외상/골절', 1.0],
  [['골다공증', 'osteopor', '골대사'], '골다공증', 1.0],

  // === 피부과 ===
  [['아토피', 'atopic', '건선', 'psoriasis', '습진', 'eczema', '피부'], '피부질환', 0.8],

  // === 영상/초음파 ===
  [['초음파', 'ultrasound', 'US', 'elastography'], '초음파', 0.8],
  [['CT', 'MRI', '영상', 'imaging', 'radiology'], '영상의학', 0.7],
  [['AI', 'artificial intelligence', '인공지능', 'deep learning', '딥러닝'], 'AI/디지털', 0.8],

  // === 수술/시술 ===
  [['로봇수술', 'robotic surgery', '복강경', 'laparoscop', '최소침습'], '최소침습수술', 1.0],
  [['이식', 'transplant'], '이식', 0.8],

  // === 제도/정책 ===
  [['연명의료', '생명윤리', '윤리', 'ethics'], '윤리/정책', 1.0],
  [['보험', 'insurance', '수가', '급여'], '보험/수가', 1.0],
  [['의료분쟁', '의료법', '법률'], '의료법', 1.0],
  [['감염관리', 'infection control'], '감염관리', 1.0],

  // === 이벤트 유형 태그 ===
  [['연수강좌', 'CME', '보수교육'], '_연수강좌', 0.5],
  [['학술대회', 'congress', 'conference', 'meeting', 'annual'], '_학술대회', 0.5],
  [['심포지엄', 'symposium'], '_심포지엄', 0.5],
  [['워크숍', 'workshop', '워크샵'], '_워크숍', 0.5],
  [['집담회'], '_집담회', 0.5],
];


/**
 * Tag a single event based on title and organization
 * Returns: { topics: string[], eventType: string, specialty: string }
 */
export function tagEvent(title, organization) {
  const result = {
    topics: [],
    eventTypes: [],
    specialty: '',
    confidence: 0,
  };

  // 1. Organization-based specialty
  const normalizedOrg = organization.trim();
  if (ORG_SPECIALTY[normalizedOrg]) {
    result.specialty = ORG_SPECIALTY[normalizedOrg];
  }

  // 2. Keyword-based topic matching
  const titleLower = (title || '').toLowerCase();
  const topicScores = new Map();

  for (const [keywords, tag, weight] of TOPIC_RULES) {
    for (const kw of keywords) {
      if (titleLower.includes(kw.toLowerCase())) {
        // Event type tags (prefixed with _)
        if (tag.startsWith('_')) {
          if (!result.eventTypes.includes(tag.substring(1))) {
            result.eventTypes.push(tag.substring(1));
          }
        } else {
          const current = topicScores.get(tag) || 0;
          topicScores.set(tag, Math.max(current, weight));
        }
        break; // One keyword match per rule is enough
      }
    }
  }

  // Sort topics by score
  const sorted = [...topicScores.entries()].sort((a, b) => b[1] - a[1]);
  result.topics = sorted.map(([tag]) => tag);
  result.confidence = sorted.length > 0 ? sorted[0][1] : 0;

  // 3. Fallback: use specialty as topic if no keyword match
  if (result.topics.length === 0 && result.specialty) {
    result.topics.push(result.specialty);
    result.confidence = 0.5;
  }

  return result;
}


/**
 * Tag all events in a JSON array
 */
export function tagEvents(events) {
  let tagged = 0, untagged = 0;

  for (const event of events) {
    const tags = tagEvent(event.title, event.organization);
    event.topics = tags.topics;
    event.eventTypes = tags.eventTypes;
    event.specialty = tags.specialty;
    event.tagConfidence = tags.confidence;

    if (tags.topics.length > 0) tagged++;
    else untagged++;
  }

  return { tagged, untagged, total: events.length };
}
