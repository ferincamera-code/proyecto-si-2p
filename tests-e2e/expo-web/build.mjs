// Builds the Expo app for a normal browser with the stand-ins of shims/ (only for the automated
// walkthrough). Needs esbuild, react and react-dom; run: node tests-e2e/expo-web/build.mjs
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ALIASES } from './modules.js';

const here = dirname(fileURLToPath(import.meta.url));
// esbuild is found through NODE_PATH (see README.md of this folder).
const { build } = createRequire(import.meta.url)('esbuild');
const out = join(here, 'out');
mkdirSync(out, { recursive: true });

const shimPlugin = {
  name: 'shims',
  setup(b) {
    b.onResolve({ filter: /^react-native$/ }, () => ({ path: join(here, 'shims/react-native.js') }));
    b.onResolve({ filter: /.*/ }, (args) => (ALIASES[args.path] !== undefined ? { path: args.path, namespace: 'alias' } : undefined));
    // The walkthrough always uses demo mode, even when src/config.js points to Supabase.
    b.onLoad({ filter: /src[\\/]config\.js$/ }, (args) => ({
      contents: readFileSync(args.path, 'utf8').replace(/DEMO:\s*false/, 'DEMO: true'),
      loader: 'js',
    }));
    b.onLoad({ filter: /.*/, namespace: 'alias' }, (args) => ({ contents: ALIASES[args.path], resolveDir: here, loader: 'js' }));
  },
};

await build({
  entryPoints: [join(here, 'entry.js')],
  bundle: true,
  outdir: out,
  format: 'esm',
  jsx: 'automatic',
  loader: { '.js': 'jsx', '.jpg': 'file', '.png': 'file' },
  nodePaths: (process.env.NODE_PATH || '').split(':').filter(Boolean),
  define: { 'process.env.NODE_ENV': '"development"' },
  plugins: [shimPlugin],
  logLevel: 'warning',
});
writeFileSync(
  join(out, 'index.html'),
  `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Marielisa App (recorrido)</title><style>html,body,#root{height:100%;margin:0}body{font-family:system-ui,Roboto,Arial,sans-serif}
#root{max-width:430px;margin:0 auto;display:flex;flex-direction:column}#root>div{flex:1;min-height:0}</style></head>
<body><div id="root"></div><script>window.__MARIELISA_E2E__ = true</script><script type="module" src="entry.js"></script></body></html>`,
);
console.log('ok', out);
