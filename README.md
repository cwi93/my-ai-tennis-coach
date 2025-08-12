# AI Tennis Coach

An intelligent web application that provides AI-powered analysis of tennis gameplay videos to help players improve their skills, technique, and overall performance.

## Features

- **User Authentication**: Secure registration and login system
- **Video Upload**: Upload tennis gameplay videos with customizable date/time and automatic thumbnail generation
- **Tennis Technique Tagging**: Tag videos with specific techniques (forehand, backhand, serve, volley, lob, dropshot, smash, footwork)
- **AI Analysis**: Advanced AI-powered analysis focused on selected tennis techniques
- **Progress Tracking**: Timeline view of videos with technique-specific improvement suggestions
- **Automatic Thumbnails**: Server-side thumbnail generation during upload (requires FFmpeg)
- **Detailed Feedback**: Comprehensive analysis including:
  - Overall skill rating (1-10)
  - Stance and positioning score
  - Technique assessment
  - Strengths identification
  - Areas for improvement
  - Personalized suggestions based on selected techniques

## Technology Stack

- **Frontend**: Next.js 14, React, TypeScript, Tailwind CSS
- **Backend**: Next.js API routes, Prisma ORM
- **Database**: SQLite (development) / PostgreSQL (production)
- **Authentication**: NextAuth.js with credentials provider
- **AI Integration**: OpenAI GPT-4 Vision (configurable)
- **File Upload**: Multer for video handling
- **UI Components**: Lucide React icons, Headless UI

## Getting Started

### Prerequisites

- Node.js 18+ and npm
- Git
- FFmpeg (for automatic thumbnail generation) - See [FFMPEG_SETUP.md](./FFMPEG_SETUP.md) for installation instructions

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd ai-tennis-coach
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env
   ```
   
   Update the `.env` file with your configuration:
   ```env
   DATABASE_URL="file:./dev.db"
   NEXTAUTH_SECRET="your-secret-key-here"
   NEXTAUTH_URL="http://localhost:3000"
   OPENAI_API_KEY="your-openai-api-key-here"
   MAX_FILE_SIZE=50000000
   UPLOAD_DIR="./uploads"
   ```

4. **Set up the database**
   ```bash
   npx prisma generate
   npx prisma db push
   ```

5. **Run the development server**
   ```bash
   npm run dev
   ```

6. **Open your browser**
   Navigate to [http://localhost:3000](http://localhost:3000)

## Usage

1. **Create an Account**: Sign up with your email and password
2. **Upload Videos**: Upload tennis gameplay videos (MP4, MOV, AVI up to 50MB)
3. **Get Analysis**: Click "Analyze Video" to receive AI-powered feedback
4. **Track Progress**: View your timeline of videos and improvements over time
5. **Apply Suggestions**: Use the AI recommendations to improve your game

## API Endpoints

- `POST /api/auth/register` - User registration
- `POST /api/auth/[...nextauth]` - Authentication
- `POST /api/videos/upload` - Video upload
- `POST /api/videos/analyze` - AI video analysis
- `GET /api/videos` - Get user's videos

## Database Schema

The application uses Prisma with the following main models:
- **User**: User accounts and profiles
- **Video**: Uploaded video metadata
- **Analysis**: AI analysis results
- **Account/Session**: NextAuth.js session management

## Development

### Project Structure
```
src/
├── app/                 # Next.js App Router pages
├── components/          # React components
├── lib/                 # Utility functions and configurations
├── types/               # TypeScript type definitions
└── api/                 # API routes
```

### Running Tests
```bash
npm run test
```

### Building for Production
```bash
npm run build
npm start
```

## Deployment

### Environment Variables for Production
```env
DATABASE_URL="postgresql://user:password@host:port/database"
NEXTAUTH_SECRET="your-production-secret"
NEXTAUTH_URL="https://your-domain.com"
OPENAI_API_KEY="your-openai-api-key"
```

### Database Migration
```bash
npx prisma migrate deploy
```

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Support

For support, please open an issue in the GitHub repository or contact the development team.

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
