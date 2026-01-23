const BASE_URL = process.env.NEXT_PUBLIC_API_BASE;

export async function apiFetch<T = unknown>(
  endpoint: string, 
  options: RequestInit = {}
): Promise<T> {
  
  const path = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;
 
  const url = `${BASE_URL}${path}`;

  const defaultHeaders: HeadersInit = {
    ...(options.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
  };

  const config: RequestInit = {
    ...options,
    headers: {
      ...defaultHeaders,
      ...options.headers,
    },
    credentials: "include", 
  };

  try {
    const response = await fetch(url, config);

    if (!response.ok) {
      const errorMessage = await response.text().catch(() => response.statusText);
      throw new Error(errorMessage || "Erro na requisição da API");
    }

    if (response.status === 204) return null as T;

    return await response.json();
    
  } catch (error) {
    console.error(`Erro na chamada API [${endpoint}]:`, error);
    throw error;
  }
}