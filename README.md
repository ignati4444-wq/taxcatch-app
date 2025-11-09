# TaxCatch - Tax Document Organizer PWA

A Progressive Web App designed for self-employed individuals in Quebec to organize tax documents for years 2021-2024.

## Features

### Core Functionality
- 📷 **Camera Capture** - Live camera preview with instant document capture
- 🤖 **AI Categorization** - Automatic document categorization using Claude AI
- 📝 **OCR Processing** - Text extraction using Tesseract.js (French + English)
- 💾 **Offline Support** - Queue documents offline, auto-sync when online
- 📊 **Export Tools** - ZIP export with CSV summaries for accountants
- 📱 **PWA Features** - Install on home screen, works offline, native feel

### ADHD-Friendly Design
- ✨ **Minimal Clicks** - Streamlined workflows with minimal steps
- 🎮 **Gamification** - Progress bars and visual feedback
- 📳 **Haptic Feedback** - Vibration feedback for all interactions
- 🎯 **Visual Cues** - Color-coded categories and status indicators
- 🌙 **Dark Mode** - Default dark theme to reduce eye strain

## Tech Stack

- **Frontend**: Next.js 14 (App Router), TypeScript, Tailwind CSS
- **UI Components**: shadcn/ui with Radix UI
- **Database**: Supabase (PostgreSQL with Row Level Security)
- **Authentication**: Supabase Auth
- **Storage**: Supabase Storage for document images
- **AI**: Claude 3.5 Sonnet via Anthropic API
- **OCR**: Tesseract.js
- **PWA**: Service Worker with offline support
- **Deployment**: Vercel-ready

## Setup Instructions

### 1. Clone and Install

```bash
git clone <your-repo-url>
cd taxcatch-app
npm install
```

### 2. Set Up Supabase

1. Create a new project at [supabase.com](https://supabase.com)
2. Run the migration in the Supabase SQL editor:
   - Copy contents from `supabase/migrations/001_initial_schema.sql`
   - Execute in your Supabase project
3. Get your API keys from Project Settings → API

### 3. Configure Environment Variables

Create a `.env.local` file:

```env
NEXT_PUBLIC_SUPABASE_URL=your-supabase-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
ANTHROPIC_API_KEY=your-claude-api-key
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 4. Add PWA Icons

Create or add these icon files to the `public` folder:
- `icon-192.png` (192x192)
- `icon-512.png` (512x512)
- `screenshot-mobile.png` (390x844 - optional)

You can use a tool like [PWA Image Generator](https://www.pwabuilder.com/imageGenerator) to create these.

### 5. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

### 6. Build for Production

```bash
npm run build
npm start
```

## Deployment

### Vercel (Recommended)

1. Push your code to GitHub
2. Import project in Vercel
3. Add environment variables
4. Deploy

The app will automatically:
- Enable HTTPS (required for PWA)
- Generate optimized builds
- Enable edge functions for API routes

## Database Schema

### tax_documents
- Complete document records with OCR text
- Categorization data (category, expense_category)
- Verification status and confidence scores

### vendors
- Auto-populated from documents
- Frequency tracking for autocomplete
- Per-user vendor lists

### tax_summaries
- Auto-calculated yearly summaries
- Category totals
- Updated via database triggers

## Usage Guide

### For End Users

1. **Register/Login** - Create account or sign in
2. **Capture Document** - Use camera to photograph receipts/invoices
3. **AI Processing** - Automatic OCR and categorization
4. **Review & Edit** - Verify AI suggestions, edit as needed
5. **Track Progress** - View all documents by year
6. **Export** - Download ZIP with images and CSV for accountant

### For Developers

The app is structured with:
- `/app/(auth)` - Authentication pages
- `/app/(dashboard)` - Protected dashboard pages
- `/app/api` - API routes for Claude and OCR
- `/components` - Reusable UI components
- `/lib` - Utilities, Supabase clients, types

## ADHD-Optimized Features Implemented

1. **Haptic Feedback** - `lib/utils.ts` - `playHaptic()` function
2. **Progress Visualization** - Documents page shows completion percentage
3. **Color Coding** - Categories have distinct colors
4. **Status Badges** - Visual indicators for verified/pending
5. **Quick Actions** - FAB button for instant capture
6. **Minimal Steps** - Capture → AI Process → Quick Review → Done
7. **Offline Queue** - No anxiety about network errors
8. **Dark Mode Default** - Reduced eye strain

## API Routes

### POST /api/claude
Analyzes OCR text and returns categorization:
```json
{
  "category": "Receipt",
  "expense_category": "Office",
  "vendor": "Bureau en Gros",
  "amount": 45.99,
  "date": "2024-11-09",
  "description": "Fournitures de bureau"
}
```

## Security

- Row Level Security (RLS) enabled on all tables
- User-specific data isolation
- Secure file storage with access policies
- Environment variables for sensitive keys
- HTTPS required for production

## Browser Support

- Chrome/Edge 90+ (recommended)
- Safari 14+
- Firefox 88+
- Mobile browsers with camera API support

## Contributing

This is a personal tax management tool. Fork and customize for your needs.

## License

MIT

## Support

For issues or questions, please open an issue in the GitHub repository.

---

Built with ❤️ for self-employed Quebecers catching up on taxes
