import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' so the built app works from whatever path Autessa serves it on.
export default defineConfig({ plugins: [react()], base: './' });
