# Uploads Directory

This directory stores uploaded tennis videos. Video files are automatically saved here when users upload them through the application.

## Important Notes

- This directory is automatically created when needed
- Videos are stored with unique filenames to prevent conflicts
- In production, consider using a cloud storage service like AWS S3 or Google Cloud Storage
- The directory should have proper write permissions
- For security, ensure this directory is not directly accessible via web browser

## File Structure

Videos are saved with the following pattern:
- Original filename is preserved in the database
- Actual files are stored with UUID-based names
- File metadata (size, type, upload date) is stored in the database
