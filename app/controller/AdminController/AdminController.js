const bcrypt = require('bcryptjs');
const path=require('path')
const fs=require('fs')
const jwt = require('jsonwebtoken') ;
const {userModel}=require('../../model/user');
const Blog = require('../../model/blog');
const EmailVerificationModel = require('../../model/otpmodel');
const sendEmailVerificationOTP=require('../../helper/sendMail');
const transporter = require('../../config/emailConfig')
const commentModel=require('../../model/comment')
const bannerModel=require('../../model/banner');
const ContactUsModel=require('../../model/contactUs');
const Content=require('../../model/content')
const AboutInfo = require('../../model/about/aboutInfo')
const AboutAdvantage = require('../../model/about/aboutAdvantage')
const AboutGrid = require('../../model/about/aboutGrid')
const AboutTeam = require('../../model/about/aboutTeam')

class HomeController{
   async homepage(req,res){
        res.render('admin/home', {
            title: 'Home Page',
            //message: req.flash('message')
        })
   }


    async register(req,res){
     res.render('admin/register', {
            title: 'Register Page',
            message: req.flash('message')
        })
   }


async registerdata(req, res) {
   try {
           
            const { name, email, phone, password }=req.body

            if (!name || !email || !phone || !password) {
                req.flash('message', 'All input fields required')
                return res.redirect('/admin/register')
            }

            const existsUser = await userModel.findOne({ email })
            if (existsUser) {
                req.flash('message', 'Email already exists')
                return res.redirect('/admin/register')
            }

            const salt = await bcrypt.genSalt(10);
            const hashPassword = await bcrypt.hash(password, salt);

            const user = await userModel({
                name, email, phone, password: hashPassword
            })

            await user.save()
            sendEmailVerificationOTP(req, user)

            if (user) {
                req.flash('message', "User data created successfully")
                return res.redirect('/admin/verifyotppage')
            } else {
                req.flash('message', "failed to register")
                return res.redirect('/admin/register')
            }

        }
        catch (error) {
            console.log(error);

        }
}

 async verifyotpPage(req, res) {
        try {
            res.render('admin/verifyotp', {
                title: 'OTP Verification page',
                message: req.flash('message')
            });
        } catch (error) {
            console.error(error);
        }
    }

    //email verified
    async verifyotp(req, res) {
        try {
            const { email, otp } = req.body;
            // Check if all required fields are provided
            if (!email || !otp) {
                req.flash('message', "All field are required")
                return res.redirect('/admin/verifyotppage')
            }
            const existingUser = await userModel.findOne({ email });

            // Check if email doesn't exists
            if (!existingUser) {
                req.flash('message', "Email does't exists")
                return res.redirect('/admin/verifyotppage')
            }

            // Check if email is already verified
            if (existingUser.is_verified) {
                req.flash('message', "Email is already verified")
                return res.redirect('/admin/verifyotppage')
            }
            // Check if there is a matching email verification OTP
            const emailVerification = await EmailVerificationModel.findOne({ userId: existingUser._id, otp });
            if (!emailVerification) {
                if (!existingUser.is_verified) {
                    // console.log(existingUser);
                    await sendEmailVerificationOTP(req, existingUser);
                    req.flash('message', "Invalid OTP, new OTP sent to your email")
                    return res.redirect('/admin/verifyotppage')
                }
                req.flash('message', "Invalid OTP")
                return res.redirect('/admin/verifyotppage')
            }
            // Check if OTP is expired
            const currentTime = new Date();
            // 15 * 60 * 1000 calculates the expiration period in milliseconds(15 minutes).
            const expirationTime = new Date(emailVerification.createdAt.getTime() + 15 * 60 * 1000);
            if (currentTime > expirationTime) {
                // OTP expired, send new OTP
                await sendEmailVerificationOTP(req, existingUser);
                req.flash('message', "OTP expired, new OTP sent to your email")
                return res.redirect('/admin/verifyotppage')
            }
            // OTP is valid and not expired, mark email as verified
            existingUser.is_verified = true;
            await existingUser.save();

            // Delete email verification document
            await EmailVerificationModel.deleteMany({ userId: existingUser._id });
            req.flash('message', "Email verified successfully")
            return res.redirect('/admin/login')


        } catch (error) {
            console.error(error);
        }

    }


