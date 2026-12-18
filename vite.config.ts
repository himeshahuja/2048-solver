import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Served from https://himeshahuja.github.io/2048-solver/
export default defineConfig({
  base: '/2048-solver/',
  plugins: [react()],
});
