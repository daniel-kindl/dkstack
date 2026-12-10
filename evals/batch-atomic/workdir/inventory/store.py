from .errors import StockError


class Store:
    """Stock levels by sku, plus a journal of every row that was applied."""

    def __init__(self, items=None):
        self.items = dict(items or {})
        self.journal = []

    def stock(self, sku):
        return self.items.get(sku, 0)

    def apply_row(self, op, sku, qty):
        current = self.items.get(sku, 0)
        if op == "add":
            new = current + qty
        elif op == "remove":
            if sku not in self.items:
                raise StockError("unknown sku %s" % sku)
            if qty > current:
                raise StockError("not enough %s: have %d, need %d" % (sku, current, qty))
            new = current - qty
        elif op == "set":
            new = qty
        else:
            raise ValueError("unknown op %r" % op)
        self.items[sku] = new
        self.journal.append({"op": op, "sku": sku, "qty": qty})
        return new
