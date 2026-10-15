# Развёртывание на Contabo / Ubuntu

Подготовлено 15 октября 2026. Конфигурация для этого репозитория: Next.js static export + headless WordPress. На вашем VPS пока не запускалась. Замените `example.com`, `cms.example.com`, `SERVER_IP` своими значениями. Команды ниже выполняются на Ubuntu, кроме явно отмеченного переноса локальной CMS.

Локально проверены: production-сборка с TypeScript, пять публичных страниц и noindex двух preview-маршрутов, синтаксис Bash, Docker Compose и Caddy (`adapt --validate`). TLS на реальном домене, импорт БД, backup/restore и работа VPS требуют проверки после развёртывания.

## Архитектура

- `https://example.com`: Caddy отдаёт готовый `out/` из `/srv/sviat/current`. Node.js нужен только для сборки; `next start` и PM2 не нужны.
- `https://cms.example.com`: Caddy → WordPress в Docker на **127.0.0.1:8088** → MariaDB без опубликованного порта.
- `/preview/` и `/preview/home/`: реальные компоненты сайта принимают текущие правки только от настроенного CMS origin. Это редакторский предпросмотр, не общедоступная ссылка на черновик.
- Кнопка Publish в WordPress сохраняет контент. После включения сервиса ниже сервер автоматически замечает изменение публичного REST-контента и запускает `deploy/publish.sh`. Публичный webhook не нужен.

## 1. ОС, DNS, доступ

Используйте Ubuntu 24.04 LTS как консервативную базу. Практический старт: 2–4 vCPU и 4 GB RAM; сборка может потребовать больше памяти. Это ориентир, не гарантия времени сборки. На слабом VPS можно собирать на CI и переносить готовый `out/`.

В DNS создайте A-записи основного домена и `cms` на IPv4 сервера. AAAA добавляйте только при работающем IPv6. Не оставляйте старые AAAA. Для первоначального HTTPS используйте прямой DNS без дополнительного прокси.

Создайте пользователя `deploy` с SSH-ключом и sudo, проверьте вход во второй SSH-сессии. Только затем отключайте парольный вход и root login. Не закрывайте текущую сессию до проверки. Установите обновления:

```bash
sudo apt update
sudo apt upgrade -y
sudo apt install -y git curl ca-certificates gnupg rsync ufw unattended-upgrades
sudo ufw allow OpenSSH
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
```

Если SSH использует другой порт, разрешите его перед `ufw enable`. В сетевом firewall Contabo оставьте те же необходимые порты. Не открывайте 8088, 3306, 3090. Docker может обходить UFW для опубликованных портов, поэтому loopback binding в Compose обязателен.

## 2. Docker, Caddy, Node

