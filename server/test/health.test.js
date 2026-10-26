import test from 'node:test';
import assert from 'node:assert';
import app from '../src/app.js';

test('Health check route returns 200 OK and valid status json', async () => {
  // Start server on an ephemeral port
  const server = app.listen(0);
  const port = server.address().port;

  try {
    const response = await fetch(`http://localhost:${port}/api/health`);
    assert.strictEqual(response.status, 200);

    const data = await response.json();
    assert.strictEqual(data.status, 'ok');
    assert.strictEqual(data.service, 'Campus Connect Backend API');
    assert.ok(data.timestamp);
    assert.ok(data.database);
  } finally {
    server.close();
  }
});
