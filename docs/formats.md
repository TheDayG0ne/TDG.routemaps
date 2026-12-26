# Форматы экспорта

[Документация](README.md) / Системным администраторам

Примеры используют диапазоны для документации из [RFC 5737](https://www.rfc-editor.org/rfc/rfc5737) и имена из [RFC 2606](https://www.rfc-editor.org/rfc/rfc2606). Перед применением укажите шлюз или интерфейс своей сети.

| `format` | Расширение | Комментарий | Параметры |
|---|---|---|---|
| `keenetic` | `.bat` | `REM`, обязателен | `maxLines` |
| `windows` | `.bat` | `REM` | `gateway`, `persistent` |
| `openwrt` | `.conf` | `#` | `iface` |
| `mikrotik` | `.rsc` | `#` | `gateway` |
| `cisco` | `.txt` | `!` | `gateway` |
| `txt` | `.txt` | `#` | Сети в CIDR |
| `json` | `.json` | Поля `services`, `comment` | Метаданные и маршруты |
| `domains` | `.txt` | `#` | Имена хостов |

По умолчанию комментарии включены для маршрутов и выключены для доменов. Текстовые форматы используют UTF-8 и CRLF, JSON использует UTF-8 и LF.

## Keenetic / Netcraze

```bat
REM Example
route add 192.0.2.0 mask 255.255.255.0 0.0.0.0
```

Шлюз фиксирован. Интерфейс выбирают при импорте. Лимит относится к командам `route add`: пара `REM` и команда всегда остаются в одном файле. Для нескольких частей сервер возвращает ZIP с файлами `Example_1.bat`, `Example_2.bat` и далее.

## Windows

```bat
REM Example
route -p add 192.0.2.0 mask 255.255.255.0 192.168.1.1
```

`-p` сохраняет маршрут после перезагрузки. Для временного маршрута задайте `persistent=false`. Проверьте шлюз и прочитайте команды перед запуском с правами администратора. Для проверки таблицы используйте `route print -4`.

## OpenWrt

```text
config route
    option interface 'vpn'
    option target '192.0.2.0'
    option netmask '255.255.255.0'
```

`interface` соответствует логическому интерфейсу UCI. Добавьте нужные блоки в `/etc/config/network`, сохранив существующие настройки.

## MikroTik RouterOS

```text
/ip route add dst-address=192.0.2.0/24 gateway=192.168.1.1
```

## Cisco IOS

```text
ip route 192.0.2.0 255.255.255.0 192.168.1.1
```

Для IOS команды предназначены для режима глобальной конфигурации. В обоих форматах `gateway` задаёт IPv4-адрес следующего узла.

## TXT и JSON

При `format=txt&comments=false` каждая строка содержит сеть, например `192.0.2.0/24`. При `format=domains` строка содержит имя хоста, например `cdn.example.com`. Поддомены сохраняются отдельно.

JSON состоит из `meta` и `routes`. Пример одного элемента `routes`:

```json
{
  "cidr": "192.0.2.0/24",
  "address": "192.0.2.0",
  "mask": "255.255.255.0",
  "prefix": 24,
  "services": ["Example"],
  "comment": "Example"
}
```

При `comments=false` последние два поля отсутствуют. В `meta.services` остаётся состав сборки. Время генерации файла `generatedAt` и время обновления источника `sourceUpdatedAt` могут различаться.
