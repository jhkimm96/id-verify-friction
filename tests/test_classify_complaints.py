from classify_complaints import classify_complaint, is_identity_related


def test_명의도용_개통은_명의도용():
    assert classify_complaint("명의도용으로 개통된 휴대폰 요금 청구 취소 요구") == "명의도용"


def test_신분증_사본_요구는_촬영_사본_불편():
    assert classify_complaint("가입 시 신분증 사본 제출 요구가 부당함") == "촬영·사본 불편"


def test_위험과_불편이_함께면_위험이_우선():
    assert classify_complaint("본인인증 절차가 번거로운데 명의도용 대출이 실행됨") == "명의도용"


def test_본인확인_없이_진행된_계약은_확인_부족_피해():
    assert classify_complaint("본인 확인없이 계약이 된 단말기") == "확인 부족 피해"
    assert classify_complaint("분실한 신분증 도용해서 휴대폰 구매한 기계대금 납부독촉") == "확인 부족 피해"


def test_상품_인증서는_본인확인이_아니다():
    assert not is_identity_related("품질보증 인증서 내용대로 업체에 요청 할수 있는지 문의")


def test_인증과_무관한_상담은_걸러진다():
    assert not is_identity_related("고객의 요구와 다른 색상의 염색약을 추가한 염색의 환불 요구")
    assert is_identity_related("휴대폰 본인인증이 계속 실패해 가입 불가")
