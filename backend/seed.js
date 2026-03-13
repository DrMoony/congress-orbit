import { initDb, rebuildFts } from './database.js';

const db = initDb();

// Clear existing data
db.exec(`
  DELETE FROM roles;
  DELETE FROM sessions;
  DELETE FROM conferences;
  DELETE FROM persons;
  DELETE FROM societies;
`);

// ==================== SOCIETIES ====================
const insertSociety = db.prepare(`
  INSERT INTO societies (name, name_en, specialty, website) VALUES (?, ?, ?, ?)
`);

const societies = [
  ['대한내과학회', 'Korean Association of Internal Medicine', '내과', 'https://www.kaim.or.kr'],
  ['대한외과학회', 'Korean Surgical Society', '외과', 'https://www.surgery.or.kr'],
  ['대한소화기학회', 'Korean Society of Gastroenterology', '소화기내과', 'https://www.gastrokorea.org'],
  ['대한간학회', 'Korean Association for the Study of the Liver', '간학', 'https://www.kasl.org'],
  ['대한심장학회', 'Korean Society of Cardiology', '심장내과', 'https://www.circulation.or.kr'],
  ['대한당뇨병학회', 'Korean Diabetes Association', '당뇨/내분비', 'https://www.diabetes.or.kr'],
  ['대한비만학회', 'Korean Society for the Study of Obesity', '비만', 'https://www.kosso.or.kr'],
  ['대한종양내과학회', 'Korean Association for Clinical Oncology', '종양내과', 'https://www.kacokorea.org'],
  ['대한감염학회', 'Korean Society of Infectious Diseases', '감염내과', 'https://www.ksid.or.kr'],
  ['대한호흡기학회', 'Korean Academy of Tuberculosis and Respiratory Diseases', '호흡기내과', 'https://www.lungkorea.org'],
  ['대한류마티스학회', 'Korean College of Rheumatology', '류마티스내과', 'https://www.rheum.or.kr'],
  ['대한신장학회', 'Korean Society of Nephrology', '신장내과', 'https://www.ksn.or.kr'],
  ['대한신경과학회', 'Korean Neurological Association', '신경과', 'https://www.neuro.or.kr'],
  ['대한정신건강의학회', 'Korean Neuropsychiatric Association', '정신건강의학과', 'https://www.knpa.or.kr'],
  ['대한소아청소년과학회', 'Korean Pediatric Society', '소아청소년과', 'https://www.pediatrics.or.kr'],
  ['대한산부인과학회', 'Korean Society of Obstetrics and Gynecology', '산부인과', 'https://www.ksog.org'],
  ['대한정형외과학회', 'Korean Orthopaedic Association', '정형외과', 'https://www.koa.or.kr'],
  ['대한피부과학회', 'Korean Dermatological Association', '피부과', 'https://www.derma.or.kr'],
  ['대한비뇨의학회', 'Korean Urological Association', '비뇨의학과', 'https://www.urology.or.kr'],
  ['대한안과학회', 'Korean Ophthalmological Society', '안과', 'https://www.ophthalmology.org'],
];

const societyIds = {};
for (const [name, nameEn, specialty, website] of societies) {
  const { lastInsertRowid } = insertSociety.run(name, nameEn, specialty, website);
  societyIds[name] = lastInsertRowid;
}

// ==================== CONFERENCES ====================
const insertConference = db.prepare(`
  INSERT INTO conferences (society_id, name, type, start_date, end_date, venue, city, status, year, source_url)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`);

