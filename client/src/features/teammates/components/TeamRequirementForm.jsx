import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import FormField from './FormField.jsx';
import SegmentedControl from './SegmentedControl.jsx';
import DateField from './DateField.jsx';
import NumberStepper from './NumberStepper.jsx';
import RoleRowsEditor from './RoleRowsEditor.jsx';
import TagInput from '../../../components/TagInput.jsx';
import ConfirmModal from './ConfirmModal.jsx';
import Toast from '../../../components/Toast.jsx';
import { createTeammatePost, mapErrorMessage } from '../api.js';
import { getTodayDateString } from '../constants.js';

const CATEGORY_OPTIONS = [
  { value: 'project', label: 'Project Team' },
  { value: 'hackathon', label: 'Hackathon Team' },
  { value: 'competition', label: 'Competition Team' },
  { value: 'study_group', label: 'Study Group' },
];

const EVENT_MODE_OPTIONS = [
  { value: 'campus', label: 'On Campus' },
  { value: 'online', label: 'Online' },
  { value: 'hybrid', label: 'Hybrid' },
];

const INITIAL_FORM = {
  // 1. Basics
  title: '',
  tagline: '',
  category: 'project',
  // 2. Event
  event_name: '',
  event_date: '',
  event_location: '',
  event_mode: 'campus',
  event_mode_note: '',
  prize_pool: '',
  perks_note: '',
  // 3. Scope
  description: '',
  progress_so_far: '',
  next_milestone: '',
  // 4. Team
  skills: [],
  team_size: 4,
  host_role: '',
  roles: [],
  apply_by: '',
  // 5. Optional
  project_link: '',
};

