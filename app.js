"use strict";

// API Explorer — bancada de requisições HTTP no navegador (Fetch API).
// Sem dependências: toda a lógica fica neste arquivo.

const METHODS_WITH_BODY = new Set(["POST", "PUT", "PATCH"]);
const REQUEST_TIMEOUT_MS = 30_000;
const COPY_LABEL = "Copy response";

const elements = {
  form: document.querySelector("#request-form"),
  method: document.querySelector("#method"),
  url: document.querySelector("#url"),
  headers: document.querySelector("#headers"),
  body: document.querySelector("#body"),
  sendButton: document.querySelector("#send-button"),
  responseState: document.querySelector("#response-state"),
  httpStatus: document.querySelector("#http-status"),
  duration: document.querySelector("#duration"),
  size: document.querySelector("#size"),
  output: document.querySelector("#response-output code"),
  copyButton: document.querySelector("#copy-button"),
  errorMessage: document.querySelector("#error-message"),
};

let latestResponse = "";
let requestInFlight = false;
let copyFeedbackTimer;

elements.form.addEventListener("submit", handleSubmit);
elements.copyButton.addEventListener("click", copyResponse);

async function handleSubmit(event) {
  event.preventDefault();
  if (requestInFlight) return;

  const method = elements.method.value;

  // Valida tudo o que pode ser conferido antes da rede, para que um erro de
  // digitação não seja confundido com falha de conexão/CORS.
  let url;
  let headers;
  let requestBody;
  try {
    url = parseUrl(elements.url.value);
    headers = parseHeaders(elements.headers.value);
    requestBody = parseBody(method, elements.body.value);
  } catch (error) {
    showError(error.message, "INVALID REQUEST");
    return;
  }

  // Corpo JSON sem Content-Type explícito: define o padrão que a maioria das
  // APIs espera. Um Content-Type informado pelo usuário nunca é sobrescrito.
  if (requestBody.isJson && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  requestInFlight = true;
  setSendingState();

  const controller = new AbortController();
  let timedOut = false;
  const timeoutId = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, REQUEST_TIMEOUT_MS);

  const started = performance.now();
  try {
    const response = await fetch(url, {
      method,
      headers,
      body: requestBody.body,
      signal: controller.signal,
    });
    const raw = await response.text();
    // A duração inclui a leitura do corpo, não só a chegada dos headers.
    const durationMs = Math.round(performance.now() - started);

    // Respostas 4xx/5xx não lançam exceção no fetch: o corpo continua
    // visível e o estado indica o erro HTTP.
    const formatted = formatResponseBody(raw);
    latestResponse = formatted;
    elements.output.textContent = formatted || "(empty response)";
    elements.httpStatus.textContent = response.statusText
      ? `${response.status} ${response.statusText}`
      : String(response.status);
    elements.httpStatus.className = response.ok ? "is-ok" : "is-error";
    elements.duration.textContent = `${durationMs} ms`;
    elements.size.textContent = formatBytes(
      new TextEncoder().encode(raw).length,
    );
    elements.responseState.textContent = response.ok
      ? "RESPONSE RECEIVED"
      : "HTTP ERROR";
    elements.copyButton.disabled = raw.length === 0;
  } catch (error) {
    const durationMs = Math.round(performance.now() - started);
    showError(describeRequestError(error, timedOut), "REQUEST FAILED", durationMs);
  } finally {
    clearTimeout(timeoutId);
    requestInFlight = false;
    elements.sendButton.disabled = false;
    elements.sendButton.innerHTML =
      'Send request <span aria-hidden="true">↗</span>';
  }
}

function parseUrl(value) {
  let url;
  try {
    url = new URL(value.trim());
  } catch {
    throw new Error("Invalid URL: enter a complete address, e.g. https://api.example.com/items.");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error("Invalid URL: only http:// and https:// endpoints are supported.");
  }
  return url;
}

