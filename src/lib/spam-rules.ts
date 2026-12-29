/**
 * 콩밭·댓글·톡·후기의 광고 글을 글자만 보고 가려내는 규칙 (DB·요청과 무관한 순수 함수)
 * - block: 누가 봐도 업소·도박 광고 → 올리지 않음
 * - hold : 홍보 같지만 확실하지 않음 → 숨긴 채 받아 두고 운영자가 공개하거나 지움
 *
 * 금융 준비생이 실제로 쓸 말(유흥주점 보증 제한 업종, 상품권 현금화 기사, 대포통장 예방 …)은
 * 그 말 하나로는 걸리지 않고, 연락처·홍보 문구가 함께 있을 때만 걸려요.
 * 메신저 아이디('카:아이디', '친추')와 소액결제·현금화 말이 함께 있으면 바로 막아요. 아이디만 있으면 약한 신호 하나로만 셉니다.
 */

export type SpamAction = "ok" | "hold" | "block";
export interface SpamResult {
  action: SpamAction;
  reasons: string[];
}

const BLOCK_AT = 10;
const HOLD_AT = 3;

/** 그 자체로 광고인 말 */
const STRONG: RegExp[] = [
  /(룸|풀|텐|하드|란제리)\s?(살롱|싸롱|쌀롱)/,
  /텐프로|하이퍼\s?블릭|셔츠\s?룸|레깅스\s?룸|란제리\s?룸|호스트\s?(바|빠)|호빠/,
  /(출장|홈케어)\s?(마사지|안마|샵|업소|아가씨|만남)/,
  /스웨디시|휴게텔|안마방|키스방|립카페|오피\s?사이트|오피스텔\s?만남|애인\s?대행/,
  /(^|\s)조건만남/,
  /(노래방|노래빠|가라오케)\s?(도우미|초이스|아가씨|픽업)|(^|\s)(룸|유흥)\s?알바|밤알바\s?(구인|모집|문의)/,
  /(사설|메이저)\s?(토토|놀이터)|안전\s?토토|먹튀\s?(검증|사이트|없는)|슬롯\s?사이트|파워볼|꽁머니/,
  /성인\s?(용품|사이트|방송)|최음제|물뽕|(비아그라|시알리스|레비트라)\s?(구매|구입|판매|파는|정품|후기)/,
];

/** 하나만으로는 모르지만 연락처·다른 홍보 말과 같이 나오면 광고인 말 */
const WEAK: RegExp[] = [
  /유흥/,
  /가라오케|퍼블릭|나이트\s?클럽/,
  /마사지|안마|1인\s?샵/,
  /홀덤|배팅|베팅|안전\s?놀이터|환전\s?(문의|사이트)/,
  /비아그라|시알리스|발기/,
  // 금융사기 예방·규제 글에도 나오는 말이라 여러 개가 나와도 한 번만 셈
  /작업\s?대출|무직자\s?대출|급전\s?(대출|문의|필요)|소액\s?결제|현금화|내구제|리딩\s?방|종목\s?추천|수익\s?보장/,
  /(고수익|고액|당일\s?지급|일급)\s?(알바|부업|재택)/,
  /후불제|최저가|24\s?시간?\s?(상담|문의|영업|예약)|예약\s?문의|상담\s?문의|강추\s?업소|초이스/,
];

/** 메신저로 부르는 말 (WEAK 와 같은 무게) */
const MESSENGER = /텔레그램|텔레\s?(문의|상담|id|아이디)|(카톡|카카오톡|라인)\s?(문의|상담|id|아이디|추가)/;
/** 메신저 아이디를 적은 곳. NFKC 가 'ㅋㅌ'·'ㅌㄹ' 을 첫가끝 자모로 바꾸므로 \u 로 적음 */
const MESSENGER_ID =
  /(^|[^가-힣])(카|캬|카카오|카톡|카툑|캬톡|캬툑|까톡|카카오톡|\u110f\u1110|텔|텔레|텔레그램|\u1110\u1105|라인)\s?(아이디|id)?\s?[:;=]+\s?@?[a-z0-9][a-z0-9_.\-]{3,}|친추/;
/** 메신저 아이디와 함께 나오면 광고인 현금화 말 ('대출' 하나만은 여신 직무 글이 걸려서 넣지 않음) */
const CASH_OUT = /소액\s?(휴대폰\s?)?결제|현금화|내구제|작업\s?대출|무직자\s?대출|급전/;

