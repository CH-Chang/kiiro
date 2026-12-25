import { build } from 'vite';

Object.assign(process.env, { BASE_PATH: '/kiiro/', VITE_STANDALONE: 'true', VITE_GOOGLE_CLIENT_ID: 'e2e' });

await build({ build: { outDir: 'dist-standalone' } });
