const http = require('http');
const mongoose = require('mongoose');
const User = require('./models/User');

const tests = {
  passed: 0,
  failed: 0,
  results: []
};

const makeRequest = (options, body) => {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          resolve({ status: res.statusCode, body: parsed, raw: data });
        } catch (e) {
          resolve({ status: res.statusCode, body: data, raw: data });
        }
      });
    });
    req.on('error', reject);
    if (body) req.write(body);
    req.end();
  });
};

const test = (name, passed, details) => {
  if (passed) {
    tests.passed++;
    console.log(`✓ PASS: ${name}`);
  } else {
    tests.failed++;
    console.log(`✗ FAIL: ${name} - ${details}`);
  }
  tests.results.push({ name, passed, details });
};

(async () => {
  try {
    await mongoose.connect('mongodb://localhost:27017/cybertips');
    console.log('\n========== END-TO-END AUTH TEST ==========\n');

    // ==================== ADMIN LOGIN FLOW ====================
    console.log('--- ADMIN LOGIN FLOW ---\n');

    // 1. Admin login request
    const adminLoginBody = JSON.stringify({ email: 'admin@cybertips.ai', password: 'AdminPass123!' });
    const adminLoginResp = await makeRequest({
      hostname: 'localhost',
      port: 6000,
      path: '/api/auth/login',
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(adminLoginBody) }
    }, adminLoginBody);

    test('Admin login request succeeds', adminLoginResp.status === 200 && adminLoginResp.body?.success, 
      `Status: ${adminLoginResp.status}, Success: ${adminLoginResp.body?.success}`);

    const adminTempToken = adminLoginResp.body?.token;
    test('Admin temp token generated', !!adminTempToken, 'No token in response');

    // 2. Get OTP from DB
    let adminUser = await User.findOne({ email: 'admin@cybertips.ai' });
    const adminOtp = adminUser?.otpCode;
    test('Admin OTP created in DB', !!adminOtp, `OTP: ${adminOtp}`);

    // 3. Verify OTP
    const adminVerifyBody = JSON.stringify({ otpCode: adminOtp });
    const adminVerifyResp = await makeRequest({
      hostname: 'localhost',
      port: 6000,
      path: '/api/auth/verify-otp',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(adminVerifyBody),
        Authorization: `Bearer ${adminTempToken}`
      }
    }, adminVerifyBody);

    test('Admin OTP verification succeeds', adminVerifyResp.status === 200 && adminVerifyResp.body?.success,
      `Status: ${adminVerifyResp.status}, Success: ${adminVerifyResp.body?.success}`);

    const adminSessionToken = adminVerifyResp.body?.token;
    test('Admin session token generated', !!adminSessionToken, 'No session token');
    
    const adminUser2 = adminVerifyResp.body?.user;
    test('Admin user object returned', !!adminUser2, 'No user object');
    test('Admin role is "admin"', adminUser2?.role === 'admin', `Role: ${adminUser2?.role}`);
    test('Admin user data correct', adminUser2?.email === 'admin@cybertips.ai', `Email: ${adminUser2?.email}`);

    // ==================== USER LOGIN FLOW ====================
    console.log('\n--- USER LOGIN FLOW ---\n');

    // 1. User login request
    const userLoginBody = JSON.stringify({ email: 'user@cybertips.ai', password: 'UserPass123!' });
    const userLoginResp = await makeRequest({
      hostname: 'localhost',
      port: 6000,
      path: '/api/auth/login',
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(userLoginBody) }
    }, userLoginBody);

    test('User login request succeeds', userLoginResp.status === 200 && userLoginResp.body?.success,
      `Status: ${userLoginResp.status}, Success: ${userLoginResp.body?.success}`);

    const userTempToken = userLoginResp.body?.token;
    test('User temp token generated', !!userTempToken, 'No token in response');

    // 2. Get OTP from DB
    let userDbUser = await User.findOne({ email: 'user@cybertips.ai' });
    const userOtp = userDbUser?.otpCode;
    test('User OTP created in DB', !!userOtp, `OTP: ${userOtp}`);

    // 3. Verify OTP
    const userVerifyBody = JSON.stringify({ otpCode: userOtp });
    const userVerifyResp = await makeRequest({
      hostname: 'localhost',
      port: 6000,
      path: '/api/auth/verify-otp',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(userVerifyBody),
        Authorization: `Bearer ${userTempToken}`
      }
    }, userVerifyBody);

    test('User OTP verification succeeds', userVerifyResp.status === 200 && userVerifyResp.body?.success,
      `Status: ${userVerifyResp.status}, Success: ${userVerifyResp.body?.success}`);

    const userSessionToken = userVerifyResp.body?.token;
    test('User session token generated', !!userSessionToken, 'No session token');
    
    const userObj = userVerifyResp.body?.user;
    test('User object returned', !!userObj, 'No user object');
    test('User role is "user"', userObj?.role === 'user', `Role: ${userObj?.role}`);
    test('User data correct', userObj?.email === 'user@cybertips.ai', `Email: ${userObj?.email}`);

    // ==================== ROUTE PROTECTION ====================
    console.log('\n--- ROUTE PROTECTION ---\n');

    // Test accessing admin route with user token
    const userAdminResp = await makeRequest({
      hostname: 'localhost',
      port: 6000,
      path: '/api/admin/users',
      method: 'GET',
      headers: {
        Authorization: `Bearer ${userSessionToken}`
      }
    });

    test('User cannot access admin route', userAdminResp.status === 403 || userAdminResp.status === 401,
      `Status: ${userAdminResp.status}`);

    // Test accessing protected route without token
    const noTokenResp = await makeRequest({
      hostname: 'localhost',
      port: 6000,
      path: '/api/users/profile',
      method: 'GET',
      headers: {}
    });

    test('Unauthenticated request blocked', noTokenResp.status === 401,
      `Status: ${noTokenResp.status}`);

    // ==================== TOKEN PERSISTENCE ====================
    console.log('\n--- TOKEN PERSISTENCE ---\n');

    // Verify admin token works on refresh
    const adminRefreshResp = await makeRequest({
      hostname: 'localhost',
      port: 6000,
      path: '/api/auth/me',
      method: 'GET',
      headers: {
        Authorization: `Bearer ${adminSessionToken}`
      }
    });

    test('Admin token persists', adminRefreshResp.status === 200 && adminRefreshResp.body?.user?.role === 'admin',
      `Status: ${adminRefreshResp.status}, Role: ${adminRefreshResp.body?.user?.role}`);

    // Verify user token works on refresh
    const userRefreshResp = await makeRequest({
      hostname: 'localhost',
      port: 6000,
      path: '/api/auth/me',
      method: 'GET',
      headers: {
        Authorization: `Bearer ${userSessionToken}`
      }
    });

    test('User token persists', userRefreshResp.status === 200 && userRefreshResp.body?.user?.role === 'user',
      `Status: ${userRefreshResp.status}, Role: ${userRefreshResp.body?.user?.role}`);

    // ==================== RESULTS ====================
    console.log('\n========== TEST SUMMARY ==========\n');
    console.log(`✓ Passed: ${tests.passed}`);
    console.log(`✗ Failed: ${tests.failed}`);
    console.log(`Total: ${tests.passed + tests.failed}\n`);

    if (tests.failed > 0) {
      console.log('Failed tests:');
      tests.results.filter(r => !r.passed).forEach(r => {
        console.log(`  - ${r.name}: ${r.details}`);
      });
    }

  } catch (error) {
    console.error('TEST ERROR', error);
  } finally {
    await mongoose.disconnect();
  }
})();