const conferences = [
  // 내과
  [societyIds['대한내과학회'], '2026 대한내과학회 춘계학술대회', 'academic_conference', '2026-04-18', '2026-04-19', '코엑스 (COEX)', '서울', 'upcoming', 2026, ''],
  [societyIds['대한내과학회'], '2026 대한내과학회 추계학술대회', 'academic_conference', '2026-10-23', '2026-10-24', '벡스코 (BEXCO)', '부산', 'upcoming', 2026, ''],
  // 외과
  [societyIds['대한외과학회'], '제78회 대한외과학회 학술대회', 'academic_conference', '2026-04-09', '2026-04-11', '서울드래곤시티', '서울', 'upcoming', 2026, ''],
  // 소화기
  [societyIds['대한소화기학회'], '2026 소화기주간 (Digestive Disease Week Korea)', 'academic_conference', '2026-05-28', '2026-05-30', '코엑스 (COEX)', '서울', 'upcoming', 2026, ''],
  // 간학회 - MASH/NAFLD
  [societyIds['대한간학회'], '제32회 대한간학회 학술대회', 'academic_conference', '2026-06-11', '2026-06-13', '코엑스 (COEX)', '서울', 'upcoming', 2026, ''],
  [societyIds['대한간학회'], '2026 KASL 연수강좌: MASH의 최신 진단과 치료', 'workshop', '2026-03-21', '2026-03-21', '서울대학교 의과대학', '서울', 'upcoming', 2026, ''],
  // 심장
  [societyIds['대한심장학회'], '2026 대한심장학회 춘계학술대회', 'academic_conference', '2026-04-24', '2026-04-26', '코엑스 (COEX)', '서울', 'upcoming', 2026, ''],
  [societyIds['대한심장학회'], 'Korean Cardiovascular Conference 2026', 'academic_conference', '2026-10-15', '2026-10-17', '킨텍스 (KINTEX)', '고양', 'upcoming', 2026, ''],
  // 당뇨
  [societyIds['대한당뇨병학회'], '2026 대한당뇨병학회 춘계학술대회', 'academic_conference', '2026-05-15', '2026-05-16', 'aT센터', '서울', 'upcoming', 2026, ''],
  // 비만
  [societyIds['대한비만학회'], '2026 대한비만학회 춘계학술대회', 'academic_conference', '2026-04-11', '2026-04-12', '서울드래곤시티', '서울', 'upcoming', 2026, ''],
  [societyIds['대한비만학회'], 'Obesity & MASH International Symposium 2026', 'academic_conference', '2026-09-05', '2026-09-06', '코엑스 (COEX)', '서울', 'upcoming', 2026, ''],
  // 종양내과
  [societyIds['대한종양내과학회'], '2026 KACO Annual Meeting', 'academic_conference', '2026-06-19', '2026-06-20', '코엑스 (COEX)', '서울', 'upcoming', 2026, ''],
  // 감염
  [societyIds['대한감염학회'], '제28회 대한감염학회 춘계학술대회', 'academic_conference', '2026-05-08', '2026-05-09', '그랜드워커힐', '서울', 'upcoming', 2026, ''],
  // 호흡기
  [societyIds['대한호흡기학회'], '2026 대한호흡기학회 추계학술대회', 'academic_conference', '2026-11-06', '2026-11-07', '코엑스 (COEX)', '서울', 'upcoming', 2026, ''],
  // 류마티스
  [societyIds['대한류마티스학회'], '2026 대한류마티스학회 학술대회', 'academic_conference', '2026-05-22', '2026-05-23', '롯데호텔월드', '서울', 'upcoming', 2026, ''],
  // 신장
  [societyIds['대한신장학회'], '2026 대한신장학회 춘계학술대회', 'academic_conference', '2026-04-04', '2026-04-05', '그랜드하얏트', '서울', 'upcoming', 2026, ''],
  // 신경과
  [societyIds['대한신경과학회'], '제45회 대한신경과학회 학술대회', 'academic_conference', '2026-09-18', '2026-09-19', '벡스코 (BEXCO)', '부산', 'upcoming', 2026, ''],
  // 소아청소년과
  [societyIds['대한소아청소년과학회'], '2026 대한소아청소년과학회 춘계학술대회', 'academic_conference', '2026-04-17', '2026-04-18', '코엑스 (COEX)', '서울', 'upcoming', 2026, ''],
  // 산부인과
  [societyIds['대한산부인과학회'], '제72회 대한산부인과학회 학술대회', 'academic_conference', '2026-09-11', '2026-09-12', '코엑스 (COEX)', '서울', 'upcoming', 2026, ''],
  // 정형외과
  [societyIds['대한정형외과학회'], '2026 대한정형외과학회 학술대회', 'academic_conference', '2026-10-29', '2026-10-31', '코엑스 (COEX)', '서울', 'upcoming', 2026, ''],
  // 피부과
  [societyIds['대한피부과학회'], '2026 대한피부과학회 춘계학술대회', 'academic_conference', '2026-04-25', '2026-04-26', '세종대학교 컨벤션센터', '서울', 'upcoming', 2026, ''],
];

const confIds = {};
for (const c of conferences) {
  const { lastInsertRowid } = insertConference.run(...c);
  confIds[c[1]] = lastInsertRowid;
}

