"""공정위 소비자상담 2020 공개 데이터에서 본인확인 관련 상담을 분류해 리포트와 시연용 요약을 만든다.

실행: python analysis/run_analysis.py <상담 CSV 경로>
원본 CSV는 저장소에 넣지 않는다. 결과는 reports/analysis.md, reports/samples.md, data/summary.json.
"""

import collections
import csv
import json
import random
import sys
from pathlib import Path

from classify_complaints import RISK_CATEGORIES, classify_complaint

ROOT = Path(__file__).resolve().parent.parent
TITLE = "사건제목(ACCIDENT_TITLE)"
AGE = "연령대명(AGE_GROUP_NAME)"
ITEM = "품목명(ITEM_NAME)"
SAMPLE_SIZE = 20
SEED = 7
CATEGORY_ORDER = ["명의도용", "사기", "확인 부족 피해", "촬영·사본 불편", "반복·절차 불편"]


def read_complaints(csv_path: Path) -> list[dict]:
    with open(csv_path, encoding="cp949", errors="replace", newline="") as f:
        return list(csv.DictReader(f))


def classify_all(rows: list[dict]) -> list[dict]:
    classified = []
    for row in rows:
        category = classify_complaint(row[TITLE])
        if category != "기타":
            classified.append({"title": row[TITLE].strip(), "age": row[AGE].strip(), "item": row[ITEM].strip(), "category": category})
    return classified


def count_by(classified: list[dict], key: str) -> dict:
    table = collections.defaultdict(collections.Counter)
    for row in classified:
        table[row["category"]][row[key]] += 1
    return {category: dict(table[category].most_common()) for category in CATEGORY_ORDER}


def pick_samples(classified: list[dict]) -> dict:
    rng = random.Random(SEED)
    samples = {}
    for category in CATEGORY_ORDER:
        titles = [row["title"] for row in classified if row["category"] == category]
        samples[category] = rng.sample(titles, min(SAMPLE_SIZE, len(titles)))
    return samples


def write_summary(total_rows: int, counts: dict, by_age: dict, top_items: dict) -> dict:
    summary = {
        "source": "공정거래위원회 소비자 민원학습데이터 소비자상담 접수내역 2020 (공공데이터포털)",
        "total_complaints": total_rows,
        "identity_related": sum(counts.values()),
        "by_category": counts,
        "risk_total": sum(counts[c] for c in CATEGORY_ORDER if c in RISK_CATEGORIES),
        "friction_total": sum(counts[c] for c in CATEGORY_ORDER if c not in RISK_CATEGORIES),
        "by_age": by_age,
        "top_items": top_items,
        "method": "사건 제목 키워드 분류. 위험 키워드가 있으면 위험 우선. 오분류율은 reports/analysis.md 참고",
    }
    (ROOT / "data").mkdir(exist_ok=True)
    (ROOT / "data" / "summary.json").write_text(json.dumps(summary, ensure_ascii=False, indent=2), encoding="utf-8")
    return summary


def write_reports(summary: dict, samples: dict) -> None:
    lines = [
        "# 본인확인 관련 소비자상담 분석",
        "",
        f"- 출처: {summary['source']}",
        f"- 전체 상담 {summary['total_complaints']:,}건 중 본인확인 관련 {summary['identity_related']:,}건",
        f"- 위험(명의도용·사기) {summary['risk_total']:,}건, 불편(촬영·사본, 반복·절차) {summary['friction_total']:,}건",
        "",
        "| 분류 | 건수 | 많이 나온 품목 |",
        "|---|---|---|",
    ]
    for category in CATEGORY_ORDER:
        items = ", ".join(f"{name} {n}" for name, n in list(summary["top_items"][category].items())[:3])
        lines.append(f"| {category} | {summary['by_category'][category]:,} | {items} |")
    lines += ["", "## 연령대별", "", "| 분류 | 연령대별 건수 |", "|---|---|"]
    for category in CATEGORY_ORDER:
        ages = ", ".join(f"{age} {n}" for age, n in sorted(summary["by_age"][category].items()))
        lines.append(f"| {category} | {ages} |")
    lines += ["", "## 오분류 점검", "", "분류마다 표본 20건을 AI로 판독해 적는다. 표본은 reports/samples.md.", ""]
    (ROOT / "reports").mkdir(exist_ok=True)
    report = ROOT / "reports" / "analysis.md"
    if not report.exists():
        report.write_text("\n".join(lines), encoding="utf-8")
    else:
        # 사람이 적은 오분류 점검 결과를 덮어쓰지 않도록 집계 부분만 새로 쓴다.
        kept = report.read_text(encoding="utf-8").split("## 오분류 점검", 1)[1]
        report.write_text("\n".join(lines).split("## 오분류 점검", 1)[0] + "## 오분류 점검" + kept, encoding="utf-8")

    sample_lines = ["# 분류별 표본 (시드 7, 각 20건)", ""]
    for category, titles in samples.items():
        sample_lines += [f"## {category}", ""] + [f"{i}. {t}" for i, t in enumerate(titles, 1)] + [""]
    (ROOT / "reports" / "samples.md").write_text("\n".join(sample_lines), encoding="utf-8")


def main(csv_path: Path) -> None:
    rows = read_complaints(csv_path)
    classified = classify_all(rows)
    counts = {category: sum(1 for row in classified if row["category"] == category) for category in CATEGORY_ORDER}
    by_age = count_by(classified, "age")
    top_items = {c: dict(list(v.items())[:5]) for c, v in count_by(classified, "item").items()}
    summary = write_summary(len(rows), counts, by_age, top_items)
    write_reports(summary, pick_samples(classified))
    print(f"전체 {len(rows):,}건, 본인확인 관련 {summary['identity_related']:,}건: {counts}")


if __name__ == "__main__":
    main(Path(sys.argv[1]))
