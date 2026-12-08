import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
const site = process.env.SITE_URL;
const base = site ? new URL(site).pathname.replace(/\/?$/, '/') : '/';

export default defineConfig({ base, plugins: [react()] });
