#!/bin/sh
set -eu
test -s app/assets/images.js || { echo "Generate images.js first - see README.md"; exit 1; }
java -jar "$APKTOOL" b -f app -o unsigned.apk
python3 align.py
java -jar "$SIGNER" sign --ks "$KEY" --ks-pass "file:$PASSFILE" --out SidBlackOS-VM-3.0.apk aligned.apk
java -jar "$SIGNER" verify --verbose SidBlackOS-VM-3.0.apk
python3 verify.py
