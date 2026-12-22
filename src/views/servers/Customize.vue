<template>
  <div class="custom-page" :class="{previewing:showPreview}">
    <div class="switcher templates" role="group" :aria-label="tr('title')">
      <button :aria-pressed="!showPreview" @click="showPreview = false">{{ tr('title') }}</button>
      <button :aria-pressed="showPreview" @click="showPreview = true">{{ tr('clash') }}</button>
    </div>
    <section class="builder" :aria-busy="pending || saving">
      <div ref="canvas" class="canvas" :inert="pending" :class="{ moving: drag?.active }">
        <header class="bar">
          <div class="routing"><h2>{{ tr('title') }}</h2><small>{{ tr('drag') }}</small></div>
          <div class="templates" role="group" :aria-label="tr('template')">
            <button v-for="key in Object.keys(templates)" :key="key" :aria-pressed="profile.template === key"
              @click="profile.template = key">{{ tr(key) }}</button>
          </div>
          <button class="plain secondary" @click="editRule('')"><IconPlus />{{ tr('addDomain') }}</button>
        </header>
        <div class="network" :class="{ bypassed:profile.directRelay }">
          <div class="origin direct" data-lane="direct"><IconDeviceDesktop /><div>{{ tr('device') }}<small>{{ tr('levelOne') }}</small></div></div>
          <section v-for="lane in ['relay','exit']" :key="lane" class="stage" :class="[lane,{ over: drag?.target === lane }]" :data-lane="lane">
            <h3><component v-if="icons[lane]" :is="icons[lane]" class="line-icon" aria-hidden="true" />{{ lineName(lane) }}<small>{{ tr('levelTwo') }}</small>
              <button v-if="sources(lane).every(configured)" class="plain add" @click="editSource(lane,-1)"><IconPlus />{{ tr(lane === 'relay' ? 'addRelay' : 'addExit') }}</button>
            </h3>
            <div v-for="(source,index) in sources(lane)" :key="index" :data-index="index" class="stop" :class="{ selected: isDefault(lane,index) }">
              <template v-if="configured(source)">
                <IconGripVertical class="grip" @pointerdown="startDrag($event, {lane,index,text:summary(source)})" />
                <label><input type="radio" :name="lane" :checked="isDefault(lane,index)" @change="prefer(lane,index)" />
                  <span>{{ summary(source) }}<small v-if="members(source).length > 1">{{ tr('count',{n:members(source).length}) }}</small></span>
                </label>
                <button class="plain edit" :aria-label="tr('edit')+' '+summary(source)" @click="editSource(lane,index)">{{ tr('edit') }}</button>
                <select v-if="members(source).length > 1" class="member" :aria-label="tr('defaultMember',{group:summary(source)})"
                  :value="source.nodeIndex ?? 0" @change="source.nodeIndex = Number($event.target.value)">
                  <option v-for="(name,i) in members(source)" :key="i" :value="i">{{ name }}</option>
                </select>
              </template>
              <button v-else class="empty-source" @click="editSource(lane,index)"><IconPlus />{{ tr(lane === 'relay' ? 'addRelay' : 'addExit') }}</button>
            </div>
            <label v-if="lane === 'relay'" class="bypass"><input type="radio" name="relay" :checked="profile.directRelay" @change="profile.directRelay=true" />{{ tr('bypass') }}</label>
          </section>
        </div>
        <div class="board">
          <section v-for="lane in lanes" :key="lane" class="lane" :class="[lane, { over: drag?.target === lane }]" :data-lane="lane">
            <h4><component v-if="icons[lane]" :is="icons[lane]" class="line-icon" aria-hidden="true" />{{ tr(lane === 'relay' && profile.directRelay ? 'bypassDefault' : lane+'Default') }}<span>{{ tr('groupCount',{n:assigned[lane].length}) }}</span></h4>
            <div class="path">{{ pathFor(lane) }}</div>
            <div class="leaves">
              <button v-for="key in assigned[lane]" :key="key" class="leaf" :data-rule="key" @click="editRule(key)"
                @pointerdown="startDrag($event, { key, text: ruleName(key) })">
                <IconGripVertical class="grip" /><span>{{ ruleName(key) }}
                  <small v-if="categories[key]">{{ examples(key) }}</small>
                </span>
                <small v-if="categories[key]">{{ tr('serviceCount', {n:following(key).length}) }} ›</small>
                <small v-else-if="parents[key]">{{ tr(parents[key]) }}</small>
              </button>
              <div v-if="!assigned[lane].length" class="empty">{{ tr('drop') }}</div>
            </div>
          </section>
        </div>
      </div>
      <div v-if="drag?.active" class="ghost" :style="{left:drag.x+'px',top:drag.y+'px'}">{{ drag.text }}</div>
      <footer class="bar">
        <div class="notes" role="status">
          <strong v-if="problem || notice || loadFailed || udp">{{ tr(problem || notice || (loadFailed ? 'failed' : 'udp')) }}</strong>
          <span v-else>{{ tr('ready') }}</span>
          <small>{{ tr(demo || usesExamples ? 'demo' : guest ? 'guestNote' : 'storage') }}</small>
        </div>
        <button class="plain secondary" :disabled="!ready" @click="download"><IconDownload />{{ tr('download') }}</button>
        <template v-if="saved">
          <a class="plain secondary" :href="importUrl"><IconExternalLink />{{ tr('import') }}</a>
          <button class="primary" @click="copyLink"><IconCopy />{{ tr(copied ? 'copied' : 'copy') }}</button>
        </template>
        <button v-else class="primary" :disabled="!guest && (!ready || saving || loadFailed)" @click="publish"><IconLink />{{ tr(saving ? 'saving' : url ? 'update' : 'generate') }}</button>
      </footer>
      <input v-if="manualCopy && saved" class="link" readonly :value="url" :aria-label="tr('url')" @focus="$event.target.select()" />
    </section>
    <ClashPreview v-if="!pending" :config="chainOptions" :ready="ready" />
    <dialog ref="dialog" aria-labelledby="edit-title" @close="editor = null" @click.self="dialog.close()">
      <form v-if="editor" autocomplete="off" @submit.prevent="commit">
        <h2 id="edit-title">{{ editorTitle }}</h2>
        <template v-if="editor.source">
          <label>{{ tr('source', {role:tr(editor.lane)}) }}
            <select v-model="editor.source.kind">
              <option v-for="kind in sourceKinds" :key="kind" :value="kind">{{ tr(kind) }}</option>
            </select>
          </label>
          <label v-if="editor.source.kind === 'own'">{{ tr('own') }}
            <select v-model="editor.source.name">
              <option value="" disabled>{{ tr(nodes.length ? 'choose' : 'none') }}</option>
              <option v-for="node in nodes" :key="node.id" :value="node.name">{{ nodeLabel(node) }} · {{ node.type }}</option>
            </select>
          </label>
          <label v-else-if="editor.source.kind === 'url'">{{ tr('url') }}
            <input v-model.trim="editor.source.url" type="url" placeholder="https://…" spellcheck="false" />
            <small>{{ tr('urlHint') }}</small>
          </label>
          <label v-else>{{ tr(editor.source.kind === 'warp' ? 'warpEndpoint' : 'manual') }}
            <textarea v-model="editor.source.text" rows="4" spellcheck="false" placeholder="socks5://user:pass@host:1080&#10;http://user:pass@host:8080" />
            <small>{{ tr(editor.source.kind === 'warp' ? 'warpHint' : 'manualHint') }}</small>
          </label>
          <label v-if="editor.source.kind !== 'own'">{{ tr('alias') }}<input v-model.trim="editor.source.alias" maxlength="40" /></label>
          <label v-if="!isDefault(editor.lane,editor.index)" class="check"><input type="checkbox" v-model="editor.first" />{{ tr('makeFirst') }}</label>
        </template>
        <template v-else>
          <label v-if="editor.domain !== undefined">{{ tr('domain') }}<input v-model.trim="editor.domain" spellcheck="false" placeholder="example.com" /></label>
          <label>{{ tr('policy') }}
            <select v-model="editor.target">
              <option v-if="parents[editor.key]" value="">{{ tr('follow', {group:tr(parents[editor.key])}) }}</option>
              <option v-for="lane in lanes" :key="lane" :value="lane">{{ lineName(lane) }}</option>
            </select>
          </label>
          <fieldset v-if="editor.children" class="services">
            <legend>{{ tr('subRules') }}</legend>
            <label v-for="(_, key) in editor.children" :key="key">
              <span>{{ tr(key) }}</span>
              <select v-model="editor.children[key]" :data-service="key" :class="{ custom: editor.children[key] }">
                <option value="">{{ tr('follow', {group:tr(editor.key)}) }}</option>
                <option v-for="lane in lanes" :key="lane" :value="lane">{{ lineName(lane) }}</option>
              </select>
            </label>
          </fieldset>
        </template>
        <small v-if="editError" role="alert">{{ editError }}</small>
        <div class="buttons">
          <button v-if="canRemove" type="button" class="remove" @click="removeItem">{{ tr('remove') }}</button>
          <button type="button" class="secondary" @click="dialog.close()">{{ tr('cancel') }}</button>
          <button class="primary" :disabled="!!editError || (editor.source && parse(editor.source).error === 'empty')">{{ tr('apply') }}</button>
        </div>
      </form>
    </dialog>
  </div>
