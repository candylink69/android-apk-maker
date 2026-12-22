// Zipalign is a nice-to-have on modern Android (7+). It is skipped here to keep the
// pipeline simple and avoid rewriting ZIP local headers. Android will still install
// the APK fine (just may log an informational message about uncompressed entries).
export function zipalign(bytes) {
  return bytes;
}
