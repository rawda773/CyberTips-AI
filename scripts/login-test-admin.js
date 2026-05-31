const http = require('http');

const postData = JSON.stringify({ email: 'admin@cybertips.ai', password: 'AdminPass123!' });

const options = {
  hostname: 'localhost',
  port: 6000,
  path: '/api/auth/login',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(postData),
  },
};

const req = http.request(options, (res) => {
  console.log('STATUS', res.statusCode);
  let data = '';
  res.setEncoding('utf8');
  res.on('data', (chunk) => (data += chunk));
  res.on('end', () => {
    try {
      console.log('BODY JSON:', JSON.parse(data));
    } catch (e) {
      console.log('BODY TEXT:', data);
    }
  });
});

req.on('error', (e) => {
  console.error('REQUEST ERROR', e.message);
});

req.write(postData);
req.end();
