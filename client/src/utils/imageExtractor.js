// Utility to extract images from article URLs via meta tags
// Uses a local cache in localStorage to reduce repeated requests

const IMAGE_CACHE_KEY = 'article_image_cache';
const IMAGE_CACHE_EXPIRY = 30 * 24 * 60 * 60 * 1000; // 30 days

export const getArticleImage = async (url) => {
  if (!url) return null;

  try {
    const cached = getImageFromCache(url);
    if (cached !== undefined) return cached;

    const image = await extractImageFromUrl(url);
    cacheImage(url, image || null);
    return image || null;
  } catch (err) {
    console.warn(`Failed to extract image from ${url}:`, err);
    return null;
  }
};

const extractImageFromUrl = async (url) => {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);

    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'
      }
    });

    clearTimeout(timeoutId);

    if (!response.ok) return null;
    const contentType = response.headers.get('content-type') || '';
    if (!contentType.includes('text/html')) return null;

    const html = await response.text();
    const ogImageMatch = html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i)
      || html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i);
    if (ogImageMatch && ogImageMatch[1]) {
      return ogImageMatch[1];
    }

    const twitterImageMatch = html.match(/<meta[^>]+name=["']twitter:image["'][^>]+content=["']([^"']+)["']/i)
      || html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+name=["']twitter:image["']/i);
    if (twitterImageMatch && twitterImageMatch[1]) {
      return twitterImageMatch[1];
    }

    const imgMatch = html.match(/<img[^>]+src=["']([^"']+)["']/i);
    if (imgMatch && imgMatch[1]) {
      const src = imgMatch[1];
      if (src.startsWith('http') || src.startsWith('data:')) {
        return src;
      }
    }

    return null;
  } catch (err) {
    if (err.name !== 'AbortError') {
      console.warn('Image extraction failed:', err);
    }
    return null;
  }
};

const getImageFromCache = (url) => {
  try {
    const cache = JSON.parse(localStorage.getItem(IMAGE_CACHE_KEY) || '{}');
    const entry = cache[url];
    if (!entry) return undefined;

    if (entry.expiry > Date.now()) {
      return entry.image;
    }

    delete cache[url];
    localStorage.setItem(IMAGE_CACHE_KEY, JSON.stringify(cache));
    return undefined;
  } catch (err) {
    console.warn('Cache read error:', err);
    return undefined;
  }
};

const cacheImage = (url, image) => {
  try {
    const cache = JSON.parse(localStorage.getItem(IMAGE_CACHE_KEY) || '{}');
    cache[url] = {
      image,
      expiry: Date.now() + IMAGE_CACHE_EXPIRY
    };
    localStorage.setItem(IMAGE_CACHE_KEY, JSON.stringify(cache));
  } catch (err) {
    console.warn('Cache write error:', err);
  }
};

export default {
  getArticleImage,
  clearImageCache: () => {
    try {
      localStorage.removeItem(IMAGE_CACHE_KEY);
    } catch (err) {
      console.warn('Cache clear error:', err);
    }
  }
};
