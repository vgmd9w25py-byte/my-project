"""Quarterly revenue history from SEC XBRL data, with growth against past quarters."""
import json
import sys
from datetime import date

from .edgar import find_cik, get

TAGS = ("RevenueFromContractWithCustomerExcludingAssessedTax", "Revenues",
        "RevenueFromContractWithCustomerIncludingAssessedTax", "SalesRevenueNet")


def quarters(facts):
    """Revenue by quarter end. Q4 is not filed alone: full year minus nine months."""
    spans = {}
    for tag in reversed(TAGS):  # the preferred tag is applied last and wins
        for f in facts.get(tag, {}).get("units", {}).get("USD", []):
            if "start" in f:
                key = (f["start"], f["end"])
                old = spans.get(key)
                if old is None or old[0] != tag or f["filed"] >= old[1]:
                    spans[key] = (tag, f["filed"], f["val"])
    days = lambda s, e: (date.fromisoformat(e) - date.fromisoformat(s)).days
    result = {e: v[2] for (s, e), v in spans.items() if 80 <= days(s, e) <= 100}
    for (s, e), full in spans.items():
        if 350 <= days(s, e) <= 380 and e not in result:
            nine = [v for (s2, e2), v in spans.items() if s2 == s and 260 <= days(s2, e2) <= 285]
            if nine:
                result[e] = full[2] - nine[0][2]
    return dict(sorted(result.items()))


def growth(by_end):
    ends = list(by_end)
    rows = []
    for end in ends:
        def change(low, high):
            past = [e for e in ends if low <= (date.fromisoformat(end) - date.fromisoformat(e)).days <= high]
            return by_end[end] / by_end[past[0]] - 1 if past and by_end[past[0]] > 0 else None
        rows.append(dict(end=end, revenue=by_end[end], qoq=change(80, 100), yoy=change(355, 375)))
    return rows


if __name__ == "__main__":
    cik = find_cik(sys.argv[1])
    data = json.loads(get(f"https://data.sec.gov/api/xbrl/companyfacts/CIK{cik:010d}.json"))
    print(json.dumps(growth(quarters(data["facts"].get("us-gaap", {}))), indent=1))
