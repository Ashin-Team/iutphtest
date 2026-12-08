import baseConfig from "./playwright.config.js";

const existingIgnore = Array.isArray(baseConfig.testIgnore)
  ? baseConfig.testIgnore
  : baseConfig.testIgnore
    ? [baseConfig.testIgnore]
    : [];

export default {
  ...baseConfig,
  testIgnore: [...existingIgnore, "**/visual-qa.spec.js"],
};
