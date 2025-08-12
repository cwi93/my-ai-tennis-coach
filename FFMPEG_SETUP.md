# FFmpeg Installation Instructions

This application uses FFmpeg for automatic thumbnail generation during video uploads.

## macOS Installation

### Using Homebrew (Recommended)
```bash
# Install Homebrew if not already installed
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"

# Install FFmpeg
brew install ffmpeg
```

### Using MacPorts
```bash
sudo port install ffmpeg
```

## Ubuntu/Debian Installation
```bash
sudo apt update
sudo apt install ffmpeg
```

## Windows Installation
1. Download FFmpeg from https://ffmpeg.org/download.html
2. Extract to a folder (e.g., C:\ffmpeg)
3. Add C:\ffmpeg\bin to your PATH environment variable

## Verification
After installation, verify FFmpeg is working:
```bash
ffmpeg -version
```

## Fallback Behavior
If FFmpeg is not installed, the application will:
- Continue to work normally for video uploads
- Use client-side thumbnail generation in the dashboard
- Display a placeholder for thumbnails during upload

## Development Note
For developers, thumbnails can also be generated manually using the thumbnail generator in the dashboard.
