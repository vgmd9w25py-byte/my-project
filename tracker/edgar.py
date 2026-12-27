"""Downloads a company's insider filings from SEC EDGAR."""
import json
import os
import time
import urllib.request

# SEC asks automated clients to identify themselves; set SEC_USER_AGENT to your own.
AGENT = os.environ.get("SEC_USER_AGENT", "personal-research-app")


def get(url):
    time.sleep(0.15)  # SEC allows at most 10 requests a second
    request = urllib.request.Request(url, headers={"User-Agent": AGENT})
    with urllib.request.urlopen(request, timeout=30) as response:
        return response.read()


def find_cik(ticker):
    """Accepts a ticker, or the company's SEC number (CIK) directly."""
    if ticker.isdigit():
        return int(ticker)
    for row in json.loads(get("https://www.sec.gov/files/company_tickers.json")).values():
        if row["ticker"] == ticker.upper():
            return row["cik_str"]
    raise SystemExit(f"Unknown ticker: {ticker}")


def ownership_filings(cik, limit):
    """Raw XML of the newest `limit` Form 3/4/5 filings, returned oldest first."""
    recent = json.loads(get(f"https://data.sec.gov/submissions/CIK{cik:010d}.json"))["filings"]["recent"]
    rows = [r for r in zip(recent["form"], recent["accessionNumber"], recent["primaryDocument"])
            if r[0] in ("3", "4", "5")][:limit]
    for _, accession, document in reversed(rows):
        # primaryDocument points at the styled view; the raw XML has the same file name.
        name = document.rsplit("/", 1)[-1]
        yield get(f"https://www.sec.gov/Archives/edgar/data/{cik}/{accession.replace('-', '')}/{name}")
