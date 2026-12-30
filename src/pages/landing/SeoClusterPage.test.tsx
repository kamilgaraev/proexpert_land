import { cleanup, render, screen } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/components/landing/ContactForm", () => ({ default: () => <div /> }));
vi.mock("@/components/marketing/blocks/FaqAccordion", () => ({
  default: () => <div />,
}));
vi.mock("@/components/marketing/MarketingPrimitives", () => ({
  MarketingLink: ({
    children,
    href,
  }: {
    children: React.ReactNode;
    href: string;
  }) => <a href={href}>{children}</a>,
  PageHero: ({
    title,
    description,
    actions,
  }: {
    title: string;
    description: string;
    actions: { label: string; href: string }[];
  }) => (
    <>
      <h1>{title}</h1>
      <p>{description}</p>
      {actions.map(({ label, href }) => (
        <a key={href} href={href}>
          {label}
        </a>
      ))}
    </>
  ),
  PageSectionNav: () => <nav />,
  SectionHeader: ({
    title,
    description,
  }: {
    title: string;
    description?: string;
  }) => (
    <>
      <h2>{title}</h2>
      {description ? <p>{description}</p> : null}
    </>
  ),
}));
vi.mock("@/hooks/useSEO", () => ({ useSEO: () => undefined }));

import SeoClusterPage from "./SeoClusterPage";
import { marketingSeoLandingPages } from "@/data/marketingRegistry";

afterEach(cleanup);

