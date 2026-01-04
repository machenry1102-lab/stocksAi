
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  // Load env file based on `mode` in the current working directory.
  const env = loadEnv(mode, process.cwd(), '');

  return {
    plugins: [react()],
    define: {
      // Prevents build crash if API_KEY is undefined. 
      // Falls back to empty string so the code compiles, though API calls will fail gracefully at runtime if key is missing.
      'process.env.API_KEY': JSON.stringify(env.API_KEY || ''),
    },
  };
});
