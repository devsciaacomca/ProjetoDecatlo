-- Estrutura de campeonatos, equipes, chaveamento e partidas vinculadas.
ALTER TABLE "Partida" ADD COLUMN "faseTela" TEXT NOT NULL DEFAULT 'aguardando_inicio';
ALTER TABLE "Partida" ADD COLUMN "tentativaAtual" INTEGER NOT NULL DEFAULT 1;
ALTER TABLE "Partida" ADD COLUMN "cicloEncerrado" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Partida" ALTER COLUMN "equipeDaVez" SET DEFAULT 'nenhuma';
UPDATE "Partida" SET "faseTela" = 'pergunta' WHERE "perguntaAtual" > 0 AND "status" IN ('em_andamento', 'pausada');
UPDATE "Partida" SET "equipeDaVez" = 'nenhuma', "faseTela" = 'aguardando_inicio', "tentativaAtual" = 1, "cicloEncerrado" = false WHERE "status" IN ('pronta', 'configuracao');
CREATE TABLE "Campeonato" (
  "id" SERIAL NOT NULL,
  "nome" TEXT NOT NULL,
  "descricao" TEXT,
  "status" TEXT NOT NULL DEFAULT 'planejado',
  "quantidadeEquipes" INTEGER NOT NULL DEFAULT 0,
  "formato" TEXT NOT NULL DEFAULT 'eliminatoria',
  "videoConfronto" TEXT,
  "videoEmpate" TEXT,
  "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "atualizadoEm" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Campeonato_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "Campeonato_status_idx" ON "Campeonato"("status");
CREATE INDEX "Campeonato_criadoEm_idx" ON "Campeonato"("criadoEm");

CREATE TABLE "Equipe" (
  "id" SERIAL NOT NULL,
  "campeonatoId" INTEGER NOT NULL,
  "nome" TEXT NOT NULL,
  "sigla" TEXT,
  "cor" TEXT,
  "logo" TEXT,
  "videoMascote" TEXT,
  "videoVitoria" TEXT,
  "posicao" INTEGER,
  CONSTRAINT "Equipe_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Equipe_campeonatoId_nome_key" ON "Equipe"("campeonatoId", "nome");
CREATE INDEX "Equipe_campeonatoId_idx" ON "Equipe"("campeonatoId");

CREATE TABLE "Confronto" (
  "id" SERIAL NOT NULL,
  "campeonatoId" INTEGER NOT NULL,
  "fase" TEXT NOT NULL,
  "ordem" INTEGER NOT NULL,
  "equipe1Id" INTEGER,
  "equipe2Id" INTEGER,
  "vencedorId" INTEGER,
  "status" TEXT NOT NULL DEFAULT 'aguardando',
  "proximoConfrontoId" INTEGER,
  "slotProximo" TEXT,
  CONSTRAINT "Confronto_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Confronto_campeonatoId_fase_ordem_key" ON "Confronto"("campeonatoId", "fase", "ordem");
CREATE INDEX "Confronto_campeonatoId_fase_idx" ON "Confronto"("campeonatoId", "fase");
CREATE INDEX "Confronto_status_idx" ON "Confronto"("status");

ALTER TABLE "Partida" ADD COLUMN "campeonatoId" INTEGER;
ALTER TABLE "Partida" ADD COLUMN "confrontoId" INTEGER;
ALTER TABLE "Partida" ADD COLUMN "equipe1Id" INTEGER;
ALTER TABLE "Partida" ADD COLUMN "equipe2Id" INTEGER;
ALTER TABLE "Partida" ALTER COLUMN "pontuacaoEquipeA" TYPE DOUBLE PRECISION USING "pontuacaoEquipeA"::double precision;
ALTER TABLE "Partida" ALTER COLUMN "pontuacaoEquipeB" TYPE DOUBLE PRECISION USING "pontuacaoEquipeB"::double precision;
ALTER TABLE "PartidaResposta" ALTER COLUMN "pontos" TYPE DOUBLE PRECISION USING "pontos"::double precision;
CREATE UNIQUE INDEX "Partida_confrontoId_key" ON "Partida"("confrontoId");
CREATE INDEX "Partida_campeonatoId_idx" ON "Partida"("campeonatoId");

ALTER TABLE "Equipe" ADD CONSTRAINT "Equipe_campeonatoId_fkey" FOREIGN KEY ("campeonatoId") REFERENCES "Campeonato"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Confronto" ADD CONSTRAINT "Confronto_campeonatoId_fkey" FOREIGN KEY ("campeonatoId") REFERENCES "Campeonato"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Confronto" ADD CONSTRAINT "Confronto_equipe1Id_fkey" FOREIGN KEY ("equipe1Id") REFERENCES "Equipe"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Confronto" ADD CONSTRAINT "Confronto_equipe2Id_fkey" FOREIGN KEY ("equipe2Id") REFERENCES "Equipe"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Confronto" ADD CONSTRAINT "Confronto_vencedorId_fkey" FOREIGN KEY ("vencedorId") REFERENCES "Equipe"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Confronto" ADD CONSTRAINT "Confronto_proximoConfrontoId_fkey" FOREIGN KEY ("proximoConfrontoId") REFERENCES "Confronto"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Partida" ADD CONSTRAINT "Partida_campeonatoId_fkey" FOREIGN KEY ("campeonatoId") REFERENCES "Campeonato"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Partida" ADD CONSTRAINT "Partida_confrontoId_fkey" FOREIGN KEY ("confrontoId") REFERENCES "Confronto"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Partida" ADD CONSTRAINT "Partida_equipe1Id_fkey" FOREIGN KEY ("equipe1Id") REFERENCES "Equipe"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Partida" ADD CONSTRAINT "Partida_equipe2Id_fkey" FOREIGN KEY ("equipe2Id") REFERENCES "Equipe"("id") ON DELETE SET NULL ON UPDATE CASCADE;
