# RideCraft — Đạp xe & Kế hoạch tập luyện

Ứng dụng di động (React Native / Expo) giúp người dùng lập kế hoạch đạp xe, theo dõi buổi tập theo lịch, ghi nhận quãng đường bằng GPS và xem thống kê tiến độ. Backend dùng **Supabase** (Auth, PostgreSQL, Realtime).

---

## Tính năng chính

### Xác thực & onboarding
- Đăng ký, đăng nhập, quên mật khẩu (OTP + đặt lại mật khẩu)
- Onboarding tạo **kế hoạch tập** (mục tiêu, cường độ, số tuần, ngày tập, ngày bắt đầu)
- Xem trước kế hoạch và xác nhận trước khi bắt đầu

### Tab chính
| Tab | Mô tả |
|-----|--------|
| **Home** | Buổi tập nổi bật trong tuần, tiến độ km, lối tắt tạo kế hoạch |
| **Kế hoạch** (`story`) | Lịch theo tuần, danh sách buổi tập, thêm / xem chi tiết buổi |
| **Thống kê** (`stats`) | Biểu đồ và số liệu tập luyện theo khoảng thời gian |
| **Cá nhân** (`user`) | Hồ sơ, cài đặt tài khoản, thông báo |

### Buổi tập (scheduled workouts)
- **Chi tiết buổi tập** — 4 trạng thái: sẵn sàng (khoá/mở), bỏ lỡ, hoàn thành; checklist trước khi bắt đầu
- **Thêm / chỉnh sửa** buổi tập thủ công hoặc gợi ý
- **Dời buổi tập** — màn lịch chọn ngày mới + xác nhận
- **Đang đạp xe** — bản đồ GPS, đồng hồ, km thực tế, tạm dừng / hoàn thành
- **Hoàn thành buổi** — tóm tắt thời gian, km kế hoạch vs thực tế

### Hoàn thành kế hoạch
- Màn **chúc mừng** khi hoàn thành toàn bộ kế hoạch (tổng km, số buổi, chuỗi ngày)
- Màn **tổng kết kế hoạch** — % hoàn thành, hiệu suất, đánh giá mức độ khó

### Khác
- Thông báo in-app (nhắc buổi tập, tiến độ, chào mừng)
- Xin quyền vị trí để ghi lộ trình đạp xe

---

## Công nghệ

| Công nghệ | Ghi chú |
|-----------|---------|
| **Expo SDK 53** | Toolchain & native modules |
| **React Native 0.79** | UI đa nền tảng |
| **TypeScript** | Toàn bộ `src/` |
| **Expo Router v5** | File-based routing (`src/app/`) |
| **NativeWind v4** | Tailwind cho RN |
| **Supabase** | Auth, Postgres, RLS |
| **TanStack Query v5** | Server state / cache |
| **expo-location** | GPS khi đạp xe |
| **react-native-maps** | Bản đồ buổi tập trực tiếp |
| **Zustand / React Hook Form / Zod** | State & form (một số màn) |

---

## Yêu cầu

- **Node.js** 20 LTS+
- **Yarn** hoặc **npm**
- Tài khoản **Supabase** (project + anon key)
- **iOS Simulator / Android Emulator / thiết bị thật** (GPS nên test trên máy thật)
- Với map native: sau khi cài dependency mới, chạy `npx expo run:ios` hoặc `run:android` (hoặc dev build tương đương)

---

## Cài đặt

### 1. Clone & cài dependency

```bash
git clone <repository-url> ridecraft
cd ridecraft
yarn install
```

### 2. Biến môi trường

Sao chép `.env.example` thành `.env` và điền giá trị:

```env
EXPO_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=<your-anon-or-publishable-key>

# Tuỳ chọn
EXPO_PUBLIC_GEMINI_API_KEY=
EXPO_PUBLIC_URL=
```

> **Lưu ý:** Client Supabase nên đọc từ biến môi trường (`src/lib/supabase.ts`). Không commit file `.env` hoặc khóa thật lên git.

