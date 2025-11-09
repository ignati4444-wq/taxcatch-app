# PWA Icons Required

Please generate the following icon files for the PWA to work properly:

## Required Files
- `icon-192.png` - 192x192 pixels
- `icon-512.png` - 512x512 pixels
- `screenshot-mobile.png` - 390x844 pixels (optional, for app store)

## How to Generate

### Option 1: Online Tool
Use [PWA Image Generator](https://www.pwabuilder.com/imageGenerator)
1. Upload a square logo (512x512 recommended)
2. Download the generated icons
3. Place them in this folder

### Option 2: Manual Creation
1. Create a 512x512 square icon with your logo
2. Export as PNG with transparent background (optional)
3. Resize to create 192x192 version
4. Name files as `icon-192.png` and `icon-512.png`

## Design Guidelines
- Use the TaxCatch theme colors (dark background recommended)
- Include recognizable iconography (receipts, documents, money symbols)
- Ensure good contrast for both light and dark mode devices
- Square shape (will be automatically masked on some devices)

## Placeholder
A placeholder SVG has been created as `icon-placeholder.svg` for reference.

## After Adding Icons
1. Update the icons in the project
2. Test the PWA install prompt
3. Verify icons appear correctly on home screen
