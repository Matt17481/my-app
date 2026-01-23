"use client";

import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useParams } from "next/navigation"; 
import { DndProvider } from "react-dnd"; 
import { HTML5Backend } from "react-dnd-html5-backend"; 

// 1. IMPORTAÇÃO DO DYNAMIC DO NEXT.JS
import dynamic from "next/dynamic";

import { getDocumentByIdMock, extractFieldFromPdf, ExtractResponse } from "@/lib/api/documents";

// 2. IMPORTAÇÃO APENAS DO TIPO (BoundingBox)
// O componente em si será importado dinamicamente abaixo.
// (Verifique se sua pasta é 'viewer' ou 'Viewer')
import type { BoundingBox } from "@/components/Viewer/PageViewer"; 

// 3. CRIAÇÃO DO COMPONENTE DINÂMICO (SEM SSR)
// Isso impede que o servidor tente renderizar o Canvas/PDF, evitando o erro DOMMatrix
const PageViewer = dynamic(() => import("@/components/Viewer/PageViewer"), {
  ssr: false,
  loading: () => (
    <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", background: "#f0f0f0", color: "#666" }}>
      Carregando PDF...
    </div>
  ),
});

interface EnhancedBox extends BoundingBox {
  extractedData?: ExtractResponse;
  isLoading?: boolean;
}

