#!/bin/sh
# The same config.php works in here as outside: socat carries 127.0.0.1:3307 and :4547 to the database container.
for p in 3307 4547; do socat TCP-LISTEN:$p,bind=127.0.0.1,fork,reuseaddr,nodelay TCP:aemc-db:3306,nodelay & done
exec "$@"
