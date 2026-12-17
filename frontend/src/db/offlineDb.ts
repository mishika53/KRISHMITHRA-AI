import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import type { Crop, Diagnosis, Disease } from "../types";

interface KrishiMitraDB extends DBSchema {
  crops: {
    key: string;
    value: Crop;
  };
  diseases: {
    key: string;
    value: Disease;
  };
  diagnoses: {
    key: string;
    value: Diagnosis;
  };
}

const DB_NAME = "krishimitra-offline-db";
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<KrishiMitraDB>> | null = null;

function getDb() {
  if (!dbPromise) {
    dbPromise = openDB<KrishiMitraDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains("crops")) {
          db.createObjectStore("crops", { keyPath: "slug" });
        }
        if (!db.objectStoreNames.contains("diseases")) {
          db.createObjectStore("diseases", { keyPath: "model_label" });
        }
        if (!db.objectStoreNames.contains("diagnoses")) {
          db.createObjectStore("diagnoses", { keyPath: "id" });
        }
      },
    });
  }
  return dbPromise;
}

export async function cacheCropsAndDiseases(crops: Crop[], diseases: Disease[]): Promise<void> {
  const db = await getDb();
  const tx = db.transaction(["crops", "diseases"], "readwrite");
  for (const crop of crops) {
    await tx.objectStore("crops").put(crop);
  }
  for (const disease of diseases) {
    await tx.objectStore("diseases").put(disease);
  }
  await tx.done;
}

export async function getCachedCrops(): Promise<Crop[]> {
  const db = await getDb();
  return db.getAll("crops");
}

export async function getCachedDiseases(): Promise<Disease[]> {
  const db = await getDb();
  return db.getAll("diseases");
}

export async function getCachedDiseaseByLabel(modelLabel: string): Promise<Disease | undefined> {
  const db = await getDb();
  return db.get("diseases", modelLabel);
}

export async function cacheDiagnoses(items: Diagnosis[]): Promise<void> {
  const db = await getDb();
  const tx = db.transaction("diagnoses", "readwrite");
  for (const item of items) {
    await tx.objectStore("diagnoses").put({
      ...item,
      id: String(item.id),
    } as unknown as Diagnosis);
  }
  await tx.done;
}

export async function saveOfflineDiagnosis(diagnosis: Diagnosis): Promise<void> {
  const db = await getDb();
  await db.put("diagnoses", {
    ...diagnosis,
    id: String(diagnosis.id),
  } as unknown as Diagnosis);
}

export async function getCachedDiagnoses(): Promise<Diagnosis[]> {
  const db = await getDb();
  const all = await db.getAll("diagnoses");
  return all.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
}

export async function getCachedDiagnosisById(id: string | number): Promise<Diagnosis | undefined> {
  const db = await getDb();
  return db.get("diagnoses", String(id));
}

export async function getPendingSyncDiagnoses(): Promise<Diagnosis[]> {
  const all = await getCachedDiagnoses();
  return all.filter((d) => d.pending_sync === true);
}

export async function markDiagnosisSynced(offlineId: string, synced: Diagnosis): Promise<void> {
  const db = await getDb();
  const tx = db.transaction("diagnoses", "readwrite");
  await tx.objectStore("diagnoses").delete(offlineId);
  await tx.objectStore("diagnoses").put({
    ...synced,
    id: String(synced.id),
    pending_sync: false,
  } as unknown as Diagnosis);
  await tx.done;
}
