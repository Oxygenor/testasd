const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const authCtrl = require('../controllers/auth.controller');
const habitsCtrl = require('../controllers/habits.controller');
const statsCtrl = require('../controllers/stats.controller');

// Auth routes
router.post('/auth/register', authCtrl.register);
router.post('/auth/login', authCtrl.login);
router.post('/auth/refresh', authCtrl.refresh);
router.post('/auth/logout', authCtrl.logout);
router.get('/auth/me', auth, authCtrl.me);
router.patch('/auth/profile', auth, authCtrl.updateProfile);

// Habits routes
router.get('/habits', auth, habitsCtrl.getHabits);
router.post('/habits', auth, habitsCtrl.createHabit);
router.patch('/habits/:id', auth, habitsCtrl.updateHabit);
router.delete('/habits/:id', auth, habitsCtrl.deleteHabit);
router.post('/habits/:id/complete', auth, habitsCtrl.completeHabit);
router.get('/habits/:id/stats', auth, habitsCtrl.getHabitStats);

// Stats & achievements
router.get('/stats', auth, statsCtrl.getStats);
router.get('/achievements', auth, statsCtrl.getAchievements);

module.exports = router;
