const express = require('express');
const router = express.Router();
const plantController = require('../controllers/plantController');
const logController = require('../controllers/logController');
const { requireAuth } = require('../middleware/auth');

router.use(requireAuth);

router.get('/watering-due', plantController.wateringDue);
router.get('/', plantController.listPlants);
router.post('/', plantController.createPlant);

router.get('/:id/logs', logController.getLogs);
router.post('/:id/checkin', logController.createCheckin);
router.get('/:id/children', plantController.getChildren);
router.post('/:id/water', plantController.waterPlant);
router.post('/:id/propagate', plantController.propagate);
router.put('/:id/stage', plantController.advanceStage);
router.get('/:id', plantController.getPlant);

module.exports = router;
