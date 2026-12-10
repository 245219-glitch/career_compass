import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// In development the React app runs on 5173 and talks to the CareerCompass server on 5000 through this proxy,
// so cookies and the embedded Folio Studio (portfolio maker) work on one origin.
const api = 'http://localhost:5000';
export default defineConfig({
  plugins: [react()],
  server: { proxy: { '/api': api, '/p': api, '/uploads': api, '/css': api, '/js': api, '/folio-app': api } },
});
