import { cp } from 'node:fs/promises';

await cp('journey/dist', 'dist/journey', { recursive: true });