 async login(req,res){
    res.render('admin/login', {
            title: 'Login Page',
            message: req.flash('message')
        })
   }

async adminLoginCreate(req, res) {
  // Step 2.1: Validate request
    
        try {
            const {email, password} = req.body;

            if (!email || !password) {
                req.flash('message', 'All input fields is required')
                return res.redirect('/admin/login')
            }

            const user = await userModel.findOne({ email });

            if (!user) {
                req.flash('message', 'User not found')
                return res.redirect('/admin/login')
            }

          const isMatchPassword = await bcrypt.compare(password, user.password);
            if (!isMatchPassword) {
                req.flash('message', 'invalid password');
                return res.redirect('/admin/login')

            }

            if (user.role == 'admin') {
                const token = jwt.sign({
                    _id: user._id,
                    name: user.name,
                    email: user.email
                }, process.env.JWT_SECRET_KEY, { expiresIn: "30d" })

                if (token) {
                    res.cookie('adminToken', token)
                    req.flash('message', 'login successfully')
                    res.redirect('/admin/')
                }

            } else {
                req.flash('message', 'you are not admin')
                return res.redirect('/admin/login')
            }

        } catch (err) {
            console.log(err);

        }
}


async forgotPasswordPage(req, res) {
  res.render('admin/forgotpassword', {
    title: 'Forgot Password Page',
    message: req.flash('message')
  });
}

async forgotPassword(req, res) {
  try {
    const { email } = req.body;

    if (!email) {
      req.flash('message', 'Email field is required');
      return res.redirect('/admin/forgotpassword');
    }

    const user = await userModel.findOne({ email });
    if (!user) {
      req.flash('message', 'Email does not exist');
      return res.redirect('/admin/forgotpassword');
    }

    const secret = user._id + process.env.JWT_SECRET_KEY;
    const token = jwt.sign({ userID: user._id }, secret, { expiresIn: '20m' });

    const resetLink = `${process.env.FRONTEND_HOST}/admin/resetpassword/${user._id}/${token}`;

    await transporter.sendMail({
      from: process.env.EMAIL_FROM,
      to: user.email,
      subject: "Password Reset Link",
      html: `<p>Hello ${user.name},</p>
             <p><a href="${resetLink}">Click here</a> to reset your password.</p>`
    });

    req.flash('message', 'Password reset link sent to your email.');
    res.redirect('/admin/forgotpassword');

  } catch (err) {
    console.log(err);
  }
}


   async resetPasswordPage(req, res) {
        const { id, token } = req.params
        res.render('admin/ResetPassword', {
            title: 'Reset Password Page',
            message: req.flash('message'),
            id,
            token
        })
    }

    async resetPassword(req, res) {
        try {
            const { password, confirmPassword } = req.body
            const { id, token } = req.params

            if (!password || !confirmPassword) {
                req.flash('message', 'All input fields required')
                return res.redirect('admin/resetpasswordpage/${id}/${token}')
            }

            const user = await userModel.findById(id)
            if (!user) {
                req.flash('message', 'User not found')
                return res.redirect(`admin/resetpasswordpage/${id}/${token}`)
            }

            const new_secret = user._id + process.env.JWT_SECRET_KEY
            jwt.verify(token, new_secret)

            if (password !== confirmPassword) {
                req.flash('message', 'Password and confirm password does not match')
                return res.redirect(`admin/resetpasswordpage/${id}/${token}`)
            }

            const salt = await bcrypt.genSalt(10);
            const newHashPassword = await bcrypt.hash(password, salt)

            await UserModel.findByIdAndUpdate(user._id, { $set: { password: newHashPassword } })

            req.flash('message', 'Password reset successfully')
            return res.redirect('admin/login')
        }
        catch (error) {
            console.log(error)
        }
    }


