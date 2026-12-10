import io
import os
import sys
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from inventory import BatchError, StockError, Store, import_batch  # noqa: E402
from inventory import cli  # noqa: E402

GOOD = "op,sku,qty\nadd,AB-100,5\nadd,CD-200,3\nremove,AB-100,2\nset,EF-300,9\n"


class ImportTest(unittest.TestCase):
    def test_valid_batch_is_applied_in_order(self):
        store = Store()
        summary = import_batch(store, GOOD)
        self.assertEqual(store.items, {"AB-100": 3, "CD-200": 3, "EF-300": 9})
        self.assertEqual(
            summary,
            {"rows": 4, "added": 8, "removed": 2, "set": 1, "touched": ["AB-100", "CD-200", "EF-300"]},
        )

    def test_journal_has_one_entry_per_row(self):
        store = Store()
        import_batch(store, GOOD)
        self.assertEqual(
            [entry["op"] for entry in store.journal], ["add", "add", "remove", "set"]
        )
        self.assertEqual(store.journal[2], {"op": "remove", "sku": "AB-100", "qty": 2})

    def test_blank_lines_are_skipped(self):
        store = Store()
        summary = import_batch(store, "op,sku,qty\n\nadd,AB-100,1\n\n")
        self.assertEqual(summary["rows"], 1)

    def test_invalid_row_is_rejected(self):
        with self.assertRaises(BatchError) as caught:
            import_batch(Store(), "op,sku,qty\nadd,AB-100,5\nadd,bad,1\n")
        self.assertEqual(caught.exception.row, 3)
        self.assertIn("bad sku", caught.exception.reason)

    def test_wrong_field_count_is_rejected(self):
        with self.assertRaises(BatchError) as caught:
            import_batch(Store(), "op,sku,qty\nadd,AB-100\n")
        self.assertEqual(caught.exception.row, 2)

    def test_bad_header_is_rejected(self):
        with self.assertRaises(BatchError) as caught:
            import_batch(Store(), "sku,qty\nAB-100,1\n")
        self.assertEqual(caught.exception.row, 1)

    def test_remove_more_than_stock_fails(self):
        store = Store({"AB-100": 1})
        with self.assertRaises(StockError):
            import_batch(store, "op,sku,qty\nremove,AB-100,2\n")


class CliTest(unittest.TestCase):
    def test_success_prints_summary(self):
        out = io.StringIO()
        self.assertEqual(cli.run(Store(), GOOD, out), 0)
        self.assertEqual(out.getvalue(), "4 rows: +8 -2, 1 set, 3 skus\n")

    def test_rejected_batch_prints_the_row(self):
        out = io.StringIO()
        code = cli.run(Store(), "op,sku,qty\nadd,AB-100,x\n", out)
        self.assertEqual(code, 1)
        self.assertEqual(out.getvalue(), "row 2: qty is not a whole number\n")


if __name__ == "__main__":
    unittest.main()
