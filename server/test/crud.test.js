import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { api, startTestServer, stopTestServer } from './testHelper.js';

describe('CRUD Modules & SQL Error Mapping', () => {
  let deptId;
  let catId;
  let skillId1;
  let skillId2;
  let studentId;
  let postId;
  let teamId;

  before(async () => {
    await startTestServer();
  });

  after(async () => {
    if (teamId) await api(`/api/team-posts/${teamId}`, { method: 'DELETE' });
    if (postId) await api(`/api/skill-posts/${postId}`, { method: 'DELETE' });
    if (studentId) await api(`/api/students/${studentId}`, { method: 'DELETE' });
    if (skillId1) await api(`/api/skills/${skillId1}`, { method: 'DELETE' });
    if (skillId2) await api(`/api/skills/${skillId2}`, { method: 'DELETE' });
    if (catId) await api(`/api/skill-categories/${catId}`, { method: 'DELETE' });
    if (deptId) await api(`/api/departments/${deptId}`, { method: 'DELETE' });
    await stopTestServer();
  });

  it('Departments CRUD + Duplicate 409', async () => {
    const createRes = await api('/api/departments', {
      method: 'POST',
      body: { name: 'Test Dept Robotics' },
    });
    assert.equal(createRes.status, 201);
    deptId = createRes.body.data.department_id;

    const dupRes = await api('/api/departments', {
      method: 'POST',
      body: { name: 'Test Dept Robotics' },
    });
    assert.equal(dupRes.status, 409);
    assert.equal(dupRes.body.error.code, 'DUPLICATE');

    const updRes = await api(`/api/departments/${deptId}`, {
      method: 'PUT',
      body: { name: 'Test Dept Robotics Updated' },
    });
    assert.equal(updRes.status, 200);
    assert.equal(updRes.body.data.name, 'Test Dept Robotics Updated');
  });

  it('Categories & Skills CRUD', async () => {
    const cRes = await api('/api/skill-categories', {
      method: 'POST',
      body: { name: 'Test Cat Quantum' },
    });
    assert.equal(cRes.status, 201);
    catId = cRes.body.data.category_id;

    const s1 = await api('/api/skills', { method: 'POST', body: { name: 'Test Skill Qiskit' } });
    const s2 = await api('/api/skills', { method: 'POST', body: { name: 'Test Skill Cirq' } });
    assert.equal(s1.status, 201);
    assert.equal(s2.status, 201);
    skillId1 = s1.body.data.skill_id;
    skillId2 = s2.body.data.skill_id;
  });

  it('Students CRUD + FK RESTRICT 409 IN_USE on department', async () => {
    const stRes = await api('/api/students', {
      method: 'POST',
      body: {
        department_id: deptId,
        full_name: 'Test Student Ada',
        email: 'test.ada.unique@example.invalid',
        year_of_study: '3rd',
        headline: 'Quantum enthusiast',
      },
    });
    assert.equal(stRes.status, 201);
    studentId = stRes.body.data.student_id;

    // Department in use cannot be deleted (ON DELETE RESTRICT)
    const delDeptRes = await api(`/api/departments/${deptId}`, { method: 'DELETE' });
    assert.equal(delDeptRes.status, 409);
    assert.equal(delDeptRes.body.error.code, 'IN_USE');
  });

  it('Skill Posts CRUD + M:N skills update', async () => {
    const pRes = await api('/api/skill-posts', {
      method: 'POST',
      body: {
        author_id: studentId,
        category_id: catId,
        post_type: 'teach',
        title: 'Intro to Qiskit Circuits',
        description: 'Hands-on workshop building basic quantum circuits in Python.',
        availability: 'Fridays 4 PM',
        skill_ids: [skillId1],
      },
    });
    assert.equal(pRes.status, 201);
    postId = pRes.body.data.post_id;
    assert.equal(pRes.body.data.skills.length, 1);

    const replaceRes = await api(`/api/skill-posts/${postId}/skills`, {
      method: 'PUT',
      body: { skill_ids: [skillId1, skillId2] },
    });
    assert.equal(replaceRes.status, 200);
    assert.equal(replaceRes.body.data.skills.length, 2);
  });

  it('Team Posts CRUD + CHECK constraint validation (team_size, apply_by <= event_date)', async () => {
    const badSize = await api('/api/team-posts', {
      method: 'POST',
      body: {
        host_id: studentId,
        title: 'Invalid Size Team',
        event_name: 'Test Hack',
        event_date: '2027-03-10',
        apply_by: '2027-03-05',
        description: 'Testing team_size boundary check.',
        team_size: 1,
      },
    });
    assert.equal(badSize.status, 400);

    const tRes = await api('/api/team-posts', {
      method: 'POST',
      body: {
        host_id: studentId,
        title: 'Quantum Hack Squad',
        event_name: 'Test Hack',
        event_date: '2027-03-10',
        apply_by: '2027-03-05',
        description: 'Building a quantum optimization demo for the campus hack.',
        team_size: 3,
        skill_ids: [skillId1],
      },
    });
    assert.equal(tRes.status, 201);
    teamId = tRes.body.data.team_post_id;
    assert.equal(tRes.body.data.spots_left, 2);
  });
});
