import React, { useEffect } from 'react';

export default function AboutPage() {
  useEffect(() => {
    document.title = 'About Campus Connect · Campus Connect';
  }, []);

  return (
    <article className="about-page profile-card" aria-labelledby="about-title">
      <header>
        <span className="eyebrow">Campus Connect</span>
        <h1 id="about-title">About Campus Connect</h1>
      </header>
      <p>
        Campus Connect helps students and faculty discover campus communities, share
        skills, and find people to learn and build with.
      </p>
    </article>
  );
}
