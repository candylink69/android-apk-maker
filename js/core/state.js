export const DEFAULT_STATE = {
  meta: { projectName: 'Untitled Project', step: 1 },
  app: {
    app_name: 'WebApp',
    package_name: 'com.mywebapp.app',
    version_code: 1,
    version_name: '1.0',
    min_sdk: 24,
    target_sdk: 36,
    auto_increment_version_code: false
  },
  content: { source_type: 'project_folder', url: '', start_file: 'index.html' },
  display: {
    orientation: 'portrait',
    show_status_bar: true,
    show_action_bar: false,
    keep_screen_on: false,
    show_camera_cutout: false,
    desktop_mode: false,
    show_watermark: false
  },
  colors: {
    website_theme: 'automatic',
    status_nav_bar_color: '#000000',
    loading_background: '#000000'
  },
  permissions: {
    ask_at_launch: false,
    manifest_permissions: ['android.permission.INTERNET', 'android.permission.ACCESS_NETWORK_STATE'],
    runtime_permissions: [],
    max_sdk_overrides: {
      'android.permission.READ_EXTERNAL_STORAGE': 32,
      'android.permission.WRITE_EXTERNAL_STORAGE': 29
    }
  },
  icon: {
    background_type: 'automatic',
    background_color: '#000000',
    sourceDataUrl: null,
    sourceName: '',
    cropped: null
  },
  splash: { enabled: false, duration_ms: 1500, logoDataUrl: null },
  navigation: {
    back_history_navigation: true,
    exit_confirmation_dialog: true,
    exit_title: 'Do you want to exit?',
    exit_yes: 'Yes',
    exit_no: 'No'
  },
  background: {
    pause_sound_in_background: false,
    keep_running_in_background: false,
    service_type: 'specialUse'
  },
  signing: {
    mode: 'auto',
    alias: 'webapp',
    store_password: '',
    key_password: '',
    keystore_name: '',
    keystore_data_url: null
  },
  contentFiles: {},
  pdfFile: null
};

export function deepClone(x) {
  if (x == null || typeof x !== 'object') return x;
  if (typeof structuredClone === 'function') {
    try { return structuredClone(x); } catch (_) {}
  }
  return JSON.parse(JSON.stringify(x));
}

function deepMerge(target, src) {
  if (Array.isArray(src)) return deepClone(src);
  if (src && typeof src === 'object') {
    if (!target || typeof target !== 'object' || Array.isArray(target)) target = {};
    for (const k of Object.keys(src)) {
      target[k] = deepMerge(target[k], src[k]);
    }
    return target;
  }
  return src;
}

let state = deepClone(DEFAULT_STATE);
const subs = new Set();

export function getState() { return state; }

export function getPath(path) {
  return path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), state);
}

export function setPath(path, value) {
  const keys = path.split('.');
  let o = state;
  for (let i = 0; i < keys.length - 1; i++) {
    const k = keys[i];
    if (o[k] == null || typeof o[k] !== 'object') o[k] = {};
    o = o[k];
  }
  o[keys[keys.length - 1]] = value;
  emit();
}

export function patch(partial) {
  state = deepMerge(state, partial);
  emit();
}

export function replaceState(partial) {
  state = deepMerge(deepClone(DEFAULT_STATE), partial || {});
  emit();
}

export function resetState() {
  state = deepClone(DEFAULT_STATE);
  emit();
}

export function subscribe(fn) {
  subs.add(fn);
  return () => subs.delete(fn);
}

function emit() {
  for (const f of subs) {
    try { f(state); } catch (e) { console.error(e); }
  }
}
