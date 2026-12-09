// Applique les correctifs de patches/ (build iOS). Si patch-package n'est pas installé
// (installation partielle, cache de Vercel), on passe : seuls les builds natifs en ont besoin.
const { spawnSync } = require('node:child_process');

let bin;
try {
  bin = require.resolve('patch-package/dist/index.js');
} catch {
  console.log('postinstall : patch-package absent, correctifs ignorés.');
  process.exit(0);
}
const r = spawnSync(process.execPath, [bin], { stdio: 'inherit' });
process.exit(r.status ?? 1);
