import { buildContentPlan } from '../content/content-builder.js';

export function patchShellConfig(filesMap, state) {
  const plan = buildContentPlan(state);
  const s = state;

  const config = {
    app: {
      app_name: s.app.app_name,
      package_name: s.app.package_name,
      version_code: Number(s.app.version_code) || 1,
      version_name: s.app.version_name || '1.0',
      min_sdk: Number(s.app.min_sdk) || 24,
      target_sdk: Number(s.app.target_sdk) || 36,
      auto_increment_version_code: !!s.app.auto_increment_version_code
    },
    content: plan.contentConfig,
    display: { ...s.display },
    colors: { ...s.colors },
    permissions: {
      ask_at_launch: !!s.permissions.ask_at_launch,
      manifest_permissions: s.permissions.manifest_permissions || [],
      runtime_permissions: s.permissions.runtime_permissions || [],
      max_sdk_overrides: s.permissions.max_sdk_overrides || {}
    },
    icon: {
      background_type: s.icon.background_type || 'automatic',
      background_color: s.icon.background_color || '#000000'
    },
    splash: {
      enabled: !!s.splash.enabled,
      duration_ms: Number(s.splash.duration_ms) || 1500
    },
    navigation: { ...s.navigation },
    background: { ...s.background }
  };

  const json = JSON.stringify(config, null, 2);
  filesMap.set('assets/shell_config.json', new TextEncoder().encode(json));
  return config;
}
