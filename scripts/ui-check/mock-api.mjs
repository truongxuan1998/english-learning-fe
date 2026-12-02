// Fixture-only stand-in for the Go backend, so post-login pages can be screenshotted.
import http from 'node:http';

const now = new Date().toISOString();
const day = (n) => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);
const user = { id: 'u1', email: 'lan@example.com', display_name: 'Lan Nguyễn', current_level: 'A2', daily_goal_minutes: 20, created_at: now };

const paths = [
  { id: 'p1', slug: 'a2-foundation', title: 'Nền tảng giao tiếp A2', level: 'A2', description: 'Thì hiện tại, quá khứ đơn và 600 từ vựng thông dụng.', target_outcome: 'Tự giới thiệu, gọi món, hỏi đường.', sort_order: 1, total_items: 12, completed_items: 7, progress_percent: 58 },
  { id: 'p2', slug: 'b1-daily', title: 'Giao tiếp hằng ngày B1', level: 'B1', description: 'Thì hoàn thành, câu điều kiện và hội thoại công sở.', target_outcome: 'Họp nhóm, viết email ngắn.', sort_order: 2, total_items: 15, completed_items: 0, progress_percent: 0 },
];
const items = [
  ['grammar', 'present-simple', 'Present Simple', 'completed', 15],
  ['vocab_topic', 'food', 'Từ vựng: Đồ ăn & thức uống', 'completed', 10],
  ['conversation', 'coffee-shop', 'Roleplay: Gọi món ở quán cà phê', 'in_progress', 12],
  ['grammar', 'past-simple', 'Past Simple', 'not_started', 20],
  ['vocab_topic', 'travel', 'Từ vựng: Du lịch', 'not_started', 10],
].map(([item_type, ref_slug, title, status, m], i) => ({ id: 'i' + i, path_id: 'p1', item_type, ref_slug, title, description: 'Mô tả ngắn cho bài ' + title + '.', estimated_minutes: m, sort_order: i, is_required: i < 4, status, score: status === 'completed' ? 90 : 0 }));

const recent = Array.from({ length: 7 }, (_, i) => ({ study_date: day(6 - i), minutes_spent: [12, 25, 0, 18, 30, 22, 9][i], exercises_done: [5, 8, 0, 6, 10, 7, 3][i], vocab_reviewed: [10, 15, 0, 12, 20, 14, 6][i], speaking_turns: [2, 4, 0, 3, 6, 5, 1][i] }));
const overview = { profile: user, current_streak_days: 4, today: recent[6], grammar: { total_attempts: 86, correct_attempts: 67, accuracy_percent: 78 }, vocab: { total_words: 320, studied_words: 142, mastered_words: 58, due_today: 14 }, roadmap: { total_items: 27, completed_items: 7, progress_percent: 26 }, recent_days: recent };

const topics = [
  ['present-simple', 'Present Simple', 'A1', 'Diễn tả thói quen và sự thật hiển nhiên.'],
  ['past-simple', 'Past Simple', 'A2', 'Kể lại sự việc đã xảy ra và kết thúc trong quá khứ.'],
  ['present-perfect', 'Present Perfect', 'B1', 'Nối quá khứ với hiện tại: kinh nghiệm, kết quả.'],
  ['first-conditional', 'First Conditional', 'B1', 'Điều kiện có thể xảy ra ở tương lai.'],
].map(([slug, title, level, summary], i) => ({ id: 't' + i, slug, title, level, summary, sort_order: i, created_at: now }));
const topicDetail = (slug) => ({
  topic: { ...(topics.find((t) => t.slug === slug) ?? topics[0]), content_md: '## Cách dùng\n- Thói quen: *I drink coffee every morning.*\n- Sự thật: *Water boils at 100°C.*\n\n## Cấu trúc\nS + V(s/es) + O' },
  exercises: [
    { id: 'e1', topic_id: 't0', question_type: 'multiple_choice', prompt: 'She ___ to work by bus every day.', options: ['go', 'goes', 'going', 'gone'], sort_order: 1 },
    { id: 'e2', topic_id: 't0', question_type: 'fill_blank', prompt: 'They ___ (not / like) spicy food.', options: [], sort_order: 2 },
    { id: 'e3', topic_id: 't0', question_type: 'multiple_choice', prompt: '___ he speak English?', options: ['Do', 'Does', 'Is', 'Are'], sort_order: 3 },
  ],
});

