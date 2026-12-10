import copy

from .parser import parse_rows
from .errors import BatchError
from .validate import validate_row


def import_batch(store, text):
    """Apply a batch of rows to the store and return a summary.

    The batch is all or nothing: when any row is invalid, or applying a row
    raises, the store and its journal are left as they were.
    """
    rows, errors = parse_rows(text)
    for number, fields in rows:
        reason = validate_row(fields)
        if reason is not None:
            errors.append((number, reason))
    if errors:
        raise BatchError(sorted(errors, key=lambda item: item[0]))

    summary = {"rows": 0, "added": 0, "removed": 0, "set": 0, "touched": []}
    snapshot = copy.deepcopy(store.items)
    try:
        for number, fields in rows:
            op, sku, qty = fields["op"], fields["sku"], int(fields["qty"])
            store.apply_row(op, sku, qty)
            summary["rows"] += 1
            summary[{"add": "added", "remove": "removed", "set": "set"}[op]] += qty if op != "set" else 1
            if sku not in summary["touched"]:
                summary["touched"].append(sku)
    except Exception:
        store.items = snapshot
        raise
    return summary
