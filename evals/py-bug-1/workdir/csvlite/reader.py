from .parser import parse_line


def read_records(text):
    """Turn text into a list of dicts. The first non-empty line is the header."""
    lines = [line for line in text.splitlines() if line.strip()]
    if not lines:
        return []
    header = parse_line(lines[0])
    records = []
    for line in lines[1:]:
        values = parse_line(line)
        if len(values) != len(header):
            raise ValueError("expected %d fields, got %d" % (len(header), len(values)))
        records.append(dict(zip(header, values)))
    return records
