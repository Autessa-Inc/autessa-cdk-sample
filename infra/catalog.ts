/** Every business tool, by domain. Each domain file declares its own tools; this is the one list the project builds. */
import type { ToolSpec } from './define';
import { tools as accounts } from './domains/accounts';
import { tools as config } from './domains/config';
import { tools as credits } from './domains/credits';
import { tools as domains } from './domains/domains';
import { tools as help } from './domains/help';
import { tools as mailbox } from './domains/mailbox';
import { tools as macros } from './domains/macros';
import { tools as portal } from './domains/portal';
import { tools as reports } from './domains/reports';
import { tools as routing } from './domains/routing';
import { tools as setup } from './domains/setup';
import { tools as team } from './domains/team';
import { tools as tickets } from './domains/tickets';

export const ALL_TOOLS: ToolSpec[] = [...tickets, ...portal, ...help, ...routing, ...accounts, ...credits, ...config, ...macros, ...team, ...reports, ...setup, ...domains, ...mailbox];
