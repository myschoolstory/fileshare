import { NextRequest, NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';
import { getFileMetadata } from '@/lib/fileStorage';

const EXTRACTED_DIR = path.join(process.cwd(), 'extracted');

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; path?: string[] }> }
) {
  try {
    const { id, path: requestPath } = await params;
    const metadata = await getFileMetadata(id);

    if (!metadata || metadata.type !== 'zip') {
      return NextResponse.json(
        { error: 'Site not found' },
        { status: 404 }
      );
    }

    const extractedPath = path.join(EXTRACTED_DIR, id);
    
    // Check if extracted directory exists
    try {
      await fs.access(extractedPath);
    } catch {
      return NextResponse.json(
        { error: 'Site not extracted' },
        { status: 404 }
      );
    }

    // Determine the requested file path
    const actualRequestPath = requestPath || [];
    let filePath = path.join(extractedPath, ...actualRequestPath);

    // Security check - ensure the path is within the extracted directory
    const relativePath = path.relative(extractedPath, filePath);
    if (relativePath.startsWith('..')) {
      return NextResponse.json(
        { error: 'Invalid path' },
        { status: 403 }
      );
    }

    // Check if the path is a directory, try to serve index.html
    try {
      const stats = await fs.stat(filePath);
      if (stats.isDirectory()) {
        filePath = path.join(filePath, 'index.html');
      }
    } catch {
      // File doesn't exist, try with .html extension
      if (!path.extname(filePath)) {
        filePath = filePath + '.html';
      }
    }

    // Read the file
    try {
      const fileBuffer = await fs.readFile(filePath);
      
      // Determine content type based on extension
      const ext = path.extname(filePath).toLowerCase();
      const contentTypes: Record<string, string> = {
        '.html': 'text/html; charset=utf-8',
        '.htm': 'text/html; charset=utf-8',
        '.css': 'text/css; charset=utf-8',
        '.js': 'application/javascript; charset=utf-8',
        '.json': 'application/json; charset=utf-8',
        '.png': 'image/png',
        '.jpg': 'image/jpeg',
        '.jpeg': 'image/jpeg',
        '.gif': 'image/gif',
        '.webp': 'image/webp',
        '.svg': 'image/svg+xml',
        '.ico': 'image/x-icon',
        '.woff': 'font/woff',
        '.woff2': 'font/woff2',
        '.ttf': 'font/ttf',
        '.eot': 'application/vnd.ms-fontobject',
        '.mp4': 'video/mp4',
        '.webm': 'video/webm',
        '.mp3': 'audio/mpeg',
        '.wav': 'audio/wav',
        '.pdf': 'application/pdf',
      };

      const contentType = contentTypes[ext] || 'application/octet-stream';

      return new NextResponse(fileBuffer, {
        headers: {
          'Content-Type': contentType,
          'Cache-Control': 'public, max-age=3600',
        },
      });
    } catch (error) {
      return NextResponse.json(
        { error: 'File not found' },
        { status: 404 }
      );
    }
  } catch (error) {
    console.error('Site serving error:', error);
    return NextResponse.json(
      { error: 'Failed to serve site' },
      { status: 500 }
    );
  }
}
