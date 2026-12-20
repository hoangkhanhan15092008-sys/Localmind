import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
      // Inlines built CSS and JS into dist/index.html so the compiled app code
      // lives entirely inside one index.html file while keeping src/ modular.
      {
        name: 'inline-single-index-html',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const indexPath = path.join(distDir, 'index.html');
          if (!fs.existsSync(indexPath)) {
            return;
          }

          let html = fs.readFileSync(indexPath, 'utf-8');
          const inlinedFiles = new Set<string>();

          // Inline local stylesheets referenced by dist/index.html
          html = html.replace(
            /<link\b[^>]*rel="stylesheet"[^>]*href="(\/assets\/[^"]+\.css)"[^>]*>/g,
            (match, href: string) => {
              const cssPath = path.join(distDir, href.replace(/^\//, ''));
              if (!fs.existsSync(cssPath)) {
                return match;
              }
              const css = fs
                .readFileSync(cssPath, 'utf-8')
                .replace(/<\/style/gi, '<\\/style');
              inlinedFiles.add(cssPath);
              return `<style>\n${css}\n</style>`;
            },
          );

          // Inline local module scripts referenced by dist/index.html
          html = html.replace(
            /<script\b[^>]*type="module"[^>]*src="(\/assets\/[^"]+\.js)"[^>]*><\/script>/g,
            (match, src: string) => {
              const jsPath = path.join(distDir, src.replace(/^\//, ''));
              if (!fs.existsSync(jsPath)) {
                return match;
              }
              const js = fs
                .readFileSync(jsPath, 'utf-8')
                .replace(/<\/script/gi, '<\\/script');
              inlinedFiles.add(jsPath);
              return `<script type="module">\n${js}\n</script>`;
            },
          );

          fs.writeFileSync(indexPath, html, 'utf-8');

          // Remove the now-inlined external bundle files from dist/assets
          for (const filePath of inlinedFiles) {
            if (fs.existsSync(filePath)) {
              fs.unlinkSync(filePath);
            }
          }
        },
      },
    ],
    // Pre-bundle pre-installed React hook libraries at boot so lazy discovery
    // with HMR disabled cannot split React across mismatched .vite/deps hashes.
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
