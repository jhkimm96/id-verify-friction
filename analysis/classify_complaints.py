"""공정위 소비자상담 사건 제목을 본인확인 관점의 불편과 위험으로 나눈다.

키워드 규칙이라 오분류가 있다. run_analysis.py가 분류마다 표본을 남겨 AI로 판독하고 오분류율을 적는다.
"""

IDENTITY_THEFT = ["명의도용", "명의 도용", "명의를 도용"]
PHISHING = ["보이스피싱", "보이스 피싱", "메신저 피싱", "메신저피싱", "피싱"]
ID_DOCUMENT = ["신분증", "주민등록증 사본", "사본 요구", "사본을 요구"]
# '인증'만으로 찾으면 KC인증마크, 인증제품 같은 상품 인증이 섞인다. 본인 확인에 쓰는 표현만 본다.
VERIFICATION_STEP = ["본인인증", "본인 인증", "본인확인", "본인 확인", "인증번호", "인증코드", "인증서", "인증이 안", "인증 안", "인증되지"]
PRODUCT_CERTIFICATION = ["품질", "정품", "kc", "KC", "ks", "KS", "마크", "제품"]
# 표본을 읽어 보니 '본인확인' 상담의 상당수는 확인이 번거롭다는 불만이 아니라 확인 없이 진행돼 생긴 피해였다.
# '동의 없이'는 치료·수리·재약정 같은 상담까지 끌어와서 쓰지 않는다.
MISSING_VERIFICATION = ["확인 없이", "확인없이", "확인도 제대로", "확인하지 않고", "본인 모르게", "본인모르게",
                        "신분증 도용", "신분증을 도용", "개인정보 도용", "개인정보도용", "아이디 도용", "계정 도용", "계정도용",
                        "신분증으로 친구가", "신분증으로 휴대폰", "신분증으로 개통"]

# 위험이 함께 적힌 상담은 위험으로 센다. 불편보다 피해가 크기 때문이다.
CATEGORY_RULES = [
    ("명의도용", IDENTITY_THEFT),
    ("사기", PHISHING),
    ("확인 부족 피해", MISSING_VERIFICATION),
    ("촬영·사본 불편", ID_DOCUMENT),
    ("반복·절차 불편", VERIFICATION_STEP),
]

RISK_CATEGORIES = {"명의도용", "사기", "확인 부족 피해"}


def _contains_any(title: str, words: list[str]) -> bool:
    return any(word in title for word in words)


def classify_complaint(title: str) -> str:
    if _contains_any(title, PRODUCT_CERTIFICATION) and not _contains_any(title, IDENTITY_THEFT + PHISHING + ID_DOCUMENT):
        return "기타"
    for category, words in CATEGORY_RULES:
        if _contains_any(title, words):
            return category
    return "기타"


def is_identity_related(title: str) -> bool:
    return classify_complaint(title) != "기타"
