# Noćni backup baze (Railway cron servis). pg_dump 17 radi i sa Postgres 16 i 17.
FROM postgres:17-alpine
RUN apk add --no-cache aws-cli
COPY backup.sh /backup.sh
RUN chmod +x /backup.sh
ENTRYPOINT ["/backup.sh"]
