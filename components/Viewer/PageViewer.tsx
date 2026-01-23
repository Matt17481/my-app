"use client";

import { useState, useRef, useEffect } from "react";
import { Stage, Layer, Rect } from "react-konva"; // Removemos 'Image' e 'use-image' pois o PDF fará o fundo
import { Document, Page, pdfjs } from "react-pdf";

// --- CONFIGURAÇÃO OBRIGATÓRIA DO WORKER DO PDF ---
// Isso permite que o navegador processe o PDF sem travar
// Usa worker local servido pela pasta `public/` para evitar import dinâmico externo
if (typeof window !== 'undefined') {
  pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.js';
}
import 'react-pdf/dist/Page/AnnotationLayer.css';
import 'react-pdf/dist/Page/TextLayer.css';

export interface BoundingBox {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  page?: number;
}

interface PageViewerProps {
  fileUrl: string | File | null; // aceita URL, File ou null
  rectangles: BoundingBox[];
  onAddRectangle: (rect: BoundingBox) => void;
  mode: "pan" | "draw";
}

export default function PageViewer({ 
  fileUrl, 
  rectangles, 
  onAddRectangle, 
  mode 
}: PageViewerProps) {
  // Controle de PDF
  const [numPages, setNumPages] = useState<number>(0);
  const [pageNumber, setPageNumber] = useState<number>(1);
  const [pdfDimensions, setPdfDimensions] = useState({ width: 600, height: 800 });

  // Controle de Zoom/Pan
  const [scale, setScale] = useState(1.0);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const isPanning = useRef(false);
  const panStart = useRef({ x: 0, y: 0 });
  
  // Controle de Desenho
  const [newRect, setNewRect] = useState<BoundingBox | null>(null);
  const isDrawing = useRef(false);
  const stageRef = useRef<any>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // --- HANDLERS DO PDF ---
  function onDocumentLoadSuccess({ numPages }: { numPages: number }) {
    setNumPages(numPages);
  }

  // Mantém uma URL string para o Document (aceita string ou File)
  const [pdfFileUrl, setPdfFileUrl] = useState<string | null>(null);
  const [dropUrl, setDropUrl] = useState<string | null>(null);
  const [pdfStatus, setPdfStatus] = useState<{ ok: boolean; status?: number; contentType?: string; error?: string } | null>(null);

  useEffect(() => {
    if (!fileUrl) {
      setPdfFileUrl(null);
      return;
    }
    if (typeof fileUrl === 'string') {
      setPdfFileUrl(fileUrl);
      return;
    }
    // é um File
    const obj = URL.createObjectURL(fileUrl);
    setPdfFileUrl(obj);
    return () => URL.revokeObjectURL(obj);
  }, [fileUrl]);

  // Verifica se a URL do PDF está acessível e tem content-type apropriado
  useEffect(() => {
    let cancelled = false;
    setPdfStatus(null);
    if (!pdfFileUrl) return;

    // For blob: and data: URLs we cannot/shouldn't HEAD; treat them as OK
    if (pdfFileUrl.startsWith('blob:') || pdfFileUrl.startsWith('data:')) {
      setPdfStatus({ ok: true, contentType: 'application/pdf' });
      return;
    }

    (async () => {
      try {
        // tenta HEAD primeiro
        const res = await fetch(pdfFileUrl, { method: 'HEAD' });
        if (cancelled) return;
        const ct = res.headers.get('content-type') || undefined;
        if (!res.ok) {
          setPdfStatus({ ok: false, status: res.status, contentType: ct, error: `HTTP ${res.status}` });
        } else if (ct && !ct.includes('pdf')) {
          setPdfStatus({ ok: false, status: res.status, contentType: ct, error: 'content-type is not PDF' });
        } else {
          setPdfStatus({ ok: true, status: res.status, contentType: ct });
        }
      } catch (err: any) {
        if (cancelled) return;
        setPdfStatus({ ok: false, error: err?.message || String(err) });
      }
    })();

    return () => { cancelled = true; };
  }, [pdfFileUrl]);

  // fonte efetiva: se houver dropUrl prioriza, senão usa pdfFileUrl
  const effectivePdfUrl = dropUrl || pdfFileUrl;

  async function onPageLoadSuccess(page: any) {
    try {
      // usa viewport com scale 1 para obter dimensões em pontos
      const viewport = page.getViewport({ scale: 1 });
      setPdfDimensions({ width: viewport.width, height: viewport.height });
    } catch (err) {
      console.error('onPageLoadSuccess error', err);
    }
  }

  // --- HANDLERS DO MOUSE (IGUAL ANTES) ---
  const handleMouseDown = (e: any) => {
    if (mode === "pan") return;
    const evt = e?.evt || (e as MouseEvent);
    const clientX = evt?.clientX;
    const clientY = evt?.clientY;
    if (clientX == null || clientY == null) return;
    const box = containerRef.current?.getBoundingClientRect();
    if (!box) return;
    // client coords relative to container (already includes CSS transform)
    const xRaw = (clientX - box.left) / scale;
    const yRaw = (clientY - box.top) / scale;
    const x = Math.max(0, Math.min(xRaw, pdfDimensions.width));
    const y = Math.max(0, Math.min(yRaw, pdfDimensions.height));
    isDrawing.current = true;
    setNewRect({ id: "temp", x, y, width: 0, height: 0 });
  };

  const handleMouseMove = (e: any) => {
    if (!isDrawing.current || mode === "pan" || !newRect) return;
    const evt = e?.evt || (e as MouseEvent);
    const clientX = evt?.clientX;
    const clientY = evt?.clientY;
    if (clientX == null || clientY == null) return;
    const box = containerRef.current?.getBoundingClientRect();
    if (!box) return;
    const currentXRaw = (clientX - box.left) / scale;
    const currentYRaw = (clientY - box.top) / scale;
    const currentX = Math.max(0, Math.min(currentXRaw, pdfDimensions.width));
    const currentY = Math.max(0, Math.min(currentYRaw, pdfDimensions.height));
    setNewRect({ ...newRect, width: currentX - newRect.x, height: currentY - newRect.y });
  };

  const handleMouseUp = () => {
    if (isDrawing.current && newRect) {
      if (Math.abs(newRect.width) > 5 && Math.abs(newRect.height) > 5) {
        onAddRectangle({
          id: Math.random().toString(),
          x: newRect.width < 0 ? newRect.x + newRect.width : newRect.x,
          y: newRect.height < 0 ? newRect.y + newRect.height : newRect.y,
          width: Math.abs(newRect.width),
          height: Math.abs(newRect.height),
          page: pageNumber
        });
      }
    }
    isDrawing.current = false;
    setNewRect(null);
  };

  const handleZoom = (dir: number) => setScale(s => Math.max(0.5, Math.min(s + dir * 0.2, 3.0)));

  return (
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column" }}>
      
      {/* BARRA DE CONTROLE */}
      <div style={{ padding: "10px", background: "#f0f0f0", borderBottom: "1px solid #ccc", display: "flex", justifyContent: "center", gap: "10px" }}>
        <button onClick={() => handleZoom(-1)}>- Zoom</button>
        <span>{(scale * 100).toFixed(0)}%</span>
        <button onClick={() => handleZoom(1)}>+ Zoom</button>
        <span style={{ borderLeft: "1px solid #999", margin: "0 10px" }}/>
        <button disabled={pageNumber <= 1} onClick={() => setPageNumber(p => p - 1)}>&lt;</button>
        <span>Pág {pageNumber} de {numPages || "--"}</span>
        <button disabled={pageNumber >= numPages} onClick={() => setPageNumber(p => p + 1)}>&gt;</button>
      </div>

      {/* ÁREA DE VISUALIZAÇÃO (LAYERED) */}
      <div 
        style={{ 
          flex: 1, 
          overflow: "auto", // Importante para permitir scroll se der muito zoom
          background: "#555", 
          position: "relative",
          display: "flex",
          justifyContent: "center",
          padding: "20px",
          cursor: mode === "pan" ? "grab" : "crosshair"
        }}
      >
        {/* Se não houver arquivo, mostra mensagem amigável */}
        {!effectivePdfUrl ? (
          <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 18, fontWeight: 600 }}>Nenhum PDF selecionado</div>
              <div style={{ marginTop: 8, color: '#ddd' }}>Faça upload ou abra um documento para visualizá-lo.</div>
            </div>
          </div>
        ) : (
        /* CONTAINER QUE SEGURA O PDF E O CANVAS JUNTOS */
        <div 
          ref={containerRef}
          style={{ 
            position: "relative", 
            // Mantemos o contêiner com as dimensões reais do PDF (não escaladas)
            width: pdfDimensions.width,
            height: pdfDimensions.height,
            // Não aplicamos scale aqui para não afetar o layout externo (sidebar)
            transition: isDrawing.current ? "none" : "transform 0.1s",
            // permite que o elemento seja o alvo de eventos e fique centralizado pelo pai
            willChange: 'transform'
          }}
          // Lógica de Pan: inicia arraste no mouse down e usa eventos globais para mover
          onMouseDown={(e) => {
            if (mode !== "pan") return;
            isPanning.current = true;
            // armazena offset entre cursor e posição atual
            panStart.current = { x: e.clientX - position.x, y: e.clientY - position.y };
            document.body.style.cursor = 'grabbing';
            // usa listeners globais para garantir captura mesmo fora do elemento
            const handleMouseMove = (ev: MouseEvent) => {
              if (!isPanning.current) return;
              const x = ev.clientX - panStart.current.x;
              const y = ev.clientY - panStart.current.y;
              setPosition({ x, y });
            };
            const handleMouseUp = () => {
              isPanning.current = false;
              document.body.style.cursor = '';
              document.removeEventListener('mousemove', handleMouseMove);
              document.removeEventListener('mouseup', handleMouseUp);
            };
            document.addEventListener('mousemove', handleMouseMove);
            document.addEventListener('mouseup', handleMouseUp);
          }}
          onDragOver={(e) => {
            e.preventDefault();
          }}
          onDrop={(e) => {
            e.preventDefault();
            const data = e.dataTransfer.getData('text/plain');
            if (data) {
              setDropUrl(data || null);
            }
          }}
        >
          
          {/* WRAPPER INTERN0: aplica o translate (pan) + scale (zoom) sem afetar layout */}
          <div style={{ position: "absolute", top: 0, left: 0, zIndex: 0, transformOrigin: 'top left', transform: `translate(${position.x}px, ${position.y}px) scale(${scale})` }}>
            {/* CAMADA 1: O PDF REAL */}
            <div style={{ position: "absolute", top: 0, left: 0, zIndex: 0 }}>
            {pdfStatus && !pdfStatus.ok ? (
              <div style={{ color: '#fff', padding: 20 }}>
                <div style={{ fontWeight: 700 }}>Erro ao abrir PDF</div>
                <div style={{ marginTop: 6 }}>{pdfStatus.error || `HTTP ${pdfStatus.status}`}</div>
                <div style={{ marginTop: 6, color: '#ddd' }}>content-type: {pdfStatus.contentType || 'unknown'}</div>
                <div style={{ marginTop: 10 }}>
                  <a href={pdfFileUrl || '#'} target="_blank" rel="noreferrer" style={{ color: '#9bd' }}>Abrir em nova aba</a>
                </div>
                <div style={{ marginTop: 12 }}>
                  <div style={{ fontSize: 12, color: '#ccc' }}>Fallback: iframe para diagnóstico</div>
                  <iframe src={pdfFileUrl || ''} style={{ width: 400, height: 300, border: '1px solid #444', marginTop: 8 }} />
                </div>
              </div>
            ) : (
             <Document
               file={effectivePdfUrl || undefined}
                onLoadSuccess={onDocumentLoadSuccess}
                loading={<div style={{color: "white"}}>Carregando PDF...</div>}
                error={<div style={{color: "red"}}>Erro ao carregar PDF.</div>}
             >
                <Page 
                  pageNumber={pageNumber} 
                  scale={scale} 
                  onLoadSuccess={onPageLoadSuccess}
                  renderAnnotationLayer={false} // Desabilita camadas extras para performance
                  renderTextLayer={false}
                />
             </Document>
            )}
          </div>

          {/* CAMADA 2: O KONVA (DESENHO) */}
          <div style={{ position: "absolute", top: 0, left: 0, zIndex: 1 }}>
            <Stage
              // usa tamanho real do PDF (não multiplicado pelo scale); o wrapper aplica o scale via CSS
              width={pdfDimensions.width}
              height={pdfDimensions.height}
              scaleX={1}
              scaleY={1}
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              ref={stageRef}
            >
              <Layer>
                {/* Aqui não precisamos mais da <KonvaImage>, pois o fundo é o HTML do PDF */}
                
                {rectangles.map((rect) => (
                  <Rect
                    key={rect.id}
                    // desenhamos em coordenadas do PDF; o wrapper aplica o scale
                    x={rect.x || 0}
                    y={rect.y || 0}
                    width={rect.width || 0}
                    height={rect.height || 0}
                    stroke="red"
                    strokeWidth={2}
                    fill="rgba(255, 0, 0, 0.2)"
                  />
                ))}
                {newRect && (
                  <Rect
                    x={newRect.x || 0}
                    y={newRect.y || 0}
                    width={newRect.width || 0}
                    height={newRect.height || 0}
                    stroke="blue"
                    strokeWidth={2}
                  />
                )}
              </Layer>
            </Stage>
          </div>

          {/* fecha wrapper interno */}
          </div>

        </div>
        )}
      </div>
    </div>
  );
}