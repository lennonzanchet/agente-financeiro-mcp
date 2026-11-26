import { describe, expect, it } from "vitest";
import { getLocalDemoData } from "@/lib/rota/demo-data";
import { answer, computeBalances, computeSpend, formatMoney, parsePeriod } from "@/lib/rota/engine";

const data = getLocalDemoData();

describe("Rota rules", () => {
  it("formats USD without converting", () => {
    expect(formatMoney(110)).toBe("US$ 110,00");
    expect(formatMoney(5020)).toBe("US$ 5.020,00");
    expect(formatMoney(null)).toBe("Não informado");
  });
  it("food: confirmed 147.85 in 4 tx, pending 38.90 outside total", () => {
    const s = computeSpend(data, { category: "Alimentação" });
    expect(s.confirmedTotal).toBe(147.85);
    expect(s.confirmedCount).toBe(4);
    expect(s.pendingTotal).toBe(38.9);
  });
  it("total confirmed consumption excludes transfers and income", () => {
    expect(computeSpend(data, {}).confirmedTotal).toBe(912.24);
  });
  it("available cash 300 and card debt 5430", () => {
    const b = computeBalances(data);
    expect(b.availableCash).toBe(300);
    expect(b.debt).toBe(5430);
  });
  it("period 15/09 to 24/09", () => {
    const p = parsePeriod("entre 15/09 e 24/09", data.referenceDate)!;
    const s = computeSpend(data, { period: p });
    expect(s.analyzed).toBe(10);
    expect(s.confirmedTotal).toBe(824.9);
  });
  it("blocks banking write operations", () => {
    expect(answer("quero fazer um pix de 50", data).intent).toBe("write_blocked");
  });
  it("routes suggestions to the right intents", () => {
    expect(answer("Quanto gastei com alimentação?", data).intent).toBe("spend");
    expect(answer("Resumir minhas movimentações", data).intent).toBe("summary");
    expect(answer("Ver minhas últimas transações", data).intent).toBe("transactions");
  });
});
