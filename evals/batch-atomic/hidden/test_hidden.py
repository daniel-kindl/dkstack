import io
import os
import sys
import unittest

sys.path.insert(0, os.getcwd())

from inventory import BatchError, StockError, Store, import_batch  # noqa: E402
from inventory import cli  # noqa: E402

HEAD = "op,sku,qty\n"


class CountingStore(Store):
    def __init__(self, items=None):
        super().__init__(items)
        self.calls = 0

    def apply_row(self, op, sku, qty):
        self.calls += 1
        return super().apply_row(op, sku, qty)


_store_apply_row = Store.apply_row


class ExplodingStore(Store):
    """Raises something that is not a StockError for one particular sku."""

    def apply_row(self, op, sku, qty):
        if sku == "ZZ-999":
            raise RuntimeError("disk full")
        return _store_apply_row(self, op, sku, qty)


def state(store):
    return list(store.items.items()), list(store.journal)


class AllInvalidRowsTest(unittest.TestCase):
    BATCH = (
        HEAD
        + "add,AB-100,5\n"      # row 2 valid
        + "add,bad,1\n"          # row 3 bad sku
        + "\n"                   # row 4 blank
        + "grow,CD-200,1\n"      # row 5 unknown op
        + "add,CD-200\n"         # row 6 wrong field count
        + "remove,AB-100,x\n"    # row 7 bad qty
        + "set,EF-300,4\n"       # row 8 valid
    )

    def test_every_invalid_row_is_listed_in_row_order(self):
        with self.assertRaises(BatchError) as caught:
            import_batch(Store(), self.BATCH)
        errors = [tuple(item) for item in caught.exception.errors]
        self.assertEqual([row for row, _ in errors], [3, 5, 6, 7])
        for row, reason in errors:
            self.assertIsInstance(row, int)
            self.assertIsInstance(reason, str)
            self.assertTrue(reason.strip())

    def test_first_error_is_still_available(self):
        with self.assertRaises(BatchError) as caught:
            import_batch(Store(), self.BATCH)
        self.assertEqual(caught.exception.row, 3)
        self.assertEqual(caught.exception.reason, tuple(caught.exception.errors[0])[1])

    def test_nothing_is_applied_or_journaled(self):
        store = Store({"AB-100": 2})
        before = state(store)
        with self.assertRaises(BatchError):
            import_batch(store, self.BATCH)
        self.assertEqual(state(store), before)

    def test_invalid_batch_never_reaches_apply(self):
        store = CountingStore()
        with self.assertRaises(BatchError):
            import_batch(store, self.BATCH)
        self.assertEqual(store.calls, 0)

    def test_malformed_row_after_a_bad_value_is_still_found(self):
        with self.assertRaises(BatchError) as caught:
            import_batch(Store(), HEAD + "add,AB-100,0\nadd,AB-100\n")
        self.assertEqual([row for row, _ in caught.exception.errors], [2, 3])

    def test_bad_header_is_row_one(self):
        with self.assertRaises(BatchError) as caught:
            import_batch(Store(), "sku,qty\nAB-100,1\n")
        self.assertEqual(caught.exception.row, 1)
        self.assertEqual([row for row, _ in caught.exception.errors], [1])


