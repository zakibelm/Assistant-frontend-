import React, { useState, useRef, useEffect } from "react";
import { flushSync } from "react-dom";
import {
  Upload,
  AlertCircle,
  Loader2,
  X,
  CheckCircle2,
  ArrowRight,
  FileText,
  Layers,
} from "lucide-react";
import Layout from "./components/Layout";
import DataView from "./components/DataView";
import Auth from "./components/Auth";
import { DocumentType, ExtractionResult, ExtractionRow } from "./types";
import { extractDataWithGemini } from "./services/geminiService";
import { supabase } from "./services/supabaseService";

interface FileState {
  file: File;
  preview: string;
  id: string;
  status: "pending" | "processing" | "completed" | "error";
  progress: number;
}

const App: React.FC = () => {
  const [session, setSession] = useState<any>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [activeSection, setActiveSection] = useState("dashboard");
  const [docType, setDocType] = useState<DocumentType>(DocumentType.TCT);

  const [files, setFiles] = useState<FileState[]>([]);
  const [isExtracting, setIsExtracting] = useState(false);
  const [result, setResult] = useState<ExtractionResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Présentation seulement : le reçu de la dernière sauvegarde, affiché sur la vue d'ensemble.
  const [recus, setRecus] = useState<
    { lignes: number; type: DocumentType; heure: string }[]
  >([]);

  useEffect(() => {
    const initAuth = async () => {
      try {
        const {
          data: { session: currentSession },
        } = await supabase.auth.getSession();
        setSession(currentSession);
      } catch (err) {
        console.error(err);
      } finally {
        setIsAuthLoading(false);
      }
    };
    initAuth();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, newSession) =>
      setSession(newSession),
    );
    return () => subscription.unsubscribe();
  }, []);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(e.target.files || []) as File[];
    if (selectedFiles.length > 0) {
      setError(null);
      setResult(null);
      selectedFiles.forEach((file) => {
        const reader = new FileReader();
        reader.onload = (event) => {
          // Fix: Ensure result is treated as a string before using it
          const resultString = event.target?.result as string;
          if (resultString) {
            setFiles((prev) => [
              ...prev,
              {
                file,
                preview: resultString,
                id: Math.random().toString(36).substr(2, 9),
                status: "pending",
                progress: 0,
              },
            ]);
          }
        };
        reader.readAsDataURL(file);
      });
    }
  };

  const removeFile = (id: string) =>
    setFiles((prev) => prev.filter((f) => f.id !== id));

  const handleExtraction = async () => {
    if (files.length === 0 || isExtracting) return;

    setIsExtracting(true);
    setError(null);

    try {
      const extractionPromises = files.map(async (fileObj) => {
        setFiles((prev) =>
          prev.map((f) =>
            f.id === fileObj.id
              ? { ...f, status: "processing", progress: 10 }
              : f,
          ),
        );

        try {
          // Simulation de progression pour l'UX car le modèle Pro est plus lent
          const progressInterval = setInterval(() => {
            setFiles((prev) =>
              prev.map((f) => {
                if (
                  f.id === fileObj.id &&
                  f.status === "processing" &&
                  f.progress < 90
                ) {
                  return { ...f, progress: f.progress + 2 };
                }
                return f;
              }),
            );
          }, 500);

          const rows = await extractDataWithGemini(fileObj.preview, docType);

          clearInterval(progressInterval);
          setFiles((prev) =>
            prev.map((f) =>
              f.id === fileObj.id
                ? { ...f, status: "completed", progress: 100 }
                : f,
            ),
          );

          return rows.map((r: any) => ({
            ...r,
            id: Math.random().toString(36).substr(2, 9),
            source_file: fileObj.file.name,
          }));
        } catch (err: any) {
          setFiles((prev) =>
            prev.map((f) =>
              f.id === fileObj.id ? { ...f, status: "error", progress: 0 } : f,
            ),
          );
          return [];
        }
      });

      const allResults = await Promise.all(extractionPromises);
      const flattenedRows = allResults.flat();

      if (flattenedRows.length === 0)
        throw new Error(
          "L'IA n'a trouvé aucune donnée valide. Vérifiez la qualité de l'image.",
        );

      setResult({
        rows: flattenedRows as ExtractionRow[],
        timestamp: new Date().toISOString(),
        modelUsed: "gemini-3-pro-preview",
        docType: docType,
      });
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsExtracting(false);
    }
  };

  const openExtraction = (type: DocumentType) => {
    setDocType(type);
    setActiveSection(type === DocumentType.TCT ? "tct" : "olymel");
    setFiles([]);
    setResult(null);
    setError(null);
  };
  const navigate = (section: string) => {
    if (isExtracting) return;
    const type =
      section === "tct"
        ? DocumentType.TCT
        : section === "olymel"
          ? DocumentType.OLYMEL
          : null;
    if (type && type !== docType) {
      openExtraction(type);
      return;
    }
    setActiveSection(section);
  };
  const labels = {
    pending: "Prêt à extraire",
    processing: "Extraction en cours",
    completed: "Traité",
    error: "Échec du traitement",
  };
  const aujourdhui = new Intl.DateTimeFormat("fr-CA", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date());
  const formats = [
    {
      type: DocumentType.TCT,
      numero: "01",
      titre: "Bordereau TCT",
      detail: "Tournées, véhicules et affectations",
      champs: "17 champs",
    },
    {
      type: DocumentType.OLYMEL,
      numero: "02",
      titre: "Assignations OLYMEL",
      detail: "Horaires et assignations de transport",
      champs: "9 champs",
    },
  ];
  // Présentation seulement : ouvrir un bordereau depuis le sommaire déplie la ligne choisie en
  // en-tête de page (transition de vue). Même appel à openExtraction ; sans transition de vue ou
  // sous mouvement réduit, l'ouverture est directe.
  const ouvrirDepuisSommaire = (type: DocumentType) => {
    const doc = document as any;
    const reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!doc.startViewTransition || reduit) {
      openExtraction(type);
      return;
    }
    document.documentElement.dataset.ouverture = type;
    const t = doc.startViewTransition(() => flushSync(() => openExtraction(type)));
    t.finished.finally(() => delete document.documentElement.dataset.ouverture);
  };

  if (isAuthLoading)
    return (
      <div className="ecran-attente" role="status">
        <Loader2 className="spin" size={24} aria-hidden="true" />
        <span>Ouverture de votre espace…</span>
      </div>
    );
  if (!session) return <Auth />;

  const enTeteBordereau = (
    <header className="titre-page titre-page-compact">
      <p className="titre-date">
        {result
          ? `${result.rows.length} ligne${result.rows.length > 1 ? "s" : ""} à relire`
          : "Nouvelle session"}
      </p>
      <h1 className="bordereau-titre">
        <span className="numero" aria-hidden="true">
          {docType === DocumentType.TCT ? "01" : "02"}
        </span>
        Bordereau {docType}
      </h1>
      <p className="titre-sous">
        {result
          ? "Relisez les lignes avant de les exporter ou de les sauvegarder."
          : "Ajoutez une ou plusieurs images de vos documents."}
      </p>
    </header>
  );

  return (
    <Layout
      activeSection={activeSection}
      setActiveSection={navigate}
      navigationDisabled={isExtracting}
    >
      <div className="feuille-travail">
        {activeSection === "dashboard" && (
          <div className="sommaire-page">
            <section className="sommaire" aria-labelledby="formats-title">
              <p className="titre-date entree">{aujourdhui}</p>
              <h1 id="formats-title" className="entree" style={{ "--i": 1 } as React.CSSProperties}>
                Quel document souhaitez-vous traiter ?
              </h1>
              <ol className="sommaire-liste">
                {formats.map((f, i) => (
                  <li key={f.type} className="entree" style={{ "--i": i + 2 } as React.CSSProperties}>
                    <button
                      className="sommaire-ligne"
                      data-bordereau={f.type}
                      data-demo
                      onClick={() => ouvrirDepuisSommaire(f.type)}
                    >
                      <span className="sommaire-titre">
                        <span className="numero">{f.numero}</span>
                        {f.titre}
                      </span>
                      <span className="sommaire-detail">{f.detail}</span>
                      <span className="sommaire-points" aria-hidden="true" />
                      <span className="sommaire-champs">{f.champs}</span>
                      <ArrowRight size={20} aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ol>
            </section>
            <aside className="recus revele" aria-labelledby="recus-titre" data-preuve>
              <h2 id="recus-titre" className="section-titre">
                Reçus de la session
              </h2>
              {recus.length ? (
                <ol className="recus-liste">
                  {recus.map((r, i) => (
                    <li key={i} className={i === recus.length - 1 ? "nouveau" : undefined}>
                      <strong>{r.heure}</strong>
                      <span>
                        {r.lignes} ligne{r.lignes > 1 ? "s" : ""} {r.type}{" "}
                        enregistrée{r.lignes > 1 ? "s" : ""}
                      </span>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="recu-vide">
                  Chaque sauvegarde laissera ici un reçu : l’heure, le
                  document et le nombre de lignes.
                </p>
              )}
            </aside>
          </div>
        )}
        {(activeSection === "tct" || activeSection === "olymel") && (
          <>
            {enTeteBordereau}
            {!result ? (
              <div className="import-b">
                <div className="bandeau-session">
                  <dl>
                    <div>
                      <dt>Type de document</dt>
                      <dd>{docType}</dd>
                    </div>
                    <div>
                      <dt>Documents importés</dt>
                      <dd>{files.length}</dd>
                    </div>
                    <div>
                      <dt>Traitement</dt>
                      <dd>En parallèle</dd>
                    </div>
                  </dl>
                  <button
                    className="tampon-bouton"
                    disabled={!files.length || isExtracting}
                    onClick={handleExtraction}
                  >
                    {isExtracting ? (
                      <Loader2 size={18} className="spin" aria-hidden="true" />
                    ) : (
                      <FileText size={18} aria-hidden="true" />
                    )}
                    {isExtracting
                      ? "Extraction en cours…"
                      : `Extraire ${files.length ? `(${files.length})` : "les données"}`}
                  </button>
                  <p className="note" role="status">
                    {isExtracting
                      ? "Le temps de traitement dépend du nombre et de la qualité des images."
                      : "Les résultats s’afficheront après le traitement."}
                  </p>
                </div>
                {error && (
                  <div className="erreur-bloc">
                    <div className="notice error" role="alert">
                      <AlertCircle size={17} aria-hidden="true" />
                      <span>{error}</span>
                    </div>
                    <p className="aide">
                      Si toutes les images échouent, la configuration de
                      l’extraction est peut-être incomplète : voir Paramètres.
                    </p>
                  </div>
                )}
                <section className="import-pieces-b" aria-labelledby="files-title">
                  <input
                    type="file"
                    id="source-files"
                    aria-label="Documents source à importer"
                    multiple
                    ref={fileInputRef}
                    className="visually-hidden"
                    accept="image/*"
                    onChange={handleFileChange}
                    disabled={isExtracting}
                  />
                  <button
                    className="depot depot-b"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isExtracting}
                  >
                    <Upload size={26} aria-hidden="true" />
                    <strong>
                      {files.length
                        ? "Ajouter des documents"
                        : "Importer vos documents"}
                    </strong>
                    <span>Images (photo ou numérisation), plusieurs à la fois</span>
                  </button>
                  <h2 id="files-title" className="section-titre">
                    Pièces jointes <span className="compte">{files.length}</span>
                  </h2>
                  {files.length > 0 ? (
                    <ul className="pieces">
                      {files.map((f) => (
                        <li key={f.id} className={`piece ${f.status}`}>
                          <img src={f.preview} alt={`Aperçu de ${f.file.name}`} />
                          <strong title={f.file.name}>{f.file.name}</strong>
                          <span className={`piece-statut ${f.status}`}>
                            {f.status === "processing" && (
                              <Loader2 size={13} className="spin" aria-hidden="true" />
                            )}
                            {f.status === "completed" && (
                              <CheckCircle2 size={13} aria-hidden="true" />
                            )}
                            {labels[f.status]}
                          </span>
                          {!isExtracting && (
                            <button
                              className="bouton-icone"
                              aria-label={`Retirer ${f.file.name}`}
                              onClick={() => removeFile(f.id)}
                            >
                              <X size={17} aria-hidden="true" />
                            </button>
                          )}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="recu-vide">Aucune pièce pour l’instant.</p>
                  )}
                </section>
              </div>
            ) : (
              <>
                <button
                  className="bouton-secondaire nouvelle-session"
                  onClick={() => {
                    setFiles([]);
                    setResult(null);
                    setError(null);
                  }}
                >
                  Nouvelle session <ArrowRight size={16} aria-hidden="true" />
                </button>
                <DataView
                  data={result.rows}
                  docType={result.docType}
                  onSave={(rows) => {
                    setRecus((prev) => [
                      ...prev,
                      {
                        lignes: rows.length,
                        type: result.docType,
                        heure: new Intl.DateTimeFormat("fr-CA", {
                          hour: "2-digit",
                          minute: "2-digit",
                        }).format(new Date()),
                      },
                    ]);
                    setActiveSection("dashboard");
                  }}
                />
              </>
            )}
          </>
        )}
        {activeSection === "settings" && (
          <>
            <header className="titre-page titre-page-compact">
              <p className="titre-date">Votre espace</p>
              <h1>Paramètres</h1>
              <p className="titre-sous">
                Informations sur le fonctionnement de l’extraction.
              </p>
            </header>
            <section className="parametres revele" aria-labelledby="ia-titre">
              <h2 id="ia-titre" className="section-titre">
                Extraction assistée par IA
              </h2>
              <p>
                Le traitement utilise la configuration actuelle de votre
                application. Vérifiez toujours les données extraites avant de
                les sauvegarder.
              </p>
              <dl>
                <div>
                  <dt>Documents pris en charge</dt>
                  <dd>TCT · OLYMEL</dd>
                </div>
                <div>
                  <dt>Formats d’import</dt>
                  <dd>Images</dd>
                </div>
              </dl>
            </section>
          </>
        )}
      </div>
    </Layout>
  );
};

export default App;
