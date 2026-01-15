import { NextRequest, NextResponse } from 'next/server';
import { storeFile, getFileTypeFromExtension } from '@/lib/fileStorage';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json(
        { error: 'No file provided' },
        { status: 400 }
      );
    }

    // Validate file type
    const allowedExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg', '.bmp', '.ico', '.pdf', '.html', '.htm', '.zip'];
    const fileExtension = '.' + file.name.split('.').pop()?.toLowerCase();

    if (!allowedExtensions.includes(fileExtension)) {
      return NextResponse.json(
        { error: 'Unsupported file type. Allowed types: images, PDFs, HTML, and ZIP files.' },
        { status: 400 }
      );
    }

    // Validate file size (max 50MB)
    const maxSize = 50 * 1024 * 1024; // 50MB
    if (file.size > maxSize) {
      return NextResponse.json(
        { error: 'File size exceeds 50MB limit' },
        { status: 400 }
      );
    }

    // Convert file to buffer
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Store file
    const metadata = await storeFile(buffer, file.name, file.type || getFileTypeFromExtension(file.name));

    return NextResponse.json({
      success: true,
      file: {
        id: metadata.id,
        name: metadata.originalName,
        type: metadata.type,
        size: metadata.size,
        uploadDate: metadata.uploadDate,
      },
      previewUrl: `/preview/${metadata.id}`,
      shareUrl: `${new URL(request.url).origin}/preview/${metadata.id}`,
    });
  } catch (error) {
    console.error('Upload error:', error);
    return NextResponse.json(
      { error: 'Failed to upload file' },
      { status: 500 }
    );
  }
}

export async function GET() {
  try {
    const { getAllFiles } = await import('@/lib/fileStorage');
    const files = await getAllFiles();
    return NextResponse.json({ files });
  } catch (error) {
    console.error('Get files error:', error);
    return NextResponse.json(
      { error: 'Failed to retrieve files' },
      { status: 500 }
    );
  }
}
