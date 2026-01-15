# File Sharing & Preview Tool

A modern Next.js application for uploading and sharing visual files with instant previews.

## Features

- **Multiple File Types Support**
  - Images (JPG, JPEG, PNG, GIF, WebP, SVG, BMP, ICO)
  - PDF documents
  - HTML files
  - ZIP archives containing static websites

- **Instant Previews**
  - Images display directly in the browser
  - PDFs with embedded viewer
  - HTML files rendered inline
  - ZIP files extracted and hosted as live websites

- **Easy Sharing**
  - Generate unique preview links
  - One-click link copying
  - No account required

- **Modern UI**
  - Drag and drop file upload
  - Upload progress indicator
  - Responsive design
  - Dark mode support

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## Usage

1. **Upload a File**
   - Drag and drop a file onto the upload zone
   - Or click to browse and select a file
   - Supported formats: images, PDFs, HTML, and ZIP (max 50MB)

2. **View Preview**
   - After upload, you'll be redirected to a preview page
   - Images and PDFs are displayed directly
   - HTML files render in an iframe
   - ZIP files are extracted and served as static sites

3. **Share**
   - Click the "Share Link" button to copy the preview URL
   - Share the link with others
   - Recipients can view the preview without downloading

## Project Structure

```
├── app/
│   ├── api/
│   │   ├── upload/              # File upload endpoint
│   │   ├── preview/[id]/        # File preview endpoint
│   │   └── site/[id]/[[...path]] # Static site serving
│   ├── preview/[id]/            # Preview page component
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx                 # Main upload page
├── lib/
│   └── fileStorage.ts           # File storage management
├── uploads/                     # Uploaded files directory
└── extracted/                   # Extracted ZIP files directory
```

## API Routes

### POST /api/upload
Upload a new file.

**Request:** multipart/form-data with `file` field

**Response:**
```json
{
  "success": true,
  "file": {
    "id": "uuid",
    "name": "filename.ext",
    "type": "image|pdf|html|zip",
    "size": 12345,
    "uploadDate": "2024-01-15T..."
  },
  "previewUrl": "/preview/uuid",
  "shareUrl": "http://localhost:3000/preview/uuid"
}
```

### GET /api/preview/[id]
Get file metadata or content.

### GET /api/site/[id]/[[...path]]
Serve extracted static site files.

## File Storage

Files are stored locally in:
- `/uploads` - Original uploaded files
- `/extracted/{id}` - Extracted ZIP contents

Metadata is persisted in `/uploads/metadata.json`.

For production use, integrate with cloud storage services like:
- AWS S3
- Google Cloud Storage
- Azure Blob Storage
- Cloudflare R2

## Deployment

The easiest way to deploy is using the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme).

Note: For production deployment, you'll need to:
1. Set up persistent storage for uploaded files
2. Configure a proper cloud storage provider
3. Implement authentication if needed
4. Set up file cleanup policies

## Learn More

- [Next.js Documentation](https://nextjs.org) - Learn about Next.js features and API.
- [Next.js GitHub Repository](https://github.com/vercel/next.js) - Contribute and provide feedback.
