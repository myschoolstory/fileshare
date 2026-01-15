import { NextRequest, NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';
import { getFileMetadata, getExtractedSitePath } from '@/lib/fileStorage';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const metadata = await getFileMetadata(id);

    if (!metadata) {
      return NextResponse.json(
        { error: 'File not found' },
        { status: 404 }
      );
    }

    // Handle HTML files - serve the content directly
    if (metadata.type === 'html') {
      const content = await fs.readFile(metadata.filePath, 'utf-8');
      return new NextResponse(content, {
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
        },
      });
    }

    // Handle ZIP files - return metadata for site hosting
    if (metadata.type === 'zip') {
      const extractedPath = await getExtractedSitePath(id);
      return NextResponse.json({
        id: metadata.id,
        name: metadata.originalName,
        type: metadata.type,
        hasExtractedSite: !!extractedPath,
        uploadDate: metadata.uploadDate,
      });
    }

    // Handle images and PDFs - return file content
    const fileBuffer = await fs.readFile(metadata.filePath);
    return new NextResponse(fileBuffer, {
      headers: {
        'Content-Type': metadata.mimeType,
        'Content-Disposition': `inline; filename="${metadata.originalName}"`,
      },
    });
  } catch (error) {
    console.error('Preview error:', error);
    return NextResponse.json(
      { error: 'Failed to load preview' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { deleteFile } = await import('@/lib/fileStorage');
    const deleted = await deleteFile(id);

    if (!deleted) {
      return NextResponse.json(
        { error: 'File not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete error:', error);
    return NextResponse.json(
      { error: 'Failed to delete file' },
      { status: 500 }
    );
  }
}
