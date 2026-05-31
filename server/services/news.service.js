const News = require('../models/News');

const fetchHackerNews = async () => {
  try {
    console.log('[NEWS SERVICE] Fetching top stories from Hacker News API...');
    const topStoriesRes = await fetch('https://hacker-news.firebaseio.com/v0/topstories.json');
    if (!topStoriesRes.ok) throw new Error('Failed to fetch top stories');
    
    const storyIds = await topStoriesRes.json();
    // Scan the top 120 stories to look for security keywords
    const candidateIds = storyIds.slice(0, 120);
    const securityKeywords = [
      'security', 'cyber', 'hack', 'vulnerability', 'exploit', 'breach', 'ransomware',
      'malware', 'phishing', 'leak', 'zero-day', 'cve', 'mitre', 'patch', 'botnet',
      'spyware', 'firewall', 'pentest', 'cryptography', 'auth', 'oauth', 'sql injection',
      'xss', 'csrf', 'backdoor', 'decryption', 'encryption'
    ];

    const newStories = [];

    for (const id of candidateIds) {
      // Check cache first
      const existing = await News.findOne({ hnId: id });
      if (existing) {
        continue;
      }

      try {
        const itemRes = await fetch(`https://hacker-news.firebaseio.com/v0/item/${id}.json`);
        if (!itemRes.ok) continue;
        const item = await itemRes.json();

        if (item && item.title && item.type === 'story') {
          const lowerTitle = item.title.toLowerCase();
          const matchesKeyword = securityKeywords.some(keyword => lowerTitle.includes(keyword));

          if (matchesKeyword) {
            // Create a preview summary based on the title and score
            let summaryText = `A trending security topic with a score of ${item.score || 0} points on Hacker News. `;
            if (lowerTitle.includes('breach') || lowerTitle.includes('leak')) {
              summaryText += 'This article details a recent data exposure incident, highlighting risk mitigation and compromised data attributes.';
            } else if (lowerTitle.includes('vulnerability') || lowerTitle.includes('exploit') || lowerTitle.includes('cve')) {
              summaryText += 'Focuses on a newly uncovered vulnerability vectors, potential exploitation paths, and available hotfixes.';
            } else if (lowerTitle.includes('ransomware') || lowerTitle.includes('malware')) {
              summaryText += 'Discusses active malware campaigns, indicators of compromise (IoC), and affected platforms.';
            } else {
              summaryText += 'Examines modern threat landscapes, defensive postures, and secure system design.';
            }

            const story = await News.create({
              hnId: item.id,
              title: item.title,
              url: item.url || `https://news.ycombinator.com/item?id=${item.id}`,
              score: item.score || 0,
              time: item.time || Math.floor(Date.now() / 1000),
              summary: summaryText
            });
            newStories.push(story);
          }
        }
      } catch (err) {
        console.error(`[NEWS SERVICE] Error fetching item ${id}:`, err.message);
      }
    }

    console.log(`[NEWS SERVICE] Done. Synced ${newStories.length} new stories.`);
    return newStories;
  } catch (error) {
    console.error('[NEWS SERVICE] Error running news feed sync:', error);
    // If Hacker News API is down, seed mock stories so the UI is never empty
    return await seedMockNewsIfEmpty();
  }
};

const seedMockNewsIfEmpty = async () => {
  const count = await News.countDocuments();
  if (count > 0) return [];

  console.log('[NEWS SERVICE] Seeding mock cybersecurity stories...');
  const mockStories = [
    {
      hnId: 990001,
      title: 'Critical RCE Vulnerability Discovered in Popular VPN Protocols',
      url: 'https://news.ycombinator.com',
      score: 342,
      time: Math.floor(Date.now() / 1000) - 3600,
      summary: 'A critical remote code execution vulnerability has been uncovered in enterprise VPN protocols, allowing unauthenticated threat actors to bypass security layers and achieve kernel execution.'
    },
    {
      hnId: 990002,
      title: 'Major Data Breach Exposures Millions of SaaS Account Secrets',
      url: 'https://news.ycombinator.com',
      score: 512,
      time: Math.floor(Date.now() / 1000) - 7200,
      summary: 'A misconfigured cloud storage bucket exposed developer API keys, database credentials, and raw passwords for a leading automation SaaS provider.'
    },
    {
      hnId: 990003,
      title: 'New Ransomware Targets Linux-Based Hypervisors and Virtual Machines',
      url: 'https://news.ycombinator.com',
      score: 189,
      time: Math.floor(Date.now() / 1000) - 86400,
      summary: 'Security researchers observed a new ELF-based ransomware strain specifically engineered to automate VM encryption by targetting hypervisor administrative shells.'
    },
    {
      hnId: 990004,
      title: 'Why Multi-Factor Authentication (MFA) Bypass Attacks Are Skyrocketing',
      url: 'https://news.ycombinator.com',
      score: 290,
      time: Math.floor(Date.now() / 1000) - 172800,
      summary: 'Analysis of session hijacking techniques, reverse-proxy phishing kits, and SMS SIM-swapping operations that enable cybercriminals to bypass active MFA controls.'
    }
  ];

  const seeded = [];
  for (const story of mockStories) {
    const created = await News.create(story);
    seeded.push(created);
  }
  return seeded;
};

module.exports = { fetchHackerNews, seedMockNewsIfEmpty };
