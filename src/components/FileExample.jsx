import { useMemo } from "react";
import { exampleFor, FORMAT_MAP } from "../../server/formats.js";

const guide = {
  keenetic: "Сеть и маска задают назначение. При импорте выберите интерфейс на роутере. Шлюз в BAT: 0.0.0.0.",
  windows: "После маски указан IPv4-адрес шлюза. Ключ -p сохраняет маршрут после перезагрузки.",
  openwrt: "Один блок config route на подсеть. interface — имя логического интерфейса в /etc/config/network.",
  mikrotik: "dst-address задаёт сеть в CIDR, gateway задаёт следующий узел. Импортируйте RSC в RouterOS.",
  cisco: "Сеть, маска и IP следующего узла. Команды для режима глобальной конфигурации IOS.",
  domains: "По одному имени на строку, без протокола и пути. Строки с # содержат комментарии.",
  txt: "По одной сети IPv4 в строке. Число после / задаёт длину префикса.",
  json: "meta содержит сведения о сборке, routes — массив сетей IPv4 с масками и длинами префиксов.",
};

export default function FileExample({format, options, comments, service}) {
  const example = useMemo(() => exampleFor(format, {...options, comments}, service ? [service] : []),
    [format, options, comments, service]);
  return <details className="rm-example" open>
    <summary>Пример файла .{FORMAT_MAP[format].ext}</summary>
    <p className="rm-hint">Условные адреса. В скачанном файле будут данные выбранных сервисов.</p>
    <pre className="rm-preview" tabIndex={0}>{example}</pre>
    <p className="rm-hint">{guide[format]}</p>
  </details>;
}