describe("SeoClusterPage workflow", () => {
  it.each(Object.keys(marketingSeoLandingPages))(
    "renders the configured process limitation on %s",
    (pageKey) => {
      const page = marketingSeoLandingPages[pageKey];
      const { container } = render(<SeoClusterPage pageKey={pageKey} />);
      if (page.processComparison.note) {
        expect(
          container.querySelector(
            "#process-comparison .most-scenario-record-note",
          ),
        ).toHaveTextContent(page.processComparison.note);
      } else {
        expect(
          container.querySelector(".most-scenario-record-note"),
        ).toBeNull();
      }
    },
  );

  it.each([
    [
      "construction-safety",
      "охрана труда",
      "специалист ОТ",
    ],
    ["change-control", "запросы информации (RFI)", "RFI"],
    [
      "handover-acceptance",
      "перечень замечаний при приёмке (punch-list)",
      "punch-list",
    ],
    ["construction-documents", "электронной подписи (ЭП)", "ЭП"],
  ])(
    "explains the first rendered abbreviation on %s",
    (pageKey, expansion, abbreviation) => {
      const { container } = render(<SeoClusterPage pageKey={pageKey} />);
      const text = container.textContent!.toLocaleLowerCase("ru-RU");
      const normalizedExpansion = expansion.toLocaleLowerCase("ru-RU");
      const normalizedAbbreviation = abbreviation.toLocaleLowerCase("ru-RU");
      expect(text).toContain(normalizedExpansion);
      expect(text).toContain(normalizedAbbreviation);
      expect(text.indexOf(normalizedExpansion)).toBeLessThanOrEqual(
        text.indexOf(normalizedAbbreviation),
      );
    },
  );

  it("keeps the legal conditions of electronic signing visible in the document FAQ", () => {
    const { container } = render(
      <SeoClusterPage pageKey="construction-documents" />,
    );
    expect(container.querySelector("#faq")).toHaveTextContent(
      "Юридическая значимость зависит от регламента компании, полномочий участников и используемой электронной подписи (ЭП).",
    );
  });
  it("renders configured workflow heading and stages for a product page", () => {
    const html = renderToStaticMarkup(
      <SeoClusterPage pageKey="construction-procurement" />,
    );

    expect(html).toContain("Как проходит закупка по объекту");
    expect(html).toContain("Заявка на закупку");
    expect(html).toContain("Приёмка");
    expect(html).toContain("10 из 12 т");
  });

  it("does not render the workflow section for a legacy page without workflow data", () => {
    const html = renderToStaticMarkup(
      <SeoClusterPage pageKey="foreman-software" />,
    );

    expect(html).not.toContain("Как проходит закупка по объекту");
  });

  it("links to a worked procurement example, the demo form and package pricing", () => {
    const { container } = render(
      <SeoClusterPage pageKey="construction-procurement" />,
    );
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Программа для снабжения в строительстве",
    );
    expect(screen.getByRole("link", { name: "Пример закупки" })).toHaveAttribute(
      "href",
      "#process-comparison",
    );
    const example = container.querySelector("#process-comparison");
    expect(example).toHaveTextContent("Пример закупки");
    expect(example).toHaveTextContent("12 т арматуры");
    const amounts = container.querySelectorAll("#process-comparison dd h3");
    expect(Array.from(amounts, (amount) => amount.textContent)).toEqual([
      "624 000 ₽",
      "612 000 ₽",
      "12 000 ₽",
    ]);
    expect(example).toHaveTextContent("Поставщика выбирает сотрудник");
    expect(
      screen.getByRole("link", { name: "Запросить демонстрацию" }),
    ).toHaveAttribute("href", "#contact-form");
    expect(container.querySelector("#contact-form")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /Стоимость пакета «Снабжение и склад»/ }),
    ).toHaveAttribute("href", "/pricing");
    expect(screen.queryByText(/доказательств/i)).not.toBeInTheDocument();
  });

  it("keeps the secondary actions of other landing pages", () => {
    const { rerender } = render(<SeoClusterPage pageKey="site-requests" />);
    expect(
      screen.getByRole("link", { name: "Смотреть все решения" }),
    ).toHaveAttribute("href", "/solutions");
    expect(screen.queryByText(/Стоимость пакета «Снабжение и склад»/)).toBeNull();
    rerender(<SeoClusterPage pageKey="general-work-journal" />);
    expect(
      screen.getByRole("link", { name: "Посмотреть журнал" }),
    ).toHaveAttribute("href", "#journal-interface");
  });

  it.each([
    ["handover-acceptance", "Как закрыть замечание", "помещении 204"],
    ["change-control", "Пример запроса RFI", "RFI-014"],
    ["construction-crm", "Пример сделки", "Карточка сделки"],
    ["pto-software", "Пример проверки комплекта", "трубопровода"],
    ["construction-safety", "Что указать в наряде", "Наряд-допуск"],
    ["estimates", "Как собрать смету", "Проверьте позиции"],
  ])("ведёт из первого экрана к примеру на %s", (pageKey, name, content) => {
    const { container } = render(<SeoClusterPage pageKey={pageKey} />);
    const href = screen.getByRole("link", { name }).getAttribute("href")!;
    expect(container.querySelector(href)).toHaveTextContent(content);
    expect(container.querySelector("#compare-offers")).toBeNull();
  });

  it("uses verifiable process properties instead of result promises", () => {
    const processEvidence =
      /карточ|запис|статус|ответствен|связь|связыва|истори|маршрут|объект|документ|рол|заяв|предлож|верс|комплект|инструктаж|предписан|дефект|провер|зон|перечень|смен|техник|наряд|выработ|запрос|изменен|лимит|справочник|сигнал|решен|кандидат|потребност|приглашен|контрагент|платеж|счет|факт|данн|черт[её]ж|несоответств|допработ|расценк|ведомост|каталог|объ[её]м|планов/iu;
    const uncoveredMetrics: string[] = [];
    for (const page of Object.values(marketingSeoLandingPages)) {
      const comparisonText = [
        page.processComparison.title,
        page.processComparison.description,
        page.processComparison.note,
        ...page.processComparison.metrics.flatMap((metric) => [
          metric.value,
          metric.label,
          metric.description,
        ]),
      ].join(" ");

      expect(comparisonText).not.toMatch(
        /в тот же день|сильно (?:ниже|меньше)|минуты|до срыва срока|раньше заметен|ежедневный контроль|сразу с объекта|готовятся быстрее|видны быстрее|риск.{0,30}ниже|скорост.{0,30}выше|нагрузк.{0,30}ниже/iu,
      );

      for (const metric of page.processComparison.metrics) {
        const metricText = [metric.value, metric.label, metric.description].join(" ");
        if (!processEvidence.test(metricText)) {
          uncoveredMetrics.push(`${page.path}: ${metricText}`);
        }
      }
    }
    expect(uncoveredMetrics).toEqual([]);
  });
});
