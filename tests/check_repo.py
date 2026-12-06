#!/usr/bin/env python3
"""Small offline checks; not a Bloxd runtime or gameplay test."""
import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
errors = []

for path in sorted(ROOT.rglob('*.json')):
    if any(part in {'node_modules', '.git'} for part in path.parts):
        continue
    try:
        json.loads(path.read_text(encoding='utf-8'))
    except (ValueError, OSError) as exc:
        errors.append(f'{path.relative_to(ROOT)}: {exc}')

manifest = ROOT / 'code-blocks/chapter-1/manifest.json'
try:
    data = json.loads(manifest.read_text(encoding='utf-8'))
    for room in data['rooms']:
        target = ROOT / room['file']
        if not target.is_file():
            errors.append(f"{manifest.relative_to(ROOT)}: missing {room['file']}")
except (ValueError, KeyError, OSError) as exc:
    errors.append(f'{manifest.relative_to(ROOT)}: {exc}')

scripts = []
for directory in ('world-code', 'src', 'code-blocks'):
    scripts.extend((ROOT / directory).rglob('*.js'))
scripts = [p for p in sorted(scripts) if p.name not in {'world_code.template.js', 'registry.js'}]
try:
    for path in scripts:
        result = subprocess.run(['node', '--check', str(path)], capture_output=True, text=True)
        if result.returncode:
            errors.append(f'{path.relative_to(ROOT)}: {result.stderr.strip()}')
except FileNotFoundError:
    errors.append('Node.js is required for JavaScript syntax checks')

if errors:
    print('\n'.join(errors), file=sys.stderr)
    sys.exit(1)
print(f'OK: JSON parsed, room manifest paths exist, {len(scripts)} JavaScript files pass node --check.')
print('Not checked: template and registry code block, gameplay, build reproducibility, or Bloxd runtime.')
