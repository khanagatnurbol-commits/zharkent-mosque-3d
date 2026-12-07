#!/bin/bash
UA="QanagatVideoProject/1.0 (educational history video; contact via repo)"
cd ~/video/assets
get(){ for i in $(seq 1 12); do curl -sL -A "$UA" -o "$2" "$1"; file "$2" | grep -qi image && { echo OK $2; return; }; sleep 60; done; echo FAIL $2; }
get "https://commons.wikimedia.org/wiki/Special:FilePath/Egemen_Archive_Momyshuly_Margulan_(Bauyrjan_cropped).jpg?width=1200" momyshuly_cropped.jpg
sleep 30
get "https://commons.wikimedia.org/wiki/Special:FilePath/Dvuhtomnoe_sobranie_sochinenii_Bauyrzhana_Momyshuly.jpg?width=1200" books.jpg
