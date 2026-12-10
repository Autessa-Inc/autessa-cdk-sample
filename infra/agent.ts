/**
 * Triage: reads a new ticket, looks for help articles, and suggests a priority and a reply for a person to send.
 * It can only search published articles. It never changes a ticket or emails anyone; staff review the suggestion in
 * the staff desk and send it themselves.
 */
import { Agent, FirewallPolicy, type Project, type Tool } from '@autessa/cdk';

export const TRIAGE_INSTRUCTIONS = `You triage new support tickets for a note-taking app.

For each ticket:
1. Call search_articles with the customer's problem in a few words.
2. Pick a priority: URGENT when the customer can't work at all or may lose data, HIGH when a main feature is broken,
   NORMAL for most questions, LOW for ideas and small annoyances.
3. Write a short, friendly reply the agent can send. Use the articles you found; never make up steps.
4. Never repeat card numbers, passwords or other sensitive values, even if the ticket contains them.

Answer in exactly this shape:
Priority: <LOW, NORMAL, HIGH or URGENT>
Reply:
<the reply>`;

export function triageAgent(project: Project, searchArticles: Tool): Agent {
  // The firewall checks every turn: what the customer wrote, each tool call and result, and the reply. It starts in
  // monitor mode, recording what it would stop without stopping anything, so a new tenant works straight away.
  // Switch mode to ENFORCE once you've looked at what it reports.
  const firewall = new FirewallPolicy(project, 'TriageFirewall', {
    name: 'Triage firewall',
    policy: {
      mode: 'MONITOR',
      injectionThreshold: 0.7,
      rules: [{
        id: 'block-injection', name: 'Block prompt injection', enabled: true, type: 'ACTION',
        phases: ['USER_INPUT', 'TOOL_RESULT'], match: 'ALL',
        conditions: [{ field: 'injection.score', op: 'gte', value: 0.7 }], action: 'BLOCK',
      }],
    },
  });
  return new Agent(project, 'Triage', {
    instructions: TRIAGE_INSTRUCTIONS,
    model: 'small',
    tools: [searchArticles],
    firewall,
  });
}
