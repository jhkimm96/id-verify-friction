// 인증을 시작하기 전에 위험 신호를 보고 첫 인증 경로를 정하는 규칙.
// 정상 고객은 짧게, 의심 신호에는 끝까지 확인한다. 점수를 합산하지 않고 표로 정한다.

// strength: block(비대면 진행 안 함) / strong(사람 확인) / weak(자동 확인 추가)
// suspects: 이 신호가 의심하는 대상. 추가 확인은 이 경로를 피해서 고른다.
// detectable: 실제로 잡을 수 있는지 — 잡힘 / 조건부 / 가설
// customerNotice: 고객에게 왜 확인하는지 알려 주는 말. 없으면 이유를 밝히지 않는다(아래 customerNoticesFor).
const PHONE_CHANGED_NOTICE = '휴대폰이 최근에 바뀌어서, 휴대폰이 아닌 다른 방법으로 한 번 더 확인할게요.';
const PROTECTIVE_NOTICE = '고객님 명의를 지키기 위해 한 번 더 확인할게요.';

export const SIGNALS = {
  'nonface-opening-blocked': {
    label: '비대면 계좌개설 안심차단에 가입한 명의',
    strength: 'block', suspects: 'identity', detectable: '잡힘',
    source: '2025-03 시행, 3,613개 금융사 참여',
  },
  'remote-control-app': {
    label: '원격제어 앱 실행 중',
    strength: 'strong', suspects: 'device', detectable: '조건부',
    source: '은행 앱의 악성 앱 탐지 (안드로이드)',
    customerNotice: '원격제어 앱이 실행 중이에요. 누군가 앱 설치나 화면 공유를 시켰다면 사기일 수 있어요. 상담원이 직접 확인할게요.',
  },
  'carrier-scam-call': {
    label: '통신사 AI가 보이스피싱으로 의심한 통화 중',
    strength: 'strong', suspects: 'coaching', detectable: '조건부',
    source: '통신사 통화 탐지와 금융권 FDS 연계',
    customerNotice: '지금 통화가 보이스피싱으로 의심돼요. 통화를 끊고 상담원과 이어서 확인할게요.',
  },
  'many-names-one-device': {
    label: '같은 기기에서 여러 명의로 가입 시도',
    strength: 'strong', suspects: 'identity', detectable: '가설',
    source: '공개 사례 없음',
  },
  'recent-sim-change': {
    label: '유심이나 기기를 막 바꿈',
    strength: 'weak', suspects: 'phone', detectable: '조건부',
    source: '통신사 제휴 시. 2025-04 금감원 단말기 변경 시 다중 인증 지침',
    customerNotice: PHONE_CHANGED_NOTICE,
  },
  'recent-line-opened': {
    label: '휴대폰을 최근에 개통함',
    strength: 'weak', suspects: 'phone', detectable: '조건부',
    source: '통신사 제휴 시. 명의도용 상담 다수가 휴대폰 개통',
    customerNotice: PHONE_CHANGED_NOTICE,
  },
  'on-call': {
    label: '통화 중에 앱을 진행',
    strength: 'weak', suspects: 'coaching', detectable: '가설',
    source: '운영체제로 통화 여부 확인 가능, 은행 적용 사례 못 찾음',
    customerNotice: '통화 중이에요. 누군가 전화로 계좌 개설을 시키고 있다면 통화를 끊고 다시 시작해 주세요.',
  },
  'pasted-id-number': {
    label: '주민등록번호를 붙여넣음',
    strength: 'weak', suspects: 'info', detectable: '잡힘',
    source: '보안 키패드가 없는 입력칸에서만',
  },
};

// channel: 확인이 지나가는 경로. by: auto(자동) / human(사람)
export const CHECKS = {
  'capture-and-face': { label: '신분증 촬영 후 바로 얼굴 촬영, 사진 대조', channel: 'face', by: 'auto' },
  'ars-call': { label: '등록한 휴대폰으로 ARS 전화 확인', channel: 'phone', by: 'auto' },
  'bank-transfer-1won': { label: '다른 은행 내 계좌로 1원 보내 확인', channel: 'bank-account', by: 'auto' },
  'other-bank-certificate': { label: '다른 금융사 인증서로 확인', channel: 'certificate', by: 'auto' },
  'retype-id-number': { label: '주민등록번호 직접 다시 입력', channel: 'input', by: 'auto' },
  'hang-up-warning': { label: '통화를 끊고 다시 시작하도록 안내', channel: 'screen', by: 'auto' },
  'video-call': { label: '상담원 영상통화', channel: 'human', by: 'human' },
};

// 의심 대상마다 피해야 할 경로.
// 휴대폰을 의심할 때 그 휴대폰으로 확인하면 도용한 사람이 받아서 통과한다.
// 지시받는 중일 때 전화로 확인하면 옆에서 답을 알려줄 수 있다.
const CHANNELS_TO_AVOID = {
  phone: ['phone'],
  coaching: ['phone'],
  info: ['input'],
  device: [],
  identity: [],
};

const SECOND_METHOD_CANDIDATES = ['ars-call', 'bank-transfer-1won', 'other-bank-certificate'];
const NOTICE_BEFORE_CHECK = { coaching: 'hang-up-warning', info: 'retype-id-number' };
const FAILURES_BEFORE_HUMAN = 3;

function readSignals(signalIds) {
  for (const id of signalIds) {
    if (!SIGNALS[id]) throw new Error(`모르는 신호: ${id}`);
  }
  return signalIds.map((id) => ({ id, ...SIGNALS[id] }));
}

