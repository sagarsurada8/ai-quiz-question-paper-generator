import axios from "axios";

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000";

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 120000,
});

export function extractErrorMessage(err, fallback = "An unexpected error occurred.") {
  const detail = err?.response?.data?.detail;
  if (typeof detail === "string" && detail.trim()) {
    return detail;
  }
  if (Array.isArray(detail) && detail.length > 0) {
    return detail.map((d) => d.msg || JSON.stringify(d)).join("; ");
  }
  if (err?.message) {
    return err.message;
  }
  return fallback;
}

export async function getHealth(verifyAi = false) {
  const { data } = await api.get("/api/health", {
    params: { verify_ai: verifyAi },
  });
  return data;
}

export async function getDashboardStats() {
  const { data } = await api.get("/api/dashboard/stats");
  return data;
}

export async function generateQuiz(payload) {
  const { data } = await api.post("/api/quiz/generate", payload);
  return data;
}

export async function regenerateQuiz(payload) {
  const { data } = await api.post("/api/quiz/regenerate", payload);
  return data;
}

export async function saveGeneratedItem(payload) {
  const { data } = await api.post("/api/quiz/save", payload);
  return data;
}

export async function generatePaper(payload) {
  const { data } = await api.post("/api/paper/generate", payload);
  return data;
}

export async function downloadPaperPdf({ itemId = null, kind = "paper", includeAnswers = false, payload }) {
  const response = await api.post(
    "/api/paper/download",
    {
      item_id: itemId,
      kind,
      include_answers: includeAnswers,
      payload,
    },
    { responseType: "blob" }
  );

  const disposition = response.headers["content-disposition"] || "";
  const match = disposition.match(/filename="?([^"]+)"?/i);
  const filename = match?.[1] || `${kind}_${Date.now()}.pdf`;

  triggerBlobDownload(response.data, filename);
  return filename;
}

export async function uploadAndExtractPdf(file, onProgress) {
  const formData = new FormData();
  formData.append("file", file);

  const { data } = await api.post("/api/pdf/upload", formData, {
    headers: { "Content-Type": "multipart/form-data" },
    onUploadProgress: (evt) => {
      if (evt.total && typeof onProgress === "function") {
        onProgress(Math.round((evt.loaded * 100) / evt.total));
      }
    },
  });
  return data;
}

export async function listExtractedPdfs() {
  const { data } = await api.get("/api/pdfs");
  return data.pdfs || [];
}

export async function generateQuizFromPdf({
  file = null,
  pdfId = null,
  subject,
  classLevel = "",
  educationLevel = "",
  difficulty = "Medium",
  questionType = "MCQ",
  numberOfQuestions = 5,
  additionalInstructions = "",
  onProgress,
}) {
  const formData = new FormData();
  if (file) formData.append("file", file);
  if (pdfId !== null && pdfId !== undefined) formData.append("pdf_id", String(pdfId));
  formData.append("subject", subject || "Uploaded Study Material");
  formData.append("class_level", classLevel);
  formData.append("education_level", educationLevel);
  formData.append("difficulty", difficulty);
  formData.append("question_type", questionType);
  formData.append("number_of_questions", String(numberOfQuestions));
  formData.append("additional_instructions", additionalInstructions);

  const { data } = await api.post("/api/pdf/generate-quiz", formData, {
    headers: { "Content-Type": "multipart/form-data" },
    onUploadProgress: (evt) => {
      if (evt.total && typeof onProgress === "function") {
        onProgress(Math.round((evt.loaded * 100) / evt.total));
      }
    },
  });
  return data;
}

export async function getHistory(filters = {}) {
  const { data } = await api.get("/api/history", { params: filters });
  return data;
}

export async function getHistoryItem(id) {
  const { data } = await api.get(`/api/history/${id}`);
  return data;
}

export async function updateHistoryItem(id, payload) {
  const { data } = await api.put(`/api/history/${id}`, payload);
  return data;
}

export async function deleteHistoryItem(id) {
  const { data } = await api.delete(`/api/history/${id}`);
  return data;
}

export async function downloadHistoryItemPdf(id, includeAnswers = false) {
  const response = await api.get(`/api/history/${id}/pdf`, {
    params: { include_answers: includeAnswers },
    responseType: "blob",
  });
  const disposition = response.headers["content-disposition"] || "";
  const match = disposition.match(/filename="?([^"]+)"?/i);
  const filename = match?.[1] || `document_${id}.pdf`;
  triggerBlobDownload(response.data, filename);
  return filename;
}

function triggerBlobDownload(blobData, filename) {
  const blob = new Blob([blobData], { type: "application/pdf" });
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}
