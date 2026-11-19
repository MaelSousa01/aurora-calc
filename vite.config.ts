import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
export default defineConfig({ plugins: [react(), tailwindcss()], optimizeDeps: {include:['rr-damage-calc','rr-damage-calc/mechanics/util.js']}, build:{manifest:true,commonjsOptions:{include:[/node_modules/,/vendor[\\/]rrcalc/]},rollupOptions:{output:{manualChunks(id){if(id.includes('commonjsHelpers'))return 'commonjs-runtime';if(id.includes('/rr-damage-calc/'))return 'calculator';}}}} });