export default function DocumentDetailsPage() {
  const params = useParams();
  const documentId = params.id as string;
  
  const [mode, setMode] = useState<"pan" | "draw">("pan");
  const [boxes, setBoxes] = useState<EnhancedBox[]>([]); 
  

  // Busca dados do documento (Mock)
  const { data: document, isLoading } = useQuery({
    queryKey: ["document", documentId],
    queryFn: () => getDocumentByIdMock(documentId),
  });

  const extractMutation = useMutation({
    mutationFn: ({ fileUrl, pageNumber, rect }: any) => extractFieldFromPdf(fileUrl, pageNumber, rect)
  });

  // (Template saving removed as requested)

  // Download handler: baixa o arquivo original do documento
  const handleDownload = async () => {
    try {
      const url = document?.fileUrl;
      if (!url) return alert('Arquivo não disponível para download.');
      const res = await fetch(url);
      if (!res.ok) return alert('Falha ao baixar o arquivo.');
      const arrayBuffer = await res.arrayBuffer();

      // usa pdf-lib para abrir o PDF e desenhar retângulos nas páginas correspondentes
      // @ts-ignore - runtime import; ensure `pdf-lib` is installed (npm install)
      const { PDFDocument, rgb } = await import('pdf-lib');
      const pdfDoc = await PDFDocument.load(arrayBuffer);
      const pages = pdfDoc.getPages();

      for (let i = 0; i < pages.length; i++) {
        const p = pages[i];
        const { width, height } = p.getSize();
        const pageBoxes = boxes.filter(b => (b.page || 1) === i + 1);
        for (const b of pageBoxes) {
          const x = b.x || 0;
          const yTop = b.y || 0;
          const w = b.width || 0;
          const h = b.height || 0;
          // converter Y (top-left) -> PDF (bottom-left)
          const y = height - (yTop + h);
          p.drawRectangle({ x, y, width: w, height: h, color: rgb(1, 0, 0), borderColor: rgb(1, 0, 0), borderWidth: 1.5, opacity: 0.18 });
        }
      }

      const pdfBytes = await pdfDoc.save();
      // @ts-ignore - pdfBytes is a Uint8Array compatible with Blob constructor at runtime
      const blob = new Blob([pdfBytes], { type: 'application/pdf' });
      const a = window.document.createElement('a');
      const href = URL.createObjectURL(blob);
      a.href = href;
      a.download = (document?.filename || 'document.pdf').replace(/\.pdf$/i, '') + '-annotated.pdf';
      window.document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(href);
    } catch (err) {
      console.error('annotated download error', err);
      alert('Erro ao efetuar download anotado.');
    }
  };

  const handleAddBox = async (newBox: BoundingBox) => {
    const boxId = Math.random().toString();
    const boxWithLoading: EnhancedBox = { ...newBox, id: boxId, isLoading: true };
    setBoxes((prev) => [...prev, boxWithLoading]);
    setMode("pan");

    try {
      const result = await extractMutation.mutateAsync({ fileUrl: document?.fileUrl || "/teste.pdf", pageNumber: newBox.page || 1, rect: newBox });
      setBoxes((prev) => prev.map(b => b.id === boxId ? { ...b, extractedData: result, isLoading: false } : b));
    } catch (error) { 
      console.error(error); 
    }
  };
  
  const removeBox = (id: string) => setBoxes(boxes.filter(b => b.id !== id));

  if (isLoading || !document) return <div>Carregando...</div>;

  return (
    <DndProvider backend={HTML5Backend}>
      <main style={{ height: "100vh", display: "flex", flexDirection: "column", fontFamily: "sans-serif" }}>
        
        {/* HEADER */}
        <div style={{ padding: "10px", borderBottom: "1px solid #ccc", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: 'wrap', gap: 8 }}>
           <h1 style={{fontSize: "1.2rem", margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', minWidth: 0}}>{document.filename}</h1>
           <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
           <button 
             onClick={handleDownload}
             style={{ padding: "8px 16px", background: "#0070f3", color: "white", border: "none", borderRadius: "4px", cursor: "pointer", whiteSpace: 'nowrap', transform: 'translateX(-8px)' }}
           >
             Download
           </button>
           </div>
        </div>

        <div className="doc-body" style={{ display: "flex", flex: 1, overflow: "hidden" }}>
          
          {/* LADO ESQUERDO: VIEWER */}
          <div className="viewer-column" style={{ flex: 1, display: "flex", flexDirection: "column" }}>
            <div style={{ padding: "10px", display: "flex", gap: "10px", background: "#f5f5f5" }}>
              <button onClick={() => setMode("pan")} style={{ background: mode==="pan"?"#333":"#ddd", color: mode==="pan"?"#fff":"#000", padding: "6px 12px", border: "none", borderRadius: "4px", cursor: "pointer" }}>✋ Mover</button>
              <button onClick={() => setMode("draw")} style={{ background: mode==="draw"?"#d32f2f":"#ddd", color: mode==="draw"?"#fff":"#000", padding: "6px 12px", border: "none", borderRadius: "4px", cursor: "pointer" }}>✏️ Desenhar</button>
              <div style={{ marginLeft: "auto" }} />
            </div>

            {/* VIEWER DINÂMICO */}
            <PageViewer 
              // Usa o fileUrl do documento
              fileUrl={document.fileUrl || null} 
              rectangles={boxes} 
              onAddRectangle={handleAddBox} 
              mode={mode} 
            />
          </div>

          {/* LADO DIREITO: SIDEBAR */}
          <div className="sidebar-right" style={{ width: "300px", borderLeft: "1px solid #ccc", background: "white", padding: "10px", overflowY: "auto" }}>
            <h3>Campos Extraídos</h3>
            <ul style={{ listStyle: "none", padding: 0 }}>
              {boxes.map((box, i) => (
                <li key={box.id} style={{ border: "1px solid #eee", padding: "10px", marginBottom: "8px", borderRadius: "4px" }}>
                   <div style={{display: "flex", justifyContent: "space-between"}}>
                     <strong>Campo {i+1}</strong>
                     <button onClick={() => removeBox(box.id)} style={{color: "red", border: "none", background: "none", cursor: "pointer"}}>✖</button>
                   </div>
                   <div style={{ marginTop: "5px", color: "#555" }}>
                     {box.isLoading ? "Lendo..." : (box.extractedData?.text || "Sem texto")}
                   </div>
                </li>
              ))}
            </ul>
          </div>

        </div>
      </main>
    </DndProvider>
  );
}