function parseHeaders(text) {
  let parsed;
  try {
    parsed = JSON.parse(text.trim() || "{}");
  } catch (error) {
    throw new Error(`Invalid headers JSON: ${error.message}`);
  }
  if (!parsed || Array.isArray(parsed) || typeof parsed !== "object") {
    throw new Error("Invalid headers: expected a JSON object, e.g. {\"Accept\": \"application/json\"}.");
  }

  const normalized = {};
  for (const [name, value] of Object.entries(parsed)) {
    if (typeof value !== "string" && typeof value !== "number" && typeof value !== "boolean") {
      throw new Error(`Invalid headers: the value of "${name}" must be a string.`);
    }
    normalized[name] = String(value);
  }

  try {
    // Headers valida nomes/valores inválidos aqui, antes da requisição.
    return new Headers(normalized);
  } catch (error) {
    throw new Error(`Invalid headers: ${error.message}`);
  }
}

// GET e DELETE não enviam corpo. Nos demais métodos, JSON válido é
// re-serializado; texto que não é JSON é enviado exatamente como digitado.
function parseBody(method, text) {
  if (!METHODS_WITH_BODY.has(method) || text.trim() === "") {
    return { body: undefined, isJson: false };
  }
  try {
    return { body: JSON.stringify(JSON.parse(text)), isJson: true };
  } catch {
    return { body: text, isJson: false };
  }
}

function formatResponseBody(raw) {
  try {
    return JSON.stringify(JSON.parse(raw), null, 2);
  } catch {
    return raw;
  }
}

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KB", "MB", "GB"];
  let value = bytes;
  let unitIndex = -1;
  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024;
    unitIndex += 1;
  }
  return `${value.toFixed(2)} ${units[unitIndex]} (${bytes.toLocaleString("en-US")} B)`;
}

function describeRequestError(error, timedOut) {
  if (timedOut) {
    return `Request timed out after ${REQUEST_TIMEOUT_MS / 1000} seconds. The endpoint did not respond in time.`;
  }
  if (error.name === "AbortError") {
    return "Request was cancelled before a response arrived.";
  }
  if (error.name === "TypeError") {
    // URL e headers já foram validados, então um TypeError aqui aponta para
    // a rede: falha de conexão, DNS, conteúdo misto ou bloqueio de CORS.
    return "Network/CORS error: the browser could not access this endpoint. Check the URL, your connection, and whether the API allows cross-origin requests.";
  }
  return error.message;
}

function setSendingState() {
  elements.errorMessage.textContent = "";
  elements.sendButton.disabled = true;
  elements.sendButton.textContent = "Sending…";
  elements.responseState.textContent = "REQUEST IN PROGRESS";
  elements.output.textContent = "Sending request…";
  latestResponse = "";
  elements.copyButton.disabled = true;
  resetMetrics();
}

function resetMetrics() {
  elements.httpStatus.textContent = "—";
  elements.httpStatus.className = "";
  elements.duration.textContent = "—";
  elements.size.textContent = "—";
}

function showError(message, state, durationMs) {
  elements.errorMessage.textContent = message;
  elements.responseState.textContent = state;
  elements.output.textContent = "No response available.";
  latestResponse = "";
  elements.copyButton.disabled = true;
  resetMetrics();
  if (durationMs !== undefined) {
    elements.duration.textContent = `${durationMs} ms`;
  }
}

async function copyResponse() {
  if (!latestResponse) return;
  clearTimeout(copyFeedbackTimer);
  try {
    if (!navigator.clipboard?.writeText) {
      throw new Error("Clipboard API unavailable");
    }
    await navigator.clipboard.writeText(latestResponse);
    elements.copyButton.textContent = "Copied!";
  } catch {
    elements.copyButton.textContent = "Copy unavailable";
  } finally {
    copyFeedbackTimer = setTimeout(() => {
      elements.copyButton.textContent = COPY_LABEL;
    }, 1400);
  }
}
