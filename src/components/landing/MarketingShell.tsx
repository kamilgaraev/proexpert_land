import type { ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { ArrowRightIcon } from "@heroicons/react/24/outline";
import { useNewYearOffer } from "@/hooks/useNewYearOffer";
import { newYearDiscounts } from "@/data/marketing/newYearOffer";
import Navbar from "./Navbar";
import MarketingScrollbar from "./MarketingScrollbar";
import Footer from "./Footer";
import CookieBanner from "@/components/marketing/CookieBanner";
import "@/styles/marketing.css";

interface MarketingShellProps {
  children: ReactNode;
}

const MarketingShell = ({ children }: MarketingShellProps) => {
  const newYear = useNewYearOffer();
  const { pathname } = useLocation();
  const pricing = pathname === "/pricing";
  return (
    <div className="most-marketing flex min-h-[100svh] flex-col" data-new-year={newYear || undefined}>
      <a className="most-skip-link" href="#main-content">
        Перейти к содержимому
      </a>
      {newYear && (pathname === "/" || pricing) && (
        <a className="most-new-year" href={pricing ? "#constructor" : "/pricing#constructor"}>
          <strong>Новогодние скидки</strong>
          <span className="most-new-year-terms">
            <span><b>{newYearDiscounts.entry}%</b> на «Рабочий вход» за 30 дней</span>
            <span><b>{newYearDiscounts.halfYear}%</b> на полгода и <b>{newYearDiscounts.year}%</b> на год</span>
          </span>
          <span className="most-new-year-date">По 10 января <ArrowRightIcon aria-hidden="true" /></span>
        </a>
      )}
      <Navbar />
      <main id="main-content" className="flex-grow" tabIndex={-1}>
        {children}
      </main>
      <Footer />
      <CookieBanner />
      <MarketingScrollbar />
    </div>
  );
};

export default MarketingShell;
