import { test } from 'node:test';
import assert from 'node:assert/strict';
import { decideFirstPath, startSession, applyEvent, customerNoticesFor, CHECKS } from '../src/path-rules.js';

const checkIds = (path) => path.steps.map((step) => step.check);
const channelOf = (checkId) => CHECKS[checkId].channel;

test('신호가 없으면 촬영 얼굴대조와 가벼운 확인 하나로 끝난다', () => {
  const path = decideFirstPath([]);
  assert.deepEqual(checkIds(path), ['capture-and-face', 'ars-call']);
  assert.equal(path.needsHuman, false);
});

test('약한 신호 하나면 자동 확인이 하나 추가된다', () => {
  const plain = decideFirstPath([]);
  const path = decideFirstPath(['recent-sim-change']);
  assert.equal(path.steps.length, plain.steps.length + 1);
  assert.ok(path.steps.every((step) => CHECKS[step.check].by === 'auto'));
});

test('휴대폰을 막 바꾼 고객은 약한 신호 두 개여도 영상통화로 가지 않는다', () => {
  const path = decideFirstPath(['recent-sim-change', 'recent-line-opened']);
  assert.ok(path.steps.length > decideFirstPath([]).steps.length);
  assert.equal(path.needsHuman, false);
  assert.ok(!checkIds(path).includes('video-call'));
});

test('휴대폰 의심 신호에는 휴대폰 경로 확인을 고르지 않는다', () => {
  const path = decideFirstPath(['recent-line-opened']);
  assert.ok(path.steps.length > decideFirstPath([]).steps.length);
  assert.ok(checkIds(path).every((id) => channelOf(id) !== 'phone'));
});

test('강한 신호가 있으면 사람 확인이 경로에 들어간다', () => {
  const path = decideFirstPath(['remote-control-app']);
  assert.equal(path.needsHuman, true);
  assert.ok(checkIds(path).includes('video-call'));
});

test('안심차단 명의는 비대면 개설을 진행하지 않는다', () => {
  const path = decideFirstPath(['nonface-opening-blocked']);
  assert.equal(path.blocked, true);
  assert.deepEqual(path.steps, []);
});

test('사진 품질 실패는 이유와 다시 찍는 방법을 알려 준다', () => {
  const session = applyEvent(startSession([]), { type: 'photo-quality-failed', reason: 'glare' });
  const message = session.messages.at(-1);
  assert.equal(message.kind, 'guide');
  assert.match(message.text, /빛/);
  assert.match(message.text, /기울/);
});

test('얼굴 불일치는 이유를 알리지 않고 다른 수단으로 넘긴다', () => {
  const session = applyEvent(startSession([]), { type: 'face-mismatch' });
  const message = session.messages.at(-1);
  assert.equal(message.kind, 'switch');
  assert.doesNotMatch(message.text, /얼굴|불일치|다릅/);
});

test('세 번 실패하면 영상통화로 간다', () => {
  let session = startSession([]);
  for (let i = 0; i < 3; i += 1) {
    session = applyEvent(session, { type: 'photo-quality-failed', reason: 'blur' });
  }
  assert.equal(session.needsHuman, true);
  assert.equal(checkIds(session.path).at(-1), 'video-call');
});

test('붙여넣기를 반복하면 영상통화로 간다', () => {
  const session = applyEvent(startSession(['pasted-id-number']), { type: 'pasted-again' });
  assert.equal(session.needsHuman, true);
});

test('한 번 켜진 의심 신호는 다음 단계를 통과해도 사라지지 않는다', () => {
  let session = startSession(['pasted-id-number']);
  session = applyEvent(session, { type: 'step-passed' });
  session = applyEvent(session, { type: 'step-passed' });
  assert.ok(session.signals.includes('pasted-id-number'));
});

test('모르는 신호 이름은 오류를 낸다', () => {
  assert.throws(() => decideFirstPath(['not-a-signal']), /not-a-signal/);
});

test('신호가 없으면 고객에게 따로 안내하지 않는다', () => {
  assert.deepEqual(customerNoticesFor([]), []);
});

test('피해자일 가능성이 큰 신호는 왜 확인하는지 고객에게 알려 준다', () => {
  const notices = customerNoticesFor(['remote-control-app']);
  assert.equal(notices.length, 1);
  assert.match(notices[0], /원격제어 앱/);
});

test('도용을 의심하는 신호는 무엇에 걸렸는지 밝히지 않고 보호 문구만 보여 준다', () => {
  const notices = customerNoticesFor(['pasted-id-number']);
  assert.equal(notices.length, 1);
  assert.doesNotMatch(notices[0], /붙여넣/);
  assert.match(notices[0], /명의를 지키기 위해/);
});

test('같은 이유로 켜진 신호 여러 개는 안내를 한 번만 보여 준다', () => {
  const notices = customerNoticesFor(['recent-sim-change', 'recent-line-opened']);
  assert.equal(notices.length, 1);
  assert.match(notices[0], /휴대폰이 아닌 다른 방법/);
});
