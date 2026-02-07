const express = require('express')
const dotenv = require('dotenv').config()
const ejs = require('ejs')
const dbCon = require('./app/config/dbcon')
const path = require('path')
const fs = require('fs')
const flash = require('connect-flash')
const session = require('express-session')
const cookieParser=require('cookie-parser')

const app=express()
dbCon()

app.use(session({
    cookie: {
        maxAge: 60000
    },
    secret: "preutikdhhdhjdd",
    resave: false,
    saveUninitialized: false
}));
app.use(cookieParser())



app.set('view engine',"ejs")
app.set('views',"views")

app.use(express.json());
app.use(express.urlencoded({extended:true}))
app.use(flash())

app.use(express.static('public'))
app.use('/uploads',express.static(path.join(__dirname, 'uploads')));

const Changenav=require('./app/middleware/Changenav')
app.use(Changenav)

const adminRoute=require('./app/routes/AdminRouter/AdminRouter')
app.use('/admin',adminRoute)

const homeRoute=require('./app/routes/FrontendRouter/FrontendRouter')
app.use(homeRoute)


const port=3002
app.listen(port,()=>{
    console.log(`server running port ${port}`);
})