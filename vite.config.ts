// @ts-nocheck
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { cp, mkdir, rm, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

function sites() {
  let root = process.cwd()
  return {
    name: 'sites',
    apply: 'build',
    configResolved(config) {
      root = config.root
    },
    async closeBundle() {
      const metadataDirectory = resolve(root, 'dist', '.openai')
      const serverDirectory = resolve(root, 'dist', 'server')
      await rm(metadataDirectory, { recursive: true, force: true })
      await mkdir(metadataDirectory, { recursive: true })
      await mkdir(serverDirectory, { recursive: true })
      await cp(resolve(root, '.openai', 'hosting.json'), resolve(metadataDirectory, 'hosting.json'))
      await writeFile(resolve(serverDirectory, 'index.js'), `export default {
  async fetch(request, env) {
    const response = await env.ASSETS.fetch(request);
    if (response.status !== 404 || request.method !== "GET") return response;
    const url = new URL(request.url);
    if (url.pathname.split("/").pop()?.includes(".")) return response;
    return env.ASSETS.fetch(new Request(new URL("/index.html", request.url), request));
  }
};
`)
    },
  }
}

export default defineConfig({
  base: process.env.GITHUB_ACTIONS ? '/LA_Lab/' : '/',
  plugins: [react(), sites()],
})
