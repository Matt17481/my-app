"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

import { getDocumentsMock, uploadDocumentMock, getPageImageUrl, deleteDocumentMock } from "@/lib/api/documents"; 
import type { DocumentDTO } from "@/lib/api/documents"; 

export default function DocumentsPage() {
  const queryClient = useQueryClient();
  const router = useRouter();
  const [uploadError, setUploadError] = useState("");

  const { 
    data: documents, 
    isLoading, 
    isError 
  } = useQuery({
    queryKey: ["documents"],
    queryFn: getDocumentsMock, 
  });

  const uploadMutation = useMutation({
    mutationFn: uploadDocumentMock, // Usa nossa função nova
    onSuccess: (novoDoc) => {
      queryClient.invalidateQueries({ queryKey: ["documents"] });
      // Redireciona automaticamente para a página do documento recém-criado
      router.push(`/documents/${novoDoc.document_id}`);
    },
  
    onError: (error: Error) => {
      setUploadError("Falha no upload simulado: " + error.message);
    },
  });

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      uploadMutation.mutate(file);
    }
  };

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteDocumentMock(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['documents'] })
  });

  return (

    <main style={{ 
      minHeight: "100vh", 
      backgroundImage: "url('https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1920&q=80')", // Foto de escritório
      backgroundSize: "cover", 
      backgroundPosition: "center",
      backgroundAttachment: "fixed", 
      display: "flex",
      justifyContent: "center", 
      alignItems: "flex-start", 
      paddingTop: "50px",
      paddingBottom: "50px",
      fontFamily: "sans-serif"
    }}>
      
      <div style={{
        maxWidth: "800px",
        width: "90%",
        backgroundColor: "rgba(255, 255, 255, 0.95)", 
        padding: "40px",
        borderRadius: "12px", 
        boxShadow: "0 10px 25px rgba(0,0,0,0.2)" 
      }}>

        <div style={{ marginBottom: "20px", borderBottom: "1px solid #eee", paddingBottom: "10px" }}>
          <h1 style={{ fontSize: "2rem", margin: 0, color: "#333" }}>Meus Documentos</h1>
          <small style={{ color: "green", fontWeight: "bold" }}>MODO SIMULAÇÃO (MOCK) ATIVO</small>
        </div>

        <div style={{ marginBottom: "30px", padding: "20px", border: "2px dashed #bbb", borderRadius: "8px", backgroundColor: "#f0f4f8" }}>
          <h3 style={{ marginTop: 0, color: "#444" }}>Fazer Upload (Teste)</h3>
          <p style={{ marginBottom: "15px", color: "#666", fontSize: "0.9rem" }}>Selecione um PDF para simular o envio para a plataforma.</p>
          
          <input 
            type="file" 
            accept="application/pdf"
            onChange={handleFileSelect}
            disabled={uploadMutation.isPending}
            style={{ padding: "10px", background: "white", borderRadius: "4px", border: "1px solid #ddd", width: "100%" }}
          />
          
          {uploadMutation.isPending && <span style={{ display:"block", marginTop: "10px", color: "blue", fontWeight: "bold" }}>Enviando arquivo... 🚀</span>}
          {uploadError && <p style={{ color: "red", marginTop: "10px" }}>{uploadError}</p>}
        </div>

        <section>
          <h3 style={{ color: "#444" }}>Arquivos Recentes</h3>
          
          {isLoading && <p>Carregando lista simulada...</p>}
          {isError && <p style={{ color: "red" }}>Erro ao carregar documentos.</p>}
          
          {!isLoading && documents && (
            <ul style={{ listStyle: "none", padding: 0 }}>
              {documents.length === 0 ? (
                <p>Nenhum documento encontrado.</p>
              ) : (
                documents.map((doc) => (
                  <li 
                    key={doc.document_id} 
                    draggable
                    onDragStart={(e) => {
                      // coloca a URL do PDF no dataTransfer para que o viewer aceite
                      try { e.dataTransfer.setData('text/plain', doc.fileUrl || ''); } catch {}
                    }}
                    style={{ 
                      border: "1px solid #eee", 
                      padding: "15px", 
                      marginBottom: "10px", 
                      borderRadius: "8px",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      backgroundColor: "white",
                      boxShadow: "0 2px 4px rgba(0,0,0,0.05)",
                      transition: "transform 0.2s",
                      cursor: 'grab'
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "15px" }}>
                      
                      <img 
                        src={getPageImageUrl(doc.document_id, 1)} 
                        alt="Preview"
                        style={{ 
                          width: "40px", 
                          height: "56px", 
                          objectFit: "cover", 
                          border: "1px solid #ccc",
                          borderRadius: "4px",
                          backgroundColor: "#eee"
                        }} 
                      />

                      <div>
                        <strong style={{ fontSize: "1.1rem", color: "#333" }}>{doc.filename}</strong>
                        <div style={{ fontSize: "0.85em", color: "#777", marginTop: "4px" }}>
                           {doc.num_pages} pág(s) • <span style={{ textTransform: "uppercase", fontSize: "0.9em", color: doc.status === "done" ? "green" : "orange" }}>{doc.status}</span>
                        </div>
                      </div>
                    </div>
                    
                    <div style={{ display: 'flex', gap: 8 }}>
                      <a 
                        href={`/documents/${doc.document_id}`}
                        style={{ 
                          padding: "10px 20px", 
                          backgroundColor: "#2563eb", 
                          color: "white", 
                          textDecoration: "none", 
                          borderRadius: "6px",
                          fontWeight: "600",
                          fontSize: "0.9rem"
                        }}
                      >
                        Abrir
                      </a>
                      <button
                        onClick={() => {
                          if (!confirm(`Excluir "${doc.filename}"?`)) return;
                          deleteMutation.mutate(doc.document_id);
                        }}
                        style={{ padding: '10px 12px', background: '#ef4444', color: 'white', border: 'none', borderRadius: 6, cursor: 'pointer' }}
                        >Excluir</button>
                    </div>
                  </li>
                ))
              )}
            </ul>
          )}
        </section>

      </div>
    </main>
  );
}