// ==================== PERSONS ====================
const insertPerson = db.prepare(`
  INSERT INTO persons (name, name_en, affiliation, department, specialty) VALUES (?, ?, ?, ?, ?)
`);

const personsList = [
  // 내과 / 심혈관
  ['김영훈', 'Kim Young-hoon', '서울대학교병원', '순환기내과', '심혈관'],
  ['박성하', 'Park Sung-ha', '연세대학교 세브란스병원', '심장내과', '심혈관'],
  ['이해영', 'Lee Hae-young', '서울대학교병원', '순환기내과', '심혈관/고혈압'],
  ['정보영', 'Chung Bo-young', '삼성서울병원', '심장내과', '심부전/심근병증'],
  ['최동주', 'Choi Dong-ju', '서울아산병원', '심장내과', '부정맥'],
  // 소화기 / 간 / MASH
  ['임영석', 'Lim Young-suk', '서울아산병원', '소화기내과', '간질환/MASH'],
  ['유수종', 'Yoo Su-jong', '서울대학교병원', '소화기내과', '간섬유화/NAFLD'],
  ['전대원', 'Jun Dae-won', '한양대학교병원', '소화기내과', 'MASH/대사간질환'],
  ['배시현', 'Bae Si-hyun', '서울대학교병원', '소화기내과', '간암/만성간질환'],
  ['이한주', 'Lee Han-ju', '연세대학교 세브란스병원', '소화기내과', '소화기종양'],
  // 비만 / 내분비
  ['강수민', 'Kang Su-min', '고려대학교안암병원', '내분비내과', '비만/대사'],
  ['김미경', 'Kim Mi-kyung', '서울대학교병원', '내분비내과', '비만/MASH'],
  ['박경수', 'Park Kyung-soo', '서울대학교병원', '내분비내과', '당뇨병'],
  ['문재훈', 'Moon Jae-hoon', '삼성서울병원', '내분비내과', '비만/당뇨'],
  ['이승환', 'Lee Seung-hwan', '가톨릭대학교 서울성모병원', '내분비내과', '비만약물치료'],
  // 종양내과
  ['박성렬', 'Park Sung-ryul', '서울아산병원', '종양내과', '폐암/면역항암'],
  ['임석아', 'Im Seock-ah', '서울대학교병원', '종양내과', '유방암'],
  ['김태원', 'Kim Tae-won', '삼성서울병원', '종양내과', '위암/소화기암'],
  ['이근욱', 'Lee Keun-wook', '서울대학교병원', '종양내과', '간암/담도암'],
  // 감염내과
  ['김남중', 'Kim Nam-joong', '서울대학교병원', '감염내과', '신종감염병'],
  ['최원석', 'Choi Won-suk', '고려대학교안산병원', '감염내과', '백신/예방접종'],
  ['정기석', 'Chung Ki-suk', '한림대학교성심병원', '감염내과', '호흡기감염'],
  // 호흡기
  ['이관호', 'Lee Kwan-ho', '서울대학교병원', '호흡기내과', 'COPD/천식'],
  ['박무석', 'Park Moo-suk', '연세대학교 세브란스병원', '호흡기내과', '폐섬유화'],
  // 류마티스
  ['송영욱', 'Song Young-wook', '서울대학교병원', '류마티스내과', '류마티스관절염'],
  ['이은영', 'Lee Eun-young', '서울아산병원', '류마티스내과', '자가면역질환'],
  // 신장
  ['한승혁', 'Han Seung-hyeok', '서울대학교병원', '신장내과', '만성신장질환'],
  ['김성권', 'Kim Sung-kwon', '서울대학교병원', '신장내과', '투석/이식'],
  // 신경과
  ['김만호', 'Kim Man-ho', '서울대학교병원', '신경과', '치매/퇴행성질환'],
  ['이준홍', 'Lee Jun-hong', '서울아산병원', '신경과', '뇌졸중'],
  // 외과
  ['이형진', 'Lee Hyung-jin', '서울대학교병원', '외과', '비만대사수술'],
  ['김형호', 'Kim Hyung-ho', '서울아산병원', '외과', '위장관수술'],
  // 소아청소년과
  ['신윤정', 'Shin Yoon-jung', '서울대학교어린이병원', '소아청소년과', '소아감염'],
  ['김재영', 'Kim Jae-young', '삼성서울병원', '소아청소년과', '소아호흡기'],
  // 산부인과
  ['김용범', 'Kim Yong-bum', '서울대학교병원', '산부인과', '부인종양'],
  ['이지연', 'Lee Ji-yeon', '삼성서울병원', '산부인과', '생식내분비'],
  // 피부과
  ['조소연', 'Cho So-yeon', '서울대학교병원', '피부과', '아토피/면역피부질환'],
  ['박경찬', 'Park Kyung-chan', '서울대학교병원', '피부과', '피부종양'],
  // 정형외과
  ['이동원', 'Lee Dong-won', '서울아산병원', '정형외과', '관절/스포츠의학'],
  ['김종민', 'Kim Jong-min', '서울대학교병원', '정형외과', '척추'],
];

