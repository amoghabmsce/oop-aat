import React, { useEffect } from 'react';

export default function SessionsPage() {
  useEffect(() => {
    document.title = 'Sessions · Campus Connect';
  }, []);

  return (
    <section className="sessions-page">
      <header>
        <span className="eyebrow">Campus learning</span>
        <h1>Sessions</h1>
      </header>
      <section className="sessions-empty-state" aria-labelledby="sessions-empty-title">
        <h2 id="sessions-empty-title">No upcoming sessions</h2>
        <p>New campus sessions will appear here when they are available.</p>
      </section>
    </section>
  );
}
