/**
 * M2 Universal Software Engineering & Multi-Platform App Development Academy
 * Surpasses generic AI coding assistants by combining:
 *   1. Complete mastery across ALL major programming languages & paradigms
 *      (TypeScript/JS, Python, Kotlin, Swift, Dart, Go, Rust, Java, C#, C/C++, PHP, SQL, Bash)
 *   2. End-to-End Platform Architecture across Web, Native Android, Native iOS,
 *      Cross-Platform Mobile (Flutter & React Native/Expo), Backend/Databases,
 *      Desktop/Embedded/Games, and Cloud/DevOps/Testing/Security
 *   3. Beyond-ChatGPT Principal Engineering Standard:
 *      - Zero placeholders or "// TODO" omissions in generated modules
 *      - Automatic edge-case, concurrency, offline-resilience & OWASP security hardening
 *      - Exact project file trees, dependencies, and verified run/build commands
 *      - Clear bilingual English & Hausa explanations
 */

import type { KnowledgeProvenance } from './types.js';

export type SoftwarePlatformId =
  | 'web'
  | 'android'
  | 'ios'
  | 'cross_platform'
  | 'backend_db'
  | 'desktop_embedded'
  | 'ai_devops_security';

export interface SoftwarePlatformGuide {
  id: string;
  platform: SoftwarePlatformId;
  title: string;
  hausaTitle: string;
  summaryEn: string;
  summaryHa: string;
  primaryLanguagesAndStacks: string[];
  architectureBlueprint: Array<{ layer: string; stackAndResponsibility: string; hausaNote: string }>;
  buildAndReleaseWorkflow: string[];
  pitfallsAndFixes: Array<{ issue: string; solution: string }>;
  provenance: KnowledgeProvenance;
}

export interface SoftwarePatternEntry {
  id: string;
  platform: SoftwarePlatformId;
  language: string;
  title: string;
  purposeEn: string;
  purposeHa: string;
  architectureFlow: string;
  codeSnippet: string;
  securityAndEdgeNote: string;
}

const SOFTWARE_PROVENANCE = (topic: string): KnowledgeProvenance => ({
  source: `M2 Principal Engineering Curriculum & Official Platform Standards (${topic})`,
  authorOrPublisher: 'M2 Universal Software Engineering Academy',
  date: '2026-01-01',
  language: 'en / ha',
  license: 'Engineering Reference & Multi-Platform Architecture',
  verificationStatus: 'VERIFIED_STANDARD',
  version: '2.0.0',
  originalReference: topic,
});