const personIds = {};
for (const p of personsList) {
  const { lastInsertRowid } = insertPerson.run(...p);
  personIds[p[0]] = lastInsertRowid;
}

// ==================== SESSIONS & ROLES ====================
const insertSession = db.prepare(`
  INSERT INTO sessions (conference_id, title, topic, category, session_type, date, start_time, end_time, room)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
`);
const insertRole = db.prepare(`
  INSERT INTO roles (person_id, session_id, role_type, presentation_title, presentation_topic)
  VALUES (?, ?, ?, ?, ?)
`);

// Helper
function addSession(confName, sessionData, rolesList) {
  const cId = confIds[confName];
  if (!cId) { console.log('Conference not found:', confName); return; }
  const { lastInsertRowid: sId } = insertSession.run(
    cId, sessionData.title, sessionData.topic, sessionData.category,
    sessionData.type, sessionData.date, sessionData.start, sessionData.end, sessionData.room
  );
  for (const r of rolesList) {
    const pId = personIds[r.person];
    if (!pId) { console.log('Person not found:', r.person); continue; }
    insertRole.run(pId, sId, r.role, r.title || null, r.topic || sessionData.topic);
  }
}

// === 대한심장학회 춘계 ===
addSession('2026 대한심장학회 춘계학술대회', {
  title: '심부전의 최신 약물치료 전략', topic: '심부전, 약물치료, SGLT2 억제제', category: '심혈관',
  type: 'symposium', date: '2026-04-24', start: '09:00', end: '10:30', room: 'Hall A'
}, [
  { person: '정보영', role: 'chairperson' },
  { person: '박성하', role: 'speaker', title: 'SGLT2 억제제의 심부전 치료 근거와 임상 적용', topic: 'SGLT2 억제제, 심부전' },
  { person: '김영훈', role: 'speaker', title: 'GLP-1 수용체작용제의 심혈관 보호 효과', topic: 'GLP-1 RA, 심혈관 보호' },
]);

addSession('2026 대한심장학회 춘계학술대회', {
  title: '고혈압 진료의 새로운 패러다임', topic: '고혈압, 진료 가이드라인, 동맥경직도', category: '심혈관',
  type: 'symposium', date: '2026-04-24', start: '11:00', end: '12:30', room: 'Hall A'
}, [
  { person: '이해영', role: 'chairperson' },
  { person: '이해영', role: 'speaker', title: '2026 고혈압 진료 가이드라인 업데이트', topic: '고혈압, 가이드라인' },
]);

addSession('2026 대한심장학회 춘계학술대회', {
  title: '관상동맥질환에서의 중재시술 최신 동향', topic: '관상동맥질환, PCI, IVUS', category: '심혈관',
  type: 'symposium', date: '2026-04-25', start: '09:00', end: '10:30', room: 'Hall B'
}, [
  { person: '최동주', role: 'chairperson' },
  { person: '김영훈', role: 'speaker', title: '복잡 관상동맥 병변에 대한 중재시술 전략', topic: 'PCI, 복잡병변' },
]);

addSession('2026 대한심장학회 춘계학술대회', {
  title: 'Obesity-Cardio-Metabolic Connection', topic: '비만, 심혈관, 대사증후군', category: '심혈관/비만',
  type: 'symposium', date: '2026-04-25', start: '14:00', end: '15:30', room: 'Hall C'
}, [
  { person: '박성하', role: 'chairperson' },
  { person: '강수민', role: 'speaker', title: '비만이 심혈관 위험에 미치는 영향: 최신 근거', topic: '비만, 심혈관 위험' },
  { person: '문재훈', role: 'speaker', title: 'GLP-1 RA와 심혈관 아웃컴: SELECT 이후의 임상 전략', topic: 'GLP-1 RA, 심혈관, 비만' },
]);

