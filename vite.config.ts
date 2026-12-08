/// <reference types="vitest/config" />
import basicSsl from '@vitejs/plugin-basic-ssl'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  // basicSsl: HTTPS no `npm run dev -- --host`, porque o sensor de movimento
  // e a tela sempre acesa só funcionam em HTTPS (ou localhost).
  plugins: [react(), basicSsl()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./tests/setup.ts'],
  },
})