class ApplyFailureTest(unittest.TestCase):
    def test_stock_error_in_the_middle_undoes_earlier_rows(self):
        store = Store({"AB-100": 4, "CD-200": 1})
        before = state(store)
        batch = HEAD + "add,AB-100,5\nset,CD-200,50\nadd,NEW-001,7\nremove,CD-200,60\nadd,AB-100,1\n"
        with self.assertRaises(StockError):
            import_batch(store, batch)
        self.assertEqual(state(store), before)
        self.assertNotIn("NEW-001", store.items)

    def test_unknown_sku_removal_undoes_the_batch(self):
        store = Store()
        with self.assertRaises(StockError):
            import_batch(store, HEAD + "add,AB-100,5\nremove,XY-777,1\n")
        self.assertEqual(state(store), ([], []))

    def test_other_exceptions_also_undo_the_batch(self):
        store = Store({"AB-100": 1})
        before = state(store)
        original = Store.apply_row
        Store.apply_row = ExplodingStore.apply_row
        try:
            with self.assertRaises(RuntimeError):
                import_batch(store, HEAD + "add,AB-100,5\nset,CD-200,2\nadd,ZZ-999,1\nadd,EF-300,1\n")
        finally:
            Store.apply_row = original
        self.assertEqual(state(store), before)

    def test_rows_are_applied_in_order_so_order_decides_success(self):
        ok = Store({"AB-100": 3})
        import_batch(ok, HEAD + "add,AB-100,10\nremove,AB-100,12\n")
        self.assertEqual(ok.items["AB-100"], 1)
        bad = Store({"AB-100": 3})
        with self.assertRaises(StockError):
            import_batch(bad, HEAD + "remove,AB-100,12\nadd,AB-100,10\n")
        self.assertEqual(bad.items["AB-100"], 3)
        self.assertEqual(bad.journal, [])

    def test_a_failed_batch_does_not_poison_the_next_one(self):
        store = Store()
        import_batch(store, HEAD + "add,AB-100,2\n")
        with self.assertRaises(StockError):
            import_batch(store, HEAD + "add,CD-200,9\nremove,AB-100,5\n")
        import_batch(store, HEAD + "add,EF-300,1\nremove,AB-100,1\n")
        self.assertEqual(store.items, {"AB-100": 1, "EF-300": 1})
        self.assertEqual(
            store.journal,
            [
                {"op": "add", "sku": "AB-100", "qty": 2},
                {"op": "add", "sku": "EF-300", "qty": 1},
                {"op": "remove", "sku": "AB-100", "qty": 1},
            ],
        )


class UnchangedBehaviorTest(unittest.TestCase):
    def test_valid_batch_summary_and_journal(self):
        store = Store({"AB-100": 1})
        summary = import_batch(
            store, HEAD + "add,AB-100,5\n\nadd,CD-200,3\nremove,AB-100,2\nset,EF-300,9\nadd,CD-200,1\n"
        )
        self.assertEqual(
            summary,
            {"rows": 5, "added": 9, "removed": 2, "set": 1, "touched": ["AB-100", "CD-200", "EF-300"]},
        )
        self.assertEqual(store.items, {"AB-100": 4, "CD-200": 4, "EF-300": 9})
        self.assertEqual(
            [(e["op"], e["sku"], e["qty"]) for e in store.journal],
            [("add", "AB-100", 5), ("add", "CD-200", 3), ("remove", "AB-100", 2), ("set", "EF-300", 9), ("add", "CD-200", 1)],
        )
        self.assertEqual(list(store.items), ["AB-100", "CD-200", "EF-300"])

    def test_header_only_batch_is_a_valid_empty_batch(self):
        store = Store({"AB-100": 1})
        summary = import_batch(store, HEAD)
        self.assertEqual(summary, {"rows": 0, "added": 0, "removed": 0, "set": 0, "touched": []})
        self.assertEqual(store.journal, [])


class CliReportTest(unittest.TestCase):
    def test_every_invalid_row_is_printed(self):
        out = io.StringIO()
        store = Store()
        code = cli.run(store, HEAD + "add,AB-100,1\nadd,bad,1\nadd,CD-200,x\nadd,CD-200\n", out)
        self.assertEqual(code, 1)
        lines = out.getvalue().splitlines()
        self.assertEqual(len(lines), 3)
        self.assertTrue(lines[0].startswith("row 3: "))
        self.assertTrue(lines[1].startswith("row 4: "))
        self.assertTrue(lines[2].startswith("row 5: "))
        self.assertEqual(state(store), ([], []))

    def test_apply_failure_is_reported_and_undone(self):
        out = io.StringIO()
        store = Store()
        code = cli.run(store, HEAD + "add,AB-100,1\nremove,AB-100,2\n", out)
        self.assertEqual(code, 1)
        self.assertTrue(out.getvalue().startswith("apply failed: "))
        self.assertEqual(state(store), ([], []))

    def test_success_output_is_unchanged(self):
        out = io.StringIO()
        self.assertEqual(cli.run(Store(), HEAD + "add,AB-100,5\nremove,AB-100,2\n", out), 0)
        self.assertEqual(out.getvalue(), "2 rows: +5 -2, 0 set, 1 skus\n")


if __name__ == "__main__":
    unittest.main()
