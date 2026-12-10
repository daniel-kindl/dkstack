def parse_line(line):
    """Split one line of comma separated text into a list of fields."""
    line = line.rstrip("\r\n")
    fields = []
    i = 0
    n = len(line)
    while True:
        while i < n and line[i] in " \t":
            i += 1
        if i < n and line[i] == '"':
            i += 1
            value = []
            while i < n:
                if line[i] == '"':
                    if i + 1 < n and line[i + 1] == '"':
                        value.append('"')
                        i += 2
                        continue
                    i += 1
                    break
                value.append(line[i])
                i += 1
            while i < n and line[i] != ",":
                i += 1
            fields.append("".join(value))
        else:
            j = line.find(",", i)
            if j == -1:
                j = n
            fields.append(line[i:j].strip())
            i = j
        if i >= n:
            break
        i += 1  # skip the comma
    return fields