Установите Docker Engine и Compose plugin по [официальной инструкции Ubuntu](https://docs.docker.com/engine/install/ubuntu/). Не ставьте одновременно конфликтующие пакеты `docker.io` и Docker CE. Проверьте `sudo docker compose version`.

Установите Caddy из [официального репозитория](https://caddyserver.com/docs/install#debian-ubuntu-raspbian). Сервис должен запускаться через systemd. Caddy получает и обновляет сертификаты автоматически при работающем DNS и доступных 80/443.

Для сборки установите поддерживаемый Node.js 24 LTS из [официального дистрибутива](https://nodejs.org/en/download), проверьте контрольную сумму загрузки и `node --version`, `npm --version`. Не используйте старый Node из случайного PPA. Сборку запускайте обычным пользователем, не root.

```bash
sudo install -d -o deploy -g deploy /srv/sviat /srv/sviat/releases /opt/sviat
git clone https://github.com/SvyatKlimenko/portfolio-v2.git /opt/sviat/repo
cd /opt/sviat/repo
cp deploy/.env.example deploy/.env
chmod 600 deploy/.env
openssl rand -hex 32
openssl rand -hex 32
```

В `deploy/.env` укажите CMS_DOMAIN и два разных сгенерированных пароля. Файл игнорируется Git. Пароли администратора WordPress не храните в репозитории. Docker-доступ эквивалентен root: команды управления контейнерами ниже идут через sudo.

```bash
sudo docker compose --env-file deploy/.env -f deploy/compose.yaml config --quiet
sudo docker compose --env-file deploy/.env -f deploy/compose.yaml up -d
```

Образы используют поддерживаемые ветки, а не неизменяемые digest. После проверки установленных версий сохраните их digest в эксплуатационных записях; обновления сначала проверяйте на копии. WordPress volume сохраняет установленное ядро: одно `docker compose pull` не гарантирует обновления самого WordPress.

## 3. HTTPS и WordPress

В `deploy/Caddyfile` замените оба домена, включая CMS в `frame-ancestors`. Скопируйте конфигурацию:

```bash
sudo cp deploy/Caddyfile /etc/caddy/Caddyfile
sudo caddy validate --config /etc/caddy/Caddyfile
sudo systemctl reload caddy
```

До первой публикации главный домен может отдавать 404, CMS уже доступна. Откройте `https://cms.example.com`, завершите установку с уникальным администратором и сильным паролем, активируйте **Sviat Portfolio**. Включите 2FA для администраторов через поддерживаемый плагин; редактору выдайте минимальные права. Оставьте только используемые плагины и тему, настройте SMTP и проверьте восстановление пароля.

Настройки → Постоянные ссылки → Название записи → Сохранить. Portfolio → Website connection: `https://example.com`. Pages → Home: главная. Portfolio: кейсы. Проверьте опубликованные endpoints:

```bash
curl --fail https://cms.example.com/wp-json/sviat/v1/home
curl --fail https://cms.example.com/wp-json/sviat/v1/projects
```

Свежеустановленная CMS не содержит ваших четырёх кейсов. Для переноса текущих правок импортируйте существующую БД и media, а не запускайте demo seed: он не является миграцией. Сохраните текущие настройки перед импортом.

### Перенос локальной CMS

На локальной машине из корня проекта сделайте дамп текущей demo DB и архив WordPress volume (Git Bash позволяет безопасно перенаправить бинарный вывод):

```bash
docker compose -p sviat-portfolio-demo -f .sites-runtime/cms/compose.yaml exec -T db sh -c 'MYSQL_PWD="$MARIADB_PASSWORD" mariadb-dump -u "$MARIADB_USER" --single-transaction "$MARIADB_DATABASE"' > local-database.sql
docker compose -p sviat-portfolio-demo -f .sites-runtime/cms/compose.yaml exec -T wordpress tar -C /var/www/html/wp-content -czf - uploads > local-uploads.tar.gz
```

Передайте файлы по SCP в закрытую папку сервера, не в web root. На новом пустом сервере импортируйте SQL командой из раздела восстановления, распакуйте uploads в `/var/www/html/wp-content` контейнера WordPress. Затем через WP-CLI выполните **сначала `--dry-run`**, затем реальный `wp search-replace 'http://127.0.0.1:8088' 'https://cms.example.com' --all-tables-with-prefix --skip-columns=guid`. Используйте WP-CLI в контейнере с теми же DB environment и WordPress volume; [официальная установка](https://make.wordpress.org/cli/handbook/guides/installing/). Не заменяйте URL обычным SQL REPLACE: это повреждает сериализованные метаданные.

Проверьте Home, PDF, social images, все кейсы, Website connection и смените перенесённый demo admin password. Удалите ненужные demo/test accounts. Встроенные WP_HOME/WP_SITEURL в Compose имеют приоритет над БД, но не исправляют URL вложений. Не публикуйте сборку с localhost-ссылками на media.

## 4. Сборка и публикация

Создайте `/opt/sviat/repo/.env.production.local` (без пробелов вокруг `=`):

```dotenv
NEXT_PUBLIC_SITE_URL=https://example.com
WORDPRESS_URL=https://cms.example.com
NEXT_PUBLIC_WORDPRESS_ORIGIN=https://cms.example.com
```

```bash
chmod 600 .env.production.local
bash deploy/publish.sh
```

Скрипт устанавливает locked dependencies, собирает сайт, проверяет canonical/JSON-LD/sitemap/noindex и только после успеха атомарно переключает симлинк. Недоступная CMS прерывает сборку, существующий сайт остаётся. Секреты в `NEXT_PUBLIC_*` запрещены. Google Fonts скачиваются при сборке; посетители получают шрифты с вашего домена.

После включения автоматизации ниже контент публикуется автоматически. Ручная команда остаётся доступной. После обновления кода сначала `git pull --ff-only`, затем сборка: автоматизация не делает git pull. При обновлении plugin PHP проверьте CMS и preview до публикации. Сайт сохраняет старые hashed assets для уже открытых вкладок; периодически планируйте очистку старых релизов/ассетов после резервного копирования.

### Автоматическая публикация после WordPress

После успешного ручного первого релиза установите systemd units:

```bash
sudo apt install -y python3
sudo cp deploy/sviat-publisher.service deploy/sviat-publisher.timer /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now sviat-publisher.timer
systemctl list-timers sviat-publisher.timer
journalctl -u sviat-publisher.service -n 80 --no-pager
```

Пути рассчитаны на `/opt/sviat/repo`, пользователя `deploy` и system-wide Node/npm в `/usr/local/bin` или `/usr/bin`. Если Node установлен через nvm, укажите его реальный каталог в `Environment=PATH` unit-файла: systemd не читает интерактивный shell profile. Проверьте `sudo -u deploy /usr/bin/env PATH=/usr/local/bin:/usr/bin:/bin node --version` до включения.

Раз в 30 секунд после окончания предыдущего запуска проверяются `/sviat/v1/home` и `/sviat/v1/projects`. Два последовательных одинаковых снимка с интервалом не менее 25 секунд запускают одну сборку. Обычная задержка — 30–60 секунд плюс сборка; постоянные правки откладывают её до стабилизации контента. Первый запуск также выполнит сборку для начального снимка.

Изменения опубликованного Home, кейсов, порядка, ссылок и снятие кейсов с публикации входят в сравнение. Черновики и autosave не входят в публичный API. Для даты публикации по расписанию нужен работающий WordPress cron. Замена байтов файла по неизменному URL не видна в JSON: загружайте новую media attachment или запускайте ручную сборку. CDN не должен кешировать эти CMS endpoints устаревшим ответом.

При ошибке сборки текущий симлинк не меняется; попытки повторяются с паузой от 60 секунд до 15 минут. Ошибка API сохраняет последнее состояние и проверяется на следующем запуске. Изменения во время сборки проверяются следующим циклом, не теряются. `flock` защищает от одновременных автоматической и ручной сборок. После перезагрузки таймер продолжает работать. Состояние хранится отдельно от Git в `/var/lib/sviat-publisher/state.json`.

Посмотреть последнюю успешную версию: `readlink -f /srv/sviat/current`. Проверить журнал: `journalctl -u sviat-publisher.service -f`. Это лог публикации, WordPress по-прежнему не показывает недостоверный статус «сайт опубликован». Внешние уведомления об ошибках не настроены.

Перед ручным откатом или обслуживанием остановите автоматизацию, иначе ожидающие изменения могут перезаписать откат:

```bash
sudo systemctl stop sviat-publisher.timer
sudo systemctl stop sviat-publisher.service
# Выполните обслуживание / откат, затем:
sudo systemctl start sviat-publisher.timer
```

Приёмка на VPS: измените опубликованный текст, убедитесь в новом релизе и тексте на сайте; сохраните черновик — релиз не должен меняться. Временно отключите доступ к CMS — прежний сайт должен продолжать работать. Верните доступ и проверьте восстановление. Автоматизация подготовлена и протестирована локально, но не активирована на вашем Contabo без доступа к серверу.

Откат фронтенда (подставьте существующий каталог из `ls /srv/sviat/releases`):

```bash
ln -s /srv/sviat/releases/EXISTING_RELEASE /srv/sviat/rollback.next
mv -Tf /srv/sviat/rollback.next /srv/sviat/current
```

Откат HTML не откатывает базу CMS. При изменениях схемы нужна отдельная стратегия восстановления БД.

## 5. Резервные копии и восстановление

Перед обновлением и ежедневно сохраняйте БД, uploads, конфигурации и секреты. Копии с паролями шифруйте и отправляйте **вне этого VPS**. Snapshot Contabo не заменяет независимый backup. Ниже команды ручной копии; автоматическое расписание не установлено.

```bash
cd /opt/sviat/repo
umask 077
backup="/srv/sviat-backups/$(date -u +%Y%m%dT%H%M%SZ)"
sudo install -d -o deploy -g deploy /srv/sviat-backups
mkdir -p "$backup"
# На время файловой копии остановите редакторские изменения.
sudo docker compose --env-file deploy/.env -f deploy/compose.yaml exec -T db sh -c 'MYSQL_PWD="$MARIADB_PASSWORD" mariadb-dump -u "$MARIADB_USER" --single-transaction "$MARIADB_DATABASE"' > "$backup/database.sql"
sudo docker compose --env-file deploy/.env -f deploy/compose.yaml exec -T wordpress tar -C /var/www/html -czf - wp-content wp-config.php > "$backup/wordpress.tar.gz"
cp deploy/.env .env.production.local "$backup/"
cp deploy/Caddyfile "$backup/Caddyfile"
git rev-parse HEAD > "$backup/commit.txt"
test -s "$backup/database.sql"
tar -tzf "$backup/wordpress.tar.gz" > /dev/null
```

Восстановление сначала испытайте на отдельной CMS. На целевом сервере остановите редакторские изменения, сохраните текущий backup; импорт перезаписывает БД:

```bash
sudo docker compose --env-file deploy/.env -f deploy/compose.yaml exec -T db sh -c 'MYSQL_PWD="$MARIADB_PASSWORD" mariadb -u "$MARIADB_USER" "$MARIADB_DATABASE"' < /PATH/TO/database.sql
# Восстанавливаем uploads и прочие файлы wp-content, исключая read-only plugin из Git.
sudo docker compose --env-file deploy/.env -f deploy/compose.yaml exec -T wordpress tar -C /var/www/html --exclude=wp-content/plugins/sviat-portfolio -xzf - wp-content < /PATH/TO/wordpress.tar.gz
sudo docker compose --env-file deploy/.env -f deploy/compose.yaml exec -T wordpress chown -R www-data:www-data /var/www/html/wp-content/uploads
```

Верните соответствующий Git commit плагина, домены и секреты; не копируйте старый wp-config.php без проверки новых DB credentials. Пересоберите фронтенд. Проверьте вход, сохранение, preview, media и восстановление редакции. Цель: ежедневная копия + 7 дневных/4 недельных offsite, с ежемесячной проверкой восстановления.

## 6. Проверки перед публичным запуском

- `curl -I https://example.com/`: 200; HTTP перенаправляется на HTTPS.
- `/work/fib-bank/`, остальные кейсы, `/resume.pdf`, `/robots.txt`, `/sitemap.xml`: 200. Несуществующий путь: настоящий 404, не главная с 200.
- Canonical и sitemap содержат новый домен, без localhost или старого Sites URL.
- CMS preview работает на мобильном/десктопе, iframe не блокируется CSP. Не добавляйте глобальный `X-Frame-Options: DENY` на preview.
- `/preview/` имеет noindex; CMS отдаёт `X-Robots-Tag: noindex`. Это не авторизация: черновики защищаются правами WordPress.
- С другого компьютера 8088/3306 недоступны. TLS/certificate renewal и `systemctl status caddy` в порядке.
- Запустите PageSpeed Insights на **новом домене**. Предыдущие локальные 90+ не гарантируют такой же результат на VPS.
- Добавьте домен в Google Search Console и Bing Webmaster Tools, отправьте sitemap. Не отключайте авторизацию старой Sites-копии только ради индексации: основной публичный адрес будет вашим доменом.
- Не блокируйте поисковых ботов challenge-страницей CDN. robots.txt не отменяет правила firewall или приватность хостинга.

## GEO и дальнейшее содержание

В коде есть canonical для каждой страницы, sitemap опубликованных кейсов, Person/ProfilePage/WebSite/CreativeWork/BreadcrumbList JSON-LD, OG/Twitter metadata и текст в HTML. Данные берутся из того же CMS-контента, что видит посетитель. Не добавлены выдуманные рейтинги, рекомендации, даты обновления или метрики клиентов.

`llms.txt` не является требованием Google и не гарантирует цитирование. Сейчас он не добавлен, чтобы не плодить дублирующее описание. Поисковые AI-боты могут читать обычные страницы; отдельно ограничивать обучение моделей можно политикой robots после осознанного выбора владельца. Для роста полезнее реальные кейсы с задачей, личным вкладом, технологиями и подтверждённым результатом. Проверяйте совпадение имени, опыта и социальных профилей с CV; редактируйте их через CMS.

Источники: [Google AI features](https://developers.google.com/search/docs/appearance/ai-features), [OpenAI crawlers](https://developers.openai.com/api/docs/bots), [Docker Ubuntu](https://docs.docker.com/engine/install/ubuntu/), [Caddy HTTPS](https://caddyserver.com/docs/automatic-https), [WordPress hardening](https://developer.wordpress.org/advanced-administration/security/hardening/).