export default function TeamRequirementForm({
  initialData = {},
  onCancel,
  onSuccess,
  isModal = false,
}) {
  const navigate = useNavigate();
  const today = getTodayDateString();

  const [formData, setFormData] = useState({
    ...INITIAL_FORM,
    ...initialData,
  });

  useEffect(() => {
    if (initialData && Object.keys(initialData).length > 0) {
      setFormData({
        ...INITIAL_FORM,
        ...initialData,
        skills: Array.isArray(initialData.skills) ? initialData.skills : [],
        roles: Array.isArray(initialData.roles) ? initialData.roles : [],
      });
    }
  }, [initialData]);

  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [generalError, setGeneralError] = useState('');
  const [toastMessage, setToastMessage] = useState('');
  const [showConfirmCancel, setShowConfirmCancel] = useState(false);

  // Field element refs for auto-focus/scroll to first error
  const fieldRefs = {
    title: useRef(null),
    tagline: useRef(null),
    category: useRef(null),
    event_name: useRef(null),
    event_date: useRef(null),
    event_location: useRef(null),
    event_mode: useRef(null),
    event_mode_note: useRef(null),
    prize_pool: useRef(null),
    perks_note: useRef(null),
    description: useRef(null),
    progress_so_far: useRef(null),
    next_milestone: useRef(null),
    skills: useRef(null),
    team_size: useRef(null),
    host_role: useRef(null),
    roles: useRef(null),
    apply_by: useRef(null),
    project_link: useRef(null),
  };

  // Determine if form has unsaved modifications
  const isDirty = () => {
    return (
      formData.title.trim() !== '' ||
      formData.tagline.trim() !== '' ||
      formData.event_name.trim() !== '' ||
      formData.event_date !== '' ||
      formData.event_location.trim() !== '' ||
      formData.description.trim() !== '' ||
      formData.progress_so_far.trim() !== '' ||
      formData.next_milestone.trim() !== '' ||
      formData.skills.length > 0 ||
      formData.roles.length > 0 ||
      formData.apply_by !== '' ||
      formData.project_link.trim() !== '' ||
      formData.prize_pool.trim() !== '' ||
      formData.perks_note.trim() !== '' ||
      formData.host_role.trim() !== ''
    );
  };

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const validate = () => {
    const errs = {};

    // 1. Basics
    if (!formData.title.trim()) {
      errs.title = 'Project title is required.';
    } else if (formData.title.trim().length > 80) {
      errs.title = 'Project title cannot exceed 80 characters.';
    }

    if (formData.tagline.trim().length > 100) {
      errs.tagline = 'Tagline cannot exceed 100 characters.';
    }

    // 2. Event
    if (!formData.event_name.trim()) {
      errs.event_name = 'Event / Initiative name is required.';
    } else if (formData.event_name.trim().length > 80) {
      errs.event_name = 'Event name cannot exceed 80 characters.';
    }

    if (!formData.event_date) {
      errs.event_date = 'Event date is required.';
    } else if (formData.event_date < today) {
      errs.event_date = 'Event date cannot be in the past.';
    }

    if (!formData.event_location.trim()) {
      errs.event_location = 'Event location is required.';
    } else if (formData.event_location.trim().length > 80) {
      errs.event_location = 'Event location cannot exceed 80 characters.';
    }

    if (formData.event_mode_note.trim().length > 60) {
      errs.event_mode_note = 'Event mode note cannot exceed 60 characters.';
    }

    if (formData.prize_pool.trim().length > 40) {
      errs.prize_pool = 'Prize pool text cannot exceed 40 characters.';
    }

    if (formData.perks_note.trim().length > 200) {
      errs.perks_note = 'Perks note cannot exceed 200 characters.';
    }

    // 3. Scope
    if (!formData.description.trim()) {
      errs.description = 'Scope & deliverables description is required.';
    } else if (formData.description.trim().length > 500) {
      errs.description = 'Description cannot exceed 500 characters.';
    }

    if (formData.progress_so_far.trim().length > 300) {
      errs.progress_so_far = 'Progress text cannot exceed 300 characters.';
    }

    if (formData.next_milestone.trim().length > 300) {
      errs.next_milestone = 'Next milestone cannot exceed 300 characters.';
    }

    // 4. Team
    if (formData.skills.length === 0) {
      errs.skills = 'At least 1 required skill is needed.';
    } else if (formData.skills.length > 10) {
      errs.skills = 'Maximum 10 required skills allowed.';
    }

    const teamSizeNum = Number(formData.team_size);
    if (!teamSizeNum || teamSizeNum < 2 || teamSizeNum > 10) {
      errs.team_size = 'Team size must be between 2 and 10.';
    }

    if (formData.host_role.trim().length > 24) {
      errs.host_role = 'Your role cannot exceed 24 characters.';
    }

    if (!formData.apply_by) {
      errs.apply_by = 'Apply-by date is required.';
    } else if (formData.apply_by < today) {
      errs.apply_by = 'Apply-by date cannot be in the past.';
    } else if (formData.event_date && formData.apply_by > formData.event_date) {
      errs.apply_by = 'Apply-by date must be on or before the event date.';
    }

    // 5. Optional
    if (formData.project_link.trim()) {
      const link = formData.project_link.trim();
      if (!/^https?:\/\/.+/i.test(link)) {
        errs.project_link = 'Project link must be a valid URL starting with http:// or https://';
      }
    }

    return errs;
  };

  const focusFirstError = (errMap) => {
    const errorKeys = Object.keys(errMap);
    if (errorKeys.length === 0) return;

    for (const key of Object.keys(fieldRefs)) {
      if (errMap[key] && fieldRefs[key].current) {
        fieldRefs[key].current.scrollIntoView({ behavior: 'auto', block: 'center' });
        if (typeof fieldRefs[key].current.focus === 'function') {
          fieldRefs[key].current.focus();
        }
        break;
      }
    }
  };

  const handleSaveDraft = async () => {
    setGeneralError('');
    const draftErrs = {};
    if (formData.title.trim().length > 80) {
      draftErrs.title = 'Project title cannot exceed 80 characters.';
    }
    if (formData.project_link.trim()) {
      const link = formData.project_link.trim();
      if (!/^https?:\/\/.+/i.test(link)) {
        draftErrs.project_link = 'Project link must be a valid URL starting with http:// or https://';
      }
    }
    if (Object.keys(draftErrs).length > 0) {
      setErrors(draftErrs);
      focusFirstError(draftErrs);
      return;
    }

    const cleanRoles = (formData.roles || [])
      .map((r) => ({
        name: (r.name || '').trim().slice(0, 24),
        skills: Array.isArray(r.skills)
          ? r.skills.map((s) => s.trim().slice(0, 24)).filter(Boolean).slice(0, 5)
          : [],
      }))
      .filter((r) => r.name.length > 0)
      .slice(0, 5);

    const payload = {
      title: formData.title.trim() || 'Untitled Draft',
      tagline: formData.tagline.trim(),
      category: formData.category,
      event_name: formData.event_name.trim(),
      event_date: formData.event_date || '',
      event_location: formData.event_location.trim(),
      event_mode: formData.event_mode,
      event_mode_note: formData.event_mode_note.trim(),
      prize_pool: formData.prize_pool.trim(),
      perks_note: formData.perks_note.trim(),
      description: formData.description.trim(),
      progress_so_far: formData.progress_so_far.trim(),
      next_milestone: formData.next_milestone.trim(),
      skills: formData.skills,
      team_size: Number(formData.team_size) || 4,
      host_role: formData.host_role.trim(),
      roles: cleanRoles,
      apply_by: formData.apply_by || '',
      project_link: formData.project_link.trim(),
      status: 'draft',
    };
    if (initialData?.id) {
      payload.draft_id = initialData.id;
    }

    try {
      setSubmitting(true);
      const res = await createTeammatePost(payload);
      setToastMessage('Draft saved successfully!');
      if (onSuccess) {
        onSuccess(res?.data || res);
      }
      setTimeout(() => {
        navigate('/find-teammates?view=drafts');
      }, 700);
    } catch (err) {
      setGeneralError(mapErrorMessage(err, 'Failed to save draft.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setGeneralError('');

    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      focusFirstError(validationErrors);
      return;
    }

    // Filter valid roles (only include roles with a name)
    const cleanRoles = (formData.roles || [])
      .map((r) => ({
        name: (r.name || '').trim().slice(0, 24),
        skills: Array.isArray(r.skills)
          ? r.skills.map((s) => s.trim().slice(0, 24)).filter(Boolean).slice(0, 5)
          : [],
      }))
      .filter((r) => r.name.length > 0)
      .slice(0, 5);

    const payload = {
      title: formData.title.trim(),
      tagline: formData.tagline.trim(),
      category: formData.category,
      event_name: formData.event_name.trim(),
      event_date: formData.event_date,
      event_location: formData.event_location.trim(),
      event_mode: formData.event_mode,
      event_mode_note: formData.event_mode_note.trim(),
      prize_pool: formData.prize_pool.trim(),
      perks_note: formData.perks_note.trim(),
      description: formData.description.trim(),
      progress_so_far: formData.progress_so_far.trim(),
      next_milestone: formData.next_milestone.trim(),
      skills: formData.skills,
      team_size: Number(formData.team_size),
      host_role: formData.host_role.trim(),
      roles: cleanRoles,
      apply_by: formData.apply_by,
      project_link: formData.project_link.trim(),
      status: 'open',
    };
    if (initialData?.id) {
      payload.draft_id = initialData.id;
    }

    try {
      setSubmitting(true);
      const res = await createTeammatePost(payload);
      const newPostId = res?.data?.id || res?.post?.id || res?.id;

      setToastMessage('Team requirement published successfully!');
      if (onSuccess) {
        onSuccess(res?.data || res);
      }
      setTimeout(() => {
        if (newPostId) {
          navigate(`/find-teammates/${newPostId}`);
        } else {
          navigate('/find-teammates');
        }
      }, 700);
    } catch (err) {
      const code = err?.response?.data?.error?.code;
      const msg = err?.response?.data?.error?.message || err?.message;

      // Map server error codes to fields
      const newErrors = {};
      if (code === 'PAST_EVENT_DATE') newErrors.event_date = msg;
      else if (code === 'PAST_APPLY_BY' || code === 'APPLY_BY_AFTER_EVENT') newErrors.apply_by = msg;
      else if (code === 'INVALID_TITLE') newErrors.title = msg;
      else if (code === 'INVALID_EVENT_NAME') newErrors.event_name = msg;
      else if (code === 'INVALID_EVENT_LOCATION') newErrors.event_location = msg;
      else if (code === 'INVALID_DESCRIPTION') newErrors.description = msg;
      else if (code === 'INVALID_SKILLS' || code === 'SKILL_TOO_LONG') newErrors.skills = msg;
      else if (code === 'INVALID_TEAM_SIZE') newErrors.team_size = msg;
      else if (code === 'INVALID_ROLES' || code === 'ROLE_TOO_LONG' || code === 'TOO_MANY_ROLE_SKILLS')
        newErrors.roles = msg;
      else if (code === 'INVALID_PROJECT_LINK') newErrors.project_link = msg;
      else {
        setGeneralError(mapErrorMessage(err, 'Failed to publish requirement. Please check your inputs.'));
      }

      if (Object.keys(newErrors).length > 0) {
        setErrors(newErrors);
        focusFirstError(newErrors);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleAttemptCancel = () => {
    if (isDirty()) {
      setShowConfirmCancel(true);
    } else if (onCancel) {
      onCancel();
    } else {
      navigate('/find-teammates');
    }
  };

  const handleConfirmDiscard = () => {
    setShowConfirmCancel(false);
    if (onCancel) {
      onCancel();
    } else {
      navigate('/find-teammates');
    }
  };

  return (
    <>
      <form onSubmit={handleSubmit} noValidate className="team-req-form">
        {generalError && (
          <div className="team-error-banner" role="alert">
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
            <span>{generalError}</span>
          </div>
        )}

        {/* SECTION 1: BASICS */}
        <div className="team-form-section">
          <div className="team-section-header">
            <span className="team-section-num">1</span>
            <div>
              <h3 className="team-section-title">Project & Team Basics</h3>
              <p className="team-section-subtitle">Name your initiative and classify its purpose</p>
            </div>
          </div>

          <div className="team-form-grid">
            <FormField
              id="team-form-title"
              label="Project or Team Title"
              required
              error={errors.title}
              counter={`${formData.title.length}/80`}
              className="team-col-span-2"
            >
              <input
                ref={fieldRefs.title}
                type="text"
                maxLength={80}
                placeholder="e.g. Smart Campus Transit Tracker"
                value={formData.title}
                onChange={(e) => handleChange('title', e.target.value)}
                disabled={submitting}
                className="team-text-input"
              />
            </FormField>

            <FormField
              id="team-form-tagline"
              label="Tagline"
              error={errors.tagline}
              counter={`${formData.tagline.length}/100`}
              helperText="A catchy one-line summary of what you are building"
              className="team-col-span-2"
            >
              <input
                ref={fieldRefs.tagline}
                type="text"
                maxLength={100}
                placeholder="e.g. Real-time telemetry and predictive occupancy for campus shuttles"
                value={formData.tagline}
                onChange={(e) => handleChange('tagline', e.target.value)}
                disabled={submitting}
                className="team-text-input"
              />
            </FormField>

            <FormField
              id="team-form-category"
              label="Category"
              required
              error={errors.category}
              className="team-col-span-2"
            >
              <select
                ref={fieldRefs.category}
                value={formData.category}
                onChange={(e) => handleChange('category', e.target.value)}
                disabled={submitting}
                className="team-select-input"
              >
                {CATEGORY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </FormField>
          </div>
        </div>

        {/* SECTION 2: EVENT */}
        <div className="team-form-section">
          <div className="team-section-header">
            <span className="team-section-num">2</span>
            <div>
              <h3 className="team-section-title">Event & Logistics</h3>
              <p className="team-section-subtitle">Where, when, and how your team operates</p>
            </div>
          </div>

          <div className="team-form-grid">
            <FormField
              id="team-form-event-name"
              label="Event / Initiative Name"
              required
              error={errors.event_name}
              counter={`${formData.event_name.length}/80`}
              className="team-col-span-2"
            >
              <input
                ref={fieldRefs.event_name}
                type="text"
                maxLength={80}
                placeholder="e.g. Smart India Hackathon 2026, Capstone Project"
                value={formData.event_name}
                onChange={(e) => handleChange('event_name', e.target.value)}
                disabled={submitting}
                className="team-text-input"
              />
            </FormField>

            <FormField
              id="team-form-event-date"
              label="Event Date"
              required
              error={errors.event_date}
              helperText="Must be today or in the future."
            >
              <div ref={fieldRefs.event_date}>
                <DateField
                  id="team-form-event-date-input"
                  name="event_date"
                  value={formData.event_date}
                  min={today}
                  onChange={(val) => handleChange('event_date', val)}
                  disabled={submitting}
                  error={errors.event_date}
                />
              </div>
            </FormField>

            <FormField
              id="team-form-event-location"
              label="Event Location / Venue"
              required
              error={errors.event_location}
              counter={`${formData.event_location.length}/80`}
            >
              <input
                ref={fieldRefs.event_location}
                type="text"
                maxLength={80}
                placeholder="e.g. Tech Block Auditorium / Lab 3"
                value={formData.event_location}
                onChange={(e) => handleChange('event_location', e.target.value)}
                disabled={submitting}
                className="team-text-input"
              />
            </FormField>

            <div className="team-col-span-2" ref={fieldRefs.event_mode}>
              <FormField
                id="team-form-event-mode"
                label="Event Mode"
                required
                error={errors.event_mode}
              >
                <SegmentedControl
                  id="team-form-event-mode-ctrl"
                  name="event_mode"
                  label="Event Mode"
                  options={EVENT_MODE_OPTIONS}
                  value={formData.event_mode}
                  onChange={(val) => handleChange('event_mode', val)}
                  disabled={submitting}
                />
              </FormField>
            </div>

            <FormField
              id="team-form-event-mode-note"
              label="Event Mode Note"
              error={errors.event_mode_note}
              counter={`${formData.event_mode_note.length}/60`}
              helperText="Optional nuance (e.g. 'On-Campus Finale', 'Discord check-ins')"
            >
              <input
                ref={fieldRefs.event_mode_note}
                type="text"
                maxLength={60}
                placeholder="e.g. On-Campus Finale"
                value={formData.event_mode_note}
                onChange={(e) => handleChange('event_mode_note', e.target.value)}
                disabled={submitting}
                className="team-text-input"
              />
            </FormField>

            <FormField
              id="team-form-prize-pool"
              label="Prize Pool"
              error={errors.prize_pool}
              counter={`${formData.prize_pool.length}/40`}
              helperText="Optional prizes or bounty"
            >
              <input
                ref={fieldRefs.prize_pool}
                type="text"
                maxLength={40}
                placeholder="e.g. ₹50,000 + Cloud Credits"
                value={formData.prize_pool}
                onChange={(e) => handleChange('prize_pool', e.target.value)}
                disabled={submitting}
                className="team-text-input"
              />
            </FormField>

            <FormField
              id="team-form-perks-note"
              label="Perks & Resources Note"
              error={errors.perks_note}
              counter={`${formData.perks_note.length}/200`}
              helperText="What does the team provide? (e.g. hardware access, mentorship)"
              className="team-col-span-2"
            >
              <input
                ref={fieldRefs.perks_note}
                type="text"
                maxLength={200}
                placeholder="e.g. Access to drone lab sensors, compute credits, and snacks"
                value={formData.perks_note}
                onChange={(e) => handleChange('perks_note', e.target.value)}
                disabled={submitting}
                className="team-text-input"
              />
            </FormField>
          </div>
        </div>

        {/* SECTION 3: SCOPE */}
        <div className="team-form-section">
          <div className="team-section-header">
            <span className="team-section-num">3</span>
            <div>
              <h3 className="team-section-title">Scope & Deliverables</h3>
              <p className="team-section-subtitle">Clarify the mission, progress, and upcoming sprint</p>
            </div>
          </div>

          <div className="team-form-grid">
            <FormField
              id="team-form-description"
              label="Scope & Deliverables"
              required
              error={errors.description}
              counter={`${formData.description.length}/500`}
              helperText="Describe the project goal, problem statement, and what your team aims to build."
              className="team-col-span-2"
            >
              <textarea
                ref={fieldRefs.description}
                rows={4}
                maxLength={500}
                placeholder="Describe the initiative, core objectives, and expected milestones..."
                value={formData.description}
                onChange={(e) => handleChange('description', e.target.value)}
                disabled={submitting}
                className="team-textarea-input"
              />
            </FormField>

            <FormField
              id="team-form-progress"
              label="Progress So Far"
              error={errors.progress_so_far}
              counter={`${formData.progress_so_far.length}/300`}
              helperText="What has been completed or architected already?"
            >
              <textarea
                ref={fieldRefs.progress_so_far}
                rows={3}
                maxLength={300}
                placeholder="e.g. Hardware telemetry prototype built and tested on campus route 1"
                value={formData.progress_so_far}
                onChange={(e) => handleChange('progress_so_far', e.target.value)}
                disabled={submitting}
                className="team-textarea-input"
              />
            </FormField>

            <FormField
              id="team-form-next-milestone"
              label="Next Milestone"
              error={errors.next_milestone}
              counter={`${formData.next_milestone.length}/300`}
              helperText="What is the immediate upcoming sprint or target?"
            >
              <textarea
                ref={fieldRefs.next_milestone}
                rows={3}
                maxLength={300}
                placeholder="e.g. Deploy live WebSocket server and connect frontend telemetry map"
                value={formData.next_milestone}
                onChange={(e) => handleChange('next_milestone', e.target.value)}
                disabled={submitting}
                className="team-textarea-input"
              />
            </FormField>
          </div>
        </div>

        {/* SECTION 4: TEAM */}
        <div className="team-form-section">
          <div className="team-section-header">
            <span className="team-section-num">4</span>
            <div>
              <h3 className="team-section-title">Team Composition & Roles</h3>
              <p className="team-section-subtitle">Specify size, skills, and open positions</p>
            </div>
          </div>

          <div className="team-form-grid">
            <div className="team-col-span-2" ref={fieldRefs.skills}>
              <TagInput
                id="team-form-skills"
                label="Required Skills (Overall)"
                placeholder="Add skill (e.g. React, C++, PyTorch) and press Enter"
                value={formData.skills}
                onChange={(skills) => handleChange('skills', skills)}
                maxTags={10}
                maxTagLength={24}
                disabled={submitting}
                error={errors.skills}
                helperText="Provide 1 to 10 overall skills that will help candidates discover your post."
              />
            </div>

            <div ref={fieldRefs.team_size}>
              <FormField
                id="team-form-team-size"
                label="Total Team Size"
                required
                error={errors.team_size}
              >
                <NumberStepper
                  id="team-form-team-size-stepper"
                  value={formData.team_size}
                  onChange={(val) => handleChange('team_size', val)}
                  min={2}
                  max={10}
                  disabled={submitting}
                  error={errors.team_size}
                  helperText="Total members including yourself (2 to 10)"
                />
              </FormField>
            </div>

            <FormField
              id="team-form-host-role"
              label="Your Role (Team Lead)"
              error={errors.host_role}
              counter={`${formData.host_role.length}/24`}
              helperText="Your responsibility (e.g. Lead Dev, Designer)"
            >
              <input
                ref={fieldRefs.host_role}
                type="text"
                maxLength={24}
                placeholder="e.g. Systems Lead / Backend"
                value={formData.host_role}
                onChange={(e) => handleChange('host_role', e.target.value)}
                disabled={submitting}
                className="team-text-input"
              />
            </FormField>

            <FormField
              id="team-form-apply-by"
              label="Apply-By Deadline"
              required
              error={errors.apply_by}
              helperText="Applications close at midnight on this date."
              className="team-col-span-2"
            >
              <div ref={fieldRefs.apply_by}>
                <DateField
                  id="team-form-apply-by-input"
                  name="apply_by"
                  value={formData.apply_by}
                  min={today}
                  max={formData.event_date || undefined}
                  onChange={(val) => handleChange('apply_by', val)}
                  disabled={submitting}
                  error={errors.apply_by}
                />
              </div>
            </FormField>

            <div className="team-col-span-2" ref={fieldRefs.roles}>
              <div className="team-field-label-row">
                <span className="team-field-label">Open Roles Breakdown (Optional)</span>
                <span className="team-field-counter">{formData.roles.length}/5 roles</span>
              </div>
              <p className="team-field-helper" style={{ marginBottom: '12px' }}>
                Define individual open slots with role-specific skills so applicants can choose a specific position.
              </p>
              <RoleRowsEditor
                id="team-form-roles-editor"
                roles={formData.roles}
                onChange={(roles) => handleChange('roles', roles)}
                disabled={submitting}
                error={errors.roles}
                maxRoles={5}
              />
            </div>
          </div>
        </div>

        {/* SECTION 5: OPTIONAL */}
        <div className="team-form-section">
          <div className="team-section-header">
            <span className="team-section-num">5</span>
            <div>
              <h3 className="team-section-title">GitHub Repository Blueprint</h3>
              <p className="team-section-subtitle">Link your GitHub repository to generate the project blueprint card</p>
            </div>
          </div>

          <div className="team-form-grid">
            <FormField
              id="team-form-project-link"
              label="GitHub Repository"
              error={errors.project_link}
              helperText="Optional. If omitted, the project blueprint card will not appear on your listing."
              className="team-col-span-2"
            >
              <input
                ref={fieldRefs.project_link}
                type="url"
                placeholder="https://github.com/myteam/project"
                value={formData.project_link}
                onChange={(e) => handleChange('project_link', e.target.value)}
                disabled={submitting}
                className="team-text-input"
              />
            </FormField>
          </div>
        </div>

        {/* FORM FOOTER / ACTIONS */}
        <div className={`team-form-actions${isModal ? ' is-modal-actions' : ''}`}>
          <button
            type="button"
            className="team-btn-secondary"
            onClick={handleAttemptCancel}
            disabled={submitting}
          >
            Cancel
          </button>
          <button
            type="button"
            className="team-btn-secondary team-draft-btn"
            onClick={handleSaveDraft}
            disabled={submitting}
          >
            Save as draft
          </button>
          <button
            type="submit"
            className="team-btn-primary team-submit-btn"
            disabled={submitting}
          >
            {submitting ? (
              <>
                <span className="team-btn-spinner" aria-hidden="true" />
                <span>Publishing…</span>
              </>
            ) : (
              <span>Publish Listing</span>
            )}
          </button>
        </div>
      </form>

      {/* Discard confirmation modal */}
      <ConfirmModal
        open={showConfirmCancel}
        title="Discard Unsaved Changes?"
        message="You have unsaved changes in this requirement form. If you leave now, all your edits will be lost."
        confirmLabel="Discard Changes"
        cancelLabel="Keep Editing"
        danger={true}
        onConfirm={handleConfirmDiscard}
        onCancel={() => setShowConfirmCancel(false)}
      />

      {toastMessage && (
        <Toast
          message={toastMessage}
          type="success"
          onClose={() => setToastMessage('')}
        />
      )}
    </>
  );
}

