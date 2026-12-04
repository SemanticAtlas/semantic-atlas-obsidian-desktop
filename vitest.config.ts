import { defineConfig } from 'vitest/config';

// The checks in scripts/ use node:test (npm run test:community).
export default defineConfig({ test: { include: ['tests/**/*.test.ts'] } });
