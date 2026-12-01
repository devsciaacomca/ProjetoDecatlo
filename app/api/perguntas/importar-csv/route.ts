import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { commonErrors, errorResponse, successResponse } from "@/lib/api-response";
import { registrarAuditoria } from "@/lib/auditoria";

export const runtime = "nodejs";

function parseCsv(text: string, delimiter: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (char === '"') {
      if (quoted && text[i + 1] === '"') { field += '"'; i += 1; }
      else quoted = !quoted;
    } else if (char === delimiter && !quoted) {
      row.push(field.trim()); field = "";
    } else if ((char === "\n" || char === "\r") && !quoted) {
      if (char === "\r" && text[i + 1] === "\n") i += 1;
      row.push(field.trim());
      if (row.some((value) => value.length > 0)) rows.push(row);
      row = []; field = "";
    } else {
      field += char;
    }
  }
  row.push(field.trim());
  if (row.some((value) => value.length > 0)) rows.push(row);
  return rows;
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) return commonErrors.unauthorized();
    if (!session.user.permissions?.includes("perguntas.gerenciar")) return commonErrors.forbidden();

    const formData = await request.formData();
    const file = formData.get("arquivo_csv");
    if (!(file instanceof File)) return errorResponse("Selecione um arquivo CSV.", 400);
    if (file.size > 5 * 1024 * 1024) return errorResponse("O arquivo deve ter no máximo 5 MB.", 413);
    if (!file.name.toLowerCase().endsWith(".csv") && file.type !== "text/csv") return errorResponse("Formato inválido. Envie uma planilha CSV.", 415);

    const content = (await file.text()).replace(/^\uFEFF/, "");
    const firstLine = content.split(/\r?\n/, 1)[0] ?? "";
    const delimiter = firstLine.includes(";") ? ";" : ",";
    const rows = parseCsv(content, delimiter);
    if (rows.length < 2) return errorResponse("A planilha não contém perguntas para importar.", 400);

    const headers = rows[0].map((value) => value.trim().toLocaleLowerCase("pt-BR"));
    const required = ["assunto", "tipo", "enunciado", "alternativas", "respostacorreta", "explicacao"];
    const missing = required.filter((header) => !headers.includes(header));
    if (missing.length) return errorResponse(`Colunas ausentes: ${missing.join(", ")}. Baixe o modelo CSV disponibilizado na tela.`, 400);

    const index = Object.fromEntries(required.map((header) => [header, headers.indexOf(header)])) as Record<string, number>;
    const valid: Array<{ assunto: string; tipo: "aberta" | "objetiva"; enunciado: string; respostaCorreta: string; explicacao: string; alternativas: string[]; linha: number }> = [];
    const erros: string[] = [];

    rows.slice(1).forEach((row, rowIndex) => {
      const line = rowIndex + 2;
      const value = (key: string) => row[index[key]] ?? "";
      const assunto = value("assunto");
      const tipoRaw = value("tipo").toLocaleLowerCase("pt-BR");
      const tipo = tipoRaw === "objetiva" ? "objetiva" : tipoRaw === "aberta" ? "aberta" : null;
      const enunciado = value("enunciado");
      const respostaOriginal = value("respostacorreta");
      const explicacao = value("explicacao");
      const alternativas = value("alternativas").split("|").map((item) => item.trim()).filter(Boolean);

      if (!assunto || !tipo || !enunciado || !respostaOriginal) {
        erros.push(`Linha ${line}: assunto, tipo, enunciado, tipo válido e resposta correta são obrigatórios.`);
        return;
      }
      if (tipo === "objetiva" && alternativas.length < 2) {
        erros.push(`Linha ${line}: pergunta objetiva precisa ter pelo menos duas alternativas separadas por |.`);
        return;
      }
      let respostaCorreta = respostaOriginal;
      if (tipo === "objetiva") {
        const letra = respostaOriginal.trim().toUpperCase();
        if (/^[A-Z]$/.test(letra)) {
          const alternativaIndex = letra.charCodeAt(0) - 65;
          if (alternativaIndex < 0 || alternativaIndex >= alternativas.length) {
            erros.push(`Linha ${line}: a letra do gabarito não corresponde a uma alternativa.`);
            return;
          }
          respostaCorreta = alternativas[alternativaIndex];
        } else if (!alternativas.includes(respostaOriginal)) {
          erros.push(`Linha ${line}: o gabarito deve ser a letra da alternativa (A, B, C...) ou o texto exato dela.`);
          return;
        }
      }
      valid.push({ assunto, tipo, enunciado, respostaCorreta, explicacao, alternativas: tipo === "objetiva" ? alternativas : [], linha: line });
    });

    if (valid.length === 0) return errorResponse("Nenhuma pergunta válida encontrada.", 400, erros);

    const criadas = await prisma.$transaction(async (tx) => {
      const result = [];
      for (const item of valid) {
        const assuntoExistente = await tx.pergunta.findFirst({
          where: { assunto: { equals: item.assunto, mode: "insensitive" } },
          select: { assunto: true },
        });
        const pergunta = await tx.pergunta.create({
          data: {
            assunto: assuntoExistente?.assunto ?? item.assunto,
            tipo: item.tipo,
            enunciado: item.enunciado,
            respostaCorreta: item.respostaCorreta,
            explicacao: item.explicacao,
            alternativas: item.alternativas.length ? { create: item.alternativas.map((texto) => ({ texto })) } : undefined,
          },
        });
        result.push(pergunta.id);
      }
      return result;
    });

    await registrarAuditoria({
      session,
      acao: "IMPORTACAO_PERGUNTAS_CSV",
      entidade: "Pergunta",
      descricao: `Importou ${criadas.length} perguntas por planilha CSV.`,
      detalhes: { arquivo: file.name, importadas: criadas.length, rejeitadas: erros.length, erros },
    });

    return successResponse({ importadas: criadas.length, rejeitadas: erros.length, erros }, `${criadas.length} perguntas importadas${erros.length ? `; ${erros.length} linhas rejeitadas` : ""}.`);
  } catch (error) {
    console.error("Erro ao importar perguntas CSV:", error);
    return commonErrors.internalServerError();
  }
}
