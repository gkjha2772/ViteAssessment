const API_BASE_URL = "http://localhost:8000";

async function parseJsonSafe(response) {
  try {
    return await response.json();
  } catch (err) {
    throw new Error(`Unexpected response (status ${response.status})`);
  }
}

export const login = async (email, password) => {
  const res = await fetch(`${API_BASE_URL}/api/accounts/login/`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({ email, password }),
  });

  const data = await parseJsonSafe(res);

  if (!res.ok || !data?.success || !data?.token) {
    const msg = data?.message || "Invalid credentials";
    throw new Error(msg);
  }

  // Return only token for caller simplicity
  return data.token;
};

export const getDashboardData = async (token) => {
  if (!token) throw new Error("Missing API token");

  const res = await fetch(`${API_BASE_URL}/api/dashboard/data/`, {
    method: "GET",
    headers: {
      Accept: "application/json",
      "X-API-Token": token,
    },
  });

  if (res.status === 401) {
    throw new Error("Unauthorized");
  }

  const data = await parseJsonSafe(res);

  if (!res.ok) {
    throw new Error(data?.message || "Failed to fetch dashboard data");
  }

  return data;
};
