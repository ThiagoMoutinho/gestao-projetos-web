import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { DEFAULT_WIDGETS, moveWidget, introduceNewWidgets, NEW_WIDGETS, normalizeWidgets, placeWidgets, rowsOf, SECONDARY_WIDGETS } from "./overview-layout.ts";

const ids = (list: { id: string }[]) => list.map((item) => item.id);

describe("Layout da Visão Geral (grid de 12 colunas, por linhas)", () => {
  it("o padrão segue a ordem de leitura: Sobre | Equipe, Resumo (total), Linha do tempo | Marcos, Evidências e Prazo (total)", () => {
    assert.deepEqual(ids(DEFAULT_WIDGETS), ["sobre", "equipe", "resumo", "historico", "marcos", "evidencias", "conformidade", "planejamento"]);
    const placed = placeWidgets(DEFAULT_WIDGETS);
    assert.deepEqual(placed.map((item) => item.span), [6, 6, 12, 6, 6, 6, 12]);
  });

  it("Resultados, Situação e Evoluções ficam fora do padrão, mas continuam em layouts salvos que os incluem", () => {
    assert.deepEqual(SECONDARY_WIDGETS, ["situacao", "evolucoes"]);
    assert.equal(DEFAULT_WIDGETS.some((item) => SECONDARY_WIDGETS.includes(item.id)), false);
    const saved = normalizeWidgets([{ id: "resultados", wide: true }, { id: "sobre", wide: false }]);
    assert.deepEqual(saved.slice(0, 2), [{ id: "resultados", wide: true }, { id: "sobre", wide: false }]);
  });

  it("sem layout salvo usa o padrão; layouts antigos continuam válidos (altura salva é ignorada) e widgets removidos continuam fora", () => {
    assert.deepEqual(normalizeWidgets(null), DEFAULT_WIDGETS);
    const old = normalizeWidgets([{ id: "marcos", wide: true, height: "alta" } as { id: string; wide: boolean }, { id: "sobre", wide: false }]);
    assert.deepEqual(old, [{ id: "marcos", wide: true }, { id: "sobre", wide: false }]);
    assert.equal(old.length, 2, "quem tirou widgets do quadro não os recebe de volta");
    assert.deepEqual(normalizeWidgets([{ id: "inexistente", wide: false }]), DEFAULT_WIDGETS);
    assert.deepEqual(normalizeWidgets([]), DEFAULT_WIDGETS);
  });

  it("mantém Entregas e conformidade e ignora Pausa/paralisação em layouts salvos", () => {
    const result = normalizeWidgets([
      { id: "sobre", wide: false },
      { id: "conformidade", wide: true },
      { id: "operacao", wide: false },
      { id: "planejamento", wide: true },
    ]);
    assert.deepEqual(ids(result), ["sobre", "conformidade", "planejamento"]);
    assert.equal(result[1].wide, true);
  });

  it("ignora ids desconhecidos ou repetidos, mantendo a ordem salva", () => {
    const result = normalizeWidgets([
      { id: "marcos", wide: true },
      { id: "inexistente", wide: false },
      { id: "marcos", wide: false },
      { id: "sobre", wide: false },
    ]);
    assert.equal(result[0].wide, true);
    assert.deepEqual(ids(result), ["marcos", "sobre"]);
  });

  it("move um widget sem perder nenhum e ignora índices inválidos", () => {
    const moved = moveWidget(DEFAULT_WIDGETS, 0, 2);
    assert.deepEqual(ids(moved).slice(0, 3), ["equipe", "resumo", "sobre"]);
    assert.equal(moved.length, DEFAULT_WIDGETS.length);
    assert.equal(moveWidget(DEFAULT_WIDGETS, 1, 1), DEFAULT_WIDGETS);
    assert.equal(moveWidget(DEFAULT_WIDGETS, -1, 2), DEFAULT_WIDGETS);
    assert.equal(moveWidget(DEFAULT_WIDGETS, 0, 99), DEFAULT_WIDGETS);
  });

  it("dois médios seguidos dividem a linha; grande ocupa a linha toda", () => {
    const placed = placeWidgets([
      { id: "sobre", wide: false },
      { id: "resultados", wide: false },
      { id: "marcos", wide: true },
      { id: "situacao", wide: false },
      { id: "evolucoes", wide: false },
    ]);
    assert.deepEqual(placed.map((item) => item.span), [6, 6, 12, 6, 6]);
  });

  it("um médio sozinho na linha continua com 6 colunas: nenhuma largura é alterada sem o usuário pedir", () => {
    const placed = placeWidgets([
      { id: "sobre", wide: false },
      { id: "marcos", wide: true },
      { id: "situacao", wide: false },
    ]);
    assert.deepEqual(placed.map((item) => item.span), [6, 12, 6]);
    assert.deepEqual(placed.map((item) => item.item.wide), [false, true, false]);
  });

  it("calcula a linha de cada widget no grid de 12 colunas", () => {
    const rows = rowsOf(placeWidgets(DEFAULT_WIDGETS));
    assert.deepEqual(
      [...rows.entries()],
      [
        ["sobre", 0],
        ["equipe", 0],
        ["resumo", 1],
        ["historico", 2],
        ["marcos", 2],
        ["evidencias", 3],
        ["conformidade", 3],
        ["planejamento", 4],
      ],
    );
    const shifted = rowsOf(placeWidgets([{ id: "situacao", wide: false }, { id: "sobre", wide: false }, { id: "resultados", wide: false }]));
    assert.notEqual(shifted.get("sobre"), shifted.get("resultados"));
  });

  it("oferece Entregas e conformidade uma vez nos layouts salvos sem o widget", () => {
    assert.deepEqual(NEW_WIDGETS, ["conformidade"]);
    const layout = [
      { id: "sobre" as const, wide: false },
      { id: "equipe" as const, wide: false },
      { id: "marcos" as const, wide: false },
      { id: "evidencias" as const, wide: false },
      { id: "planejamento" as const, wide: true },
    ];
    const introduced = introduceNewWidgets(layout, new Set());
    // Marcos e Evidências dividem a linha: o widget novo entra depois do par, antes do Planejamento.
    assert.deepEqual(ids(introduced.widgets), ["sobre", "equipe", "marcos", "evidencias", "conformidade", "planejamento"]);
    assert.deepEqual(introduced.offered, ["conformidade"]);
    const again = introduceNewWidgets(introduced.widgets, new Set(introduced.offered));
    assert.deepEqual(ids(again.widgets), ids(introduced.widgets));
  });
});
