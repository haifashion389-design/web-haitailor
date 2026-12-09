import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';

const mimeTypes = {
  css: 'text/css; charset=utf-8',
  html: 'text/html; charset=utf-8',
  js: 'text/javascript; charset=utf-8',
  jpg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  woff: 'font/woff',
  woff2: 'font/woff2',
};

const assets = {};
for (const path of (await readdir('web', { recursive: true })).sort()) {
  const mime = mimeTypes[path.split('.').at(-1)];
  if (!mime) continue;

  const contents = await readFile(`web/${path}`);
  const binary = mime.startsWith('image/') || mime.startsWith('font/');
  assets[`/${path.replaceAll('\\', '/')}`] = {
    mime,
    binary,
    content: contents.toString(binary ? 'base64' : 'utf8'),
  };
}

const worker = await readFile('server/index.js', 'utf8');
await rm('dist', { recursive: true, force: true });
await mkdir('dist/server', { recursive: true });
await mkdir('dist/.openai');
if (process.argv.includes('--vercel')) {
  await mkdir('dist/public');
  await Promise.all([
    cp('web/assets', 'dist/public/assets', { recursive: true }),
    cp('web/style.css', 'dist/public/style.css'),
    cp('web/app.js', 'dist/public/app.js'),
  ]);
}
await writeFile('dist/server/index.js', `const assets = ${JSON.stringify(assets)};\n${worker}`);
await cp('.openai/hosting.json', 'dist/.openai/hosting.json');