// === 대한간학회 - MASH 연수강좌 ===
addSession('2026 KASL 연수강좌: MASH의 최신 진단과 치료', {
  title: 'MASH 개요 및 역학', topic: 'MASH, NAFLD, 역학, 진단기준', category: 'MASH/간질환',
  type: 'lecture', date: '2026-03-21', start: '09:00', end: '09:40', room: '대강당'
}, [
  { person: '임영석', role: 'speaker', title: 'MASH의 정의, 역학, 그리고 명명법 변경의 의미', topic: 'MASH, NAFLD, 역학' },
]);

addSession('2026 KASL 연수강좌: MASH의 최신 진단과 치료', {
  title: 'MASH의 비침습적 진단', topic: 'MASH, 비침습적 진단, FIB-4, 엘라스토그래피', category: 'MASH/간질환',
  type: 'lecture', date: '2026-03-21', start: '09:40', end: '10:20', room: '대강당'
}, [
  { person: '유수종', role: 'speaker', title: 'MASH 비침습적 진단의 현재와 미래', topic: 'MASH, 비침습적 진단' },
]);

addSession('2026 KASL 연수강좌: MASH의 최신 진단과 치료', {
  title: 'MASH 신약 개발의 현황', topic: 'MASH, 신약, Resmetirom, 임상시험', category: 'MASH/간질환',
  type: 'lecture', date: '2026-03-21', start: '10:30', end: '11:10', room: '대강당'
}, [
  { person: '전대원', role: 'chairperson' },
  { person: '배시현', role: 'speaker', title: 'Resmetirom을 포함한 MASH 신약의 최신 임상 근거', topic: 'MASH, Resmetirom, 신약개발' },
]);

addSession('2026 KASL 연수강좌: MASH의 최신 진단과 치료', {
  title: 'MASH와 비만: 통합적 관리 전략', topic: 'MASH, 비만, GLP-1 RA, 비만대사수술', category: 'MASH/비만',
  type: 'panel', date: '2026-03-21', start: '11:10', end: '12:00', room: '대강당'
}, [
  { person: '임영석', role: 'chairperson' },
  { person: '김미경', role: 'speaker', title: '비만 동반 MASH 환자에서 GLP-1 수용체작용제의 역할', topic: 'MASH, GLP-1 RA, 비만' },
  { person: '이형진', role: 'speaker', title: 'MASH 환자에서 비만대사수술의 효과와 적응증', topic: 'MASH, 비만대사수술' },
]);

// === 대한간학회 학술대회 ===
addSession('제32회 대한간학회 학술대회', {
  title: 'MASH-Related HCC: Emerging Challenges', topic: '간암, MASH, 간세포암', category: 'MASH/간암',
  type: 'symposium', date: '2026-06-12', start: '09:00', end: '10:30', room: 'Grand Ballroom A'
}, [
  { person: '배시현', role: 'chairperson' },
  { person: '이근욱', role: 'speaker', title: 'MASH 관련 간세포암의 발생 기전과 위험인자', topic: 'MASH, HCC, 위험인자' },
  { person: '임영석', role: 'speaker', title: 'MASH-HCC의 감시와 조기진단 전략', topic: 'MASH, HCC, 조기진단' },
]);

// === 대한비만학회 춘계 ===
addSession('2026 대한비만학회 춘계학술대회', {
  title: '비만 약물치료의 새로운 시대', topic: '비만, GLP-1 RA, 세마글루타이드, 티르제파타이드', category: '비만',
  type: 'symposium', date: '2026-04-11', start: '09:00', end: '10:30', room: 'Grand Hall'
}, [
  { person: '강수민', role: 'chairperson' },
  { person: '이승환', role: 'speaker', title: '새로운 비만 약물의 장기 효능과 안전성', topic: '비만, 약물치료, 장기안전성' },
  { person: '문재훈', role: 'speaker', title: '티르제파타이드: 이중 작용 기전과 임상 성적', topic: '티르제파타이드, GIP/GLP-1' },
]);

