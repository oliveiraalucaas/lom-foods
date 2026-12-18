/**
 * Iniciais para o avatar: primeira letra do primeiro e do último nome.
 * Funciona com nome de uma palavra, espaços extras e nome vazio.
 */
export const getInitials = (name: string | null | undefined): string => {
  const parts = (name ?? "").trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? "";
  const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? "") : "";
  return (first + last).toUpperCase();
};
