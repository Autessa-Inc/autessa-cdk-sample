// Help articles, for customers, staff and the Triage agent.
import { CUSTOMER, STAFF, inDomain, req } from './_shared';

export const tools = inDomain('help', [
  {
    name: 'search_articles',
    description: 'Find help articles that match a question. Only published articles are returned, so staff, the Triage agent and customers see the same ones.',
    roles: [...CUSTOMER, ...STAFF],
    args: { query: req('string', 'The question or keywords') },
    returns: 'up to three articles with title, category and body.',
    reads: ['Articles'],
  },
]);
