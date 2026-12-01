// Utility to map tip categories to images
// Uses local images in /public/images/tips/ and falls back to a local default.

const defaultTipImage = '/images/tips/default-tip.svg';

const categoryImageMap = {
  'Password Security': '/images/tips/password-security.svg',
  'Phishing Awareness': '/images/tips/phishing.svg',
  'Social Engineering': '/images/tips/phishing.svg',
  'Malware Protection': '/images/tips/malware.svg',
  'Safe Browsing': '/images/tips/web-security.svg',
  'Mobile Security': '/images/tips/cloud-security.svg',
  'Data Privacy': '/images/tips/data-breach.svg',
  'Network Security': '/images/tips/network-security.svg',
  'Cloud Security': '/images/tips/cloud-security.svg',
  'Incident Response': '/images/tips/data-breach.svg',
  'Device Security': '/images/tips/malware.svg',
  'Phishing': '/images/tips/phishing.svg',
  'Password': '/images/tips/password-security.svg',
  'Privacy': '/images/tips/data-breach.svg',
  'Malware': '/images/tips/malware.svg',
  'Ransomware': '/images/tips/ransomware.svg',
  'Two-Factor Authentication': '/images/tips/two-factor-authentication.svg',
  '2FA': '/images/tips/two-factor-authentication.svg',
  'Data Breach': '/images/tips/data-breach.svg',
  'Cloud Security': '/images/tips/cloud-security.svg',
  'Email Security': '/images/tips/phishing.svg',
  'Account Security': '/images/tips/password-security.svg',
  'Application Security': '/images/tips/network-security.svg',
  'Endpoint Security': '/images/tips/malware.svg',
  'VPN': '/images/tips/network-security.svg',
  'Encryption': '/images/tips/password-security.svg',
  'Authentication': '/images/tips/two-factor-authentication.svg',
  'Access Control': '/images/tips/password-security.svg',
  'Security Awareness': '/images/tips/default-tip.svg',
};

export const getTipImage = (category) => {
  if (!category) {
    return defaultTipImage;
  }

  if (categoryImageMap[category]) {
    return categoryImageMap[category];
  }

  const normalizedCategory = Object.keys(categoryImageMap).find(
    (key) => key.toLowerCase() === category.toLowerCase()
  );

  if (normalizedCategory) {
    return categoryImageMap[normalizedCategory];
  }

  return defaultTipImage;
};

export const getAllCategoryImages = () => categoryImageMap;

export default {
  getTipImage,
  getAllCategoryImages,
  categoryImageMap,
  defaultTipImage,
};
