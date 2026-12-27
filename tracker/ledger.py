"""Turns SEC Form 3/4/5 XML into per-holder positions: sold, left, cost basis."""
import xml.etree.ElementTree as ET
from collections import defaultdict
from dataclasses import dataclass


@dataclass
class Trade:
    owner: str
    role: str
    date: str
    code: str          # P buy, S sale, M option exercise, A grant, F tax ... ("" = holding only)
    security: str
    account: str       # "D", or "I:<nature>" for indirect holdings
    shares: float      # signed: + acquired, - disposed
    price: float | None
    after: float | None


def _text(node, path):
    value = node.findtext(path)
    return value.strip() if value and value.strip() else None


def _number(node, path):
    value = _text(node, path)
    return float(value.replace(",", "")) if value else None


def _role(owner):
    flag = lambda tag: (_text(owner, f"reportingOwnerRelationship/{tag}") or "").lower() in ("1", "true")
    roles = []
    if flag("isDirector"):
        roles.append("director")
    if flag("isOfficer"):
        roles.append(_text(owner, "reportingOwnerRelationship/officerTitle") or "officer")
    if flag("isTenPercentOwner"):
        roles.append("10% owner")
    return ", ".join(roles) or "other"


def parse_ownership(xml):
    """Common-stock rows of one filing. Joint filers are one holder, not several."""
    root = ET.fromstring(xml)
    owners = root.findall("reportingOwner")
    name = " / ".join(sorted(_text(o, "reportingOwnerId/rptOwnerName") or "?" for o in owners))
    role = _role(owners[0]) if owners else "other"
    period = _text(root, "periodOfReport") or ""
    trades = []
    table = root.find("nonDerivativeTable")
    for row in table if table is not None else []:
        amounts = "transactionAmounts/"
        shares = _number(row, amounts + "transactionShares/value") or 0.0
        if _text(row, amounts + "transactionAcquiredDisposedCode/value") == "D":
            shares = -shares
        account = _text(row, "ownershipNature/directOrIndirectOwnership/value") or "D"
        if account == "I":
            account += ":" + (_text(row, "ownershipNature/natureOfOwnership/value") or "")
        trades.append(Trade(
            name, role,
            _text(row, "transactionDate/value") or period,
            _text(row, "transactionCoding/transactionCode") or "",
            _text(row, "securityTitle/value") or "",
            account, shares,
            _number(row, amounts + "transactionPricePerShare/value"),
            _number(row, "postTransactionAmounts/sharesOwnedFollowingTransaction/value"),
        ))
    return trades


def positions(trades):
    """One row per holder. `trades` must be in filing order, oldest first.

    Cost uses the average-cost method over disclosed open-market buys and option
    exercises. Shares held before the first filing, and grants, have no disclosed
    price: they are reported through `cost_coverage`, never guessed.
    """
    accounts = defaultdict(list)
    for t in trades:
        accounts[(t.owner, t.security, t.account)].append(t)

    holders = {}
    for (owner, _, _), rows in accounts.items():
        h = holders.setdefault(owner, dict(
            owner=owner, role="", remaining=0.0, sold=0.0, proceeds=0.0, priced_sold=0.0,
            priced=0.0, cost=0.0, last_sale=None, last_sale_price=None))
        held = priced = cost = 0.0
        for t in rows:
            h["role"] = t.role
            if t.after is not None:
                before = max(t.after - t.shares, 0.0)
            else:
                before = held
            # Shares can leave between filings; keep the priced part within what is held.
            if priced > before:
                cost, priced = (cost * before / priced, before)
            if t.shares > 0 and t.code in ("P", "M") and t.price:
                priced += t.shares
                cost += t.shares * t.price
            elif t.shares < 0 and before > 0:
                left = max(1 + t.shares / before, 0.0)
                priced, cost = priced * left, cost * left
            if t.code == "S" and t.shares < 0:
                h["sold"] -= t.shares
                if t.price:
                    h["proceeds"] -= t.shares * t.price
                    h["priced_sold"] -= t.shares
                    if h["last_sale"] is None or t.date >= h["last_sale"]:
                        h["last_sale"], h["last_sale_price"] = t.date, t.price
            held = t.after if t.after is not None else max(before + t.shares, 0.0)
        h["remaining"] += held
        h["priced"] += min(priced, held)
        h["cost"] += cost * (min(priced, held) / priced if priced else 0)

    out = []
    for h in holders.values():
        priced, cost = h.pop("priced"), h.pop("cost")
        proceeds, priced_sold = h.pop("proceeds"), h.pop("priced_sold")
        h["avg_cost"] = cost / priced if priced else None
        h["cost_coverage"] = priced / h["remaining"] if h["remaining"] else 0.0
        h["avg_sale_price"] = proceeds / priced_sold if priced_sold else None
        h["status"] = ("exited" if h["remaining"] == 0 else "selling" if h["sold"] else "holding")
        out.append(h)
    return sorted(out, key=lambda h: -h["remaining"])
