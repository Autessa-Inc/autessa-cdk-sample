// The conversation. Internal notes look different on purpose, so nobody mistakes them for something the customer saw.
import type { Message } from '../../api';
import { Avatar, formatDate, TimeAgo } from '../../ui';

export function Thread({ messages }: { messages: Message[] }) {
  if (!messages.length) return <div className="empty">No messages yet.</div>;
  return (
    <div className="thread">
      {messages.map((m) => {
        const internal = m.visibility === 'INTERNAL';
        const fromUs = m.authorKind === 'STAFF';
        return (
          <article key={m.id} className={`message${internal ? ' staff-note' : fromUs ? ' from-us' : ''}`}>
            {internal ? <div className="internal-label">Internal note. Customers can't see this.</div> : null}
            <div className="message-head">
              <Avatar name={m.authorName} size="md" />
              <div className="message-who">
                <strong>{m.authorName}{fromUs && !internal ? <span className="message-tag">Reply to customer</span> : null}</strong>
                <span>{fromUs ? 'Support' : 'Customer'}</span>
              </div>
              <span className="message-time" title={formatDate(m.sentAt)}><TimeAgo iso={m.sentAt} /></span>
            </div>
            <div className="message-body">{m.body}</div>
            {m.redactedCount > 0 ? (
              <div className="redacted-hint">
                {m.redactedCount === 1 ? '1 sensitive value was' : `${m.redactedCount} sensitive values were`} removed before this message was saved.
              </div>
            ) : null}
          </article>
        );
      })}
    </div>
  );
}