const cards = [
  ['commute', '/kəˈmjuːt/', 'verb', 'đi lại (đi làm hằng ngày)', 'I commute to work by train.', 'Tôi đi làm bằng tàu.'],
  ['receipt', '/rɪˈsiːt/', 'noun', 'hoá đơn', 'Can I have the receipt, please?', 'Cho tôi xin hoá đơn.'],
  ['delicious', '/dɪˈlɪʃ.əs/', 'adjective', 'ngon', 'This soup is delicious.', 'Món súp này ngon quá.'],
].map(([word, ipa, part_of_speech, meaning_vi, example_en, example_vi], i) => ({ id: 'v' + i, word, ipa, part_of_speech, meaning_vi, example_en, example_vi, level: 'A2', topic_tag: 'daily', repetitions: i, interval_days: i * 2, ease_factor: 2.5 }));

const scenarios = [
  ['coffee-shop', 'Gọi món ở quán cà phê', 'A2', 'Đặt đồ uống, hỏi giá và yêu cầu thay đổi.', "Hi there! What can I get for you today?"],
  ['job-interview', 'Phỏng vấn xin việc', 'B1', 'Giới thiệu bản thân và trả lời câu hỏi thường gặp.', 'Thanks for coming in. Tell me a little about yourself.'],
  ['asking-directions', 'Hỏi đường', 'A1', 'Hỏi và hiểu chỉ dẫn đường đi đơn giản.', 'Excuse me, can I help you find something?'],
].map(([slug, title, level, description, starter_message], i) => ({ id: 's' + i, slug, title, level, description, starter_message, sort_order: i }));
const session = { id: 'c1', user_id: 'u1', scenario_id: 's0', title: 'Gọi món ở quán cà phê', created_at: now, updated_at: now };
const messages = [
  { id: 'm1', session_id: 'c1', role: 'assistant', content: 'Hi there! What can I get for you today?', created_at: now },
  { id: 'm2', session_id: 'c1', role: 'user', content: 'I want a ice latte, less sugar please.', created_at: now, grammar_feedback: { corrected_sentence: "I'd like an iced latte with less sugar, please.", suggestions: ["Dùng 'an' trước nguyên âm", "'I'd like' lịch sự hơn 'I want'"], naturalness_note: 'Người bản xứ hay nói "iced latte".' } },
  { id: 'm3', session_id: 'c1', role: 'assistant', content: 'Sure! One iced latte with less sugar. What size would you like?', created_at: now },
];

const routes = [
  [/^\/api\/v1\/auth\/(login|register)$/, () => ({ access_token: 'mock', token_type: 'Bearer', expires_in: 3600, user })],
  [/^\/api\/v1\/auth\/me$/, () => user],
  [/^\/api\/v1\/progress\/overview$/, () => overview],
  [/^\/api\/v1\/roadmap$/, () => ({ paths })],
  [/^\/api\/v1\/roadmap\/[^/]+$/, () => ({ path: paths[0], items })],
  [/^\/api\/v1\/grammar\/topics$/, () => ({ topics })],
  [/^\/api\/v1\/grammar\/topics\/([^/]+)$/, (m) => topicDetail(m[1])],
  [/^\/api\/v1\/vocab\/due$/, () => ({ cards })],
  [/^\/api\/v1\/conversations\/scenarios$/, () => ({ scenarios })],
  [/^\/api\/v1\/conversations(\/[^/]+)?$/, () => ({ session, messages })],
];

http.createServer((req, res) => {
  const path = req.url.split('?')[0];
  for (const [re, fn] of routes) {
    const m = path.match(re);
    if (m) {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify(fn(m)));
    }
  }
  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: 'mock: no fixture for ' + path }));
}).listen(8080, '127.0.0.1', () => console.log('mock api on :8080'));