</template>

<script setup>
import { computed, ref, onMounted, watch, nextTick } from 'vue';
import { useI18n } from 'vue-i18n';
import { IconDeviceDesktop, IconArrowBigRightLinesFilled, IconFlagFilled, IconPlus, IconGripVertical,
  IconDownload, IconLink, IconCopy, IconExternalLink } from '@tabler/icons-vue';
import { getSubscribe } from '@/api/dashboard';
import { fetchSubscribedNodes, fetchChain, saveChain } from '@/api/servers';
import ClashPreview from './ClashPreview.vue';
import { useRoute, onBeforeRouteLeave } from 'vue-router';
import { loginPromptOpen, chainLogin } from '@/router';
import { useAuthStore } from '@/stores';
import { formatNodeName, nodeLabel } from '@/utils/formatters';
import { buildChain, categories, parents, routeFor, readSource, sameSource, templates, validDomain } from '@/utils/chainConfig';
import { useChainMap } from './useChainMap';

const { t } = useI18n();
const showPreview = ref(useRoute().query.preview === 'clash');
const tr = (key, values) => t('chain.' + key, values);
const lanes = ['direct','relay','exit'];
const icons = {relay: IconArrowBigRightLinesFilled, exit: IconFlagFilled};
const lineName = lane => tr(lane === 'direct' ? lane : lane+'Line');
const own = (name = '') => ({kind:'own', name});
// MainBoard remounts this view on account changes.
const guest = !useAuthStore().isLoggedIn;
const blank = name => guest ? {kind:'url',url:'',alias:''} : own(name);
const demoSources = import.meta.env.CHAIN_EXAMPLES;
const profile = ref({...(demoSources || {relays:[blank()], exits:[blank()]}), directRelay:false, template:'standard', domains:[], routes:{}});
function restore({exit, ...savedProfile}) {
  return { directRelay:false, ...savedProfile, exits:savedProfile.exits || [exit] };
}
const sources = lane => lane === 'relay' ? profile.value.relays : profile.value.exits;
const configured = s => !!(s.kind === 'own' ? s.name : s.kind === 'url' ? s.url : s.text);
const preferredIndex = lane => profile.value[lane+'Index'] ?? 0;
const isDefault = (lane,index) => index === preferredIndex(lane) && !(lane === 'relay' && profile.value.directRelay);
function prefer(lane,index) {
  profile.value[lane+'Index'] = index;
  if (lane === 'relay') profile.value.directRelay = false;
}
function pathFor(lane) {
  const path = [tr('device')];
  const hop = role => {
    const source = sources(role)[preferredIndex(role)];
    if (!configured(source)) return tr(role);
    const list = members(source);
    return list.length > 1 ? list[source.nodeIndex ?? 0] : summary(source);
  };
  if (lane !== 'direct' && !profile.value.directRelay) path.push(hop('relay'));
  if (lane === 'exit') path.push(hop('exit'));
  return [...path,tr('site')].join(' → ');
}
const nodes = ref([]), subscription = ref(''), pending = ref(!guest), loadFailed = ref(false);
const url = ref(''), lastSaved = ref(''), saving = ref(false), copied = ref(false), manualCopy = ref(false);
const serialized = computed(() => JSON.stringify(profile.value));
const initial = serialized.value;
onBeforeRouteLeave(to => {
  if (guest && to.name === 'Login') chainLogin.draft = serialized.value === initial ? '' : serialized.value;
});
const saved = computed(() => !!url.value && lastSaved.value === serialized.value);
const demo = computed(() => subscription.value.includes('.zinc-demo.invalid/'));
const importUrl = computed(() => 'clash://install-config?url=' + encodeURIComponent(url.value) + '&name=ZINC%20NET');
const notice = ref('');
watch(serialized, () => { notice.value = ''; copied.value = manualCopy.value = false; });
const assigned = computed(() => {
  const {domains,template,routes} = profile.value;
  const result = {direct:[], relay:[], exit:[]};
  for (const key of domains) result[routeFor(routes,key)].push(key);
  for (const parent of templates[template]) {
    result[routeFor(routes,parent)].push(parent);
    for (const key of Object.keys(categories[parent])) {
      if (routes[key]) result[routes[key]].push(key);
    }
  }
  return result;
});
const following = key => Object.keys(categories[key]).filter(id => !profile.value.routes[id]);
function examples(key) {
  const items = following(key);
  return items.slice(0, 3).map(id => tr(id)).join(' · ') + (items.length > 3 ? ' …' : '');
}
const ruleName = key => key.includes('.') ? key : tr(key);
function summary(source) {
  if (source.kind === 'url' && !source.url) return tr('addNode');
  if (source.kind === 'own') return source.name ? formatNodeName(source.name).label.replace(/[｜|][\d.]+倍/g, '') : tr(pending.value ? 'pending' : 'choose');
  if (source.alias) return source.alias;
  if (source.kind === 'warp') return tr('warp');
  return source.kind === 'url' ? tr('url') : tr('count', {n:source.text.split('\n').filter(x=>x.trim()).length});
}
const demoNames = import.meta.env.CHAIN_NODE_NAMES;
function parse(source) {
  if (source.kind === 'own' && !nodes.value.some(n => n.name === source.name)) return {error:'choose'};
  const result = readSource(source,subscription.value);
  if (result.nodes) {
    result.nodeIndex = source.nodeIndex ?? 0;
    const seen = new Set();
    result.members = result.nodes.map((node,i) => {
      const name = demoNames?.[node.server] || tr('member',{n:i+1});
      if (seen.has(name)) return name + ' (' + (i+1) + ')';
      seen.add(name);
      return name;
    });
    if (result.nodes.some(node => demoNames?.[node.server])) result.nodeNames = result.members;
  }
  return {...result, alias:configured(source) ? summary(source) : ''};
}
const parsedSources = computed(() => new Map([...profile.value.relays,...profile.value.exits].map(s => [s,parse(s)])));
const members = source => parsedSources.value.get(source)?.members || [];
const parsed = computed(() => ({
  relay:profile.value.relays.filter(s=>!profile.value.directRelay || configured(s)).map(s=>parsedSources.value.get(s)),
  exit:profile.value.exits.map(s=>parsedSources.value.get(s))
}));
const usesExamples = computed(() => demoSources && [...profile.value.relays,...profile.value.exits].some(s => s.text?.includes('.zinc-demo.invalid:')));
const udp = computed(() => ['hysteria','hysteria2','tuic'].includes(nodes.value.find(n=>n.name===parsed.value.exit[preferredIndex('exit')].name)?.type));
const problem = computed(() => {
  if (pending.value) return 'pending';
  const {relay, exit} = parsed.value;
  const all = [...relay, ...exit];
  if (all.some(s => s.error)) return guest ? 'guestStart' : nodes.value.length ? 'choose' : 'unavailable';
  if (all.some((s,i) => all.slice(0,i).some(r => sameSource(s,r)))) return 'duplicate';
  if (!profile.value.directRelay && udp.value && relay[preferredIndex('relay')].nodes?.every(n=>n.type==='http')) return 'noUdp';
  return '';
});
const ready = computed(() => !problem.value);
const dialog = ref(null), editor = ref(null);
const sourceKinds = computed(() => [ ...(guest ? [] : ['own']), 'url', 'manual', ...(editor.value?.lane === 'exit' ? ['warp'] : []) ]);
const editorTitle = computed(() => {
  const e = editor.value;
  if (e.source) return e.index < 0 ? tr(e.lane === 'relay' ? 'addRelay' : 'addExit') : tr('node',{role:tr(e.lane)});
  return e.key ? ruleName(e.key) : tr('addDomain');
});
const canRemove = computed(() => {
  const e = editor.value;
  return e.source ? e.index >= 0 && sources(e.lane).length > 1 : e.key && e.domain !== undefined;
});
const editError = computed(() => {
  const e = editor.value;
  if (!e) return '';
  if (e.source) {
    const source = parse(e.source);
    if (source.error === 'empty') return '';
    if (source.error) return tr(source.error, {line:source.line});
    const others = ['relay','exit'].flatMap(lane => sources(lane).filter((_,i) => lane !== e.lane || i !== e.index).map(parse));
    if (others.some(r=>sameSource(source,r))) return tr('duplicate');
  } else if (e.domain !== undefined) {
    const key = e.domain.toLowerCase();
    if (!validDomain(key) || key !== e.key && profile.value.domains.includes(key)) return tr('invalidDomain');
  }
  return '';
});
async function openEditor(value) {
  editor.value = value;
  await nextTick();
  dialog.value.showModal();
}
function editSource(lane,index) {
  const source = sources(lane)[index];
  const next = nodes.value.find(n => ![...profile.value.relays,...profile.value.exits].some(s=>s.name===n.name));
  openEditor({lane, index, source:{text:'',url:'',alias:'',...blank(next?.name),...source}});
}
function editRule(key) {
  const routes = profile.value.routes;
  const children = categories[key] && Object.fromEntries(Object.keys(categories[key]).map(id => [id, routes[id] || '']));
  openEditor({key, children, domain: !key || key.includes('.') ? key : undefined, target:routeFor(routes,key)});
}
function removeItem() {
  const e = editor.value, p = profile.value;
  if (e.source) {
    const index = preferredIndex(e.lane);
    sources(e.lane).splice(e.index,1);
    if (e.index <= index) p[e.lane+'Index'] = e.index === index ? 0 : index - 1;
  }
  else { p.domains.splice(p.domains.indexOf(e.key),1); delete p.routes[e.key]; }
  dialog.value.close();
}
function commit() {
  if (editError.value) return;
  const e = editor.value, p = profile.value;
  if (e.source) {
    const {kind,name,url,text,alias} = e.source;
    // Keep inactive fields (including previously pasted credentials) out of the saved profile.
    const source = kind === 'own' ? own(name) : kind === 'url' ? {kind,url,alias} : {kind,text,alias};
    if (source.text && source.text === sources(e.lane)[e.index]?.text && e.source.nodeIndex) {
      source.nodeIndex = e.source.nodeIndex;
    }
    const list = sources(e.lane);
    const index = e.index < 0 ? list.length : e.index;
    list.splice(index,1,source);
    if (e.first) prefer(e.lane,index);
  } else {
    const key = e.domain?.toLowerCase() || e.key;
    if (e.domain !== undefined && key !== e.key) {
      if (e.key) { p.domains.splice(p.domains.indexOf(e.key),1); delete p.routes[e.key]; }
      p.domains.push(key);
    }
    for (const [id, route] of Object.entries({[key]:e.target, ...e.children})) {
      if (route) p.routes[id] = route;
      else delete p.routes[id];
    }
  }
  dialog.value.close();
}
const { canvas,drag,startDrag } = useChainMap(profile,sources);

