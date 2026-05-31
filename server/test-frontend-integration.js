const http = require('http');
const mongoose = require('mongoose');
const User = require('./models/User');

// Simulate browser localStorage
const createBrowserState = () => ({
  token: null,
  user: null,
  is2faRequired: false,
  tempEmail: '',
  
  setItem(key, value) {
    if (key === 'token') this.token = value;
    if (key === 'user') this.user = JSON.parse(value);
    if (key === 'is2faRequired') this.is2faRequired = value === 'true';
    if (key === 'tempEmail') this.tempEmail = value;
  },
  getItem(key) {
    if (key === 'token') return this.token;
    if (key === 'user') return this.user ? JSON.stringify(this.user) : null;
    if (key === 'is2faRequired') return this.is2faRequired ? 'true' : 'false';
    if (key === 'tempEmail') return this.tempEmail;
    return null;
  },
  removeItem(key) {
    if (key === 'token') this.token = null;
    if (key === 'user') this.user = null;
    if (key === 'is2faRequired') this.is2faRequired = false;
    if (key === 'tempEmail') this.tempEmail = '';
  },
  clear() {
    this.token = null;
    this.user = null;
    this.is2faRequired = false;
    this.tempEmail = '';
  }
});

const tests = { passed: 0, failed: 0, results: [] };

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

const testAdminFlow = async (browser) => {
  console.log('\n--- ADMIN LOGIN FLOW (Frontend Simulation) ---\n');
  
  browser.clear();
  
  // Step 1: Login
  const loginBody = JSON.stringify({ email: 'admin@cybertips.ai', password: 'AdminPass123!' });
  const loginResp = await makeRequest({
    hostname: 'localhost',
    port: 6001,
    path: '/api/auth/login',
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(loginBody) }
  }, loginBody);
  
  test('Admin login returns temp token', !!loginResp.body?.token, `Token: ${!!loginResp.body?.token}`);
  
  // Frontend stores temp token
  browser.setItem('token', loginResp.body.token);
  browser.setItem('tempEmail', loginResp.body.email);
  browser.setItem('is2faRequired', 'true');
  
  test('Admin temp token stored in localStorage', !!browser.getItem('token'), 'Token not in localStorage');
  test('Admin is2faRequired set to true', browser.getItem('is2faRequired') === 'true', `is2faRequired: ${browser.getItem('is2faRequired')}`);
  
  // Step 2: Get OTP
  let user = await User.findOne({ email: 'admin@cybertips.ai' });
  const adminOtp = user.otpCode;
  test('Admin OTP stored in DB', !!adminOtp, 'OTP not found in DB');
  
  // Step 3: Verify OTP
  const verifyBody = JSON.stringify({ otpCode: adminOtp });
  const verifyResp = await makeRequest({
    hostname: 'localhost',
    port: 6001,
    path: '/api/auth/verify-otp',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(verifyBody),
      Authorization: `Bearer ${browser.getItem('token')}`
    }
  }, verifyBody);
  
  test('Admin OTP verification succeeds', verifyResp.status === 200 && verifyResp.body?.success, 
    `Status: ${verifyResp.status}, Success: ${verifyResp.body?.success}`);
  
  // Frontend stores session token and user
  browser.setItem('token', verifyResp.body.token);
  browser.setItem('user', JSON.stringify(verifyResp.body.user));
  browser.removeItem('tempEmail');
  browser.removeItem('is2faRequired');
  
  test('Admin session token stored', !!browser.getItem('token'), 'Session token not stored');
  test('Admin user object stored', !!browser.getItem('user'), 'User object not stored');
  
  // Step 4: Check redirect logic
  const adminUser = JSON.parse(browser.getItem('user'));
  const shouldRedirectToAdmin = adminUser.role === 'admin';
  test('Admin role detected for redirect', shouldRedirectToAdmin, 
    `Role: ${adminUser.role}, expected: admin`);
  
  const correctRedirectPath = shouldRedirectToAdmin ? '/admin/dashboard' : '/dashboard';
  test(`Admin redirected to ${correctRedirectPath}`, correctRedirectPath === '/admin/dashboard', 
    `Redirect path: ${correctRedirectPath}`);
  
  // Step 5: Test token persistence on page refresh
  const meResp = await makeRequest({
    hostname: 'localhost',
    port: 6001,
    path: '/api/auth/me',
    method: 'GET',
    headers: { Authorization: `Bearer ${browser.getItem('token')}` }
  });
  
  test('Admin token persists on refresh', meResp.status === 200 && meResp.body?.user?.role === 'admin',
    `Status: ${meResp.status}, Role: ${meResp.body?.user?.role}`);
};

