import { vi } from "vitest";
import { getSessionUserId } from "@/app/_lib/session";

/** Simula o usuário da sessão (ou nenhum, com null). */
export const loginAs = (userId: string | null) => {
  vi.mocked(getSessionUserId).mockResolvedValue(userId);
};
