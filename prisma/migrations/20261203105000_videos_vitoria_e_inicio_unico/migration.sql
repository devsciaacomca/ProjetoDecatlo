ALTER TABLE "Partida" ADD COLUMN "inicioRegistrado" BOOLEAN NOT NULL DEFAULT false;
UPDATE "Partida"
SET "inicioRegistrado" = true
WHERE "status" IN ('em_andamento', 'pausada', 'finalizada');

-- Move os vídeos de vitória do cadastro das equipes para cada partida.
ALTER TABLE "Partida"
  ADD COLUMN "videoVitoriaEquipe1" TEXT,
  ADD COLUMN "videoVitoriaEquipe2" TEXT;

-- Preserva os vídeos já cadastrados, replicando-os para as partidas existentes.
UPDATE "Partida" AS p
SET "videoVitoriaEquipe1" = e."videoVitoria"
FROM "Equipe" AS e
WHERE p."equipe1Id" = e."id"
  AND e."videoVitoria" IS NOT NULL;

UPDATE "Partida" AS p
SET "videoVitoriaEquipe2" = e."videoVitoria"
FROM "Equipe" AS e
WHERE p."equipe2Id" = e."id"
  AND e."videoVitoria" IS NOT NULL;

ALTER TABLE "Equipe" DROP COLUMN "videoVitoria";
ALTER TABLE "Campeonato" DROP COLUMN "videoConfronto";
ALTER TABLE "Campeonato" DROP COLUMN "videoEmpate";
