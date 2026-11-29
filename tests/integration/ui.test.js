import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app.js';

const app = createApp({ CORS_ORIGIN: 'http://localhost:3001' }, async () => {});
describe('wallet web interface', () => {
  it('serves the Indonesian interface with its security policy', async () => {
    const response = await request(app).get('/');
    expect(response.status).toBe(200);
    expect(response.type).toBe('text/html');
    expect(response.text).toContain('<html lang="id">');
    expect(response.text).toContain('Mode preview');
    expect(response.text).toContain('type="module" src="/app.js"');
    expect(response.headers['content-security-policy']).toContain(
      "script-src 'self'",
    );
    expect(response.headers['x-powered-by']).toBeUndefined();
  });
  it('serves local scripts, styles and fonts without exposing private files', async () => {
    for (const path of [
      '/app.js',
      '/api.js',
      '/icons.js',
      '/styles.css',
      '/assets/fonts/jakarta-bold.ttf',
      '/assets/favicon.svg',
    ]) {
      expect((await request(app).get(path)).status).toBe(200);
    }
    for (const path of ['/.env', '/package.json', '/src/config/env.js']) {
      const response = await request(app).get(path);
      expect(response.status).toBe(404);
      expect(response.body.error.code).toBe('NOT_FOUND');
    }
    const protectedApi = await request(app).get('/api/missing');
    expect(protectedApi.status).toBe(401);
    expect(protectedApi.body.error.code).toBe('UNAUTHORIZED');
  });
});
