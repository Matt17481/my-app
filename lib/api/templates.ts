import { apiFetch } from "@/lib/api/api";

export type TemplateField = {
  page_rule: "first" | "all" | { from: number; to: number };
  rect: { x: number; y: number; w: number; h: number };
  mode: "auto" | "pdf_text" | "ocr" | "table";
};

export type CreateTemplateRequest = {
  name: string;
  doc_type: string; 
  fields: Record<string, TemplateField>; 
};

export async function createTemplate(payload: CreateTemplateRequest) {
  return apiFetch("/templates", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function getTemplates() {
  return apiFetch<any[]>("/templates"); 
}