addSession('2026 대한비만학회 춘계학술대회', {
  title: '비만과 MASH: 치료 연계 전략', topic: '비만, MASH, 통합치료', category: '비만/MASH',
  type: 'symposium', date: '2026-04-11', start: '11:00', end: '12:30', room: 'Grand Hall'
}, [
  { person: '김미경', role: 'chairperson' },
  { person: '전대원', role: 'speaker', title: '비만 환자에서 MASH 선별과 관리', topic: '비만, MASH, 선별검사' },
  { person: '이형진', role: 'speaker', title: '비만대사수술 후 MASH 개선 효과', topic: '비만대사수술, MASH' },
]);

addSession('2026 대한비만학회 춘계학술대회', {
  title: '소아청소년 비만의 관리', topic: '소아비만, 생활습관, 약물치료', category: '비만/소아',
  type: 'lecture', date: '2026-04-12', start: '09:00', end: '10:00', room: 'Room 201'
}, [
  { person: '신윤정', role: 'speaker', title: '소아청소년 비만의 동반질환과 조기중재', topic: '소아비만, 동반질환' },
]);

// === Obesity & MASH International Symposium ===
addSession('Obesity & MASH International Symposium 2026', {
  title: 'Global Perspective on Obesity-MASH Nexus', topic: 'Obesity, MASH, 글로벌 동향', category: '비만/MASH',
  type: 'symposium', date: '2026-09-05', start: '09:00', end: '10:30', room: 'Hall A'
}, [
  { person: '임영석', role: 'chairperson' },
  { person: '강수민', role: 'speaker', title: 'Asian Phenotype of Obesity and Metabolic Liver Disease', topic: 'Obesity, MASH, Asian' },
  { person: '유수종', role: 'speaker', title: 'Non-invasive Assessment in MASH: Bridging the Gap', topic: 'MASH, 비침습적진단' },
]);

addSession('Obesity & MASH International Symposium 2026', {
  title: '차세대 비만/MASH 치료 파이프라인', topic: '비만, MASH, 신약, 임상시험', category: '비만/MASH',
  type: 'symposium', date: '2026-09-05', start: '14:00', end: '15:30', room: 'Hall A'
}, [
  { person: '전대원', role: 'chairperson' },
  { person: '이승환', role: 'speaker', title: '비만/MASH 동시 표적 치료제의 미래', topic: '비만, MASH, 신약' },
  { person: '배시현', role: 'speaker', title: 'MASH 임상시험의 최신 동향과 평가변수', topic: 'MASH, 임상시험, endpoint' },
]);

// === 대한당뇨병학회 ===
addSession('2026 대한당뇨병학회 춘계학술대회', {
  title: '당뇨병 환자의 심혈관 위험 관리', topic: '당뇨병, 심혈관, SGLT2 억제제', category: '당뇨/심혈관',
  type: 'symposium', date: '2026-05-15', start: '09:00', end: '10:30', room: 'Hall A'
}, [
  { person: '박경수', role: 'chairperson' },
  { person: '박성하', role: 'speaker', title: '당뇨병 환자의 심혈관질환 예방: 최신 가이드라인', topic: '당뇨, 심혈관, 가이드라인' },
  { person: '김영훈', role: 'speaker', title: 'SGLT2 억제제의 심신보호 효과', topic: 'SGLT2 억제제, 심신보호' },
]);

addSession('2026 대한당뇨병학회 춘계학술대회', {
  title: '비만 동반 당뇨병의 치료 전략', topic: '비만, 당뇨병, GLP-1 RA, 체중관리', category: '당뇨/비만',
  type: 'symposium', date: '2026-05-15', start: '11:00', end: '12:30', room: 'Hall B'
}, [
  { person: '문재훈', role: 'chairperson' },
  { person: '이승환', role: 'speaker', title: '비만 동반 2형 당뇨병에서 체중 중심 치료 접근', topic: '비만, 당뇨, 체중관리' },
  { person: '김미경', role: 'speaker', title: 'GLP-1 RA 기반 병합요법의 최적화', topic: 'GLP-1 RA, 병합요법' },
]);

// === 대한종양내과학회 ===
addSession('2026 KACO Annual Meeting', {
  title: '면역항암치료의 최신 동향', topic: '면역항암, 면역관문억제제, 바이오마커', category: '종양',
  type: 'symposium', date: '2026-06-19', start: '09:00', end: '10:30', room: 'Hall A'
}, [
  { person: '박성렬', role: 'chairperson' },
  { person: '임석아', role: 'speaker', title: '유방암에서의 면역항암치료: 어디까지 왔나', topic: '유방암, 면역항암' },
  { person: '김태원', role: 'speaker', title: '위암에서 면역관문억제제의 1차 치료 적용', topic: '위암, 면역관문억제제' },
]);

