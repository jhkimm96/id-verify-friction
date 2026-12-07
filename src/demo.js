import { SIGNALS, CHECKS, startSession, applyEvent, customerNoticesFor } from './path-rules.js';
import { SCENARIOS, COUNSELOR_LINES } from './scenarios.js';

const BASELINE_STEPS = 2;
// 신호의 세기보다 고객에게 일어나는 대응으로 보여 준다. 붙여넣기처럼 단계적으로 끝까지 가는 신호를 '약하다'로 읽히지 않게.
const STRENGTH_LABEL = { block: '진행 중단', strong: '상담원 확인', weak: '확인 추가' };

const el = (id) => document.getElementById(id);

function runScenario(scenario) {
  return scenario.events.reduce(applyEvent, startSession(scenario.signals));
}

function renderSignals(session) {
  if (session.signals.length === 0) {
    el('signals').innerHTML = '<p class="signal-none">시작 전 확인한 위험 신호 없음</p>';
    return;
  }
  el('signals').innerHTML = session.signals.map((id) => {
    const signal = SIGNALS[id];
    return `<div class="signal signal-${signal.strength}">
      <span class="signal-name">${signal.label}</span>
      <span class="signal-tags"><span>${STRENGTH_LABEL[signal.strength]}</span><span class="detect">${signal.detectable}</span></span>
    </div>`;
  }).join('');
}

function renderNotices(session) {
  const notices = customerNoticesFor(session.signals);
  el('notices').innerHTML = notices.length === 0
    ? '<p class="notice notice-none">추가 안내 없음</p>'
    : notices.map((text) => `<p class="notice">${text}</p>`).join('');
}

// 고객에게 걸리는 시간은 근거가 없어 쓰지 않고, 기본보다 몇 단계 더인지만 보여 준다.
function renderStepSummary(session) {
  if (session.path.blocked) {
    el('step-summary').textContent = '';
    return;
  }
  const extra = session.path.steps.length - BASELINE_STEPS;
  el('step-summary').textContent = extra > 0
    ? `확인 ${session.path.steps.length}단계 · 기본보다 ${extra}단계 더`
    : `확인 ${session.path.steps.length}단계 · 기본과 같음`;
}

function renderSteps(session) {
  el('steps').innerHTML = session.path.steps.map((step) => {
    const check = CHECKS[step.check];
    return `<li class="step step-${check.by}">
      <span class="step-name">${check.label}</span>
      <span class="step-reason">${step.reason}</span>
    </li>`;
  }).join('');
}

function counselorLineFor(session) {
  const trigger = session.signals.find((id) => COUNSELOR_LINES[id]);
  return COUNSELOR_LINES[trigger] ?? COUNSELOR_LINES.default;
}

function renderOutcome(session) {
  const lastMessage = session.messages.at(-1);
  const guide = session.messages.filter((m) => m.kind === 'guide').map((m) => m.text).join(' ');
  if (session.path.blocked) {
    el('outcome').textContent = '안심차단이 신청된 명의라 비대면 개설을 진행하지 않아요. 영업점에서 본인 확인 후 해제할 수 있어요.';
  } else if (session.needsHuman) {
    el('outcome').textContent = lastMessage?.text ?? '상담원 영상통화로 확인해요.';
  } else {
    el('outcome').textContent = guide ? `안내: ${guide} → 확인 완료` : '확인 완료';
  }
  el('outcome').className = `outcome ${session.path.blocked ? 'is-blocked' : session.needsHuman ? 'is-human' : 'is-done'}`;

  el('counselor').hidden = !session.needsHuman;
  if (session.needsHuman) el('counselor-line').textContent = counselorLineFor(session);
}

function renderComparison(session) {
  const count = session.path.steps.length;
  el('step-count').textContent = session.path.blocked ? '진행 안 함' : `${count}단계${session.needsHuman ? ' (사람 확인 포함)' : ''}`;
  el('step-count').dataset.change = count > BASELINE_STEPS ? 'longer' : 'same';
}

function show(scenario) {
  const session = runScenario(scenario);
  renderSignals(session);
  renderNotices(session);
  renderStepSummary(session);
  renderSteps(session);
  renderOutcome(session);
  renderComparison(session);
  el('why').textContent = scenario.why;
  document.querySelectorAll('.scenario').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.id === scenario.id));
  });
}

// 좁은 화면에서는 휴대폰 화면이 버튼 위에 있어 바뀐 결과가 안 보인다. 결과로 옮겨 준다.
function revealPhoneOnNarrowScreen() {
  if (!matchMedia('(max-width: 820px)').matches) return;
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.querySelector('.phone').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
}

function renderScenarioButtons() {
  el('scenario-list').innerHTML = SCENARIOS.map((s) =>
    `<button type="button" class="scenario" data-id="${s.id}" aria-pressed="false">${s.name}</button>`).join('');
  el('scenario-list').addEventListener('click', (event) => {
    const button = event.target.closest('.scenario');
    if (!button) return;
    show(SCENARIOS.find((s) => s.id === button.dataset.id));
    revealPhoneOnNarrowScreen();
  });
}

async function renderEvidence() {
  try {
    const summary = await (await fetch('data/summary.json')).json();
    const c = summary.by_category;
    el('evidence').innerHTML = `
      <p>공정위 소비자상담 2020년 ${summary.total_complaints.toLocaleString()}건 중 본인확인 관련 ${summary.identity_related.toLocaleString()}건</p>
      <div class="bars">
        ${['명의도용', '사기', '확인 부족 피해'].map((k) => `<div class="bar risk"><span>${k}</span><b>${c[k].toLocaleString()}</b></div>`).join('')}
        ${['촬영·사본 불편', '반복·절차 불편'].map((k) => `<div class="bar friction"><span>${k}</span><b>${c[k].toLocaleString()}</b></div>`).join('')}
      </div>
      <p class="note">표본 판독에서 위험 분류는 정확했지만 불편 분류는 절반 이하만 실제 불편이었습니다. 그래서 이 데이터는 위험이 흔한 경로(휴대폰 개통, 신분증 악용, 인증번호 문자)의 근거로만 씁니다.</p>`;
  } catch {
    el('evidence').textContent = '근거 데이터를 불러오지 못했습니다. data/summary.json을 확인해 주세요.';
  }
}

renderScenarioButtons();
show(SCENARIOS[0]);
renderEvidence();
