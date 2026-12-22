// Put each service under one parent even when several rule sets overlap.
export const categories = {
  ai: { openai: 'openai', claude: 'anthropic', gemini: 'google-gemini', grok: 'xai', copilot: 'github-copilot', aiCn: 'category-ai-cn', aiGlobal: 'category-ai-!cn' },
  media: { youtube: 'youtube', netflix: 'netflix', disney: 'disney', hbo: 'hbo', prime: 'primevideo' },
  music: { spotify: 'spotify', appleMusic: 'apple-music' },
  social: { telegram: 'telegram', whatsapp: 'whatsapp', facebook: 'facebook', discord: 'discord', twitter: 'twitter' },
  video: { tiktok: 'tiktok', biliIntl: 'biliintl', bilibili: 'bilibili' },
  google: { deepmind: 'google-deepmind', googlePlay: 'google-play', googleCn: 'google-cn', googleOther: 'google' },
  apple: { appleUpdate: 'apple-update', appleCn: 'apple-cn', appleOther: 'apple' },
  microsoft: { winUpdate: 'win-update', onedrive: 'onedrive', msCn: 'microsoft@cn', msOther: 'microsoft' },
  games: { gameDownloads: 'category-game-platforms-download', steamCn: 'steam@cn', steam: 'steam', epic: 'epicgames', gamesCn: 'category-games-cn', gamesGlobal: 'category-games-!cn' },
  dev: { github: 'github', devCn: 'category-dev-cn', devOther: 'category-dev' },
  payment: { paypal: 'paypal', stripe: 'stripe', waffo: 'DOMAIN-SUFFIX,waffo.com', finance: 'category-finance' },
  crypto: { binance: 'binance', okx: 'okx', bybit: 'bybit', cryptoOther: 'category-cryptocurrency' },
  cloud: { aws: 'aws', azure: 'azure', cloudflare: 'cloudflare', cdnCn: 'category-cdn-cn', cdnGlobal: 'category-cdn-!cn' },
  shopping: { amazon: 'amazon', ebay: 'ebay', alibaba: 'alibaba', shopsOther: 'category-ecommerce' },
  ads: { adSites: 'category-ads-all', telemetry: 'category-ads-and-telemetry' },
  domestic: { cnSites: 'cn', cnIp: 'GEOIP,CN' },
  foreign: { overseasSites: 'geolocation-!cn', fallback: 'MATCH' },
  local: { localSites: 'private', localIp: 'GEOIP,private' },
  regions: { us: 'GEOIP,US', jp: 'GEOIP,JP', hk: 'GEOIP,HK', tw: 'GEOIP,TW', sg: 'GEOIP,SG', kr: 'GEOIP,KR', uk: 'GEOIP,GB', de: 'GEOIP,DE', ca: 'GEOIP,CA', au: 'GEOIP,AU' }
};
export const templates = {
  lite: ['domestic', 'local', 'foreign'],
  standard: ['ai', 'media', 'music', 'social', 'dev', 'domestic', 'local', 'foreign'],
  full: Object.keys(categories)
};
export const parents = Object.fromEntries(templates.full.flatMap(parent =>
  Object.keys(categories[parent]).map(key => [key, parent])));

export function routeFor(routes, key) {
  const parent = parents[key] || key;
  if (routes[key] || routes[parent]) return routes[key] || routes[parent];
  if (['domestic','local','games','payment'].includes(parent)) return 'direct';
  return ['ai','crypto','foreign','regions'].includes(parent) ? 'exit' : 'relay';
}

export function parseProxy(line) {
  const match = /^(?:(socks5|https?):\/\/)?(?:([^@\s]+)@)?(\[[\da-f:]+\]|[\w.-]+):(\d+)(?::([^:\s]+):(.+))?\/?$/i.exec(line.trim());
  if (!match) throw new Error('invalid');
  const [, scheme = 'socks5', auth, host, port, user, pass] = match;
  if (+port < 1 || +port > 65535 || (auth && (user || !auth.includes(':')))) throw new Error('invalid');
  const type = scheme.toLowerCase();
  const proxy = { type: type === 'https' ? 'http' : type, server: host.replace(/^\[|\]$/g, ''), port: +port };
  if (type === 'https') proxy.tls = true;
  if (type === 'socks5') proxy.udp = true;
  if (auth) {
    const split = auth.indexOf(':');
    proxy.username = decodeURIComponent(auth.slice(0, split));
    proxy.password = decodeURIComponent(auth.slice(split + 1));
  } else if (user) {
    proxy.username = user;
    proxy.password = pass;
  }
  return proxy;
}

