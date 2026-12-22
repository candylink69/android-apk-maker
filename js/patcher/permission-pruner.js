// Lightweight pure-logic helper.
// Used later by manifest-patcher.js (heavy) to prune <uses-permission> entries.

export function normalizePermissionName(name) {
  if (!name) return '';
  return String(name).trim();
}

// Adds permissions that the shell strictly needs based on config.
export function augmentSelectedPermissions(selectedApis, state) {
  const set = new Set((selectedApis || []).map(normalizePermissionName).filter(Boolean));

  if (state?.background?.keep_running_in_background) {
    set.add('android.permission.FOREGROUND_SERVICE');
    set.add('android.permission.FOREGROUND_SERVICE_SPECIAL_USE');
  }

  return [...set];
}

// entries: array of strings or objects with `.name`
export function prunePermissionEntries(entries, allowedApis) {
  const allowedSet = new Set((allowedApis || []).map(normalizePermissionName));
  const kept = [];
  const removed = [];

  for (const entry of entries || []) {
    const name = normalizePermissionName(
      typeof entry === 'string' ? entry : entry?.name
    );
    if (name && allowedSet.has(name)) kept.push(entry);
    else removed.push(entry);
  }

  return { kept, removed };
}

export function getMaxSdkOverride(api, state) {
  const map = state?.permissions?.max_sdk_overrides || {};
  const v = map[api];
  return v == null ? undefined : Number(v);
}

export function buildFinalPermissionPlan(state) {
  const selected = state?.permissions?.manifest_permissions || [];
  const allowed = augmentSelectedPermissions(selected, state);

  return {
    allowed,
    runtime: [...new Set(state?.permissions?.runtime_permissions || [])],
    maxSdkOverrides: { ...(state?.permissions?.max_sdk_overrides || {}) }
  };
}
