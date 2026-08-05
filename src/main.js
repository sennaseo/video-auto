const STORAGE_KEY = "sikbifit:last-result";

const state = {
  household: 1,
  income: 260,
  homeMeals: 12,
  eatOut: 8,
  goal: 15,
  diet: "balanced",
  result: null
};

const dietProfiles = {
  balanced: {
    label: "균형형",
    multiplier: 1,
    staples: ["현미 또는 쌀", "계란", "두부", "닭가슴살 또는 돼지고기", "제철 채소", "김치", "우유 또는 두유"]
  },
  budget: {
    label: "절약형",
    multiplier: 0.88,
    staples: ["쌀", "계란", "두부", "콩나물", "냉동 채소", "참치캔", "대용량 국거리"]
  },
  protein: {
    label: "단백질형",
    multiplier: 1.12,
    staples: ["닭가슴살", "계란", "두부", "그릭요거트", "냉동 생선", "샐러드 채소", "견과류"]
  },
  simple: {
    label: "간편식형",
    multiplier: 1.08,
    staples: ["냉동밥", "밀키트", "샐러드팩", "즉석국", "계란", "과일", "간편 단백질"]
  }
};

const money = new Intl.NumberFormat("ko-KR", {
  style: "currency",
  currency: "KRW",
  maximumFractionDigits: 0
});

function clamp(value, min, max) {
  const number = Number(value);
  if (Number.isNaN(number)) return min;
  return Math.min(Math.max(number, min), max);
}

export function calculateBudget(input) {
  const household = clamp(input.household, 1, 6);
  const income = clamp(input.income, 80, 2000) * 10000;
  const homeMeals = clamp(input.homeMeals, 0, 21);
  const eatOut = clamp(input.eatOut, 0, 60);
  const goal = clamp(input.goal, 0, 40);
  const profile = dietProfiles[input.diet] || dietProfiles.balanced;

  const incomeBased = income * 0.13;
  const basePerPerson = 245000 * household;
  const homeMealAdjustment = (homeMeals - 10) * 6500 * household;
  const eatOutCost = eatOut * (household === 1 ? 12500 : 10500 * household);
  const rawRecommended = (basePerPerson + homeMealAdjustment + eatOutCost + incomeBased * 0.15) * profile.multiplier;
  const recommended = Math.round(rawRecommended / 1000) * 1000;
  const target = Math.round((recommended * (1 - goal / 100)) / 1000) * 1000;
  const weekly = Math.round(target / 4.345 / 1000) * 1000;
  const daily = Math.round(target / 30 / 100) * 100;
  const ratio = Math.round((target / income) * 1000) / 10;

  const grade = ratio <= 12 ? "아주 타이트한 절약 구간" : ratio <= 17 ? "현실적인 관리 구간" : "여유가 있는 식비 구간";
  const insight =
    ratio <= 12
      ? "식재료를 대량 구매하고 외식 횟수를 고정해야 유지하기 쉽습니다."
      : ratio <= 17
        ? "대부분의 달에 무리 없이 지킬 수 있는 균형 잡힌 예산입니다."
        : "식비 만족도를 높이되, 남는 금액은 저축이나 비상금으로 돌리기 좋습니다.";

  return {
    household,
    income,
    homeMeals,
    eatOut,
    goal,
    diet: input.diet,
    profileLabel: profile.label,
    recommended,
    target,
    weekly,
    daily,
    ratio,
    grade,
    insight,
    savedAt: new Date().toISOString()
  };
}

export function buildChecklist(result) {
  const profile = dietProfiles[result.diet] || dietProfiles.balanced;
  const base = [...profile.staples];
  const extras = [];

  if (result.eatOut >= 12) extras.push("외식 대체용 냉동식품", "도시락 용기");
  if (result.goal >= 20) extras.push("대용량 보관팩", "할인 품목 메모");
  if (result.household >= 3) extras.push("국거리 재료", "간식 또는 과일");

  return [...new Set([...base, ...extras])].slice(0, 10);
}

