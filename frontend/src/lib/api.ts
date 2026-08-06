export const API_BASE = import.meta.env.VITE_API_URL ?? "http://localhost:8000";

export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
}

export interface MessageResponse {
  message: string;
}

export interface Meeting {
  id: string;
  title: string;
  platform: string;
  started_at: string;
  ended_at?: string;
}

export interface TranscriptChunk {
  id: string;
  speaker: string;
  text: string;
  start_time: number;
  end_time: number;
}

export interface MeetingTranscript {
  id: string;
  title: string;
  chunks: TranscriptChunk[];
}

export class ApiError extends Error {
  status: number;
  detail: string;

  constructor(status: number, detail: string) {
    super(detail);
    this.name = "ApiError";
    this.status = status;
    this.detail = detail;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const { headers, ...restOptions } = options;
  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...restOptions,
      headers: {
        "Content-Type": "application/json",
        ...(headers ?? {}),
      },
    });
  } catch (err: any) {
    throw new ApiError(
      0,
      `Cannot connect to backend server (${API_BASE}). Please check if the Python backend is running.`
    );
  }

  const body = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new ApiError(response.status, body?.detail ?? "Something went wrong");
  }

  return body as T;
}

export const api = {
  signup(email: string, name: string): Promise<MessageResponse> {
    return request("/auth/signup", {
      method: "POST",
      body: JSON.stringify({ email, name }),
    });
  },

  login(email: string, password: string): Promise<TokenResponse> {
    return request("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
  },

  logout(refreshToken: string): Promise<MessageResponse> {
    return request("/auth/logout", {
      method: "POST",
      body: JSON.stringify({ refresh_token: refreshToken }),
    });
  },

  refresh(refreshToken: string): Promise<TokenResponse> {
    return request("/auth/refresh", {
      method: "POST",
      body: JSON.stringify({ refresh_token: refreshToken }),
    });
  },

  setPassword(token: string, password: string): Promise<TokenResponse> {
    return request("/auth/set-password", {
      method: "POST",
      body: JSON.stringify({ token, password }),
    });
  },

  forgotPassword(email: string): Promise<MessageResponse> {
    return request("/auth/forgot-password", {
      method: "POST",
      body: JSON.stringify({ email }),
    });
  },

  resetPassword(token: string, password: string): Promise<MessageResponse> {
    return request("/auth/reset-password", {
      method: "POST",
      body: JSON.stringify({ token, password }),
    });
  },

  getMeetings(token: string): Promise<{ meetings: Meeting[] }> {
    return request("/meetings", {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  },

  getMeetingTranscript(id: string, token: string): Promise<MeetingTranscript> {
    return request(`/meetings/${id}/transcript`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  },
};

