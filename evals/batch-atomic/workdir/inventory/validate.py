import re

OPS = ("add", "remove", "set")
SKU = re.compile(r"^[A-Z]{2,4}-\d{3,6}$")


def validate_row(fields):
    """Return the reason a row is not valid, or None when it is valid."""
    if fields["op"] not in OPS:
        return "unknown op %r" % fields["op"]
    if not SKU.match(fields["sku"]):
        return "bad sku %r" % fields["sku"]
    try:
        qty = int(fields["qty"])
    except ValueError:
        return "qty is not a whole number"
    if fields["op"] == "set":
        if qty < 0:
            return "qty must not be negative"
    elif qty <= 0:
        return "qty must be positive"
    return None
