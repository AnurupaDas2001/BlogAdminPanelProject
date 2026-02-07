const jwt = require('jsonwebtoken')

const Changenav = (req, res, next) => {

    if (req.cookies.userToken) {
        try {
            const data = jwt.verify(req.cookies.userToken, process.env.JWT_SECRET_KEY);
            res.locals.user = data
        }
        catch (err) {
            res.locals.user = null
        }
    } else {
        res.locals.user = null
    }

    next()
}

module.exports = Changenav