addSession('2026 KACO Annual Meeting', {
  title: '간담도계 암의 표적치료와 면역치료', topic: '간암, 담도암, 표적치료, 면역치료', category: '종양/간암',
  type: 'symposium', date: '2026-06-19', start: '14:00', end: '15:30', room: 'Hall B'
}, [
  { person: '이근욱', role: 'chairperson' },
  { person: '이근욱', role: 'speaker', title: '간세포암의 1차 병합 면역치료: 현재와 미래', topic: '간암, 면역치료, 병합' },
  { person: '배시현', role: 'speaker', title: 'MASH 관련 HCC에서의 치료 전략', topic: 'MASH, HCC, 치료전략' },
]);

// === 대한감염학회 ===
addSession('제28회 대한감염학회 춘계학술대회', {
  title: '신종 감염병 대비와 대응', topic: '신종감염병, 팬데믹, 감시체계', category: '감염',
  type: 'symposium', date: '2026-05-08', start: '09:00', end: '10:30', room: 'Hall A'
}, [
  { person: '김남중', role: 'chairperson' },
  { person: '정기석', role: 'speaker', title: '호흡기 신종 감염병의 조기 감시 전략', topic: '신종감염병, 호흡기, 감시' },
  { person: '최원석', role: 'speaker', title: '차세대 백신 플랫폼과 팬데믹 대비', topic: '백신, 팬데믹, mRNA' },
]);

// === 대한호흡기학회 ===
addSession('2026 대한호흡기학회 추계학술대회', {
  title: 'COPD 치료의 새로운 접근', topic: 'COPD, 흡입제, 생물학적 제제', category: '호흡기',
  type: 'symposium', date: '2026-11-06', start: '09:00', end: '10:30', room: 'Grand Hall'
}, [
  { person: '이관호', role: 'chairperson' },
  { person: '이관호', role: 'speaker', title: 'COPD에서 생물학적 제제의 역할: 현재와 전망', topic: 'COPD, 생물학적 제제' },
  { person: '박무석', role: 'speaker', title: '흡입제 선택과 폐기능 보존 전략', topic: 'COPD, 흡입제, 폐기능' },
]);

// === 대한류마티스학회 ===
addSession('2026 대한류마티스학회 학술대회', {
  title: '류마티스 관절염의 표적치료', topic: '류마티스관절염, JAK 억제제, 생물학적 제제', category: '류마티스',
  type: 'symposium', date: '2026-05-22', start: '09:00', end: '10:30', room: 'Hall A'
}, [
  { person: '송영욱', role: 'chairperson' },
  { person: '이은영', role: 'speaker', title: 'JAK 억제제의 장기 안전성 데이터 업데이트', topic: 'JAK 억제제, 안전성' },
  { person: '송영욱', role: 'speaker', title: '류마티스 관절염 치료 알고리즘의 변화', topic: '류마티스관절염, 치료전략' },
]);

// === 대한신장학회 ===
addSession('2026 대한신장학회 춘계학술대회', {
  title: '만성신장질환과 심혈관 위험', topic: 'CKD, 심혈관, SGLT2 억제제', category: '신장/심혈관',
  type: 'symposium', date: '2026-04-04', start: '09:00', end: '10:30', room: 'Hall A'
}, [
  { person: '한승혁', role: 'chairperson' },
  { person: '한승혁', role: 'speaker', title: 'CKD 환자의 심혈관 위험 관리: SGLT2 억제제를 중심으로', topic: 'CKD, 심혈관, SGLT2' },
  { person: '김성권', role: 'speaker', title: '당뇨병성 신장질환에서 Finerenone의 역할', topic: 'DKD, Finerenone, 신보호' },
]);

// === 대한신경과학회 ===
addSession('제45회 대한신경과학회 학술대회', {
  title: '알츠하이머병 치료의 새로운 시대', topic: '알츠하이머, 아밀로이드 항체, 레카네맙', category: '신경과',
  type: 'symposium', date: '2026-09-18', start: '09:00', end: '10:30', room: 'Hall A'
}, [
  { person: '김만호', role: 'chairperson' },
  { person: '김만호', role: 'speaker', title: '항아밀로이드 항체 치료의 국내 적용 전략', topic: '알츠하이머, 항아밀로이드, 레카네맙' },
  { person: '이준홍', role: 'speaker', title: '뇌졸중 후 인지장애와 치매 예방', topic: '뇌졸중, 인지장애, 치매예방' },
]);

