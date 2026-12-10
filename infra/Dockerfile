FROM composer:2 AS security-deps
WORKDIR /security
COPY infra/php-deps/composer.json infra/php-deps/composer.lock ./
RUN composer install --no-dev --no-scripts --no-plugins --no-interaction --prefer-dist

FROM node:22-bookworm-slim AS workspace-build
WORKDIR /build
COPY workspace-ui/package.json workspace-ui/package-lock.json ./workspace-ui/
RUN cd workspace-ui && npm ci --no-audit --no-fund
COPY site/ ./site/
RUN npm --prefix workspace-ui run build

FROM php:8.5-apache
ARG EA_VERSION=1.6.1
RUN apt-get update && apt-get install -y --no-install-recommends curl unzip libcurl4-openssl-dev libpng-dev libjpeg-dev libfreetype6-dev libicu-dev libonig-dev libxml2-dev libzip-dev \
    && docker-php-ext-configure gd --with-freetype --with-jpeg \
    && docker-php-ext-install -j"$(nproc)" curl gd intl mbstring mysqli pdo_mysql simplexml zip \
    && rm -rf /var/lib/apt/lists/*
RUN curl --fail --location --retry 3 "https://github.com/alextselegidis/easyappointments/releases/download/${EA_VERSION}/easyappointments-${EA_VERSION}.zip" -o /tmp/ea.zip \
    && mkdir /tmp/ea && unzip -q /tmp/ea.zip -d /tmp/ea \
    && root="$(find /tmp/ea -name config-sample.php -type f -print -quit)" \
    && test -n "$root" && cp -a "$(dirname "$root")/." /var/www/html/ \
    && test -f /var/www/html/index.php && test -f /var/www/html/vendor/autoload.php \
    && test -f /var/www/html/LICENSE \
    && rm -rf /tmp/ea /tmp/ea.zip \
    && chown -R www-data:www-data /var/www/html/storage
COPY --from=security-deps /security/vendor /tmp/security-vendor
COPY --from=security-deps /usr/bin/composer /tmp/composer
COPY infra/patch-vendor.php /tmp/patch-vendor.php
RUN cp -a /tmp/security-vendor/phpmailer/. /var/www/html/vendor/phpmailer/ \
    && cp -a /tmp/security-vendor/phpseclib/. /var/www/html/vendor/phpseclib/ \
    && php /tmp/patch-vendor.php \
    && cd /var/www/html && php /tmp/composer dump-autoload --no-dev --no-scripts --no-plugins --optimize \
    && rm -rf /tmp/security-vendor /tmp/patch-vendor.php
COPY infra/config.php /var/www/html/config.php
COPY infra/apache.conf /etc/apache2/conf-available/beauty.conf
COPY site/ /var/www/html/studio/
COPY --from=workspace-build /build/workspace-ui/dist/workspace.bundle.js /var/www/html/studio/workspace/workspace.bundle.js
COPY infra/localize-runtime.php /tmp/localize-runtime.php
RUN php /tmp/localize-runtime.php && rm /tmp/localize-runtime.php
RUN a2enmod rewrite headers proxy proxy_http && a2enconf beauty

ARG BEAUTY_REVISION=local
LABEL org.opencontainers.image.revision=$BEAUTY_REVISION
