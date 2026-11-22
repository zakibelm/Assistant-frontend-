import React, { useEffect, useState } from "react";
import {
  Check,
  Edit2,
  FileText,
  AlertCircle,
  Loader2,
  Stamp,
} from "lucide-react";
import { TCT_COLUMNS, OLYMEL_COLUMNS } from "../constants";
import { DocumentType, ExtractionRow } from "../types";
import { saveExtractionToSupabase } from "../services/supabaseService";

interface DataViewProps {
  data: ExtractionRow[];
  docType: DocumentType;
  onSave: (data: ExtractionRow[]) => void;
}

const DataView: React.FC<DataViewProps> = ({ data, docType, onSave }) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editedRows, setEditedRows] = useState<ExtractionRow[]>(data);
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<"idle" | "success" | "error">(
    "idle",
  );

  const columns = docType === DocumentType.TCT ? TCT_COLUMNS : OLYMEL_COLUMNS;

  const handleEditChange = (id: string, key: string, value: string) => {
    setEditedRows((prev) =>
      prev.map((row) => (row.id === id ? { ...row, [key]: value } : row)),
    );
  };

  const handleSupabaseSync = async () => {
    setIsSaving(true);
    setSaveStatus("idle");
    try {
      await saveExtractionToSupabase(editedRows, docType);
      setSaveStatus("success");
      setTimeout(() => onSave(editedRows), 1500);
    } catch (err) {
      setSaveStatus("error");
      alert(err instanceof Error ? err.message : "Erreur inconnue");
    } finally {
      setIsSaving(false);
    }
  };

  const handleExportCSV = () => {
    const headers = columns.map((c) => c.label).join(",");
    const rows = editedRows
      .map((row) =>
        columns.map((c) => `"${(row as any)[c.key] || ""}"`).join(","),
      )
      .join("\n");

    const csvContent = "data:text/csv;charset=utf-8," + headers + "\n" + rows;
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `extraction_${docType.toLowerCase()}_${new Date().toISOString().split("T")[0]}.csv`,
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const isEmpty = editedRows.length === 0;
  // Présentation seulement : l'heure du reçu, relevée quand la sauvegarde est confirmée.
  const [heureRecu, setHeureRecu] = useState("");
  useEffect(() => {
    if (saveStatus === "success")
      setHeureRecu(
        new Intl.DateTimeFormat("fr-CA", {
          hour: "2-digit",
          minute: "2-digit",
        }).format(new Date()),
      );
  }, [saveStatus]);
  const champsVides = editedRows.reduce(
    (n, row) => n + columns.filter((c) => !(row as any)[c.key]).length,
    0,
  );

  return (
    <section className="verification" aria-labelledby="results-title" data-preuve>
      <div className="verification-entete">
        <h2 id="results-title" className="section-titre">
          Résultats de l’extraction{" "}
          <span className="compte">{editedRows.length}</span>
        </h2>
        <p className="note">
          Le crayon ouvre une ligne en modification ; les champs vides sont
          soulignés en rouge.
        </p>
      </div>
      {saveStatus === "error" && (
        <p className="notice error" role="alert">
          La sauvegarde a échoué. Vos données restent disponibles dans ce
          tableau.
        </p>
      )}
      <div className="feuille">
        <div className="defilement">
          <div
            className="table-container"
            role="region"
            aria-label="Tableau des données extraites, défilement horizontal disponible"
            tabIndex={0}
          >
            {isEmpty ? (
              <div className="vide">
                <AlertCircle size={28} aria-hidden="true" />
                <h3>Aucune donnée extraite</h3>
                <p>Essayez une image plus lisible.</p>
              </div>
            ) : (
              <table>
                <caption className="visually-hidden">
                  Données extraites des documents {docType}
                </caption>
                <thead>
                  <tr>
                    <th scope="col" className="col-numero">Nº</th>
                    <th scope="col">Document source</th>
                    {columns.map((col) => (
                      <th scope="col" key={col.key}>
                        {col.label}
                      </th>
                    ))}
                    <th scope="col" className="col-action">
                      Modifier
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {editedRows.map((row, idx) => (
                    <tr
                      key={row.id}
                      className={editingId === row.id ? "en-edition" : undefined}
                    >
                      <td className="col-numero">
                        {String(idx + 1).padStart(2, "0")}
                      </td>
                      <td className="col-source" title={(row as any).source_file}>
                        {(row as any).source_file || "Inconnu"}
                      </td>
                      {columns.map((col) => (
                        <td key={col.key}>
                          {editingId === row.id ? (
                            <input
                              type="text"
                              aria-label={`${col.label}, ligne ${idx + 1}`}
                              value={(row as any)[col.key] || ""}
                              onChange={(e) =>
                                handleEditChange(row.id, col.key, e.target.value)
                              }
                            />
                          ) : (
                            <span className="valeur">
                              {(row as any)[col.key] || (
                                <span className="valeur-vide">—</span>
                              )}
                            </span>
                          )}
                        </td>
                      ))}
                      <td className="col-action">
                        <button
                          className="bouton-icone"
                          aria-label={
                            editingId === row.id
                              ? `Terminer la modification de la ligne ${idx + 1}`
                              : `Modifier la ligne ${idx + 1}`
                          }
                          aria-pressed={editingId === row.id}
                          onClick={() =>
                            setEditingId(editingId === row.id ? null : row.id)
                          }
                        >
                          {editingId === row.id ? (
                            <Check size={17} aria-hidden="true" />
                          ) : (
                            <Edit2 size={16} aria-hidden="true" />
                          )}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
          {!isEmpty && (
            <p className="indice-defilement" aria-hidden="true">
              Faites défiler le tableau : {columns.length + 3} colonnes
            </p>
          )}
        </div>
        {saveStatus === "success" && (
          <p className="tampon tampon-pose" aria-hidden="true">
            <span className="tampon-mot">Enregistré</span>
            <span>
              {editedRows.length} ligne{editedRows.length > 1 ? "s" : ""} · {docType}
            </span>
            <span>{heureRecu}</span>
          </p>
        )}
      </div>
      <div className="barre-tampon">
        {saveStatus === "success" ? (
          <p className="notice success" role="status">
            Les données ont été enregistrées.
          </p>
        ) : (
          <p className="barre-resume">
            <strong>
              {editedRows.length} ligne{editedRows.length > 1 ? "s" : ""}
            </strong>{" "}
            · {columns.length} champs ·{" "}
            <span className={champsVides ? "a-verifier" : undefined}>
              {champsVides} champ{champsVides > 1 ? "s" : ""} vide
              {champsVides > 1 ? "s" : ""}
            </span>
          </p>
        )}
        {!isEmpty && (
          <div className="barre-actions">
            <button className="bouton-secondaire" onClick={handleExportCSV}>
              <FileText size={17} aria-hidden="true" /> Exporter CSV
            </button>
            <button
              className="tampon-bouton"
              onClick={handleSupabaseSync}
              disabled={isSaving}
            >
              {isSaving ? (
                <Loader2 size={17} className="spin" aria-hidden="true" />
              ) : saveStatus === "success" ? (
                <Check size={17} aria-hidden="true" />
              ) : (
                <Stamp size={17} aria-hidden="true" />
              )}
              {isSaving
                ? "Sauvegarde…"
                : saveStatus === "success"
                  ? "Enregistré !"
                  : "Sauvegarder"}
            </button>
          </div>
        )}
      </div>
    </section>
  );
};
export default DataView;
