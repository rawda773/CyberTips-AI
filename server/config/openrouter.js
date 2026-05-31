const getAIResponse = async (messages, model = 'meta-llama/llama-3-8b-instruct:free') => {
  const apiKey = process.env.OPENROUTER_API_KEY;

  if (!apiKey) {
    console.log('[AI API] No OPENROUTER_API_KEY set. Triggering local mock response generator.');
    return simulateAIResponse(messages);
  }

  try {
    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://cybertips.ai',
        'X-Title': 'CyberTips AI Platform'
      },
      body: JSON.stringify({
        model: model,
        messages: messages,
        temperature: 0.7,
        max_tokens: 800
      })
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`OpenRouter API responded with status ${response.status}: ${errText}`);
    }

    const data = await response.json();
    return {
      content: data.choices[0].message.content,
      tokensUsed: data.usage ? data.usage.total_tokens : 100,
      model: data.model || model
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
    responseText = `**CyberTips AI Security Agent Recommendation:**\n\nFor optimal password security, adhere to these guidelines:\n1. **Length**: Minimum 16 characters.\n2. **Complexity**: Mix uppercase, lowercase, numbers, and special symbols (e.g., \`@, #, $, %\`).\n3. **Uniqueness**: Never reuse passwords across accounts. If one service is compromised, it puts all others at risk.\n4. **Password Manager**: Use a trusted local or encrypted cloud password manager (like Bitwarden or 1Password).\n5. **MFA**: Always enable Multi-Factor Authentication alongside passwords.`;
  } else if (lastMessage.includes('phishing') || lastMessage.includes('email')) {
    responseText = `**Phishing Detection & Prevention Guide:**\n\nPhishing remains the #1 initial access vector for ransomware campaigns. Protect yourself by:\n- **Sender Verification**: Check the actual email domain header, not just the display name.\n- **Urgency Hooks**: Be cautious of emails demanding immediate action, wire transfers, or password resets.\n- **Link inspection**: Hover over hyperlinks to inspect the destination URL before clicking.\n- **MFA Bypass Protection**: Do not approve push notifications or input OTP codes from links you did not request directly.`;
  } else if (lastMessage.includes('malware') || lastMessage.includes('virus') || lastMessage.includes('ransomware')) {
    responseText = `**Malware Defense Advisory:**\n\nTo safeguard endpoints against malware infection:\n- Keep operating systems, browsers, and utility applications updated automatically.\n- Enable built-in host protections (e.g., Windows Defender or macOS XProtect) and set up Endpoint Detection and Response (EDR) agents.\n- Avoid downloading files from untrusted sources, public torrents, or crack utility sites.\n- Perform regular automated backups of offline systems to prevent ransomware loss.`;
  } else if (lastMessage.includes('hello') || lastMessage.includes('hi') || lastMessage.includes('help')) {
    responseText = `Hello! I am **CyberTips AI**, your dedicated virtual security operations center (vSOC) assistant. I can help analyze potential threats, review configurations, suggest password policies, and clarify terms related to vulnerabilities. How can I assist with your cybersecurity operations today?`;
  } else {
    responseText = `Thank you for contacting **CyberTips AI**. Regarding your inquiry: "${messages[messages.length - 1].content}"\n\nWe recommend auditing logs for indicators of compromise (IoC) and enforcing strict Zero Trust principles across the network segment. Feel free to provide more technical details (like specific error messages or network protocols) so I can help analyze further.`;
  }

  return {
    content: responseText,
    tokensUsed: 120,
    model: 'cybertips-local-model'
  };
};

module.exports = { getAIResponse };
