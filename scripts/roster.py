"""Refresh only the factual roster and ordered formation IDs from public ROCMeta pages.
Run with Python 3 + beautifulsoup4. Pass a directory of saved HTML for repeatable builds.
"""
import json, sys
from datetime import datetime, timezone
from pathlib import Path
from urllib.request import urlopen
from bs4 import BeautifulSoup

def get(page):
    if len(sys.argv)>1:
        raw = (Path(sys.argv[1]) / (page + '.html')).read_bytes()
    else:
        with urlopen('https://rocmeta.com/' + page, timeout=30) as response:
            raw = response.read()
    return BeautifulSoup(raw, 'html.parser')

troops = ['cavalry','archer','footmen']
heroes = []
for card in get('heroes').select('.hero-index-card'):
    hero = dict(id=card['data-id'],name=card.h3.get_text(strip=True),
                troops=card['data-types'].split(','),season=card.select_one('.hx-marks b').get_text(strip=True),
                premium=card['data-cost']=='paid')
    assert set(hero['troops']) <= set(troops)
    heroes.append(hero)
index={hero['id']:hero for hero in heroes}
assert len(index)==len(heroes)>=134
lineups={}
for troop in troops:
    tiers = {'Current meta':[], 'Mid progression':[], 'Starter':[]}
    for row in get(troop+'-combos').select('li.cli[data-h]'):
        ids = row['data-h'].split()
        assert len(ids)==len(set(ids))==3 and all(troop in index[h]['troops'] for h in ids)
        tiers[row['data-tier']].append(ids)
    assert all(len(rows)>=10 for rows in tiers.values())
    lineups[troop]=list(tiers.values())
out = Path(__file__).resolve().parents[1]/'public'/'roster.json'
snapshot = dict(asOf=datetime.now(timezone.utc).date().isoformat(),heroes=heroes,lineups=lineups)
out.write_text(json.dumps(snapshot,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf8')
print('Heroes:',len(heroes),'Lineups:',sum(len(rows) for tiers in lineups.values() for rows in tiers))
