const jwt = require('jsonwebtoken')

const userAuth = (req, res, next) => {
    if (req.cookies && req.cookies.userToken) {
        jwt.verify(req.cookies.userToken,
            process.env.JWT_SECRET_KEY,
            (error, data) => {
                if (!error) {
                    req.user = data
                    next()
                } else {
                    req.flash("message", "you need to login first!!")
                    res.redirect("/login")
                }
            }


        )
    } else {
        console.log("user cookie data not found")
        req.flash("message", "you need to login first!!")
        res.redirect("/login")
    }
};


const adminAuth = (req, res, next) => {
    if (req.cookies && req.cookies.adminToken) {
        jwt.verify(req.cookies.adminToken,
            process.env.JWT_SECRET_KEY,
            (error, data) => {
                if (!error) {
                    req.user = data
                    next();
                    console.log('user data', req.user);
                } else {
                    req.flash("message", "you need to login first!!")
                    res.redirect("/login")
                }
            }


        )
    } else {
        console.log("admin cookie data not found")
        req.flash("message", "you need to login first!!")
        res.redirect("/login")
    }
};

module.exports = { userAuth, adminAuth }