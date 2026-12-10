class BatchError(Exception):
    """A batch was rejected because of rows (or the header) that are not valid.

    errors lists every invalid row as (row_number, reason), in row order.
    """

    def __init__(self, errors):
        self.errors = [(int(row), str(reason)) for row, reason in errors]
        first_row, first_reason = self.errors[0]
        text = "row %d: %s" % (first_row, first_reason)
        if len(self.errors) > 1:
            text += " (and %d more)" % (len(self.errors) - 1)
        super().__init__(text)
        self.row = first_row
        self.reason = first_reason


class StockError(Exception):
    """A row could not be applied because of the stock levels."""
