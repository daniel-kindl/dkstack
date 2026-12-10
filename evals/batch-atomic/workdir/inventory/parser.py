from .errors import BatchError

FIELDS = ("op", "sku", "qty")


def parse_rows(text):
    """Split a batch into (row_number, fields) pairs.

    Line 1 is the header. Row numbers are line numbers, so the first data
    row is row 2. Blank lines are skipped.
    """
    lines = text.splitlines()
    if not lines or tuple(part.strip() for part in lines[0].split(",")) != FIELDS:
        raise BatchError(1, "header must be op,sku,qty")
    rows = []
    for number, line in enumerate(lines[1:], start=2):
        if not line.strip():
            continue
        parts = [part.strip() for part in line.split(",")]
        if len(parts) != len(FIELDS):
            raise BatchError(number, "expected 3 fields, got %d" % len(parts))
        rows.append((number, dict(zip(FIELDS, parts))))
    return rows
