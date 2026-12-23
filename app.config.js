// Adds settings that depend on where the app is built for.
// EXPO_BASE_URL: the folder the web version is served from, e.g. "/navi" for
// https://<user>.github.io/navi/. Leave it unset for a custom domain, the phone app and local testing.
module.exports = ({ config }) => {
  const baseUrl = process.env.EXPO_BASE_URL;
  if (!baseUrl) return config;
  return { ...config, experiments: { ...config.experiments, baseUrl } };
};
