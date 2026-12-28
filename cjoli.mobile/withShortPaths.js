const { withAppBuildGradle } = require("expo/config-plugins");

// Windows refuses paths over 260 characters: CMake replaces the long ones with a hash
module.exports = (config) =>
  withAppBuildGradle(config, (config) => {
    const { contents } = config.modResults;
    const anchor = "defaultConfig {";
    if (!contents.includes(anchor)) throw new Error(`${anchor} not found`);
    config.modResults.contents = contents.replace(
      anchor,
      `${anchor}
        externalNativeBuild { cmake { arguments "-DCMAKE_OBJECT_PATH_MAX=240" } }`,
    );
    return config;
  });