export const SOFTWARE_PLATFORM_GUIDES: readonly SoftwarePlatformGuide[] = [
  {
    id: 'sw-web-fullstack',
    platform: 'web',
    title: 'Web App Development (Frontend, Full-Stack, PWA & Edge)',
    hausaTitle: 'Gina Manhajojin Yanar Gizo (Web Apps, Full-Stack & PWA)',
    summaryEn:
      'Complete production mastery across React 19, Next.js (App Router, Server Components, Server Actions), Vite + Express, TypeScript strict mode, Vue/Nuxt, SvelteKit, Tailwind CSS, real-time SSE/WebSockets, PWA offline service workers, SEO, and WCAG accessibility.',
    summaryHa:
      'Cikakken ilimin gina shafukan yanar gizo da Web Apps masu ƙarfi tun daga React, Next.js, TypeScript, Tailwind CSS har zuwa PWA masu aiki ko ba internet, tare da tsaro da saurin buɗewa.',
    primaryLanguagesAndStacks: [
      'TypeScript / JavaScript (ES2024+)',
      'React 19 / Next.js App Router / Vite',
      'Vue 3 / Nuxt 3 / SvelteKit / Astro',
      'Tailwind CSS v4 / Accessible UI Primitives',
      'TanStack Query / Zustand / WebSockets / SSE',
      'HTML5 / PWA Service Workers / Web Crypto',
    ],
    architectureBlueprint: [
      {
        layer: 'UI, State & Routing Layer',
        stackAndResponsibility:
          'Typed React/Next.js or Vue components with strict state isolation, optimistic updates with rollback, AbortController cancellation, and keyboard/screen-reader accessibility.',
        hausaNote: 'Tsara fuskar app (UI) mai sauri da kyau tare da kula da state da soke tsohon request don kada ya rikice.',
      },
      {
        layer: 'Data Fetching, Realtime & Offline PWA',
        stackAndResponsibility:
          'Streaming SSE/WebSockets for live AI/chat updates, IndexedDB/localStorage hydration, and Service Worker caching strategies (Network-First APIs, Cache-First assets).',
        hausaNote: 'Haɗa tsarin streaming mai nuna amsa kai tsaye da ajiye bayanai don PWA ya ci gaba da aiki.',
      },
      {
        layer: 'Security, CSP & Validation',
        stackAndResponsibility:
          'Strict schema validation (Zod), XSS-safe framework binding (zero raw innerHTML injection), CSRF/SameSite cookies, and keeping all API secrets strictly on server proxy routes.',
        hausaNote: 'Kare app daga kutsen XSS/CSRF da ɓoye dukkan API keys a cikin server kaɗai.',
      },
    ],
    buildAndReleaseWorkflow: [
      '1. TypeScript strict check (`tsc --noEmit`) + ESLint/Vitest unit & Playwright E2E suite.',
      '2. Production asset bundling (`vite build` or `next build`) with code-splitting & tree-shaking.',
      '3. SSR/API server packaging with health probes (`/api/health`), compression, and security headers.',
    ],
    pitfallsAndFixes: [
      {
        issue: 'Stale closures, duplicate API submissions, or memory leaks on unmount.',
        solution: 'Use AbortController in useEffect/handlers, synchronous ref submission locks, and clean up event listeners/timers.',
      },
      {
        issue: 'Exposing private API keys in `VITE_` or `NEXT_PUBLIC_` client bundles.',
        solution: 'Keep secrets strictly in server environment variables and call them only from backend `/api/*` routes.',
      },
    ],
    provenance: SOFTWARE_PROVENANCE('W3C Web Standards, React/Next.js & TypeScript Official Docs'),
  },
  {
    id: 'sw-native-android',
    platform: 'android',
    title: 'Native Android App Development (Kotlin, Jetpack Compose & Play Store)',
    hausaTitle: 'Gina Manhajojin Wayar Android (Kotlin & Jetpack Compose)',
    summaryEn:
      'Principal Android engineering with Kotlin 2+, Jetpack Compose (Material 3), MVVM/MVI Clean Architecture, Hilt/Koin DI, Coroutines & StateFlow, Room/DataStore offline DB, Retrofit/Ktor networking, WorkManager, CameraX, and signed Play Store AAB delivery.',
    summaryHa:
      'Kwarewa ta musamman wajen gina manhajojin Android da Kotlin da Jetpack Compose, ajiyar bayanai ta Room ko ba network, tsaron Keystore, da shirya AAB don Play Store.',
    primaryLanguagesAndStacks: [
      'Kotlin 2.x (Coroutines, Flow, KSP)',
      'Jetpack Compose + Material 3 + Navigation Compose',
      'Architecture: MVVM / MVI + Repository + Hilt DI',
      'Persistence: Room SQLite / DataStore / SQLCipher',
      'Networking: Ktor Client / Retrofit + OkHttp + Kotlinx Serialization',
      'Background & Hardware: WorkManager, CameraX, BiometricPrompt, FusedLocation',
    ],
    architectureBlueprint: [
      {
        layer: 'Presentation Layer (Compose UI + ViewModel)',
        stackAndResponsibility:
          'Stateless Compose screens collecting `StateFlow<UiState>` via `collectAsStateWithLifecycle()`, unidirectional events, and responsive adaptive layouts for phones/tablets/foldables.',
        hausaNote: 'Raba UI na Compose da ViewModel domin juyar da waya (rotation) kada ya goge aikin mai amfani.',
      },
      {
        layer: 'Domain & Offline-First Data Layer',
        stackAndResponsibility:
          'Repository single source of truth backed by Room local DB + WorkManager background sync queues + EncryptedSharedPreferences / Android Keystore for tokens.',
        hausaNote: 'Ajiye bayanai a cikin waya da Room sannan WorkManager ya tura su server idan network ya dawo.',
      },
      {
        layer: 'Build, Shrinking & Play Store Signing',
        stackAndResponsibility:
          'Gradle Version Catalogs (`libs.versions.toml`), R8 code shrinking + resource obfuscation, Play Integrity API checks, and signed `.aab` bundle generation.',
        hausaNote: 'Rage girman app da R8 tare da sanya masa key na Play Store (.aab) cikin tsaro.',
      },
    ],
    buildAndReleaseWorkflow: [
      '1. Run `./gradlew testDebugUnitTest lintDebug` + Compose UI tests.',
      '2. Verify ProGuard/R8 keep rules for serialization models with a release APK test install.',
      '3. Build signed Android App Bundle (`./gradlew bundleRelease`) using keystore secrets stored outside VCS.',
    ],
    pitfallsAndFixes: [
      {
        issue: 'NetworkOnMainThreadException or ANR freezes during database/JSON parsing.',
        solution: 'Dispatch all IO/CPU work on `Dispatchers.IO`/`Dispatchers.Default` inside `viewModelScope` and use Room `suspend`/`Flow` queries.',
      },
      {
        issue: 'R8 release builds crashing due to stripped DTO reflection fields.',
        solution: 'Prefer compile-time `kotlinx.serialization` or add explicit `@Keep` / ProGuard keep rules.',
      },
    ],
    provenance: SOFTWARE_PROVENANCE('Android Developers Official Architecture & Jetpack Compose Guide'),
  },
  {
    id: 'sw-native-ios',
    platform: 'ios',
    title: 'Native iOS & Apple Ecosystem Development (Swift 6, SwiftUI & App Store)',
    hausaTitle: 'Gina Manhajojin iPhone/iOS (Swift & SwiftUI)',
    summaryEn:
      'Production iOS engineering using Swift 6 strict concurrency (`async/await`, `Actor`, `@MainActor`), SwiftUI (`@Observable`, NavigationStack), SwiftData/CoreData, Keychain Services, URLSession, StoreKit 2, APNs push notifications, and TestFlight/App Store shipping.',
    summaryHa:
      'Ilimin gina manhajojin iPhone da iPad da yaren Swift da SwiftUI, kula da tsaron Keychain, ajiyar bayanai ta SwiftData, biyan StoreKit, da tura app zuwa TestFlight da App Store.',
    primaryLanguagesAndStacks: [
      'Swift 6 (Actors, Structured Concurrency, Sendable)',
      'SwiftUI (@Observable, NavigationStack, Animations) & UIKit Interop',
      'Persistence: SwiftData / CoreData / Keychain Services',
      'Networking: Async URLSession + Codable + BackgroundURLSession',
      'Apple Frameworks: StoreKit 2, UserNotifications (APNs), MapKit, LocalAuthentication',
    ],
    architectureBlueprint: [
      {
        layer: 'SwiftUI Declarative Views + @Observable Models',
        stackAndResponsibility:
          'Lightweight `@Observable @MainActor` state containers driving SwiftUI views with clean dependency injection and accessible Dynamic Type support.',
        hausaNote: 'Ginshikin SwiftUI mai tsabta tare da `@Observable` da `@MainActor` don UI ya riƙa canzawa cikin santsi.',
      },
      {
        layer: 'Concurrency-Safe Network & Keychain Layer',
        stackAndResponsibility:
          'Thread-safe Swift `actor` API clients with Codable validation, exponential backoff, and hardware-backed iOS Keychain storage for tokens (never UserDefaults for secrets).',
        hausaNote: 'Amfani da Swift actor don guje wa rikicin thread da adana tokens a Keychain maimakon UserDefaults.',
      },
      {
        layer: 'Profiling, Signing & App Store Connect',
        stackAndResponsibility:
          'Instruments memory/retain-cycle audit, Privacy Manifest (`PrivacyInfo.xcprivacy`), Xcode Cloud / Fastlane archive, TestFlight beta testing, and App Review compliance.',
        hausaNote: 'Duba ƙwaƙwalwar na’ura da Privacy Manifest kafin tura app zuwa TestFlight da App Store.',
      },
    ],
    buildAndReleaseWorkflow: [
      '1. Run `xcodebuild test` (XCTest / Swift Testing) + Address/Thread Sanitizer checks.',
      '2. Inspect retain cycles with Instruments Leaks & verify Privacy Manifest declarations.',
      '3. Archive & upload signed `.ipa` to App Store Connect / TestFlight.',
    ],
    pitfallsAndFixes: [
      {
        issue: 'Swift 6 data race errors or UI updates off main thread.',
        solution: 'Isolate view models with `@MainActor`, use `actor` for shared mutable caches, and pass `Sendable` DTOs.',
      },
      {
        issue: 'Memory leaks from strong `self` captures in long-lived closures/Combine sinks.',
        solution: 'Use `[weak self]` in escaping closures and prefer structured `Task` lifecycles tied to `.task { }` modifiers.',
      },
    ],
    provenance: SOFTWARE_PROVENANCE('Apple Developer Documentation — Swift 6, SwiftUI & HIG'),
  },
  {
    id: 'sw-cross-platform',
    platform: 'cross_platform',
    title: 'Cross-Platform Mobile (Flutter / Dart & React Native / Expo)',
    hausaTitle: 'Manhajar Wayoyi Biyu Lokaci Ɗaya (Flutter & React Native/Expo)',
    summaryEn:
      'Single-codebase iOS + Android production apps using Flutter (Dart 3, Riverpod/BLoC, GoRouter, Drift SQLite, Native MethodChannels) and React Native / Expo (New Architecture Fabric + TurboModules, Expo Router, TanStack Query, EAS Build).',
    summaryHa:
      'Gina manhajar Android da iPhone a lokaci guda ta amfani da Flutter (Dart) ko React Native/Expo ba tare da an rubuta code sau biyu ba, har da haɗa native features.',
    primaryLanguagesAndStacks: [
      'Flutter 3.x + Dart 3 (Sound Null Safety, Isolates)',
      'Flutter State & Routing: Riverpod / BLoC + GoRouter + Freezed',
      'React Native New Architecture + Expo SDK + Expo Router + NativeWind',
      'Local DB & Secure Storage: Drift/SQLite, Hive/Isar, FlutterSecureStorage / Expo SecureStore',
      'Native Bridges: Flutter Platform Channels (Kotlin/Swift), Expo Modules API',
    ],
    architectureBlueprint: [
      {
        layer: 'Feature-First Shared Presentation & Navigation',
        stackAndResponsibility:
          'Feature-sliced directory layout with adaptive Material/Cupertino theming, deep linking (Universal Links / App Links), and responsive screen breakpoints.',
        hausaNote: 'Raba tsarin app gida-gida (features) tare da deep links da fuska mai dacewa da Android da iPhone.',
      },
      {
        layer: 'Isolates / Background Workers & Native Bridges',
        stackAndResponsibility:
          'Offload heavy parsing/encryption to Dart `Isolate.run()` or React Native JSI Worklets, and bridge native SDKs (biometrics, BLE, background GPS) cleanly.',
        hausaNote: 'Tura ayyuka masu nauyi zuwa background thread/Isolate don app ya yi ta gudana babu makalewa.',
      },
      {
        layer: 'CI/CD Cloud Mobile Builds',
        stackAndResponsibility:
          'Automated fastlane / Codemagic / EAS Build pipelines producing signed `.aab` + `.ipa` artifacts with OTA update channels where policy permits.',
        hausaNote: 'Tsarin fitar da APK/AAB na Android da IPA na iOS ta atomatik.',
      },
    ],
    buildAndReleaseWorkflow: [
      '1. `flutter analyze && flutter test` (or `npx tsc --noEmit && jest`) + golden/widget/snapshot checks.',
      '2. `flutter build appbundle --release` & `flutter build ipa --release` (or `eas build --platform all`).',
    ],
    pitfallsAndFixes: [
      {
        issue: 'Janky scrolling or frame drops during image lists or JSON decoding.',
        solution: 'Use `ListView.builder` / `FlashList` virtualization, cache network images, and decode large JSON in `Isolate.run()`.',
      },
    ],
    provenance: SOFTWARE_PROVENANCE('Flutter Official Docs & React Native / Expo Architecture'),
  },
  {
    id: 'sw-backend-databases',
    platform: 'backend_db',
    title: 'Backend Systems, APIs, Databases, Auth & Real-Time Architecture',
    hausaTitle: 'Gina Backend, APIs, Database da Tsaron Bayanai',
    summaryEn:
      'High-reliability backend and data architecture across Node.js (Express/Fastify/NestJS), Python (FastAPI/Django), Go (Gin/Fiber/gRPC), Rust (Axum/Tokio), C# (.NET), Java (Spring Boot), PHP (Laravel), PostgreSQL, SQLite, Redis, OAuth2/JWT, and WebSockets.',
    summaryHa:
      'Ilimin gina uwar garken bayanai (Backend) da Node.js, Python FastAPI/Django, Go, Rust, Laravel ko .NET, tare da tsarin database (PostgreSQL/SQLite/Redis), auth, da APIs masu tsaro.',
    primaryLanguagesAndStacks: [
      'Node.js / TypeScript: Express, Fastify, NestJS, tRPC',
      'Python: FastAPI, Pydantic v2, Django REST, SQLAlchemy/Asyncpg',
      'Go / Rust / JVM / .NET / PHP: Gin, Axum/Tokio, Spring Boot 3, ASP.NET Core, Laravel',
      'Databases: PostgreSQL (ACID, CTEs, JSONB, pgvector), SQLite WAL, Redis, MongoDB',
      'APIs & Auth: REST OpenAPI, GraphQL, gRPC, WebSockets, OAuth2/OIDC, Argon2/scrypt, JWT Rotation',
    ],
    architectureBlueprint: [
      {
        layer: 'API Gateway, Auth & Input Validation',
        stackAndResponsibility:
          'Strict DTO validation at boundary, sliding-window rate limiting, RBAC/ownership checks on every resource route, and parameterized SQL/ORM queries.',
        hausaNote: 'Tace duk bayanan da suka shigo, tabbatar da izinin mai amfani, da hana SQL injection.',
      },
      {
        layer: 'Transactional Persistence & Caching',
        stackAndResponsibility:
          'PostgreSQL ACID transactions with optimistic locking or `SELECT FOR UPDATE` on balances/inventory, proper composite indexes, plus Redis caching & idempotency keys.',
        hausaNote: 'Amfani da transactions a database don kuɗi ko bayanai kada su lalace idan mutane da yawa suka yi amfani lokaci guda.',
      },
    ],
    buildAndReleaseWorkflow: [
      '1. Schema migration (`drizzle-kit push` / `alembic upgrade head` / `prisma migrate deploy`) with rollback strategy.',
      '2. Integration tests against isolated test database + structured JSON logging + `/healthz` readiness endpoint.',
    ],
    pitfallsAndFixes: [
      {
        issue: 'N+1 database queries slowing endpoints under load.',
        solution: 'Batch queries with SQL JOINs, DataLoader patterns, or `WHERE id = ANY($1)` plus targeted indexes.',
      },
      {
        issue: 'Broken tenant isolation (IDOR) where user A reads user B data by changing ID.',
        solution: 'Always derive `userId`/`tenantId` from the verified server session token and enforce `WHERE id = ? AND owner_id = ?`.',
      },
    ],
    provenance: SOFTWARE_PROVENANCE('OWASP API Security Top 10, PostgreSQL & Cloud-Native API Patterns'),
  },
  {
    id: 'sw-desktop-embedded',
    platform: 'desktop_embedded',
    title: 'Desktop Apps, Embedded/IoT, CLI Tools & Game Development',
    hausaTitle: 'Manhajojin Kwamfuta (Desktop), IoT, CLI da Wasanni (Games)',
    summaryEn:
      'Cross-platform desktop engineering (Tauri 2 Rust+Web, Electron secure IPC, .NET MAUI/WinUI, PySide6/Qt), embedded systems (C/C++, ESP32/Arduino, BLE/MQTT), single-binary CLIs (Go/Rust/Python), and game/3D development (Unity C#, Godot 4, Three.js).',
    summaryHa:
      'Gina manhajojin Windows/macOS/Linux (Tauri, Electron, Python Qt, .NET), shirye-shiryen na’urori/IoT (C/C++, Arduino/ESP32), kayan CLI, da wasanni ko 3D (Unity, Godot, Three.js).',
    primaryLanguagesAndStacks: [
      'Desktop: Tauri 2 (Rust + Web), Electron (contextIsolation + preload IPC), .NET MAUI / WPF, Qt/PySide6',
      'Systems & Embedded: C17/C++20, Rust no_std, ESP-IDF / Arduino / MicroPython, MQTT / BLE',
      'Game & 3D Graphics: Unity (C#), Godot 4 (GDScript), Three.js / WebGL / GLSL Shaders',
      'CLI & Scripting: Python (Typer/Click), Go (Cobra), Rust (Clap), Bash/PowerShell',
    ],
    architectureBlueprint: [
      {
        layer: 'Sandboxed UI <-> Native System Bridge',
        stackAndResponsibility:
          'Expose strictly typed IPC commands (Tauri `#[tauri::command]` or Electron `contextBridge`)—never enable `nodeIntegration: true` in renderer windows.',
        hausaNote: 'Tsare hanyar sadarwa tsakanin fuskar Desktop app da tsarin kwamfuta don kada a samu barazanar tsaro.',
      },
      {
        layer: 'Offline Local Storage, Auto-Updater & Hardware Loops',
        stackAndResponsibility:
          'Embedded SQLite storage, signed auto-updates, deterministic game/sensor tick loops decoupled from rendering FPS.',
        hausaNote: 'Ajiye bayanai a cikin kwamfuta da sabunta manhaja ta hanya mai sa hannun tsaro.',
      },
    ],
    buildAndReleaseWorkflow: [
      '1. Build native installers (MSIX/NSIS `.exe` for Windows, signed/notarized `.dmg` for macOS, `.AppImage`/`.deb` for Linux).',
      '2. Verify cross-platform file paths (`path.join` / `PathBuf`) and graceful crash recovery.',
    ],
    pitfallsAndFixes: [
      {
        issue: 'Hardcoded `/` vs `\\` paths breaking Windows/Linux cross-platform desktop apps.',
        solution: 'Always use `path.join`, OS app-data directories (`appDataDir`), and UTF-8 file encoding.',
      },
    ],
    provenance: SOFTWARE_PROVENANCE('Tauri, Electron Security Checklist, Embedded & Game Engine Docs'),
  },
  {
    id: 'sw-ai-devops-security',
    platform: 'ai_devops_security',
    title: 'AI/ML Engineering, DevOps, Automated Testing & Cyber Hardening',
    hausaTitle: 'Ilimin AI Engineering, DevOps, Testing da Tsaron Code',
    summaryEn:
      'Production AI engineering (RAG pipelines, vector indexing, structured tool calling, evaluation harnesses), PyTorch/ML workflows, Docker multi-stage containers, GitHub Actions CI/CD, Playwright/Vitest/Pytest testing, and OWASP security hardening.',
    summaryHa:
      'Ilimin gina tsarin AI da RAG, shirya Docker da CI/CD na tura app kan server, rubuta gwaje-gwaje (tests), da rufe dukkan hanyoyin kutse na tsaro.',
    primaryLanguagesAndStacks: [
      'AI/ML: Python (PyTorch, NumPy, Pandas, Scikit-Learn), Structured LLM Tool Calling, Hybrid RAG, Eval Suites',
      'Containers & Cloud: Docker Multi-Stage, Docker Compose, Kubernetes, Cloud Run, Nginx/Caddy',
      'CI/CD & Observability: GitHub Actions, OpenTelemetry, Structured Logging, Prometheus/Grafana',
      'Testing & Security: Vitest, Playwright, Pytest, OWASP Top 10, SAST, Dependency Audits',
    ],
    architectureBlueprint: [
      {
        layer: 'Reproducible Build, Container & CI Gate',
        stackAndResponsibility:
          'Multi-stage Dockerfiles running as non-root user, locked dependency manifests, automated lint + typecheck + unit + integration gates on every PR.',
        hausaNote: 'Gina Docker container marar nauyi mai tsaro tare da gwajin atomatik kafin hawa server.',
      },
      {
        layer: 'Defense-in-Depth & Verification',
        stackAndResponsibility:
          'Zero hardcoded secrets, least-privilege IAM, SSRF outbound allowlisting, rate limiting, and explicit error classification without leaking stack traces.',
        hausaNote: 'Tantance kowane shiga-da-fita don hana satar bayanai ko kuskure mai bayyana sirrin server.',
      },
    ],
    buildAndReleaseWorkflow: [
      '1. `lint -> typecheck -> unit tests -> integration tests -> container scan -> staged rollout -> health check`.',
    ],
    pitfallsAndFixes: [
      {
        issue: 'AI outputs or third-party webhooks crashing JSON parsers or leaking prompt internals.',
        solution: 'Enforce strict schema validation on model/API outputs, isolate untrusted input, and redact sensitive tokens in logs.',
      },
    ],
    provenance: SOFTWARE_PROVENANCE('NIST SSDF, OWASP ASVS, Docker & CNCF Best Practices'),
  },
];

