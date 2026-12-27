import json
import sys

from .edgar import find_cik, ownership_filings
from .ledger import parse_ownership, positions

ticker = sys.argv[1]
limit = int(sys.argv[2]) if len(sys.argv) > 2 else 100
trades = [t for xml in ownership_filings(find_cik(ticker), limit) for t in parse_ownership(xml)]
print(json.dumps(positions(trades), indent=1, ensure_ascii=False))
