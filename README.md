# Special Wishes

A modern, interactive greeting card platform built with React, TypeScript, and Supabase.

![Special Wishes Logo](public/heart.png)

## ✨ Features

- 🎨 **Beautiful 3D Animations** - Interactive envelope opening with stunning effects
- 📸 **Image Slideshows** - Ken Burns effect with smooth transitions
- 🎵 **Background Music** - Auto-playing music with fade effects
- 💌 **Multiple Messages** - Up to 5 letter boxes for heartfelt messages
- 🔐 **Password Protection** - Optional privacy for your greetings
- 📱 **Fully Responsive** - Works perfectly on mobile, tablet, and desktop
- 🔗 **Easy Sharing** - Generate shareable links instantly
- ⏰ **Auto-Expiry** - Set expiration dates for your greetings
- 🎭 **12 Occasions** - Birthday, Valentine's, Anniversary, and more!

## 🚀 Quick Start

### Prerequisites

- Node.js 18 or higher
- npm or yarn
- Supabase account (free tier available)

### Installation

1. **Clone or extract the project:**
   ```bash
   cd special-wishes-final
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Set up environment variables:**
   
   Copy `.env.example` to `.env` and fill in your Supabase credentials:
   ```bash
   cp .env.example .env
   ```

   Edit `.env`:
   ```env
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=your-anon-key-here
   ```

4. **Set up the database:**
   
   See `DEPLOYMENT_GUIDE.md` for complete SQL setup

5. **Run the development server:**
   ```bash
   npm run dev
   ```

6. **Open in browser:**
   ```
   http://localhost:8080
   ```

## 📁 Project Structure

```
special-wishes-final/
├── src/
│   ├── components/      # Reusable UI components
│   ├── pages/          # Page components
│   ├── types/          # TypeScript type definitions
│   └── integrations/   # Supabase client setup
├── public/             # Static assets
├── backend/            # Optional Express.js backend
└── DEPLOYMENT_GUIDE.md # Complete deployment instructions
```

## 🎯 How It Works

### Creating a Greeting

1. Choose an occasion (Birthday, Valentine's, etc.)
2. Add recipient and sender names
3. Write up to 5 heartfelt messages (for letters)
4. Add a special final message (appears on card back)
5. Upload up to 5 images
6. Add background music (optional)
7. Set password protection (optional)
8. Set expiry date
9. Generate and share the link!

### Viewing Experience

1. **Envelope** - Interactive 3D envelope animation
2. **Password** - Enter password if protected
3. **Music Gate** - Enable background music
4. **Countdown** - Exciting 3-2-1 countdown
5. **Slideshow** - Beautiful image slideshow with Ken Burns effect
6. **Letters** - Animated message cards (all 5 messages)
7. **Final Card** - Rotating 3D card with final message on back

## 🌐 Deployment

### Netlify (Recommended)

```bash
npm run build
# Deploy the 'dist' folder to Netlify
```

### Vercel

```bash
npm run build
vercel --prod
```

See `DEPLOYMENT_GUIDE.md` for detailed deployment instructions for:
- Netlify
- Vercel
- GitHub Pages
- Custom servers

## 🔐 Google Authentication Setup

1. Create OAuth credentials in Google Cloud Console
2. Configure in Supabase Dashboard → Authentication → Providers
3. Enable Google provider
4. Add your Client ID and Secret

See `GOOGLE_AUTH_SETUP.md` for step-by-step instructions.

## 🐛 Troubleshooting

### Build Errors

If you encounter any build errors:

```bash
# Clean install
rm -rf node_modules package-lock.json
npm install

# Clear cache
npm run build -- --force
```

### Database Issues

Make sure you've run the SQL migration in Supabase:

```sql
ALTER TABLE greetings ADD COLUMN final_message TEXT;
```

See `database-migration.sql` for the complete schema.

## 📝 Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `VITE_SUPABASE_URL` | Your Supabase project URL | Yes |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Supabase anon/public key | Yes |
| `VITE_API_BASE` | Backend API URL | No |

## 🎨 Customization

### Add New Occasions

Edit `src/types/greeting.ts`:

```typescript
export const occasions: Occasion[] = [
  {
    id: 'your-occasion',
    name: 'Your Occasion',
    icon: '🎉',
    gradient: 'from-blue-500 to-purple-600',
    description: 'Celebrate something special'
  },
  // ... existing occasions
];
```

### Change Theme Colors

Edit `tailwind.config.ts` to customize colors, fonts, and more.

## 🔒 Security

- Never commit `.env` files
- Use environment variables for all sensitive data
- Enable Row Level Security (RLS) in Supabase
- Keep dependencies updated

## 📱 Browser Support

- ✅ Chrome 90+
- ✅ Firefox 88+
- ✅ Safari 14+
- ✅ Edge 90+
- ✅ Mobile browsers (iOS Safari, Chrome Mobile)

## 🤝 Contributing

This is a personal project by Sam. Feel free to fork and customize for your own use!

## 📄 License

All rights reserved © 2026 Sam

This website and its content are owned by Sam. Unauthorized copying or distribution is not permitted.

## 👨‍💻 About the Developer

**Hi, I'm Sam** — a student and junior developer who actively uses AI tools to build practical digital products.

I'm focused on growing alongside my trusted users by creating websites and applications that are genuinely useful in everyday life. The sites I build are independently developed and currently published on platforms like Netlify and GitHub, allowing for open access, transparency, and continuous improvement.

My long-term goal is to develop a platform with rich features and scalable facilities, along with an app that people can rely on for regular use. Each project I release is a step forward, and improvements are always in progress.

**This is just the beginning.** More features, better experiences, and new ideas are on the way — so keep watching. See you on the next site! 🚀

## 📞 Support

For issues or questions:
- Check `DEPLOYMENT_GUIDE.md`
- Review `FIX_CHANGELOG.md` for recent updates
- Check the troubleshooting section above

---

**Version:** 1.1.0 (Production Ready)  
**Last Updated:** February 1, 2026  
**Built with:** React, TypeScript, Vite, Supabase, Tailwind CSS
