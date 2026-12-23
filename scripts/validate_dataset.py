import json
from pathlib import Path
root=Path(__file__).resolve().parents[1]
files=sorted((root/'data').rglob('*.jsonl'))
seen=set(); total=0
for p in files:
    n=0
    for i,line in enumerate(p.read_text(encoding='utf-8').splitlines(),1):
        if not line.strip(): continue
        row=json.loads(line); n+=1; total+=1
        if row.get('id') in seen: raise SystemExit(f'duplicate id: {row.get("id")}')
        seen.add(row.get('id'))
        if p.parent.name=='09_memory': required={'id','lang','user','expected_memories','expected_action','reason','privacy_check'}
        else: required={'id','category','lang','situation','user','reply','response_intent','emotion_signals','follow_up','avoid'}
        missing=required-set(row)
        if missing: raise SystemExit(f'{p}:{i} missing {sorted(missing)}')
    print(f'{p.relative_to(root)}: {n} records')
print(f'VALID: {total} records across {len(files)} files')
