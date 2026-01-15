import { promises as fs } from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import AdmZip from 'adm-zip';

export interface FileMetadata {
  id: string;
  originalName: string;
  mimeType: string;
  size: number;
  uploadDate: string;
  filePath: string;
  type: 'image' | 'pdf' | 'html' | 'zip';
}

const UPLOAD_DIR = path.join(process.cwd(), 'uploads');
const EXTRACTED_DIR = path.join(process.cwd(), 'extracted');
const METADATA_FILE = path.join(process.cwd(), 'uploads', 'metadata.json');

// Ensure directories exist
async function ensureDirectories() {
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  await fs.mkdir(EXTRACTED_DIR, { recursive: true });
}

// Load metadata from file
async function loadMetadata(): Promise<Map<string, FileMetadata>> {
  try {
    const data = await fs.readFile(METADATA_FILE, 'utf-8');
    const records = JSON.parse(data);
    return new Map(Object.entries(records));
  } catch {
    return new Map();
  }
}

// Save metadata to file
async function saveMetadata(metadata: Map<string, FileMetadata>): Promise<void> {
  const records = Object.fromEntries(metadata);
  await fs.writeFile(METADATA_FILE, JSON.stringify(records, null, 2));
}

// Get file type from MIME type
export function getFileType(mimeType: string): FileMetadata['type'] {
  if (mimeType.startsWith('image/')) return 'image';
  if (mimeType === 'application/pdf') return 'pdf';
  if (mimeType === 'text/html' || mimeType === 'application/xhtml+xml') return 'html';
  if (mimeType === 'application/zip' || mimeType === 'application/x-zip-compressed') return 'zip';
  throw new Error('Unsupported file type');
}

// Get file type from extension
export function getFileTypeFromExtension(filename: string): FileMetadata['type'] {
  const ext = path.extname(filename).toLowerCase();
  const imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg', '.bmp', '.ico'];
  if (imageExtensions.includes(ext)) return 'image';
  if (ext === '.pdf') return 'pdf';
  if (ext === '.html' || ext === '.htm') return 'html';
  if (ext === '.zip') return 'zip';
  throw new Error('Unsupported file type');
}

// Store a file and return metadata
export async function storeFile(
  fileBuffer: Buffer,
  originalName: string,
  mimeType: string
): Promise<FileMetadata> {
  await ensureDirectories();

  const id = uuidv4();
  const fileExtension = path.extname(originalName);
  const fileName = `${id}${fileExtension}`;
  const filePath = path.join(UPLOAD_DIR, fileName);

  await fs.writeFile(filePath, fileBuffer);

  const type = getFileType(mimeType);

  // Handle zip extraction
  let extractedPath = undefined;
  if (type === 'zip') {
    extractedPath = await extractZipFile(filePath, id);
  }

  const metadata: FileMetadata = {
    id,
    originalName,
    mimeType,
    size: fileBuffer.length,
    uploadDate: new Date().toISOString(),
    filePath,
    type,
  };

  // Save metadata
  const allMetadata = await loadMetadata();
  allMetadata.set(id, metadata);
  await saveMetadata(allMetadata);

  return metadata;
}

// Extract zip file to extracted directory
async function extractZipFile(zipPath: string, id: string): Promise<string> {
  const extractPath = path.join(EXTRACTED_DIR, id);
  await fs.mkdir(extractPath, { recursive: true });

  const zip = new AdmZip(zipPath);
  zip.extractAllTo(extractPath, true);

  return extractPath;
}

// Get file metadata by ID
export async function getFileMetadata(id: string): Promise<FileMetadata | null> {
  const allMetadata = await loadMetadata();
  return allMetadata.get(id) || null;
}

// Get all files
export async function getAllFiles(): Promise<FileMetadata[]> {
  const allMetadata = await loadMetadata();
  return Array.from(allMetadata.values()).sort(
    (a, b) => new Date(b.uploadDate).getTime() - new Date(a.uploadDate).getTime()
  );
}

// Delete file by ID
export async function deleteFile(id: string): Promise<boolean> {
  const allMetadata = await loadMetadata();
  const metadata = allMetadata.get(id);

  if (!metadata) return false;

  try {
    // Delete the file
    await fs.unlink(metadata.filePath);

    // Delete extracted directory if it exists
    if (metadata.type === 'zip') {
      const extractedPath = path.join(EXTRACTED_DIR, id);
      try {
        await fs.rm(extractedPath, { recursive: true, force: true });
      } catch {
        // Ignore errors when deleting extracted directory
      }
    }

    // Remove from metadata
    allMetadata.delete(id);
    await saveMetadata(allMetadata);

    return true;
  } catch {
    return false;
  }
}

// Check if extracted site exists
export async function getExtractedSitePath(id: string): Promise<string | null> {
  const metadata = await getFileMetadata(id);
  if (!metadata || metadata.type !== 'zip') return null;

  const extractedPath = path.join(EXTRACTED_DIR, id);
  try {
    await fs.access(extractedPath);
    return extractedPath;
  } catch {
    return null;
  }
}
