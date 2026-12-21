import { defineConfig } from 'vite';
import fs from 'node:fs';
import path from 'node:path';

const sharedAssetsRoot = path.resolve(__dirname, '../ABDShared/Assets');
const sharedAssetsDir = path.resolve(sharedAssetsRoot, 'assets');
const bankManagerWorkspaceRoot = path.resolve(__dirname, '../ABDBankManager/packages/workspace/src');

function copyStaticAssetsPlugin() {
  return {
    name: 'abdrd70-copy-static',
    configureServer(server) {
      const isInside = (fp, rootDir) => fp === rootDir || fp.startsWith(rootDir + path.sep);
      server.middlewares.use('/banks', (req, res, next) => {
        const rel = decodeURIComponent((req.url || '/').split('?')[0]).replace(/^\/+/, '');
        const candidates = [path.resolve(__dirname, 'WebUI/public/banks', rel), path.resolve(__dirname, rel)];
        const hit = candidates.find((p) => fs.existsSync(p) && fs.statSync(p).isFile());
        if (!hit) return next();
        res.setHeader('Content-Type', hit.endsWith('.json') ? 'application/json' : 'application/octet-stream');
        fs.createReadStream(hit).pipe(res);
      });
      server.middlewares.use('/assets', (req, res, next) => {
        const rel = decodeURIComponent((req.url || '/').split('?')[0]).replace(/^\/+/, '');
        const pA = path.resolve(sharedAssetsDir, rel);
        const pB = path.resolve(sharedAssetsRoot, rel);
        const hit = (isInside(pA, sharedAssetsDir) && fs.existsSync(pA) && fs.statSync(pA).isFile())
          ? pA
          : ((isInside(pB, sharedAssetsRoot) && fs.existsSync(pB) && fs.statSync(pB).isFile()) ? pB : '');
        if (!hit) return next();
        const ext = path.extname(hit).toLowerCase();
        res.setHeader('Content-Type', ext === '.webp' ? 'image/webp' : ext === '.png' ? 'image/png' : ext === '.svg' ? 'image/svg+xml' : 'application/octet-stream');
        fs.createReadStream(hit).pipe(res);
      });
    },
    closeBundle() {
      const distDir = path.resolve(__dirname, 'WebUI/dist');
      const copyAsset = (rel) => {
        const pA = path.join(sharedAssetsDir, rel);
        const src = fs.existsSync(pA) ? pA : path.join(sharedAssetsRoot, rel);
        if (!fs.existsSync(src)) return;
        const dst = path.join(distDir, 'assets', rel);
        fs.mkdirSync(path.dirname(dst), { recursive: true });
        fs.copyFileSync(src, dst);
      };
      const copyFile = (src, rel) => {
        if (!fs.existsSync(src)) return;
        const dst = path.join(distDir, rel);
        fs.mkdirSync(path.dirname(dst), { recursive: true });
        fs.copyFileSync(src, dst);
      };
      for (const rel of [
        'bender.png', 'backgrounds/bg_tile512.webp', 'models/roland-d70.webp',
        'fx/models/roland_jv_chorus.webp', 'fx/models/roland_jv_reverb.webp', 'fx/models/roland_dac_32k.webp',
      ]) copyAsset(rel);
      copyFile(path.resolve(__dirname, 'WebUI/src/wasm/abdrd70_dsp.js'), 'wasm/abdrd70_dsp.js');
      copyFile(path.resolve(__dirname, 'WebUI/src/wasm/abdrd70_dsp.wasm'), 'wasm/abdrd70_dsp.wasm');
      copyFile(path.resolve(__dirname, 'WebUI/src/wasm/d70Worklet.js'), 'wasm/d70Worklet.js');
      copyFile(path.resolve(__dirname, 'Roland_D70_V110.abdbank'), 'banks/Roland_D70_V110.abdbank');
    },
  };
}

export default defineConfig({
  root: 'WebUI',
  base: './',
  resolve: {
    alias: { '@abdsynths/bank-manager-workspace': path.join(bankManagerWorkspaceRoot, 'index.js') },
  },
  plugins: [copyStaticAssetsPlugin()],
  build: { outDir: 'dist', emptyOutDir: true },
  server: { port: 5365, fs: { allow: [path.resolve(__dirname, '..')] } },
});
