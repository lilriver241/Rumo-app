// BASE_URL: caminho onde a versão web é servida (ex.: /rumo-app no GitHub Pages). Vazio = raiz.
const base = require('./app.json');

module.exports = () => ({
  ...base.expo,
  experiments: { ...base.expo.experiments, baseUrl: process.env.BASE_URL || '' },
});
