// Signs Android release builds (the .aab for Google Play) with your upload key.
// The key and its passwords are NOT in this project: they are read from ~/.gradle/gradle.properties,
// which scripts/build-android.sh creates the first time. Without them, release builds fall back
// to the debug key (fine for testing, rejected by Google Play).
const { withAppBuildGradle } = require('expo/config-plugins');

const MARK = '// shadowandrepeat-upload-signing';

module.exports = function withUploadSigning(config) {
  return withAppBuildGradle(config, (cfg) => {
    let g = cfg.modResults.contents;
    if (g.includes(MARK)) return cfg;
    g = g.replace(
      /signingConfigs \{\n/,
      `signingConfigs {
        ${MARK}
        release {
            if (project.hasProperty('SHADOW_UPLOAD_STORE_FILE')) {
                storeFile file(SHADOW_UPLOAD_STORE_FILE)
                storePassword SHADOW_UPLOAD_STORE_PASSWORD
                keyAlias SHADOW_UPLOAD_KEY_ALIAS
                keyPassword SHADOW_UPLOAD_KEY_PASSWORD
            }
        }
`,
    );
    g = g.replace(
      /(release \{\n(?:\s*\/\/[^\n]*\n)*\s*)signingConfig signingConfigs\.debug/,
      `$1signingConfig project.hasProperty('SHADOW_UPLOAD_STORE_FILE') ? signingConfigs.release : signingConfigs.debug`,
    );
    if (!g.includes("signingConfigs.release : signingConfigs.debug")) {
      throw new Error('withUploadSigning: could not find the release build type in android/app/build.gradle');
    }
    cfg.modResults.contents = g;
    return cfg;
  });
};
