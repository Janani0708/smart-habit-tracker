const jwt = require('jsonwebtoken')     //TO LOGIN OR SIGNUP TOKEN GENERATION IS REQUIRED THUS JSON TOKEN GENERATING PACKAGE IS IMPORTED
const User = require("../models/User");     //TO EXTRACT USER INFO 
const bcrypt = require("bcryptjs");     //HELP HASHHING PASSWORDS

const login = async (req, res) => { //ASYNC - THE SERVER SHOULD NOT FREEZE UNTIL ONE LOGIN COMPLETES
    try {
        const { email, password} = req.body;

        const user = await User.findOne({ email });// AWAIT DOING OTHER LINES BELOW TILL FINDING ONE 
        if(!user)
            return res.status(401).json({ message: "Invalid credentials"});

        const isMatch = await bcrypt.compare(password, user.password);
        if(!isMatch)
            return res.status(401).json({ message: "Invalid credentials"});


        const token = jwt.sign(
            {userId: user.id},
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRES_IN}
        );

        res.status(200).json({ token, userId: user._id, name: user.name });

    }
    catch(err)
    {
        res.status(500).json({ message: "Server error", error: err.message});
    }
}
const signup = async (req, res) => {
    try {
        const {name, email, password} = req.body;

        const existingUser = await User.findOne({email});
        if(existingUser)
            return res.status(400).json({message: "User Already Exist"});

        const hashedPassword = await bcrypt.hash(password, 10);

        const newUser = await User.create({
            name,
            email,
            password: hashedPassword
        });

        const token = jwt.sign(
            { userId: newUser.id },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRES_IN }
        );

        res.status(201).json({ token, userId: newUser._id, name: newUser.name });
    }
    catch(error)
    {
        res.status(500).json({message: "Server Error", error: error.message});
    }
};

module.exports = { signup, login };