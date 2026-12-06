#!/usr/bin/env bash
# Сабақ файлдарын lessons/ ішінен public/ ішіне көшіреді (жариялау алдында).
set -e
cd "$(dirname "$0")"
rm -rf public && mkdir -p public
cp ../lessons/index.html ../lessons/ru.js public/
cp -r ../lessons/audio ../lessons/video ../lessons/zips public/
