<template>
  <aside class="clash-panel" aria-labelledby="preview-title">
    <header>
      <h2 id="preview-title">{{ tr('clash') }}</h2>
      <div class="modes" role="group" :aria-label="tr('clash')">
        <button :aria-pressed="!visual" @click="visual = false">YAML</button>
        <button :aria-pressed="visual" @click="visual = true">{{ tr('visual') }}</button>
      </div>
    </header>
    <template v-if="visual">
      <div class="stats">
        <div><b>{{ model.proxies.length }}{{ remote ? '+' : '' }}</b>{{ tr('nodeTotal') }}</div>
        <div><b>{{ groups.length }}</b>{{ tr('groupTotal') }}</div>
        <div><b>{{ model.rules.length }}</b>{{ tr('ruleTotal') }}</div>
      </div>
      <small v-if="remote">{{ tr('remoteNodes') }}</small>
      <div class="flow" aria-live="polite">
        <strong>{{ active }}</strong>
        <span :aria-label="tr('currentPath')">{{ path.join(' → ') }}</span>
        <button v-if="choices.size" @click="reset">{{ tr('resetTrial') }}</button>
      </div>
      <div class="content">
        <section v-for="section in sections" :key="section.id" :class="section.id">
          <h3>{{ tr(section.id+'Groups') }}</h3>
          <small>{{ tr(section.id+'Note') }}</small>
          <details v-for="group in section.groups" :key="group.name" class="group" :class="tone(group)">
            <summary>
              <strong>{{ group.name }}</strong>
              <span v-if="group.proxies">
                {{ selected(group) === group.proxies[0] ? tr('preferred') : tr('trial') }}
                <b>{{ shortName(group, selected(group)) }}</b>
              </span>
              <span v-else>{{ tr(group.use ? 'afterImport' : 'missingSource') }}</span>
            </summary>
            <div class="expanded">
              <small v-if="services[group.name]">{{ services[group.name] }}</small>
              <div v-if="group.proxies" class="choices" role="group" :aria-label="group.name">
                <button v-for="choice in group.proxies" :key="choice"
                  :aria-pressed="selected(group) === choice" @click="choose(section.id,group,choice)">
                  {{ shortName(group, choice) }}
                </button>
              </div>
              <small>{{ tr(group.proxies ? 'tryClash' : 'sourceNote') }}</small>
            </div>
          </details>
        </section>
      </div>
    </template>
    <template v-else>
      <small>{{ tr(ready ? 'masked' : 'guestStart') }}</small>
      <pre v-if="ready" tabindex="0">{{ yaml }}</pre>
    </template>
  </aside>
</template>

<script setup>
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { chainModel, previewYaml, categories } from '@/utils/chainConfig';

const props = defineProps({config:{type:Object, required:true},ready:Boolean});

const { t } = useI18n();
const tr = key => t('chain.' + key);
const visual = ref(true);
const model = computed(() => chainModel(props.config));
const yaml = computed(() => previewYaml(model.value));
const groups = computed(() => model.value.groups);
const remote = computed(() => Object.keys(model.value.providers).length > 0);
const services = computed(() => Object.fromEntries(Object.entries(categories).map(([key,items]) => [
  tr(key), Object.keys(items).filter(id => !props.config.routes[id]).map(tr).join(' · ')
])));
const sections = computed(() => {
  // The generated selectors start with the two routes, then one group per source.
  const end = 2 + props.config.relay.length + props.config.exit.length;
  return [
    {id:'route',groups:groups.value.slice(0,2)},
    {id:'source',groups:groups.value.slice(2,end)},
    {id:'rule',groups:groups.value.slice(end)}
  ];
});
const choices = ref(new Map());
const active = ref('');
function reset() {
  choices.value.clear();
  active.value = sections.value[2].groups[0].name;
}
watch(model, reset, {immediate:true});
function shortName(group, choice) {
  return choice.startsWith(group.name + ' · ') ? choice.slice(group.name.length + 3) : choice;
}
function tone(group) {
  const name = selected(group);
  if ([group.name,name].includes(props.config.labels.exit)) return 'exit';
  if ([group.name,name].includes(props.config.labels.relay)) return 'relay';
  return name === 'DIRECT' ? 'direct' : 'source';
}
const selected = group => choices.value.get(group.name) ?? group.proxies?.[0];
function choose(section,group,choice) {
  choices.value.set(group.name,choice);
  if (section !== 'source') active.value = group.name;
  else {
    const line = sections.value[0].groups.find(g => selected(g) === group.name);
    if (line) active.value = line.name;
  }
}
const path = computed(() => {
  const [relay,exit] = groups.value;
  const pick = name => selected(groups.value.find(g => g.name === name));
  let target = active.value;
  // A service can follow its parent, which in turn selects a route.
  if (target !== relay.name && target !== exit.name) target = pick(target);
  if (![relay.name,exit.name,'DIRECT'].includes(target)) target = pick(target);
  const hops = [tr('device')];
  for (const line of [relay,exit]) {
    if (target === 'DIRECT' || (line === exit && target !== exit.name)) continue;
    const source = selected(line);
    if (source !== 'DIRECT') {
      const node = groups.value.find(g => g.name === source);
      hops.push(node.proxies?.length > 1 ? shortName(node, selected(node)) : source);
    }
  }
  return [...hops,tr('site')];
});
</script>

