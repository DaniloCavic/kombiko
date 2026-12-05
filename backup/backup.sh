#!/bin/sh
# Kombiko: pg_dump baze → gzip → bucket (private/backups/), čuva se 30 dana.
# Varijable: DATABASE_URL, S3_ENDPOINT, S3_BUCKET, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY,
# opciono S3_REGION (auto), BACKUP_PREFIX (private/backups), BACKUP_KEEP_DAYS (30).
set -eu
set -o pipefail

: "${DATABASE_URL:?DATABASE_URL nije postavljen}"
: "${S3_ENDPOINT:?S3_ENDPOINT nije postavljen}"
: "${S3_BUCKET:?S3_BUCKET nije postavljen}"
: "${S3_ACCESS_KEY_ID:?S3_ACCESS_KEY_ID nije postavljen}"
: "${S3_SECRET_ACCESS_KEY:?S3_SECRET_ACCESS_KEY nije postavljen}"

PREFIX="${BACKUP_PREFIX:-private/backups}"
KEEP_DAYS="${BACKUP_KEEP_DAYS:-30}"
export AWS_ACCESS_KEY_ID="$S3_ACCESS_KEY_ID"
export AWS_SECRET_ACCESS_KEY="$S3_SECRET_ACCESS_KEY"
export AWS_DEFAULT_REGION="${S3_REGION:-auto}"
[ "$AWS_DEFAULT_REGION" = "auto" ] && export AWS_DEFAULT_REGION=us-east-1
S3="aws --endpoint-url $S3_ENDPOINT s3"

STAMP="$(date -u +%Y-%m-%d_%H%M)"
FILE="/tmp/kombiko-$STAMP.sql.gz"

echo "[backup] pg_dump počinje ($STAMP UTC)"
# pg_dump ne prihvata Prisma parametar ?schema=… u adresi baze.
DB_URL="$(echo "$DATABASE_URL" | sed -E 's/[?&]schema=[^&]*//')"
pg_dump --no-owner --no-privileges --format=plain "$DB_URL" | gzip -9 > "$FILE"
SIZE="$(wc -c < "$FILE")"
if [ "$SIZE" -lt 1000 ]; then
  echo "[backup] GREŠKA: dump je premali ($SIZE B)" >&2
  exit 1
fi

$S3 cp "$FILE" "s3://$S3_BUCKET/$PREFIX/kombiko-$STAMP.sql.gz" --only-show-errors
echo "[backup] otpremljeno: $PREFIX/kombiko-$STAMP.sql.gz ($SIZE B)"
rm -f "$FILE"

# Brisanje starijih od KEEP_DAYS dana (po datumu u imenu fajla).
CUTOFF="$(date -u -d "@$(( $(date +%s) - KEEP_DAYS * 86400 ))" +%Y-%m-%d)"
$S3 ls "s3://$S3_BUCKET/$PREFIX/" | awk '{print $4}' | while read -r name; do
  day="$(echo "$name" | sed -n 's/^kombiko-\([0-9-]\{10\}\)_.*/\1/p')"
  older="$(printf '%s\n%s\n' "$day" "$CUTOFF" | sort | head -n 1)"
  if [ -n "$day" ] && [ "$day" != "$CUTOFF" ] && [ "$older" = "$day" ]; then
    $S3 rm "s3://$S3_BUCKET/$PREFIX/$name" --only-show-errors
    echo "[backup] obrisan stari: $name"
  fi
done
echo "[backup] gotovo"
