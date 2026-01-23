"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";

export default function Sidebar() {
  const [open, setOpen] = useState(false);
  const [theme, setTheme] = useState<'light'|'dark'>(() => {
    try { const t = localStorage.getItem('theme'); return (t === 'dark') ? 'dark' : 'light'; } catch { return 'light'; }
  });

  const btnRef = useRef<HTMLButtonElement | null>(null);

  // measure the fixed menu button and expose as CSS variable so layout can adapt
  useEffect(() => {
    function setWidth() {
      try {
        const w = btnRef.current?.offsetWidth || 48;
        document.documentElement.style.setProperty('--menu-button-width', `${w}px`);
      } catch (err) {}
    }
    setWidth();
    window.addEventListener('resize', setWidth);
    return () => window.removeEventListener('resize', setWidth);
  }, []);

  useEffect(() => {
    try {
      window.document.documentElement.setAttribute('data-theme', theme);
      localStorage.setItem('theme', theme);
    } catch (err) {}
  }, [theme]);

  return (
    <>
      <button
        ref={btnRef}
        aria-label="Abrir menu"
        onClick={() => setOpen(true)}
        className="menu-button"
        style={{ position: 'fixed', left: 12, top: 12, zIndex: 1000, border: 'none', padding: 8, borderRadius: 6, cursor: 'pointer' }}
      >
        ☰
      </button>

      {open && (
        <>
          <div onClick={() => setOpen(false)} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.35)', zIndex: 998 }} />
            <aside style={{ position: 'fixed', left: 0, top: 0, height: '100vh', width: 240, background: '#111827', color: '#fff', padding: 20, zIndex: 999, boxSizing: 'border-box' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <div style={{ fontWeight: 700, fontSize: 18, marginLeft: 28 }}>Menu</div>
              <button aria-label="Fechar menu" onClick={() => setOpen(false)} style={{ background: 'transparent', border: 'none', color: '#fff', cursor: 'pointer' }}>✖</button>
            </div>

            <nav style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <Link href="/" onClick={() => setOpen(false)} style={{ color: '#e5e7eb', textDecoration: 'none', padding: '8px 10px', borderRadius: 6 }}>← Tela Inicial</Link>
              <Link href="/documents" onClick={() => setOpen(false)} style={{ color: '#e5e7eb', textDecoration: 'none', padding: '8px 10px', borderRadius: 6 }}>📁 Arquivos Salvos</Link>
            </nav>

            <div style={{ marginTop: 18, borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: 12 }}>
              <div style={{ fontSize: 12, color: '#cbd5e1', marginBottom: 8 }}>Aparência</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ fontSize: 12, color: '#e5e7eb' }}>Claro</div>
                <button
                  role="switch"
                  aria-checked={theme === 'dark'}
                  onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                  style={{
                    width: 46,
                    height: 26,
                    borderRadius: 16,
                    background: theme === 'dark' ? '#374151' : '#e5e7eb',
                    border: 'none',
                    position: 'relative',
                    padding: 2,
                    cursor: 'pointer'
                  }}
                >
                  <span
                    style={{
                      display: 'block',
                      width: 22,
                      height: 22,
                      borderRadius: '50%',
                      background: '#fff',
                      transform: theme === 'dark' ? 'translateX(20px)' : 'translateX(0)',
                      transition: 'transform 0.22s ease'
                    }}
                  />
                </button>
                <div style={{ fontSize: 12, color: '#e5e7eb' }}>Escuro</div>
              </div>
            </div>
          </aside>
        </>
      )}
    </>
  );
}
