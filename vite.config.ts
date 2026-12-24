import { cloudflare } from '@cloudflare/vite-plugin'
import tailwindcss from '@tailwindcss/vite'
import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import viteReact from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  // Agents' worktrees live under .claude/; watching them breaks `vite dev`.
  server: { port: 3000, watch: { ignored: ['**/.claude/**'] } },
  resolve: { tsconfigPaths: true },
  plugins: [
    // Builds the server for Cloudflare Workers (wrangler.jsonc).
    cloudflare({ viteEnvironment: { name: 'ssr' } }),
    tailwindcss(),
    tanstackStart(),
    viteReact(),
  ],
})