export function createShareText(result) {
  return `나의 식비핏 결과: 월 목표 식비 ${money.format(result.target)}, 주간 예산 ${money.format(
    result.weekly
  )}. 식비 비중 ${result.ratio}%로 ${result.grade}입니다.`;
}

export function createShareUrl(result, origin = "") {
  const params = new URLSearchParams({
    target: String(result.target),
    weekly: String(result.weekly),
    ratio: String(result.ratio),
    people: String(result.household),
    style: result.profileLabel
  });
  return `${origin || "https://sikbifit.netlify.app"}/goal?${params.toString()}`;
}

function loadStoredResult() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : null;
  } catch {
    return null;
  }
}

function saveResult(result) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(result));
}

function renderIcon(name) {
  const icons = {
    calculator:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 11h2M12 11h2M16 11h.01M8 15h2M12 15h2M16 15h.01"/></svg>',
    share:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16 5l-4-4-4 4M12 1v14"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/></svg>',
    list:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 6h13M8 12h13M8 18h13"/><path d="M3 6h.01M3 12h.01M3 18h.01"/></svg>',
    mail:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg>'
  };
  return icons[name] || "";
}

function renderForm() {
  return `
    <section class="calculator-shell" aria-labelledby="calculator-title">
      <div class="form-panel">
        <div class="section-heading">
          <span class="section-icon">${renderIcon("calculator")}</span>
          <div>
            <h1 id="calculator-title">월 식비 예산 계산기</h1>
            <p>가구 인원과 식사 패턴을 넣으면 이번 달 현실적인 식비 목표를 바로 계산합니다.</p>
          </div>
        </div>

        <form id="budget-form" class="budget-form">
          <label>
            <span>가구 인원</span>
            <input name="household" type="number" min="1" max="6" value="${state.household}" />
          </label>
          <label>
            <span>월 소득 또는 생활비 예산</span>
            <div class="input-unit">
              <input name="income" type="number" min="80" max="2000" step="10" value="${state.income}" />
              <b>만원</b>
            </div>
          </label>
          <label>
            <span>집밥 횟수</span>
            <div class="input-unit">
              <input name="homeMeals" type="number" min="0" max="21" value="${state.homeMeals}" />
              <b>회/주</b>
            </div>
          </label>
          <label>
            <span>외식/배달 횟수</span>
            <div class="input-unit">
              <input name="eatOut" type="number" min="0" max="60" value="${state.eatOut}" />
              <b>회/월</b>
            </div>
          </label>
          <label>
            <span>절약 목표</span>
            <div class="input-unit">
              <input name="goal" type="number" min="0" max="40" value="${state.goal}" />
              <b>%</b>
            </div>
          </label>
          <fieldset>
            <legend>식사 스타일</legend>
            <div class="diet-options">
              ${Object.entries(dietProfiles)
                .map(
                  ([key, profile]) => `
                    <label class="radio-card">
                      <input type="radio" name="diet" value="${key}" ${state.diet === key ? "checked" : ""} />
                      <span>${profile.label}</span>
                    </label>
                  `
                )
                .join("")}
            </div>
          </fieldset>
          <button class="primary-button" type="submit">내 식비 목표 계산하기</button>
        </form>
      </div>

      <aside class="preview-panel" aria-live="polite">
        ${state.result ? renderResultSummary(state.result) : renderEmptyPreview()}
      </aside>
    </section>
  `;
}

function renderEmptyPreview() {
  return `
    <div class="empty-preview">
      <p class="mini-label">예상 결과</p>
      <strong>입력 후 바로 월 예산과 체크리스트가 생성됩니다.</strong>
      <span>개인정보 없이 브라우저 안에서만 계산합니다.</span>
    </div>
  `;
}

