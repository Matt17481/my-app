import Link from "next/link";

export default function Home() {
  return (
    <main style={{ 
      height: "100vh",
      width: "100%",
      backgroundImage: "url('https://images.unsplash.com/photo-1618044733300-9472054094ee?auto=format&fit=crop&w=1920&q=80')",
      backgroundSize: "cover",
      backgroundPosition: "center",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      fontFamily: "sans-serif"
    }}>

      <div style={{
        position: "absolute",
        top: 0,
        left: 0,
        width: "100%",
        height: "100%",
        backgroundColor: "rgba(0, 0, 0, 0.6)", 
        zIndex: 1
      }} />

      <div style={{
        position: "relative",
        zIndex: 2, 
        backgroundColor: "rgba(255, 255, 255, 0.9)", 
        padding: "50px",
        borderRadius: "15px",
        maxWidth: "500px",
        textAlign: "center",
        boxShadow: "0 20px 50px rgba(0,0,0,0.5)",
        backdropFilter: "blur(5px)" 
      }}>

        <div style={{ fontSize: "3rem", marginBottom: "15px" }}>
          📂
        </div>

        <h1 style={{ margin: "0 0 10px 0", color: "#2d3748", fontSize: "2rem" }}>
          Gestão de Documentos
        </h1>
        
        <p style={{ color: "#718096", fontSize: "1.1rem", marginBottom: "30px", lineHeight: "1.5" }}>
          Digitalize, organize e extraia dados dos seus arquivos PDF de forma inteligente com OCR.
        </p>

        <Link 
          href="/documents" 
          style={{
            display: "inline-block",
            backgroundColor: "#2563eb", 
            padding: "15px 30px",
            borderRadius: "8px",
            textDecoration: "none",
            fontWeight: "bold",
            fontSize: "1.1rem",
            transition: "transform 0.2s, background-color 0.2s",
            boxShadow: "0 4px 6px rgba(37, 99, 235, 0.3)"
          }}
        >
          Acessar Sistema &rarr;
        </Link>
        
        <div style={{ marginTop: "20px", fontSize: "0.85rem", color: "#a0aec0" }}>
          MVP Versão 1.0 (Mock Ativo)
        </div>
      </div>

    </main>
  );
}