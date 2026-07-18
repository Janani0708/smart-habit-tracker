const express = require('express'); //IMPORT EXPRESS
const router = express.Router();  //IMPORT THE ROUTER FUNCTION
const protect = require('../middleware/authMiddleware');  //SECURITY CHECK ROUTE
const {
  createHabit, getHabits, updateHabit, deleteHabit, markComplete, createHabitFromText
} = require('../controllers/habitController'); // ADDED createHabitFromText HERE

router.use(protect); // EVERY route below this requires a valid token

router.post('/', createHabit);
router.get('/', getHabits);
router.put('/:id', updateHabit);
router.delete('/:id', deleteHabit);
router.patch('/:id/complete', markComplete);
router.post('/parse', createHabitFromText); // NO extra middleware needed, router.use(protect) already covers this

module.exports = router;