/** 추천인·할인 코드 홍보 (OTT 계정 나눠 쓰기 서비스 등) · 통장 거래 */
const PROMO: RegExp[] = [
  /(추천인|초대|할인|프로모션|쿠폰|가입)\s?(코드|링크)/,
  /피클\s?플러스|pickle\s?plus/,
  /피클.{0,30}(할인|쿠폰|코드|구독|계정|공유|넷플릭스|유튜브|ott)/,
  /(넷플릭스|유튜브\s?프리미엄|디즈니\s?플러스|ott).{0,30}(계정\s?공유|할인|반값|저렴|최저가)/,
  /(대포\s?(통장|폰)|통장|계좌)\s?(매입|삽니다|팝니다|임대)/,
];

const SHORT_LINK = /(^|[^a-z0-9.])(t\.me|telegram\.me|bit\.ly|han\.gl|me2\.do|url\.kr|vo\.la|c11\.kr|buly\.kr|tinyurl\.com|cutt\.ly|abit\.ly|line\.me)\//;
/** 휴대폰 번호 — 숫자 사이에 점·칸·기호를 섞거나 O·ㅇ 을 0 처럼 쓴 것까지 */
const MOBILE = /(^|\D)[0oㅇ][\s.\-_~*()]{0,2}1[\s.\-_~*()]{0,2}[0oㅇ]([\s.\-_~*()]{0,3}[0-9oㅇ]){8}(?!\d)|공일공/;

/** 눈에 안 보이는 글자를 빼고, 장식 기호로 끊어 쓴 말과 한 글자씩 띄어 쓴 말을 이어 붙임 */
function unmask(raw: string): { plain: string; joined: string; masked: boolean } {
  const plain = raw.normalize("NFKC").replace(/\p{Cf}/gu, "").toLowerCase();
  const joined = plain
    .replace(/[^\p{L}\p{N}\s]/gu, "")
    .replace(/(?<=(?:^|\s)\S)[^\S\n]+(?=\S(?:\s|$))/gu, "")
    .replace(/[^\S\n]+/g, " ");
  // '유♥흥', '출.장' 처럼 한글 사이에 기호를 끼운 곳이 여러 번이면 일부러 가린 것 (가운뎃점·쉼표·물결은 평소에도 쓰임)
  const masked = (plain.match(/[가-힣][^\p{L}\p{N}\s·,~/&()[\]<>+%=|'"“”‘’!?.…\-:]+(?=[가-힣])/gu) ?? []).length >= 3;
  return { plain, joined, masked };
}

export function judgeText(...parts: string[]): SpamResult {
  const raw = parts.filter(Boolean).join("\n");
  const { plain, joined, masked } = unmask(raw);
  let score = 0;
  const reasons: string[] = [];
  const add = (n: number, why: string) => {
    score += n;
    if (!reasons.includes(why)) reasons.push(why);
  };

  if (STRONG.some((re) => re.test(joined))) add(BLOCK_AT, "업소·도박 광고 문구");
  const messengerId = MESSENGER_ID.test(plain);
  if (messengerId && CASH_OUT.test(joined)) add(BLOCK_AT, "메신저 아이디가 든 현금화 광고");
  // 메신저는 말과 아이디가 같이 나와도 한 번만 셈
  const weak = WEAK.filter((re) => re.test(joined)).length + (messengerId || MESSENGER.test(joined) ? 1 : 0);
  if (weak) add(weak * 2, "광고에 자주 쓰는 말");
  if (PROMO.some((re) => re.test(joined))) add(3, "홍보·거래 문구");
  if (MOBILE.test(plain)) add(3, "휴대폰 번호");
  if (SHORT_LINK.test(plain)) add(3, "줄인 주소·메신저 링크");
  if (masked) add(2, "기호로 가린 글자");
  if ((plain.match(/[★☆♥♡❤✔✅☎☏▶►◆■●【】🔥💋👉📞💯]/gu) ?? []).length >= 6) add(1, "장식 기호가 많음");
  if (raw.trim().length >= 20 && !/[ㄱ-ㅎ가-힣]/.test(raw)) add(3, "한글이 없는 글");

  return { action: score >= BLOCK_AT ? "block" : score >= HOLD_AT ? "hold" : "ok", reasons };
}
