import { onActivated, onDeactivated, ref, watch } from 'vue';
import { useDocumentVisibility } from '@vueuse/core';
import request from '@/api/request';

const refreshMs = 60000;

export function useOnlineDevices(scope) {
  const personal = scope === 'account';
  const active = ref(false);
  const visibility = useDocumentVisibility();
  const count = ref(null);
  const updated = ref(0);
  onActivated(() => {
    // Both pages already fetch their main data on return after a long absence.
    if (updated.value && Date.now() - updated.value >= refreshMs) updated.value = Date.now();
    active.value = true;
  });
  onDeactivated(() => { active.value = false; });

  function update(data) {
    const supported = Object.hasOwn(data, 'online_devices');
    // Only older account responses have a device count under a different name.
    const raw = supported ? data.online_devices : personal ? data.online_count ?? data.alive_ip : null;
    const value = typeof raw === 'string' && raw.trim() ? Number(raw) : raw;
    count.value = Number.isSafeInteger(value) && value >= 0
      ? (data.online_devices_partial ? '≥' + value : value) : null;
    updated.value = supported ? Date.now() : 0;
  }

  watch([active, visibility, updated], ([shown, state, last], _, onCleanup) => {
    if (!shown || state !== 'visible' || !last) return;
    const controller = new AbortController();
    const { signal } = controller;
    const refresh = async () => {
      try {
        const result = await request({
          url: personal ? '/user/getSubscribe' : '/guest/server/fetch',
          method: 'get', params: { devices_only: 1 }, signal
        });
        if (!signal.aborted) update(personal ? result.data : result);
      } catch {
        if (signal.aborted) return;
        count.value = null;
        timer = setTimeout(refresh, refreshMs);
      }
    };
    let timer = setTimeout(refresh, Math.max(0, last + refreshMs - Date.now()));
    onCleanup(() => { clearTimeout(timer); controller.abort(); });
  });

  return { count, update };
}
