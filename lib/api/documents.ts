export type DocumentDTO = {
  document_id: string;
  filename: string;
  num_pages: number;
  status: "uploaded" | "processing" | "done" | "error";
  created_at?: string;
  fileUrl?: string; // Aqui guardaremos o link mágico
};

export type ExtractResponse = {
  text: string;
  confidence?: number;
  used: "pdf_text" | "ocr";
};

// --- BANCO DE DADOS NA MEMÓRIA ---
// Usamos uma variável global para guardar os dados enquanto a aba estiver aberta
const MOCK_STORE: DocumentDTO[] = [
  {
    document_id: "1",
    filename: "Arquivo_Teste_Fixo.pdf",
    num_pages: 1,
    status: "done",
    created_at: new Date().toISOString(),
    fileUrl: "/teste.pdf" // O arquivo que você colocou na pasta public
  }
];

// --- FUNÇÕES MOCK ---

export async function getDocumentsMock(): Promise<DocumentDTO[]> {
  // Mantém o comportamento mock original: retorna o store em memória
  return new Promise((resolve) => setTimeout(() => resolve([...MOCK_STORE]), 300));
}

export async function uploadDocumentMock(file: File): Promise<DocumentDTO> {
  return new Promise((resolve) => {
    // Cria um blob URL que só existe na sessão do navegador
    const blobUrl = URL.createObjectURL(file);
    const newDoc: DocumentDTO = {
      document_id: Math.random().toString().slice(2, 8),
      filename: file.name,
      num_pages: 1,
      status: 'done',
      created_at: new Date().toISOString(),
      fileUrl: blobUrl,
    };
    MOCK_STORE.unshift(newDoc);
    setTimeout(() => resolve(newDoc), 500);
  });
}

export async function getDocumentByIdMock(id: string): Promise<DocumentDTO> {
  return new Promise((resolve) => {
    const doc = MOCK_STORE.find((d) => d.document_id === id);
    setTimeout(() => resolve(doc || {
      document_id: id,
      filename: 'Documento_Nao_Encontrado.pdf',
      num_pages: 0,
      status: 'error',
      fileUrl: ''
    }), 300);
  });
}

export async function deleteDocumentMock(id: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const idx = MOCK_STORE.findIndex(d => d.document_id === id);
    if (idx === -1) return reject(new Error('Not found'));
    MOCK_STORE.splice(idx, 1);
    setTimeout(() => resolve(), 200);
  });
}

// Funções auxiliares mantidas para compatibilidade
export function getPageImageUrl(documentId: string, pageIndex: number, scale = 2.0) {
  
  // Se for o documento de exemplo fixo (ID 1), mostra uma fatura
  if (documentId === "1") {
    return "https://templates.invoicehome.com/invoice-template-us-classic-white-750px.png";
  }

  // Se for o Exemplo de Ponto (ID 99), mostra um cartão de ponto
  if (documentId === "99") {
    return "https://img.freepik.com/vetores-gratis/modelo-de-quadro-de-horarios-minimalista_23-2148292854.jpg";
  }

  // Para uploads novos ou desconhecidos, retorna um ícone genérico de PDF/Documento
  return "https://cdn-icons-png.flaticon.com/512/337/337946.png";
}
export async function extractFieldMock(p: any): Promise<ExtractResponse> { return {text:"Texto Simulado", used:"ocr"}; }
export async function createTemplateMock(p: any) { return {}; }

export async function extractFieldFromPdf(fileUrl: string, pageNumber: number, rect: { x: number; y: number; width: number; height: number }): Promise<ExtractResponse> {
  try {
    const pdfjsLib = await import('pdfjs-dist/legacy/build/pdf');
    // garante worker local
    if (typeof window !== 'undefined') pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.js';

    const loadingTask = pdfjsLib.getDocument(fileUrl);
    const pdf = await loadingTask.promise;
    const page = await pdf.getPage(pageNumber);
    const viewport = page.getViewport({ scale: 1 });
    const pageHeight = viewport.height;
    const textContent = await page.getTextContent();
    const items: any[] = textContent.items as any[];

    const matched: string[] = [];
    for (const item of items) {
      const tr = item.transform || item.matrix || [];
      const x = tr[4] || 0;
      const y = tr[5] || 0;
      // converte Y de origem bottom-left para top-left (coordenadas do viewer)
      const top = pageHeight - y;
      if (x >= rect.x && x <= rect.x + rect.width && top >= rect.y && top <= rect.y + rect.height) {
        // Prefer explicit text if available; ignore non-string results to avoid '[object Object]'
        const piece = (item && typeof item.str === 'string') ? item.str : (typeof item === 'string' ? item : '');
        if (typeof piece === 'string' && piece.trim()) matched.push(piece.trim());
      }
    }

    const text = matched.join(' ').trim();
    return { text: text || '', used: 'pdf_text' };
  } catch (err) {
    console.error('extractFieldFromPdf error', err);
    return { text: 'Texto Simulado', used: 'ocr' };
  }
}