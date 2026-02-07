const Blog = require("../../model/blog");
const bannerModel = require("../../model/banner");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const path = require("path");
const { userModel } = require("../../model/user");
const EmailVerificationModel = require("../../model/otpmodel");
const sendEmailVerificationOTP = require("../../helper/sendMail");
const transporter = require("../../config/emailConfig");
const commentModel = require("../../model/comment");
const ContactUsModel = require("../../model/contactUs");
const ContentModel = require("../../model/content");
const AboutAdvantage = require("../../model/about/aboutAdvantage");
const AboutGrid = require("../../model/about/aboutGrid");
const AboutInfo = require("../../model/about/aboutInfo");
const AboutTeam = require("../../model/about/aboutTeam");

class FrontendController {
  async index(req, res) {
    try {
      const approvedBlogs = await Blog.find({ status: "Approved" });
      const popularBlogs = await Blog.find({ status: "Approved" })
        .sort({ views: -1 })
        .limit(4);
      const recentBlogs = await Blog.find({ status: "Approved" })
        .sort({ createdAt: -1 })
        .limit(4);
      const banners = await bannerModel.find();
      const allcontents = await ContentModel.find();
      const commentedAgg = await Blog.aggregate([
        { $match: { status: "Approved" } },
        { $unwind: "$comments" },
        { $group: { _id: "$_id", commentCount: { $sum: 1 } } },
        { $sort: { commentCount: -1 } },
        { $limit: 4 },
      ]);
      const commentedIds = commentedAgg.map((b) => b._id);
      const commentedBlogs = await Blog.find({ _id: { $in: commentedIds } });

      console.log(allcontents);
      res.render("frontend/index", {
        title: "Home Page",
        banners,
        contents: allcontents,
        data: approvedBlogs,
        popularBlogs,
        recentBlogs,
        commentedBlogs,
      });
    } catch (err) {
      console.error(err);
      res.status(500).send("Internal Server Error");
    }
  }

  async about(req, res) {
    try {
      const aboutInfo = await AboutInfo.findOne();
      const aboutGrids = await AboutGrid.find({});
      const aboutTeams = await AboutTeam.find({});
      const aboutAdvantages = await AboutAdvantage.find({});

      res.render("frontend/about", {
        title: "About page",
        aboutInfo,
        aboutGrids,
        aboutTeams,
        aboutAdvantages,
        activePage: "about",
      });
    } catch (error) {
      console.log(error);
    }
  }

  async blog(req, res) {
    res.render("frontend/blog", {
      title: " Blog Page",
      message: req.flash("message"),
    });
  }

  async blogCreate(req, res) {
    try {
      const { title, author, subtitle, content } = req.body;

      if (!title || !author || !subtitle || !content) {
        req.flash("message", "All input fields required");
        return res.redirect("/blog");
      }
      const blogData = new Blog({
        title,
        author,
        subtitle,
        content,
      });

      if (req.file) {
        blogData.image = req.file.path;
      }

      const savedBlog = await blogData.save();
      if (savedBlog) {
        req.flash("message", "Blog submitted for approval");
        res.redirect("/blog");
      }
    } catch (error) {
      console.log(error);
    }
  }

  async register(req, res) {
    res.render("frontend/register", {
      title: "Register Page",
      message: req.flash("message"),
    });
  }

  async registerUser(req, res) {
    try {
      const { name, email, phone, password } = req.body;

      if (!name || !email || !phone || !password) {
        req.flash("message", "All input fields required");
        return res.redirect("/register");
      }

      const existsUser = await userModel.findOne({ email });
      if (existsUser) {
        req.flash("message", "Email already exists");
        return res.redirect("/register");
      }

      const salt = await bcrypt.genSalt(10);
      const hashPassword = await bcrypt.hash(password, salt);

      const user = await userModel({
        name,
        email,
        phone,
        password: hashPassword,
      });

      await user.save();
      sendEmailVerificationOTP(req, user);

      if (user) {
        req.flash("message", "User data created successfully");
        return res.redirect("/verifyotppage");
      } else {
        req.flash("message", "failed to register");
        return res.redirect("/register");
      }
    } catch (error) {
      console.log(error);
    }
  }

