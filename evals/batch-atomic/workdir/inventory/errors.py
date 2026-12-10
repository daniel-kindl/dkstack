class BatchError(Exception):
    """A batch was rejected because of a row (or the header) that is not valid."""

    def __init__(self, row, reason):
        super().__init__("row %d: %s" % (row, reason))
        self.row = row
        self.reason = reason


class StockError(Exception):
    """A row could not be applied because of the stock levels."""
