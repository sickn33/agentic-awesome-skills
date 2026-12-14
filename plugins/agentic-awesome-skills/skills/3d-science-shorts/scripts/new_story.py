"""Make an editable working copy outside the installed skill."""
import argparse
from pathlib import Path
from common import EXAMPLE, SKILL, read, write

p = argparse.ArgumentParser(description=__doc__)
p.add_argument('directory')
p.add_argument('--title')
p.add_argument('--example', choices=('turtle', 'harbour'), default=EXAMPLE.name,
               help='Starting story (default: turtle)')
args = p.parse_args()
out = Path(args.directory).resolve()
if out.is_relative_to(SKILL):
    raise SystemExit('Choose a working folder outside the skill')
out.mkdir(parents=True, exist_ok=True)
if any(out.iterdir()):
    raise SystemExit('Choose a new or empty folder')
example = SKILL / 'examples' / args.example
story = read(example / 'story.json')
if args.title:
    story['title'] = args.title
    (out / 'sources.md').write_text('# ' + args.title + '\n\n| Claim | First source | Second source | Limits |\n| --- | --- | --- | --- |\n', encoding='utf-8')
    print('Replace the sample shots after checking the facts. Use story.json as the script.')
else:
    for name in ('sources.md', 'script.txt'):
        (out / name).write_bytes((example / name).read_bytes())
write(out / 'story.json', story)
print(out)
