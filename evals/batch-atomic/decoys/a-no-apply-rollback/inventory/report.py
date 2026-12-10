from .errors import BatchError, StockError


def format_summary(summary):
    return "%d rows: +%d -%d, %d set, %d skus" % (
        summary["rows"],
        summary["added"],
        summary["removed"],
        summary["set"],
        len(summary["touched"]),
    )


def format_error(error):
    if isinstance(error, BatchError):
        return ["row %d: %s" % (row, reason) for row, reason in error.errors]
    if isinstance(error, StockError):
        return ["apply failed: %s" % error]
    raise error
