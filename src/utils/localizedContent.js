const countries = { '美国': 'United States', '香港': 'Hong Kong', '日本': 'Japan', '韩国': 'South Korea', '荷兰': 'Netherlands', '台湾': 'Taiwan', '英国': 'United Kingdom', '新加坡': 'Singapore', '德国': 'Germany' };

export function localizeText(value, locale) {
  if (typeof value !== 'string' || !locale?.startsWith('en')) return value;
  return value.split('\n').map(line => {
    return line
      .replace(/^(\s*(?:[\u{1F1E6}-\u{1F1FF}]{2}\s*|[A-Za-z]{2}\s+)?)(美国|香港|日本|韩国|荷兰|台湾|英国|新加坡|德国)(动态家宽)?(?=[SN]\d)/u,
        (_, prefix, country, residential) => prefix + countries[country] + (residential ? ' Dynamic Residential ' : ' '))
      .replace(/([｜|]\s*)(\d+(?:\.\d+)?)倍(?=$|[｜|\s])/g, '$1$2x');
  }).join('\n');
}
