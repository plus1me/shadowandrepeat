// Extends app.json. EXPO_BASE_URL sets the sub-path the website is served from,
// e.g. "/shadowandrepeat" on GitHub Pages (https://<user>.github.io/shadowandrepeat/).
// Leave it unset for local development, a custom domain, or the phone apps.
module.exports = ({ config }) => ({
  ...config,
  experiments: {
    ...(config.experiments ?? {}),
    ...(process.env.EXPO_BASE_URL ? { baseUrl: process.env.EXPO_BASE_URL } : {}),
  },
});
