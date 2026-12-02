import type {
  AuthResponse,
  CEFRLevel,
  ConversationMessage,
  ConversationScenario,
  ConversationSession,
  ForgotPasswordResponse,
  GrammarTopic,
  GrammarTopicDetail,
  LearningPath,
  LearningPathDetail,
  LearningPathItem,
  ProgressOverview,
  SendMessageResponse,
  SubmitExerciseResponse,
  UserProfile,
  VocabCard,
  VocabReviewResponse,
} from '../types/api';

const TOKEN_KEY = 'el_access_token';
const API_BASE = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/+$/, '');

let onUnauthorizedHandler: (() => void) | null = null;

export function setOnUnauthorized(handler: () => void) {
  onUnauthorizedHandler = handler;
}

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, init: RequestInit = {}, withAuth = true): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (withAuth) {
    const token = getStoredToken();
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
  }

  const resp = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers,
  });

  const rawText = await resp.text();
  let parsed: unknown = null;
  if (rawText) {
    try {
      parsed = JSON.parse(rawText);
    } catch {
      parsed = null;
    }
  }

  if (!resp.ok) {
    if (resp.status === 401 && withAuth && onUnauthorizedHandler) {
      onUnauthorizedHandler();
    }
    const msg =
      parsed && typeof parsed === 'object' && 'error' in parsed && typeof (parsed as { error: unknown }).error === 'string'
        ? (parsed as { error: string }).error
        : `HTTP ${resp.status}`;
    throw new ApiError(resp.status, msg);
  }

  return parsed as T;
}

export const authApi = {
  register(payload: {
    email: string;
    password: string;
    display_name: string;
    current_level: CEFRLevel;
    daily_goal_minutes: number;
  }) {
    return request<AuthResponse>('/api/v1/auth/register', { method: 'POST', body: JSON.stringify(payload) }, false);
  },

  login(payload: { email: string; password: string }) {
    return request<AuthResponse>('/api/v1/auth/login', { method: 'POST', body: JSON.stringify(payload) }, false);
  },

  forgotPassword(email: string) {
    return request<ForgotPasswordResponse>(
      '/api/v1/auth/forgot-password',
      { method: 'POST', body: JSON.stringify({ email }) },
      false,
    );
  },

  resetPassword(token: string, newPassword: string) {
    return request<{ message: string }>(
      '/api/v1/auth/reset-password',
      { method: 'POST', body: JSON.stringify({ token, new_password: newPassword }) },
      false,
    );
  },

  me() {
    return request<UserProfile>('/api/v1/auth/me');
  },

  updateMe(payload: { display_name?: string; current_level?: CEFRLevel; daily_goal_minutes?: number }) {
    return request<UserProfile>('/api/v1/auth/me', { method: 'PATCH', body: JSON.stringify(payload) });
  },

  logoutAll() {
    return request<{ message: string }>('/api/v1/auth/logout-all', { method: 'POST' });
  },
};

export const roadmapApi = {
  async listPaths() {
    const res = await request<{ paths: LearningPath[] }>('/api/v1/roadmap');
    return res.paths;
  },

  getPath(slug: string) {
    return request<LearningPathDetail>(`/api/v1/roadmap/${encodeURIComponent(slug)}`);
  },

  updateItemProgress(itemId: string, payload: { status: 'not_started' | 'in_progress' | 'completed'; score: number; minutes_spent: number }) {
    return request<LearningPathItem>(`/api/v1/roadmap/items/${encodeURIComponent(itemId)}/progress`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },
};

export const progressApi = {
  overview() {
    return request<ProgressOverview>('/api/v1/progress/overview');
  },
};

export const grammarApi = {
  async listTopics(level = '') {
    const qs = level ? `?level=${encodeURIComponent(level)}` : '';
    const res = await request<{ topics: GrammarTopic[] }>(`/api/v1/grammar/topics${qs}`);
    return res.topics;
  },

  getTopic(slug: string) {
    return request<GrammarTopicDetail>(`/api/v1/grammar/topics/${encodeURIComponent(slug)}`);
  },

  submitExercise(exerciseId: string, answer: string) {
    return request<SubmitExerciseResponse>(`/api/v1/grammar/exercises/${encodeURIComponent(exerciseId)}/submit`, {
      method: 'POST',
      body: JSON.stringify({ answer }),
    });
  },
};

export const vocabApi = {
  async listDue(limit = 20) {
    const res = await request<{ cards: VocabCard[] }>(`/api/v1/vocab/due?limit=${limit}`);
    return res.cards;
  },

  createCard(payload: {
    word: string;
    ipa: string;
    part_of_speech: string;
    meaning_vi: string;
    example_en: string;
    example_vi: string;
    level: CEFRLevel;
    topic_tag: string;
  }) {
    return request<VocabCard>('/api/v1/vocab', { method: 'POST', body: JSON.stringify(payload) });
  },

  reviewCard(vocabId: string, quality: number) {
    return request<VocabReviewResponse>(`/api/v1/vocab/${encodeURIComponent(vocabId)}/review`, {
      method: 'POST',
      body: JSON.stringify({ quality }),
    });
  },
};

export const conversationApi = {
  async listScenarios() {
    const res = await request<{ scenarios: ConversationScenario[] }>('/api/v1/conversations/scenarios');
    return res.scenarios;
  },

  createSession(payload: { scenario_slug?: string; title?: string }) {
    return request<{ session: ConversationSession; messages: ConversationMessage[] }>('/api/v1/conversations', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getSession(sessionId: string) {
    return request<{ session: ConversationSession; messages: ConversationMessage[] }>(
      `/api/v1/conversations/${encodeURIComponent(sessionId)}`,
    );
  },

  async streamMessage(
    sessionId: string,
    content: string,
    onDelta: (delta: string) => void,
  ): Promise<SendMessageResponse> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'text/event-stream',
    };
    const token = getStoredToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const resp = await fetch(`${API_BASE}/api/v1/conversations/${encodeURIComponent(sessionId)}/stream`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ content }),
    });

    if (!resp.ok) {
      if (resp.status === 401 && onUnauthorizedHandler) {
        onUnauthorizedHandler();
      }
      const errData = await resp.json().catch(() => null);
      const msg = errData && typeof errData.error === 'string' ? errData.error : `HTTP ${resp.status}`;
      throw new ApiError(resp.status, msg);
    }

    const reader = resp.body?.getReader();
    if (!reader) {
      throw new Error('Browser does not support streaming responses');
    }

    const decoder = new TextDecoder();
    let buffer = '';
    let finalResult: SendMessageResponse | null = null;

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      const blocks = buffer.split('\n\n');
      buffer = blocks.pop() ?? '';

      for (const block of blocks) {
        let eventName = 'message';
        let dataLine = '';
        for (const line of block.split('\n')) {
          if (line.startsWith('event:')) {
            eventName = line.slice(6).trim();
          } else if (line.startsWith('data:')) {
            dataLine += line.slice(5).trim();
          }
        }
        if (!dataLine) continue;
        if (eventName === 'token') {
          const parsed = JSON.parse(dataLine) as { delta?: string };
          if (parsed.delta) onDelta(parsed.delta);
        } else if (eventName === 'done') {
          finalResult = JSON.parse(dataLine) as SendMessageResponse;
        }
      }
    }

    if (!finalResult) {
      throw new Error('Stream ended without final response');
    }
    return finalResult;
  },
};
