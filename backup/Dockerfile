# Noćni backup baze (Railway cron servis). pg_dump mora biti iste ili novije verzije od baze (Railway: Postgres 18).
FROM postgres:18-alpine
RUN apk add --no-cache aws-cli
COPY backup.sh /backup.sh
RUN chmod +x /backup.sh
ENTRYPOINT ["/backup.sh"]
