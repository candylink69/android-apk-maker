import { loadBaseApk, verifyApkMagic } from '../patcher/apk-loader.js';
import { unzipApk } from '../patcher/apk-unzip.js';
import { patchShellConfig } from '../patcher/shell-config-patcher.js';
import { injectAssets } from '../patcher/assets-injector.js';
import { packageIcons } from '../patcher/icon-packager.js';
import { repackApk } from '../patcher/apk-repack.js';
import { getState } from '../core/state.js';

export async function runBuild({ onProgress, onLog, onDone }) {
  const state = getState();
  const p = (n, msg) => onProgress && onProgress(n, msg);
  const log = (msg) => onLog && onLog(msg);

  try {
    p(5, 'Loading base.apk');
    log('Fetching shell/base.apk ...');
    const apkBytes = await loadBaseApk();
    if (!verifyApkMagic(apkBytes)) throw new Error('Invalid APK file (magic mismatch)');
    log(`base.apk loaded: ${(apkBytes.length / 1024 / 1024).toFixed(2)} MB`);

    p(15, 'Unzipping APK');
    const filesMap = unzipApk(apkBytes);
    log(`Unzipped ${filesMap.size} entries`);

    p(25, 'Patching shell_config.json');
    patchShellConfig(filesMap, state);
    log('shell_config.json updated');

    p(35, 'Injecting assets/www');
    const added = injectAssets(filesMap, state);
    log(`Injected ${added.length} asset file(s)`);

    p(45, 'Packaging icons');
    const iconPaths = packageIcons(filesMap, state);
    log(iconPaths.length ? `Replaced ${iconPaths.length} icon(s)` : 'No custom icon — keeping default');

    const warnings = [];

    try {
      const { patchManifest } = await import('../patcher/manifest-patcher.js');
      p(55, 'Patching AndroidManifest.xml');
      patchManifest(filesMap, state);
      log('Manifest patched (package/version/permissions/authority)');
    } catch (e) {
      warnings.push('manifest-patcher अभी लागू नहीं है — base.apk का package/manifest अपरिवर्तित रहेगा। ' + (e.message || ''));
      log('WARN: manifest patching skipped');
    }

    try {
      const { patchArsc } = await import('../patcher/arsc-patcher.js');
      p(62, 'Patching resources.arsc');
      patchArsc(filesMap, state);
      log('resources.arsc updated');
    } catch (e) {
      warnings.push('arsc-patcher अभी लागू नहीं है — app_name label पुराना रहेगा। ' + (e.message || ''));
      log('WARN: resources.arsc patching skipped');
    }

    p(70, 'Repacking APK');
    const repacked = repackApk(filesMap);
    log(`Repacked: ${(repacked.length / 1024 / 1024).toFixed(2)} MB (META-INF removed, resources.arsc stored)`);

    let signed = repacked;
    let signedOk = false;
    try {
      const { signApk } = await import('../signing/apk-signer.js');
      p(80, 'Signing APK');
      signed = await signApk(repacked, state);
      signedOk = true;
      log('APK signed');
    } catch (e) {
      warnings.push('apk-signer अभी लागू नहीं है — APK बिना signature का है, फ़ोन पर इंस्टॉल नहीं होगा। ' + (e.message || ''));
      log('WARN: signing skipped (APK unsigned)');
    }

    p(95, 'Finalizing');
    const filename = buildFilename(state, signedOk);
    const blob = new Blob([signed], { type: 'application/vnd.android.package-archive' });

    p(100, 'Done');
    if (warnings.length) {
      log('--- Warnings ---');
      warnings.forEach(w => log('⚠ ' + w));
    }

    onDone && onDone({ blob, filename, warnings, signed: signedOk });
    return { blob, filename, warnings, signed: signedOk };
  } catch (e) {
    console.error(e);
    log('FATAL: ' + (e.message || e));
    throw e;
  }
}

function buildFilename(state, signed) {
  const base = (state.app.app_name || 'app').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const v = (state.app.version_name || '1.0').replace(/[^0-9a-z._-]/gi, '');
  const suffix = signed ? '' : '-unsigned';
  return `${base || 'app'}-${v}${suffix}.apk`;
}
