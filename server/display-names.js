// Соответствие имён папок репозитория ip-address корректным названиям сервисов.
// Папки часто именованы с опечатками, в нижнем регистре, сокращениями или по домену:
// «Whatsapp» → «WhatsApp», «Youtube» → «YouTube», «WoT» → «World of Tanks»,
// «Logo» (logo.com.bat) → «Logo.com». Ключ — имя папки, значение — название на сайте.

export const DISPLAY_NAMES = {
  // Global
  "2407.pl": "2407.pl",
  "3dwarehouse.sketchup.com": "3D Warehouse",
  adobe: "Adobe",
  airbnb: "Airbnb",
  Akamai: "Akamai",
  Aliexpress: "AliExpress",
  "Allegro.pl": "Allegro",
  anilibria: "AniLibria",
  "animego.org": "AnimeGo",
  anydesk: "AnyDesk",
  Apple: "Apple",
  Autodesk: "Autodesk",
  "AWS_eu-us": "AWS (EU-US)",
  "bato.to": "Bato.to",
  Battlefield5: "Battlefield V",
  bestchange: "BestChange",
  "bethesda.net": "Bethesda",
  "bigfangroup.org": "bigfangroup.org",
  Binance: "Binance",
  "bing.com": "Bing",
  Bizagi: "Bizagi",
  blizzard: "Blizzard",
  boosty: "Boosty",
  BrawlStars: "Brawl Stars",
  Canva: "Canva",
  "ChatGPT(OpenAI)": "ChatGPT (OpenAI)",
  cisco: "Cisco",
  "Clash Royale": "Clash Royale",
  claude: "Claude",
  Cloudflare: "Cloudflare",
  "coinglass.com": "CoinGlass",
  copilot: "Copilot",
  "CS-2": "Counter-Strike 2",
  deepl: "DeepL",
  "dell.com": "Dell",
  "Demonware Limited": "Demonware",
  "digash.live": "digash.live",
  Discord: "Discord",
  Dreame: "Dreame",
  duolingo: "Duolingo",
  dw: "Deutsche Welle",
  EA: "EA",
  Ebay: "eBay",
  eFootball: "eFootball",
  Element: "Element",
  "envato.com": "Envato",
  "Epic Games": "Epic Games",
  "Etsy.com": "Etsy",
  eufy: "eufy",
  eWeLink: "eWeLink",
  Facebook: "Facebook",
  Facetime: "FaceTime",
  Fastly: "Fastly",
  figma: "Figma",
  gemini: "Gemini",
  "ggsel.net": "GGSEL",
  github: "GitHub",
  Google: "Google",
  grok: "Grok",
  "Hay Day": "Hay Day",
  hdrezka: "HDRezka",
  hetzner: "Hetzner",
  "home-connect": "Home Connect",
  hornet: "Hornet",
  "imdb.com": "IMDb",
  Instagram: "Instagram",
  Intel: "Intel",
  "jetbrains.com": "JetBrains",
  lampa: "Lampa",
  Lenovo: "Lenovo",
  "LG ThinQ": "LG ThinQ",
  LinkedIn: "LinkedIn",
  Logo: "Logo.com",
  "lostfilm.tv": "LostFilm",
  Lovable: "Lovable",
  Lucid: "Lucid",
  manus: "Manus",
  medium: "Medium",
  "meduza.io": "Meduza",
  Meta: "Meta",
  Microsoft: "Microsoft",
  miro: "Miro",
  "mouser.com": "Mouser",
  myanimelist: "MyAnimeList",
  Netflix: "Netflix",
  nintendo: "Nintendo",
  "nnmclub.to": "NNM-Club",
  "Notepad++": "Notepad++",
  Notion: "Notion",
  Nvidia: "NVIDIA",
  Outlook: "Outlook",
  patreon: "Patreon",
  Petlibro: "Petlibro",
  Pinterest: "Pinterest",
  "pixiv.net": "Pixiv",
  pornhub: "Pornhub",
  protonmail: "Proton Mail",
  pubg: "PUBG",
  qoder: "Qoder",
  "raid shadow legends": "Raid: Shadow Legends",
  Roblox: "Roblox",
  "rutor.info": "Rutor",
  Rutracker: "RuTracker",
  Signal: "Signal",
  snapchat: "Snapchat",
  SonyPlaystationNetwork: "Sony PlayStation Network",
  SoundCloud: "SoundCloud",
  speedtest: "Speedtest",
  Spotify: "Spotify",
  "Squad Busters": "Squad Busters",
  Steam: "Steam",
  "strava.com": "Strava",
  supercell: "Supercell",
  "tari wallet": "Tari Wallet",
  Telegram: "Telegram",
  tevas: "Tevas",
  themoviedb: "The Movie Database",
  thetvdb: "TheTVDB",
  "throne and liberty": "Throne and Liberty",
  Tidal: "TIDAL",
  TikTok: "TikTok",
  tor: "Tor",
  "trae.ai": "Trae",
  "tuta.io": "Tuta",
  twitch: "Twitch",
  Twitter: "X (Twitter)",
  Ubiquiti: "Ubiquiti",
  ubisoft: "Ubisoft",
  udemy: "Udemy",
  UniFi: "UniFi",
  Viber: "Viber",
  "videocdn.tv": "VideoCDN",
  "warzone(xbox)": "Warzone (Xbox)",
  "wetransfer.com": "WeTransfer",
  Whatsapp: "WhatsApp",
  wikipedia: "Wikipedia",
  windsurf: "Windsurf",
  "World of Warplanes": "World of Warplanes",
  WoT: "World of Tanks",
  Wunderground: "Weather Underground",
  xbox: "Xbox",
  Youtube: "YouTube",
  zoom: "Zoom",
  ZScaler: "Zscaler",

  // RU-RU
  "2ip.ru": "2IP",
  "4pda.to": "4PDA",
  "aeroflot.ru": "Аэрофлот",
  "arb.ru": "arb.ru",
  "belparking.ru": "belparking.ru",
  "cbr.ru": "Банк России",
  "cian.ru": "Циан",
  "cwer.ru": "CWER",
  "dom.ru": "Dom.ru",
  "dzen.ru": "Дзен",
  "energosale34.ru": "energosale34.ru",
  "etm.ru": "etm.ru",
  "eysk.bezformata.com": "eysk.bezformata.com",
  gosuslugi: "Госуслуги",
  "gov.ru": "gov.ru",
  "habr.com": "Хабр",
  "hitmos.pro": "hitmos.pro",
  "hitmotop.com": "hitmotop.com",
  "ivi.ru": "Иви",
  "keenetic.ru": "Keenetic",
  "kino.pub": "Kino.pub",
  "kinopoisk.ru": "Кинопоиск",
  "kinozal.tv": "Kinozal",
  "kion.ru": "KION",
  "komus.ru": "Комус",
  "mail.ru": "Почта Mail.ru",
  "mos.ru": "mos.ru",
  "mosenergosbyt.ru": "Мосэнергосбыт",
  "mosreg.ru": "Мосрег",
  "mvideo.ru": "М.Видео",
  "nalog.ru": "ФНС России",
  "okko.ru": "Okko",
  ozon: "Ozon",
  "premiere.one": "PREMIER",
  "rockblack.su": "RockBlack",
  "rosguard.gov.ru": "Росгвардия",
  "rt.ru": "Ростелеком",
  "rts-tender.ru": "РТС-тендер",
  "rutracker.org": "RuTracker",
  rutube: "RUTUBE",
  "rzd.ru": "РЖД",
  "sberbank.ru": "Сбер",
  "seven-sky.net": "seven-sky.net",
  "sfr.gov.ru": "Социальный фонд России",
  skbkontur: "СКБ Контур",
  "smotreshka.tv": "Смотрёшка",
  "smotrim.ru": "Смотрим",
  "tinkoff.ru": "Т-Банк",
  "tricolor.tv": "Триколор",
  "viju.ru": "viju",
  "vitrina.tv": "Витрина ТВ",
  vk: "ВКонтакте",
  "vkplay.ru": "VK Play",
  "vlg-media.ru": "Волгоград-Медиа",
  "volgaparking.ru": "ВолгаПаркинг",
  "volgograd-trv.ru": "Волгоград-ТРВ",
  "volgograd.ru": "Волгоград.ру",
  "vpravda.ru": "Волгоградская правда",
  wildberries: "Wildberries",
  "wink.ru": "Wink",
  yandex: "Яндекс",
  "мвд.рф": "МВД России",
  "мособлеирц.рф": "МособлеИРЦ",
};

