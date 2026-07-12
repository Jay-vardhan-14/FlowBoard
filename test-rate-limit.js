const http = require('http');

async function makeRequest(i) {
  return new Promise((resolve) => {
    const options = {
      hostname: 'localhost',
      port: 3000,
      path: '/api/v1/auth/login',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      }
    };
    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        resolve({ status: res.statusCode, headers: res.headers, body: data, reqNum: i });
      });
    });
    req.on('error', e => resolve({ error: e.message }));
    req.write(JSON.stringify({ email: 'test@example.com', password: 'wrong' }));
    req.end();
  });
}

async function run() {
  for (let i = 1; i <= 21; i++) {
    const res = await makeRequest(i);
    if (i === 21) {
      console.log(`\n=== 21st Request Response ===`);
      console.log(`Status: ${res.status}`);
      console.log(`Headers:`, res.headers);
      console.log(`Body:`, res.body);
    } else {
      process.stdout.write(`Req ${i}: ${res.status} `);
    }
  }
}

run();
