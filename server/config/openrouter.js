let OpenRouter = null;
try {
  // Attempt to require the optional OpenRouter SDK. If not installed, fall back to the simulator.
  OpenRouter = require('@openrouter/sdk').OpenRouter;
} catch (err) {
  console.warn('[AI API] @openrouter/sdk not available, using local simulator fallback.');
}

const apiKey = process.env.OPENROUTER_API_KEY;
const defaultModel = process.env.OPENROUTER_MODEL || 'openai/gpt-oss-120b:free';
const openrouter = (apiKey && OpenRouter) ? new OpenRouter({ apiKey }) : null;

const getAIResponse = async (messages, model = defaultModel) => {
  if (!apiKey || !openrouter) {
    console.log('[AI API] No OPENROUTER_API_KEY set. Triggering local mock response generator.');
    return simulateAIResponse(messages);
  }

  try {
    const completion = await openrouter.chat.send({
      model,
      messages,
      temperature: 0.4,
      stream: false
    });

    return {
      content: completion?.choices?.[0]?.message?.content || '',
      tokensUsed: completion?.usage?.total_tokens ?? 0,
      model: completion?.model || model
    };
  } catch (error) {
    console.error('OpenRouter API request failed, falling back to mock:', error);
    return simulateAIResponse(messages);
  }
};

const simulateAIResponse = (messages) => {
  const lastMessage = messages[messages.length - 1].content.toLowerCase();
  let responseText = '';

  if (lastMessage.includes('password')) {
    responseText = 'Use a minimum of 12-16 character passwords with mixed upper-case, lower-case, numeric, and special characters. Require multi-factor authentication for all remote and privileged access, and store credentials in an approved password manager instead of reusing them across services. For example, enforce MFA on VPN and admin consoles so a leaked password alone cannot grant access.';
  } else if (lastMessage.includes('phishing') || lastMessage.includes('email')) {
    responseText = 'Protect against phishing by configuring SPF, DKIM, and DMARC for your email domains, filtering suspicious attachments and links at the gateway, and training people to verify unexpected requests through a second channel. If an employee receives a credential reset link from an unknown sender, they should confirm via phone or internal chat before taking action.';
  } else if (lastMessage.includes('malware') || lastMessage.includes('virus') || lastMessage.includes('ransomware')) {
    responseText = 'Defend endpoints with layered protections: deploy endpoint detection and response (EDR), keep operating systems and applications patched, and maintain offline encrypted backups. If a file share is targeted by ransomware, isolate the affected host immediately and restore from a clean backup rather than paying the attacker.';
  } else if (lastMessage.includes('hello') || lastMessage.includes('hi') || lastMessage.includes('help')) {
    responseText = 'I am CyberTips AI, your cybersecurity advisor. Ask me a specific question about threats, controls, incident response, or secure architecture and I will give you a direct, practical answer.';
  } else {
    responseText = 'Please provide the specific security issue or environment you need help with, such as DDoS mitigation, securing remote access, detecting phishing, or hardening a web app. That lets me give you a direct and practical recommendation.';
  }

  return {
    content: responseText,
    tokensUsed: 120,
    model: 'cybertips-local-model'
  };
};

module.exports = { getAIResponse };
