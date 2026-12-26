import { useCallback, useEffect, useMemo, useState } from "react";
import { api, buildParams } from "./api.js";
import Title from "./components/Title.jsx";
import ServiceLogo from "./components/ServiceLogo.jsx";
import FileExample from "./components/FileExample.jsx";

const activation = "thedayg0ne";
const meteors = Array.from({ length: 36 }, (_, i) => {
  const depth = ((i * 13) % 29) / 29;
  const duration = 1.7 + depth * 2.4;
  return {
    left: `${((i * 17) % 36 + 0.5) / 36 * 100}%`,
    "--flight": `${duration}s`,
    "--phase": `${-duration * ((i * 5 + 3) % 36) / 36}s`,
    "--tail": `clamp(72px, ${10 + (1 - depth) * 14}vmin, 220px)`,
    "--brightness": 1 - depth * 0.52,
  };
});

const CATEGORIES = [
  ["all", "Все"],
  ["Global", "Зарубежные"],
  ["RU-RU", "Российские"],
];
const serviceLabel = s => ["Rutor", "RuTracker"].includes(s.name)
  ? `${s.name} (${s.category === "Global" ? "зарубежный" : "Россия"})` : s.name;

function readUrlState() {
  const p = new URLSearchParams(window.location.search);
  return {
    q: p.get("q") || "",
    category: ["all", "Global", "RU-RU"].includes(p.get("category")) ? p.get("category") : "all",
    format: p.get("format") || "keenetic",
    comments: p.get("comments") !== "false",
    domainComments: p.get("format") === "domains" && p.get("comments") === "true",
    selected: (p.get("services") || "").split(",").filter(Boolean),
  };
}

function writeUrlState(state) {
  const p = new URLSearchParams();
  if (state.q) p.set("q", state.q);
  if (state.category && state.category !== "all") p.set("category", state.category);
  if (state.format && state.format !== "keenetic") p.set("format", state.format);
  if (state.format !== "keenetic") p.set("comments", String(state.comments));
  if (state.selected.length) p.set("services", state.selected.join(","));
  const next = p.toString();
  window.history.replaceState(null, "", (next ? `?${next}` : window.location.pathname) + window.location.hash);
}

function formatDate(iso) {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleDateString("ru-RU", { day: "2-digit", month: "2-digit", year: "numeric" });
  } catch {
    return "";
  }
}

