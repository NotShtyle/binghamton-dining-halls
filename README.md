# 🍽️ Binghamton University Dining Halls

A beautiful, modern web application that scrapes and displays daily menu items from all Binghamton University dining halls.

## ✨ Features

- **Real-time Menu Scraping**: Automatically fetches daily menus from all dining halls
- **User Authentication**: Register and login with Binghamton email verification
- **Food Rating System**: Rate food items with half-star precision
- **Comments & Reviews**: Share your thoughts on menu items
- **Email Subscriptions**: Get daily menu updates delivered to your email
- **Responsive Design**: Beautiful UI that works on all devices
- **Multiple Dining Halls**: C4, Appalachian, Hinman, CIW, and Kosher Korner

## 🚀 Live Demo

[Deploy your own instance](#deployment) or visit the live app!

## 🛠️ Tech Stack

- **Backend**: Node.js, Express.js
- **Database**: Supabase (PostgreSQL)
- **Frontend**: HTML, CSS, JavaScript
- **Web Scraping**: Puppeteer
- **Email**: Nodemailer
- **Authentication**: JWT, bcryptjs
- **Hosting**: Vercel (free)

## 📦 Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/binghamton-dining-halls.git
   cd binghamton-dining-halls
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env
   # Edit .env with your configuration
   ```

4. **Run the application**
   ```bash
   npm start
   ```

## 🚀 Deployment

### Free Deployment with Supabase + Vercel

This app is designed to be deployed completely free using:

- **Supabase**: Free PostgreSQL database (500MB, 50,000 rows)
- **Vercel**: Free hosting (unlimited deployments)
- **GitHub**: Free code repository

#### Quick Deployment Steps:

1. **Set up Supabase**
   - Create account at [supabase.com](https://supabase.com)
   - Create new project
   - Run the SQL from `supabase-schema.sql`

2. **Deploy to Vercel**
   - Connect your GitHub repository
   - Add environment variables
   - Deploy!

3. **Add Environment Variables**
   ```
   SUPABASE_URL=your-supabase-url
   SUPABASE_ANON_KEY=your-supabase-anon-key
   JWT_SECRET=your-jwt-secret
   NODE_ENV=production
   ```

**Total cost: $0/month forever!** 🎉

## 📱 Supported Dining Halls

- 🏢 **C4 Dining Hall**
- 🏔️ **Appalachian Dining Hall**
- 🏠 **Hinman Dining Hall**
- 🌲 **CIW Dining Hall**
- ✡️ **Kosher Korner**

## 🔧 Configuration

### Email Service
Configure your email service in `emailService.js` for:
- User registration verification
- Daily menu email subscriptions

### Menu Scraping
The app automatically scrapes menus from:
- `https://binghamton.sodexomyway.com/en-us/locations/`

## 📄 License

This project is open source and available under the [MIT License](LICENSE).

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📞 Support

If you have any questions or need help with deployment, please open an issue.

## 🎯 Roadmap

- [ ] Mobile app
- [ ] Push notifications
- [ ] Menu favorites
- [ ] Nutritional information
- [ ] Social features

---

**Made with ❤️ for Binghamton University students**