function renderResultSummary(result) {
  return `
    <div class="result-summary">
      <p class="mini-label">${result.profileLabel} 추천</p>
      <strong>${money.format(result.target)}</strong>
      <span>월 목표 식비</span>
      <div class="summary-grid">
        <div>
          <small>주간 예산</small>
          <b>${money.format(result.weekly)}</b>
        </div>
        <div>
          <small>하루 기준</small>
          <b>${money.format(result.daily)}</b>
        </div>
        <div>
          <small>예산 비중</small>
          <b>${result.ratio}%</b>
        </div>
        <div>
          <small>절약 전 기준</small>
          <b>${money.format(result.recommended)}</b>
        </div>
      </div>
      <a class="result-link" href="${createShareUrl(result, typeof window !== "undefined" ? window.location.origin : "")}">
        결과 링크 열기
      </a>
    </div>
  `;
}

function renderResults() {
  if (!state.result) {
    return `
      <section class="result-section muted-section" id="result">
        <h2>결과 리포트</h2>
        <p>계산 버튼을 누르면 식비 목표, 주간 예산, 절약 팁, 장보기 체크리스트가 여기에 표시됩니다.</p>
      </section>
    `;
  }

  const result = state.result;
  const checklist = buildChecklist(result);

  return `
    <section class="result-section" id="result">
      <div class="section-heading compact">
        <span class="section-icon">${renderIcon("list")}</span>
        <div>
          <h2>나의 식비 리포트</h2>
          <p>${result.insight}</p>
        </div>
      </div>

      <div class="result-layout">
        <article class="result-card main-result">
          <span>${result.grade}</span>
          <strong>${money.format(result.target)}</strong>
          <p>월 목표 식비입니다. 주간 장보기 예산은 ${money.format(result.weekly)} 안에서 관리해보세요.</p>
        </article>
        <article class="result-card">
          <span>줄일 수 있는 금액</span>
          <strong>${money.format(result.recommended - result.target)}</strong>
          <p>현재 목표 ${result.goal}%를 반영한 절약 예상액입니다.</p>
        </article>
        <article class="result-card">
          <span>소득 대비 식비</span>
          <strong>${result.ratio}%</strong>
          <p>고정비가 큰 달에는 1~2%p 낮춰 잡는 편이 안전합니다.</p>
        </article>
      </div>

      <div class="checklist-panel">
        <div>
          <h3>이번 주 장보기 체크리스트</h3>
          <p>선택한 식사 스타일과 예산 목표에 맞춰 우선순위를 뽑았습니다.</p>
        </div>
        <ul class="checklist">
          ${checklist.map((item) => `<li><input type="checkbox" /> <span>${item}</span></li>`).join("")}
        </ul>
      </div>

      <div class="share-panel">
        <p>${createShareText(result)}</p>
        <button class="secondary-button" id="share-button" type="button">
          ${renderIcon("share")}
          결과 공유하기
        </button>
      </div>
    </section>
  `;
}

function renderMonetization() {
  const adSlot = state.result
    ? `
      <div class="ad-slot" data-ad-placeholder="adsense-result">
        <span>AD</span>
        <p>Google AdSense 반응형 광고 영역</p>
      </div>
    `
    : "";

  return `
    <section class="monetization-section" aria-label="추천 영역">
      ${adSlot}
      <div class="cta-band">
        <div>
          <h2>식비 절약 자료를 더 받고 싶다면</h2>
          <p>장보기 템플릿, 제철 식재료 목록, 도시락 예산표를 뉴스레터 또는 제휴 콘텐츠로 연결할 수 있는 영역입니다.</p>
        </div>
        <a href="mailto:hello@example.com?subject=식비핏 제휴 문의" class="text-button">
          ${renderIcon("mail")}
          제휴/광고 문의
        </a>
      </div>
    </section>
  `;
}

