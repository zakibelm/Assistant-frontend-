// La coquille statique d'index.html (#root) doit être identique au premier rendu d'App (écran de
// chargement) : index.tsx l'adopte par hydrateRoot. Une divergence entre les deux sources échoue ici.
import fs from "fs";
import path from "path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, it, expect, vi } from "vitest";

vi.mock("@sentry/react", () => ({ init: () => {}, captureException: () => {}, ErrorBoundary: ({ children }: any) => children }));

import App from "../App";

// Les chemins d'image diffèrent selon l'outil (./src/… dans le HTML, URL résolue par Vite) : on compare le nom de fichier.
const normaliser = (html: string) => html
  .replace(/src="[^"]*\/([^/"]+)"/g, 'src="$1"')
  .replace(/\s*\/>/g, ">")
  .replace(/\s+/g, " ")
  .trim();

describe("coquille de premier affichage", () => {
  it("index.html et l'écran de chargement d'App ont le même balisage", () => {
    const html = fs.readFileSync(path.resolve(__dirname, "../index.html"), "utf8");
    const racine = html.match(/<div id="root">([\s\S]*)<\/div>\s*<script/);
    expect(racine).not.toBeNull();
    const statique = racine![1];
    const rendu = renderToStaticMarkup(<App />);
    expect(rendu).toContain('class="coquille"');
    expect(normaliser(rendu)).toBe(normaliser(statique));
  });
});
