import React, { useState } from 'react';
import { useAuth } from '../hooks/useAuth.js';
import BulletinComposer from '../components/BulletinComposer.jsx';
import ActivityFeed from '../components/ActivityFeed.jsx';
import TeammateSuggestions from '../components/TeammateSuggestions.jsx';
import UpcomingSessions from '../components/UpcomingSessions.jsx';
import Toast from '../components/Toast.jsx';

const initialPosts = [
  {
    id: 1,
    author: 'Leo Sterling',
    time: '18 mins ago',
    group: 'CS & Art',
    type: 'Team Request',
    title: 'XR Campus Navigation Project',
    body: 'Building a prototype AR app for campus visitors. Need a Unity developer who understands spatial anchor mapping. We have full design mockups already completed.',
    tags: ['Unity', 'ARKit', 'C#'],
    avatar:
      'https://images.unsplash.com/photo-1583902449904-271aee9fcc50?auto=format&fit=crop&w=160&h=160&q=85',
  },
  {
    id: 2,
    author: 'Sofia Mendez',
    time: '1 hour ago',
    group: 'Business & Finance',
    type: 'Skill Share',
    title: 'Financial Modeling with Excel',
    body: 'Want to learn how to model startup financials? I can teach you the basics of valuation & projections. In return, I’d love some help with basic Python scripts!',
    tags: ['Excel', 'Valuation', 'Python'],
    avatar:
      'https://images.unsplash.com/photo-1609371497456-3a55a205d5eb?auto=format&fit=crop&w=160&h=160&q=85',
  },
];

export default function HomePage() {
  const { user } = useAuth();
  const [posts, setPosts] = useState(initialPosts);
  const [connected, setConnected] = useState([]);
  const [toastMessage, setToastMessage] = useState('');

  const displayName = user?.name ? user.name.split(' ')[0] : 'Maya';

  const showToast = (message) => {
    setToastMessage(message);
  };

  const handleCreatePost = (newPost) => {
    const created = {
      id: Date.now(),
      author: user?.name || 'Maya Patel',
      time: 'Just now',
      group: user?.department || 'Computer Science',
      type: newPost.type,
      title:
        newPost.type === 'Team Request'
          ? 'New campus collaboration'
          : 'New skill exchange',
      body: newPost.body,
      tags:
        newPost.type === 'Team Request'
          ? ['Open role', 'Campus']
          : ['Peer learning', 'Open'],
      avatar:
        user?.avatar ||
        'https://images.unsplash.com/photo-1609371497456-3a55a205d5eb?auto=format&fit=crop&w=160&h=160&q=85',
    };

    setPosts((prev) => [created, ...prev]);
    showToast('Your bulletin is now live');
  };

  const handleToggleConnect = (name) => {
    setConnected((prev) => {
      const isAlreadyConnected = prev.includes(name);
      if (isAlreadyConnected) {
        showToast(`Removed ${name}`);
        return prev.filter((p) => p !== name);
      } else {
        showToast(`Connected with ${name}`);
        return [...prev, name];
      }
    });
  };

  return (
    <div>
      <section className="welcome-row">
        <div>
          <span className="eyebrow">Wednesday, October 28</span>
          <h1>Good afternoon, {displayName}.</h1>
          <p>Here’s what’s happening across your campus community.</p>
        </div>
        <div className="campus-status">
          <span>
            <i /> Campus is active
          </span>
          <strong>42 students online</strong>
        </div>
      </section>

      <div className="dashboard-grid">
        <div className="feed-column">
          <BulletinComposer onPost={handleCreatePost} />
          <ActivityFeed posts={posts} />
        </div>

        <aside className="sidebar">
          <TeammateSuggestions
            connected={connected}
            onToggleConnect={handleToggleConnect}
          />
          <UpcomingSessions onNotify={showToast} />
        </aside>
      </div>

      <Toast message={toastMessage} onClose={() => setToastMessage('')} />
    </div>
  );
}
