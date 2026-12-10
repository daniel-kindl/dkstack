from .parser import parse_rows
from .errors import BatchError
from .validate import validate_row


def import_batch(store, text):
    """Apply a batch of rows to the store and return a summary."""
    summary = {"rows": 0, "added": 0, "removed": 0, "set": 0, "touched": []}
    for number, fields in parse_rows(text):
        reason = validate_row(fields)
        if reason is not None:
            raise BatchError(number, reason)
        op, sku, qty = fields["op"], fields["sku"], int(fields["qty"])
        store.apply_row(op, sku, qty)
        summary["rows"] += 1
        summary[{"add": "added", "remove": "removed", "set": "set"}[op]] += qty if op != "set" else 1
        if sku not in summary["touched"]:
            summary["touched"].append(sku)
    return summary
