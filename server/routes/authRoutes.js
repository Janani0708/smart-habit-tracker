const express = require("express"); //IMPORT EXPRESS
const router = express.Router();    //IMPORT ROUTES FUNCTION FROM EXPRESS
const { signup, login } = require("../controllers/authController"); //AUTH USUALLY HAS ONLY TWO FUNCTION TO DO, SIGNUP AND SIGNIN. 

router.post("/signup", signup); //GO TO SIGNUP FUNCTION VIA ROUTE
router.post("/login", login);   //GO TO LOGIN FUNCTION VIA ROUTE

module.exports = router;    //EXPORT THIS ROUTER DO THAT OTHER FILES CAN USE THE ROUTE