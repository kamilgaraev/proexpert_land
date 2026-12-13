import { cleanup, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";
import MarketingShell from "./MarketingShell";

vi.mock("@/components/marketing/CookieBanner", () => ({ default: () => null }));

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

it("ведёт к расчёту и убирает акцию, если она закончилась до гидратации", () => {
  vi.useFakeTimers().setSystemTime(new Date("2027-01-10T20:59:59Z"));
  const shell = (path: string) => (
    <StaticRouter location={path}>
      <MarketingShell>МОСТ</MarketingShell>
    </StaticRouter>
  );
  expect(renderToString(shell("/pricing"))).toContain('href="#constructor"');
  expect(renderToString(shell("/blog"))).not.toContain("Новогодние скидки");
  const container = document.body.appendChild(document.createElement("div"));
  container.innerHTML = renderToString(shell("/"));
  const banner = screen.getByRole("link", { name: /Новогодние скидки/ });
  expect(banner).toHaveAttribute("href", "/pricing#constructor");
  expect(banner).toHaveTextContent("5% на «Рабочий вход» за 30 дней");
  expect(banner).toHaveTextContent("9% на полгода и 14% на год");

  vi.setSystemTime(new Date("2027-01-10T21:00:00Z"));
  const onRecoverableError = vi.fn();
  render(shell("/"), { container, hydrate: true, onRecoverableError });
  expect(onRecoverableError).not.toHaveBeenCalled();
  expect(screen.queryByText("Новогодние скидки")).not.toBeInTheDocument();
  expect(container.querySelector("[data-new-year]")).toBeNull();
});
