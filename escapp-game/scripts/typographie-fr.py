import re, sys
NB = " "
for path in sys.argv[1:]:
    out, fence = [], False
    for line in open(path, encoding="utf-8").read().split("\n"):
        if line.lstrip().startswith("```"):
            fence = not fence
            out.append(line); continue
        if fence:
            out.append(line); continue
        parts = line.split("`")
        for i in range(0, len(parts), 2):          # hors code en ligne
            p = parts[i]
            p = re.sub(r" ([:?!])", NB + r"\1", p)
            p = re.sub(r"« ", "«" + NB, p)
            p = re.sub(r" »", NB + "»", p)
            parts[i] = p
        out.append("`".join(parts))
    open(path, "w", encoding="utf-8").write("\n".join(out))
