const { withAppBuildGradle } = require("expo/config-plugins");

// signs the release with our key, kept in the Key Vault (androidKeystore and androidKeystorePassword).
// Without CJOLI_KEYSTORE the debug key is used: phones refuse to update from one key to the other
module.exports = (config) =>
  withAppBuildGradle(config, (config) => {
    const { contents } = config.modResults;
    // the android folder is already configured
    if (contents.includes("CJOLI_KEYSTORE")) return config;
    const signed = contents
      .replace(
        "signingConfigs {",
        `signingConfigs {
        release {
            storeFile file(System.getenv('CJOLI_KEYSTORE') ?: 'debug.keystore')
            storePassword System.getenv('CJOLI_KEYSTORE_PASSWORD') ?: 'android'
            keyAlias System.getenv('CJOLI_KEYSTORE') ? 'cjoli' : 'androiddebugkey'
            keyPassword System.getenv('CJOLI_KEYSTORE_PASSWORD') ?: 'android'
        }`,
      )
      .replace(
        /(release \{\s*\/\/ Caution![^}]*?signingConfigs\.)debug/,
        "$1release",
      );
    if (!signed.includes("signingConfigs.release"))
      throw new Error("release signing not found");
    config.modResults.contents = signed;
    return config;
  });
