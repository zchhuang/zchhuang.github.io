// Bundles the original game for the browser. Run: node build.mjs <path to a pandemic-web checkout>
import { build } from 'esbuild'; import fs from 'fs'; import path from 'path';
const G = path.resolve(process.argv[2], 'imports'), S = path.resolve('.');
await build({ entryPoints: ['main.jsx'], bundle: true, minify: true, outfile: '../pandemic.js', format: 'iife', target: 'es2019', define: { 'process.env.NODE_ENV': '"production"', global: 'window' }, loader: { '.js': 'jsx' }, legalComments: 'linked', nodePaths: [path.resolve('node_modules')],
  plugins: [{ name: 'game', setup(b) {
    b.onResolve({ filter: /^meteor\// }, () => ({ path: S + '/meteor.js' }));
    b.onResolve({ filter: /^simpl-schema$/ }, () => ({ path: S + '/schema.js' }));
    b.onResolve({ filter: /^game\// }, a => { const p = G + a.path.slice(4); for (const e of ['.js', '.jsx', '/index.js']) if (fs.existsSync(p + e)) return { path: p + e }; });
    // Pictures are served next to the page instead of from the site's root.
    b.onLoad({ filter: /imports\/.*\.jsx?$/ }, a => ({ contents: fs.readFileSync(a.path, 'utf8').replace(/(['"`(])\/([\w/-]+\.svg)/g, '$1art/$2').replace("import { _ } from 'underscore'", "import _ from 'underscore'"), loader: 'jsx' }));
  } }] });
console.log(fs.statSync('../pandemic.js').size);
