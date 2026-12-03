import {defineConfig} from 'vite';

export default defineConfig(({mode}) => ({
  base: mode === 'pages' ? '/becema-maket-2/' : '/',
  build: {outDir: mode === 'pages' ? 'docs' : 'dist'},
}));
