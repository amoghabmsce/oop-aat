import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';
import BackButton from '../components/BackButton.jsx';
import UnsavedChangesModal from '../components/UnsavedChangesModal.jsx';
import { PROFILE_FEATURES } from '../constants/profileFeatures.js';

/**
 * Campus Connect - Profile Page (Campus Atlas Theme: Teal & Sky)
 * Covers:
 * - Frame B: My Own Profile (/profile) -> NO Back button, "Edit profile" button.
 * - Frame A: Another User Profile (/profile/:userId) -> BackButton 16px above cover, "Message" button.
 * - Frame C: Edit Mode -> NO Back button, secondary "Cancel" button, UnsavedChangesModal.
 */
export default function LegacyProfilePage() {
  if (!Object.values(PROFILE_FEATURES).some(Boolean)) return null;
  return <LegacyProfilePageContent />;
}

function LegacyProfilePageContent() {
  const { userId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  // Mode: is viewing peer profile?
  const isPeer = Boolean(userId && userId !== user?.id);

  // Edit mode state
  const [isEditing, setIsEditing] = useState(false);
  const [isDiscardModalOpen, setIsDiscardModalOpen] = useState(false);

  // Profile data (defaults to Maya Patel from the Figma design)
  const [profile, setProfile] = useState({
    name: user?.name || 'Maya Patel',
    headline: user?.department
      ? `${user.department} Student · Class of ${user.gradYear || '2026'}`
      : 'Computer Science Student · UX Researcher',
    location: 'Boston, Massachusetts',
    email: user?.email || 'maya.patel@northbridge.edu',
    phone: '+1 (617) 555-0148',
    bio: 'I’m a curious computer science student interested in building thoughtful, accessible products. I enjoy turning complex problems into simple experiences and learning alongside ambitious teams.',
    avatar:
      'https://images.unsplash.com/photo-1759852692971-a2abc6799cbd?crop=faces&fit=crop&w=600&h=600&q=85',
  });

  // Peer data (Alex Rivera)
  const peerProfile = {
    name: 'Alex Rivera',
    headline: 'AI Systems Researcher · Cognitive Science Junior',
    location: 'Cambridge, Massachusetts',
    email: 'alex.rivera@northbridge.edu',
    phone: '+1 (617) 555-0892',
    bio: 'Exploring neural-symbolic interfaces and collaborative agents. Chair of the Robotics & AI Guild and student mentor for undergrad robotics labs.',
    avatar:
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?crop=faces&fit=crop&w=600&h=600&q=85',
  };

  const activeData = isPeer ? peerProfile : profile;

  // Form draft state for editing
  const [formDraft, setFormDraft] = useState({ ...profile });

  const handleStartEdit = () => {
    setFormDraft({ ...profile });
    setIsEditing(true);
  };

  const handleCancelEdit = () => {
    // If dirty, open discard modal
    const isDirty =
      formDraft.name !== profile.name ||
      formDraft.headline !== profile.headline ||
      formDraft.bio !== profile.bio ||
      formDraft.location !== profile.location;

    if (isDirty) {
      setIsDiscardModalOpen(true);
    } else {
      setIsEditing(false);
    }
  };

  const handleConfirmDiscard = () => {
    setIsDiscardModalOpen(false);
    setIsEditing(false);
    setFormDraft({ ...profile });
  };

  const handleSaveEdit = (e) => {
    e.preventDefault();
    setProfile({ ...formDraft });
    setIsEditing(false);
  };

  return (
    <div className="atlas-profile-page" style={{ padding: '24px 20px 60px' }}>
      <div
        style={{
          maxWidth: '1160px',
          margin: '0 auto',
          display: 'flex',
          flexDirection: 'column',
          gap: '20px',
        }}
      >
        {/* ========================================================= */}
        {/* PLACEMENT RULE A: BackButton for Peer Profile */}
        {/* Sits in content area, 16px above cover, left-aligned */}
        {/* ========================================================= */}
        {isPeer && !isEditing && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '-4px',
            }}
          >
            <BackButton
              variant="with-label"
              label="Back to Students"
              fallbackTarget="/"
              onClick={() => navigate(-1)}
            />
            <span
              style={{
                fontSize: '12px',
                color: '#16766D',
                background: '#EAF5ED',
                padding: '4px 10px',
                borderRadius: '6px',
                border: '1px solid #7A9692',
              }}
            >
              Viewing Peer Profile (/profile/:userId)
            </span>
          </div>
        )}

        {/* ========================================================= */}
        {/* PLACEMENT RULE C: Profile Edit PageHeader */}
        {/* NO Back button. Cancel secondary button + Save primary */}
        {/* ========================================================= */}
        {isEditing && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingBottom: '16px',
              borderBottom: '1px solid #D2DFDA',
            }}
          >
            <div>
              <span className="atlas-eyebrow">Account Settings</span>
              <h1 style={{ fontSize: '24px', margin: 0 }}>Edit profile</h1>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <button
                type="button"
                onClick={handleCancelEdit}
                style={{
                  height: '44px',
                  padding: '0 18px',
                  borderRadius: '10px',
                  border: '1px solid #7A9692',
                  backgroundColor: 'transparent',
                  color: '#174C49',
                  fontSize: '14px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleSaveEdit}
                className="atlas-btn-primary"
              >
                Save changes
              </button>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* MAIN COVER BAND HERO (Maya Patel design) */}
        {/* ========================================================= */}
        {!isEditing ? (
          <section className="atlas-hero-band">
            <div className="atlas-grid-pattern" />
            <div className="atlas-hero-content">
              {/* Avatar with photo edit button */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '24px',
                  flexWrap: 'wrap',
                }}
              >
                <div className="atlas-avatar-wrap">
                  <img
                    src={activeData.avatar}
                    alt={activeData.name}
                    className="atlas-avatar-img"
                  />
                  {!isPeer && (
                    <button
                      type="button"
                      className="atlas-photo-edit-btn"
                      onClick={handleStartEdit}
                      aria-label="Edit profile photo"
                    >
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                      >
                        <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                        <circle cx="12" cy="13" r="4" />
                      </svg>
                    </button>
                  )}
                </div>

                {/* Identity */}
                <div className="atlas-identity">
                  <span className="atlas-status-chip">
                    <span className="atlas-status-dot" /> Open to opportunities
                  </span>
                  <h1>{activeData.name}</h1>
                  <p className="atlas-headline">{activeData.headline}</p>
                  <div className="atlas-location">
                    <svg
                      width="15"
                      height="15"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" />
                      <circle cx="12" cy="10" r="2.5" />
                    </svg>
                    {activeData.location}
                  </div>
                </div>
              </div>

              {/* Action Button: "Edit profile" (My Profile) vs "Message" (Peer) */}
              <div>
                {isPeer ? (
                  <button
                    type="button"
                    className="atlas-btn-primary"
                    onClick={() => alert(`Opening direct chat with ${activeData.name}`)}
                  >
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                    </svg>
                    Message
                  </button>
                ) : (
                  <button
                    type="button"
                    className="atlas-btn-primary"
                    onClick={handleStartEdit}
                  >
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path d="M12 20h9" />
                      <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z" />
                    </svg>
                    Edit profile
                  </button>
                )}
              </div>
            </div>
          </section>
        ) : (
          /* Edit Form Card */
          <section className="atlas-card" style={{ padding: '32px' }}>
            <h2 className="atlas-section-title" style={{ marginBottom: '20px' }}>
              Personal Details
            </h2>
            <form
              onSubmit={handleSaveEdit}
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                gap: '20px',
              }}
            >
              <div>
                <label className="atlas-eyebrow">Full Name</label>
                <input
                  type="text"
                  value={formDraft.name}
                  onChange={(e) => setFormDraft({ ...formDraft, name: e.target.value })}
                  style={{
                    width: '100%',
                    height: '42px',
                    padding: '0 12px',
                    borderRadius: '8px',
                    border: '1px solid #D2DFDA',
                    fontSize: '14px',
                    color: '#174C49',
                  }}
                />
              </div>

              <div>
                <label className="atlas-eyebrow">Headline</label>
                <input
                  type="text"
                  value={formDraft.headline}
                  onChange={(e) =>
                    setFormDraft({ ...formDraft, headline: e.target.value })
                  }
                  style={{
                    width: '100%',
                    height: '42px',
                    padding: '0 12px',
                    borderRadius: '8px',
                    border: '1px solid #D2DFDA',
                    fontSize: '14px',
                    color: '#174C49',
                  }}
                />
              </div>

              <div>
                <label className="atlas-eyebrow">Location</label>
                <input
                  type="text"
                  value={formDraft.location}
                  onChange={(e) =>
                    setFormDraft({ ...formDraft, location: e.target.value })
                  }
                  style={{
                    width: '100%',
                    height: '42px',
                    padding: '0 12px',
                    borderRadius: '8px',
                    border: '1px solid #D2DFDA',
                    fontSize: '14px',
                    color: '#174C49',
                  }}
                />
              </div>

              <div>
                <label className="atlas-eyebrow">Email Address</label>
                <input
                  type="email"
                  value={formDraft.email}
                  disabled
                  style={{
                    width: '100%',
                    height: '42px',
                    padding: '0 12px',
                    borderRadius: '8px',
                    border: '1px solid #D2DFDA',
                    fontSize: '14px',
                    color: '#7A9692',
                    backgroundColor: '#FAFBF5',
                  }}
                />
              </div>

              <div style={{ gridColumn: '1 / -1' }}>
                <label className="atlas-eyebrow">About Me</label>
                <textarea
                  rows={4}
                  value={formDraft.bio}
                  onChange={(e) => setFormDraft({ ...formDraft, bio: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '12px',
                    borderRadius: '8px',
                    border: '1px solid #D2DFDA',
                    fontSize: '14px',
                    color: '#174C49',
                  }}
                />
              </div>
            </form>
          </section>
        )}

        {/* ========================================================= */}
        {/* PROFILE BODY CONTENT GRID */}
        {/* ========================================================= */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 1fr) 340px',
            gap: '24px',
            alignItems: 'start',
          }}
        >
          {/* LEFT MAIN COLUMN */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            {/* ABOUT ME CARD */}
            <article className="atlas-card">
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifySelf: 'stretch',
                  justifyContent: 'space-between',
                  marginBottom: '12px',
                }}
              >
                <div>
                  <span className="atlas-eyebrow">Introduction</span>
                  <h2 className="atlas-section-title">About me</h2>
                </div>
                {!isPeer && (
                  <button
                    type="button"
                    onClick={handleStartEdit}
                    style={{
                      width: '36px',
                      height: '36px',
                      borderRadius: '8px',
                      border: '1px solid #D2DFDA',
                      background: 'transparent',
                      color: '#5B7270',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                    }}
                    aria-label="Edit about me"
                  >
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path d="M12 20h9" />
                      <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z" />
                    </svg>
                  </button>
                )}
              </div>
              <p
                style={{
                  color: '#5B7270',
                  fontSize: '15px',
                  lineHeight: 1.6,
                  margin: '0 0 16px 0',
                }}
              >
                {activeData.bio}
              </p>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <span className="atlas-tag">Product design</span>
                <span className="atlas-tag">Human-computer interaction</span>
                <span className="atlas-tag">Web development</span>
              </div>
            </article>

            {/* EDUCATION CARD */}
            <article className="atlas-card">
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: '20px',
                }}
              >
                <div>
                  <span className="atlas-eyebrow">Academic Journey</span>
                  <h2 className="atlas-section-title">Education</h2>
                </div>
                {!isPeer && (
                  <button
                    type="button"
                    onClick={() => alert('Add education modal will open')}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#16766D',
                      fontSize: '13px',
                      fontWeight: 600,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                    }}
                  >
                    + Add education
                  </button>
                )}
              </div>

              {/* Timeline Items */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                <div style={{ display: 'flex', gap: '16px', alignItems: 'flex-start' }}>
                  <div
                    style={{
                      width: '42px',
                      height: '42px',
                      borderRadius: '10px',
                      backgroundColor: '#E3F1E7',
                      color: '#16766D',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <svg
                      width="22"
                      height="22"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path d="m3 10 9-5 9 5-9 5Z" />
                      <path d="M7 12.5V17c3 2 7 2 10 0v-4.5" />
                      <path d="M21 10v6" />
                    </svg>
                  </div>
                  <div style={{ flex: 1 }}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <h3
                        style={{
                          fontSize: '16px',
                          fontWeight: 700,
                          margin: 0,
                          color: '#174C49',
                        }}
                      >
                        Northbridge University
                      </h3>
                      {!isPeer && (
                        <button
                          type="button"
                          style={{
                            background: 'none',
                            border: 'none',
                            color: '#7A9692',
                            cursor: 'pointer',
                          }}
                        >
                          <svg
                            width="15"
                            height="15"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                          >
                            <path d="M12 20h9" />
                            <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z" />
                          </svg>
                        </button>
                      )}
                    </div>
                    <p style={{ color: '#5B7270', fontSize: '14px', margin: '4px 0' }}>
                      Bachelor of Science · Computer Science
                    </p>
                    <span style={{ color: '#7A9692', fontSize: '13px' }}>
                      2022 — 2026 · 3.8 GPA
                    </span>
                  </div>
                </div>

                <div style={{ height: '1px', backgroundColor: '#D2DFDA' }} />

                <div style={{ display: 'flex', gap: '16px', alignItems: 'flex-start' }}>
                  <div
                    style={{
                      width: '42px',
                      height: '42px',
                      borderRadius: '10px',
                      backgroundColor: '#E3F1E7',
                      color: '#16766D',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <svg
                      width="22"
                      height="22"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path d="m3 10 9-5 9 5-9 5Z" />
                      <path d="M7 12.5V17c3 2 7 2 10 0v-4.5" />
                      <path d="M21 10v6" />
                    </svg>
                  </div>
                  <div style={{ flex: 1 }}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <h3
                        style={{
                          fontSize: '16px',
                          fontWeight: 700,
                          margin: 0,
                          color: '#174C49',
                        }}
                      >
                        Riverside Academy
                      </h3>
                      {!isPeer && (
                        <button
                          type="button"
                          style={{
                            background: 'none',
                            border: 'none',
                            color: '#7A9692',
                            cursor: 'pointer',
                          }}
                        >
                          <svg
                            width="15"
                            height="15"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                          >
                            <path d="M12 20h9" />
                            <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z" />
                          </svg>
                        </button>
                      )}
                    </div>
                    <p style={{ color: '#5B7270', fontSize: '14px', margin: '4px 0' }}>
                      High School Diploma · Science & Mathematics
                    </p>
                    <span style={{ color: '#7A9692', fontSize: '13px' }}>
                      2018 — 2022 · Honors
                    </span>
                  </div>
                </div>
              </div>
            </article>
          </div>

          {/* RIGHT SIDEBAR COLUMN */}
          <aside style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            {/* CONTACT CARD */}
            <article className="atlas-card">
              <span className="atlas-eyebrow">Contact</span>
              <h2 className="atlas-section-title" style={{ marginBottom: '16px' }}>
                Get in touch
              </h2>

              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '14px',
                  marginBottom: '20px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div
                    style={{
                      width: '36px',
                      height: '36px',
                      borderRadius: '8px',
                      backgroundColor: '#EDF6F8',
                      color: '#16766D',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <rect x="3" y="5" width="18" height="14" rx="2" />
                      <path d="m3 7 9 6 9-6" />
                    </svg>
                  </div>
                  <div>
                    <div
                      style={{
                        fontSize: '12px',
                        textTransform: 'uppercase',
                        color: '#7A9692',
                        fontWeight: 600,
                      }}
                    >
                      Email
                    </div>
                    <a
                      href={`mailto:${activeData.email}`}
                      style={{ fontSize: '13px', color: '#174C49', fontWeight: 500 }}
                    >
                      {activeData.email}
                    </a>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div
                    style={{
                      width: '36px',
                      height: '36px',
                      borderRadius: '8px',
                      backgroundColor: '#EDF6F8',
                      color: '#16766D',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 2 .7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2.1Z" />
                    </svg>
                  </div>
                  <div>
                    <div
                      style={{
                        fontSize: '12px',
                        textTransform: 'uppercase',
                        color: '#7A9692',
                        fontWeight: 600,
                      }}
                    >
                      Phone
                    </div>
                    <span style={{ fontSize: '13px', color: '#174C49', fontWeight: 500 }}>
                      {activeData.phone}
                    </span>
                  </div>
                </div>
              </div>

              {!isPeer && (
                <button
                  type="button"
                  onClick={handleStartEdit}
                  style={{
                    width: '100%',
                    height: '42px',
                    borderRadius: '10px',
                    border: '1px solid #7A9692',
                    backgroundColor: 'transparent',
                    color: '#16766D',
                    fontSize: '13px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                  }}
                >
                  Update contact details →
                </button>
              )}
            </article>

            {/* PROFILE STRENGTH (92%) */}
            <article
              className="atlas-card"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '16px',
                padding: '20px',
              }}
            >
              <div
                style={{
                  position: 'relative',
                  width: '52px',
                  height: '52px',
                  flexShrink: 0,
                }}
              >
                <svg
                  width="52"
                  height="52"
                  viewBox="0 0 44 44"
                  style={{ transform: 'rotate(-90deg)' }}
                >
                  <circle
                    cx="22"
                    cy="22"
                    r="18"
                    fill="none"
                    stroke="#E3F1E7"
                    strokeWidth="4"
                  />
                  <circle
                    cx="22"
                    cy="22"
                    r="18"
                    fill="none"
                    stroke="#16766D"
                    strokeWidth="4"
                    strokeDasharray="113"
                    strokeDashoffset="9"
                    strokeLinecap="round"
                  />
                </svg>
                <span
                  style={{
                    position: 'absolute',
                    inset: 0,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '13px',
                    fontWeight: 700,
                    color: '#174C49',
                  }}
                >
                  92%
                </span>
              </div>
              <div>
                <h3
                  style={{
                    fontSize: '15px',
                    fontWeight: 700,
                    margin: '0 0 4px 0',
                    color: '#174C49',
                  }}
                >
                  Profile strength
                </h3>
                <p
                  style={{
                    fontSize: '12px',
                    color: '#5B7270',
                    margin: 0,
                    lineHeight: 1.4,
                  }}
                >
                  Your profile is looking great. Add a project to stand out.
                </p>
              </div>
            </article>

            {/* CAMPUS COMMUNITY CARD */}
            <article className="atlas-community-card">
              <span className="atlas-eyebrow" style={{ color: '#A3E5DE' }}>
                Campus Community
              </span>
              <h3>Share what you're learning.</h3>
              <p>Connect with peers, join clubs, and discover new opportunities.</p>
              <a href="#explore">Explore campus →</a>
            </article>
          </aside>
        </div>
      </div>

      {/* UNSAVED CHANGES MODAL */}
      <UnsavedChangesModal
        isOpen={isDiscardModalOpen}
        title="Discard changes?"
        message="Your edits to your profile won't be saved."
        onKeepEditing={() => setIsDiscardModalOpen(false)}
        onDiscard={handleConfirmDiscard}
      />
    </div>
  );
}