 async blogtable(req,res){
      const blog= await Blog.find()
    res.render('admin/tables', {
            title: 'Blog Page',
            data:blog,
            message: req.flash('message')
        })
    }

      // Approve blog
async approveBlog(req, res) {
  try {
    await Blog.findByIdAndUpdate(req.params.id, { status: 'Approved' });
    req.flash('message', 'Blog Approved');
    res.redirect('/admin/tables');
  } catch (err) {
    console.error(err);
    res.redirect('/admin/tables');
  }
}
// Reject blog
async rejectBlog(req, res) {
  try {
    await Blog.findByIdAndUpdate(req.params.id, { status: 'Rejected' });
    req.flash('message', 'Blog Rejected');
    res.redirect('/admin/tables');
  } catch (err) {
    console.error(err);
    res.redirect('/admin/tables');
  }
}


  async commenttable(req,res){
      const comment= await commentModel.find()
    res.render('admin/comments', {
            title: 'Comment Page',
            data:comment,
            message: req.flash('message')
        })
    }

  async approvecomment(req, res) {
  try {
    await commentModel.findByIdAndUpdate(req.params.id, { status: 'Approved' });
    req.flash('message', 'Comment Approved');
    res.redirect('/admin/comments');
  } catch (err) {
    console.error(err);
    res.redirect('/admin/comments');
  }
}

// Reject Comment
async rejectcomment(req, res) {
  try {
    await commentModel.findByIdAndUpdate(req.params.id, { status: 'Rejected' });
    req.flash('message', 'Comment Rejected');
    res.redirect('/admin/comments');
  } catch (err) {
    console.error(err);
    res.redirect('/admin/comments');
  }
}
  
async showbanner(req, res) {
        try {
           
            const banners = await bannerModel.find();
            return res.render('admin/banner', {
                title: 'Banner List',
                message:req.flash('message'),
                data: banners
            })
        } catch (error) {
            console.log(error);
        }
    }

    async addbanner(req, res) {
        try {
            res.render('admin/add', {
                title: 'Add page'
            })
        } catch (error) {
            console.log(error);
        }
    }

async createBanner(req, res) {
try {
const { title, subtitle } = req.body;

const banner = new bannerModel({
title,
subtitle
});

if (req.file) {
 banner.image = '/uploads/' + req.file.filename; 
}

const savedBanner = await banner.save();

if (savedBanner) {
req.flash('success', 'Banner created successfully');
return res.redirect('/admin/viewdata'); // Adjust as needed
} else {
req.flash('error', 'Failed to create banner');
return res.redirect('/admin/add');
}
} catch (err) {
console.error('Error in createBanner:', err);
next(err);
}
}

    async editbanner(req, res) {
        try {
            const bannerData = await bannerModel.findById(req.params.id);
            if (bannerData) {
                res.render('admin/edit', {
                    title: 'Banner Page',
                    data: bannerData
                })
            } else {
                res.redirect('/admin/banner');
            }
        } catch (error) {
            console.log(error);
        }
    }


async updatebanner(req, res) {
 try {
const id = req.params.id;
const banner = await bannerModel.findById(id);

if (!banner) {
req.flash('error', 'Banner not found');
return res.redirect( '/admin/edit/' + id );
}


// If a new image is uploaded, delete old and update
if (req.file) {
if (banner.image) {
const oldPath = path.join(__dirname, '../../uploads', banner.image);
if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
}
banner.image = req.file.path;
}

await banner.save();
req.flash('success', 'Banner updated successfully');
res.redirect('/admin/viewdata');
} catch (err) {
console.error('Error updating banner:', err);
}
}

async deletebanner(req,res){
        try{
            const id = req.params.id
            const banner = await bannerModel.findById(id)

            if(banner.image)
            {
                const ContentImageName = path.basename(banner.image)
                const ContentImagePath = path.join(__dirname,"../../uploads",ContentImageName)

                fs.unlink(ContentImagePath, (error) => {
                    if(error)
                    {
                        console.log("Failed to delete image")
                    }
                    else
                    {
                        console.log("Image Deleted sucessfully")
                    }
                })

                if(req.file)
                {
                    banner.image = req.file.path
                    await banner.save()
                }

                if(await bannerModel.findByIdAndDelete(id))
                {
                    req.flash('message',"Data deleted successfully")
                    res.redirect('/admin/viewdata')
                }

            }
        }
        catch(error)
        {
            console.log(error)
        }
    }

async contactList(req, res) {
        const allContacts = await ContactUsModel.find()
        res.render('admin/contact', {
            title: 'Contact Us List',
            message: req.flash('message'),
            contacts: allContacts
        })
    }

async contentList(req, res) {
        const allcontent = await Content.find()
        res.render('admin/content', {
            title: 'Content List',
            message: req.flash('message'),
            contents: allcontent
        })
    }

