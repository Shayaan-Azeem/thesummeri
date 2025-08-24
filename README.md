# Image Text Overlay App

A React app for uploading images and adding styled text overlays with customizable settings.

## Features

- 📸 **Image Upload**: Upload any image file
- 📝 **Text Overlay**: Add and edit text with Times New Roman Std Condensed Italic font
- 📐 **Aspect Ratios**: Choose between 1:1, 9:16, and 16:9 aspect ratios
- 🎨 **Text Styling**:
  - Color picker for text color
  - All caps toggle
  - Drop shadow toggle
  - Adjustable text size
- 💾 **Export**: Download your creation as PNG

## Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Add your Times New Roman font:**
   - Place your `times-new-roman-std-condensed-italic.otf` file in: `src/assets/fonts/`
   - Update the CSS font reference in `src/App.css` (add the @font-face rule)

3. **Start the development server:**
   ```bash
   npm start
   ```

## Font Setup

To use your Times New Roman Std Condensed Italic font:

1. Copy your OTF file to: `src/assets/fonts/times-new-roman-std-condensed-italic.otf`

2. Add this CSS rule to the top of `src/App.css`:
   ```css
   @font-face {
     font-family: 'TimesNewRomanStdCondensedItalic';
     src: url('./assets/fonts/times-new-roman-std-condensed-italic.otf') format('opentype');
     font-style: italic;
     font-weight: normal;
   }
   ```

## Usage

1. Click "Click to Upload" to select an image
2. Edit the text in the text area
3. Choose your preferred aspect ratio
4. Adjust text settings (color, size, caps, shadow)
5. Click "Download" to save your creation

The app uses a fallback to Times New Roman until you add your custom font file.

---

## Development

This project was bootstrapped with [Create React App](https://github.com/facebook/create-react-app).

### Available Scripts

- `npm start` - Runs the app in development mode
- `npm test` - Launches the test runner
- `npm run build` - Builds the app for production
