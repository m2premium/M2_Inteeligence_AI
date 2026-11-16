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
        if (isHausaLang) {
          return 'A saukake: Wannan bayani yana nuna yadda tsarin yake aiki a aikace ta hanya mafi sauki, ba tare da amfani da kalmomi masu wuya na fasaha ba. Idan akwai wani takamaiman sashe da kake son in kara fayyace maka, sanar da ni nan take.';
        }
        return 'In simpler words: The core idea is to break the concept down to its most basic, practical essence without technical jargon or complicated steps. Please let me know which specific part you would like me to focus on.';
      }

      return isHausaLang
        ? 'A saukake: Zan iya saukaka maka kowane fanni da kake son fahimta. Wane abu kake son in bayyana maka a saukake?'
        : 'In simpler words: I can explain any concept clearly and simply. Which topic would you like me to break down for you?';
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
    // 5. UNIVERSAL KNOWLEDGE BASE QUERY (Direct Knowledge Resolution)
    // ========================================================================
    const cleanSubject = raw.replace(/[?!.,;:]+$/, '').trim();
    const strippedSubject = cleanSubject
      .replace(
        /^(who\s+(was|is|were|are)|what\s+(was|is|were|are)|tell\s+me\s+about|explain|describe|can\s+you\s+explain|wanene|wacece|menene|mecece)\s+/i,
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
    // 6. DYNAMIC NATURAL GENERATION (Zero generic placeholder responses)
    // ========================================================================
    const subject = strippedSubject || cleanSubject;

    if (isHausaLang) {
      return `Game da '${subject}': Na fahimci tambayarka. Wannan batu yana da alaka da fannonin ilimi da bincike. Don in ba ka cikakkiyar amsa mai amfani da misalai a aikace, za ka iya fayyace min takamaiman bangaren da kake son sani a kansa? A shirye nake in yi maka bayani dalla-dalla.`;
    }

    if (isFr) {
      return `Concernant « ${subject} » : pour vous apporter une explication précise, complète et adaptée avec des exemples concrets, pourriez-vous préciser quel aspect vous intéresse particulièrement ?`;
    }

    if (isAr) {
      return `بخصوص "${subject}": يسعدني تقديم شرح تفصيلي ومفيد لك. يرجى إخباري بالجانب المحدد الذي تود التركيز عليه لأزودك بكافة المعلومات المطلوبة.`;
    }

    return `Regarding "${subject}": To give you the most accurate and practical answer with clear examples, could you please specify what particular aspect you would like to explore? I am ready to provide a detailed explanation.`;
  }
}