onMounted(async () => {
  const draft = chainLogin.draft;
  chainLogin.draft = null;
  if (guest) {
    if (draft) profile.value = restore(JSON.parse(draft));
    return;
  }
  const [account,list,stored] = await Promise.allSettled([getSubscribe(),fetchSubscribedNodes(),fetchChain()]);
  subscription.value = account.value?.data?.subscribe_url || '';
  if (subscription.value && Array.isArray(list.value?.data)) nodes.value = list.value.data.filter(n=>n.name);
  const data = stored.value?.data;
  if (data?.profile) {
    profile.value = restore(data.profile);
    url.value = data.url ? new URL(data.url,location.origin).href : '';
    lastSaved.value = data.profile.exits ? serialized.value : '';
  } else if (!demoSources) {
    const [first,...others] = nodes.value;
    profile.value.relays = [blank(first?.name)];
    profile.value.exits[0] = blank((others.find(n=>n.machine_id!==first.machine_id) || others[0])?.name);
  }
  if (draft) profile.value = restore(JSON.parse(draft));
  loadFailed.value = !data;
  pending.value = false;
});
const chainOptions = computed(() => {
  const labels = Object.fromEntries([...templates.full,...Object.keys(parents)].map(key=>[key,tr(key)]));
  labels.relaySource = tr('relay');
  labels.exitSource = tr('exit');
  labels.relay = '⏩ ' + lineName('relay');
  labels.exit = '🏁 ' + lineName('exit');
  return {...profile.value,...parsed.value,labels};
});
function generate() {
  return buildChain(chainOptions.value);
}
async function publish() {
  if (guest) { loginPromptOpen.value = true; return; }
  if (!ready.value || saving.value) return;
  const snapshot = serialized.value;
  saving.value = true;
  try {
    const response = await saveChain(snapshot,generate());
    if (!response.data?.url) throw new Error('Missing subscription');
    url.value = new URL(response.data.url,location.origin).href;
    lastSaved.value = snapshot;
    if (saved.value) notice.value = 'published';
  } catch { notice.value = 'failed'; }
  finally { saving.value = false; }
}
async function copyLink() {
  try { await navigator.clipboard.writeText(url.value); copied.value = true; setTimeout(()=>copied.value=false,2000); }
  catch { manualCopy.value = true; }
}
function download() {
  if (!ready.value) return;
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([generate()],{type:'application/yaml'}));
  link.download = 'ZINC-NET-' + profile.value.template + '.yaml';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),1000);
}
</script>

