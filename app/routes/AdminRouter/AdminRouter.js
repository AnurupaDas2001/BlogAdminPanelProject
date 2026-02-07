const express=require('express');
const AdminController = require('../../controller/AdminController/AdminController');
const {adminAuth} = require('../../middleware/AuthCheck');
const BlogImage = require('../../helper/blogImage');



const router=express.Router()
router.get('/',adminAuth,AdminController.homepage);


//login
router.get('/login',AdminController.login)
router.post('/adminlogin',AdminController.adminLoginCreate)

//register
router.get('/register',AdminController.register)
router.post('/adminregister',AdminController.registerdata)



router.get('/forgotpassword', AdminController.forgotPasswordPage);
router.post('/forgotpassword', AdminController.forgotPassword);

router.get('/resetpasswordpage/:id/:token',adminAuth,AdminController.resetPasswordPage);
router.post('/resetpassword/:id/:token',adminAuth,AdminController.resetPassword);


router.get('/tables',adminAuth,AdminController.blogtable)
router.get('/approve/:id',adminAuth,AdminController.approveBlog);
router.get('/reject/:id',adminAuth,AdminController.rejectBlog);

router.get('/comments',adminAuth,AdminController.commenttable)
router.get('/approvecomment/:id',adminAuth,AdminController.approvecomment);
router.get('/rejectcomment/:id',adminAuth,AdminController.rejectcomment);

router.get('/verifyotppage',AdminController.verifyotpPage)
router.post('/verifyotp',AdminController.verifyotp)

//banner
router.get('/add',adminAuth,AdminController.addbanner);
router.post('/create',adminAuth,BlogImage.single('image'),AdminController.createBanner);
router.get('/viewdata',adminAuth,AdminController.showbanner);//show full banner
router.get('/edit/:id',adminAuth,AdminController.editbanner);
router.post('/update/:id',adminAuth,BlogImage.single('image'),AdminController.updatebanner);
router.get('/delete/:id',adminAuth,AdminController.deletebanner);

router.get('/content/list',adminAuth,AdminController.contentList)
router.get('/content/addpage',adminAuth,AdminController.contentAdd)
router.post('/content/create',adminAuth,BlogImage.single('image'),AdminController.contentCreate)
router.get('/content/editpage/:id',adminAuth,AdminController.contentEditPage)
router.post('/content/edit/:id',adminAuth,AdminController.contentEdit)
router.get('/content/delete/:id',adminAuth,AdminController.deleteContent)

router.get('/contact/list',adminAuth,AdminController.contactList)

//about
// ------------------- INFO -------------------
router.get("/about/info", adminAuth,AdminController.listInfo)
router.get("/about/info/add", adminAuth,AdminController.addInfoForm)
router.post("/about/info/add", adminAuth,BlogImage.single("infoImage"), AdminController.createInfo)
router.get("/about/info/edit/:id", adminAuth,AdminController.editInfoForm)
router.post("/about/info/edit/:id", adminAuth,BlogImage.single("infoImage"), AdminController.updateInfo)
router.get("/about/info/delete/:id", adminAuth,AdminController.deleteInfo)

// ------------------- GRID -------------------
router.get("/about/grid", adminAuth,AdminController.listGrid)
router.get("/about/grid/add", adminAuth,AdminController.addGridForm)
router.post("/about/grid/add", adminAuth,AdminController.createGrid)
router.get("/about/grid/edit/:id", adminAuth,AdminController.editGridForm)
router.post("/about/grid/edit/:id", adminAuth,AdminController.updateGrid)
router.get("/about/grid/delete/:id", adminAuth,AdminController.deleteGrid)

// ------------------- TEAM -------------------
router.get("/about/team", adminAuth,AdminController.listTeam)
router.get("/about/team/add", adminAuth,AdminController.addTeamForm)
router.post("/about/team/add", adminAuth,BlogImage.single("teamImage"), AdminController.createTeam)
router.get("/about/team/edit/:id", adminAuth,AdminController.editTeamForm)
router.post("/about/team/edit/:id", adminAuth,BlogImage.single("teamImage"), AdminController.updateTeam)
router.get("/about/team/delete/:id", adminAuth,AdminController.deleteTeam)

// ------------------- ADVANTAGE -------------------
router.get("/about/advantage", adminAuth,AdminController.listAdvantage)
router.get("/about/advantage/add", adminAuth,AdminController.addAdvantageForm)
router.post("/about/advantage/add", adminAuth,BlogImage.single("advantageImage"), AdminController.createAdvantage)
router.get("/about/advantage/edit/:id", adminAuth,AdminController.editAdvantageForm)
router.post("/about/advantage/edit/:id", adminAuth,BlogImage.single("advantageImage"), AdminController.updateAdvantage)
router.get("/about/advantage/delete/:id", adminAuth,AdminController.deleteAdvantage)

module.exports=router