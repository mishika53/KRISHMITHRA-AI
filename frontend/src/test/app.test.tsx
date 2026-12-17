import { describe, expect, it, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { LanguageProvider } from "../context/LanguageContext";
import { ToastProvider } from "../context/ToastContext";
import { AuthProvider } from "../context/AuthContext";
import { Navbar } from "../components/Navbar";
import { RegisterPage } from "../pages/RegisterPage";
import { LoginPage } from "../pages/LoginPage";
import { DiagnosisResultPage } from "../pages/DiagnosisResultPage";
import { softmax } from "../ml/offlineClassifier";
import type { Diagnosis } from "../types";

vi.mock("../services/api", async () => {
  const actual = await vi.importActual<typeof import("../services/api")>("../services/api");
  return {
    ...actual,
    diseaseApi: {
      listCrops: vi.fn().mockResolvedValue([]),
      listDiseases: vi.fn().mockResolvedValue([]),
      getDisease: vi.fn().mockResolvedValue(null),
    },
  };
});

vi.mock("../db/offlineDb", () => ({
  cacheCropsAndDiseases: vi.fn().mockResolvedValue(undefined),
  getCachedCrops: vi.fn().mockResolvedValue([]),
  getCachedDiseases: vi.fn().mockResolvedValue([]),
  getCachedDiseaseByLabel: vi.fn().mockResolvedValue(undefined),
  cacheDiagnoses: vi.fn().mockResolvedValue(undefined),
  saveOfflineDiagnosis: vi.fn().mockResolvedValue(undefined),
  getCachedDiagnoses: vi.fn().mockResolvedValue([]),
  getCachedDiagnosisById: vi.fn().mockResolvedValue(undefined),
  getPendingSyncDiagnoses: vi.fn().mockResolvedValue([]),
  markDiagnosisSynced: vi.fn().mockResolvedValue(undefined),
}));

const renderWithProviders = (ui: React.ReactNode, initialEntries = ["/"]) =>
  render(
    <LanguageProvider>
      <ToastProvider>
        <AuthProvider>
          <MemoryRouter initialEntries={initialEntries}>{ui}</MemoryRouter>
        </AuthProvider>
      </ToastProvider>
    </LanguageProvider>
  );

describe("KrishiMitra AI Frontend Tests", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("switches UI language between Punjabi, Hindi, and English", () => {
    renderWithProviders(<Navbar />);
    const selector = screen.getByLabelText("Language selector") as HTMLSelectElement;

    // Default Punjabi Gurmukhi
    expect(screen.getByText("ਕ੍ਰਿਸ਼ੀਮਿੱਤਰ AI")).toBeInTheDocument();

    // Switch to Hindi
    fireEvent.change(selector, { target: { value: "hi" } });
    expect(screen.getByText("कृषिमित्र AI")).toBeInTheDocument();

    // Switch to English
    fireEvent.change(selector, { target: { value: "en" } });
    expect(screen.getByText("KrishiMitra AI")).toBeInTheDocument();
  });

  it("validates registration form requires phone or email", async () => {
    localStorage.setItem("km_language", "en");
    renderWithProviders(<RegisterPage />);

    fireEvent.change(screen.getByPlaceholderText("Gurpreet Singh"), {
      target: { value: "Test Farmer" },
    });
    const passwordInputs = document.querySelectorAll('input[type="password"]');
    fireEvent.change(passwordInputs[0], { target: { value: "password123" } });

    fireEvent.click(screen.getByRole("button", { name: /create account/i }));

    await waitFor(() => {
      expect(
        screen.getByText("Please provide either a mobile number or an email address.")
      ).toBeInTheDocument();
    });
  });

  it("validates login form shows error when credentials are missing", async () => {
    localStorage.setItem("km_language", "en");
    renderWithProviders(<LoginPage />);

    const form = document.querySelector("form")!;
    fireEvent.submit(form);

    await waitFor(() => {
      expect(
        screen.getByText("Please enter your phone/email and password.")
      ).toBeInTheDocument();
    });
  });

  it("renders low-confidence warning clearly without faking diagnosis", () => {
    localStorage.setItem("km_language", "en");
    const uncertainDiag: Diagnosis = {
      id: "offline-123",
      image_url: "data:image/jpeg;base64,abc",
      predicted_label: null,
      confidence_score: 0.31,
      is_confident: false,
      is_healthy: false,
      inference_mode: "offline_local",
      language: "en",
      low_confidence_message:
        "Unable to confidently identify the disease. Please upload a clearer image or consult an agricultural expert.",
      top_predictions: [],
      disease: null,
      created_at: new Date().toISOString(),
    };

    render(
      <LanguageProvider>
        <ToastProvider>
          <AuthProvider>
            <MemoryRouter
              initialEntries={[{ pathname: "/result", state: { diagnosis: uncertainDiag } }]}
            >
              <DiagnosisResultPage />
            </MemoryRouter>
          </AuthProvider>
        </ToastProvider>
      </LanguageProvider>
    );

    expect(screen.getByText(/Low Confidence/i)).toBeInTheDocument();
    expect(
      screen.getByText(
        "Unable to confidently identify the disease. Please upload a clearer image or consult an agricultural expert."
      )
    ).toBeInTheDocument();
  });

  it("computes accurate softmax probabilities for offline ONNX inference", () => {
    const probs = softmax([2.0, 1.0, 0.0]);
    const sum = probs.reduce((a, b) => a + b, 0);
    expect(sum).toBeCloseTo(1.0, 5);
    expect(probs[0]).toBeGreaterThan(probs[1]);
    expect(probs[1]).toBeGreaterThan(probs[2]);
  });
});