export function readSource(source, subscription) {
  if (source.kind === 'manual' || source.kind === 'warp') {
    const lines = source.text.split(/\r?\n/).filter(s => s.trim());
    if (!lines.length) return { error: 'empty' };
    const nodes = [];
    for (const line of lines) {
      try { nodes.push(parseProxy(line)); }
      catch { return { error: 'invalidProxy', line: nodes.length + 1 }; }
    }
    return { nodes };
  }
  const own = source.kind === 'own';
  if (own && (!source.name || !subscription)) return { error: 'choose' };
  if (!own && !source.url.trim()) return { error: 'empty' };
  try {
    const url = new URL(own ? subscription : source.url.trim());
    if (!['http:', 'https:'].includes(url.protocol)) return { error: 'invalidUrl' };
    if (own) url.searchParams.set('flag', 'clashmeta');
    url.hash = '';
    return { url: url.href, name: own ? source.name : '' };
  } catch { return { error: 'invalidUrl' }; }
}

export function sameSource(a, b) {
  if (a.url && b.url) return a.url === b.url && a.name === b.name;
  if (!a.nodes || !b.nodes) return false;
  const endpoint = p => JSON.stringify([p.server.toLowerCase(), p.port, p.username, p.password]);
  const endpoints = new Set(a.nodes.map(endpoint));
  return b.nodes.some(p => endpoints.has(endpoint(p)));
}

export function validDomain(value) {
  return value.length <= 253 && /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i.test(value);
}

export function buildChain(config) {
  const relay = Array.isArray(config.relay) ? config.relay : [config.relay];
  const exit = Array.isArray(config.exit) ? config.exit : [config.exit];
  const sources = [...relay, ...exit];
  if ((!relay.length && !config.directRelay) || !exit.length || sources.some((r,i) => !r || r.error ||
    sources.slice(0,i).some(other => sameSource(other,r)))) throw new Error('Invalid chain');
  return serializeChain(chainModel({...config,relay,exit}));
}

export function chainModel(config) {
  const {template,routes,labels} = config;
  const {groups, providers, proxies, orderedDomains} = chainGroups(config);
  const rules = [];
  const active = templates[template];
  const policy = key => labels[routes[key] ? key : parents[key]];
  rules.push('GEOSITE,private,' + policy('localSites'), 'GEOIP,private,' + policy('localIp') + ',no-resolve');
  for (const domain of orderedDomains) {
    rules.push('DOMAIN-SUFFIX,' + domain + ',' + domain);
  }
  // Mihomo stops at the first match. Put named services before broad categories and regional IP rules.
  const broad = [];
  const regional = [];
  for (const parent of active) {
    if (['domestic', 'local', 'foreign'].includes(parent)) continue;
    for (const [key, value] of Object.entries(categories[parent])) {
      const rule = value.includes(',') ? value : 'GEOSITE,' + value;
      const bucket = parent === 'regions' ? regional :
        value.startsWith('category-') && parent !== 'ads' && key !== 'gameDownloads' ? broad : rules;
      bucket.push(rule + ',' + policy(key));
      if (key === 'stripe') {
        for (const domain of ['stripe.com', 'stripe.network', 'link.com']) rules.push('DOMAIN-SUFFIX,' + domain + ',' + policy(key));
      }
      if (key === 'telegram') rules.push('GEOIP,telegram,' + policy(key) + ',no-resolve');
    }
  }
  rules.push(...broad, 'GEOSITE,cn,' + policy('cnSites'), ...regional,
    'GEOSITE,geolocation-!cn,' + policy('overseasSites'), 'GEOIP,CN,' + policy('cnIp'), 'MATCH,' + policy('fallback'));
  return {groups, providers, proxies, rules};
}

