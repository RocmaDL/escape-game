# Petit outil d’écriture : python3 mkpage.py <id> < corps.js  → <id>.html (en-tête commun + script).
import sys
HEAD = '''<!doctype html><meta charset="utf-8"><title>{id}</title><link rel="stylesheet" href="kit/kit.css">
<script src="kit/kit.js"></script><script src="kit/cast.js"></script><script src="kit/props.js"></script><script src="kit/scenes.js"></script>
<script>
{body}
</script>
'''
pid = sys.argv[1]
open(f"{pid}.html", "w").write(HEAD.format(id=pid, body=sys.stdin.read().strip()))
