declare module 'multer' {
  interface MulterOptions {
    storage?: any;
    fileFilter?: (req: any, file: any, cb: any) => void;
    limits?: {
      fileSize?: number;
    };
  }
  
  function multer(options: MulterOptions): any;
  namespace multer {
    function memoryStorage(): any;
  }
  
  interface FileFilterCallback {
    (error: Error | null, acceptFile: boolean): void;
  }
}

declare module 'pdf-parse' {
  function pdfParse(buffer: Buffer): Promise<{ text: string }>;
}

declare global {
  namespace Express {
    namespace Multer {
      interface File {
        fieldname: string;
        originalname: string;
        encoding: string;
        mimetype: string;
        size: number;
        destination: string;
        filename: string;
        path: string;
        buffer: Buffer;
      }
    }
  }
}
