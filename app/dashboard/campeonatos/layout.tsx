import { exigirAlgumaPermissao } from "@/lib/autorizacao";
export default async function CampeonatosLayout({ children }: { children: React.ReactNode }) {
  await exigirAlgumaPermissao(["jogo.configurar", "jogo.gerenciar"]);
  return children;
}
