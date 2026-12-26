'use strict';

const { build, context } = require('esbuild');
const fs = require('node:fs/promises');
const path = require('node:path');
const output = path.join(__dirname, 'dist');
const config = {
  absWorkingDir: __dirname,
  entryPoints: { app: './app/index.js' },
  bundle: true,
  outdir: output,
  minify: true,
  define: { 'process.env.NODE_ENV': '"production"' },
  loader: { '.js': 'jsx', '.png': 'file', '.jpg': 'file', '.svg': 'file',
    '.ttf': 'file', '.eot': 'file', '.woff': 'file' },
  plugins: [{
    name: 'less',
    setup(api) {
      api.onLoad({ filter: /\.less$/ }, async ({ path: file }) => {
        const result = await require('less').render(await fs.readFile(file, 'utf8'), { filename: file });
        return { contents: result.css, loader: 'css', resolveDir: path.dirname(file) };
      });
    },
  }],
};

async function run() {
  await fs.mkdir(output, { recursive: true });
  const html = await fs.readFile(path.join(__dirname, 'app/index.tpl.html'), 'utf8');
  await fs.writeFile(path.join(output, 'index.html'), html);
  await fs.cp(path.join(__dirname, 'static'), path.join(output, 'static'), { recursive: true });
  if (process.argv.includes('--build')) return build(config);
  const ctx = await context(config);
  await ctx.watch();
  const { port } = await ctx.serve({ servedir: output, host: '127.0.0.1', port: 8080 });
  console.log('http://127.0.0.1:' + port);
}

run().catch(error => { console.error(error); process.exitCode = 1; });
