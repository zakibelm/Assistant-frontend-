import React, { useState, useRef, useEffect } from "react";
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
import { APP_VERSION } from "./constants";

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
  const [recu, setRecu] = useState<{
    lignes: number;
    type: DocumentType;
    heure: string;
  } | null>(null);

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
      numero: "1",
      titre: "Bordereau TCT",
      action: "Ouvrir un bordereau TCT",
      detail: "Tournées, véhicules et affectations",
      champs: "17 champs : tournée, horaires, véhicule, employé, autorisations, adresses",
      icone: FileText,
    },
    {
      type: DocumentType.OLYMEL,
      numero: "2",
      titre: "Assignations OLYMEL",
      action: "Ouvrir les assignations OLYMEL",
      detail: "Horaires et assignations de transport",
      champs: "9 champs : semaine, jour, date, début, fin, durée, chauffeur, véhicule, notes",
      icone: Layers,
    },
  ];

  if (isAuthLoading)
    return (
      <div className="ecran-attente" role="status">
        <Loader2 className="spin" size={24} aria-hidden="true" />
        <span>Ouverture de votre espace…</span>
      </div>
    );
  if (!session) return <Auth />;

  return (
    <Layout
      activeSection={activeSection}
      setActiveSection={navigate}
      navigationDisabled={isExtracting}
    >
      <div className="feuille-travail">
        {activeSection === "dashboard" && (
          <>
            <header className="titre-page entree">
              <p className="titre-date">{aujourdhui}</p>
              <h1>Bordereaux du jour</h1>
              <p className="titre-sous">
                Choisissez le document à traiter : vous importerez ses images,
                vérifierez les lignes extraites, puis les sauvegarderez.
              </p>
            </header>
            <section aria-labelledby="formats-title" className="choix">
              <h2 id="formats-title" className="choix-titre">
                Quel document souhaitez-vous traiter ?
              </h2>
              <div className="bordereaux">
                {formats.map((f, i) => (
                  <article
                    key={f.type}
                    className="bordereau entree"
                    style={{ "--i": i + 1 } as React.CSSProperties}
                  >
                    <p className="bordereau-numero" aria-hidden="true">
                      Formulaire {f.numero}
                    </p>
                    <h3>{f.titre}</h3>
                    <p className="bordereau-detail">{f.detail}</p>
                    <p className="bordereau-champs">{f.champs}</p>
                    <button
                      className="tampon-bouton"
                      onClick={() => openExtraction(f.type)}
                    >
                      {f.action}
                      <ArrowRight size={17} aria-hidden="true" />
                    </button>
                  </article>
                ))}
              </div>
            </section>
            <section
              className="derniere-action revele"
              aria-labelledby="derniere-titre"
              data-preuve
            >
              <h2 id="derniere-titre">Dernière action de la session</h2>
              {recu ? (
                <div className="recu">
                  <p className="tampon tampon-pose" aria-hidden="true">
                    <span className="tampon-mot">Enregistré</span>
                    <span>
                      {recu.lignes} ligne{recu.lignes > 1 ? "s" : ""} · {recu.type}
                    </span>
                    <span>{recu.heure}</span>
                  </p>
                  <p className="recu-texte">
                    {recu.lignes} ligne{recu.lignes > 1 ? "s" : ""}{" "}
                    {recu.type} enregistrée{recu.lignes > 1 ? "s" : ""} à{" "}
                    {recu.heure}.
                  </p>
                </div>
              ) : (
                <p className="recu-vide">
                  Aucun bordereau enregistré pendant cette session.
                </p>
              )}
            </section>
          </>
        )}
        {(activeSection === "tct" || activeSection === "olymel") && (
          <>
            <header className="titre-page titre-page-compact entree">
              <p className="titre-date">
                Bordereau {docType}
                {result ? ` · ${result.rows.length} ligne${result.rows.length > 1 ? "s" : ""}` : ""}
              </p>
              <h1>
                {result
                  ? "Vérifiez les lignes extraites"
                  : "Importez les images du document"}
              </h1>
              <p className="titre-sous">
                {result
                  ? "Relisez les lignes avant de les exporter ou de les sauvegarder."
                  : "Ajoutez une ou plusieurs images de vos documents."}
              </p>
            </header>
            <div className="etapes-ligne">
            <ol className="etapes" aria-label="Progression du traitement">
              <li className={!result ? "en-cours" : "fait"}>
                <span aria-hidden="true">1</span> Documents
              </li>
              <li className={isExtracting ? "en-cours" : result ? "fait" : ""}>
                <span aria-hidden="true">2</span> Extraction
              </li>
              <li className={result ? "en-cours" : ""}>
                <span aria-hidden="true">3</span> Vérification
              </li>
            </ol>
            {result && (
              <button
                className="bouton-secondaire"
                onClick={() => {
                  setFiles([]);
                  setResult(null);
                  setError(null);
                }}
              >
                Nouvelle session <ArrowRight size={16} aria-hidden="true" />
              </button>
            )}
            </div>
            {!result ? (
              <div className="import">
                <section
                  className="import-pieces"
                  aria-labelledby="files-title"
                >
                  <h2 id="files-title" className="section-titre">
                    Pièces jointes{" "}
                    <span className="compte">{files.length}</span>
                  </h2>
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
                    className="depot"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isExtracting}
                  >
                    <Upload size={22} aria-hidden="true" />
                    <strong>
                      {files.length
                        ? "Ajouter des documents"
                        : "Importer vos documents"}
                    </strong>
                    <span>Images (photo ou numérisation), plusieurs à la fois</span>
                  </button>
                  {files.length > 0 && (
                    <ul className="pieces">
                      {files.map((f) => (
                        <li key={f.id} className={`piece ${f.status}`}>
                          <img
                            src={f.preview}
                            alt={`Aperçu de ${f.file.name}`}
                          />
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
                  )}
                </section>
                <aside className="recapitulatif" aria-labelledby="recap-titre">
                  <h2 id="recap-titre" className="section-titre">
                    Récapitulatif
                  </h2>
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
                    className="tampon-bouton pleine-largeur"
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
                  {error && (
                    <>
                      <div className="notice error" role="alert">
                        <AlertCircle size={17} aria-hidden="true" />
                        <span>{error}</span>
                      </div>
                      <p className="aide">
                        Si toutes les images échouent, la configuration de
                        l’extraction est peut-être incomplète : voir l’onglet
                        Paramètres.
                      </p>
                    </>
                  )}
                </aside>
              </div>
            ) : (
              <DataView
                data={result.rows}
                docType={result.docType}
                onSave={(rows) => {
                  setRecu({
                    lignes: rows.length,
                    type: result.docType,
                    heure: new Intl.DateTimeFormat("fr-CA", {
                      hour: "2-digit",
                      minute: "2-digit",
                    }).format(new Date()),
                  });
                  setActiveSection("dashboard");
                }}
              />
            )}
          </>
        )}
        {activeSection === "settings" && (
          <>
            <header className="titre-page titre-page-compact entree">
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
                  <dt>Version</dt>
                  <dd>ADT · v{APP_VERSION}</dd>
                </div>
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
