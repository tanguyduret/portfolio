import React from "react";
import { renderToString } from "react-dom/server";
import { LanguageProvider } from "../LanguageContext";
import { PrecisionPortfolio } from "../components/PrecisionPortfolio";
import type { Language } from "../types";

export function renderPortfolio(language: Language) {
  return renderToString(<LanguageProvider initialLanguage={language}><PrecisionPortfolio /></LanguageProvider>);
}
