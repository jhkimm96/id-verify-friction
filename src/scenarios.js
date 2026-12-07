// 시연용 고객 유형. 신호와 진행 중 사건만 적는다. 경로와 결과는 path-rules.js가 계산한다.
export const SCENARIOS = [
  {
    id: 'normal',
    name: '정상 고객',
    signals: [],
    events: [{ type: 'step-passed' }, { type: 'step-passed' }],
    why: '대부분의 고객은 신호가 없다. 지금 방식과 같은 두 단계로 끝나야 "덜 귀찮게"가 지켜진다.',
  },
  {
    id: 'phone-changed',
    name: '휴대폰을 막 바꾼 고객',
    signals: ['recent-sim-change', 'recent-line-opened'],
    events: [{ type: 'step-passed' }],
    why: '약한 신호가 두 개 켜져도 같은 대상(휴대폰)을 의심하므로 자동 확인 하나로 묶는다. 휴대폰을 의심하니 확인은 휴대폰이 아닌 경로로 한다. 사람 확인으로 올리지 않는다.',
  },
  {
    id: 'glare',
    name: '신분증에 빛이 반사된 고객',
    signals: [],
    events: [{ type: 'photo-quality-failed', reason: 'glare' }, { type: 'step-passed' }],
    why: '사진 품질 문제는 이유와 방법을 바로 알려 준다. 정상 고객이 포기하지 않게 하는 것이 목적이다.',
  },
  {
    id: 'pasted',
    name: '주민등록번호를 붙여넣은 고객',
    signals: ['pasted-id-number'],
    events: [{ type: 'pasted-again' }],
    why: '본인 주민등록번호를 붙여넣는 경우는 드물다. 먼저 직접 입력을 요청하고, 신호는 지우지 않는다. 다시 붙여넣으면 상담원이 확인한다.',
  },
  {
    id: 'remote-app',
    name: '원격제어 앱이 실행 중인 고객',
    signals: ['remote-control-app'],
    events: [],
    why: '누군가 대신 조작하고 있을 수 있는 강한 신호다. 앱을 꺼도 신호는 남고, 처음부터 상담원이 확인한다.',
  },
  {
    id: 'blocked',
    name: '안심차단을 신청한 명의',
    signals: ['nonface-opening-blocked'],
    events: [],
    why: '명의자가 미리 비대면 개설을 막아 둔 경우다. 다른 확인으로 우회하지 않고 진행하지 않는다.',
  },
];

// 상담원이 신호에 따라 먼저 묻는 말. 의심 신호에는 끝까지 확인한다는 원칙이 대사로 보이게 한다.
export const COUNSELOR_LINES = {
  'remote-control-app': '혹시 누군가 앱 설치나 화면 공유를 안내했나요? 저희는 원격 앱 설치를 요청하지 않아요.',
  // 도용 의심 신호는 상담원도 무엇에 걸렸는지 말하지 않는다. 신분증과 얼굴을 직접 보는 것으로 확인한다.
  'pasted-id-number': '고객님 명의를 지키기 위해 제가 직접 확인할게요. 신분증을 화면 가까이 보여 주세요.',
  'carrier-scam-call': '지금 통화 중인 분이 계좌 개설을 시켰나요? 통화를 끊고 저와 이야기해요.',
  'many-names-one-device': '고객님 명의를 지키기 위해 제가 직접 확인할게요. 신분증을 화면 가까이 보여 주세요.',
  default: '사진이 잘 안 찍혀서 제가 직접 도와드릴게요. 신분증을 화면 가까이 보여 주세요.',
};
