import unittest
from tracker.ledger import parse_ownership, positions


def row(code, ad, shares, price, after):
    return f"""<nonDerivativeTransaction><securityTitle><value>Common</value></securityTitle>
<transactionDate><value>2026-01-02</value></transactionDate>
<transactionCoding><transactionCode>{code}</transactionCode></transactionCoding>
<transactionAmounts><transactionShares><value>{shares}</value></transactionShares>
<transactionPricePerShare><value>{price}</value></transactionPricePerShare>
<transactionAcquiredDisposedCode><value>{ad}</value></transactionAcquiredDisposedCode></transactionAmounts>
<postTransactionAmounts><sharesOwnedFollowingTransaction><value>{after}</value></sharesOwnedFollowingTransaction></postTransactionAmounts>
<ownershipNature><directOrIndirectOwnership><value>D</value></directOrIndirectOwnership></ownershipNature>
</nonDerivativeTransaction>"""


def holder(*rows, owners=("Kim",)):
    people = "".join(f"<reportingOwner><reportingOwnerId><rptOwnerName>{o}</rptOwnerName></reportingOwnerId>"
                     "<reportingOwnerRelationship><isDirector>1</isDirector></reportingOwnerRelationship></reportingOwner>"
                     for o in owners)
    xml = f"<ownershipDocument>{people}<nonDerivativeTable>{''.join(rows)}</nonDerivativeTable></ownershipDocument>"
    result = positions(parse_ownership(xml))
    assert len(result) == 1
    return result[0]


class LedgerTest(unittest.TestCase):
    def test_average_cost_survives_partial_sale(self):
        h = holder(row("P", "A", 100, 10, 100), row("P", "A", 100, 20, 200), row("S", "D", 50, 30, 150))
        self.assertAlmostEqual(h["avg_cost"], 15)
        self.assertAlmostEqual(h["cost_coverage"], 1)
        self.assertEqual((h["remaining"], h["sold"], h["avg_sale_price"], h["status"]), (150, 50, 30, "selling"))

    def test_unknown_cost_is_reported_not_guessed(self):
        h = holder(row("S", "D", 100, 30, 900))
        self.assertIsNone(h["avg_cost"])
        h = holder(row("P", "A", 100, 10, 1000))
        self.assertAlmostEqual(h["cost_coverage"], 0.1)

    def test_full_exit(self):
        h = holder(row("P", "A", 100, 10, 100), row("S", "D", 100, 12, 0))
        self.assertEqual((h["status"], h["avg_cost"]), ("exited", None))

    def test_tax_withholding_is_not_a_sale(self):
        h = holder(row("F", "D", 10, 30, 90))
        self.assertEqual((h["sold"], h["status"]), (0, "holding"))

    def test_joint_filers_counted_once(self):
        self.assertEqual(holder(row("P", "A", 5, 10, 5), owners=("Fund B", "Fund A"))["owner"], "Fund A / Fund B")


unittest.main()