function renderSeoSections() {
  const budgetRows = [
    ["1인 가구", "25만~45만원", "배달 횟수가 많으면 주간 한도를 먼저 정하는 편이 좋습니다."],
    ["2인 가구", "45만~75만원", "공동 장보기 품목과 개인 간식을 분리하면 예산이 덜 흔들립니다."],
    ["3~4인 가구", "80만~140만원", "국거리, 반찬, 간식을 주 단위로 묶어 관리하면 낭비를 줄이기 쉽습니다."]
  ];

  const faqs = [
    ["월 식비는 얼마가 적당한가요?", "가구 인원, 소득, 외식 횟수에 따라 다르지만 1인 가구는 월 25만~45만원 사이에서 많이 시작합니다."],
    ["식비핏 결과가 절대 기준인가요?", "아닙니다. 식비핏은 예산을 잡기 위한 참고 도구이며, 지역 물가와 식습관에 맞춰 조정하는 것이 좋습니다."],
    ["입력한 정보는 저장되나요?", "최근 계산 결과만 사용자의 브라우저 localStorage에 저장됩니다. 서버로 전송하지 않습니다."],
    ["장보기 체크리스트는 어떻게 정해지나요?", "식사 스타일, 외식 횟수, 절약 목표, 가구 인원을 기준으로 기본 식재료와 보조 품목을 조합합니다."]
  ];

  return `
    <section class="content-section" id="guide">
      <h2>식비 계산기를 이렇게 활용하세요</h2>
      <div class="guide-grid">
        <article>
          <h3>월초</h3>
          <p>월 식비 목표를 계산하고 주간 장보기 한도를 정합니다.</p>
        </article>
        <article>
          <h3>장보기 전</h3>
          <p>체크리스트를 보고 이미 있는 재료와 겹치는 품목을 지웁니다.</p>
        </article>
        <article>
          <h3>월말</h3>
          <p>실제 지출과 목표를 비교해 다음 달 절약률을 조정합니다.</p>
        </article>
      </div>
    </section>

    <section class="content-section article-section" id="food-budget-guide">
      <h2>월 식비 예산을 잡는 현실적인 기준</h2>
      <p>
        식비는 소득, 거주 지역, 외식 빈도, 건강 목표에 따라 달라집니다. 그래서 식비핏은 하나의 정답을 제시하기보다
        월 목표, 주간 한도, 하루 기준 금액을 나눠 보여줍니다. 월초에는 큰 금액으로 계획하고, 실제 장보기 전에는
        주간 한도로 다시 쪼개면 예산을 지키기 쉬워집니다.
      </p>
      <div class="reference-table" role="table" aria-label="가구별 식비 참고 범위">
        <div role="row">
          <strong role="columnheader">가구 유형</strong>
          <strong role="columnheader">참고 범위</strong>
          <strong role="columnheader">관리 팁</strong>
        </div>
        ${budgetRows
          .map(
            ([type, range, tip]) => `
              <div role="row">
                <span role="cell">${type}</span>
                <span role="cell">${range}</span>
                <span role="cell">${tip}</span>
              </div>
            `
          )
          .join("")}
      </div>
      <p>
        계산 결과가 너무 낮게 느껴진다면 절약 목표를 낮추고, 너무 높게 느껴진다면 외식 횟수나 간편식 비중을 조정해
        다시 계산해보세요. 중요한 것은 한 번에 완벽한 숫자를 찾는 것이 아니라 매달 비교 가능한 기준을 만드는 것입니다.
      </p>
    </section>

    <section class="faq-section" id="faq">
      <h2>자주 묻는 질문</h2>
      <div class="faq-list">
        ${faqs
          .map(
            ([question, answer]) => `
              <details>
                <summary>${question}</summary>
                <p>${answer}</p>
              </details>
            `
          )
          .join("")}
      </div>
    </section>
  `;
}

function renderFooter() {
  return `
    <footer class="site-footer">
      <strong>식비핏</strong>
      <span>무료 월 식비 예산 계산기</span>
      <a href="./privacy.html">개인정보 처리방침</a>
      <a href="#top">맨 위로</a>
    </footer>
  `;
}