// Redact structured fields before rendering. Export always uses the original values.
export function previewYaml(model) {
  return serializeChain(model, (key,value) => ['url','username','password'].includes(key) ? '••••••' : value);
}

function serializeChain({groups, providers, proxies, rules}, replacer) {
  // JSON flow values keep untrusted strings quoted in YAML, including credentials and regexes.
  const yaml = ['mode: rule', 'profile: {store-selected: true}', 'mixed-port: 7890', 'allow-lan: false', 'geodata-mode: true', 'geo-auto-update: true', 'geo-update-interval: 24'];
  if (Object.keys(providers).length) {
    yaml.push('proxy-providers:');
    for (const [key, provider] of Object.entries(providers)) yaml.push('  ' + key + ': ' + JSON.stringify(provider,replacer));
  }
  for (const [key, rows] of Object.entries({ proxies, 'proxy-groups': groups, rules })) {
    if (rows.length) yaml.push(key + ':', ...rows.map(row => '  - ' + JSON.stringify(row,replacer)));
  }
  return yaml.join('\n') + '\n';
}

// Preview uses these same selectors before the user has filled in every source.
export function chainGroups({relay, exit, template, routes, labels, domains = [], directRelay = false, relayIndex = 0, exitIndex = 0}) {
  const providers = {};
  const proxies = [];
  const groups = [];
  const addSource = (role, source, name, id) => {
    const dialer = role === 'exit' ? { 'dialer-proxy': labels.relay } : {};
    const group = { name, type: 'select' };
    if (source.url) {
      const provider = { type: 'http', url: source.url, interval: 3600,
        override: { 'additional-prefix': name + ' · ', ...dialer } };
      // Match the literal account node, including punctuation, before adding the role prefix.
      if (source.name) provider.filter = '^(?:\\[[^\\]]+\\]\\s*)?' + source.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$';
      providers[id] = provider;
      group.use = [id];
    } else if (source.nodes) {
      group.proxies = source.nodes.map((node, index) => {
        const id = source.nodeNames?.[index] ? name + ' · ' + source.nodeNames[index] : name + ' ' + (index + 1);
        proxies.push({ name: id, ...node, ...dialer });
        return id;
      });
      // The first option sets the initial choice. Keep node names stable across changes.
      if (source.nodeIndex > 0 && source.nodeIndex < group.proxies.length) {
        group.proxies.unshift(...group.proxies.splice(source.nodeIndex,1));
      }
    }
    groups.push(group);
    return name;
  };
  for (const [role, list] of [['relay',relay], ['exit',exit]]) {
    const options = list.map((source, i) => {
      const id = list.length === 1 ? role : role + i;
      const label = (labels[role+'Source'] || labels[role]) + ' ' + (i+1) + (source.alias ? ' · ' + source.alias : '');
      return addSource(role, source, label, id);
    });
    // Keep group names stable when only the selected source changes.
    const index = role === 'relay' ? relayIndex : exitIndex;
    if (index > 0 && index < options.length) options.unshift(...options.splice(index,1));
    if (role === 'relay') {
      if (directRelay) options.unshift('DIRECT');
      else options.push('DIRECT');
    }
    groups.splice(role === 'relay' ? 0 : 1, 0, { name: labels[role], type:'select', proxies:options });
  }
  const target = key => key === 'direct' ? 'DIRECT' : key === 'relay' ? labels.relay : labels.exit;
  function selector(name, key) {
    const first = target(routeFor(routes, key));
    const choices = [labels.exit, labels.relay, 'DIRECT'];
    if (parents[key]) choices.push(labels[parents[key]]);
    groups.push({ name, type:'select', proxies:[first, ...choices.filter(x => x !== first)] });
  }
  for (const parent of templates[template]) {
    selector(labels[parent], parent);
    for (const key of Object.keys(categories[parent])) {
      if (routes[key]) selector(labels[key], key);
    }
  }
  const orderedDomains = [...domains].sort((a,b) => b.length - a.length);
  for (const domain of orderedDomains) {
    if (!validDomain(domain)) throw new Error('Invalid domain');
    selector(domain, domain);
  }
  return {groups, providers, proxies, orderedDomains};
}