export const SOFTWARE_PATTERNS_CATALOG: readonly SoftwarePatternEntry[] = [
  {
    id: 'pat-web-nextjs-action',
    platform: 'web',
    language: 'TypeScript / Next.js + React',
    title: 'Validated Server Action + Optimistic Typed Client Form',
    purposeEn: 'Safe full-stack web mutation with server-side validation, typed error returns, and zero API secret exposure.',
    purposeHa: 'Aika bayanai daga shafin Web zuwa Server cikin tsaro tare da tantance kuskure a bangaren server.',
    architectureFlow: 'Client Form -> Typed Submit Lock -> Server Action (Auth + Zod Validation + DB Transaction) -> Revalidate Cache',
    codeSnippet: `'use server';
import { z } from 'zod';

const CreateTaskSchema = z.object({
  title: z.string().trim().min(2).max(120),
});

export async function createTaskAction(formData: FormData, userId: string) {
  if (!userId) return { ok: false as const, error: 'Authentication required' };
  const parsed = CreateTaskSchema.safeParse({ title: formData.get('title') });
  if (!parsed.success) return { ok: false as const, error: 'Title must be 2–120 chars' };
  // Parameterized DB insert scoped to authenticated userId
  return { ok: true as const, title: parsed.data.title };
}`,
    securityAndEdgeNote: 'Always re-verify user identity inside the Server Action itself; never trust a hidden form field for userId.',
  },
  {
    id: 'pat-web-sse-stream',
    platform: 'web',
    language: 'TypeScript / Express + React',
    title: 'Cancellable SSE Streaming Client + Express Server Proxy',
    purposeEn: 'ChatGPT-grade incremental text streaming with AbortController cleanup and safe chunk buffering.',
    purposeHa: 'Nuna rubutu daki-daki yayin da AI ke amsawa tare da ikon dakatarwa (Stop) ba tare da kuskure ba.',
    architectureFlow: 'fetch() + ReadableStream -> Line Buffer Split (\\n\\n) -> Incremental State -> AbortController Cancel',
    codeSnippet: `export async function streamChat(prompt: string, onToken: (t: string) => void, signal?: AbortSignal) {
  const res = await fetch('/api/ai/stream', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt }),
    signal,
  });
  if (!res.ok || !res.body) throw new Error(\`Stream HTTP \${res.status}\`);
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\\n');
    buffer = lines.pop() ?? '';
    for (const line of lines) {
      if (line.startsWith('data: ')) {
        const chunk = JSON.parse(line.slice(6));
        if (chunk.text) onToken(chunk.text);
      }
    }
  }
}`,
    securityAndEdgeNote: 'Handle split UTF-8/JSON frames across TCP chunks via `buffer` and wire `signal` to a Stop button.',
  },
  {
    id: 'pat-android-compose-mvvm',
    platform: 'android',
    language: 'Kotlin / Jetpack Compose',
    title: 'Offline-First Android ViewModel + StateFlow + Compose Screen',
    purposeEn: 'Lifecycle-safe Android UI state management surviving configuration changes and network drops.',
    purposeHa: 'Tsarin Android ViewModel da Jetpack Compose wanda baya rasa bayanai ko da an juya waya ko network ya katse.',
    architectureFlow: 'Repository Flow (Room DB) -> ViewModel stateIn() -> collectAsStateWithLifecycle() -> Material 3 Compose',
    codeSnippet: `sealed interface OrdersUiState {
  data object Loading : OrdersUiState
  data class Ready(val items: List<String>) : OrdersUiState
  data class Error(val message: String) : OrdersUiState
}

class OrdersViewModel(private val repo: OrdersRepository) : ViewModel() {
  val uiState: StateFlow<OrdersUiState> = repo.observeOrders()
    .map<List<String>, OrdersUiState> { OrdersUiState.Ready(it) }
    .catch { emit(OrdersUiState.Error(it.message ?: "Unable to load orders")) }
    .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), OrdersUiState.Loading)
}`,
    securityAndEdgeNote: 'Store auth tokens in EncryptedSharedPreferences/Keystore and enforce HTTPS with network_security_config.',
  },
  {
    id: 'pat-ios-swiftui-actor',
    platform: 'ios',
    language: 'Swift 6 / SwiftUI',
    title: 'Concurrency-Safe Actor Client + @Observable SwiftUI ViewModel',
    purposeEn: 'Strict Swift 6 concurrency-compliant networking and reactive SwiftUI state updates.',
    purposeHa: 'Tsarin SwiftUI mai tsaron concurrency wanda yake kiran API cikin natsuwa ba tare da crash ba.',
    architectureFlow: 'Swift Actor API Client -> @MainActor @Observable ViewModel -> SwiftUI .task Lifecycle',
    codeSnippet: `actor ApiClient {
  func fetchProfile(url: URL) async throws -> UserDTO {
    var req = URLRequest(url: url)
    req.timeoutInterval = 15
    let (data, resp) = try await URLSession.shared.data(for: req)
    guard let http = resp as? HTTPURLResponse, (200..<300).contains(http.statusCode) else {
      throw URLError(.badServerResponse)
    }
    return try JSONDecoder().decode(UserDTO.self, from: data)
  }
}

@MainActor @Observable
final class ProfileViewModel {
  var profile: UserDTO?
  var errorText: String?
  func load(using client: ApiClient, url: URL) async {
    do { profile = try await client.fetchProfile(url: url) }
    catch { errorText = error.localizedDescription }
  }
}`,
    securityAndEdgeNote: 'Save bearer tokens only inside Apple Keychain (`SecItemAdd`), never `UserDefaults`.',
  },
  {
    id: 'pat-flutter-riverpod',
    platform: 'cross_platform',
    language: 'Dart / Flutter',
    title: 'Typed AsyncNotifier + Responsive Android/iOS Flutter Screen',
    purposeEn: 'Clean reactive async state with loading/error/data states and refresh support in Flutter.',
    purposeHa: 'Tsarin Flutter mai nuna loading, kuskure, ko bayanai cikin tsari guda don Android da iPhone.',
    architectureFlow: 'Repository -> AsyncNotifier<T> -> AsyncValue.when(loading, error, data)',
    codeSnippet: `class ItemsController extends AsyncNotifier<List<String>> {
  @override
  Future<List<String>> build() async => ref.read(repoProvider).fetchItems();

  Future<void> refreshItems() async {
    state = const AsyncLoading();
    state = await AsyncValue.guard(() => ref.read(repoProvider).fetchItems());
  }
}`,
    securityAndEdgeNote: 'Use `flutter_secure_storage` for tokens and isolate heavy JSON decoding with `Isolate.run()`.',
  },
  {
    id: 'pat-rn-expo-query',
    platform: 'cross_platform',
    language: 'TypeScript / React Native (Expo)',
    title: 'Expo SecureStore Auth Interceptor + Resilient Query Hook',
    purposeEn: 'Cross-platform mobile API client with secure token storage and offline retry.',
    purposeHa: 'Hanyar adana token cikin tsaro a React Native Expo da kiran API mai sake gwadawa idan network ya dawo.',
    architectureFlow: 'SecureStore -> Authenticated Fetch Wrapper -> TanStack Query Cache & Offline Retry',
    codeSnippet: `import * as SecureStore from 'expo-secure-store';

export async function authorizedFetch(url: string, init: RequestInit = {}) {
  const token = await SecureStore.getItemAsync('m2_access_token');
  const headers = new Headers(init.headers);
  if (token) headers.set('Authorization', \`Bearer \${token}\`);
  const res = await fetch(url, { ...init, headers });
  if (res.status === 401) throw new Error('SESSION_EXPIRED');
  if (!res.ok) throw new Error(\`HTTP_\${res.status}\`);
  return res.json();
}`,
    securityAndEdgeNote: 'Never persist JWTs in unencrypted `AsyncStorage`; always use `expo-secure-store` or Keychain/Keystore.',
  },
  {
    id: 'pat-backend-fastapi-pg',
    platform: 'backend_db',
    language: 'Python / FastAPI + SQL',
    title: 'Typed FastAPI Endpoint with Pydantic Validation & Safe SQL',
    purposeEn: 'High-speed async Python REST endpoint with strict schema validation and parameterized DB query.',
    purposeHa: 'Gina API mai sauri da Python FastAPI tare da tantance bayanan shiga da kare database.',
    architectureFlow: 'Pydantic Request -> Dependency Auth Guard -> Parameterized Async DB Transaction -> Typed Response',
    codeSnippet: `from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

router = APIRouter(prefix="/v1/wallets", tags=["wallets"])

class TransferIn(BaseModel):
    recipient_id: str = Field(min_length=3, max_length=64)
    amount_kobo: int = Field(gt=0, le=10_000_000)

@router.post("/transfer")
async def transfer(payload: TransferIn, current_user=Depends(require_auth), db=Depends(get_db)):
    # Use integer minor units (kobo/cents) and atomic SELECT FOR UPDATE inside transaction
    async with db.transaction():
        row = await db.fetchrow("SELECT balance_kobo FROM wallets WHERE user_id = $1 FOR UPDATE", current_user.id)
        if not row or row["balance_kobo"] < payload.amount_kobo:
            raise HTTPException(status_code=400, detail="Insufficient balance")
        await db.execute("UPDATE wallets SET balance_kobo = balance_kobo - $1 WHERE user_id = $2", payload.amount_kobo, current_user.id)
        await db.execute("UPDATE wallets SET balance_kobo = balance_kobo + $1 WHERE user_id = $2", payload.amount_kobo, payload.recipient_id)
    return {"status": "completed"}`,
    securityAndEdgeNote: 'Always store money as integer minor units (kobo/cents) instead of floats and lock rows inside a transaction.',
  },
  {
    id: 'pat-backend-go-rust',
    platform: 'backend_db',
    language: 'Go / Rust',
    title: 'Graceful Shutdown & Context-Timeout HTTP Microservice (Go)',
    purposeEn: 'Production Go HTTP handler with context timeouts, structured errors, and zero-drop SIGTERM shutdown.',
    purposeHa: 'Tsarin uwar garken Go mai sauri da ke dakatar da kowane request idan lokaci ya cika kuma ya rufe server cikin aminci.',
    architectureFlow: 'Incoming HTTP -> Context Timeout -> Handler -> Signal Notify SIGTERM -> Graceful Shutdown',
    codeSnippet: `func withTimeout(next http.Handler, d time.Duration) http.Handler {
  return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
    ctx, cancel := context.WithTimeout(r.Context(), d)
    defer cancel()
    next.ServeHTTP(w, r.WithContext(ctx))
  })
}`,
    securityAndEdgeNote: 'Always set `ReadHeaderTimeout`, `WriteTimeout`, and request context deadlines on internet-facing Go servers.',
  },
  {
    id: 'pat-desktop-tauri',
    platform: 'desktop_embedded',
    language: 'Rust / Tauri 2 + TypeScript',
    title: 'Sandboxed Desktop IPC Command (Tauri 2 Rust Backend)',
    purposeEn: 'Memory-safe native file/system operation invoked from web UI with path traversal protection.',
    purposeHa: 'Hanyar Desktop app (Tauri) inda Rust ke aiki mai ƙarfi sannan ya tura sakamako zuwa UI cikin tsaro.',
    architectureFlow: 'Web UI invoke() -> Tauri Typed Rust Command -> Canonical Path Guard -> Result',
    codeSnippet: `#[tauri::command]
fn read_app_note(app: tauri::AppHandle, filename: String) -> Result<String, String> {
  if filename.contains("..") || filename.contains('/') || filename.contains('\\\\') {
    return Err("Invalid filename".into());
  }
  let dir = app.path().app_data_dir().map_err(|e| e.to_string())?;
  std::fs::read_to_string(dir.join(filename)).map_err(|e| e.to_string())
}`,
    securityAndEdgeNote: 'Validate filenames against `..` and path separators before joining with `app_data_dir`.',
  },
  {
    id: 'pat-devops-docker',
    platform: 'ai_devops_security',
    language: 'Docker / CI-CD',
    title: 'Multi-Stage Non-Root Production Dockerfile (Node/TypeScript)',
    purposeEn: 'Lean, hardened production container separating build dependencies from minimal runtime image.',
    purposeHa: 'Tsarin Docker mai rage girman app da gudanar da shi ba tare da root user ba don ƙarin tsaro.',
    architectureFlow: 'Builder Stage (npm ci + build) -> Runner Stage (dist + prod deps + non-root USER)',
    codeSnippet: `FROM node:22-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
RUN addgroup -S appgrp && adduser -S appusr -G appgrp
COPY --from=builder /app/package*.json ./
RUN npm ci --omit=dev
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/server.ts ./server.ts
USER appusr
EXPOSE 3000
CMD ["npx", "tsx", "server.ts"]`,
    securityAndEdgeNote: 'Never copy `.env` or secret keys into Docker image layers; inject secrets strictly at runtime.',
  },
];

