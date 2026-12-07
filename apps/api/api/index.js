// Fonction Vercel : délègue à l'application Nest compilée par `npm run build` (tsup).
module.exports = require('../dist/serverless.js').default;
