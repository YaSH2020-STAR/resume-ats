const BACKEND_URL = "http://localhost:3001/api";

export async function searchJobs(apifyToken, roles, location) {
  const response = await fetch(`${BACKEND_URL}/search-jobs`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ apifyToken, roles, location }),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err?.message || `Job search failed: ${response.status}`);
  }

  return response.json();
}

export async function fetchJobDescription(apifyToken, jobUrl) {
  const response = await fetch(`${BACKEND_URL}/job-description`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ apifyToken, jobUrl }),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err?.message || `Job fetch failed: ${response.status}`);
  }

  return response.json();
}