    async contentAdd(req, res) {
        res.render('admin/contentAdd', {
            title: 'Content Add page',
            message: req.flash('message')
        })
    }

    async contentCreate(req, res) {
        try {
            const { content } = req.body

            if (!content) {
                req.flash('message', 'All input fields required')
                return res.redirect('/admin/content/addpage')
            }

            const contentData = new Content({
                content
            })

            if (req.file) {
               courseData.image = "/uploads/" + req.file.filename;
            }

            const savedContent = await contentData.save()
            console.log(savedContent)
            if (savedContent) {
                req.flash('message', 'Saved content succesfully')
                res.redirect('/admin/content/list')
            }
            else {
                req.flash('message', 'Failed to save content')
                return res.redirect('/admin/content/addpage')
            }
        }
        catch (error) {
            console.log(error)
        }
    }

    async contentEditPage(req, res) {
        const id = req.params.id
        const content = await Content.findById(id)
        console.log(content)
        res.render('admin/contentEdit', {
            title: 'Content Edit page',
            message: req.flash('message'),
            content
        })
    }

    async contentEdit(req,res){
        try{
            const id = req.params.id
            const content = await Content.findById(id)

            if(content.image)
            {
                const ContentImageName = path.basename(content.image)
                const ContentImagePath = path.join(__dirname,"../../uploads",ContentImageName)

                fs.unlink(ContentImagePath, (error) => {
                    if(error)
                    {
                        console.log("Failed to delete image")
                    }
                    else
                    {
                        console.log("Image Deleted sucessfully")
                    }
                })

                if(req.file)
                {
                    content.image = req.file.path
                    await content.save()
                }

                if(await Content.findByIdAndUpdate(id,req.body,{new:true}))
                {
                    req.flash('message',"Data updated successfully")
                    res.redirect('/admin/content/list')
                }

            }
        }
        catch(error)
        {
            console.log(error)
        }
    }
    
    async deleteContent(req,res){
      try{
            const id = req.params.id
            const content = await Content.findById(id)

        if(content.image)
        {
            const contentImageName = path.basename(content.image)
            const contentImagePath = path.join(__dirname,'../../uploads',contentImageName)

            fs.unlink(contentImagePath, (error) => {
                if(error)
                {
                    console.log('Failed to delete image')
                }
                else{
                    console.log('Image deleted successfully')
                }
            })

            if(await Content.findByIdAndDelete(id))
            {
                req.flash('message',"Data deleted successfully")
                res.redirect('/admin/content/list')
            }
        }
        }
        catch(error){
            console.log(error)
        }
    }

    //about Section\\

