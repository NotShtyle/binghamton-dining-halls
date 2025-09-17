const nodemailer = require('nodemailer');

class EmailService {
    constructor() {
        this.transporter = nodemailer.createTransport({
            service: 'gmail',
            auth: {
                user: 'campusdiningalert@gmail.com',
                pass: 'mvxj fufz fbwy moaa'
            }
        });
    }

    async sendVerificationEmail(email, username, verificationToken) {
        const verificationUrl = `http://localhost:3000/api/auth/verify?token=${verificationToken}`;
        
        const mailOptions = {
            from: 'campusdiningalert@gmail.com',
            to: email,
            subject: 'Verify Your Binghamton Dining Account',
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                    <h2 style="color: #667eea;">Welcome to Binghamton Dining!</h2>
                    <p>Hi ${username},</p>
                    <p>Thank you for registering with your Binghamton University email. To complete your registration and start rating and commenting on dining hall food, please verify your email address by clicking the button below:</p>
                    
                    <div style="text-align: center; margin: 30px 0;">
                        <a href="${verificationUrl}" 
                           style="background: linear-gradient(135deg, #667eea, #764ba2); 
                                  color: white; 
                                  padding: 15px 30px; 
                                  text-decoration: none; 
                                  border-radius: 8px; 
                                  display: inline-block;
                                  font-weight: bold;">
                            Verify Email Address
                        </a>
                    </div>
                    
                    <p>If the button doesn't work, you can copy and paste this link into your browser:</p>
                    <p style="word-break: break-all; color: #667eea;">${verificationUrl}</p>
                    
                    <p>This verification link will expire in 24 hours.</p>
                    
                    <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;">
                    <p style="color: #666; font-size: 12px;">
                        This email was sent from the Binghamton University C4 Dining Hall Menu application. 
                        If you didn't create an account, please ignore this email.
                    </p>
                </div>
            `
        };

        try {
            await this.transporter.sendMail(mailOptions);
            return { success: true };
        } catch (error) {
            console.error('Email sending error:', error);
            return { success: false, error: error.message };
        }
    }

    async sendWelcomeEmail(email, username) {
        const mailOptions = {
            from: 'campusdiningalert@gmail.com',
            to: email,
            subject: 'Welcome to Binghamton Dining!',
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                    <h2 style="color: #667eea;">Welcome to Binghamton Dining!</h2>
                    <p>Hi ${username},</p>
                    <p>Your email has been successfully verified! You can now:</p>
                    <ul>
                        <li>Rate food items from 1-5 stars</li>
                        <li>Leave comments and reviews</li>
                        <li>Upload photos of your meals</li>
                        <li>Edit and delete your own comments</li>
                    </ul>
                    
                    <div style="text-align: center; margin: 30px 0;">
                        <a href="http://localhost:3000" 
                           style="background: linear-gradient(135deg, #667eea, #764ba2); 
                                  color: white; 
                                  padding: 15px 30px; 
                                  text-decoration: none; 
                                  border-radius: 8px; 
                                  display: inline-block;
                                  font-weight: bold;">
                            Start Rating & Commenting
                        </a>
                    </div>
                    
                    <p>Enjoy exploring the C4 Dining Hall menu and sharing your dining experiences with fellow students!</p>
                    
                    <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;">
                    <p style="color: #666; font-size: 12px;">
                        Binghamton University C4 Dining Hall Menu Application
                    </p>
                </div>
            `
        };

        try {
            await this.transporter.sendMail(mailOptions);
            return { success: true };
        } catch (error) {
            console.error('Email sending error:', error);
            return { success: false, error: error.message };
        }
    }

    async sendEmail(options) {
        const mailOptions = {
            from: 'campusdiningalert@gmail.com',
            to: options.to,
            subject: options.subject,
            html: options.html
        };

        try {
            await this.transporter.sendMail(mailOptions);
            return { success: true };
        } catch (error) {
            console.error('Email sending error:', error);
            return { success: false, error: error.message };
        }
    }
}

module.exports = EmailService;
