// A stand-in for the Triage agent when no model is available (`dev` without a key, `chat Triage --stub`).
// It answers in the same shape the real agent is told to use, from the same published articles.

interface Article {
  title?: unknown;
  body?: unknown;
}

const URGENT = /deleted|lost|cannot work|can't work|down|today/i;
const HIGH = /not syncing|sync|broken|error|crash/i;
const LOW = /idea|export|print|feature/i;

export function triageStub(articles: Article[], message: string): string {
  const words = message.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2);
  const best = articles
    .map((a) => ({ a, score: words.reduce((n, w) => n + (String(a.title).toLowerCase().includes(w) ? 3 : 0) + (String(a.body).toLowerCase().includes(w) ? 1 : 0), 0) }))
    .filter((x) => x.score > 0)
    .sort((x, y) => y.score - x.score)[0]?.a;
  const priority = URGENT.test(message) ? 'URGENT' : HIGH.test(message) ? 'HIGH' : LOW.test(message) ? 'LOW' : 'NORMAL';
  const help = best
    ? `Here is what usually fixes this, from our article "${String(best.title)}":\n\n${String(best.body)}`
    : 'We are looking into this and will get back to you shortly with next steps.';
  return [
    `Priority: ${priority}`,
    'Reply:',
    'Hi there,',
    '',
    `Thanks for getting in touch. ${help}`,
    '',
    "If that doesn't solve it, reply to this email and we'll take it from there.",
    '',
    'The Quillfeather support team',
  ].join('\n');
}
