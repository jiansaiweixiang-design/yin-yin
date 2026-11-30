import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';
import { build } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Force production mode BEFORE Vite & @vitejs/plugin-react evaluate NODE_ENV,
// so React emits production jsx/jsxs instead of development jsxDEV (which is undefined in prod React).
process.env.NODE_ENV = 'production';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const tmpOutDir = path.resolve(rootDir, 'dist-standalone');
const outputHtmlPath = path.resolve(rootDir, 'longer-studio-local.html');

function compressInlineImagesPlugin() {
  return {
    name: 'compress-inline-images-for-standalone',
    enforce: 'pre',
    load(id) {
      const cleanId = id.split('?')[0];
      if (!/\.(jpe?g|png)$/i.test(cleanId)) return null;
      if (!fs.existsSync(cleanId)) return null;

      const isPng = /\.png$/i.test(cleanId);
      try {
        const buf = execFileSync(
          'convert',
          isPng
            ? [cleanId, '-resize', '760x760>', '-strip', 'png:-']
            : [cleanId, '-resize', '760x760>', '-strip', '-quality', '78', 'jpg:-'],
          { maxBuffer: 20 * 1024 * 1024 }
        );
        const mime = isPng ? 'image/png' : 'image/jpeg';
        const dataUrl = `data:${mime};base64,${buf.toString('base64')}`;
        return `export default ${JSON.stringify(dataUrl)};`;
      } catch {
        return null;
      }
    },
  };
}

async function buildStandaloneHtml() {
  console.log('[build:html] Building self-contained production single-file HTML...');

  await build({
    root: rootDir,
    mode: 'production',
    configFile: false,
    base: './',
    plugins: [compressInlineImagesPlugin(), react(), tailwindcss()],
    resolve: {
      alias: {
        '@': rootDir,
      },
    },
    define: {
      'process.env.NODE_ENV': JSON.stringify('production'),
    },
    build: {
      outDir: tmpOutDir,
      emptyOutDir: true,
      assetsInlineLimit: 100 * 1024 * 1024,
      cssCodeSplit: false,
      sourcemap: false,
      minify: 'esbuild',
      rollupOptions: {
        input: path.resolve(rootDir, 'src/main.tsx'),
        output: {
          format: 'iife',
          name: 'LongerStudioApp',
          inlineDynamicImports: true,
          entryFileNames: 'bundle.js',
          assetFileNames: 'assets/[name][extname]',
        },
      },
    },
  });

  const jsPath = path.join(tmpOutDir, 'bundle.js');
  if (!fs.existsSync(jsPath)) {
    throw new Error(`Expected JS bundle not found at ${jsPath}`);
  }
  const jsContent = fs.readFileSync(jsPath, 'utf8');

  if (/\bjsxDEV\b/.test(jsContent)) {
    throw new Error('Production standalone bundle unexpectedly contains jsxDEV!');
  }

  let cssContent = '';
  const assetsDir = path.join(tmpOutDir, 'assets');
  if (fs.existsSync(assetsDir)) {
    for (const file of fs.readdirSync(assetsDir)) {
      if (file.endsWith('.css')) {
        cssContent += fs.readFileSync(path.join(assetsDir, file), 'utf8') + '\n';
      }
    }
  }
  for (const file of fs.readdirSync(tmpOutDir)) {
    if (file.endsWith('.css')) {
      cssContent += fs.readFileSync(path.join(tmpOutDir, file), 'utf8') + '\n';
    }
  }

  // Safely escape closing tags so HTML parser never terminates inline style/script prematurely
  const safeCss = cssContent.replace(/<\/style/gi, '<\\/style');
  const safeJs = jsContent.replace(/<\/script/gi, '<\\/script');

  const html = `<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
    <title>Longer Studio · UV 打印与激光雕刻工艺工作台</title>
    <style>${safeCss}</style>
  </head>
  <body>
    <div id="root"></div>
    <script>window.__LONGER_STANDALONE__ = true;</script>
    <script>${safeJs}</script>
  </body>
</html>
`;

  fs.writeFileSync(outputHtmlPath, html, 'utf8');
  fs.rmSync(tmpOutDir, { recursive: true, force: true });

  const sizeMb = (fs.statSync(outputHtmlPath).size / (1024 * 1024)).toFixed(2);
  console.log(`[build:html] Done! Generated ${outputHtmlPath} (${sizeMb} MB)`);
}

buildStandaloneHtml().catch((err) => {
  console.error('[build:html] Failed:', err);
  process.exit(1);
});
