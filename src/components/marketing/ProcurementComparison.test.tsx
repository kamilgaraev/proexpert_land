import { fireEvent, render, screen } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { trackYandexEvent } from "@/components/analytics/YandexMetrika";
import ProcurementComparison from "./ProcurementComparison";

vi.mock("@/components/analytics/YandexMetrika", () => ({ trackYandexEvent: vi.fn() }));

const edit = (name: string, value: string) =>
  fireEvent.change(screen.getByLabelText(name), { target: { value } });

describe("Сравнение предложений поставщиков", () => {
  it("отдаёт пример в HTML и пересчитывает цену всей партии с доставкой", () => {
    expect(renderToStaticMarkup(<ProcurementComparison />).replace(/\s/g, " ")).toContain("Б дешевле на 12 000 ₽");
    render(<ProcurementComparison />);
    const result = screen.getByRole("status");
    edit("Количество, т", "24");
    expect(result).toHaveTextContent("Стоимость одинакова");
    edit("Количество, т", "24,125");
    expect(result).toHaveTextContent("А дешевле на 125 ₽");
    edit("Цена Б за тонну, ₽", "50 000,50");
    expect(result).toHaveTextContent("Б дешевле на 23 987,94 ₽");
    fireEvent.click(screen.getByRole("button", { name: "Вернуть пример" }));
    expect(result).toHaveTextContent("Б дешевле на 12 000 ₽");
  });

  it("не показывает устаревшие итоги при ошибке и не передаёт цены в аналитику", () => {
    render(<ProcurementComparison />);
    for (const invalid of ["", "0", "-1", "1.2345", "1e2", "999999999"]) {
      edit("Количество, т", invalid);
      expect(screen.getByLabelText("Количество, т")).toHaveAttribute("aria-invalid", "true");
      expect(screen.getByRole("status")).not.toHaveTextContent("дешевле");
    }
    edit("Количество, т", "1.5");
    edit("Доставка А, ₽", "0");
    expect(screen.getByRole("status")).toHaveTextContent("А дешевле на 1 500 ₽");
    expect(trackYandexEvent).not.toHaveBeenCalled();
    const demo = screen.getByRole("link", { name: /согласование закупки/i });
    expect(demo).toHaveAttribute("href", "#contact-form");
    fireEvent.click(demo);
    expect(vi.mocked(trackYandexEvent).mock.calls).toEqual([["procurement_demo_click"]]);
  });
});