function renderApp() {
  const app = document.querySelector("#app");
  app.innerHTML = `
    <header class="site-header" id="top">
      <a class="brand" href="#top" aria-label="식비핏 홈">
        <span></span>
        식비핏
      </a>
      <nav aria-label="주요 메뉴">
        <a href="#result">결과</a>
        <a href="#guide">활용법</a>
        <a href="#faq">FAQ</a>
      </nav>
    </header>
    <main>
      ${renderForm()}
      ${renderResults()}
      ${renderMonetization()}
      ${renderSeoSections()}
    </main>
    ${renderFooter()}
    <div class="toast" id="toast" role="status" aria-live="polite"></div>
  `;

  bindEvents();
}

function bindEvents() {
  const form = document.querySelector("#budget-form");
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const formData = new FormData(form);
    state.household = Number(formData.get("household"));
    state.income = Number(formData.get("income"));
    state.homeMeals = Number(formData.get("homeMeals"));
    state.eatOut = Number(formData.get("eatOut"));
    state.goal = Number(formData.get("goal"));
    state.diet = String(formData.get("diet"));
    state.result = calculateBudget(state);
    saveResult(state.result);
    renderApp();
    document.querySelector("#result").scrollIntoView({ behavior: "smooth", block: "start" });
  });

  const shareButton = document.querySelector("#share-button");
  if (shareButton) {
    shareButton.addEventListener("click", shareResult);
  }
}

async function shareResult() {
  if (!state.result) return;
  const text = createShareText(state.result);
  const url = createShareUrl(state.result, window.location.origin);
  const shareData = {
    title: "식비핏 결과",
    text,
    url
  };

  try {
    if (navigator.share) {
      await navigator.share(shareData);
      showToast("공유 창을 열었습니다.");
      return;
    }

    await navigator.clipboard.writeText(`${text}\n${url}`);
    showToast("공유 문구를 복사했습니다.");
  } catch {
    showToast("공유를 취소했거나 복사할 수 없습니다.");
  }
}

function showToast(message) {
  const toast = document.querySelector("#toast");
  toast.textContent = message;
  toast.classList.add("is-visible");
  window.setTimeout(() => toast.classList.remove("is-visible"), 2200);
}

function init() {
  const sharedResult = readSharedResult();
  const stored = loadStoredResult();
  if (sharedResult) {
    state.result = sharedResult;
    state.household = sharedResult.household;
    state.diet = "balanced";
  } else if (stored) {
    state.result = stored;
    state.household = stored.household;
    state.income = Math.round(stored.income / 10000);
    state.homeMeals = stored.homeMeals;
    state.eatOut = stored.eatOut;
    state.goal = stored.goal;
    state.diet = stored.diet;
  }
  renderApp();
}

function readSharedResult() {
  const params = new URLSearchParams(window.location.search);
  const target = Number(params.get("target"));
  const weekly = Number(params.get("weekly"));
  const ratio = Number(params.get("ratio"));

  if (!target || !weekly || !ratio) return null;

  return {
    household: clamp(params.get("people"), 1, 6),
    income: 0,
    homeMeals: state.homeMeals,
    eatOut: state.eatOut,
    goal: state.goal,
    diet: "balanced",
    profileLabel: params.get("style") || "공유 결과",
    recommended: target,
    target,
    weekly,
    daily: Math.round(target / 30 / 100) * 100,
    ratio,
    grade: ratio <= 12 ? "아주 타이트한 절약 구간" : ratio <= 17 ? "현실적인 관리 구간" : "여유가 있는 식비 구간",
    insight: "공유 링크로 불러온 식비핏 결과입니다. 내 상황에 맞게 다시 계산해볼 수 있습니다.",
    savedAt: new Date().toISOString()
  };
}

if (typeof document !== "undefined") {
  init();
}
