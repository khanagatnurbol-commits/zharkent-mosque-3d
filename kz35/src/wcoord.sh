#!/bin/bash
# usage: wcoord.sh lang "Title1|Title2"
curl -sG -m 30 -A "kz35-video/1.0 (educational video; contact via github)" "https://$1.wikipedia.org/w/api.php" --data-urlencode action=query --data-urlencode prop=coordinates --data-urlencode format=json --data-urlencode redirects=1 --data-urlencode "titles=$2" | python3 -c "
import sys,json
d=json.load(sys.stdin)
for p in d['query']['pages'].values():
  c=p.get('coordinates',[{}])[0]; print(p.get('title'),'|',c.get('lat'),c.get('lon'))"