export function searchSoftwareKnowledge(
  query: string,
  platformFilter?: SoftwarePlatformId
): { guides: SoftwarePlatformGuide[]; patterns: SoftwarePatternEntry[] } {
  const q = (query || '').trim().toLowerCase();
  const tokens = q.split(/[^a-z0-9_+#.\u00c0-\u024f]+/).filter((t) => t.length >= 2);

  const scoreText = (hay: string) => {
    if (tokens.length === 0) return 1;
    const lower = hay.toLowerCase();
    let score = 0;
    for (const t of tokens) {
      if (lower.includes(t)) score += 1;
    }
    return score;
  };

  const guides = SOFTWARE_PLATFORM_GUIDES.filter((g) => !platformFilter || g.platform === platformFilter)
    .map((g) => {
      const surface = `${g.title} ${g.hausaTitle} ${g.summaryEn} ${g.summaryHa} ${g.primaryLanguagesAndStacks.join(' ')} ${g.architectureBlueprint
        .map((b) => `${b.layer} ${b.stackAndResponsibility} ${b.hausaNote}`)
        .join(' ')}`;
      return { g, score: scoreText(surface) };
    })
    .filter((item) => !q || item.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((item) => item.g);

  const patterns = SOFTWARE_PATTERNS_CATALOG.filter((p) => !platformFilter || p.platform === platformFilter)
    .map((p) => {
      const surface = `${p.title} ${p.language} ${p.platform} ${p.purposeEn} ${p.purposeHa} ${p.architectureFlow} ${p.codeSnippet}`;
      return { p, score: scoreText(surface) };
    })
    .filter((item) => !q || item.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((item) => item.p);

  return {
    guides: guides.length > 0 ? guides : SOFTWARE_PLATFORM_GUIDES.filter((g) => !platformFilter || g.platform === platformFilter),
    patterns: patterns.length > 0 ? patterns : SOFTWARE_PATTERNS_CATALOG.filter((p) => !platformFilter || p.platform === platformFilter),
  };
}

export function buildSoftwareAcademyPromptAddon(query: string): string {
  const q = (query || '').trim();
  if (!q) return '';

  const isProgrammingOrAppQuery =
    /\b(program(?:ming)?|cod(?:e|ing)|software|develop(?:er|ment)?|app(?:lication)?|web\s*app|website|frontend|backend|full[\s-]?stack|android|ios|iphone|ipad|kotlin|jetpack\s*compose|swift|swiftui|flutter|dart|react\s*native|expo|react|next\.?js|vite|vue|nuxt|svelte|angular|tailwind|node\.?js|express|nestjs|python|fastapi|django|flask|pytorch|golang|go\b|rust|axum|tokio|java\b|spring\s*boot|c#|dotnet|\.net|c\+\+|php|laravel|ruby|rails|sql|postgres(?:ql)?|sqlite|mysql|mongodb|redis|prisma|drizzle|graphql|rest\s*api|grpc|websocket|sse|jwt|oauth|docker|kubernetes|ci\/cd|github\s*actions|tauri|electron|unity|godot|three\.?js|esp32|arduino|pwa|service\s*worker|manhaja|shafin\s*yanar\s*gizo|rubuta\s*code|gyara\s*code|kuskure|error|bug|compile|build|deploy|database|schema|git)\b/i.test(
      q
    );

  if (!isProgrammingOrAppQuery) return '';

  const matched = searchSoftwareKnowledge(q);
  const topGuides = matched.guides.slice(0, 2);
  const topPatterns = matched.patterns.slice(0, 2);

  return `M2 PRINCIPAL SOFTWARE & MULTI-PLATFORM APP ENGINEERING ENGINE (EXPERT LEVEL):
- Active Platform Context: ${topGuides.map((g) => g.title).join(' | ')}
- Relevant Engineering Patterns: ${topPatterns.map((p) => `${p.language}: ${p.title}`).join('; ')}
- Beyond-ChatGPT Principal Engineering Standard (MANDATORY):
  1. Complete, Runnable, Zero-Placeholder Code: Write complete imports, types, error handling, edge-case checks, and clean logic inside fenced code blocks (\`\`\`language). NEVER emit "// TODO", "// implement later", "...rest of code", or skipped functions.
  2. Full-Lifecycle Multi-Platform Mastery: Cover Web (React/Next.js/Vite/Vue/Svelte/PWA), Native Android (Kotlin/Jetpack Compose/Room/AAB), Native iOS (Swift 6/SwiftUI/SwiftData/Keychain/App Store), Cross-Platform (Flutter/React Native/Expo), Backend & DB (Node/Python/Go/Rust/C#/Java/PHP/PostgreSQL/SQLite/Redis), Desktop/Embedded/Games (Tauri/Electron/C++/Unity/Godot), and DevOps/Testing/AI Engineering seamlessly.
  3. Security & Reliability by Default: Use parameterized SQL/ORM queries, server-side secret isolation, input validation, auth/ownership guards, AbortController/concurrency safety, and state recovery.
  4. Practical End-to-End Delivery: When building or architecting an app, provide clear folder/file structure, exact schema + backend + frontend/mobile implementation, install/run/build commands, and explain clearly in the user's requested language (Hausa, English, Arabic, French, etc.) with authentic bilingual clarity.`;
}
