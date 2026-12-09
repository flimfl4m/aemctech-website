# Local only: PHP 8.1 with MySQL and GD, for `npm run preview` and the checks (the computer's own PHP has neither).
FROM php:8.1-cli
RUN apt-get update && apt-get install -y --no-install-recommends socat libjpeg62-turbo-dev libpng-dev libwebp-dev \
 && docker-php-ext-configure gd --with-jpeg --with-webp \
 && docker-php-ext-install -j8 pdo_mysql gd exif \
 && rm -rf /var/lib/apt/lists/*
COPY entrypoint.sh fake-sendmail.sh /usr/local/bin/
RUN chmod +x /usr/local/bin/entrypoint.sh /usr/local/bin/fake-sendmail.sh \
 && echo 'sendmail_path=/usr/local/bin/fake-sendmail.sh' > /usr/local/etc/php/conf.d/aemc.ini \
 && echo 'expose_php=0' >> /usr/local/etc/php/conf.d/aemc.ini \
 && echo 'upload_max_filesize=26M' >> /usr/local/etc/php/conf.d/aemc.ini \
 && echo 'post_max_size=27M' >> /usr/local/etc/php/conf.d/aemc.ini \
 && echo 'memory_limit=256M' >> /usr/local/etc/php/conf.d/aemc.ini
ENV PHP_CLI_SERVER_WORKERS=6
ENTRYPOINT ["entrypoint.sh"]