export default function App() {
  const initial = useMemo(readUrlState, []);
  const [data, setData] = useState(null);
  const [status, setStatus] = useState(null);
  const [formats, setFormats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updating, setUpdating] = useState(false);

  const [q, setQ] = useState(initial.q);
  const [cosmos, setCosmos] = useState(false);
  const search = (value) => {
    if (value.trim().toLowerCase() !== activation) return setQ(value);
    setQ("");
    setCosmos(active => !active);
  };
  useEffect(() => {
    let sequence = "";
    function onKey(e) {
      if (e.key === "Escape") {
        sequence = "";
        setCosmos(false);
        return;
      }
      if (e.target.closest("input,select,textarea,[contenteditable]") || e.ctrlKey || e.altKey || e.metaKey) {
        sequence = "";
        return;
      }
      if (e.key.length !== 1) return;
      sequence = (sequence + e.key.toLowerCase()).slice(-activation.length);
      if (sequence === activation) setCosmos(value => !value);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const [category, setCategory] = useState(initial.category);
  const [selected, setSelected] = useState(initial.selected);
  const [format, setFormat] = useState(initial.format);
  const [comments, setComments] = useState(initial.comments);
  const [domainComments, setDomainComments] = useState(initial.domainComments);
  const domains = format === "domains";
  const [previewError, setPreviewError] = useState("");
  const [options, setOptions] = useState({
    gateway: "192.168.1.1",
    iface: "vpn",
    persistent: true,
    maxLines: 1024,
  });
  const [preview, setPreview] = useState(null);

  useEffect(() => {
    writeUrlState({ q, category, format, comments: domains ? domainComments : comments, selected });
  }, [q, category, format, comments, selected, domains, domainComments]);

  const load = useCallback(async () => {
    try {
      setError("");
      const [servicesRes, statusRes] = await Promise.all([api.services(), api.status()]);
      setData(servicesRes);
      setSelected(ids => [...new Set(ids)].filter(id => servicesRes.services.some(s => s.id === id)));
      setStatus(statusRes.status);
      const list = statusRes.formats || [];
      setFormats(list);
      if (list.length) {
        setFormat((current) => list.some((f) => f.id === current) ? current : list[0].id);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const services = data?.services || [];
  const selectedSet = useMemo(() => new Set(selected), [selected]);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const matches = services.filter((s) => {
      if (category !== "all" && s.category !== category) return false;
      if (needle === "yt") return s.name === "YouTube";
      if (needle && !s.name.toLowerCase().includes(needle) && !s.id.toLowerCase().includes(needle)) return false;
      return true;
    });
    return domains ? matches.sort((a,b) => Number(!!b.domainCount) - Number(!!a.domainCount)) : matches;
  }, [services, q, category, domains]);

  const selectedServices = useMemo(
    () => selected.map(id => services.find(s => s.id === id)).filter(Boolean),
    [services, selected]
  );

  const activeFormat = formats.find((f) => f.id === format);
  const forcedComments = activeFormat?.comments === "required";
  const withComments = domains ? domainComments : forcedComments || comments;
  const missing = selectedServices.filter(s => !(domains ? s.domainCount : s.count));
  const needsGateway = ["windows","mikrotik","cisco"].includes(format);
  const validGateway = /^(?:\d{1,3}\.){3}\d{1,3}$/.test(options.gateway) && options.gateway.split(".").every(n => +n <= 255);
  const invalid = format === "keenetic" && (!Number.isInteger(+options.maxLines) || options.maxLines < 1 || options.maxLines > 1024)
    ? "Введите целое число от 1 до 1024."
    : needsGateway && !validGateway
      ? "Укажите IPv4-адрес шлюза."
      : format === "openwrt" && !/^[\w.:-]{1,64}$/.test(options.iface) ? "Укажите имя сетевого интерфейса." : "";
  const ready = selectedServices.length > 0 && !missing.length && !invalid;

  const params = useMemo(
    () => buildParams({
      services: selected,
      format,
      options: { ...options, comments: withComments },
    }),
    [selected, format, options, withComments]
  );

  const downloadUrl = ids => api.downloadUrl({...params, services: ids.join(",")});

  useEffect(() => {
    setPreview(null);
    setPreviewError("");
    if (!ready) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const res = await api.preview(params);
        if (!cancelled) setPreview(res);
      } catch (err) {
        if (!cancelled) setPreviewError(err.message);
      }
    }, 160);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [params, ready, data]);

  const toggle = (id) => {
    setSelected((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]);
  };
  const handleUpdate = async () => {
    setUpdating(true);
    try {
      const res = await api.forceUpdate();
      setStatus(res.status);
      await load();
      if (res.status?.lastError) setError("Не удалось обновить базу. Используется сохранённая версия.");
    } catch (err) {
      setError(err.message);
    } finally {
      setUpdating(false);
    }
  };

  const resetFilters = () => { setQ(""); setCategory("all"); };

  return (
    <div className={`universe rm ${cosmos ? "rm-cosmos" : ""}`}>
      <div className="stars" aria-hidden="true" />
      {cosmos && (
        <div className="rm-sky" aria-hidden="true">
          {meteors.map((style, i) => <i key={i} style={style} />)}
        </div>
      )}
      <header className="header">
        <a className="logo" href="/">
          <img className="logo-avatar" src="/media/tdg-macbook.png" alt="TDG" />
          <span className="logo-name"><span className="logo-prompt" aria-hidden="true">&gt;_</span>TheDayG0ne</span>
        </a>
        <div className="rm-sync">
          {status?.updatedAt && <span>База обновлена {formatDate(status.updatedAt)}</span>}
          <button className="button" onClick={handleUpdate} disabled={updating} aria-label="Обновить базу" title="Обновить базу">
            <i aria-hidden="true" className={`fa-solid fa-rotate ${updating ? "fa-spin" : ""}`} />
            <span>{updating ? "Обновляем…" : "Обновить"}</span>
          </button>
        </div>
      </header>

      <main className="page">
        <Title num="07" title="TDG.routemaps" description={cosmos ? <>Связь с орбитой установлена. <button className="rm-return" onClick={() => setCosmos(false)}>Вернуться на Землю</button></> : "Отметьте нужные сервисы, выберите формат и скачайте маршруты или домены."} />

        {error && (
          <div className="rm-error" role="alert">
            <span>{error}</span>
            <button className="button" onClick={load}>Повторить загрузку</button>
          </div>
        )}

        <div className="live-panel rm-workspace">
          <section id="catalog" aria-label="Сервисы">
            <div className="rm-panel-head">
              <h2>Выберите сервисы</h2>
              <span aria-live="polite">{!loading && `${filtered.length} из ${services.length}`}</span>
            </div>
            <div className="rm-filters">
              <div className="rm-field">
                <label htmlFor="search">Поиск</label>
                <div className="rm-search">
                <i className="fa-solid fa-magnifying-glass" aria-hidden="true" />
                <input
                  id="search"
                  placeholder="Например, YouTube"
                  className="rm-control"
                  value={q}
                  onChange={(e) => search(e.target.value)}
                  type="search"
                />
                </div>
              </div>
              <div className="rm-field">
                <label htmlFor="category">Регион</label>
                <select className="rm-control" id="category" value={category} onChange={e => setCategory(e.target.value)}>
                  {CATEGORIES.map(([key,label]) => <option key={key} value={key}>{label}</option>)}
                </select>
              </div>
            </div>

            <div className="rm-list-tools">
              <a className="rm-skip" href="#format">К настройкам файла</a>
              <span>{domains ? "Сервисы с доменами в начале списка" : "Сервис"}</span>
              <span>{domains ? "Домены" : "Подсети"}</span><span>Скачать</span>
            </div>
            <div className="rm-list" key={`${q}/${category}/${domains}`} role="region" aria-label="Список сервисов" tabIndex={0}>
            {loading ? (
              <div className="rm-state" role="status">Загрузка списка сервисов…</div>
            ) : filtered.length === 0 ? (
              <div className="rm-state">
                {q.trim().toLowerCase() === "мяу" ? <><span className="rm-cat" aria-hidden="true">ฅ^•ﻌ•^ฅ</span>Кот поймал пакет. Потерь нет.</>
                  : q.trim() === "127.0.0.1" ? "Вы дома. Пинг до дивана: 0 мс." : "Ничего не найдено."}
                <button onClick={resetFilters}>Сбросить фильтры</button>
              </div>
            ) : (
              <>
                  {filtered.map((s) => {
                    const isOn = selectedSet.has(s.id);
                    const count = domains ? s.domainCount : s.count;
                    return (
                      <div className={`rm-row ${isOn ? "is-selected" : ""} ${!count ? "is-unavailable" : ""}`} key={s.id}>
                        <button
                          type="button"
                          className="rm-row-toggle"
                          onClick={() => toggle(s.id)}
                          aria-pressed={isOn}
                          disabled={!count && !isOn}
                        >
                          <i className={`fa-${isOn ? "solid fa-square-check" : "regular fa-square"} rm-row-mark`} aria-hidden="true" />
                          <ServiceLogo service={s} />
                          <span className="rm-row-name">{serviceLabel(s)}</span>
                          <span className="rm-row-count" aria-label={`${domains ? "Доменов" : "Подсетей"}: ${count}`}>{count || "Нет списка"}</span>
                        </button>
                        <a
                          className="rm-row-download"
                          href={!invalid && count ? downloadUrl([s.id]) : undefined}
                          aria-disabled={!!invalid || !count}
                          aria-label={`Скачать ${serviceLabel(s)}: ${activeFormat?.label}`}
                          title={invalid || `Скачать ${serviceLabel(s)}: ${activeFormat?.label}`}
                        ><i className={`fa-solid ${count ? "fa-download" : "fa-minus"}`} aria-hidden="true" /></a>
                      </div>
                    );
                  })}
              </>
            )}
            </div>
            <div className="rm-list-end">
              <span>Выбрано: {selectedServices.length}</span>
              {q || category !== "all" ? <button onClick={resetFilters}>Сбросить фильтры</button> : <span>Прокрутите список</span>}
              <a href="#builder">К скачиванию</a>
            </div>
          </section>

          <aside id="builder" aria-label="Сборка файла">
            <div className="rm-panel-head"><h2>Настройте файл</h2></div>
            <div className="rm-field">
              <label htmlFor="format">Устройство или формат</label>
              <select
                id="format"
                className="rm-control"
                value={format}
                onChange={(e) => setFormat(e.target.value)}
              >
                {formats.map((f) => (
                  <option key={f.id} value={f.id}>{f.label}{f.label.toLowerCase().includes(f.ext) ? "" : ` (.${f.ext})`}</option>
                ))}
              </select>
            </div>

            {needsGateway && (
              <div className="rm-field">
                <label htmlFor="gateway">Шлюз</label>
                <input
                  className="rm-control"
                  id="gateway"
                  value={options.gateway}
                  onChange={(e) => setOptions({ ...options, gateway: e.target.value })}
                />
              </div>
            )}
            {format === "openwrt" && (
              <div className="rm-field">
                <label htmlFor="iface">Интерфейс</label>
                <input
                  className="rm-control"
                  id="iface"
                  value={options.iface}
                  onChange={(e) => setOptions({ ...options, iface: e.target.value })}
                />
              </div>
            )}
            {format === "windows" && (
              <div className="rm-check">
                <label htmlFor="persistent">Постоянные маршруты (-p)</label>
                <input
                  id="persistent"
                  type="checkbox"
                  checked={options.persistent}
                  onChange={(e) => setOptions({ ...options, persistent: e.target.checked })}
                />
              </div>
            )}
            {format === "keenetic" && (
              <div className="rm-field rm-limit">
                <label htmlFor="maxLines">Маршрутов на файл <small>Максимум 1024. Части упакуем в ZIP.</small></label>
                <input
                  className="rm-control"
                  id="maxLines"
                  type="number"
                  min="1"
                  max="1024"
                  value={options.maxLines}
                  onChange={(e) => setOptions({ ...options, maxLines: e.target.value })}
                />
              </div>
            )}

            {invalid && <p role="alert">{invalid}</p>}
            {forcedComments ? <p className="rm-hint">Перед каждым маршрутом будет название сервиса.</p> :
              <label className="rm-check">
                <input id="comments" type="checkbox" checked={withComments}
                  onChange={e => (domains ? setDomainComments : setComments)(e.target.checked)} />
                Добавить названия сервисов
              </label>}
            {format === "windows" && <p className="rm-hint">Запустите файл от имени администратора.</p>}
            {format === "openwrt" && <p className="rm-hint">Добавьте блоки в /etc/config/network.</p>}
            <div className="rm-selection">
              <div className="rm-selection-head">
                <strong>Ваша сборка</strong>
                {selectedServices.length > 0 && (
                    <button onClick={() => setSelected([])}>Снять выбор</button>
                )}
              </div>
              {selectedServices.length > 0 ? (
                <div className="rm-chips">
                  {selectedServices.map((s) => (
                    <button key={s.id} className="rm-chip" onClick={() => toggle(s.id)} aria-label={`Убрать ${serviceLabel(s)}`}>
                      <ServiceLogo service={s} />{serviceLabel(s)} <i className="fa-solid fa-xmark" aria-hidden="true" />
                    </button>
                  ))}
                </div>
              ) : (
                <p className="rm-hint">Выберите один или несколько сервисов в списке.</p>
              )}
            </div>

            {missing.length > 0 && <div role="alert">Нет {domains ? "доменов" : "подсетей"}: {missing.map(serviceLabel).join(", ")}. <button onClick={() => setSelected(selected.filter(id => !missing.some(s => s.id === id)))}>Убрать из сборки</button></div>}
            {previewError && <p role="alert">{previewError}</p>}
            {preview && ready && (
              <div className="result">
                <div className="rm-selection-head" aria-live="polite">
                  <span>{domains ? "Доменов" : "Подсетей"}: {preview.count}</span>
                  <span>Файлов: {preview.files.length}</span>
                </div>
              </div>
            )}

            <a
              className={`button primary rm-action ${ready ? "" : "is-disabled"}`}
              href={ready ? api.downloadUrl(params) : undefined}
              aria-disabled={!ready}
            ><i className="fa-solid fa-download" aria-hidden="true" />{preview?.files.length > 1 ? "Скачать ZIP" : domains ? "Скачать домены" : "Скачать маршруты"}</a>
            {activeFormat && !invalid && <FileExample format={format} options={options} comments={withComments} service={selectedServices[0]} />}
          </aside>
        </div>

      </main>
      <footer>
        <div className="rm-author">
          <span>© {new Date().getFullYear()} TheDayG0ne</span>
          <a className="footer-cats-link" href="https://thedayg0ne.ru">thedayg0ne.ru</a>
        </div>
        <a className="button" href="https://github.com/TheDayG0ne/TDG.routemap" target="_blank" rel="noreferrer" aria-label="Репозиторий проекта на GitHub"><i className="fa-brands fa-github" aria-hidden="true" />GitHub</a>
      </footer>
    </div>
  );
}
