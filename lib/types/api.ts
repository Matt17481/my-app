export type DocumentDTO = {
 document_id: string;
 filename: string;
 num_pages: number;
 status: "uploaded" | "processing" | "done" | "error";
 created_at?: string;
};
export type UploadResponse = DocumentDTO;
export type ExtractRequest = {
 document_id: string;
 page_index: number;
 scale: number;
 rect: { x: number; y: number; w: number; h: number };
 mode: "auto" | "pdf_text" | "ocr";
};
export type ExtractResponse = {
 text: string;
 confidence?: number;
 used: "pdf_text" | "ocr";
};