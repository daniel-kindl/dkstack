def parse_line(line):
    """Split one line of comma separated text into a list of fields."""
    line = line.rstrip("\r\n")
    return [field.strip() for field in line.split(",")]
