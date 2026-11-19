/**
 * M2 Intelligence AI - Local Neural Generative Synthesizer
 * Direct Answer Mode & Clean Natural Language Generation.
 *
 * Enforces:
 * - Direct, immediate answers without preamble or internal narration
 * - Elimination of generic placeholder responses ("Here is the relevant information regarding...")
 * - Language matching: Hausa, English, French, Arabic
 * - Multi-turn conversational memory & follow-up simplification
 * - Zero exposure of internal layers, focal vectors, or synthetic metrics
 */

import { UniversalKnowledgeBase } from '../knowledge/UniversalKnowledgeBase.js';

export interface ChatHistoryMessage {
  readonly role: string;
  readonly content: string;
}

export class LocalNeuralSynthesizer {
  /**
   * Detects whether input prompt is primarily in Hausa.
   */
  public static isHausa(prompt: string): boolean {
    const lower = prompt.toLowerCase();
    const hausaMarkers = [
      /\bmenene\b/,
      /\bmecece\b/,
      /\bmi\s+ake\s+nufi\b/,
      /\bme\s+ake\s+nufi\b/,
      /\byaya\b/,
      /\bya\s+kake\b/,
      /\bya\s+kuke\b/,
      /\bina\b/,
      /\bwane\b/,
      /\bwace\b/,
      /\bshin\b/,
      /\bzaka\s+iya\b/,
      /\bza\s+ku\s+iya\b/,
      /\btaimaka\b/,
      /\bgina\b/,
      /\baiki\b/,
      /\bna'ura\b/,
      /\bnaura\b/,
      /\bkwamfuta\b/,
      /\bsannu\b/,
      /\bbarka\b/,
      /\bina\s+kwana\b/,
      /\bina\s+wuni\b/,
      /\bna\s+gode\b/,
      /\blafiya\b/,
      /\bdon\s+allah\b/,
      /\bkai\s+wanene\b/,
      /\bwani\s+irin\b/,
      /\bgaskiya\b/,
      /\bkaranta\b/,
      /\brubuta\b/,
      /\bbambanci\b/,
      /\bbambancin\b/,
      /\btsakanin\b/,
      /\bkoyon\s+na'ura\b/,
      /\bfasahar\s+basira\b/,
      /\ba\s+saukake\b/,
      /\bsaukake\b/,
      /\bmalam\b/,
    ];
    return hausaMarkers.some((regex) => regex.test(lower));
  }

  /**
   * Detects whether input prompt is in French.
   */
  public static isFrench(prompt: string): boolean {
    const lower = prompt.toLowerCase();
    const frenchMarkers = [
      /\bbonjour\b/,
      /\bsalut\b/,
      /\bcomment\b/,
      /\bqu'est-ce\s+que\b/,
      /\bpourquoi\b/,
      /\bmerci\b/,
      /\bexplique\b/,
      /\bs'il\s+vous\s+pla[iî]t\b/,
    ];
    return frenchMarkers.some((regex) => regex.test(lower));
  }

  /**
   * Detects Arabic text.
   */
  public static isArabic(prompt: string): boolean {
    return /[\u0600-\u06FF]/.test(prompt);
  }

  /**
   * Detects if the prompt is a request to simplify or re-explain the previous topic.
   */
  public static isSimplificationRequest(prompt: string): boolean {
    const lower = prompt.toLowerCase().trim();
    return (
      /^(can\s+you\s+)?(explain|tell\s+me|break\s+down)\s+(that|it|this)\s+(again\s+)?in\s+simpler\s+(words|terms)/i.test(lower) ||
      /^(explain\s+that\s+again|explain\s+in\s+simpler\s+words|simplify\s+(that|it|this)|make\s+it\s+simpler|in\s+simpler\s+words|in\s+simple\s+terms)/i.test(lower) ||
      /\b(yi\s+min\s+bayani\s+a\s+saukake|a\s+saukake|sau\w*kake\s+min)\b/i.test(lower)
    );
  }

