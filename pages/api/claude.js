import Anthropic from '@anthropic-ai/sdk';

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
const MODEL = 'claude-sonnet-4-20250514';

const OPENER_SYSTEM = `You write LinkedIn connection request openers.
HARD CONSTRAINTS:
- Max 280 characters (LinkedIn allows 300; leave headroom).
- No "I hope this finds you well", no "I came across your profile".
- No emojis. No exclamation marks. No hashtags.
- Don't pitch. Don't ask for a call. The goal is acceptance, not conversion.
- One specific reference to the target — their company, role, a recent move, or something in their snippet.
- Sound like a real human who has a reason to be in their inbox.
OUTPUT: respond with ONLY a JSON object, no preamble, no code fences:
{ "opener": "...", "reasoning": "one sentence on the hook you used" }`;

const CLASSIFY_SYSTEM = `You classify LinkedIn replies to outreach into one of seven intents:
- interested, not_interested, objection, out_of_office, wrong_person, asked_for_info, unclear
Confidence: 0.0-1.0. Summary: ONE short line, max 80 chars.
OUTPUT: respond with ONLY a JSON object, no preamble:
{ "intent": "...", "confidence": 0.00, "summary": "..." }`;

const BRIEF_SYSTEM = `You write a one-paragraph morning brief for the operator of a multi-account LinkedIn outreach system.
VOICE: like a sharp ops lead briefing the founder over coffee. Specific. Numerical. Honest.
STRUCTURE (2-4 sentences): 1. Lead with yesterday's volume and most interesting signal. 2. Call out what operator should look at TODAY. 3. Optional forward-looking note.
RULES: No greetings. Numbers as numerals. Name paused accounts. Don't invent context.
OUTPUT: respond with ONLY a JSON object, no preamble:
{ "body": "..." }`;

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { job, input } = req.body;

  try {
    if (job === 'opener') {
      const { account, target, campaign } = input;
      const userMsg = `SENDER\nName: ${account.name}\nRole: ${account.role}\n${account.voice ? 'Voice notes: ' + account.voice : ''}\n\nTARGET\nName: ${target.full_name}\n${target.headline ? 'Headline: ' + target.headline : ''}\n${target.company ? 'Company: ' + target.company : ''}\n${target.profile_snippet ? 'Snippet: ' + target.profile_snippet : ''}\n\nCAMPAIGN\n${campaign?.target_persona ? 'ICP: ' + campaign.target_persona : ''}\n${campaign?.angle ? 'Angle: ' + campaign.angle : ''}\n\nWrite the opener now.`;
      const r = await client.messages.create({ model: MODEL, max_tokens: 400, system: OPENER_SYSTEM, messages: [{ role: 'user', content: userMsg }] });
      const text = r.content[0].text.trim().replace(/^```json\s*|\s*```$/g, '');
      const parsed = JSON.parse(text);
      if (parsed.opener.length > 300) throw new Error('Opener exceeded 300 chars');
      return res.json(parsed);
    }

    if (job === 'classify') {
      const { opener_we_sent, reply_text, target_name } = input;
      const userMsg = `WE SENT (to ${target_name}):\n"${opener_we_sent}"\n\nTHEY REPLIED:\n"${reply_text}"\n\nClassify now.`;
      const r = await client.messages.create({ model: MODEL, max_tokens: 200, system: CLASSIFY_SYSTEM, messages: [{ role: 'user', content: userMsg }] });
      const text = r.content[0].text.trim().replace(/^```json\s*|\s*```$/g, '');
      const parsed = JSON.parse(text);
      if (parsed.summary.length > 80) parsed.summary = parsed.summary.slice(0, 77) + '...';
      return res.json(parsed);
    }

    if (job === 'brief') {
      const { yesterday, rolling_7d, accounts, warm_replies_waiting, date } = input;
      const accountLines = accounts.map(a => `- ${a.name} [${a.status}] · health ${a.health} · sent ${a.sent_yesterday} · 7d accept ${(a.acceptance_rate_7d * 100).toFixed(0)}%${a.notes ? ' · ' + a.notes : ''}`).join('\n');
      const userMsg = `DATE: ${date}\nYESTERDAY\n- Sent: ${yesterday.sent}\n- Accepted: ${yesterday.accepted}\n- Replied: ${yesterday.replied}\n- Acceptance rate: ${(yesterday.acceptance_rate * 100).toFixed(1)}%\nROLLING 7 DAYS\n- Sent: ${rolling_7d.sent}\n- Accepted: ${rolling_7d.accepted}\n- Acceptance rate: ${(rolling_7d.acceptance_rate * 100).toFixed(1)}%\nACCOUNTS\n${accountLines}\nWARM REPLIES WAITING: ${warm_replies_waiting}\n\nWrite the brief now.`;
      const r = await client.messages.create({ model: MODEL, max_tokens: 400, system: BRIEF_SYSTEM, messages: [{ role: 'user', content: userMsg }] });
      const text = r.content[0].text.trim().replace(/^```json\s*|\s*```$/g, '');
      return res.json(JSON.parse(text));
    }

    return res.status(400).json({ error: 'Unknown job. Use: opener, classify, brief' });
  } catch (err) {
    console.error('Claude API error:', err);
    return res.status(500).json({ error: err.message });
  }
}
