import { useEffect, useState } from "react";
import { ArrowDownIcon, PlusIcon } from "@heroicons/react/24/outline";
import ContactForm from "@/components/landing/ContactForm";
import {
  MarketingLink,
  PageHero,
} from "@/components/marketing/MarketingPrimitives";
import {
  getCommercialBillingPeriods,
  commercialPackages,
  commercialTerms,
  freeFoundationOffer,
  fullSuiteOffer,
  getCommercialPeriodPrice,
  getCommercialSelection,
  marketingSeo,
  type CommercialPricingPeriod,
} from "@/data/marketingRegistry";
import useAnalytics from "@/hooks/useAnalytics";
import { useSEO } from "@/hooks/useSEO";
import { useNewYearOffer } from "@/hooks/useNewYearOffer";
import { serializeCommercialIntent } from "@/utils/commercialIntent";
import "@/styles/marketing-pricing.css";

const formatPrice = (value: number) => `${value.toLocaleString("ru-RU")} ₽`;

const PricingPage = () => {
  const newYear = useNewYearOffer();
  const periods = getCommercialBillingPeriods(newYear);
  const [periodId, setPeriodId] = useState<CommercialPricingPeriod["id"]>("30_days");
  const billingPeriod = periods.find((period) => period.id === periodId) ?? periods[0];
  const [selectedPackageSlugs, setSelectedPackageSlugs] = useState<Set<string>>(
    new Set(),
  );

  useSEO({ ...marketingSeo.pricing, type: "website" });
  const { trackPageView, trackPricingView } = useAnalytics();

  useEffect(() => {
    trackPageView("marketing_commercial_packages");
    trackPricingView("package_constructor");
  }, [trackPageView, trackPricingView]);

  const selection = getCommercialSelection(Array.from(selectedPackageSlugs));
  const entryPackage = commercialPackages.find(
    (item) => item.slug === commercialTerms.entrySlug,
  );
  const entryPrice = entryPackage?.price ?? 0;
  const selectionPrice = getCommercialPeriodPrice(
    selection.total,
    billingPeriod,
    selection.selectedSlugs.includes(commercialTerms.entrySlug) ? entryPrice : 0,
  );
  const suitePrice = getCommercialPeriodPrice(fullSuiteOffer.price, billingPeriod);
  const separateSuitePrice = getCommercialPeriodPrice(
    fullSuiteOffer.separatePrice,
    billingPeriod,
    entryPrice,
  );
  const intent = serializeCommercialIntent(selection.selectedSlugs);
  const registrationHref = intent
    ? `/register?packages=${intent}`
    : "/register";

  const contourPackages = commercialPackages.filter(
    (item) => item.slug !== commercialTerms.entrySlug,
  );

  const togglePackage = (slug: string) => {
    setSelectedPackageSlugs((current) => {
      const next = new Set(current);
      if (slug === commercialTerms.entrySlug) {
        if (next.has(slug)) return new Set();
        next.add(slug);
        return next;
      }
      if (next.has(slug)) {
        next.delete(slug);
        return next;
      }
      next.add(commercialTerms.entrySlug);
      next.add(slug);
      return next;
    });
  };

  return (
    <div
      className={`marketing-page-shell ${selection.selectedPackages.length > 0 ? "has-package-selection" : ""}`}
    >
      <PageHero
        eyebrow="Тарифы"
        title="Начните бесплатно. Платите за нужные задачи."
        description="Создайте организацию и пригласите команду. Для управления работами, снабжением и финансами выберите подходящие пакеты. Все цены — за одну организацию. Оплачивайте 30 дней, 6 или 12 месяцев."
        actions={[
          { label: "Создать организацию", href: "/register", primary: true },
          { label: "Рассчитать стоимость", href: "#constructor" },
        ]}
        nav={[
          { label: "Бесплатная основа", href: "#foundation" },
          { label: "Пакеты", href: "#constructor" },
          { label: "Полный комплект", href: "#full-suite" },
          { label: "Условия", href: "#terms" },
          { label: "Для группы компаний", href: "#corporate" },
        ]}
      />

      <section
        id="foundation"
        className="most-content-section most-content-tint"
      >
        <div className="most-container most-pricing-foundation">
          <div>
            <h2>Бесплатная основа МОСТ</h2>
            <p>{freeFoundationOffer.description}</p>
          </div>
          <div className="most-pricing-foundation-price">
            <strong>{formatPrice(freeFoundationOffer.price)}</strong>
            <span>без ограничения пробным периодом</span>
          </div>
          <div>
            <ul>
              {freeFoundationOffer.includes.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <p>{freeFoundationOffer.limitsNote}</p>
          </div>
        </div>
      </section>

      <section id="constructor" className="most-content-section">
        <div className="most-container">
          <div className="most-content-lead">
            <h2>Какие задачи будете вести в МОСТ?</h2>
            <p>
              Бесплатная основа уже включена. Рабочий вход можно попробовать{" "}
              {commercialTerms.trialHours / 24} дня без банковской карты.
              Контур пробуется один раз, когда рабочий вход уже оплачен.
            </p>
          </div>
          <fieldset
            className="most-billing-periods"
            aria-describedby="billing-period-note"
          >
            <legend>Период оплаты</legend>
            <div className="most-billing-period-options">
              {periods.map((period) => (
                <label
                  key={period.id}
                  className={billingPeriod.id === period.id ? "is-selected" : ""}
                >
                  <input
                    type="radio"
                    name="billing-period"
                    value={period.id}
                    checked={billingPeriod.id === period.id}
                    onChange={() => setPeriodId(period.id)}
                  />
                  <span>{period.label}</span>
                  <span className="most-billing-period-discount">
                    {period.discountPercent === 0
                      ? "Без скидки"
                      : period.id === "30_days"
                        ? `${period.discountPercent}% на «Рабочий вход»`
                        : `Скидка ${period.discountPercent}%`}
                  </span>
                </label>
              ))}
            </div>
            <p id="billing-period-note">
              {newYear ? (
                <>
                  По 10 января 2027 года включительно (МСК) скидка на 30 дней
                  действует только на «Рабочий вход». На 6 и 12 месяцев — на весь
                  набор или полный комплект. Скидки не суммируются. При подключении
                  и продлении вручную скидка применится автоматически. Дополнительные
                  ресурсы, автопродление и докупка до конца срока — по обычным ценам.
                </>
              ) : (
                <>Цены ниже — за весь выбранный срок при оплате сразу.
                  Скидка действует на рабочий вход, контуры и полный комплект.</>
              )}
            </p>
          </fieldset>
          <div className="most-package-constructor">
            <fieldset className="most-package-options">
              <legend className="sr-only">Выбор рабочего входа и контуров</legend>
              <div className="most-package-option is-locked" aria-disabled="true">
                <span className="most-package-copy">
                  <strong>Бесплатная основа</strong>
                  <span>Организация, люди, проекты, договоры и отчёты. Этот слой не отключается.</span>
                </span>
                <span className="most-package-price">
                  <strong>0 ₽</strong>
                  <span>всегда</span>
                </span>
              </div>
              {entryPackage ? (
                <label
                  className={`most-package-option is-entry ${selectedPackageSlugs.has(entryPackage.slug) ? "is-selected" : ""}`}
                >
                  <input
                    type="checkbox"
                    checked={selectedPackageSlugs.has(entryPackage.slug)}
                    onChange={() => togglePackage(entryPackage.slug)}
                    aria-label={entryPackage.name}
                  />
                  <span className="most-package-copy">
                    <span className="most-package-kicker">Платный минимум</span>
                    <strong>{entryPackage.name}</strong>
                    <span>{entryPackage.description}</span>
                    <span className="most-package-includes">
                      {entryPackage.highlights.join(" · ")}
                    </span>
                  </span>
                  <span className="most-package-price">
                    {newYear && billingPeriod.id === "30_days" && (
                      <s>{formatPrice(entryPrice)}</s>
                    )}
                    <strong>{formatPrice(getCommercialPeriodPrice(entryPrice, billingPeriod, entryPrice).price)}</strong>
                    <span>за {billingPeriod.label}</span>
                  </span>
                </label>
              ) : null}
              {contourPackages.map((item) => (
                <label
                  key={item.slug}
                  className={`most-package-option ${selectedPackageSlugs.has(item.slug) ? "is-selected" : ""}`}
                >
                  <input
                    type="checkbox"
                    checked={selectedPackageSlugs.has(item.slug)}
                    onChange={() => togglePackage(item.slug)}
                    aria-label={item.name}
                  />
                  <span className="most-package-copy">
                    <strong>{item.name}</strong>
                    <span>{item.description}</span>
                    <span className="most-package-includes">
                      {item.highlights.join(" · ")}
                    </span>
                  </span>
                  <span className="most-package-price">
                    <strong>{formatPrice(getCommercialPeriodPrice(item.price, billingPeriod).price)}</strong>
                    <span>за {billingPeriod.label}</span>
                  </span>
                </label>
              ))}
            </fieldset>

            <aside
              id="package-summary"
              className="most-package-summary"
              aria-labelledby="selection-title"
            >
              <h3 id="selection-title">Ваш набор</h3>
              <div
                className="most-package-total"
                aria-live="polite"
                aria-atomic="true"
              >
                <span>
                  Выбрано пакетов: {selection.selectedPackages.length} из{" "}
                  {commercialPackages.length}
                </span>
                <strong>{formatPrice(selectionPrice.price)}</strong>
                <span>за организацию / {billingPeriod.label}</span>
                {selectionPrice.savings > 0 ? (
                  <>
                    <span>Без скидки — {formatPrice(selectionPrice.regularPrice)}</span>
                    <span className="most-period-savings">
                      {billingPeriod.id === "30_days"
                        ? `${billingPeriod.discountPercent}% на «Рабочий вход»`
                        : `Скидка ${billingPeriod.discountPercent}%`} — экономия{" "}
                      {formatPrice(selectionPrice.savings)}
                    </span>
                  </>
                ) : null}
              </div>
              {selection.selectedPackages.length > 0 ? (
                <ul className="most-package-selected">
                  {selection.selectedPackages.map((item) => (
                    <li key={item.slug}>
                      <span>{item.name}</span>
                      <span>{formatPrice(getCommercialPeriodPrice(
                        item.price, billingPeriod, item.slug === commercialTerms.entrySlug ? entryPrice : 0,
                      ).price)}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p>
                  Бесплатная основа уже доступна. Дополнительные пакеты можно
                  выбрать сейчас или позже.
                </p>
              )}
              {selection.recommendFullSuite ? (
                <div className="most-package-recommendation" role="status">
                  <strong>Сравните с полным комплектом</strong>
                  <p>
                    Рабочий вход и шесть контуров стоят{" "}
                    {formatPrice(suitePrice.price)} за {billingPeriod.label}. Ваш выбор
                    сохранён.
                  </p>
                  <MarketingLink href="#full-suite" className="most-text-link">
                    Посмотреть условия{" "}
                    <span aria-hidden="true">
                      <ArrowDownIcon className="most-icon" />
                    </span>
                  </MarketingLink>
                </div>
              ) : null}
              <MarketingLink
                href={registrationHref}
                className="most-button most-button-orange"
              >
                {selection.selectedPackages.length > 0
                  ? "Продолжить с этим набором"
                  : "Создать организацию"}
              </MarketingLink>
              <p className="most-package-note">
                Подключение и выбор периода оплаты — в личном кабинете после регистрации.
              </p>
            </aside>
          </div>
        </div>
      </section>

      {selection.selectedPackages.length > 0 ? (
        <div className="most-package-mobile-summary">
          <span>
            <strong>{formatPrice(selectionPrice.price)}</strong> / {billingPeriod.label}
          </span>
          <MarketingLink href="#package-summary" className="most-text-link">
            К набору ({selection.selectedPackages.length}){" "}
            <span aria-hidden="true">
              <ArrowDownIcon className="most-icon" />
            </span>
          </MarketingLink>
        </div>
      ) : null}

      <section id="full-suite" className="most-page-closing">
        <div className="most-container">
          <div className="most-cta-panel is-dark most-full-suite">
            <div>
              <h2>Рабочий вход и шесть контуров. Одна стоимость.</h2>
              <p>
                По отдельности за {billingPeriod.label} —{" "}
                {formatPrice(separateSuitePrice.price)} с учётом выбранного периода.
                Полный комплект экономит ещё{" "}
                {formatPrice(separateSuitePrice.price - suitePrice.price)}.
              </p>
            </div>
            <div className="most-full-suite-price">
              <strong>{formatPrice(suitePrice.price)}</strong>
              <span>за организацию / {billingPeriod.label}</span>
              {suitePrice.savings > 0 ? (
                <span>
                  Скидка {billingPeriod.discountPercent}% за срок — экономия{" "}
                  {formatPrice(suitePrice.savings)}
                </span>
              ) : null}
              <MarketingLink
                href="/register?packages=full-suite"
                className="most-button most-button-orange"
              >
                Выбрать полный комплект
              </MarketingLink>
            </div>
          </div>
        </div>
      </section>

      <section id="terms" className="most-content-section most-content-tint">
        <div className="most-container most-capabilities-layout">
          <div className="most-content-lead">
            <h2>Перед подключением</h2>
            <p>Как попробовать пакеты, оплатить доступ и продлить его.</p>
          </div>
          <div className="most-capability-details">
            <details open>
              <summary>
                Что входит в пробный период?
                <span aria-hidden="true">
                  <PlusIcon className="most-icon" />
                </span>
              </summary>
              <p>
                Рабочий вход можно один раз попробовать {commercialTerms.trialHours / 24}{" "}
                дня без банковской карты. Контур пробуется один раз и только
                после оплаты рабочего входа. Пробный вход не открывает контуры.
              </p>
            </details>
            <details>
              <summary>
                На какой срок подключается пакет?
                <span aria-hidden="true">
                  <PlusIcon className="most-icon" />
                </span>
              </summary>
              <p>
                Выберите 30 дней, 6 или 12 календарных месяцев.{" "}
                {newYear && `На 30 дней скидка ${periods[0].discountPercent}% действует только на «Рабочий вход». `}
                При оплате
                за 6 месяцев скидка {periods[1].discountPercent}%, за 12 месяцев — {periods[2].discountPercent}%. Весь срок
                оплачивается сразу. Если добавить пакет в
                середине текущего периода, сумма рассчитывается за оставшееся
                время. После оплаты новый доступ активируется на выбранный срок.
                При продлении подписки срок добавляется к концу оплаченного периода.
                Итоговая стоимость и дата продления показаны в личном
                кабинете перед оплатой.
              </p>
            </details>
            <details>
              <summary>
                Что произойдёт, если задержать оплату?
                <span aria-hidden="true">
                  <PlusIcon className="most-icon" />
                </span>
              </summary>
              <p>
                Если включено автопродление и сохранён способ оплаты, при
                неуспешном списании предусмотрено до {commercialTerms.graceDays}{" "}
                дней на оплату. Без автопродления или сохранённого способа
                оплаты пакет может приостановиться в конце оплаченного периода.
                Поздняя оплата не переносит расчётную дату.
              </p>
            </details>
            <details>
              <summary>
                Полный комплект подключится автоматически?
                <span aria-hidden="true">
                  <PlusIcon className="most-icon" />
                </span>
              </summary>
              <p>
                Нет. Даже если вы выбрали много отдельных пакетов, состав набора
                остаётся прежним. Полный комплект нужно выбрать самостоятельно.
              </p>
            </details>
          </div>
        </div>
      </section>

      <section id="corporate" className="most-content-section">
        <div className="most-container most-content-columns">
          <div>
            <h2>Несколько организаций или особые требования?</h2>
            <p>
              Для группы компаний отдельно обсудим структуру доступа, сводную
              отчётность, перенос данных и обучение сотрудников.
            </p>
          </div>
          <div>
            <h3>Условия под вашу структуру</h3>
            <p>
              Согласуем необходимые интеграции, требования к входу в систему и
              поддержке. Состав работ и стоимость определяются до подключения;
              они не включены автоматически в цену полного комплекта.
            </p>
            <MarketingLink href="#contact" className="most-text-link">
              Обсудить условия{" "}
              <span aria-hidden="true">
                <ArrowDownIcon className="most-icon" />
              </span>
            </MarketingLink>
          </div>
        </div>
      </section>

      <section id="contact" className="most-content-section most-content-tint">
        <div className="most-container most-content-columns">
          <div>
            <h2>Поможем выбрать пакеты.</h2>
            <p>
              Расскажите, какие задачи хотите вести в МОСТ и сколько организаций
              участвует в работе. Разберём состав пакетов на демонстрации.
            </p>
          </div>
          <ContactForm variant="compact" className="most-contact-form" />
        </div>
      </section>
    </div>
  );
};

export default PricingPage;
