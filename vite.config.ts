import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import brand from './brand.json' with { type: 'json' }

// The business name is decided in one file: brand.json. index.html reads it here,
// the React app imports it directly.
export default defineConfig({
  plugins: [
    react(),
    {
      name: 'brand-html',
      transformIndexHtml: (html) => html.replaceAll('%BRAND_NAME%', brand.name),
    },
  ],
  // GitHub Pages serves a project site from /<repo>/, so CI sets VITE_BASE. On the VPS or a custom domain it stays '/'.
  base: process.env.VITE_BASE ?? '/',
})
