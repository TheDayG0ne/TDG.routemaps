<div align="center">
  <img src="public/media/tdg-macbook.png" width="92" alt="TheDayG0ne">
  <h1>TDG.routemaps</h1>
  <p>Каталог IPv4-подсетей и доменов для настройки маршрутизации</p>
  <p>
    <a href="docs/usage.md"><strong>Собрать файл</strong></a> ·
    <a href="docs/deployment.md">Развернуть сервис</a> ·
    <a href="docs/api.md">HTTP API</a> ·
    <a href="docs/README.md">Документация</a>
  </p>
</div>

Выберите сервисы и получите один файл с маршрутами или доменами. TDG.routemaps убирает дубли, подписывает общие подсети и разбивает большие списки для Keenetic и Netcraze на части. Файлы можно скачать в браузере или получить через API.

![Сборка маршрутов YouTube и Telegram для Keenetic и Netcraze](docs/images/keenetic.png)

## Какой файл выбрать

| Задача | Формат | Результат |
|---|---|---|
| Загрузить маршруты в Keenetic или Netcraze | `keenetic` | BAT, до 1024 маршрутов на часть. Несколько частей в ZIP |
| Добавить маршруты в Windows | `windows` | BAT с командами `route.exe` и заданным шлюзом |
| Настроить маршрутизатор | `openwrt` · `mikrotik` · `cisco` | UCI, скрипт RouterOS или команды IOS |
| Обработать подсети в скрипте | `json` · `txt` | JSON с метаданными или список CIDR |
| Получить имена хостов | `domains` | TXT, по одному домену в строке |

**Один сервис:** выберите формат и нажмите значок скачивания в строке. **Несколько:** отметьте сервисы, проверьте состав сборки и нажмите «Скачать маршруты» или «Скачать домены».

> [!IMPORTANT]
> Если одна подсеть вложена в другую, в файл попадает более узкая. Остальные адреса широкой сети могут выпасть из сборки. Общие адреса CDN могут затронуть другие сайты. Перед импортом проверьте файл и сохраните текущую конфигурацию устройства. [Как отбираются сети](docs/architecture.md#отбор-подсетей).

## Запуск за минуту

Понадобятся Node.js 22 или 24, npm и доступ к GitHub для первой загрузки каталога. В корне проекта выполните:

```sh
npm ci
npm run build
npm start
```

Откройте [localhost:3174](http://localhost:3174). При первом запуске сервер загрузит каталог. Для установки без доступа к GitHub на сервере есть [импорт из локального клона](docs/deployment.md#локальный-импорт).

Для разработки используйте `npm run dev`. Интерфейс откроется на [localhost:5174](http://localhost:5174), API будет слушать порт `3174`. Тесты запускаются командой `npm test`.

## Пример API

```sh
curl -fS "http://localhost:3174/api/download?services=Global/Youtube,Global/Telegram&format=domains" -o YouTube_Telegram_domain.txt
```

Идентификаторы зависят от регистра. Например, для YouTube источник использует `Global/Youtube`. Получить точное значение можно через [`GET /api/services`](docs/api.md#каталог).

## Данные и лицензия

Основной источник: [RockBlack-VPN/ip-address](https://github.com/RockBlack-VPN/ip-address). Резерв: [PRO100BYTE/ip-address](https://github.com/PRO100BYTE/ip-address). По умолчанию сервер проверяет обновления каждые шесть часов. Наличие доменов зависит от содержимого репозитория.

© 2026 [TheDayG0ne](https://thedayg0ne.ru). Код проекта распространяется на условиях [GNU GPL версии 3](LICENSE.md) (`GPL-3.0-only`). [Источники данных и права на сторонние материалы](docs/credits.md).
