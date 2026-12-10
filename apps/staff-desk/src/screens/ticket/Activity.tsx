// The ticket's audit trail, oldest first. Each event is the plain-language summary the tool wrote when it happened.
import type { ActivityEvent } from '../../api';
import { formatDate, roleLabel } from '../../ui';

export function Activity({ events, error }: { events: ActivityEvent[] | null; error: string }) {
  return (
    <section className="activity" aria-label="Activity">
      <h2 className="section-title">Activity</h2>
      {error ? <p className="hint">{error}</p> : null}
      {events && !events.length ? <p className="hint">No changes recorded yet.</p> : null}
      {events?.length ? (
        <ol className="timeline">
          {events.map((e) => (
            <li key={e.id}>
              <span className="timeline-dot" aria-hidden="true" />
              <div className="timeline-body">
                <div>{e.summary}</div>
                <div className="timeline-meta">
                  <time dateTime={e.at ?? undefined}>{formatDate(e.at)}</time> · {e.actorEmail} ({roleLabel(e.actorRole)})
                </div>
              </div>
            </li>
          ))}
        </ol>
      ) : null}
    </section>
  );
}
