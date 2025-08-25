import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// API base URL helper
export const API_BASE = (import.meta as any).env?.VITE_API_BASE || "/api";
export const STATIC_BASE = (import.meta as any).env?.VITE_STATIC_BASE || "/static";