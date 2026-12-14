// 모찌가 문장을 알아듣는 부분: "기름 10만원 넣었어" → [{desc:'기름', amt:100000, cat:'주유·관리비·교통'}]
(function (root) {
  const CATS = ['식사', '카페', '화장품·옷', '주유·관리비·교통', '경조사', '생활비'];
  const DEFAULT_CAT = '생활비';

  // 강한 단어(2점)와 약한 단어(1점). "아침에 아아" → 카페(2) > 식사(1)
  const KW = {
    '카페': ['아이스크림', '커피', '아아', '아메리카노', '라떼', '카페', '카푸치노', '콜드브루', '에스프레소', '스벅', '스타벅스', '이디야', '메가커피', '빽다방', '컴포즈', '투썸', '할리스', '폴바셋', '블루보틀', '음료', '디저트', '케이크', '케익', '마카롱', '베이글', '쿠키', '버블티', '공차', '스무디', '프라푸치노', '에이드', '밀크티', '빵'],
    '식사': ['국밥', '순대', '찌개', '김밥', '라면', '떡볶이', '치킨', '피자', '햄버거', '버거', '맥도날드', '롯데리아', '맘스터치', '짜장', '짬뽕', '탕수육', '중국집', '초밥', '스시', '회덮밥', '삼겹살', '고기', '갈비', '곱창', '돈까스', '돈가스', '파스타', '샐러드', '분식', '배달', '배민', '요기요', '쿠팡이츠', '맥주', '소주', '술', '회식', '냉면', '칼국수', '우동', '쌀국수', '마라탕', '샌드위치', '도시락', '덮밥', '백반', '국수', '족발', '보쌈', '닭갈비', '뷔페', '야식', '식사', '밥', '해장국', '감자탕', '부대찌개', '제육', '비빔밥', '김치찌개', '된장찌개', '설렁탕', '곰탕', '토스트', '서브웨이', '외식', '식당', '이자카야', '술집', '호프', '포차', '포장마차', '와인', '하이볼', '칵테일', '막걸리', '안주', '횟집', '고깃집', '1차', '2차', '3차', '술값'],
    '화장품·옷': ['화장품', '옷', '립스틱', '틴트', '쿠션', '파운데이션', '스킨', '로션', '선크림', '올리브영', '향수', '네일', '미용실', '헤어', '마스카라', '섀도', '클렌징', '마스크팩', '바지', '청바지', '티셔츠', '셔츠', '니트', '원피스', '치마', '스커트', '코트', '패딩', '자켓', '재킷', '신발', '운동화', '구두', '가방', '양말', '속옷', '모자', '무신사', '지그재그', '에이블리', '유니클로', '자라', '액세서리', '귀걸이', '목걸이', '반지', '세럼', '앰플', '크림'],
    '주유·관리비·교통': ['기름', '주유', '휘발유', '경유', '관리비', '전기세', '전기요금', '가스비', '가스요금', '수도세', '수도요금', '월세', '교통', '버스', '지하철', '택시', '카카오t', '기차', 'ktx', 'srt', '톨게이트', '통행료', '하이패스', '주차', '세차', '교통카드', '티머니', '충전'],
    '경조사': ['축의금', '부조', '조의금', '부의금', '경조사', '결혼식', '장례', '돌잔치', '생일선물', '선물', '화환', '축하금', '세뱃돈', '용돈드림'],
    '생활비': ['마트', '편의점', '다이소', '생필품', '휴지', '세제', '샴푸', '병원', '약국', '약값', '통신비', '핸드폰', '휴대폰', '구독', '넷플릭스', '유튜브', '쿠팡', '이마트', '홈플러스', '코스트코', '세탁', '택배', '보험', '헬스', '영화', '책']
  };
  const WEAK = { '식사': ['아침', '점심', '저녁', '브런치', '먹었', '먹음'], '카페': ['마셨', '마심'] };

  const H = { '일': 1, '이': 2, '삼': 3, '사': 4, '오': 5, '육': 6, '칠': 7, '팔': 8, '구': 9 };
  const U = { '십': 10, '백': 100, '천': 1000 };
  function korNum(s) {
    s = s.replace(/[,원\s]/g, '');
    let total = 0, sec = 0, cur = null;
    const re = /(\d+(?:\.\d+)?)|([일이삼사오육칠팔구])|([십백천])|(만)/g; let m;
    while ((m = re.exec(s))) {
      if (m[1]) cur = parseFloat(m[1]);
      else if (m[2]) cur = H[m[2]];
      else if (m[3]) { sec += (cur ?? 1) * U[m[3]]; cur = null; }
      else { sec += cur ?? 0; total += (sec || 1) * 10000; sec = 0; cur = null; }
    }
    return Math.round(total + sec + (cur ?? 0));
  }

  const AMT = /[0-9일이삼사오육칠팔구십백천만][0-9일이삼사오육칠팔구십백천만,.]*원?/g;
  const NOT_MONEY = /^\s?(잔|개|시|분|번|명|일|월|년|층|인분|인|km|키로|리터|l\b|%|살|박|시간|주|달|병|캔|장|권|판|kg|g\b|회|차|등|위|점|평)/i;
  function findAmounts(t) {
    const out = []; let m; AMT.lastIndex = 0;
    while ((m = AMT.exec(t))) {
      let raw = m[0].replace(/[.,]+$/, '');
      const won = raw.endsWith('원'), dig = /\d/.test(raw);
      if (!dig && !won) continue;
      if (!dig && raw.length < 2) continue; // "원" 한 글자 등
      const after = t.slice(m.index + raw.length, m.index + raw.length + 4);
      if (!won && NOT_MONEY.test(after)) continue;
      const v = korNum(raw);
      if (!v) continue;
      if (!won && !/[만천백]/.test(raw) && v < 100) continue;
      out.push({ start: m.index, end: m.index + raw.length, v });
    }
    return out;
  }

  function hits(ctx, learned) {
    const low = ctx.toLowerCase(), res = [];
    for (const [k, c] of Object.entries(learned || {})) { const i = low.indexOf(k); if (k && i >= 0) res.push({ cat: c, kw: k, i, w: 3 }); }
    for (const c of CATS) {
      for (const k of KW[c]) { const i = low.indexOf(k); if (i >= 0) res.push({ cat: c, kw: k, i, w: 2 }); }
      for (const k of (WEAK[c] || [])) { const i = low.indexOf(k); if (i >= 0) res.push({ cat: c, kw: k, i, w: 1 }); }
    }
    // "아이스크림"의 "크림"처럼 더 긴 단어 안에 들어간 짧은 단어는 긴 쪽이 이김
    return res.sort((a, b) => b.w - a.w || b.kw.length - a.kw.length || a.i - b.i);
  }

  const PART = /(에서|으로|이랑|하고|까지|부터|해서|에|을|를|이|가|은|는|도|로|랑|값|만|좀)$/;
  function wordAt(ctx, i, kw) {
    let s = i, e = i + kw.length;
    while (s > 0 && !/[\s,.!?~]/.test(ctx[s - 1])) s--;
    while (e < ctx.length && !/[\s,.!?~]/.test(ctx[e])) e++;
    let w = ctx.slice(s, e);
    for (let n = 0; n < 2; n++) { const x = w.replace(PART, ''); if (x.toLowerCase().includes(kw)) w = x; }
    // 동사가 붙은 경우("주유함", "아아사왔어")는 키워드만
    const low = w.toLowerCase(), j = low.indexOf(kw);
    if (j === 0 && /^(함|했|하|넣|먹|마|사|샀|씀|냄|냈|결제)/.test(w.slice(kw.length))) w = w.slice(0, kw.length);
    if (w.length > kw.length + 3) w = ctx.substr(i, kw.length);
    return w;
  }
  const TIMEW = /^(아침|점심|저녁|브런치)$/;
  const FILLER = /(오늘|어제|그저께|그제|아침에?|점심에?|저녁에?|밤에?|새벽에?|방금|아까|그리고|그래서|이건|그건|이거|그거|하나|어떻게|\d+\s?일\s?동안|\d+\s?박|둘이서?|셋이서?|넷이서?|\d+\s?명이서|반반|나눠\S*|노놔\S*|더치\S*|각자|이랑|하고|해서|총|다\b|돈|썼어|썼다|씀|원|ㅋ+|ㅎ+)/g;
  const VERB = /\S*(먹|마시|마셨|샀|사왔|사옴|넣|냈|썼|결제|주문|시켜|시켰|했|함|됨|나갔|살까|사려|살려|살라|사도|사고\s?싶|지를|질러|구매|생각해|어때|이래|래\b)\S*/g;
  function cleanDesc(ctx) {
    let s = ctx.replace(VERB, ' ').replace(FILLER, ' ').replace(/[.,!?~]/g, ' ').trim();
    // "친구랑", "엄마하고" 같은 같이 간 사람은 이름에서 뺌
    const ws = s.split(/\s+/).filter(Boolean).filter(w => !/(이랑|랑|하고|와|과)$/.test(w) || w.length < 2).map(w => w.replace(/(에서|으로|에는|을|를|은|는)$/, '')).filter(w => w.length);
    return ws.slice(0, 3).join(' ');
  }

  function itemFrom(ctx, amt, learned) {
    const h = hits(ctx, learned);
    if (h.length && h[0].w < 2) {
      const d = cleanDesc(ctx), tw = h.find(x => TIMEW.test(x.kw));
      return { desc: d || (tw ? tw.kw : ''), amt, cat: h[0].cat, sure: false };
    }
    if (h.length) {
      const top = h[0];
      // 같은 카테고리 단어가 여러 개면 같이 보여줌: "라떼, 케이크"
      const same = h.filter(x => x.cat === top.cat && x.w >= Math.min(2, top.w)).sort((a, b) => a.i - b.i);
      const words = [];
      for (const x of same) { const w = wordAt(ctx, x.i, x.kw) || x.kw; if (!words.some(v => v.includes(w) || w.includes(v))) words.push(w); }
      return { desc: words.slice(0, 3).join(', '), amt, cat: top.cat, sure: top.w >= 2 };
    }
    const d = cleanDesc(ctx);
    if (!d) return null;
    return { desc: d, amt, cat: DEFAULT_CAT, sure: false };
  }

  function parse(text, learned) {
    let t = text.replace(/만\s+(?=[0-9일이삼사오육칠팔구천백])/g, '만');
    const split = splitOf(t);
    t = t.replace(/(n빵|엔빵|1\/n|n분의\s?1)/gi, ' '); // "N빵"의 "빵"을 카페로 착각하지 않게
    const day = /그저께|그제/.test(t) ? -2 : /어제/.test(t) ? -1 : 0;
    // 날짜 직접 지정: "12월 11일", "12/11", "11일에", "지난주 금요일", "월요일에"
    let at = null, m;
    const DW = '월화수목금토일';
    if ((m = t.match(/(\d{1,2})\s?월\s?(\d{1,2})\s?일(?:에|날)?/))) at = { m: +m[1], d: +m[2] };
    else if ((m = t.match(/(?<![\d/])(\d{1,2})\/(\d{1,2})(?![\d/])/)) && +m[1] >= 1 && +m[1] <= 12) at = { m: +m[1], d: +m[2] };
    else if ((m = t.match(/(?<![\d월])(\d{1,2})\s?일(?:에|날|날에)?(?!\s?(?:동안|간|치|분|째|정도))/))) at = { d: +m[1] };
    else if ((m = t.match(/(지난\s?주|저번\s?주)?\s?([월화수목금토일])요일/))) at = { wd: DW.indexOf(m[2]), last: !!m[1] };
    if (at && at.d && !(at.d >= 1 && at.d <= 31)) at = null;
    if (at) t = t.replace(m[0], ' ');
    const amts = findAmounts(t);
    const items = [];
    let prev = 0;
    amts.forEach((a, k) => {
      const before = t.slice(prev, a.start);
      let it = itemFrom(before, a.v, learned);
      let usedEnd = a.end;
      if (!it) { // "10만원 기름 넣었어"처럼 금액이 앞에 오는 경우
        const nextStart = k + 1 < amts.length ? amts[k + 1].start : t.length;
        let seg = t.slice(a.end, nextStart);
        const cut = seg.search(/[.!?\n]/); if (cut >= 0) seg = seg.slice(0, cut);
        it = itemFrom(seg, a.v, learned);
        if (it) usedEnd = a.end + seg.length;
      }
      items.push(it || { desc: '', amt: a.v, cat: DEFAULT_CAT, sure: false });
      prev = usedEnd;
    });
    // 금액 없이 말한 것들 ("커피 마시고 점심 먹었어")
    const rest = t.slice(prev);
    const h = hits(rest, learned).filter(x => x.w >= 2 || /^(아침|점심|저녁|브런치)$/.test(x.kw));
    const seen = new Set(items.filter(i => i.desc).map(i => i.cat));
    for (const x of h.sort((a, b) => a.i - b.i)) {
      if (seen.has(x.cat)) continue; seen.add(x.cat);
      items.push({ desc: wordAt(rest, x.i, x.kw) || x.kw, amt: null, cat: x.cat, sure: true });
    }
    return { items, day, split, at };
  }

  // "둘이서 나눠냈어", "N빵", "3명이서 더치" → 몇 명이 나눴는지
  const CNT = { '둘': 2, '두': 2, '셋': 3, '세': 3, '넷': 4, '네': 4, '다섯': 5, '여섯': 6 };
  function splitOf(t) {
    if (!/(n빵|엔빵|더치|반반|나눠|나누|노놔|각자\s?냈|1\/n|n분의\s?1|분의\s?1)/i.test(t)) return 0;
    if (/반반/.test(t)) return 2;
    let m = t.match(/(\d+)\s?명/); if (m && +m[1] >= 2 && +m[1] <= 20) return +m[1];
    m = t.match(/(\d+)\s?분의\s?1/); if (m && +m[1] >= 2) return +m[1];
    m = t.match(/(둘|셋|넷|다섯|여섯)이|(두|세|네|다섯|여섯)\s?명/); if (m) return CNT[m[1] || m[2]];
    return 2;
  }

  const api = { parse, korNum, cleanDesc, CATS, DEFAULT_CAT };
  if (typeof module !== 'undefined') module.exports = api; else root.MochiParse = api;
})(this);