<style scoped lang="scss">
.clash-panel {
  position:sticky; top:92px; max-height:calc(100dvh - 112px); min-width:0; display:flex; flex-direction:column;
  background:var(--paper); border:1px solid var(--line); border-radius:22px; padding:16px 18px 18px;
  overflow-wrap:anywhere; box-sizing:border-box;
}
header,.modes,.flow,.choices,summary { display:flex; align-items:center; gap:8px; }
header { justify-content:space-between; margin-bottom:16px; }
h2,h3 { margin:0; font-weight:600; font-size:18px; }
h3 { font-size:15px; }
small { display:block; margin-top:4px; font-size:12px; color:var(--muted); }
.modes { background:var(--soft); border-radius:13px; padding:4px; gap:0; }
button {
  font:inherit; font-size:13px; color:var(--muted); background:none; border:0;
  border-radius:9px; padding:7px 13px; cursor:pointer; max-width:100%;
}
button[aria-pressed=true] { color:var(--blue); background:var(--paper); box-shadow:0 1px 5px #2034591a; font-weight:600; }
.stats { display:grid; grid-template-columns:repeat(3,1fr); gap:8px; }
.stats div { background:var(--soft); text-align:center; padding:8px; font-size:12px; color:var(--muted); border-radius:12px; }
.stats b { display:block; font-size:21px; color:var(--ink); }
.flow { padding:12px 0; border-bottom:1px solid var(--line); font-size:13px; flex-wrap:wrap; }
.flow strong,.flow button { color:var(--blue); }
.flow button { padding:0; margin-left:auto; }
.content,pre { overflow:auto; scrollbar-width:thin; padding-right:4px; }
pre { white-space:pre-wrap; word-break:break-all; font:13px/1.65 monospace; padding:14px; background:var(--soft); border-radius:12px; margin-bottom:0; }
section { margin-top:14px; }
.group {
  --tone:var(--ink); margin-top:7px; border-radius:11px;
  background:color-mix(in srgb,var(--tone) 5%,var(--paper));
  border:1px solid color-mix(in srgb,var(--tone) 22%,var(--paper));
  &.relay { --tone:var(--blue); }
  &.exit { --tone:#7747bd; }
  &.source { background:var(--paper); border-color:var(--line); }
}
summary { list-style:none; cursor:pointer; min-height:46px; padding:8px 12px; }
summary::-webkit-details-marker { display:none; }
summary::before { content:''; width:6px; height:6px; border:solid currentColor; border-width:1.5px 1.5px 0 0; transform:rotate(45deg); flex:none; margin-right:4px; }
[open] summary::before { transform:rotate(135deg); }
summary strong { font-weight:550; }
summary span { margin-left:auto; font-size:12px; color:var(--muted); text-align:right; max-width:62%; }
summary b { margin-left:4px; font-size:13px; font-weight:550; color:var(--tone); }
.expanded { padding:0 12px 12px; }
.choices { flex-wrap:wrap; gap:6px; padding:5px 0; }
.choices button { border:1px solid var(--line); background:var(--paper); }
.choices [aria-pressed=true] { border-color:currentColor; }
@media(max-width:1199px) {
  .clash-panel { position:static; max-height:none; padding:14px; }
  .content { padding:0; overflow:visible; }
  summary { padding:8px; }
  .modes button { padding-inline:9px; }
}
</style>