  async verifyotpPage(req, res) {
    try {
      res.render("frontend/verifyotp", {
        title: "OTP Verification page",
        message: req.flash("message"),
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
        req.flash("message", "All field are required");
        return res.redirect("/verifyotppage");
      }
      const existingUser = await userModel.findOne({ email });

      // Check if email doesn't exists
      if (!existingUser) {
        req.flash("message", "Email does not exist");
        return res.redirect("/verifyotppage");
      }

      // Check if email is already verified
      if (existingUser.is_verified) {
        req.flash("message", "Email is already verified");
        return res.redirect("/verifyotppage");
      }
      // Check if there is a matching email verification OTP
      const emailVerification = await EmailVerificationModel.findOne({
        userId: existingUser._id,
        otp,
      });
      if (!emailVerification) {
        if (!existingUser.is_verified) {
          // console.log(existingUser);
          await sendEmailVerificationOTP(req, existingUser);
          req.flash("message", "Invalid OTP, new OTP sent to your email");
          return res.redirect("/verifyotppage");
        }
        req.flash("message", "Invalid OTP");
        return res.redirect("/verifyotppage");
      }

      // Check if OTP is expired
      const currentTime = new Date();
      // 15 * 60 * 1000 calculates the expiration period in milliseconds(15 minutes).
      const expirationTime = new Date(
        emailVerification.createdAt.getTime() + 15 * 60 * 1000
      );

      if (currentTime > expirationTime) {
        // OTP expired, send new OTP
        await sendEmailVerificationOTP(req, existingUser);
        req.flash("message", "OTP expired, new OTP sent to your email");
        return res.redirect("/verifyotppage");
      }

      //if OTP is valid and not expired, mark email as verified
      existingUser.is_verified = true;
      await existingUser.save();

      // Delete email verification document
      await EmailVerificationModel.deleteMany({ userId: existingUser._id });
      req.flash("message", "Email verified successfully");
      return res.redirect("/login");
    } catch (error) {
      console.error(error);
    }
  }

  async login(req, res) {
    res.render("frontend/login", {
      title: "Login Page",
      message: req.flash("message"),
    });
  }

  async loginUser(req, res) {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        req.flash("message", "All input fields is required");
        return res.redirect("/login");
      }

      const user = await userModel.findOne({ email });

      if (!user) {
        req.flash("message", "User not found");
        return res.redirect("/login");
      }

      const isMatchPassword = bcrypt.compare(password, user.password);
      if (!isMatchPassword) {
        req.flash("message", "invalid password");
        return res.redirect("/login");
      }

      if (user.role == "user") {
        const token = jwt.sign(
          {
            _id: user._id,
            name: user.name,
            email: user.email,
          },
          process.env.JWT_SECRET_KEY,
          { expiresIn: "30d" }
        );

        if (token) {
          res.cookie("userToken", token);
          req.flash("message", "Login successfull");
          res.redirect("/");
        }
      } else {
        req.flash("message", "you are not user");
        return res.redirect("/login");
      }

      if (user.role == "admin") {
        const token = jwt.sign(
          {
            _id: user._id,
            name: user.name,
            email: user.email,
          },
          process.env.JWT_SECRET_KEY,
          { expiresIn: "30d" }
        );

        if (token) {
          res.cookie("adminToken", token);
          req.flash("message", "login successfully");
          res.redirect("/admin/");
        }
      } else {
        req.flash("message", "you are not admin");
        return res.redirect("/login");
      }
    } catch (error) {
      console.log(error);
    }
  }
  async forgotPasswordPage(req, res) {
    res.render("frontend/forgotPassword", {
      title: "Forgot Password Page",
      message: req.flash("message"),
    });
  }

  async forgotPassword(req, res) {
    try {
      const { email } = req.body;
      if (!email) {
        req.flash("message", "Email field is required");
        return res.redirect("/forgotpasswordpage");
      }

      const user = await userModel.findOne({ email });
      if (!user) {
        req.flash("message", "Email does not exist");
        return res.redirect("/forgotpasswordpage");
      }

      // Generate token for password reset
      const secret = user._id + process.env.JWT_SECRET_KEY;
      const token = jwt.sign({ userID: user._id }, secret, {
        expiresIn: "20m",
      });

      // Reset Link and this link generate by frontend developer
      const resetLink = `${process.env.FRONTEND_HOST}/resetpasswordpage/${user._id}/${token};`;

      // Send password reset email
      await transporter.sendMail({
        from: process.env.EMAIL_FROM,
        to: user.email,
        subject: "Password Reset Link",
        html: `<p>Hello ${user.name},</p><p>Please <a href="${resetLink}">Click here</a> to reset your password.</p>`,
      });

      // Send success response
      req.flash(
        "message",
        "Password reset link sent to your email. Please check your email."
      );
      res.redirect("/resetpasswordpage");
    } catch (error) {
      console.log(error);
    }
  }

  async resetPasswordPage(req, res) {
    try {
      const { id, token } = req.params;
      res.render("frontend/ResetPassword", {
        title: "Reset Password Page",
        message: req.flash("message"),
        id,
        token,
      });
    } catch (error) {
      console.log(error);
    }
  }

  async resetPassword(req, res) {
    try {
      const { password, confirmPassword } = req.body;
      const { id, token } = req.params;

      if (!password || !confirmPassword) {
        req.flash("message", "All input fields required");
        return res.redirect(`/resetpasswordpage/${id}/${token}`);
      }

      const user = await userModel.findById(id);
      if (!user) {
        req.flash("message", "User not found");
        return res.redirect(`/resetpasswordpage/${id}/${token}`);
      }

      const new_secret = user._id + process.env.JWT_SECRET_KEY;
      jwt.verify(token, new_secret);

      if (password !== confirmPassword) {
        req.flash("message", "Password and confirm password does not match");
        return res.redirect(`/resetpasswordpage/${id}/${token}`);
      }

      const salt = await bcrypt.genSalt(10);
      const newHashPassword = await bcrypt.hash(password, salt);

      await userModel.findByIdAndUpdate(user._id, {
        $set: { password: newHashPassword },
      });

      req.flash("message", "Password reset successfully");
      return res.redirect("/login");
    } catch (error) {
      console.log(error);
    }
  }

  async logout(req, res) {
    res.clearCookie("userToken");
    res.redirect("/login");
  }

  //  async seemore(req,res){
  //     const comments = await commentModel.find({status:'Approved'})
  //     res.render('frontend/seemore', {
  //         title: 'Seemore Page',
  //         data: comments,
  //         message: req.flash('message')
  //     })
  // }

  async seemore(req, res) {
    try {
      const blog = await Blog.findById(req.params.id);
      if (!blog) return res.status(404).send("Blog not found");

      const comments = await commentModel.find({
        blogId: req.params.id,
        status: "Approved",
      });

      console.log("Comments being passed to view:", comments);
      res.render("frontend/seemore", {
        title: blog.title,
        blog,
        data: comments,
        message: req.flash("message"),
      });
    } catch (err) {
      console.error(err);
      res.status(500).send("Internal Server Error");
    }
  }

  async commentCreate(req, res, next) {
    try {
      const { name, email, phone, message } = req.body;
      const blogId = req.params.id;

      if (!name || !email || !phone || !message) {
        req.flash("message", "All input fields are required");
        return res.redirect(`/seemore/${blogId}`);
      }

      const commentData = new commentModel({
        name,
        email,
        phone,
        message,
        blogId,
      });
      if (req.file) {
        commentData.image = req.file.path;
      }

      await commentData.save();
      req.flash("message", "Comment submitted for approval");
      return res.redirect(`/seemore/${blogId}`);
    } catch (error) {
      console.error("Error creating comment:", error);
      next(error); // Pass to your error-handling middleware
    }
  }

  async contactPage(req, res) {
    res.render("frontend/contact", {
      title: "Contact Page",
      message: req.flash("message"),
    });
  }

  async contactUs(req, res) {
    try {
      const { name, phone, email, message } = req.body;

      if (!name || !phone || !email || !message) {
        req.flash("message", "All input fields required");
        return res.redirect("/contact");
      }

      const contact = new ContactUsModel({
        name,
        phone,
        email,
        message,
      });

      const contactData = await contact.save();
      console.log(contactData.email);
      if (contactData) {
        await transporter.sendMail({
          from: process.env.EMAIL_FROM,
          to: contactData.email,
          subject: `Connecting with ${contactData.name}`,
          html: ` <p>Hello ${contactData.name},</p><p>Thank you for contacting us.</p>`,
        });

        await transporter.sendMail({
          from: contactData.email,
          to: process.env.EMAIL_FROM,
          subject: "User Contact",
          html: `<p>${contactData.name} has contacted us.</p> 
                        <p>email Id: ${contactData.email}</p> 
                        <p>phone: ${contactData.phone}</p>
                        <p>${contactData.message}</p>`,
        });
        req.flash("message", " Email sent to your email id");
        res.redirect("/contact");
      } else {
        req.flash("message", "Failed to contact, Please try again");
        res.redirect("/contact");
      }
    } catch (error) {
      console.log(error);
    }
  }
}
module.exports = new FrontendController();
