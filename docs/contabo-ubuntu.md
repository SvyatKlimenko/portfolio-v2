# Развёртывание на Contabo / Ubuntu

Подготовлено 15 октября 2026. Конфигурация для этого репозитория: Next.js static export + headless WordPress. На вашем VPS пока не запускалась. Замените `example.com`, `cms.example.com`, `SERVER_IP` своими значениями. Команды ниже выполняются на Ubuntu, кроме явно отмеченного переноса локальной CMS.

Локально проверены: production-сборка с TypeScript, пять публичных страниц и noindex двух preview-маршрутов, синтаксис Bash, Docker Compose и Caddy (`adapt --validate`). TLS на реальном домене, импорт БД, backup/restore и работа VPS требуют проверки после развёртывания.

## Архитектура

- `https://example.com`: Caddy отдаёт готовый `out/` из `/srv/sviat/current`. Node.js нужен только для сборки; `next start` и PM2 не нужны.
- `https://cms.example.com`: Caddy → WordPress в Docker на **127.0.0.1:8088** → MariaDB без опубликованного порта.
- `/preview/` и `/preview/home/`: реальные компоненты сайта принимают текущие правки только от настроенного CMS origin. Это редакторский предпросмотр, не общедоступная ссылка на черновик.
- Кнопка Publish в WordPress сохраняет контент. После включения сервиса ниже сервер получает запрос через хук сохранения WordPress и запускает `deploy/publish.sh`. Публичный webhook не нужен.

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

### Автоматическая публикация через Update / Publish

WordPress ставит запрос в файловую очередь **в конце запроса сохранения**, после записи REST-метаданных. systemd.path реагирует на файл; опроса контента каждые 30 секунд больше нет. Отдельного публичного webhook, API-токена и доступа WordPress к shell/Docker нет. Сборка выполняется отдельным пользователем `deploy`.

Однократная настройка после первой успешной ручной сборки:

```bash
sudo apt install -y python3
# Если раньше устанавливали таймер — обязательно отключить старый механизм.
sudo systemctl disable --now sviat-publisher.timer 2>/dev/null || true
sudo systemctl stop sviat-publisher.service
sudo install -d -o deploy -g www-data -m 2770 /var/lib/sviat-publisher
sudo cp deploy/sviat-publisher.service deploy/sviat-publisher.path /etc/systemd/system/
sudo systemctl daemon-reload
sudo docker compose --env-file deploy/.env -f deploy/compose.yaml up -d wordpress
sudo systemctl enable --now sviat-publisher.path
systemctl status sviat-publisher.path
```

На новой установке команда stop может сообщить, что сервис ещё не существует — продолжайте установку. Compose монтирует `/var/lib/sviat-publisher` и задаёт `SVIAT_PUBLISH_DIR` через `WORDPRESS_CONFIG_EXTRA`. В официальном WordPress image эта настройка читается и существующим wp-config.php; при собственном wp-config.php добавьте константу вручную. На хосте и в контейнере группа `www-data` должна иметь один GID (в стандартном Debian/Ubuntu образе 33). Каталог 2770, файлы 0660, без публичного доступа и без chmod 777. Каталог не должен находиться в web root.

Пути рассчитаны на `/opt/sviat/repo`, пользователя `deploy` и Node/npm в `/usr/local/bin` или `/usr/bin`. Для nvm пропишите настоящий каталог Node в `Environment=PATH` unit-файла. Проверьте доступ пользователя и группы к `.env.production.local`, репозиторию и `/srv/sviat`; владельцем должен оставаться deploy. Сервис не работает от root.

В Gutenberg откройте боковую панель документа **Website publication**. Этапы: Queued → Installing dependencies → Building website → Checking export → Publishing → Website updated. Это реальные переходы из скрипта, без искусственных процентов. Время относится к последнему изменению статуса. В случае ошибки появится сообщение и кнопка **Retry publication**. Подробный технический вывод остаётся в `journalctl -u sviat-publisher.service`, секреты и журналы не возвращаются в браузер. REST статуса и повторного запуска требует WordPress-авторизацию, nonce и право `publish_pages`.

Обновление UI проверяет статус раз в 3 секунды только пока открыт редактор; оно не запускает сборки. Сервис запускается только по запросу в очереди. Update/Publish опубликованной главной или кейса, снятие с публикации и удаление опубликованного кейса вызывают сборку. Draft/autosave не вызывают её. Запланированная публикация требует работающего WordPress cron.

Несколько ещё не начатых запросов объединяются в последний. Если изменения пришли во время сборки, они остаются в pending.json и запускают следующий проход. Состояние success записывается только после успешного переключения релиза. Ошибка сохраняет прежний сайт; повтор — кнопкой. Прерванная перезагрузкой задача с running.json запускается снова. Изменение файлов media без сохранения записи не вызывает хук: используйте Publish website в панели. Автоматизация не выполняет git pull.

Проверка на VPS: сохраните опубликованный текст, проследите реальные этапы и новую страницу; сохраните черновик — сборки быть не должно. Вызовите контролируемую ошибку сборки на тестовом стенде, убедитесь, что предыдущий релиз сохранился, исправьте причину и нажмите Retry publication. При ошибке подключения к очереди WordPress показывает её отдельно, сохранённый контент не теряется.

Перед откатом/обслуживанием:

```bash
sudo systemctl stop sviat-publisher.path
sudo systemctl stop sviat-publisher.service
# Обслуживание; проверьте pending.json / running.json перед включением.
sudo systemctl start sviat-publisher.path
```

Ожидающие запросы после включения снова запустят сборку. Локально протестированы обработчик событий WordPress, права REST и состояния worker. На вашем Contabo сервис ещё не активирован; фактический end-to-end деплой проверяется после установки.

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
