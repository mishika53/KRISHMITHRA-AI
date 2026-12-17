import { jsPDF } from "jspdf";
import type { Diagnosis } from "../types";

/**
 * Generates an offline-ready PDF diagnosis report using verified PAU/ICAR records.
 * Uses Latin/English report sections in jsPDF built-in fonts so output never contains garbled glyphs.
 */
export function downloadDiagnosisPdf(diagnosis: Diagnosis): void {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 16;
  const contentWidth = pageWidth - margin * 2;
  let y = 18;

  const writeWrapped = (text: string, fontSize = 10, bold = false, color: [number, number, number] = [31, 41, 55]) => {
    doc.setFont("helvetica", bold ? "bold" : "normal");
    doc.setFontSize(fontSize);
    doc.setTextColor(...color);
    const lines = doc.splitTextToSize(text, contentWidth);
    for (const line of lines) {
      if (y > 275) {
        doc.addPage();
        y = 18;
      }
      doc.text(line, margin, y);
      y += fontSize * 0.48;
    }
    y += 2;
  };

  // Header Banner
  doc.setFillColor(22, 101, 52);
  doc.rect(0, 0, pageWidth, 28, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(17);
  doc.text("KrishiMitra AI - Crop Diagnosis Report", margin, 13);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.text("Verified Agricultural Advisory (PAU / ICAR Grounded)", margin, 21);

  y = 38;
  writeWrapped(`Report ID: #${diagnosis.id}`, 10, true);
  writeWrapped(`Date: ${new Date(diagnosis.created_at).toLocaleString()}`, 10);
  writeWrapped(`Analysis Mode: ${diagnosis.inference_mode}`, 10);
  writeWrapped(`Confidence Score: ${(diagnosis.confidence_score * 100).toFixed(1)}%`, 10, true, [22, 101, 52]);

  y += 2;
  doc.setDrawColor(220, 252, 231);
  doc.line(margin, y, pageWidth - margin, y);
  y += 6;

  if (!diagnosis.is_confident || !diagnosis.disease) {
    writeWrapped("Result: Low Confidence / Uncertain Classification", 13, true, [180, 83, 9]);
    writeWrapped(
      diagnosis.low_confidence_message ||
        "Unable to confidently identify the disease. Please upload a clearer image or consult an agricultural expert.",
      11
    );
  } else {
    const d = diagnosis.disease;
    writeWrapped(`Crop: ${d.crop_name_en}`, 11, true);
    writeWrapped(`Condition: ${d.name_en} (${d.is_healthy ? "Healthy" : `Severity: ${d.severity_level}`})`, 13, true, [22, 101, 52]);
    if (d.pathogen_name) {
      writeWrapped(`Pathogen / Agent: ${d.pathogen_name}`, 10);
    }

    y += 2;
    writeWrapped("Visual Symptoms", 11, true, [22, 101, 52]);
    writeWrapped(d.symptoms_en, 10);

    writeWrapped("Possible Causes", 11, true, [22, 101, 52]);
    writeWrapped(d.causes_en, 10);

    writeWrapped("Favorable Environmental Conditions", 11, true, [22, 101, 52]);
    writeWrapped(d.environmental_conditions_en, 10);

    const treatments = d.treatments.filter((t) => t.category === "treatment");
    const preventions = d.treatments.filter((t) => t.category !== "treatment");

    if (treatments.length > 0) {
      writeWrapped("Recommended Actions", 11, true, [22, 101, 52]);
      treatments.forEach((t, idx) => writeWrapped(`${idx + 1}. ${t.content_en}`, 10));
    }

    if (preventions.length > 0) {
      writeWrapped("Prevention & Precautions", 11, true, [22, 101, 52]);
      preventions.forEach((t, idx) => writeWrapped(`${idx + 1}. ${t.content_en}`, 10));
    }

    writeWrapped(`Verified Sources: ${d.reference_sources}`, 9.5, false, [75, 85, 99]);
  }

  y += 4;
  writeWrapped(
    "Disclaimer: Always consult your local PAU Krishi Vigyan Kendra (KVK) or Agriculture Development Officer (ADO) before applying any chemical sprays or dosages.",
    9,
    false,
    [107, 114, 128]
  );

  doc.save(`krishimitra-report-${diagnosis.id}.pdf`);
}