    // ------------------- INFO -------------------
    async listInfo(req, res) {
        const infos = await AboutInfo.find();
        res.render("admin/about/info/list", {
            title: "All About Info",
            infos
        });
    }
    async addInfoForm(req, res) {
        res.render("admin/about/info/add", {
            title: "Add About Info"
        });
    }
    async createInfo(req, res) {
        const data = req.body;
        if (req.file) {
            data.infoImage = req.file.path;
        }
        await AboutInfo.create(data);
        res.redirect("/admin/about/info");
    }
    async editInfoForm(req, res) {
        const info = await AboutInfo.findById(req.params.id);
        res.render("admin/about/info/edit", {
            title: "Edit About Info",
            info
        });
    }
    async updateInfo(req, res) {
        try {
            const info = await AboutInfo.findById(req.params.id);
            if (!info) {
                req.flash("error", "Info not found");
                return res.redirect("/admin/about/info");
            }

            // Handle new file upload
            if (req.file) {
                // Delete old image if exists
                if (info.infoImage) {
                    const oldPath = path.join(__dirname, "../../uploads", path.basename(info.infoImage));
                    if (fs.existsSync(oldPath)) {
                        fs.unlinkSync(oldPath);
                    }
                }
                // Save new image path
                req.body.infoImage = req.file.path;
            }

            await AboutInfo.findByIdAndUpdate(req.params.id, req.body, { new: true });
            req.flash("success", "Info updated successfully!");
            res.redirect("/admin/about/info");
        } catch (err) {
            console.error(err);
            req.flash("error", "Something went wrong while updating!");
            res.redirect("/admin/about/info");
        }
    }

    async deleteInfo(req, res) {
        try {
            const info = await AboutInfo.findById(req.params.id);
            if (!info) {
                req.flash("error", "Info not found");
                return res.redirect("/admin/about/info");
            }

            // Delete image if exists
            if (info.infoImage) {
                const oldPath = path.join(__dirname, "../../uploads", path.basename(info.infoImage));
                if (fs.existsSync(oldPath)) {
                    fs.unlinkSync(oldPath);
                }
            }

            await AboutInfo.findByIdAndDelete(req.params.id);
            req.flash("success", "Info deleted successfully!");
            res.redirect("/admin/about/info");
        } catch (err) {
            console.error(err);
            req.flash("error", "Something went wrong while deleting!");
            res.redirect("/admin/about/info");
        }
    }


    // ------------------- GRID -------------------
    async listGrid(req, res) {
        const grids = await AboutGrid.find();
        res.render("admin/about/grid/list", {
            title: "All About Grid",
            grids
        });
    }
    async addGridForm(req, res) {
        res.render("admin/about/grid/add", {
            title: "Add About Grid"
        });
    }
    async createGrid(req, res) {
        await AboutGrid.create(req.body);
        res.redirect("/admin/about/grid");
    }
    async editGridForm(req, res) {
        const grid = await AboutGrid.findById(req.params.id);
        res.render("admin/about/grid/edit", {
            title: "Edit About Info",
            grid
        });
    }
    async updateGrid(req, res) {
        await AboutGrid.findByIdAndUpdate(req.params.id, req.body);
        res.redirect("/admin/about/grid");
    }
    async deleteGrid(req, res) {
        await AboutGrid.findByIdAndDelete(req.params.id);
        res.redirect("/admin/about/grid");
    }
    // ------------------- TEAM -------------------
    async listTeam(req, res) {
        const teams = await AboutTeam.find();
        res.render("admin/about/team/list", {
            title: "All About Team",
            teams
        });
    }
    async addTeamForm(req, res) {
        res.render("admin/about/team/add", {
            title: "Add About Team",
        });
    }
    async createTeam(req, res) {
        const data = req.body;
        if (req.file) {
            data.teamImage = req.file.path;
        }
        
        await AboutTeam.create(data);
        res.redirect("/admin/about/team");
    }
    async editTeamForm(req, res) {
        const team = await AboutTeam.findById(req.params.id);
        res.render("admin/about/team/edit", {
            title: "Edit About Team",
            team
        });
    }
    async updateTeam(req, res) {
        try {
            const team = await AboutTeam.findById(req.params.id);
            if (!team) {
                req.flash("error", "Team not found");
                return res.redirect("/admin/about/team");
            }

            // Handle new file upload
            if (req.file) {
                // Delete old image if exists
                if (team.teamImage) {
                    const oldPath = path.join(__dirname, "../../uploads", path.basename(team.teamImage));
                    if (fs.existsSync(oldPath)) {
                        fs.unlinkSync(oldPath);
                    }
                }
                // Save new image path
                req.body.teamImage = req.file.path;
            }

            await AboutTeam.findByIdAndUpdate(req.params.id, req.body, { new: true });
            req.flash("success", "Team updated successfully!");
            res.redirect("/admin/about/team");
        } catch (err) {
            console.error(err);
            req.flash("error", "Something went wrong while updating Team!");
            res.redirect("/admin/about/team");
        }
    }