### 3. Supabase — schema

Chạy lần lượt trong **SQL Editor** của Supabase (hoặc CLI migrate):

1. `supabase/fitness_app_schema.sql` — schema chính (profiles, training_plans, scheduled_workouts, workout_sessions, notifications, …)
2. `supabase/notifications_setup.sql` — trigger / thiết lập thông báo (nếu có)
3. `supabase/training_plans_onboarding_alter.sql` — bổ sung cột onboarding (nếu DB đã tạo từ bản cũ)

Đảm bảo bật **Row Level Security** và đăng nhập bằng user thật khi test trên app.

---

## Chạy ứng dụng

```bash
# Dev server
yarn start

# iOS (native, khuyến nghị khi dùng maps / location)
yarn ios

# Android
yarn android

# Lint
yarn lint
```

Mở app bằng Expo Go (một số tính năng native như map có thể cần dev build), hoặc build native như trên.

---

## Cấu trúc thư mục

```
src/
├── app/
│   ├── (auth)/          # Đăng nhập, đăng ký, onboarding kế hoạch
│   ├── (tabs)/          # home, story (kế hoạch), stats, user
│   └── (screens)/       # Chi tiết buổi tập, đạp xe GPS, dời lịch, thông báo, …
├── components/
│   ├── training/        # UI kế hoạch & buổi tập
│   └── common/          # Header, toast, …
├── services/            # Supabase: training, workout tracking, notifications, …
├── hooks/               # useActiveTrainingPlan, useLiveWorkoutTracking, …
├── context/             # Auth, Query, Notifications
├── constants/           # Routes, plan-onboarding, …
├── utils/               # Ngày tập, geo (km, timer), …
└── types/               # database.types.ts

supabase/                # SQL schema & migration bổ sung
assets/                  # Ảnh, logo, onboarding
```

### Luồng màn hình (screens) tiêu biểu

| Route | Màn hình |
|-------|-----------|
| `/workout-session-detail?id=` | Chi tiết buổi tập |
| `/active-workout/:scheduledId` | Đang đạp xe (map + GPS) |
| `/workout-completed/:sessionId` | Kết thúc một buổi |
| `/postpone-workout/:id` | Dời buổi tập |
| `/plan-completed/:planId` | Chúc mừng hoàn thành kế hoạch |
| `/plan-summary/:planId` | Tổng kết kế hoạch |

Định nghĩa route tập trung tại `src/constants/route-table.ts`.

---

## Bảng dữ liệu chính (Supabase)

| Bảng | Vai trò |
|------|---------|
| `profiles` | Hồ sơ người dùng |
| `training_plans` | Kế hoạch tập (active / completed) |
| `scheduled_workouts` | Buổi tập trên lịch |
| `workout_sessions` | Phiên đạp thực tế (GPS, km, thời gian) |
| `activity_types` | Loại hoạt động (đạp phố, sức bền, …) |
| `notifications` | Thông báo in-app |

---

## Scripts

| Lệnh | Mô tả |
|------|--------|
| `yarn start` | Khởi động Metro / Expo |
| `yarn ios` | Chạy trên iOS |
| `yarn android` | Chạy trên Android |
| `yarn lint` | ESLint (expo config) |
| `yarn prebuild` | Prebuild native (clean) |

---

## Ghi chú phát triển

- **Cache React Query:** các màn dùng chung key `home-active-plan` — luôn trả về cùng một shape dữ liệu (tránh lẫn `{ plan, error }` với object plan thuần). Hook: `useActiveTrainingPlan`.
- **GPS:** cần quyền vị trí *When In Use*; simulator có thể không cập nhật km — nên test trên thiết bị.
- Repo có thể vẫn mang tên thư mục cũ (`biodegradation-explore`); tên sản phẩm hiện tại là **RideCraft**.

---

## License

MIT — Developer: TNtuandev
