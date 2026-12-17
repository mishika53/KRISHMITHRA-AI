# KrishiMitra AI — REST API Reference

Base URL (local): `http://localhost:8000/api`
Interactive Swagger UI: `http://localhost:8000/docs`

## Authentication
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/auth/register` | Public | Register farmer with phone/email, password, district, preferred language (`pa`, `hi`, `en`) |
| `POST` | `/auth/login` | Public | Authenticate with phone/email + password and receive JWT Bearer token |
| `GET` | `/auth/me` | Bearer JWT | Get current farmer profile |
| `PUT` | `/auth/me` | Bearer JWT | Update farmer profile and preferred language |

## Crop Disease Detection & History
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/detection/predict` | Bearer JWT | Multipart upload (`file`, optional `crop_slug`, `language`). Validates image, runs ONNX MobileNetV3 inference, enforces confidence threshold, persists report |
| `POST` | `/detection/sync` | Bearer JWT | Sync an offline browser-inferred diagnosis report when device reconnects |
| `GET` | `/detection/history` | Bearer JWT | List past diagnoses (`limit`, `offset`, optional `crop_slug`) |
| `GET` | `/detection/{id}` | Bearer JWT | Get detailed diagnosis report with localized PAU/ICAR treatments |

## Disease Knowledge Base
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/crops` | Public | List supported Punjab crops (Wheat, Rice, Cotton, Mustard) |
| `GET` | `/diseases` | Public | List verified PAU/ICAR disease guides (supports `crop_slug`, `search`, `include_healthy`) |
| `GET` | `/diseases/{id}` | Public | Get full disease entry with localized explanation (`language=pa|hi|en`) |

## AI Farming Assistant
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/assistant/chat` | Bearer JWT | Ask farming questions in `pa`, `hi`, or `en`. Grounded strictly in verified MySQL disease records |
| `GET` | `/assistant/sessions` | Bearer JWT | List recent chat consultation sessions |

## Farmer Dashboard
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/dashboard/stats` | Bearer JWT | Aggregated counts (total, healthy, diseased, uncertain), frequent diseases, crop distribution, and recent scans |