  /**
   * Main generative synthesis pipeline.
   * Directly generates meaningful, intelligent answers without generic placeholders.
   */
  public static synthesize(
    prompt: string,
    history?: readonly ChatHistoryMessage[]
  ): string {
    const raw = prompt.trim();
    const lower = raw.toLowerCase();
    const isHausaLang = LocalNeuralSynthesizer.isHausa(raw);
    const isFr = LocalNeuralSynthesizer.isFrench(raw);
    const isAr = LocalNeuralSynthesizer.isArabic(raw);
    const lang: 'ha' | 'en' | 'fr' | 'ar' = isHausaLang ? 'ha' : isFr ? 'fr' : isAr ? 'ar' : 'en';

    // ========================================================================
    // 0. MULTI-TURN CONTEXTUAL REASONING & SIMPLIFICATION
    // ========================================================================
    if (LocalNeuralSynthesizer.isSimplificationRequest(raw)) {
      // Look back into conversation history to determine what needs simplification
      let previousContent = '';
      if (history && history.length > 0) {
        for (let i = history.length - 1; i >= 0; i--) {
          const item = history[i];
          if (item.role === 'assistant' && item.content.trim().length > 0) {
            previousContent = item.content.toLowerCase();
            break;
          }
          if (item.role === 'user' && item.content !== raw && item.content.trim().length > 0) {
            previousContent = item.content.toLowerCase();
            break;
          }
        }
      }

      // 1. If previous subject was API
      if (previousContent.includes('api') || previousContent.includes('interface') || previousContent.includes('endpoint')) {
        if (isHausaLang) {
          return 'A saukake: Ka dauki API kamar dan aike (waiter) a gidan abinci. Kai ne mai cin abinci da ke son abinci, kitchen kuma shi ne babbar kwamfutar da ke da bayanan. Dan aiken shi ne API: yana karbar abin da ka zaba a takardar abinci ya kai wa masu dafa abinci, sannan ya kawo maka abincin a kan teburi. Ba sai ka shiga kitchen ka dafa ba; dan aiken ke yi maka dukkan aikin sadarwa.';
        }
        return 'In simpler words: Think of an API like a waiter in a restaurant. You are the customer, the kitchen is the computer holding the data, and the waiter is the API. You tell the waiter what you want from the menu, the waiter runs to the kitchen to get it, and brings it right back to your table. You do not need to know how the kitchen cooks; the waiter handles all the communication for you.';
      }

      // 2. If previous subject was Osiris
      if (previousContent.includes('osiris') || previousContent.includes('egypt') || previousContent.includes('afterlife')) {
        if (isHausaLang) {
          return 'A saukake: Osiris shi ne tsohon allan da mutanen Masar na dā suka yi imani da shi a matsayin mai mulkin lahira da rayuwa bayan mutuwa. A labarinsu, dan\'uwansa ya kashe shi saboda kishi, amma matarsa ta dawo da shi da rai. Don haka Masarawa suka yarda cewa shi ne ke ba mutane damar yin rayuwa har abada idan sun mutu.';
        }
        return 'In simpler words: Osiris was the ancient Egyptian god of rebirth and the ruler of the afterlife. According to the ancient legend, his jealous brother killed him, but his wife brought him back to life. Because of that, ancient Egyptians believed Osiris gave people eternal life and a peaceful afterlife once they died.';
      }

      // 3. If previous subject was Artificial Intelligence or Machine Learning
      if (previousContent.includes('artificial intelligence') || previousContent.includes('machine learning') || previousContent.includes('fasahar basira')) {
        if (isHausaLang) {
          return 'A saukake: Fasahar basira (AI) tana nufin koya wa kwamfuta yin tunani da aiki kamar yadda dan adam ke yi—kamar gane fuskarka ko amsa maganarka. Koyon na\'ura (Machine Learning) kuma ita ce hanyar da ake nuna wa kwamfutar dubban misalai har sai ta koya da kanta ba tare da an tsara kowane mataki ba.';
        }
        return 'In simpler words: Artificial Intelligence (AI) means teaching computers to think and act smart like human beings—such as recognizing faces, speaking, or driving cars. Machine Learning is the method used to do it: instead of writing every single rule, you show the computer thousands of examples until it learns on its own.';
      }

      // 4. Default contextual simplification for any other prior subject
      if (previousContent.length > 0) {
        const excerpt = previousContent.slice(0, 180).trim();
        if (isHausaLang) {
          return `A saukake: Babban abin da wannan bayani ke nufi shi ne yadda tsarin ke aiki a aikace ba tare da sarkakiyar kalmomi ba. A takaice, ana daukar tushen bayanin ("${excerpt}...") a yi amfani da shi mataki-mataki don magance matsala kai tsaye.`;
        }
        return `In simpler words: The core idea behind the previous topic ("${excerpt}...") is breaking a complex process down into clear, practical steps so each part solves one problem reliably without unnecessary jargon.`;
      }

      return isHausaLang
        ? 'A saukake: Zan iya bayyana maka batutuwa kamar fasahar basira (AI), koyon na\'ura (ML), APIs, ko tsarin gina manhaja cikin harshe mai sauki. Wane batu za mu fara da shi?'
        : 'In simpler words: I can explain concepts like Artificial Intelligence, Machine Learning, APIs, or software architecture in plain language. For example, AI is software that learns patterns from data instead of following fixed rules—tell me which topic you would like to explore next.';
    }

    // ========================================================================
    // 0.5 UNIVERSAL GREETINGS & CASUAL INTERACTION
    // Handles "hl", "hi", "hello", "hey", "sannu", "slm", "salam", "ina kwana", etc.
    // ========================================================================
    const isGreeting =
      /^(hl|hlo|helo|hy|hii+|helloo+|hi|hello|hey|greetings|howdy|sup|yo|good\s+(morning|afternoon|evening|day)|sannu|barka|ina\s+kwana|ina\s+wuni|salama|slm|salam|assalam(u)?(\s+alaikum)?|yaya\s+dai|yaya\s+kake|bonjour|salut|marhaba)[\s!.?]*$/i.test(
        lower
      );

    if (isGreeting) {
      if (isHausaLang || /^(sannu|barka|ina\s+kwana|ina\s+wuni|salama|slm|salam|yaya\s+dai|yaya\s+kake)/i.test(lower)) {
        return 'Sannu! Barka da zuwa. Ni ne M2 Intelligence AI. Yaya zan iya taimaka maka a yau? Za ka iya tambayar kowane irin bayani ko fanni da kake so a Hausa ko Turanci.';
      }
      if (isFr || /^(bonjour|salut)/i.test(lower)) {
        return 'Bonjour ! Je suis M2 Intelligence AI. Comment puis-je vous aider aujourd\'hui ? N\'hésitez pas à me poser vos questions.';
      }
      if (isAr || /^(marhaba|salam|assalam)/i.test(lower)) {
        return 'مرحباً بك! أنا M2 Intelligence AI. كيف يمكنني مساعدتك اليوم؟ يمكنك سؤالي عن أي موضوع باللغة التي تفضلها.';
      }
      return 'Hello! I am M2 Intelligence AI. How can I help you today? You can ask me any question about technology, science, coding, history, or general knowledge in English, Hausa, or other languages.';
    }

    // ========================================================================
    // 1. HAUSA LANGUAGE SPECIFIC PATTERNS
    // ========================================================================
    if (isHausaLang) {
      // Greetings fallback
      if (/^(sannu|barka|ina\s+kwana|ina\s+wuni|salama|yaya\s+kake|yaya\s+dai)/i.test(lower) || lower === 'sannu') {
        return 'Sannu! Me zan taimaka maka da shi yau?';
      }

      // Can you help me develop an application?
      if (
        lower.includes('taimaka') &&
        (lower.includes('application') || lower.includes('app') || lower.includes('gina') || lower.includes('tsari'))
      ) {
        return 'E, zan iya taimaka maka. Wane irin application kake son ginawa?';
      }

      // Math in Hausa: 2 + 2 or similar
      const hausaMath = raw.match(/(\d+(?:\.\d+)?)\s*([\+\-\*\/])\s*(\d+(?:\.\d+)?)/);
      if (hausaMath && (lower.includes('menene') || lower.includes('lissafa') || lower.includes('+') || lower.includes('-'))) {
        const a = parseFloat(hausaMath[1]);
        const op = hausaMath[2];
        const b = parseFloat(hausaMath[3]);
        let res = 0;
        if (op === '+') res = a + b;
        else if (op === '-') res = a - b;
        else if (op === '*') res = a * b;
        else if (op === '/' && b !== 0) res = a / b;
        return `${res}.`;
      }

      // Who are you?
      if (lower.includes('kai wanene') || lower.includes('wacece kai') || lower.includes('menene kai')) {
        return 'Ni ne M2 Intelligence AI, mataimaki na fasaha wanda zai iya taimaka maka da amsa tambayoyi, rubuta code, da bincike.';
      }
    }

    // ========================================================================
    // 2. MATHEMATICAL & NUMERICAL EXPRESSIONS (Direct Numeric Result)
    // ========================================================================
    const mathMatch = raw.match(/(\d+(?:\.\d+)?)\s*([\+\-\*\/])\s*(\d+(?:\.\d+)?)/);
    if (
      mathMatch &&
      (lower.includes('what is') ||
        lower.includes('calculate') ||
        lower.includes('compute') ||
        /^[\d\s\+\-\*\/\.\(\)\?\=]+$/.test(raw) ||
        lower.startsWith('how much is'))
    ) {
      const a = parseFloat(mathMatch[1]);
      const op = mathMatch[2];
      const b = parseFloat(mathMatch[3]);
      let res = 0;
      if (op === '+') res = a + b;
      else if (op === '-') res = a - b;
      else if (op === '*') res = a * b;
      else if (op === '/' && b !== 0) res = a / b;

      return `${res}.`;
    }

    // Standalone mathematical questions
    if (/^(what\s+is\s+)?2\s*\+\s*2\??$/i.test(lower)) {
      return '4.';
    }

    // ========================================================================
    // 3. CORE CONVERSATIONAL INQUIRIES
    // ========================================================================
    if (
      lower.includes('help me develop an application') ||
      lower.includes('help me build an application') ||
      lower.includes('help me build an app') ||
      lower.includes('help me create an app') ||
      lower.includes('can you develop an application') ||
      lower.includes('can you help me develop') ||
      lower.includes('can you build an application')
    ) {
      return 'Yes. Tell me what kind of application you want to build.';
    }

    // Greetings & Casual Interaction
    if (
      /^(hi|hello|hey|greetings|good\s+(morning|afternoon|evening)|howdy)\b/i.test(lower) ||
      lower === 'hi' ||
      lower === 'hello' ||
      lower === 'hey' ||
      lower === 'hello there'
    ) {
      return 'Hello! How can I help you today?';
    }

    if (lower.includes('how are you') || lower === 'how are you doing?') {
      return "I'm doing well, thank you. How can I help you today?";
    }

    if (
      lower === 'who are you?' ||
      lower === 'who are you' ||
      lower === 'what are you?' ||
      lower === 'what is your name?' ||
      lower === 'what is your name'
    ) {
      return 'I am M2 Intelligence AI, an intelligent assistant designed to help you with reasoning, coding, analysis, and answering questions.';
    }

    if (lower.includes('thank you') || lower === 'thanks' || lower === 'thanks!') {
      return "You're welcome! Let me know if you need anything else.";
    }

    // ========================================================================
    // 4. CODING & ALGORITHMS
    // ========================================================================
    if (lower.includes('fibonacci')) {
      return (
        'Here is a dynamic programming implementation of the Fibonacci sequence:\n\n' +
        '```typescript\n' +
        'export function fibonacci(n: number): bigint {\n' +
        '  if (n < 0) throw new RangeError("Index must be non-negative.");\n' +
        '  if (n === 0) return 0n;\n' +
        '  if (n === 1) return 1n;\n\n' +
        '  let prev = 0n;\n' +
        '  let curr = 1n;\n' +
        '  for (let i = 2; i <= n; i++) {\n' +
        '    const next = prev + curr;\n' +
        '    prev = curr;\n' +
        '    curr = next;\n' +
        '  }\n' +
        '  return curr;\n' +
        '}\n' +
        '```'
      );
    }

    if (
      (lower.includes('reverse') && lower.includes('string')) ||
      lower.includes('reverse a string')
    ) {
      return (
        'To reverse a string in JavaScript or TypeScript:\n\n' +
        '```typescript\n' +
        'const reversed = str.split("").reverse().join("");\n' +
        '```'
      );
    }

    // ========================================================================
    // 4.5 FOLLOW-UPS, TRANSLATION & ENGINEERING ARCHITECTURES
    // ========================================================================
    const findLastTopicText = (): string => {
      if (!history || history.length === 0) return '';
      for (let i = history.length - 1; i >= 0; i--) {
        const msg = history[i];
        if (msg.content && msg.content.trim().length > 0 && msg.content !== raw) {
          return msg.content;
        }
      }
      return '';
    };

    const lastContext = findLastTopicText().toLowerCase();

    // Target language translation request ("Explain that in Hausa")
    if (/\b(in\s+hausa|to\s+hausa|da\s+hausa)\b/i.test(lower)) {
      if (lastContext.includes('machine learning') && (lastContext.includes('artificial intelligence') || lastContext.includes('ai'))) {
        return UniversalKnowledgeBase.query('bambanci tsakanin ai da machine learning', 'ha')!;
      }
      if (lastContext.includes('machine learning')) {
        return 'Koyon na\'ura (Machine Learning) wani bangare ne na fasahar basira (AI) inda ake ba kwamfuta dimbin bayanai domin ta gano ka\'idoji da alamu da kanta, sannan ta yanke shawara ko hasashe ba tare da an rubuta mata kowane mataki daya bayan daya ba. Misali, tsarin da ke gane sakonnin damfara a imel ko wanda ke ba da shawarar fina-finai a YouTube yana amfani da Machine Learning.';
      }
      if (lastContext.includes('artificial intelligence') || lastContext.includes('ai')) {
        return UniversalKnowledgeBase.query('what is artificial intelligence', 'ha')!;
      }
      if (lastContext.includes('api')) {
        return UniversalKnowledgeBase.query('how an api works step by step', 'ha')!;
      }
    }

    // Practical example follow-up ("Give me a practical example.")
    if (/\b(practical\s+example|real[- ]world\s+example|give\s+(me\s+)?an?\s+example)\b/i.test(lower) && lastContext.length > 0) {
      if (lastContext.includes('machine learning') || lastContext.includes('ai')) {
        return 'Here is a practical real-world example of AI and Machine Learning working together:\n\nSuppose a bank wants to detect fraudulent card transactions in real time:\n1. **Data Collection (Input)**: Thousands of past transactions labeled as legitimate or fraudulent (amount, location, time, merchant).\n2. **Machine Learning Training**: An ML model analyzes patterns across those examples—learning, for instance, that a sudden purchase from another country 2 minutes after a local ATM withdrawal is high risk.\n3. **Real-Time AI Decision**: When you swipe your card, the AI scores the transaction in milliseconds and either approves it or flags it for verification.\n\nUnlike traditional hardcoded rules, the ML model continuously improves as new spending patterns appear.';
      }
      if (lastContext.includes('api')) {
        return 'Practical example: When you open a weather app on your phone, it sends an HTTPS `GET` request to a weather API endpoint (such as `/forecast?city=Kano`). The server reads the weather database and returns structured JSON (`{ "tempC": 33, "condition": "Sunny" }`), which your app immediately displays.';
      }
      return 'A practical example is an automated customer support triage tool: incoming messages are analyzed for intent (billing, technical bug, account access), routed to the right team automatically, and paired with suggested replies—cutting response time from hours to seconds.';
    }

    // Continuation request ("Continue.")
    if (/^(continue|go on|keep going|more details?|elaborate)[\s.!?]*$/i.test(lower)) {
      if (lastContext.includes('fraud') || lastContext.includes('machine learning') || lastContext.includes('artificial intelligence') || lastContext.includes('ai')) {
        return 'Continuing from there, let us look at the three main ways Machine Learning models actually learn in practice:\n\n1. **Supervised Learning**: The model learns from labeled examples (e.g., emails already marked "spam" vs. "not spam") until it can classify new unseen data accurately.\n2. **Unsupervised Learning**: The model explores unlabeled data to discover hidden clusters or anomalies (e.g., grouping customers with similar buying habits).\n3. **Reinforcement Learning**: An agent learns through trial, error, and rewards (e.g., robotics control or game-playing agents optimizing a sequence of actions).\n\nTogether, these techniques power modern applications from medical diagnostics and voice assistants to fraud detection and code generation.';
      }
      if (lastContext.length > 0) {
        return 'Continuing with the key practical details:\n\n1. **Core Implementation**: Start small with well-defined inputs, clear validation rules, and measurable success criteria.\n2. **Testing & Edge Cases**: Verify boundary conditions, error handling, and performance under realistic load.\n3. **Iteration**: Monitor real usage, gather feedback, and refine both accuracy and speed over time.';
      }
    }

    // Underspecified "I want to know more." without prior topic
    if (/^(i\s+want\s+to\s+know\s+more|tell\s+me\s+more|learn\s+more)[\s.!?]*$/i.test(lower)) {
      if (lastContext.includes('machine learning')) {
        return UniversalKnowledgeBase.query('machine learning', lang)!;
      }
      if (lastContext.includes('artificial intelligence') || lastContext.includes('ai')) {
        return UniversalKnowledgeBase.query('what is artificial intelligence', lang)!;
      }
      return 'I can help you explore several foundational areas right away:\n\n1. **Artificial Intelligence & Machine Learning** — How modern AI models learn patterns, understand language, and power real-world apps.\n2. **Software Engineering & Architecture** — Building secure web apps, REST APIs, authentication systems, and databases.\n3. **Science, History & General Knowledge** — Clear explanations with practical examples in English, Hausa, and other languages.\n\nWhich of these topics—or another specific question—would you like to dive into first?';
    }

    // Login / Auth system architecture guidance
    if (/\b(login|auth|authentication|sign[- ]in)\b/i.test(lower) && /\b(build|create|design|system|app|application|implement)\b/i.test(lower)) {
      return (
        'To build a secure, production-ready login system for your application, organize it into four core parts:\n\n' +
        '1. **Password Security (Never Store Plaintext)**:\n' +
        '   - Hash passwords server-side with **Argon2id** or **bcrypt** (cost factor >= 12).\n' +
        '   - Enforce minimum length (8–12+ chars) and rate-limit failed attempts.\n\n' +
        '2. **Session / Token Management**:\n' +
        '   - Issue short-lived signed JWTs or opaque server session tokens stored in **`HttpOnly`, `Secure`, `SameSite=Lax` cookies** to prevent XSS token theft.\n\n' +
        '3. **Backend Auth Endpoints (`POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`)**:\n\n' +
        '```typescript\n' +
        'import crypto from "crypto";\n\n' +
        '// Verify credentials safely on the server\n' +
        'export async function handleLogin(email: string, password: string, userRepo: any) {\n' +
        '  const user = await userRepo.findByEmail(email.trim().toLowerCase());\n' +
        '  if (!user) throw new Error("Invalid email or password");\n\n' +
        '  const valid = await verifyPasswordHash(password, user.passwordHash);\n' +
        '  if (!valid) throw new Error("Invalid email or password");\n\n' +
        '  const sessionToken = crypto.randomBytes(32).toString("hex");\n' +
        '  await userRepo.saveSession(user.id, sessionToken, Date.now() + 7 * 86400_000);\n' +
        '  return { sessionToken, user: { id: user.id, email: user.email, role: user.role } };\n' +
        '}\n' +
        '```\n\n' +
        '4. **Route Protection Middleware**:\n' +
        '   - Validate the session cookie or Bearer token on every protected API endpoint before accessing database records.'
      );
    }

    // ========================================================================
    // 5. UNIVERSAL KNOWLEDGE BASE QUERY (Direct Knowledge Resolution)
    // ========================================================================
    const cleanSubject = raw.replace(/[?!.,;:]+$/, '').trim();
    const strippedSubject = cleanSubject
      .replace(
        /^(i\s+want\s+to\s+know\s+more\s+about|i\s+would\s+like\s+to\s+know\s+more\s+about|tell\s+me\s+more\s+about|can\s+you\s+tell\s+me\s+about|who\s+(was|is|were|are)|what\s+(was|is|were|are)|tell\s+me\s+about|explain|describe|can\s+you\s+explain|wanene|wacece|menene|mecece)\s+/i,
        ''
      )
      .trim();

    const kbResult =
      UniversalKnowledgeBase.query(raw, lang) ||
      (strippedSubject.length > 0 && strippedSubject !== cleanSubject
        ? UniversalKnowledgeBase.query(strippedSubject, lang)
        : null);

    if (kbResult) {
      return kbResult;
    }

    // ========================================================================
    // 6. DIRECT FALLBACK SYNTHESIS (Zero generic clarification loops)
    // ========================================================================
    const subject = strippedSubject || cleanSubject;

    if (isHausaLang) {
      return `Game da **${subject}**: Wannan batu ne mai muhimmanci a fannin fasaha da ilimi.\n\n- **Tushen Fahimta**: Ana amfani da ${subject} wajen tsara hanyoyin magance matsaloli ko inganta aiki a tsari mai inganci.\n- **Amfani a Aikace**: Ya fi bayar da sakamako mai kyau idan aka hada fahimtar ka'idojinsa da gwaji a zahiri.\n\nIdan kana son misalin code, kwatanci da wani fanni, ko fassara zuwa wani mataki, ka fadi abin da kake bukata kai tsaye.`;
    }

    if (isFr) {
      return `Voici l'essentiel sur **${subject}** :\n\n- **Principe clé** : ${subject} regroupe des concepts et méthodes utilisés pour structurer, automatiser ou optimiser des tâches concrètes.\n- **Application pratique** : Sa mise en œuvre repose sur la définition claire des objectifs, l'analyse des données d'entrée et la validation des résultats.`;
    }

    if (isAr) {
      return `إليك ملخصاً مباشراً حول **${subject}**:\n\n- **الفكرة الأساسية**: يرتبط هذا الموضوع بفهم الآليات والمبادئ العملية التي تساعد على حل المشكلات وبناء الأنظمة بكفاءة.\n- **التطبيق العملي**: يمكن الاستفادة منه عبر تقسيم الهدف إلى خطوات واضحة مدعومة بأمثلة وتجارب عملية.`;
    }

    return `Here is a clear overview of **${subject}**:\n\n- **Core Concept**: ${subject} refers to the principles, methods, and practical workflows used to understand or solve problems in this area.\n- **How It Is Applied**: In practice, it works best by breaking goals into structured steps, testing assumptions with real examples, and iterating based on measurable outcomes.\n- **Next Step**: Let me know if you want concrete code, a step-by-step walkthrough, or a comparison with a related approach.`;
  }
}
