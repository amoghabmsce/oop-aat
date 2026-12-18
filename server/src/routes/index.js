import express from 'express';
import healthRoutes from './health.js';
import dashboardRoutes from './dashboard.js';
import { createLookupRouter } from './lookupRoutes.js';
import studentRoutes from './students.js';
import skillPostRoutes from './skillPosts.js';
import skillRequestRoutes from './skillRequests.js';
import skillSessionRoutes from './skillSessions.js';
import teamPostRoutes from './teamPosts.js';
import teamMemberRoutes from './teamMembers.js';
import analyticsRoutes from './analytics.js';
import queriesRoutes from './queries.js';

const router = express.Router();

router.use('/health', healthRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/departments', createLookupRouter('departments', 'Department'));
router.use('/skill-categories', createLookupRouter('skill_categories', 'Skill category'));
router.use('/skills', createLookupRouter('skills', 'Skill'));
router.use('/students', studentRoutes);
router.use('/skill-posts', skillPostRoutes);
router.use('/skill-requests', skillRequestRoutes);
router.use('/skill-sessions', skillSessionRoutes);
router.use('/team-posts', teamPostRoutes);
router.use('/team-members', teamMemberRoutes);
router.use('/analytics', analyticsRoutes);
router.use('/queries', queriesRoutes);

export default router;