    async deleteTeam(req, res) {
        try {
            const team = await AboutTeam.findById(req.params.id);
            if (!team) {
                req.flash("error", "Team not found");
                return res.redirect("/admin/about/team");
            }

            // Delete image if exists
            if (team.teamImage) {
                const oldPath = path.join(__dirname, "../../uploads", path.basename(team.teamImage));
                if (fs.existsSync(oldPath)) {
                    fs.unlinkSync(oldPath);
                }
            }

            await AboutTeam.findByIdAndDelete(req.params.id);
            req.flash("success", "Team deleted successfully!");
            res.redirect("/admin/about/team");
        } catch (err) {
            console.error(err);
            req.flash("error", "Something went wrong while deleting Team!");
            res.redirect("/admin/about/team");
        }
    }

    // -------- ADVANTAGE --------
    async listAdvantage(req, res) {
        const advantages = await AboutAdvantage.find();
        res.render("admin/about/advantage/list", {
            title: "All About Advantage",
            advantages
        });
    }
    async addAdvantageForm(req, res) {
        res.render("admin/about/advantage/add", {
            title: "Add About Advantage",
        });
    }
    async createAdvantage(req, res) {
        const data = req.body;
        if (req.file) {
            data.advantageImage = req.file.path;
        }
        await AboutAdvantage.create(data);
        res.redirect("/admin/about/advantage");
    }
    async editAdvantageForm(req, res) {
        const adv = await AboutAdvantage.findById(req.params.id);
        res.render("admin/about/advantage/edit", {
            title: "Edit About Advantage",
            adv
        });
    }
    async updateAdvantage(req, res) {
        try {
            const advantage = await AboutAdvantage.findById(req.params.id);
            if (!advantage) {
                req.flash("error", "Advantage not found");
                return res.redirect("/admin/about/advantage");
            }

            // Handle new file upload
            if (req.file) {
                // Delete old image if exists
                if (advantage.advantageImage) {
                    const oldPath = path.join(__dirname, "../../uploads", path.basename(advantage.advantageImage));
                    if (fs.existsSync(oldPath)) {
                        fs.unlinkSync(oldPath);
                    }
                }
                // Save new image path
                req.body.advantageImage = req.file.path;
            }

            await AboutAdvantage.findByIdAndUpdate(req.params.id, req.body, { new: true });
            req.flash("success", "Advantage updated successfully!");
            res.redirect("/admin/about/advantage");
        } catch (err) {
            console.error(err);
            req.flash("error", "Something went wrong while updating Advantage!");
            res.redirect("/admin/about/advantage");
        }
    }

    async deleteAdvantage(req, res) {
        try {
            const advantage = await AboutAdvantage.findById(req.params.id);
            if (!advantage) {
                req.flash("error", "Advantage not found");
                return res.redirect("/admin/about/advantage");
            }

            // Delete image if exists
            if (advantage.advantageImage) {
                const oldPath = path.join(__dirname, "../../uploads", path.basename(advantage.advantageImage));
                if (fs.existsSync(oldPath)) {
                    fs.unlinkSync(oldPath);
                }
            }

            await AboutAdvantage.findByIdAndDelete(req.params.id);
            req.flash("success", "Advantage deleted successfully!");
            res.redirect("/admin/about/advantage");
        } catch (err) {
            console.error(err);
            req.flash("error", "Something went wrong while deleting Advantage!");
            res.redirect("/admin/about/advantage");
        }
    }

    }



module.exports=new HomeController();