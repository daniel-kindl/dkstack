import sys

from .errors import BatchError, StockError
from .importer import import_batch
from .report import format_error, format_summary


def run(store, text, out=None):
    """Import one batch. Return 0 when it was imported, 1 when it was rejected."""
    out = out or sys.stdout
    try:
        summary = import_batch(store, text)
    except (BatchError, StockError) as error:
        for line in format_error(error):
            print(line, file=out)
        return 1
    print(format_summary(summary), file=out)
    return 0