<style scoped lang="scss">
:global(.view-wrapper:has(> .custom-page)) { --page-limit: 1840px; }
.custom-page {
  display:grid; grid-template-columns:minmax(686px,1.32fr) minmax(0,1fr); gap:20px;
  align-items:start; padding:8px 0 24px;
  --blue: var(--theme-color); --line: rgba(var(--text-color-rgb),.12); --muted: var(--secondary-text-color);
  --paper: var(--card-background); --ink: var(--text-color); --soft: rgba(var(--text-color-rgb),.05);
  color: var(--ink); font-size: 14px; line-height: 1.45;
}
.builder { min-width:0; container:workspace / inline-size; border: 1px solid var(--line); background: var(--paper); border-radius: 22px; overflow: clip; }
h2,h3,h4 { margin: 0; display: flex; align-items: center; gap: 8px; font-weight: 600; }
h2 { font-size: 18px; svg { color: var(--blue); } }
button,a { display: inline-flex; align-items: center; justify-content: center; gap: 6px; cursor: pointer; color: inherit; font: inherit; border: 0; border-radius: 10px; background: none; text-decoration: none; padding: 9px 12px; }
svg:not(.wires) { width: 19px; height: 19px; flex: none; }
button:disabled { opacity: .5; cursor: default; }
:focus-visible { outline: 2px solid var(--blue); outline-offset: 2px; }
.bar { display:flex; align-items:center; flex-wrap:wrap; gap: 10px; padding: 16px 24px; }
header { border-bottom: 1px solid var(--line); h2 { margin-right: auto; } }
.templates { display: flex; padding: 4px; border-radius: 14px; background: var(--soft); button { padding: 6px 16px; color: var(--muted); } }
.switcher { display:none; }
@media (max-width:1199px) {
  .custom-page { grid-template-columns:minmax(0,1fr); gap:12px; }
  .switcher { display:flex; background:var(--soft); button { flex:1; padding:9px 3px; } }
  .previewing .builder,.custom-page:not(.previewing) .clash-panel { display:none; }
}
.templates [aria-pressed=true] { color: var(--blue); background: var(--paper); box-shadow: 0 1px 5px #2034591a; font-weight:600; }
header > span { color:var(--muted); font-size:13px; }
.canvas { --space:clamp(30px,3.5cqi,52px); }
.network,.board { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:var(--space); padding:0 24px 24px; }
.network {
  padding:22px 24px 32px;
  background:radial-gradient(circle,rgba(var(--text-color-rgb),.1) .9px,transparent 1px) center / 18px 18px,rgba(var(--theme-color-rgb),.018);
}
.stage,.origin,.lane {
  --tone:var(--blue); --tint:color-mix(in srgb,var(--tone) 5%,var(--paper)); --edge:color-mix(in srgb,var(--tone) 23%,var(--paper));
  min-width:0; border-radius:16px; background:var(--tint); border:1px solid var(--edge);
  &.direct { --tone:var(--ink); --edge:var(--line); --tint:var(--soft); } &.exit { --tone:#7747bd; }
  &.over { outline:2px dashed var(--tone); background:color-mix(in srgb,var(--tone) 12%,var(--paper)); }
}
.origin,.stage { position:relative; background:var(--paper); box-shadow:0 3px 12px #22395108; }
.origin { justify-self:center; width:100%;  min-height:90px; display:flex; gap:10px; align-items:center; justify-content:center; font-size:16px; font-weight:600; color:var(--tone); }
.origin svg:not(.wires) { width:27px; height:27px; }
.stage {
  padding:12px; display:grid; align-content:start; gap:6px; accent-color:var(--tone);
  &::before,&::after { content:''; position:absolute; top:50%; right:calc(100% + 6px); color:var(--tone); }
  &::before { border-top:2px solid; width:calc(var(--space) - 12px); }
  &::after { width:8px; height:8px; border:solid currentColor; border-width:2px 2px 0 0; transform:translateY(-40%) rotate(45deg); }
  h3 { margin:0 4px 4px; color:var(--tone); font-size:16px; min-height:32px; }
  label { cursor:pointer; display:flex; gap:9px; align-items:center; flex:1; min-width:0; min-height:36px; }
  input { margin:0; width:16px; height:16px; flex:none; }
}
.add,.edit { color:var(--tone); font-size:13px; padding:6px; margin-left:auto; gap:3px; white-space:nowrap; svg:not(.wires) { width:16px; height:16px; } }
.stop,.leaf,.empty { display:flex; gap:6px; align-items:center; border:1px solid var(--line); border-radius:10px; padding:5px 8px; min-width:0; background:var(--paper); }
.stop span,.leaf span { min-width:0; flex:1; overflow-wrap:anywhere; text-align:left; }
.stop { flex-wrap:wrap; }
.stop .member { flex-basis:100%; min-width:0; font-size:13px; padding:6px 8px; }
.stop.selected { background:var(--tint); border-color:var(--edge); }
.empty-source { width:100%; color:var(--tone); font-weight:500; }
.bypass { padding-left:34px; color:var(--muted); font-size:13px; }
.bypass:has(:checked) { color:var(--tone); }
.grip { color:var(--muted); opacity:.65; touch-action:none; cursor:grab; }
.routing { margin-right:auto; }

.origin small,.stage small { font-size:12px; font-weight:400; margin:0; }
.lane {
  position:relative; padding:14px; border-top:3px solid var(--tone);
  &::before { content:''; position:absolute; height:32px; border-left:2px dotted var(--tone); top:-35px; left:50%; }
  &::after { content:''; position:absolute; width:8px; height:8px; background:var(--tone); border-radius:50%; top:-6px; left:calc(50% - 3px); }
}
.leaf span { font-weight:600; }
.leaf span small { overflow:hidden; text-overflow:ellipsis; font-weight:400; }

h4 { color:var(--tone); font-size:16px; span { margin-left:auto; font-size:13px; font-weight:500; } }
.line-icon.tabler-icon { width:23px; height:23px; }
.stage .add,.stage .edit,.stage .empty-source { color:var(--ink); }
.stage h3 { flex-wrap:wrap; }
.network.bypassed .relay { border-style:dashed; --tone:var(--muted); }
.network.bypassed .relay::before { border-style:dashed; border-width:2px 0 0; }
.path { overflow-wrap:anywhere; color:var(--muted); margin:5px 0 13px; font-size:13px; }
.leaves { display:grid; gap:7px; }
.leaf,.empty { min-height:42px; padding:8px 10px; }
.leaf { cursor:grab; touch-action:none; user-select:none; &:hover { border-color:var(--tone); } }
.leaf small { color:var(--muted); font-size:12px; margin:0; white-space:nowrap; }
.empty { border-style:dashed; justify-content:center; color:var(--muted); background:transparent; }
.ghost { position:fixed; z-index:2000; transform:translate(-50%,-65%); pointer-events:none; padding:10px 18px; background:var(--paper); color:var(--blue); border-radius:12px; box-shadow:0 6px 28px #192e5630; border:1px solid currentColor; }
footer { border-top:1px solid var(--line); }
.notes { flex:1; min-width:200px; }
small { display:block; margin-top:4px; color:var(--muted); font-size:13px; }
.primary { color:white; background:var(--theme-color); font-weight:600; padding-inline:18px; }
.secondary { border:1px solid var(--line); background:var(--paper); }
.secondary:hover,.plain:hover { background:var(--soft); }
.primary:enabled:hover { filter:brightness(1.1); }
dialog { margin:auto; padding:0; width:min(440px,92vw); border:1px solid var(--line); border-radius:20px; background:var(--paper); color:var(--ink); box-shadow:0 18px 100px #0e153a30; }
dialog::backdrop { background:#10162c52; }
form { display:grid; gap:18px; padding:24px; label { display:grid; gap:6px; min-width:0; } }
form input:not([type=checkbox]),.link,textarea,select { font:inherit; color:inherit; padding:10px 12px; background:var(--paper); border:1px solid var(--line); border-radius:10px; width:100%; box-sizing:border-box; }
.services {
  border:0; padding:0 3px; margin:0 -3px; min-width:0; max-height:46dvh; overflow:auto; overscroll-behavior:contain;
  legend { color:var(--muted); font-size:13px; padding:0 0 6px; }
  label { grid-template-columns:minmax(0,1fr) minmax(120px,46%); align-items:center; padding:6px 0; border-top:1px solid var(--line); }
  span { overflow-wrap:anywhere; }
  select { min-width:0; padding:8px; font-size:14px; background:var(--soft); border-color:transparent; }
  select.custom { color:var(--blue); border-color:currentColor; }
  option { background:var(--paper); color:var(--ink); }
}
.check,.buttons { display:flex; align-items:center; gap:8px; }
.buttons { justify-content:flex-end; }
.remove,[role=alert] { color:#ce4747; margin-right:auto; }
.link { margin:0 3% 18px; max-width:94%; }
:global(body.dark-theme .custom-page) { --blue:#96b6ff; }

:global(body.dark-theme .custom-page .exit) { --tone:#c2a5ff; }
@container workspace (width < 840px) {
  .bar { padding:14px; gap:8px; }
  .canvas { --space:26px; }
  .board { padding:0 12px 16px; }
  .network { padding:18px 12px 32px; }
  .origin { font-size:14px; }
  .network,.board { grid-template-columns:minmax(0,.74fr) repeat(2,minmax(0,1fr)); }
  .stage .add { font-size:12px; padding-inline:0; }

  .stage .line-icon.tabler-icon { width:19px; }
  .leaf small { font-size:11px; }
  h4 { flex-wrap:wrap; }
  .stage,.lane { padding:9px; }
  .stage h3,h4 { font-size:14px; gap:4px; }
  .stop,.leaf { font-size:13px; gap:3px; padding-inline:6px; }
  .bypass { padding-left:29px; }
  .path { font-size:12px; }
  .notes { flex-basis:100%; margin-bottom:6px; }
  footer button,footer a { flex:1; padding-inline:6px; }
}
@container workspace (width < 680px) {
  .network { grid-template-columns:1fr; gap:26px; padding:12px 16px 16px; }
  .origin div { display:flex; align-items:center; gap:6px; }
  .lane::before,.lane::after { display:none; }
  header button { padding:8px; font-size:13px; }
  header .plain svg { display:none; }
  .origin { min-height:38px; max-width:200px; flex-direction:row; border-radius:12px; }
  .origin svg:not(.wires) { width:19px; height:19px; }
  .stage::before,.stage::after { top:-6px; left:50%; right:auto; }
  .network.bypassed .relay::before { border-width:0 0 0 2px; }
  .stage::before { top:-22px; width:0; height:16px; border:0; border-left:2px solid; }
  .stage::after { transform:translate(-40%,-100%) rotate(135deg); width:6px; height:6px; }
  .board { grid-template-columns:1fr; gap:14px; padding-top:10px; }
  .lane { padding:12px; }
  .board .direct { order:1; }
  .leaves { grid-template-columns:repeat(auto-fit,minmax(min(215px,100%),1fr)); gap:6px; }
  .leaf { touch-action:pan-y; }
  .leaf .grip { padding:8px 2px; box-sizing:content-box; }
  .leaf,.empty { min-height:38px; max-width:100%; padding:6px; gap:4px; }
  .path { margin:3px 0 9px; }
  .templates { order:3; width:100%; button { flex:1; padding:6px 4px; } }
  .bar h2 { font-size:16px; }
  .routing { display:contents; }
  .routing small { order:2; width:100%; margin:0; }
  .routing h2 { margin-right:auto; }
  footer .secondary,footer .primary { font-size:13px; white-space:nowrap; svg {display:none;} }
  form { padding:18px; } form input,form select,form textarea { font-size:16px; }
}
@media (max-width:768px) { .custom-page {padding:4px 0;} }
</style>