export function pickCheckAvoiding(channelsToAvoid, alreadyUsed = []) {
  const found = SECOND_METHOD_CANDIDATES.find(
    (id) => !channelsToAvoid.includes(CHECKS[id].channel) && !alreadyUsed.includes(id),
  );
  if (!found) throw new Error(`${channelsToAvoid.join(',')} 경로를 피하는 확인 수단이 남아 있지 않음`);
  return found;
}

function step(check, reason) {
  return { check, reason };
}

export function decideFirstPath(signalIds) {
  const signals = readSignals(signalIds);

  if (signals.some((signal) => signal.strength === 'block')) {
    return { blocked: true, needsHuman: false, steps: [], signals: signalIds };
  }

  const weakSignals = signals.filter((signal) => signal.strength === 'weak');
  const suspected = [...new Set(weakSignals.map((signal) => signal.suspects))];
  const channelsToAvoid = suspected.flatMap((suspect) => CHANNELS_TO_AVOID[suspect]);

  const steps = [step('capture-and-face', '모든 고객의 기본 확인')];
  steps.push(step(pickCheckAvoiding(channelsToAvoid), '법이 요구하는 두 번째 확인 수단'));

  // 같은 대상을 의심하는 약한 신호는 확인 하나로 묶는다. 휴대폰을 막 바꾼 정상 고객이 두 번 확인받지 않게.
  for (const suspect of suspected) {
    const notice = NOTICE_BEFORE_CHECK[suspect];
    if (notice) steps.push(step(notice, '의심 신호에 대한 안내'));
    const used = steps.map((s) => s.check);
    const bundledLabels = weakSignals.filter((s) => s.suspects === suspect).map((s) => s.label).join(', ');
    steps.push(step(pickCheckAvoiding(channelsToAvoid, used), `추가 확인: ${bundledLabels}`));
  }

  // 약한 신호는 몇 개가 겹쳐도 사람 확인으로 올리지 않는다. 사람 확인은 강한 신호만.
  const strongSignals = signals.filter((signal) => signal.strength === 'strong');
  if (strongSignals.length > 0) {
    steps.push(step('video-call', `강한 신호: ${strongSignals.map((s) => s.label).join(', ')}`));
  }

  return { blocked: false, needsHuman: strongSignals.length > 0, steps, signals: signalIds };
}

// 피해자일 가능성이 큰 신호(원격제어, 통화)와 정상 고객이 대부분인 신호(휴대폰 변경)는 이유를 알려 줘야 납득하고 보호도 된다.
// 도용을 의심하는 신호(붙여넣기, 한 기기 여러 명의)는 이유를 알려 주면 다음에 그것만 피해서 온다. 보호 문구만 보여 준다.
export function customerNoticesFor(signalIds) {
  const signals = readSignals(signalIds).filter((signal) => signal.strength !== 'block');
  const reasons = signals.filter((signal) => signal.customerNotice).map((signal) => signal.customerNotice);
  const hasUndisclosed = signals.some((signal) => !signal.customerNotice);
  return [...new Set(reasons), ...(hasUndisclosed ? [PROTECTIVE_NOTICE] : [])];
}

export function startSession(signalIds) {
  const path = decideFirstPath(signalIds);
  return { signals: [...signalIds], path, needsHuman: path.needsHuman, failures: 0, messages: [] };
}

const PHOTO_GUIDES = {
  glare: '빛이 반사됐어요. 신분증을 조금 기울여서 다시 찍어 주세요.',
  blur: '사진이 흐려요. 휴대폰을 잠시 멈추고 초점이 맞으면 다시 찍어 주세요. 각도를 살짝 기울이면 더 잘 찍혀요.',
};

function withMessage(session, message) {
  return { ...session, messages: [...session.messages, message] };
}

function escalateToHuman(session, why) {
  const alreadyThere = session.path.steps.some((s) => s.check === 'video-call');
  const steps = alreadyThere ? session.path.steps : [...session.path.steps, step('video-call', why)];
  const escalated = { ...session, needsHuman: true, path: { ...session.path, steps, needsHuman: true } };
  return withMessage(escalated, { kind: 'escalate', text: '상담원 영상통화로 이어서 확인할게요.' });
}

function countFailure(session) {
  const failed = { ...session, failures: session.failures + 1 };
  if (failed.failures >= FAILURES_BEFORE_HUMAN) return escalateToHuman(failed, '확인 3회 실패');
  return failed;
}

// 사건 → 처리. 켜진 신호는 어떤 사건에서도 지우지 않는다.
const EVENT_HANDLERS = {
  'photo-quality-failed': (session, event) =>
    countFailure(withMessage(session, { kind: 'guide', text: PHOTO_GUIDES[event.reason] ?? PHOTO_GUIDES.blur })),
  // 불일치나 위조가 의심될 때 이유를 알려 주면 통과 요령을 알려 주는 셈이 된다.
  'face-mismatch': (session) =>
    countFailure(withMessage(session, { kind: 'switch', text: '다른 방법으로 확인을 이어갈게요.' })),
  'added-check-failed': (session) => escalateToHuman(session, '추가 확인 실패'),
  'pasted-again': (session) => escalateToHuman(session, '붙여넣기 반복'),
  'step-passed': (session) => session,
};

export function applyEvent(session, event) {
  const handle = EVENT_HANDLERS[event.type];
  if (!handle) throw new Error(`모르는 사건: ${event.type}`);
  return handle(session, event);
}
