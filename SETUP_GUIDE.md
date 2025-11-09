# TaxCatch Setup Guide

## Quick Start Checklist

- [ ] Install dependencies
- [ ] Set up Supabase project
- [ ] Run database migrations
- [ ] Configure environment variables
- [ ] Add PWA icons
- [ ] Get Claude API key
- [ ] Run development server
- [ ] Test core features

## Detailed Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Supabase Setup

#### A. Create Project
1. Go to [supabase.com](https://supabase.com)
2. Click "New Project"
3. Choose organization and region (select one closest to Quebec)
4. Set database password (save this!)
5. Wait for project to initialize

#### B. Run Migrations
1. In Supabase dashboard, go to SQL Editor
2. Click "New Query"
3. Copy entire contents of `supabase/migrations/001_initial_schema.sql`
4. Paste and click "Run"
5. Verify tables created in Table Editor

#### C. Configure Storage
1. Go to Storage in Supabase dashboard
2. Verify `tax-documents` bucket was created
3. Check bucket is set to private (not public)

#### D. Get API Keys
1. Go to Project Settings → API
2. Copy:
   - Project URL
   - `anon` `public` key
   - `service_role` key (keep secret!)

### 3. Environment Variables

Create `.env.local` in project root:

```env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key-here

# Claude AI (Anthropic)
ANTHROPIC_API_KEY=sk-ant-your-api-key-here

# App Configuration
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 4. Get Claude API Key

1. Go to [console.anthropic.com](https://console.anthropic.com)
2. Sign up or log in
3. Go to API Keys
4. Create new key
5. Copy to `.env.local`

**Note**: Claude API is pay-as-you-go. Each document categorization costs ~$0.01-0.02.

### 5. PWA Icons

See `public/ICONS_README.md` for details.

Quick option:
1. Create a 512x512 square icon
2. Save as `public/icon-512.png`
3. Resize to 192x192 and save as `public/icon-192.png`

### 6. Run Development Server

```bash
npm run dev
```

Open http://localhost:3000

### 7. Test Features

#### A. Authentication
1. Go to `/register`
2. Create test account
3. Check email for confirmation (if enabled)
4. Login at `/login`

#### B. Camera Capture
1. Allow camera permissions
2. Navigate to `/capture`
3. Take photo of a receipt
4. Verify OCR extraction works

#### C. AI Categorization
1. After capture, review page should open
2. Wait for AI to categorize
3. Verify fields are filled correctly
4. Save document

#### D. Document List
1. Go to `/documents`
2. Verify document appears
3. Check stats are calculated
4. Test year filters

#### E. Export
1. Add multiple documents
2. Go to `/export`
3. Download ZIP
4. Verify CSV and images included

#### F. Offline Mode
1. Open DevTools → Network
2. Enable "Offline"
3. Try to capture document
4. Verify offline queue message
5. Re-enable network
6. Check auto-sync works

#### G. PWA Install
1. Open on mobile device or
2. Chrome desktop: Settings → Install App
3. Verify icon on home screen
4. Test app works standalone

## Troubleshooting

### Camera Not Working
- Check browser permissions
- Ensure HTTPS (required for camera on non-localhost)
- Try different browser

### OCR Not Extracting Text
- Ensure good lighting
- Hold camera steady
- Text should be clear and in focus
- Tesseract works best with printed text

### AI Categorization Failing
- Check Claude API key is valid
- Verify API key has credits
- Check browser console for errors
- Ensure OCR extracted some text

### Images Not Uploading to Supabase
- Check Storage policies in SQL migration
- Verify bucket name is `tax-documents`
- Check file size limits
- Ensure user is authenticated

### Build Errors
```bash
# Clear cache and reinstall
rm -rf node_modules .next
npm install
npm run build
```

### Database Errors
- Re-run migration SQL
- Check RLS policies are enabled
- Verify user authentication

## Production Deployment

### Vercel
1. Push code to GitHub
2. Import in Vercel
3. Add environment variables
4. Deploy
5. Update `NEXT_PUBLIC_APP_URL` to production URL
6. Re-deploy

### Custom Domain (Optional)
1. Add domain in Vercel
2. Update DNS records
3. Update Supabase redirect URLs in Authentication settings
4. Update `NEXT_PUBLIC_APP_URL`

## Security Checklist

- [ ] Never commit `.env.local` to git
- [ ] Use strong database password
- [ ] Keep service role key secret
- [ ] Enable email confirmation in Supabase (production)
- [ ] Set up rate limiting (production)
- [ ] Review RLS policies
- [ ] Use HTTPS in production

## Cost Estimates

### Supabase (Free Tier)
- 500 MB database
- 1 GB file storage
- 50,000 monthly active users
- Upgrade: $25/month for Pro

### Claude API
- ~$0.01-0.02 per document
- For 1000 documents: ~$10-20
- Pay as you go, no monthly fee

### Vercel (Hobby - Free)
- Perfect for personal use
- 100 GB bandwidth
- Upgrade: $20/month for Pro

## Next Steps

After setup:
1. Customize branding and colors
2. Add more expense categories if needed
3. Set up email notifications (optional)
4. Create backup strategy
5. Share with accountant
6. Start catching up on those taxes!

## Getting Help

- Check GitHub issues
- Review Supabase docs: https://supabase.com/docs
- Next.js docs: https://nextjs.org/docs
- Claude API docs: https://docs.anthropic.com

---

Good luck with your tax organization! 🎯
