FROM php:8.2-cli-alpine

# Install ekstensi MySQL PDO dan dependensi dasar
RUN apk add --no-cache \
    curl \
    git \
    unzip \
    libpng-dev \
    oniguruma-dev \
    libxml2-dev \
    mariadb-connector-c-dev \
    && docker-php-ext-install pdo pdo_mysql bcmath

# Install Composer
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

WORKDIR /var/www/html

# Expose artisan serve port
EXPOSE 8000

# Jalankan artisan serve
CMD php artisan serve --host=0.0.0.0 --port=8000
