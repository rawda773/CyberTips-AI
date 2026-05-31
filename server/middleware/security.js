// NoSQL Injection Prevention: removes keys starting with $ from request body/query/params
const sanitizeNoSQL = (obj) => {
  if (obj instanceof Array) {
    for (let i = 0; i < obj.length; i++) {
      if (typeof obj[i] === 'object' && obj[i] !== null) {
        sanitizeNoSQL(obj[i]);
      }
    }
  } else if (typeof obj === 'object' && obj !== null) {
    for (const key in obj) {
      if (key.startsWith('$') || key.includes('.')) {
        console.warn(`[SECURITY WARNING] Potential MongoDB injection attempt blocked on key: ${key}`);
        delete obj[key];
      } else if (typeof obj[key] === 'object' && obj[key] !== null) {
        sanitizeNoSQL(obj[key]);
      }
    }
  }
  return obj;
};

// XSS Protection: basic HTML escaping
const escapeHTML = (str) => {
  if (typeof str !== 'string') return str;
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .replace(/\//g, '&#x2F;');
};

const sanitizeXSS = (obj) => {
  if (obj instanceof Array) {
    for (let i = 0; i < obj.length; i++) {
      if (typeof obj[i] === 'string') {
        obj[i] = escapeHTML(obj[i]);
      } else if (typeof obj[i] === 'object' && obj[i] !== null) {
        sanitizeXSS(obj[i]);
      }
    }
  } else if (typeof obj === 'object' && obj !== null) {
    for (const key in obj) {
      if (typeof obj[key] === 'string') {
        obj[key] = escapeHTML(obj[key]);
      } else if (typeof obj[key] === 'object' && obj[key] !== null) {
        sanitizeXSS(obj[key]);
      }
    }
  }
  return obj;
};

const securitySanitizer = (req, res, next) => {
  if (req.body) {
    req.body = sanitizeNoSQL(req.body);
    req.body = sanitizeXSS(req.body);
  }
  if (req.query) {
    req.query = sanitizeNoSQL(req.query);
    req.query = sanitizeXSS(req.query);
  }
  if (req.params) {
    req.params = sanitizeNoSQL(req.params);
    req.params = sanitizeXSS(req.params);
  }
  next();
};

module.exports = { securitySanitizer };