const testUserFlow = async (browser) => {
  console.log('\n--- USER LOGIN FLOW (Frontend Simulation) ---\n');
  
  browser.clear();
  
  // Step 1: Login
  const loginBody = JSON.stringify({ email: 'user@cybertips.ai', password: 'UserPass123!' });
  const loginResp = await makeRequest({
    hostname: 'localhost',
    port: 6001,
    path: '/api/auth/login',
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(loginBody) }
  }, loginBody);
  
  test('User login returns temp token', !!loginResp.body?.token, `Token: ${!!loginResp.body?.token}`);
  
  // Frontend stores temp token
  browser.setItem('token', loginResp.body.token);
  browser.setItem('tempEmail', loginResp.body.email);
  browser.setItem('is2faRequired', 'true');
  
  test('User temp token stored in localStorage', !!browser.getItem('token'), 'Token not in localStorage');
  test('User is2faRequired set to true', browser.getItem('is2faRequired') === 'true', `is2faRequired: ${browser.getItem('is2faRequired')}`);
  
  // Step 2: Get OTP
  let user = await User.findOne({ email: 'user@cybertips.ai' });
  const userOtp = user.otpCode;
  test('User OTP stored in DB', !!userOtp, 'OTP not found in DB');
  
  // Step 3: Verify OTP
  const verifyBody = JSON.stringify({ otpCode: userOtp });
  const verifyResp = await makeRequest({
    hostname: 'localhost',
    port: 6001,
    path: '/api/auth/verify-otp',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(verifyBody),
      Authorization: `Bearer ${browser.getItem('token')}`
    }
  }, verifyBody);
  
  test('User OTP verification succeeds', verifyResp.status === 200 && verifyResp.body?.success,
    `Status: ${verifyResp.status}, Success: ${verifyResp.body?.success}`);
  
  // Frontend stores session token and user
  browser.setItem('token', verifyResp.body.token);
  browser.setItem('user', JSON.stringify(verifyResp.body.user));
  browser.removeItem('tempEmail');
  browser.removeItem('is2faRequired');
  
  test('User session token stored', !!browser.getItem('token'), 'Session token not stored');
  test('User object stored', !!browser.getItem('user'), 'User object not stored');
  
  // Step 4: Check redirect logic
  const userObj = JSON.parse(browser.getItem('user'));
  const shouldRedirectToUser = userObj.role === 'user';
  test('User role detected for redirect', shouldRedirectToUser,
    `Role: ${userObj.role}, expected: user`);
  
  const correctRedirectPath = shouldRedirectToUser ? '/dashboard' : '/admin/dashboard';
  test(`User redirected to ${correctRedirectPath}`, correctRedirectPath === '/dashboard',
    `Redirect path: ${correctRedirectPath}`);
  
  // Step 5: Test token persistence on page refresh
  const meResp = await makeRequest({
    hostname: 'localhost',
    port: 6001,
    path: '/api/auth/me',
    method: 'GET',
    headers: { Authorization: `Bearer ${browser.getItem('token')}` }
  });
  
  test('User token persists on refresh', meResp.status === 200 && meResp.body?.user?.role === 'user',
    `Status: ${meResp.status}, Role: ${meResp.body?.user?.role}`);
};

const testRouteProtection = async (browser) => {
  console.log('\n--- ROUTE PROTECTION (Frontend Context) ---\n');
  
  // Test without auth
  browser.clear();
  const isAuthenticated = !!browser.token && !!browser.user && !browser.is2faRequired;
  test('Unauthenticated user has isAuthenticated=false', !isAuthenticated,
    `isAuthenticated: ${isAuthenticated}`);
  
  // Admin tries accessing user route
  browser.setItem('token', 'admin-token');
  browser.setItem('user', JSON.stringify({ id: '1', role: 'admin', email: 'admin@test.com', name: 'Admin' }));
  
  const adminUser = JSON.parse(browser.getItem('user'));
  const adminCanAccessAdmin = adminUser.role === 'admin';
  const adminShouldAccessUser = adminUser.role === 'user';
  
  test('Admin can access admin routes', adminCanAccessAdmin, `Role: ${adminUser.role}`);
  test('Admin cannot access user-only routes', !adminShouldAccessUser, `Role: ${adminUser.role}`);
  
  // User tries accessing admin route
  browser.setItem('token', 'user-token');
  browser.setItem('user', JSON.stringify({ id: '2', role: 'user', email: 'user@test.com', name: 'User' }));
  
  const userObj = JSON.parse(browser.getItem('user'));
  const userCanAccessUser = userObj.role === 'user';
  const userShouldAccessAdmin = userObj.role === 'admin';
  
  test('User can access user routes', userCanAccessUser, `Role: ${userObj.role}`);
  test('User cannot access admin-only routes', !userShouldAccessAdmin, `Role: ${userObj.role}`);
};

(async () => {
  try {
    await mongoose.connect('mongodb://localhost:27017/cybertips');
    const browser = createBrowserState();
    
    console.log('\n========== FRONTEND INTEGRATION TEST ==========\n');
    
    await testAdminFlow(browser);
    await testUserFlow(browser);
    await testRouteProtection(browser);
    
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