// === 대한내과학회 춘계 ===
addSession('2026 대한내과학회 춘계학술대회', {
  title: '내과 통합 심포지엄: 비만과 대사질환', topic: '비만, 대사질환, MASH, 심혈관', category: '내과/비만',
  type: 'symposium', date: '2026-04-18', start: '09:00', end: '10:30', room: 'Grand Hall'
}, [
  { person: '박경수', role: 'chairperson' },
  { person: '강수민', role: 'speaker', title: '비만의 병태생리와 최신 약물치료', topic: '비만, 병태생리, 약물치료' },
  { person: '전대원', role: 'speaker', title: 'MASH: 내과의사가 알아야 할 핵심 포인트', topic: 'MASH, 내과, 진단/치료' },
  { person: '박성하', role: 'speaker', title: '비만 환자의 심혈관 위험 평가와 관리', topic: '비만, 심혈관, 위험평가' },
]);

addSession('2026 대한내과학회 춘계학술대회', {
  title: '소화기암 최신 치료', topic: '소화기암, 면역항암, 표적치료', category: '종양/소화기',
  type: 'symposium', date: '2026-04-18', start: '14:00', end: '15:30', room: 'Hall B'
}, [
  { person: '김태원', role: 'chairperson' },
  { person: '이한주', role: 'speaker', title: '대장암의 면역치료: 바이오마커 기반 접근', topic: '대장암, 면역치료, 바이오마커' },
  { person: '이근욱', role: 'speaker', title: '간세포암 전신치료의 변화', topic: '간암, 전신치료, 면역치료' },
]);

// === 소화기주간 ===
addSession('2026 소화기주간 (Digestive Disease Week Korea)', {
  title: 'MASH에서 간암까지: 연속체의 관리', topic: 'MASH, 간암, 간경변, 연속체', category: 'MASH/간암',
  type: 'symposium', date: '2026-05-29', start: '09:00', end: '10:30', room: 'Hall A'
}, [
  { person: '유수종', role: 'chairperson' },
  { person: '임영석', role: 'speaker', title: 'MASH에서 간경변 진행: 예측과 예방', topic: 'MASH, 간경변, 진행예측' },
  { person: '이근욱', role: 'speaker', title: 'MASH 관련 간암의 감시 전략', topic: 'MASH, 간암, 감시' },
]);

addSession('2026 소화기주간 (Digestive Disease Week Korea)', {
  title: '소화기 내시경 혁신', topic: '내시경, AI, 로봇, 조기진단', category: '소화기',
  type: 'symposium', date: '2026-05-29', start: '14:00', end: '15:30', room: 'Hall B'
}, [
  { person: '이한주', role: 'chairperson' },
  { person: '이한주', role: 'speaker', title: 'AI 활용 내시경 진단의 현재와 미래', topic: 'AI, 내시경, 조기진단' },
]);

// === 대한외과학회 ===
addSession('제78회 대한외과학회 학술대회', {
  title: '비만대사수술의 최신 동향', topic: '비만대사수술, 수술적 치료, 대사개선', category: '외과/비만',
  type: 'symposium', date: '2026-04-10', start: '09:00', end: '10:30', room: 'Hall A'
}, [
  { person: '이형진', role: 'chairperson' },
  { person: '이형진', role: 'speaker', title: '비만대사수술의 국내 현황과 미래 전략', topic: '비만대사수술, 국내현황' },
  { person: '김형호', role: 'speaker', title: '로봇 비만대사수술의 최신 기법', topic: '로봇수술, 비만대사' },
]);

// Rebuild FTS indexes
rebuildFts();

console.log('✅ Seed data inserted successfully!');
console.log(`   Societies: ${db.prepare('SELECT COUNT(*) as c FROM societies').get().c}`);
console.log(`   Conferences: ${db.prepare('SELECT COUNT(*) as c FROM conferences').get().c}`);
console.log(`   Sessions: ${db.prepare('SELECT COUNT(*) as c FROM sessions').get().c}`);
console.log(`   Persons: ${db.prepare('SELECT COUNT(*) as c FROM persons').get().c}`);
console.log(`   Roles: ${db.prepare('SELECT COUNT(*) as c FROM roles').get().c}`);
