---
status: approved
approved_at: 2026-12-07T18:18
files:
  - src/path-rules.js
  - src/scenarios.js
  - src/demo.js
  - src/styles.css
  - index.html
  - tests/path-rules.test.js
  - analysis/classify_complaints.py
  - analysis/run_analysis.py
  - tests/test_classify_complaints.py
  - tests/conftest.py
  - package.json
  - README.md
tests_first:
  - impl: src/path-rules.js
    test: tests/path-rules.test.js
  - impl: analysis/classify_complaints.py
    test: tests/test_classify_complaints.py
---

# 위험 신호에 따라 첫 인증 경로를 고르는 비대면 실명확인 기획 시연

목표: 인증을 시작하기 전에 위험 신호를 먼저 보고, 정상 고객은 짧게, 의심 신호에는 끝까지 확인하는 첫 인증 경로를 규칙표로 정한다. 규칙은 브라우저 시연 화면과 테스트가 같은 파일을 쓴다. 공개 상담 데이터로 불편과 위험의 크기를 근거로 보인다.

## 1. 파일

| 파일 | 역할 |
|---|---|
| `src/path-rules.js` | 신호 표(`SIGNALS`), 확인 수단 표(`CHECKS`), 경로 규칙. 화면과 테스트가 공유 |
| `tests/path-rules.test.js` | 규칙 테스트 (`node --test`) |
| `src/scenarios.js` | 고객 유형 6개: 신호와 사건만 적는다. 결과는 규칙 함수로 계산 |
| `index.html`, `src/demo.js`, `src/styles.css` | 시연 화면. 영상통화 단계에 2D 상담원 화면 |
| `analysis/classify_complaints.py` | 공정위 상담 제목 분류 |
| `tests/test_classify_complaints.py` | 분류 테스트 (pytest) |
| `analysis/run_analysis.py` | CSV → `reports/analysis.md`, `data/summary.json` |
| `README.md` | 목적, 한계, 출처 |

## 2. 함수와 흐름

- `decideFirstPath(signalIds)`: 안심차단 명의 → 비대면 불가 / 강한 신호 → 기본 촬영 + 영상통화 / 기본 경로(연속 촬영·얼굴 대조 + 가벼운 확인 1개) / 약한 신호마다 `pickCheckAvoiding(suspects)`로 자동 확인 추가. 반환: 단계 목록, 사람 확인 필요 여부, 단계별 이유
- `pickCheckAvoiding(suspects)`: 의심받는 경로와 다른 경로의 자동 확인
- `applyEvent(state, event)`: 사건 → 처리 표. 사진 품질 실패는 이유·방법 안내, 얼굴 불일치는 이유 없이 다른 수단, 세 번째 실패·추가 확인 실패·붙여넣기 반복은 영상통화. 켜진 신호는 지우지 않고 단계는 내려가지 않는다
- `is_identity_related(title)`, `classify_complaint(title)`: 촬영·사본 불편 / 반복·절차 불편 / 명의도용 / 사기 / 기타. 위험이 우선
- `run_analysis.py`: CSV(cp949) → 걸러내기 → 분류 → 분류별·연령대별 건수 → 분류별 표본 20건 → 리포트·JSON

## 3. 기존 코드와의 연관

- 새 저장소. 화면 결함 실험(`C:/cowork/screen-defect-triage`)은 결과 수치만 인용, 코드 재사용 없음
- 원본 CSV는 저장소 밖(`C:/career-data/datasets/ftc/`)에서 경로로 읽고, 저장소에는 집계값만 둔다
- 이전 1,765건 집계 코드는 남아 있지 않다. 새 필터 결과가 다르면 새 숫자와 기준을 쓰고 차이를 밝힌다

## 4. 빼는 것 (ponytail)

프레임워크·번들러·그래프 라이브러리·실제 카메라·얼굴 인식·저장, 시나리오 편집, pandas, 위험 점수 계산, 3D 상담원(제출 후 포트폴리오 사이트에서)

## 5. 읽히는 코드

용어 고정: 신호(signal), 확인 수단(check), 경로(path), 사건(event), 의심 대상(suspects). 화면 문구·테스트 이름도 같은 말. 주석은 규칙의 이유만.

## 6. 루브릭 예측

위험 2개: `duplication-semantic`(시나리오가 결과를 적으면 중복 → 결과는 규칙 함수로만), `polymorphism-opportunity`(사건 분기 → 사건 → 처리 표 한곳). 나머지는 괜찮음 또는 해당 없음(서버·엔티티·외부 호출 없음).

## 7. 테스트 계획

구현 전 (`tests/path-rules.test.js`):
신호가 없으면 촬영 얼굴대조와 가벼운 확인 하나로 끝난다 / 약한 신호 하나면 자동 확인이 하나 추가된다 / 휴대폰을 막 바꾼 고객은 약한 신호 두 개여도 영상통화로 가지 않는다 / 휴대폰 의심 신호에는 휴대폰 경로 확인을 고르지 않는다 / 강한 신호가 있으면 사람 확인이 경로에 들어간다 / 안심차단 명의는 비대면 개설을 진행하지 않는다 / 사진 품질 실패는 이유와 다시 찍는 방법을 알려 준다 / 얼굴 불일치는 이유를 알리지 않고 다른 수단으로 넘긴다 / 세 번 실패하면 영상통화로 간다 / 붙여넣기를 반복하면 영상통화로 간다 / 한 번 켜진 의심 신호는 다음 단계를 통과해도 사라지지 않는다 / 모르는 신호 이름은 오류를 낸다

구현 전 (`tests/test_classify_complaints.py`):
명의도용 개통은 명의도용 / 신분증 사본 요구는 촬영 사본 불편 / 위험과 불편이 함께면 위험이 우선 / 인증과 무관한 상담은 걸러진다

구현 후: 실제 CSV로 분석 실행, 분류별 표본 20건 직접 판독해 오분류율 기록, 브라우저(모바일 폭 포함) 확인.

## 추가 (2026-12-07, 사용자 승인): 고객 안내 문구

- `path-rules.js`: 신호에 `customerNotice` 추가, `customerNoticesFor(signalIds)` 추가
  - 피해 의심(원격제어·통화)과 정상 고객 다수(휴대폰 변경)는 이유를 알린다
  - 도용 의심(붙여넣기·한 기기 여러 명의)은 이유를 숨기고 보호 문구만. 이유를 알면 그것만 피해서 온다
  - 같은 문구는 한 번만, 진행 중단 신호는 결과 화면이 안내하므로 제외
- 테스트 먼저(4개): 신호 없음 / 피해 의심 이유 공개 / 도용 의심 이유 비공개 / 같은 안내 묶기
- `demo.js`: 고객 안내, "기본보다 N단계 더" 표시(시간은 근거 없어 표시 안 함), 은행용·고객용 구역 표시
- `scenarios.js`: 붙여넣기·여러 명의 상담원 대사가 걸린 이유를 말하던 것을 보호 문구로 수정
