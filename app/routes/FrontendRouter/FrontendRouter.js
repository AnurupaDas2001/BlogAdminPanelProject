const express=require('express');
const FrontendController = require('../../controller/FrontendController/FrontendController');
const { userAuth } = require('../../middleware/AuthCheck');
const BlogImage = require('../../helper/blogImage');


const router=express.Router();
router.get('/',FrontendController.index);

// about
router.get('/about',FrontendController.about)

//blog
router.get('/blog',userAuth,FrontendController.blog);
router.post('/createblog',userAuth,BlogImage.single('image'),FrontendController.blogCreate);


//register
router.get('/register',FrontendController.register);
router.post('/createregister',FrontendController.registerUser)

//login
router.get('/login',FrontendController.login);
router.post('/logincreate',FrontendController.loginUser);

//verifyotp
router.get('/verifyotppage',FrontendController.verifyotpPage);
router.post('/verifyotp',FrontendController.verifyotp);

router.get('/forgotpasswordpage',FrontendController.forgotPasswordPage);
router.post('/forgotpassword',FrontendController.forgotPassword);

router.get('/resetpasswordpage/:id/:token',FrontendController.resetPasswordPage);
router.post('/resetpassword/:id/:token',FrontendController.resetPassword);

router.get('/logout',FrontendController.logout)

// router.get('/seemore',userAuth,FrontendController.seemore);
router.get('/seemore/:id',userAuth,FrontendController.seemore);

router.post('/seemore/:id/comment',userAuth,BlogImage.single('image'),FrontendController.commentCreate)

router.get('/contact',FrontendController.contactPage)
router.post('/contact-us',FrontendController.contactUs)

module.exports=router;