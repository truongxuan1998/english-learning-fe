export type CEFRLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';

export interface UserProfile {
  id: string;
  email: string;
  display_name: string;
  current_level: CEFRLevel;
  daily_goal_minutes: number;
  created_at: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  user: UserProfile;
}

export interface ForgotPasswordResponse {
  message: string;
  dev_reset_token?: string;
}

export interface LearningPath {
  id: string;
  slug: string;
  title: string;
  level: CEFRLevel;
  description: string;
  target_outcome: string;
  sort_order: number;
  total_items: number;
  completed_items: number;
  progress_percent: number;
}

export interface LearningPathItem {
  id: string;
  path_id: string;
  item_type: 'grammar' | 'vocab_topic' | 'conversation';
  ref_slug: string;
  title: string;
  description: string;
  estimated_minutes: number;
  sort_order: number;
  is_required: boolean;
  status: 'not_started' | 'in_progress' | 'completed';
  score: number;
  completed_at?: string;
}

export interface LearningPathDetail {
  path: LearningPath;
  items: LearningPathItem[];
}

export interface StudyLogDay {
  study_date: string;
  minutes_spent: number;
  exercises_done: number;
  vocab_reviewed: number;
  speaking_turns: number;
}

export interface ProgressOverview {
  profile: UserProfile;
  current_streak_days: number;
  today: StudyLogDay;
  grammar: {
    total_attempts: number;
    correct_attempts: number;
    accuracy_percent: number;
  };
  vocab: {
    total_words: number;
    studied_words: number;
    mastered_words: number;
    due_today: number;
  };
  roadmap: {
    total_items: number;
    completed_items: number;
    progress_percent: number;
  };
  recent_days: StudyLogDay[];
}

export interface GrammarTopic {
  id: string;
  slug: string;
  title: string;
  level: CEFRLevel;
  summary: string;
  content_md?: string;
  sort_order: number;
  created_at: string;
}

export interface GrammarExercise {
  id: string;
  topic_id: string;
  question_type: 'multiple_choice' | 'fill_blank' | 'reorder';
  prompt: string;
  options: string[];
  sort_order: number;
}

export interface GrammarTopicDetail {
  topic: GrammarTopic;
  exercises: GrammarExercise[];
}

export interface SubmitExerciseResponse {
  exercise_id: string;
  is_correct: boolean;
  correct_answer: string;
  explanation: string;
}

export interface VocabCard {
  id: string;
  word: string;
  ipa: string;
  part_of_speech: string;
  meaning_vi: string;
  example_en: string;
  example_vi: string;
  level: CEFRLevel;
  topic_tag: string;
  audio_url?: string;
  repetitions: number;
  interval_days: number;
  ease_factor: number;
  next_review_at?: string;
}

export interface VocabReviewResponse {
  vocab_id: string;
  repetitions: number;
  interval_days: number;
  ease_factor: number;
  next_review_at: string;
}

export interface ConversationScenario {
  id: string;
  slug: string;
  title: string;
  level: CEFRLevel;
  description: string;
  starter_message: string;
  sort_order: number;
}

export interface ConversationSession {
  id: string;
  user_id: string;
  scenario_id?: string;
  title: string;
  created_at: string;
  updated_at: string;
}

export interface GrammarFeedback {
  corrected_sentence?: string;
  suggestions?: string[];
  naturalness_note?: string;
}

export interface ConversationMessage {
  id: string;
  session_id: string;
  role: 'user' | 'assistant';
  content: string;
  audio_url?: string;
  grammar_feedback?: GrammarFeedback;
  created_at: string;
}

export interface SendMessageResponse {
  user_message: ConversationMessage;
  assistant_message: ConversationMessage;
}
