import unittest
from tracker.revenue import growth, quarters


class RevenueTest(unittest.TestCase):
    def test_fourth_quarter_and_growth(self):
        f = lambda s, e, v: dict(start=s, end=e, val=v, filed="2026-01-01")
        facts = {"Revenues": {"units": {"USD": [
            f("2024-10-01", "2024-12-31", 20), f("2025-07-01", "2025-09-30", 32),
            f("2025-01-01", "2025-09-30", 90), f("2025-01-01", "2025-12-31", 130)]}}}
        q = quarters(facts)
        self.assertEqual(q["2025-12-31"], 40)
        last = growth(q)[-1]
        self.assertAlmostEqual(last["qoq"], 0.25)
        self.assertAlmostEqual(last["yoy"], 1.0)


unittest.main()
