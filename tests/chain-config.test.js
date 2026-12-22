import { describe, expect, it } from 'vitest';
import { chainModel, previewYaml, chainGroups, buildChain, readSource, sameSource, templates, parents, categories, routeFor } from '../src/utils/chainConfig';

const own = name => readSource({ kind: 'own', name }, 'https://example.test/s/sample?a=b');
const manual = text => readSource({ kind: 'manual', text });
const labels = Object.fromEntries(['relay', 'exit', ...templates.full, ...Object.keys(parents)].map(key => [key, key]));
const options = { relay: own('HK [01].+'), exit: own('US'), template: 'standard', routes: {}, labels };

describe('Mihomo chain', () => {
  it('counts exported rules and hides credentials only in preview', () => {
    const config = {...options, relay:[options.relay], exit:[manual('socks5://user123:secret456@exit.test:1080')]};
    const model = chainModel(config);
    const yaml = buildChain(config);
    expect(model.rules.length).toBe(yaml.split('rules:\n')[1].trimEnd().split('\n').length);
    expect(previewYaml(model)).not.toMatch(/user123|secret456|example.test/);
    expect(yaml).toContain('secret456');
    expect(yaml).toContain('example.test');
  });
  it('previews empty sources and mirrors exported selectors after setup', () => {
    const config = {...options, relay:[options.relay], exit:[options.exit], routes:{openai:'relay'}, domains:['a.test']};
    const draft = chainGroups({...config, relay:[{error:'empty'}]}).groups;
    expect(draft[2]).toEqual({name:'relay 1',type:'select'});
    expect(draft.find(g => g.name === 'openai').proxies[0]).toBe('relay');
    expect(() => buildChain({...config,relay:[{error:'empty'}]})).toThrow();
    const exported = buildChain(config).split('proxy-groups:\n')[1].split('rules:')[0];
    expect(chainGroups(config).groups).toEqual(exported.trimEnd().split('\n').map(line => JSON.parse(line.slice(4))));
  });
  it('selects a group and its member independently, with every exit dialing the relay selector', () => {
    const group = (prefix,nodeIndex) => ({...manual([1,2,3].map(i => prefix + i + '.test:1080').join('\n')),nodeIndex});
    const config = {...options, relay:[group('a',2),group('b',1)],exit:[group('c',1),group('d',0)],relayIndex:1};
    const {groups, proxies} = chainModel(config);
    expect(groups.slice(0,6).map(g => g.proxies[0])).toEqual(['relay 2','exit 1','relay 1 3','relay 2 2','exit 1 2','exit 2 1']);
    expect(proxies).toHaveLength(12);
    expect(proxies.filter(n => n['dialer-proxy'] === 'relay')).toHaveLength(6);
    expect(buildChain(config)).toContain('"proxies":["relay 2 2","relay 2 1","relay 2 3"]');
  });
  it('keeps mixed relays in order and chains the exit through the selector', () => {
    const relay = [manual('http://host:8080'), options.relay];
    const yaml = buildChain({ ...options, relay });
    expect(yaml).toContain('"proxies":["relay 1","relay 2","DIRECT"]');
    expect(yaml.match(/"dialer-proxy":"relay"/g)).toHaveLength(1);
    expect(() => buildChain({ ...options, relay: [relay[0],relay[0]] })).toThrow();
  });
  it('prioritizes domain overrides and respects both movable defaults', () => {
    const routes = { 'a.test':'direct', 'b.a.test':'relay', domestic:'exit', fallback:'relay' };
    const yaml = buildChain({ ...options, routes, domains:['a.test','b.a.test'] });
    expect(yaml.indexOf('DOMAIN-SUFFIX,b.a.test,b.a.test')).toBeLessThan(yaml.indexOf('DOMAIN-SUFFIX,a.test,a.test'));
    expect(yaml).toContain('GEOIP,CN,domestic');
    expect(yaml).toContain('"name":"b.a.test","type":"select","proxies":["relay","exit","DIRECT"]');
    expect(yaml).toContain('"name":"a.test","type":"select","proxies":["DIRECT","exit","relay"]');
    expect(yaml).toContain('"name":"domestic","type":"select","proxies":["exit","relay","DIRECT"]');
    expect(yaml).toContain('"name":"fallback","type":"select","proxies":["relay","exit","DIRECT","foreign"]');
    expect(yaml).toContain('MATCH,fallback');
    expect(() => buildChain({ ...options, domains:['test,REJECT'] })).toThrow();
  });
  it('keeps the original subscription query and matches only the selected node', () => {
    const yaml = buildChain(options);
    const provider = key => JSON.parse(yaml.split('  ' + key + ': ')[1].split('\n')[0]);
    const relay = provider('relay');
    expect(relay.url).toBe('https://example.test/s/sample?a=b&flag=clashmeta');
    const filter = new RegExp(relay.filter);
    expect(filter.test('[VLESS] HK [01].+')).toBe(true);
    expect(filter.test('HK [01].+ CDN')).toBe(false);
    expect(relay.override['dialer-proxy']).toBeUndefined();
    expect(provider('exit').override['dialer-proxy']).toBe('relay');
  });
  it('chains each manual exit, preserving reserved characters in credentials', () => {
    const exit = manual('http://test:a%3Ab%23@host.test:80\nother.test:1000:test:b:c');
    expect(exit.nodes.map(n => n.password)).toEqual(['a:b#', 'b:c']);
    const yaml = buildChain({ ...options, exit });
    expect(yaml.match(/"dialer-proxy":"relay"/g)).toHaveLength(2);
  });
  it('rejects invalid input and repeated endpoints', () => {
    expect(readSource({ kind: 'url', url: 'file:///tmp' }).error).toBe('invalidUrl');
    expect(manual('host:80\nhost:65536')).toEqual({ error: 'invalidProxy', line: 2 });
    expect(sameSource(manual('host:80'), manual('http://host:80'))).toBe(true);
    expect(() => buildChain({ ...options, exit: options.relay })).toThrow();
  });
  it('uses one parent per service and preserves independent AI routes', () => {
    expect(templates.full).toHaveLength(19);
    expect(Object.keys(parents)).toHaveLength(Object.values(categories).flatMap(Object.keys).length);
    const routes = { ai:'exit', openai:'relay', claude:'direct', github:'direct', telegram:'relay' };
    const yaml = buildChain({ ...options, template:'full', routes });
    expect(yaml).not.toContain('undefined');
    expect(yaml).toContain('GEOSITE,openai,openai');
    expect(yaml).toContain('GEOSITE,anthropic,claude');
    expect(yaml).toContain('"name":"openai","type":"select","proxies":["relay"');
    expect(yaml).toContain('"name":"claude","type":"select","proxies":["DIRECT"');
    expect(yaml).toContain('GEOSITE,google-gemini,ai');
    expect(yaml.indexOf('GEOSITE,google-gemini,ai')).toBeLessThan(yaml.indexOf('GEOSITE,google,google'));
    expect(yaml).toContain('GEOIP,telegram,telegram,no-resolve');
    expect(yaml).toContain('GEOSITE,github,github');
    routes.ai = 'direct';
    expect(routeFor(routes,'gemini')).toBe('direct');
    expect(routeFor(routes,'openai')).toBe('relay');
    delete routes.openai;
    expect(buildChain({ ...options, routes })).toContain('GEOSITE,openai,ai');
    expect(buildChain({ ...options, routes, template:'lite' })).not.toContain('GEOSITE,anthropic');
  });
  it('retains relay alternatives, exit sources and parent choices in Clash', () => {
    const warp = readSource({kind:'warp',text:'socks5://warp.test:40000'});
    const yaml = buildChain({...options, directRelay:true, exit:[warp,options.exit], routes:{claude:'relay'}});
    expect(yaml).toContain('store-selected: true');
    expect(yaml).toContain('"name":"relay","type":"select","proxies":["DIRECT","relay 1"]');
    expect(yaml).toContain('"name":"exit","type":"select","proxies":["exit 1","exit 2"]');
    expect(yaml).toContain('"name":"claude","type":"select","proxies":["relay","exit","DIRECT","ai"]');
    expect(yaml.match(/"dialer-proxy":"relay"/g)).toHaveLength(2);
    expect(() => buildChain({...options,exit:[warp,warp]})).toThrow();
    expect(buildChain({...options,relay:[],directRelay:true})).toContain('"proxies":["DIRECT"]');
  });
  it('orders route selectors, node sources and service groups without renumbering the active nodes', () => {
    const yaml = buildChain({...options, relay:[options.relay,manual('relay.test:4001')],
      exit:[options.exit,manual('warp.test:4002')], relayIndex:1, exitIndex:1,
      labels:{...labels,relay:'⏩ 中转线路',exit:'🏁 落地线路',relaySource:'中转',exitSource:'落地'}});
    const selectors = yaml.split('proxy-groups:')[1].split('rules:')[0].trim().split('  - ').map(s=>s.trim()).filter(Boolean).map(s=>JSON.parse(s.replace(/^- /,'')));
    expect(selectors.map(g=>g.name).slice(0,7)).toEqual(['⏩ 中转线路','🏁 落地线路','中转 1','中转 2','落地 1','落地 2','ai']);
    expect(selectors[0].proxies).toEqual(['中转 2','中转 1','DIRECT']);
    expect(selectors[1].proxies).toEqual(['落地 2','落地 1']);
    expect(selectors[6].proxies).toEqual(['🏁 落地线路','⏩ 中转线路','DIRECT']);
  });
  it.each(Object.keys(templates))('uses only the selected groups in %s', template => {
    const yaml = buildChain({ ...options, template, routes: { ai: 'direct' } });
    expect(yaml.match(/"type":"select"/g)).toHaveLength(4 + templates[template].length);
    expect(yaml.includes('"name":"ai","type":"select","proxies":["DIRECT","exit","relay"]')).toBe(template !== 'lite');
    expect(yaml.trim().endsWith('"MATCH,foreign"')).toBe(true);
  });
});
