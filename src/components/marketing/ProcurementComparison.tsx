import { useState } from "react";
import { trackYandexEvent } from "@/components/analytics/YandexMetrika";

const example = { tons: "12", priceA: "50000", priceB: "51000", freightA: "24000", freightB: "0" };
type Field = keyof typeof example;

const labels: Record<Field, string> = {
  tons: "Количество, т",
  priceA: "Цена А за тонну, ₽",
  priceB: "Цена Б за тонну, ₽",
  freightA: "Доставка А, ₽",
  freightB: "Доставка Б, ₽",
};

function parseField(key: Field, input: string) {
  const scale = key === "tons" ? 3 : 2;
  const [whole, fraction = ""] = input.trim().replace(",", ".").split(".");
  if (!/^\s*(?:\d+|\d{1,3}(?:[ \u00a0\u202f]\d{3})+)(?:[.,]\d+)?\s*$/.test(input)
    || fraction.length > scale) return null;
  const units = Number(whole.replace(/\s/g, "") + fraction.padEnd(scale, "0"));
  if (units > (key === "tons" ? 10_000_000 : 100_000_000)
    || (units === 0 && !key.startsWith("freight"))) return null;
  return units;
}

const money = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 2 });
const rubles = (kopecks: number) => money.format(kopecks / 100) + " ₽";

export default function ProcurementComparison() {
  const [values, setValues] = useState(example);
  const kg = parseField("tons", values.tons);
  const priceA = parseField("priceA", values.priceA);
  const priceB = parseField("priceB", values.priceB);
  const freightA = parseField("freightA", values.freightA);
  const freightB = parseField("freightB", values.freightB);
  const total = (price: number | null, freight: number | null) =>
    kg !== null && price !== null && freight !== null
      ? Math.round((kg * price) / 1000) + freight
      : null;
  const a = total(priceA, freightA);
  const b = total(priceB, freightB);

  const field = (key: Field) => {
    const invalid = parseField(key, values[key]) === null;
    return (
      <label>
        <span>{labels[key]}</span>
        <input
          className="ym-disable-keys"
          type="text"
          inputMode="decimal"
          autoComplete="off"
          maxLength={18}
          value={values[key]}
          aria-invalid={invalid}
          aria-describedby={invalid ? "comparison-limits" : undefined}
          onChange={(event) => setValues({ ...values, [key]: event.target.value })}
        />
      </label>
    );
  };

  return (
    <section id="compare-offers" aria-labelledby="compare-title" className="most-offers">
      <h2 id="compare-title" className="most-scenario-record-title">Сравните два предложения с доставкой</h2>
      <p className="most-scenario-record-description">
        Умножьте цену тонны на объём партии и прибавьте доставку до объекта.
        Укажите цены на одинаковых условиях по НДС. Если доставка уже включена, поставьте 0.
        Сроки и условия оплаты сравните отдельно.
      </p>
      <div className="most-offers-inputs ym-hide-content">
        {field("tons")}
        <div>{field("priceA")}{field("freightA")}</div>
        <div>{field("priceB")}{field("freightB")}</div>
      </div>
      <output className="most-offers-result ym-hide-content" aria-live="polite">
        {a !== null && b !== null ? (
          <>
            <span>А — {rubles(a)} · Б — {rubles(b)}</span>
            <strong>{a === b ? "Стоимость одинакова" : `${a < b ? "А" : "Б"} дешевле на ${rubles(Math.abs(a - b))}`}</strong>
          </>
        ) : (
          <span id="comparison-limits">
            Проверьте выделенные поля. Объём от 0,001 до 10 000 т, цена от 0,01 ₽, доставка от 0 ₽.
            Суммы указывайте до 1 000 000 ₽ с точностью до копейки.
          </span>
        )}
      </output>
      <div className="most-offers-actions">
        <button type="button" onClick={() => setValues(example)}>Вернуть пример</button>
        <a
          className="most-text-link"
          href="#contact-form"
          onClick={() => trackYandexEvent("procurement_demo_click")}
        >
          Обсудить согласование закупки в МОСТ
        </a>
      </div>
    </section>
  );
}