// Аккуратный запасной вариант для новых папок, которых ещё нет в таблице:
// домены и кириллицу не трогаем, остальные разбираем по разделителям и CamelCase.
function fallbackName(raw) {
  const trimmed = String(raw ?? "").trim();
  if (/[а-яё]/i.test(trimmed) || /\.[a-z]{2,}$/i.test(trimmed)) return trimmed;
  return trimmed
    .replace(/[_-]+/g, " ")
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
    .replace(/([A-Za-z0-9])\(/g, "$1 (")
    .replace(/\s+/g, " ")
    .trim();
}

export function normalizeNameKey(raw) {
  return String(raw ?? "")
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

const LOOKUP = new Map(
  Object.entries(DISPLAY_NAMES).map(([raw, label]) => [normalizeNameKey(raw), label])
);

export function displayName(raw) {
  const key = normalizeNameKey(raw);
  return LOOKUP.get(key) ?? fallbackName(raw);
}

export function rawNameFromId(id) {
  return String(id ?? "").split("/").slice(1).join("/");
}

// Применяется и к свежим данным из архива, и к уже сохранённому кэшу:
// правка таблицы сразу видна на сайте без повторной загрузки репозитория.
export function applyDisplayNames(services) {
  return services.map((service) => {
    const rawName = service.rawName || rawNameFromId(service.id);
    return {
      ...service,
      rawName,
      name: displayName(rawName),
    };
  });
}
