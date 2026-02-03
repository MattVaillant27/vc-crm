const http = require('http');

// First login
const loginData = JSON.stringify({
  email: 'admin@synq.com',
  password: 'admin123'
});

const loginOptions = {
  hostname: 'localhost',
  port: 3001,
  path: '/api/login',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Content-Length': loginData.length
  }
};

const loginReq = http.request(loginOptions, (res) => {
  let data = '';
  res.on('data', chunk => data += chunk);
  res.on('end', () => {
    const result = JSON.parse(data);
    console.log('Login successful, token:', result.token.substring(0, 30) + '...');

    // Now test conversations endpoint
    const convOptions = {
      hostname: 'localhost',
      port: 3001,
      path: '/api/conversations?investorId=firm-0',
      method: 'GET',
      headers: {
        'Authorization': 'Bearer ' + result.token
      }
    };

    const convReq = http.request(convOptions, (convRes) => {
      let convData = '';
      convRes.on('data', chunk => convData += chunk);
      convRes.on('end', () => {
        const conversations = JSON.parse(convData);
        console.log('\nLFX Conversations returned by API (' + conversations.length + '):');
        conversations.forEach(c => {
          console.log('  ' + c.date.split('T')[0] + ' | ' + c.type.padEnd(12) + ' | ' + (c.notes || '').substring(0, 40) + '...');
        });
      });
    });

    convReq.on('error', e => console.error('Conv request error:', e));
    convReq.end();
  });
});

loginReq.on('error', e => console.error('Login error:', e));
loginReq.write(loginData);
loginReq.end();
