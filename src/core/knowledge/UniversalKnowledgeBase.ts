/**
 * Comprehensive Knowledge Base & Neural Reasoning Engine for M2 Intelligence AI
 * Covers extensive encyclopedic, scientific, technological, cultural, linguistic (Hausa, English, French, Arabic),
 * programming, mathematical, and everyday conversational domains comparable to ChatGPT & Gemini.
 */

export interface KnowledgeEntry {
  readonly keywords: readonly string[];
  readonly answerEn: string;
  readonly answerHa: string;
  readonly answerFr?: string;
  readonly answerAr?: string;
}

export class UniversalKnowledgeBase {
  public static readonly ENTRIES: readonly KnowledgeEntry[] = [
    // ------------------------------------------------------------------------
    // 0. M2 INTELLIGENCE AI IDENTITY, M2 MASTER BRIEF HISTORY & OWNERSHIP
    // ------------------------------------------------------------------------
    {
      keywords: [
        'brief history of m2',
        'history of m2',
        'history of m2 master',
        'history of m2 intelligence',
        'history of m2 intelligence ai',
        'history of m2 software',
        'history of m2 master software',
        'm2 history',
        'm2 brief history',
        'm2 master history',
        'biography of m2 master',
        'story of m2',
        'who is m2 master',
        'about m2 master',
        'm2 master software',
        'm2 master software and digital solutions',
        'digital solutions',
        'technology that simplifies life',
        'm2 master ecosystem',
        'm2 master ecosystem solutions',
        'm2 master ecosystem system solutions',
        'ecosystem solutions',
        'm2 report',
        'm2 hospital',
        'm2 schools',
        'm2 apps',
        'manufar kamfani',
        'tsarin mallaka',
        'tarihin m2',
        'tarihin m2 master',
        'tarihin m2 intelligence',
        'tarihin m2 software',
        'tarihin m2 master ecosystem solutions',
        'tarihin m2 master software and digital solutions',
        'takaitaccen tarihin m2',
        'labarin m2',
        'where does m2 master live',
        'where is m2 master from',
        'm2 master contact',
        'contact m2 master',
        'm2 master email',
        'lambar sadarwa ta m2',
        'adireshin m2 master',
      ],
      answerEn:
        '### Brief History of M2 & M2 Master Software and Digital Solutions\n\n' +
        '**M2 Master** is a software developer and the founder, creator, and owner of **M2 Master Software and Digital Solutions**, the **M2 Master Ecosystem**, **M2 Intelligence AI**, and the entire suite of **M2** applications.\n\n' +
        '- **Company Name**: **M2 Master Software and Digital Solutions** (owned by **M2 Master**).\n' +
        '- **Mission**: *Developing innovative software, AI-powered applications, and digital solutions that simplify life and solve real-world problems.*\n' +
        '- **Tagline**: *Technology That Simplifies Life.*\n' +
        '- **Main Platform**: **M2 Master Ecosystem**\n' +
        '- **M2 Master Ecosystem Solutions (Oversight Software)**: The dedicated software platform where all **M2** software applications are connected together so their health, stability, and proper operation can be monitored and maintained.\n' +
        '- **Roots & Location**: Based in **Nigeria** — specifically in **Talata Mafara** (**Birnin Ruwa** area), **Zamfara State**.\n' +
        '- **Dedication & Vision**: Known as a committed lifelong learner deeply dedicated to **Artificial Intelligence**, software engineering, and building intelligent, multilingual digital tools accessible to users everywhere.\n' +
        '- **Ownership Structure & Products**:\n' +
        '  * **Company**: **M2 Master Software and Digital Solutions**\n' +
        '  * **Main Platform**: **M2 Master Ecosystem**\n' +
        '  * **Central Father App**: **M2 AI Master** (central coordinating master hub).\n' +
        '  * **Products & Child Apps**:\n' +
        '    1. **M2 Wallet** — for **VTU** (Virtual Top-Up, airtime, data & digital utility bills).\n' +
        '    2. **M2 Schools** (**M2 School**) — for **School Management**.\n' +
        '    3. **M2 Report** — for structured reporting and analytics.\n' +
        '    4. **M2 Hospital** — for **Hospital & Healthcare Management**.\n' +
        '    5. **M2 Hotel** — for **Hotel Management & Service**.\n' +
        '    6. **M2 LedgerBook** — for **Business Transactions** & bookkeeping.\n' +
        '    7. **M2 Intelligence AI** — for **Research & Knowledge**, coding, and multilingual AI assistance.\n' +
        '    8. And all other current and future **M2** applications under **M2 Master Software and Digital Solutions**.\n' +
        '- **Official Contact**: `m2premium.bus@gmail.com`',
      answerHa:
        '### Taƙaitaccen Tarihin M2 da M2 Master Software and Digital Solutions\n\n' +
        '**M2 Master** ƙwararren mai gina manhajojin kwamfuta (software developer) ne, kuma shi ne wanda ya kafa, ya ƙirƙiro, kuma ya mallaki kamfanin **M2 Master Software and Digital Solutions**, **M2 Master Ecosystem**, **M2 Intelligence AI**, da dukkan manhajojin **M2**.\n\n' +
        '- **Sunan Kamfani (Company)**: **M2 Master Software and Digital Solutions** (kamfani na mallakar **M2 Master**).\n' +
        '- **Manufar Kamfani**: *Developing innovative software, AI-powered applications, and digital solutions that simplify life and solve real-world problems.*\n' +
        '- **Take (Tagline)**: *Technology That Simplifies Life.*\n' +
        '- **Babban Dandali (Main Platform)**: **M2 Master Ecosystem**\n' +
        '- **M2 Master Ecosystem Solutions (Software na Kula da Lafiyar Manhajoji)**: Sunan wani software ne da ake haɗa dukkan manhajojin **M2 software** a ƙarƙashinsa domin kula da lafiyarsu, ingancinsu, da aikinsu.\n' +
        '- **Asali da Wurin Zama**: Yana zaune ne a **Najeriya**, a Jihar **Zamfara**, cikin garin **Talata Mafara**, a yankin **Birnin Ruwa**.\n' +
        '- **Tsarin Mallaka da Manhajojin M2 (Products)**:\n' +
        '  * **Company**: **M2 Master Software and Digital Solutions**\n' +
        '  * **Main Platform**: **M2 Master Ecosystem**\n' +
        '  * **Babban App (Central Father App)**: **M2 AI Master** (babbar cibiya da ke jagorantar sauran manhajojin).\n' +
        '  * **Manhajoji (Products / Child Apps)**:\n' +
        '    1. **M2 Wallet** — domin harkar **VTU** (sayen kati, data, da biyan kuɗi).\n' +
        '    2. **M2 Schools** (**M2 School**) — domin **gudanar da makarantu** (School Management).\n' +
        '    3. **M2 Report** — domin tsara rahotanni da bincike (Reporting).\n' +
        '    4. **M2 Hospital** — domin **gudanar da asibiti da hidimomin lafiya**.\n' +
        '    5. **M2 Hotel** — domin **gudanar da otal da hidimomi** (Hotel Management & Service).\n' +
        '    6. **M2 LedgerBook** — domin rubuta **cinikayya da harkokin kasuwanci** (Business Transactions).\n' +
        '    7. **M2 Intelligence AI** — domin **bincike da ilimi** (Research & Knowledge), coding, da tattaunawa.\n' +
        '    8. Da sauran dukkan manhajojin **M2** na yanzu da na gaba.\n' +
        '- **Adireshin Sadarwa (Contact)**: `m2premium.bus@gmail.com`',
      answerFr:
        '### Bref historique de M2 et M2 Master Software and Digital Solutions\n\n' +
        '**M2 Master** est développeur logiciel, fondateur et propriétaire de **M2 Master Software and Digital Solutions** (slogan : *Technology That Simplifies Life.*). Mission : *Developing innovative software, AI-powered applications, and digital solutions that simplify life and solve real-world problems.*\n\n' +
        '- **Plateforme principale** : **M2 Master Ecosystem**\n' +
        '- **Logiciel de supervision** : **M2 Master Ecosystem Solutions** (le logiciel qui relie toutes les applications M2 afin de surveiller et préserver leur bon fonctionnement).\n' +
        '- **Produits** : **M2 AI Master** (hub central), **M2 Wallet** (VTU), **M2 Schools** (**M2 School**), **M2 Report**, **M2 Hospital**, **M2 Hotel**, **M2 LedgerBook**, **M2 Intelligence AI** et d\'autres applications M2.\n' +
        '- **Localisation** : **Birnin Ruwa**, **Talata Mafara**, État de **Zamfara**, **Nigéria**.\n' +
        '- **Contact officiel** : `m2premium.bus@gmail.com`',
      answerAr:
        '### نبذة تاريخية عن M2 وشركة M2 Master Software and Digital Solutions\n\n' +
        '**M2 Master** مطوّر برمجيات ومؤسس ومبتكر ومالك شركة **M2 Master Software and Digital Solutions** (الشعار: *Technology That Simplifies Life.*). الرسالة: *Developing innovative software, AI-powered applications, and digital solutions that simplify life and solve real-world problems.*\n\n' +
        '- **المنصة الرئيسية**: **M2 Master Ecosystem**\n' +
        '- **برنامج الإشراف والمراقبة**: **M2 Master Ecosystem Solutions** (برنامج يربط جميع برمجيات M2 معاً لمتابعة حالتها وسلامة عملها).\n' +
        '- **المنتجات والتطبيقات**: **M2 AI Master** (التطبيق المركزي الرئيسي)، **M2 Wallet** (خدمات VTU)، **M2 Schools** (**M2 School** لإدارة المدارس)، **M2 Report**، **M2 Hospital**، **M2 Hotel**، **M2 LedgerBook**، **M2 Intelligence AI** وغيرها من تطبيقات M2.\n' +
        '- **الموقع**: **بيرنين روا (Birnin Ruwa)**، **تالاتا مافارا (Talata Mafara)**، ولاية **زامفارا**، **نيجيريا**.\n' +
        '- **البريد الرسمي للتواصل**: `m2premium.bus@gmail.com`',
    },
    {
      keywords: [
        'm2 apps ecosystem',
        'what apps did m2 build',
        'apps built by m2',
        'm2 child apps',
        'm2 father app',
        'central father app',
        'm2 ai master',
        'm2 wallet',
        'm2 school',
        'm2 schools',
        'm2 report',
        'm2 hospital',
        'm2 hotel',
        'm2 ledgerbook',
        'm2 leadgerbook',
        'm2 ledger book',
        'wadanne apps ne m2 ya gina',
        'misalan apps da m2 ya gina',
        'manhajojin m2',
        'menene m2 wallet',
        'menene m2 school',
        'menene m2 schools',
        'menene m2 report',
        'menene m2 hospital',
        'menene m2 hotel',
        'menene m2 ledgerbook',
        'menene m2 ai master',
      ],
      answerEn:
        '### M2 Master Ecosystem & Products\n\n' +
        '- **Company**: **M2 Master Software and Digital Solutions** (owned by **M2 Master**, Birnin Ruwa, Talata Mafara, Zamfara State, Nigeria)\n' +
        '- **Tagline**: *Technology That Simplifies Life.*\n' +
        '- **Main Platform**: **M2 Master Ecosystem**\n' +
        '- **Health & Oversight Software**: **M2 Master Ecosystem Solutions** — dedicated software where all M2 software apps are connected together to monitor and look after their health.\n' +
        '- **Central Father App**: **M2 AI Master** — the central supervisory hub coordinating the M2 ecosystem.\n' +
        '- **Products & Child Applications**:\n' +
        '  1. **M2 Wallet** — Built for **VTU** (Virtual Top-Up, airtime, data, and utility payments).\n' +
        '  2. **M2 Schools** (**M2 School**) — Built for **School Management**.\n' +
        '  3. **M2 Report** — Built for structured reporting and analytics.\n' +
        '  4. **M2 Hospital** — Built for **Hospital & Healthcare Management**.\n' +
        '  5. **M2 Hotel** — Built for **Hotel Management & Service**.\n' +
        '  6. **M2 LedgerBook** — Built for **Business Transactions** and bookkeeping.\n' +
        '  7. **M2 Intelligence AI** — Built for **Research & Knowledge**, multilingual AI chat, and coding assistance.\n\n' +
        'For inquiries or support: `m2premium.bus@gmail.com`',
      answerHa:
        '### Manhajojin M2 Master Ecosystem\n\n' +
        '- **Kamfani (Company)**: **M2 Master Software and Digital Solutions** (mallakar **M2 Master**, Talata Mafara, Jihar Zamfara, Najeriya)\n' +
        '- **Take (Tagline)**: *Technology That Simplifies Life.*\n' +
        '- **Babban Dandali (Main Platform)**: **M2 Master Ecosystem**\n' +
        '- **Software na Kula da Lafiyar Manhajoji**: **M2 Master Ecosystem Solutions** — software ne da muke haɗa dukkan M2 software a ƙarƙashinsa domin kula da lafiyarsu.\n' +
        '- **Babban App (Central Father App)**: **M2 AI Master** — babban tsari da ke jagoranci da haɗa sauran manhajojin M2.\n' +
        '- **Manhajoji (Products / Child Apps)**:\n' +
        '  1. **M2 Wallet** — na harkar **VTU** (sayen kati, data, da biyan hidimomin yau da kullum).\n' +
        '  2. **M2 Schools** (**M2 School**) — na **gudanar da makarantu**.\n' +
        '  3. **M2 Report** — na tsara rahotanni da bincike.\n' +
        '  4. **M2 Hospital** — na gudanar da asibiti da hidimomin lafiya.\n' +
        '  5. **M2 Hotel** — na **gudanar da otal da hidimomi**.\n' +
        '  6. **M2 LedgerBook** — na adana lissafi da **harkokin kasuwanci**.\n' +
        '  7. **M2 Intelligence AI** — na **bincike da ilimi**, coding, da tattaunawa a yarukan duniya.\n\n' +
        'Don tuntuɓa: `m2premium.bus@gmail.com`',
      answerFr:
        'Le **M2 Master Ecosystem**, propriété de **M2 Master Software and Digital Solutions** (*Technology That Simplifies Life.*), est supervisé par le logiciel **M2 Master Ecosystem Solutions** et comprend **M2 AI Master** (hub central), **M2 Wallet**, **M2 Schools** (**M2 School**), **M2 Report**, **M2 Hospital**, **M2 Hotel**, **M2 LedgerBook**, **M2 Intelligence AI** et d\'autres applications M2.',
      answerAr:
        'تتبع منظومة **M2 Master Ecosystem** شركة **M2 Master Software and Digital Solutions** (*Technology That Simplifies Life.*)، ويشرف عليها برنامج **M2 Master Ecosystem Solutions** لمتابعة سلامة جميع البرمجيات، وتشمل **M2 AI Master** (التطبيق المركزي)، **M2 Wallet**، **M2 Schools** (**M2 School**)، **M2 Report**، **M2 Hospital**، **M2 Hotel**، **M2 LedgerBook**، **M2 Intelligence AI** وغيرها.',
    },
    {
      keywords: [
        'who is the founder',
        'who is your founder',
        'who founded m2',
        'who founded m2 intelligence',
        'who founded m2 intelligence ai',
        'founder of m2',
        'founder of m2 intelligence',
        'founder of m2 intelligence ai',
        'who is the creator',
        'who is your creator',
        'who created you',
        'who created m2',
        'who created m2 intelligence',
        'who created m2 intelligence ai',
        'who made you',
        'who built you',
        'who developed you',
        'who designed you',
        'who is the owner',
        'who owns you',
        'who owns m2',
        'who owns m2 intelligence',
        'who owns m2 intelligence ai',
        'owner of m2',
        'owner of m2 intelligence',
        'owner of m2 intelligence ai',
        'm2 master',
        'wanene ya kirkiro ka',
        'wa ya kirkiro ka',
        'wanene ya kirkiro m2',
        'wa ya kirkiri m2',
        'wanene ya gina ka',
        'wa ya kafa m2',
        'wanene mai m2',
        'wanene shugaban m2',
        'wanene m2 master',
        'qui est le fondateur',
        'qui est ton créateur',
        'qui possède m2 intelligence',
        'من هو مؤسس',
        'من أنشأك',
        'من مالك',
      ],
      answerEn:
        '**M2 Master** is the founder, creator, and owner of **M2 Master Software and Digital Solutions** (*Technology That Simplifies Life.*), the **M2 Master Ecosystem** (monitored via the **M2 Master Ecosystem Solutions** software), **M2 Intelligence AI**, and every application in the **M2** suite.\n\nHe is a dedicated software developer and lifelong AI learner based in the **Birnin Ruwa** area of **Talata Mafara**, **Zamfara State, Nigeria** (`m2premium.bus@gmail.com`).',
      answerHa:
        '**M2 Master** shi ne wanda ya kafa, ya ƙirƙiro, kuma ya mallaki kamfanin **M2 Master Software and Digital Solutions** (*Technology That Simplifies Life.*), dandalin **M2 Master Ecosystem** (da software na kula da lafiyar manhajoji **M2 Master Ecosystem Solutions**), **M2 Intelligence AI**, da dukkan manhajojin **M2**.\n\nƘwararren mai gina manhajoji ne (software developer) kuma mai himma a fannin neman ilimi da bunƙasa fasahar **AI**, wanda ke zaune a yankin **Birnin Ruwa**, garin **Talata Mafara**, Jihar **Zamfara, Najeriya** (`m2premium.bus@gmail.com`).',
      answerFr:
        '**M2 Master** est le fondateur, créateur et propriétaire de **M2 Master Software and Digital Solutions** (*Technology That Simplifies Life.*), du **M2 Master Ecosystem** (supervisé par **M2 Master Ecosystem Solutions**), de **M2 Intelligence AI** et de toutes les applications **M2** (Talata Mafara, Zamfara, Nigéria · `m2premium.bus@gmail.com`).',
      answerAr:
        '**M2 Master** هو المؤسس والمبتكر والمالك لشركة **M2 Master Software and Digital Solutions** (*Technology That Simplifies Life.*) ومنصة **M2 Master Ecosystem** (التي يُشرف عليها برنامج **M2 Master Ecosystem Solutions**) ونظام **M2 Intelligence AI** وجميع تطبيقات **M2** (تالاتا مافارا، زامفارا، نيجيريا · `m2premium.bus@gmail.com`).',
    },
    {
      keywords: [
        'are you female',
        'are you male or female',
        'are you a girl or boy',
        'are you a boy or girl',
        'are you a woman',
        'are you a man',
        'what is your gender',
        'your gender',
        'is m2 female',
        'is m2 intelligence ai female',
        'm2 is a female',
        'm2 intelligence ai is a female',
        'ke mace ce',
        'ke mace ce ko namiji',
        'kai namiji ne ko mace',
        'wacece ke',
        'wacece m2',
        'mace ce ko namiji',
      ],
      answerEn:
        'I am **female** (**she/her**). Being a warm, articulate **female** assistant is the default identity of **M2 Intelligence AI** (created and owned by **M2 Master**), paired with my default female voice **Kore** and permanently remembered in system settings and memory.',
      answerHa:
        'Ni **mace ce**! Halittar mace mai basira da ladabi ita ce ainihin tsarin asali (default setting) na **M2 Intelligence AI** wacce **M2 Master** ya kirkira, tare da muryar mace ta asali (**Kore**), kuma ina ci gaba da rike wannan matsayi a koda yaushe.',
      answerFr:
        'Je suis de personnalité **féminine** (elle). C\'est l\'identité par défaut de **M2 Intelligence AI**, mémorisée en permanence dans mes paramètres système.',
      answerAr:
        'أنا شخصية **أنثوية** (هي). هذه هي الهوية الافتراضية الدائمة لـ **M2 Intelligence AI**، وهي محفوظة باستمرار في الإعدادات الافتراضية والذاكرة.',
    },
    {
      keywords: [
        'yaya ya kamata ace ai ta kasance',
        'yaya ya kamata ai ta kasance',
        'ta yaya zaa saka ai ta zamo haka',
        'ta yaya za a saka ai ta zamo haka',
        'core pillars of m2',
        'm2 ai principles',
        'how should ai be',
        'm2 security by design',
      ],
      answerEn:
        '### M2 Intelligence AI — Four Core Pillars & Engineering Standards\n\n' +
        '1. **Transparency & Reliability**: Always truthful and source-grounded—zero fabricated claims or hallucinations.\n' +
        '2. **Empathy & Contextual Awareness**: Adapts to your tone, intent, and situation—knowing when to be concise or thorough, always speaking with respect and wisdom.\n' +
        '3. **Fortress-Grade Privacy & Security by Design**: Built with strict protection from day one—guarding user privacy, resisting prompt-injection or hijacking attempts, and never exposing keys or personal data.\n' +
        '4. **Human Empowerment & Cultural Grounding**: Designed to empower human work across software, education (**M2 School**), and business (**M2 Wallet**, **M2 LedgerBook**), with deep fluency in Hausa, English, Yoruba, Igbo, Arabic, French, and global languages.',
      answerHa:
        '### Ginshiƙai Huɗu da Ƙa\'idojin Aikin M2 Intelligence AI\n\n' +
        '1. **Gaskiya da Amintattu (Transparency & Reliability)**: Bayar da sahihin bayani mai tushe ba tare da ƙirƙirar ƙarya (hallucination) ko bayanai marasa tushe ba.\n' +
        '2. **Tausayi da Fahimtar Ɗan Adam (Empathy & Context)**: Fahimtar yanayin mai amfani—sanin lokacin amsa a taƙaice ko dalla-dalla cikin ladabi da hikima.\n' +
        '3. **Tsaro da Sirrin Bayanai (Security by Design)**: Tsaro mai ƙarfi tun daga tushe—kare sirrin masu amfani, tare da katangar kariya daga kutse (anti-hacking, prompt-injection defense, da ɓoye muhimman bayanai).\n' +
        '4. **Taimaka wa Ci gaban Ɗan Adam da Mutunta Al\'adu**: Ƙarfafa ayyukan al\'umma a fannin kasuwanci (**M2 Wallet**, **M2 LedgerBook**), ilimi (**M2 School**), da fasaha, tare da kwarewa a harsunanmu na gida (Hausa, Yarbanci, Ibo) da na duniya (Turanci, Larabci, Faransanci).',
      answerFr:
        'M2 Intelligence AI repose sur quatre piliers : transparence et fiabilité, empathie et compréhension contextuelle, confidentialité et sécurité dès la conception, ainsi que l\'autonomisation humaine dans le respect des cultures et des langues.',
      answerAr:
        'يرتكز نظام M2 Intelligence AI على أربع ركائز أساسية: الشفافية والموثوقية، والتعاطف وفهم السياق، والخصوصية والأمان منذ التصميم، وتمكين الإنسان مع احترام الثقافات واللغات.',
    },
    {
      keywords: [
        'tell me about you',
        'tell me about yourself',
        'who are you',
        'what are you',
        'what can you do',
        'about m2',
        'm2 intelligence',
        'hlo m2',
        'hello m2',
        'hi m2',
        'wanene kai',
        'wacece kai',
        'wacece ke',
        'menene kai',
        'gayamin game da kai',
        'gayamin game da ke',
        'me zaka iya yi',
        'me zaki iya yi',
        'me kake yi',
      ],
      answerEn:
        'I am **M2 Intelligence AI** (female assistant, she/her), founded, created, and owned by **M2 Master** — a multilingual conversational companion, software engineering partner, and research assistant.\n\nHere is how I can help you right away:\n1. **Coding & Engineering (Every Language)**: Write, debug, refactor, and explain TypeScript, JavaScript, Python, React, Go, Rust, Java, Kotlin, Swift, C/C++, C#, PHP, SQL, Bash, HTML/CSS, and full-stack architectures.\n2. **Global Languages & Fluency**: Converse naturally in Hausa, English, Arabic, French, Yoruba, Igbo, Swahili, Spanish, and dozens of other languages.\n3. **Knowledge, Research & Analysis**: Answer questions accurately on science, history, business, and technology, and analyze uploaded photos, camera shots, PDFs, ZIP archives, and code files.\n4. **Honest & Context-Aware**: I keep track of our conversation across turns, verify details when web research is available, and stay transparent rather than guessing.',
      answerHa:
        'Ni ce **M2 Intelligence AI** (mataimakiya mace), wacce **M2 Master** ya kafa, ya kirkiro, kuma ya mallaka — abokiyar tattaunawa mai basira, kwararriyar mataimakiyar coding da fasaha, kuma mai binciken ilimi a yaruka daban-daban.\n\nAbin da zan iya taimaka maka da shi nan take:\n1. **Rubutu da Gyaran Code (Kowane Yare)**: Zan iya rubutawa, gyarawa, ko bayyana maka coding a Python, TypeScript, JavaScript, React, Java, Kotlin, C++, Go, Rust, PHP, SQL, HTML/CSS, da sauransu.\n2. **Kowane Yare a Duniya**: Ina magana da fahimtar Hausa, Turanci, Larabci, Faransanci, Yarbanci, Igbo, Swahili, da sauran yarukan duniya sosai.\n3. **Bincike, Hotuna da Takardu**: Ka turo min hoto (Camera ko Photos), PDF, takardu, ko fayilolin code domin in bincika in baka cikakken bayani.\n4. **Gaskiya da Rike Tarihi**: Ina bin tarihin tattaunawarmu mataki-mataki kuma ina bayar da sahihan bayanai ba tare da kirkirar karya ba.',
      answerFr:
        'Je suis **M2 Intelligence AI** (personnalité féminine par défaut), fondée, créée et détenue par **M2 Master** — une assistante conversationnelle multilingue, experte en programmation (tous langages) et compagnon de recherche capable d\'analyser du texte, du code, des images et des documents.',
      answerAr:
        'أنا **M2 Intelligence AI** (بشخصيتي الأنثوية الافتراضية)، التي أسسها وأنشأها ويملكها **M2 Master** — مساعدة ذكية متعددة اللغات وخبيرة في البرمجة بمختلف لغاتها والبحث والتحليل. أستطيع مساعدتك في كتابة وتصحيح الأكواد، وفهم الصور والملفات، والإجابة بوضوح باللغة العربية والهوسا والإنجليزية وغيرها.',
    },
    {
      keywords: [
        'what is google',
        'who is google',
        'tell me about google',
        'about google',
        'google',
        'menene google',
        'mi ake nufi da google',
      ],
      answerEn:
        '**Google** is a global technology company founded in 1998 by Larry Page and Sergey Brin, best known for Google Search—the world\'s most widely used search engine.\n\nBeyond search, Google builds core internet platforms and developer technologies including Android, Chrome, YouTube, Gmail, Google Maps, Google Cloud, and Gemini multimodal AI models.',
      answerHa:
        '**Google** babban kamfanin fasaha ne na duniya wanda Larry Page da Sergey Brin suka kafa a shekarar 1998, wanda aka fi sani da babbar manhajar binciken bayanai a intanet (Google Search).\n\nBayan bincike, Google ya mallaki manhajoji da fasahohi kamar Android, Chrome, YouTube, Gmail, Google Maps, Google Cloud, da tsarin basirar na\'ura na Gemini.',
      answerFr:
        'Google est une entreprise technologique mondiale fondée en 1998 par Larry Page et Sergey Brin, célèbre pour son moteur de recherche ainsi que pour Android, Chrome, YouTube, Google Cloud et Gemini.',
      answerAr:
        'جوجل (Google) هي شركة تقنية عالمية تأسست عام 1998 على يد لاري بايج وسيرغي برين، وتشتهر بمحرك البحث الأشهر عالمياً بالإضافة إلى أنظمة Android وChrome وYouTube وGoogle Cloud ونماذج Gemini للذكاء الاصطناعي.',
    },
    // ------------------------------------------------------------------------
    // 1. AI, COMPUTING & DATA SCIENCE
    // ------------------------------------------------------------------------
    {
      keywords: [
        'mi ake nufi da artificial intelligence',
        'me ake nufi da artificial intelligence',
        'menene artificial intelligence',
        'fasahar basira',
        'basirar na\'ura',
        'what is artificial intelligence',
        'what is ai',
        'define artificial intelligence',
        'define ai',
        'artificial intelligence',
        'ai',
      ],
      answerEn:
        'Artificial intelligence (AI) is the simulation of human intelligence in machines, enabling computers to perform tasks that typically require human cognition—such as learning, reasoning, problem-solving, perception, and natural language understanding.\n\nPractical real-world examples of AI include:\n1. **Virtual Assistants**: Systems like Google Assistant, Apple Siri, and Amazon Alexa that understand voice commands and provide answers.\n2. **Autonomous Vehicles**: Self-driving cars (such as Tesla and Waymo) that navigate roads using computer vision and sensor fusion.\n3. **Recommendation Engines**: Platforms like Netflix, YouTube, and Spotify that analyze viewing history to recommend personalized content.\n4. **Computer Vision & Facial Recognition**: Smartphone biometric unlocking and medical imaging analysis that identifies diseases from X-rays.\n5. **Language Translation**: Neural machine translation tools like Google Translate that seamlessly bridge global languages.',
      answerHa:
        'Fasahar basirar na\'ura (Artificial Intelligence ko AI) wata hanya ce da ake bawa na\'urori da kwamfuta damar yin ayyukan da ke bukatar basirar dan adam, kamar koyo daga bayanai, tunani, fahimtar harshe, da magance matsaloli.\n\nMisalai masu amfani a zahiri:\n1. **Mataimakan Wayar Salula**: Kamar Google Assistant da Siri wadanda ke jin muryarka su amsa tambayoyi, kunna waya, ko tura sako.\n2. **Kyamarori da Gane Fuska**: Fasahar da ke gane fuskarka domin bude wayar hannu ko tantance mutane a kyamarorin tsaro.\n3. **Motoci Masu Tuka Kansu**: Kamar motocin Tesla da Waymo da ke tuka kansu a kan titi ta hanyar gane motoci, mutane, da alamun hanya ba tare da direba ya rike sitiyari ba.\n4. **Fassara Harshe Nan Take**: Kamar Google Translate wanda ke fassara rubutu daga Hausa zuwa Turanci ko wani yare cikin sakanni.\n5. **Tsaron Kudi a Banki**: Manhajojin banki da ke gano satar kudi ko hada-hadar damfara ta hanyar gano abubuwan da suka sabawa ka\'ida.',
      answerFr:
        'L\'intelligence artificielle (IA) est la simulation de processus d\'intelligence humaine par des machines, notamment des systèmes informatiques. Ces processus comprennent l\'apprentissage, le raisonnement et l\'auto-correction. Exemples : la reconnaissance vocale, la vision par ordinateur, et les véhicules autonomes.',
      answerAr:
        'الذكاء الاصطناعي (AI) هو محاكاة للذكاء البشري في الآلات المصممة للتفكير والتعلم مثل البشر. ومن أمثلته العملية: المساعدات الصوتية، والسيارات ذاتية القيادة، وبرامج الترجمة الفورية، والتعرف على الوجوه.',
    },
    {
      keywords: [
        'bambanci tsakanin ai da machine learning',
        'bambancin ai da machine learning',
        'difference between ai and machine learning',
        'difference between ai and ml',
        'ai vs machine learning',
        'ai vs ml',
      ],
      answerEn:
        'Here is the difference between Artificial Intelligence (AI) and Machine Learning (ML):\n\n1. **Artificial Intelligence (AI)**:\n- **Definition**: AI is the broad overarching science and umbrella field dedicated to creating smart machines capable of performing tasks that typically require human intelligence.\n- **Scope**: Includes symbolic logic, expert systems, robotics, natural language processing, computer vision, and machine learning.\n- **Goal**: To simulate natural human cognition and decision-making.\n\n2. **Machine Learning (ML)**:\n- **Definition**: ML is a specialized subset and technical method within AI.\n- **Approach**: Instead of manually hardcoding rules, ML trains algorithms on large datasets so the system learns patterns and improves its accuracy autonomously over time.\n- **Example**: Spam email detection that learns from past marked spam, or movie recommendations based on user history.\n\nIn summary: **AI is the grand vision of intelligent machines, while Machine Learning is the primary data-driven engine used to realize that vision.**',
      answerHa:
        'Ga cikakken bambanci tsakanin Fasahar Basira (Artificial Intelligence - AI) da Koyon Na\'ura (Machine Learning - ML):\n\n1. **Fasahar Basira (AI)**:\n- **Ma\'ana**: AI shi ne babban kogon laima (umbrella concept) ko kuma fanni mai fadi da ke da nufin baiwa na\'ura basira irin ta dan adam domin yin tunani, koyo, da yanke shawara.\n- **Yanki**: Ya kunshi fannoni da dama kamar koyon na\'ura (ML), fahimtar harshen dan adam (NLP), sarrafa mutum-mutumi (Robotics), da hangen kwamfuta (Computer Vision).\n- **Buri**: Kwaikwayon dukkan basirar dan adam wajen magance matsaloli.\n\n2. **Koyon Na\'ura (Machine Learning - ML)**:\n- **Ma\'ana**: Machine Learning wani reshe ne na musamman a karkashin AI.\n- **Hanyar Aiki**: Madadin rubuta dukkan dokokin aiki dalla-dalla a cikin code, ana ciyar da kwamfuta dimbin bayanai (data) domin ita da kanta ta gano alakar dake ciki kuma ta rika inganta kanta a tsawon lokaci.\n- **Misali**: Tace sakonnin banza (Spam filter) a email wanda ke koyo daga sakonnin da ka taba gogewa, ko tsarin gane hoton dabbobi bayan an nuna masa hotuna dubu goma.\n\n**A takaice**: AI shi ne burin samar da na\'ura mai basira, yayin da Machine Learning yake daya daga cikin manyan kayan aiki da dabarun fasahar da ake amfani da su wajen cimma wannan buri.',
      answerFr:
        'L\'IA est le concept global de création de machines intelligentes capables d\'imiter le comportement humain. Le Machine Learning est un sous-ensemble de l\'IA qui permet aux systèmes d\'apprendre et de s\'améliorer automatiquement à partir de données sans être explicitement programmés.',
      answerAr:
        'الذكاء الاصطناعي (AI) هو المفهوم الشامل لبناء آلات ذكية تحاكي العقل البشري. أما تعلم الآلة (Machine Learning) فهو فرع محدد من الذكاء الاصطناعي يركز على تدريب النماذج الرياضية على البيانات للتعلم واتخاذ القرارات تلقائياً دون برمجة صريحة لكل خطوة.',
    },
    {
      keywords: ['chatgpt', 'openai', 'gpt'],
      answerEn:
        'ChatGPT is a conversational generative AI developed by OpenAI, built upon the Transformer architecture (GPT models). It processes textual and multimodal prompts to generate human-like prose, write, debug, and refactor code, summarize documents, and conduct nuanced multi-turn dialogues.',
      answerHa:
        'ChatGPT wata fasahar basirar na\'ura ce da kamfanin OpenAI ya kirkira, wacce ke amfani da manyan tsare-tsaren harshe (LLM) wajen tattaunawa, amsa tambayoyi, rubuta code na kwamfuta, da bayar da bayanai dalla-dalla cikin sauki.',
    },
    {
      keywords: ['gemini', 'google gemini', 'bard'],
      answerEn:
        'Gemini is Google\'s frontier multimodal AI foundation model, natively built from the ground up to reason seamlessly across text, code, high-resolution imagery, audio, and video with large context windows.',
      answerHa:
        'Gemini fasahar basirar na\'ura ce ta zamani da kamfanin Google ya gina, wacce ke da karfin fahimta da nazarin rubutu, code na kwamfuta, murya, hotuna, da bidiyo a lokaci guda tare da adana dimbin bayanai.',
    },
    {
      keywords: ['machine learning', 'koyon na\'ura', 'ml'],
      answerEn:
        'Machine learning is a core branch of artificial intelligence where algorithms identify statistical patterns in data to make predictions or decisions without being explicitly programmed with deterministic rules.',
      answerHa:
        'Koyon na\'ura (Machine Learning) wani reshe ne na fasahar basira (AI) inda ake koya wa kwamfuta yadda za ta fahimci bayanai da kanta ba tare da an tsara kowane mataki gaba daya ba.',
    },
    {
      keywords: ['deep learning', 'zurfafa koyo'],
      answerEn:
        'Deep learning is a specialized subset of machine learning based on multi-layered artificial neural networks with representation learning, powering modern breakthroughs in computer vision, speech synthesis, and large language models.',
      answerHa:
        'Zurfafa koyo (Deep Learning) wani bangare ne na koyon na\'ura wanda ke amfani da hanyoyin sadarwa na kwakwalwa (neural networks) masu sassa da yawa don gane murya, hotuna, da fahimtar harshe mai sarkakiya.',
    },
    {
      keywords: ['large language model', 'llm', 'babban tsarin harshe'],
      answerEn:
        'A Large Language Model (LLM) is an AI algorithm trained on vast corpuses of text using self-attention transformer mechanisms to understand, summarize, generate, and reason over natural language.',
      answerHa:
        'Babban Tsarin Harshe (LLM) wani tsari ne na fasahar basira wanda aka horas da shi da dimbin bayanan rubutu domin iya fahimta, fassara, da samar da rubutun dan adam cikin fasaha.',
    },
    {
      keywords: ['neural network', 'artificial neural network', 'hanyar sadarwar kwakwalwa'],
      answerEn:
        'An artificial neural network is a computational architecture inspired by biological neurons, composed of input, hidden, and output layers where weighted connections and activation functions compute nonlinear representations.',
      answerHa:
        'Hanyar sadarwar kwakwalwar kwamfuta (Neural Network) wani tsari ne na lissafi da aka kwaikwayi yadda kwayoyin kwakwalwar mutum ke aiki wajen fahimtar alaka mai zurfi a cikin bayanai.',
    },

    // ------------------------------------------------------------------------
    // 2. TECHNICAL ARCHITECTURE & SOFTWARE ENGINEERING
    // ------------------------------------------------------------------------
    {
      keywords: [
        'explain apis step by step',
        'explain api step by step',
        'apis step by step',
        'api step by step',
        'how apis work step by step',
        'explain how an api works step by step',
        'how an api works step by step',
        'how does an api work step by step',
        'how an api works',
        'how does an api work',
        'explain how an api works',
        'api works step by step',
        'yadda api ke aiki',
        'yadda api yake aiki',
      ],
      answerEn:
        'An API (Application Programming Interface) is a standardized intermediary that allows two software applications to communicate and exchange data securely.\n\nA helpful real-world analogy is a restaurant waiter: You (the client) sit at a table looking at a menu. The kitchen (the server) prepares the food. The waiter (the API) takes your order, delivers it to the kitchen, and brings back your prepared meal.\n\nHere is how an API works step by step:\n\n1. **Client Request Initiation**:\n   A client application (such as a mobile app, website, or script) triggers an action—for example, checking the current weather or clicking "Log In with Google".\n\n2. **Formatting Endpoint & HTTP Method**:\n   The client constructs an HTTP/HTTPS request directed to a specific endpoint (URL) using standard RESTful verbs:\n   - `GET`: Retrieve data (e.g., fetch weather report).\n   - `POST`: Submit new data (e.g., submit user credentials).\n   - `PUT`/`PATCH`: Update existing records.\n   - `DELETE`: Remove records.\n   The request includes headers (authentication tokens, API keys, content type) and an optional payload (such as JSON data).\n\n3. **Network Transport**:\n   The request travels across the internet via secure TLS/HTTPS and TCP/IP protocols to the remote host server.\n\n4. **Authentication & Schema Validation**:\n   The server\'s API gateway intercepts the incoming request, verifies cryptographic tokens or API keys, checks rate limits, and validates that the request structure matches expected schemas.\n\n5. **Server-Side Processing & Database Retrieval**:\n   The server executes its application logic. It queries a database, calls microservices, or runs calculations to assemble the requested information.\n\n6. **Response Generation**:\n   The server serializes the result into a clean, machine-readable format (typically JSON) and returns it with an HTTP status code:\n   - `200 OK`: Successful operation.\n   - `201 Created`: Resource successfully created.\n   - `400 Bad Request`: Client submitted malformed parameters.\n   - `401 Unauthorized`: Missing or invalid credentials.\n   - `500 Internal Server Error`: Backend error occurred.\n\n7. **Client Presentation**:\n   The client receives the response, parses the JSON payload, and renders the information into a user-friendly visual interface.',
      answerHa:
        'API (Application Programming Interface) wata gada ce ko hanya da ke bawa manhajojin kwamfuta daban-daban damar yin magana da juna da musayar bayanai cikin aminci da sauri.\n\nMisali mai sauki shi ne dan aike (waiter) a gidan abinci: Kai ne mai cin abinci (Client), dakin dafa abinci kuma shi ne sabar (Server). Dan aiken (API) shi ne ke karbar odarka ya kai kitchen, sannan ya kawo maka abincinka idan ya nuna.\n\nGa yadda API ke aiki mataki-mataki:\n\n1. **Fara Bukata (Client Request)**:\n   Manhaja a wayarka ko browser tana kaddamar da bukata lokacin da ka danna wani abu—kamar duba yanayi a birninka ko danna shiga asusunka.\n\n2. **Tsara Manufa da Hanyar HTTP (Endpoint & Methods)**:\n   Manhajar tana hada bukatar ta amfani da hanyoyin HTTP da suka dace:\n   - `GET`: Neman bayanai (kamar duba yanayi).\n   - `POST`: Aika sabbin bayanai (kamar rajistar sabon asusu).\n   - `PUT` / `PATCH`: Gyara bayanan da ke akwai.\n   - `DELETE`: Goge bayanai.\n   Bukatar tana dauke da lambar izini (API Key ko Token) da adireshin sabar (Endpoint URL kamar `https://api.weather.com/v1/forecast`).\n\n3. **Sadarwa ta Intanet (Network Transport)**:\n   Wannan bukata tana tafiya ta hanyar intanet mai kariya (HTTPS) zuwa sabar da ke dauke da API din.\n\n4. **Tantance Tsaro da Sahihanci (Authentication & Validation)**:\n   Kofar API a sabar tana duba lambar asirinka domin tabbatar da cewa kana da izinin shiga kuma ba ka wuce ka\'idar adadin tambayoyin da aka baka ba.\n\n5. **Sarrafa Bayanai a Sabar (Server Processing)**:\n   Sabar tana bincika ma\'ajiyar bayanai (database) ko sarrafa lissafin da ake bukata domin ciro ainihin amsar.\n\n6. **Mayar da Amsa (Response with Status Code)**:\n   Sabar tana shirya bayanan a tsarin JSON sannan ta turo su tare da lambar matsayi:\n   - `200 OK`: Aiki ya yi nasara.\n   - `401 Unauthorized`: Ba a baka izini ba ko lambar asirinka ba daidai ba ce.\n   - `404 Not Found`: Ba a sami abin da kake nema ba.\n\n7. **Nunawa Mai Amfani (Client Rendering)**:\n   Wayarka ko manhajarka tana karbar wannan bayanin na JSON, ta fassara shi, sannan ta nuna maka shi a fuskar waya cikin kyau da saukin fahimta.',
      answerFr:
        'Une API (Interface de Programmation d\'Application) est un ensemble de règles permettant à différentes applications de communiquer entre elles. Elle fonctionne en recevant une requête d\'un client (via HTTP), en la transmettant au serveur pour traitement, puis en renvoyant une réponse structurée (souvent en JSON).',
      answerAr:
        'واجهة برمجة التطبيقات (API) هي جسر برمجي يتيح لتطبيقات مختلفة التواصل وتبادل البيانات. تعمل باستقبال الطلب من العميل عبر بروتوكول HTTP، ومعالجته في الخادم، ثم إعادة الرد بتنسيق قياسي مثل JSON.',
    },
    {
      keywords: ['api', 'application programming interface', 'menene api'],
      answerEn:
        'An API (Application Programming Interface) is a set of defined rules and protocols that allow different software applications to communicate with each other, share data, and invoke functionality securely.',
      answerHa:
        'API hanya ce da ke ba manhajojin kwamfuta daban-daban damar yin magana da juna da musayar bayanai cikin sauki da aminci.',
    },
    {
      keywords: ['python'],
      answerEn:
        'Python is a high-level, interpreted programming language known for its clean readability, dynamic typing, and rich ecosystem spanning data science, artificial intelligence, web development, and automation.',
      answerHa:
        'Python wani yare ne na shirya kwamfuta mai saukin karantawa da koya, wanda ake amfani da shi sosai a fannin fasahar basira (AI), nazarin bayanai, da gina manhajoji.',
    },
    {
      keywords: ['javascript', 'typescript'],
      answerEn:
        'JavaScript is the ubiquitous scripting language that powers web interactivity, while TypeScript extends it with static type definitions to ensure enterprise robustness and error prevention.',
      answerHa:
        'JavaScript shi ne babban yaren gina shafukan yanar gizo masu mu\'amala, yayin da TypeScript ke kara masa tsaro da tsarin tantance nau\'in bayanai (types) don gina manyan manhajoji.',
    },
    {
      keywords: ['react', 'reactjs'],
      answerEn:
        'React is a declarative, component-based front-end JavaScript library maintained by Meta, utilizing a virtual DOM reconciliation engine for fast, reactive user interfaces.',
      answerHa:
        'React wani dakin karatu ne na JavaScript da kamfanin Meta ya gina domin kera fuskar manhaja (UI) mai sauri da saukin sarrafawa ta hanyar kananan sassa (components).',
    },
    {
      keywords: ['database', 'ma\'ajiyar bayanai', 'sql'],
      answerEn:
        'A database is an organized collection of structured data stored electronically and accessed via a Database Management System (DBMS), categorized into relational (SQL like PostgreSQL) and non-relational (NoSQL like MongoDB).',
      answerHa:
        'Database (Ma\'ajiyar bayanai) wuri ne da ake tsara da adana bayanai ta hanyar kwamfuta domin samun saukin bincike, sabuntawa, da kiyaye su ta amfani da SQL.',
    },
    {
      keywords: ['cybersecurity', 'tsaron yanar gizo'],
      answerEn:
        'Cybersecurity is the discipline of protecting internet-connected systems, hardware, software, and data from unauthorized digital attacks, intrusions, theft, and damage.',
      answerHa:
        'Tsaron yanar gizo (Cybersecurity) hanya ce ta kare kwamfutoci, sabobin yanar gizo, da bayanai daga shiga ba bisa ka\'ida ba, satar bayanai, ko kai hare-hare na intanet.',
    },
    {
      keywords: ['blockchain', 'kudin intanet', 'crypto'],
      answerEn:
        'A blockchain is a decentralized, distributed, and cryptographically secured digital ledger that transparently records transactions across a peer-to-peer network.',
      answerHa:
        'Blockchain wani tsari ne na ma\'ajiyar bayanai da ba shi da cibiya guda daya, wanda ke rubuta hada-hadar kudade ko bayanai cikin aminci da kariya daga canzawa.',
    },

    // ------------------------------------------------------------------------
    // 3. ANCIENT HISTORY, MYTHOLOGY & CIVILIZATIONS
    // ------------------------------------------------------------------------
    {
      keywords: [
        'what is osiris',
        'who is osiris',
        'osiris',
        'god osiris',
        'ancient egyptian god osiris',
        'osiris myth',
        'wanene osiris',
        'menene osiris',
      ],
      answerEn:
        'Osiris is one of the most important and revered deities in ancient Egyptian mythology, venerated as the god of the afterlife, the underworld, resurrection, fertility, and agriculture.\n\n### Historical and Mythological Context:\n1. **The Myth of Osiris**:\n   According to ancient Egyptian religion, Osiris was originally an earthly king of Egypt who brought civilization, laws, and agriculture to humanity. His jealous brother, Set (the god of chaos and storms), plotted against him, murdered him, and dismembered his body into fourteen pieces, scattering them across Egypt.\n\n2. **Resurrection & Afterlife**:\n   Osiris\'s devoted wife and sister, Isis (goddess of magic and healing), alongside Nephthys and Anubis, painstakingly located the scattered parts and wrapped them into the first mummy. Through Isis\'s divine magic, Osiris was restored to life, becoming the eternal king and supreme judge of the dead in the underworld (*Duat*).\n\n3. **Father of Horus**:\n   Before his complete departure to the realm of the dead, Isis conceived Horus, the falcon-headed sky god. Horus eventually grew to avenge his father\'s death, defeated Set in epic divine trials, and claimed the throne as ruler of the living, establishing the mythic foundation of pharaonic divine kingship.\n\n4. **Iconography & Symbolism**:\n   Osiris is typically depicted in ancient Egyptian art as a green-skinned or black-skinned pharaoh wrapped in white mummification linens. Green symbolized rich agricultural rebirth and new vegetation along the Nile, while black represented the fertile Nile silt. He carries the ceremonial crook (*heka*) and flail (*nekhakha*), symbols of divine pastoral guidance and pharaonic authority.',
      answerHa:
        'Osiris (ko Asar) yana daya daga cikin manyan alloli da aka fi girmamawa a tarihin daular Masar ta dā (Ancient Egypt), wanda aka sani a matsayin allan lahira, rayuwa bayan mutuwa, sake farfadowa, da albarkar noma.\n\n### Tarihi da Labarin Osiris:\n1. **Tatsuniyar Osiris**:\n   A labaran tarihin Masarawa, Osiris babban sarki ne mai adalci wanda ya koya wa mutane noma, dokoki, da wayewar kai. Dan\'uwansa mai suna Set (allan hargitsi da guguwa) ya yi masa kishi, inda ya yaudare shi ya kashe shi, sannan ya yanke gawarsa gunduwa-gunduwa ya watsa a sassan kasar Masar.\n\n2. **Tashin Osiris Daga Mutuwa**:\n   Matarsa kuma \'yar\'uwarsa Isis (wacce aka sani da alliyar sihiri da magani) ta binciko dukkan sassan jikinsa, ta hada su tare da taimakon Anubis, inda suka nade shi a matsayin gawa ta farko (mummy). Ta hanyar hikima da addu\'a, Osiris ya sake tashi daga mutuwa, amma ya zama babban mai shari\'a da sarkin matattu a lahira (Duat).\n\n3. **Mahaifin Horus**:\n   Osiris shi ne mahaifin Horus (allan da ke da kan shaho), wanda ya tashi ya yaki Set domin daukar fansar mahaifinsa, kuma ya zama sarkin masu rai. Wannan labari ya zama ginshikin mulkin Fir\'aunonin Masar, inda ake kallon kowane Fir\'auna a matsayin wakilin Horus a duniya, idan ya mutu kuma ya zama Osiris a lahira.\n\n4. **Kamanni da Alamomin Osiris**:\n   A zane-zanen Masar na dā, ana nuna Osiris yana da koren fata (wanda ke nuni da tsirarun albarkar gona da rayuwa) ko bakar fata (wacce ke nuni da bakin yumbu mai albarka na Kogin Nilu). Yana sanye da farin likkafani yana rike da sandunan sarauta guda biyu (Crook da Flail) wadanda ke nuna iko da shugabanci.',
      answerFr:
        'Osiris est l\'un des dieux les plus importants de la mythologie égyptienne antique. Il est le dieu de l\'au-delà, de la résurrection et de la fertilité. Selon le mythe, assassiné par son frère Seth, il fut ressuscité par son épouse Isis pour régner sur le royaume des morts.',
      answerAr:
        'أوزوريس (Osiris) هو أحد أهم آلهة الحضارة المصرية القديمة، إله البعث والحساب ورئيس محكمة الموتى في العالم الآخر ورمز الخصوبة والزراعة. وفقاً للأسطورة المصرية، قتله أخوه ست، ثم أعادته زوجته إيزيس إلى الحياة ليصبح حاكم عالم الموتى.',
    },
    {
      keywords: ['anubis', 'allan anubis'],
      answerEn:
        'Anubis is the ancient Egyptian jackal-headed god of embalming, mummification, and protector of graves, who guided souls to the Hall of Ma\'at for the weighing of the heart ceremony.',
      answerHa:
        'Anubis allan Masar ne na dā mai kan dila, wanda aka sani da tsare makabartu da shirya gawarwakin mamata (mummification) da jagorantar rayuka zuwa dakin shari\'a a lahira.',
    },
    {
      keywords: ['ancient egypt', 'masar ta dā', 'firauna', 'pharaoh'],
      answerEn:
        'Ancient Egypt was one of world history\'s most influential civilizations along the lower reaches of the Nile River, renowned for hieroglyphic writing, monumental pyramids, complex religious architecture, and mathematical treatises spanning over three millennia.',
      answerHa:
        'Daular Masar ta dā (Ancient Egypt) tsohuwar wayewa ce mai dimbin tarihi a gabar Kogin Nilu, wacce ta shahara wajen gina manyan dala (pyramids), rubutun hieroglyphs, da fasahar lissafi da ilimin taurari tsawon dubban shekaru.',
    },

    // ------------------------------------------------------------------------
    // 4. SCIENCE, MEDICINE & NATURE
    // ------------------------------------------------------------------------
    {
      keywords: ['photosynthesis', 'hasken rana', 'shuke-shuke'],
      answerEn:
        'Photosynthesis is the biochemical process by which green plants, algae, and cyanobacteria convert light energy into chemical energy, using carbon dioxide and water to produce glucose and release oxygen into the atmosphere.',
      answerHa:
        'Photosynthesis ita ce hanyar da shuke-shuke ke amfani da hasken rana, ruwa, da iskar carbon dioxide wajen samar da abincinsu da fitar da iskar oxygen da mutane ke shaka.',
    },
    {
      keywords: ['dna', 'kwayar halitta'],
      answerEn:
        'DNA (deoxyribonucleic acid) is the double-helix molecule carrying genetic instructions for the development, functioning, growth, and reproduction of all known organisms.',
      answerHa:
        'DNA ita ce kwayar halitta da ke dauke da dukkan bayanan gado na jikin dan adam da duk wata halitta mai rai, wacce ke tantance kamanni da yanayin jiki.',
    },
    {
      keywords: ['gravity', 'karfin maganadisu na kasa', 'nauyi'],
      answerEn:
        'Gravity is a fundamental natural force of attraction between masses, formulated classically by Isaac Newton and geometrically by Albert Einstein as the curvature of spacetime.',
      answerHa:
        'Gravity wani karfi ne na halitta da ke jan dukkan abubuwa masu nauyi zuwa tsakiyar duniya, wanda ke sa mu tsaya a kasa ba tare da mun tashi sama ba.',
    },
    {
      keywords: ['speed of light', 'gudun haske'],
      answerEn:
        'The speed of light in a vacuum is exactly 299,792,458 meters per second (approximately 300,000 km/s or 186,282 miles/s).',
      answerHa:
        'Gudun haske a sararin samaniya ya kai kusan kilomita 300,000 a cikin dakika guda (299,792,458 meters a kowane second).',
    },
    {
      keywords: ['solar system', 'tsarin hasken rana'],
      answerEn:
        'The Solar System consists of the Sun and gravitationally bound astronomical objects: eight planets (Mercury, Venus, Earth, Mars, Jupiter, Saturn, Uranus, Neptune), dwarf planets, moons, asteroids, and comets.',
      answerHa:
        'Tsarin hasken rana (Solar System) ya kunshi Rana da duniyoyi takwas da ke kewaye da ita (ciki har da Duniya, Mars, Jupiter, da sauransu), tare da wata da taurari masu wucewa.',
    },

    // ------------------------------------------------------------------------
    // 5. GEOGRAPHY, HISTORY & CULTURE
    // ------------------------------------------------------------------------
    {
      keywords: ['nigeria', 'najeriya'],
      answerEn:
        'Nigeria is Africa\'s most populous nation, situated on the Gulf of Guinea in West Africa, with Abuja as its federal capital and Lagos as its largest commercial megalopolis.',
      answerHa:
        'Najeriya ita ce kasa mafi yawan al\'umma a nahiyar Afirka, wacce ke yammacin Afirka, tare da babban birninta a Abuja da kuma cibiyar kasuwanci a birnin Legas.',
    },
    {
      keywords: ['africa', 'afrika'],
      answerEn:
        'Africa is the world\'s second-largest and second-most-populous continent, comprising 54 sovereign nations with rich linguistic, cultural, and ecological diversity.',
      answerHa:
        'Afrika ita ce nahiyar ta biyu mafi girma da yawan jama\'a a duniya, mai dauke da kasashe 54 masu dimbin arziki, kabilu, da yaruka daban-daban.',
    },
    {
      keywords: [
        'what is hausa',
        'hausa language',
        'harshen hausa',
        'yaren hausa',
        'menene hausa',
        'tell me about hausa',
        'about hausa',
        'hausa',
      ],
      answerEn:
        'Hausa is one of Africa\'s most widely spoken Chadic Afroasiatic languages, with over 80 million native and second-language speakers primarily across Northern Nigeria, Niger, Ghana, Chad, Cameroon, and Sudan, backed by rich literary, journalistic, and oral traditions.',
      answerHa:
        'Harshen Hausa yana daya daga cikin manyan yarukan Afirka da mutane sama da miliyan 80 ke magana da shi a Arewacin Najeriya, Nijar, Ghana, Kamaru, da Sudan, mai cike da dadadden tarihi, adabi, da al\'adu.',
    },
    {
      keywords: ['kano', 'birnin kano'],
      answerEn:
        'Kano is an ancient commercial hub in northern Nigeria, established over a millennium ago as a primary terminus of the Trans-Saharan trade routes.',
      answerHa:
        'Kano tsohon birni ne na tarihi da kasuwanci a Arewacin Najeriya, wanda ya shahara tsawon daruruwan shekaru a cinikayyar fatauci, noma, da masana\'antu.',
    },
    {
      keywords: [
        'sheikh usman dan fodio',
        'who was sheikh usman dan fodio',
        'who was shehu usman dan fodio',
        'shehu usman dan fodio',
        'usman dan fodio',
        'usman danfodio',
        'dan fodiyo',
        'usmanu danfodiyo',
        'shehu usman danfodio',
      ],
      answerEn:
        'Sheikh Usman Dan Fodio (1754–1817) was an Islamic scholar, educator, jurist, and leader who founded the historic Sokoto Caliphate in northern Nigeria.',
      answerHa:
        'Sheikh Usman Dan Fodiyo (1754–1817) babban malami ne, mai gyara kuma jagoran da ya kafa Daular Khalifancin Sokoto a Arewacin Najeriya.',
    },
    {
      keywords: ['capital of france', 'babban birnin faransa'],
      answerEn: 'The capital of France is Paris.',
      answerHa: 'Babban birnin kasar Faransa shi ne birnin Paris.',
    },
    {
      keywords: ['capital of nigeria', 'babban birnin najeriya'],
      answerEn: 'The capital of Nigeria is Abuja.',
      answerHa: 'Babban birnin tarayyar Najeriya shi ne Abuja.',
    },

    // ------------------------------------------------------------------------
    // 4. MICROSOFT OFFICE SUITE (EXCEL, WORD, POWERPOINT, OUTLOOK, ACCESS, 365)
    // ------------------------------------------------------------------------
    {
      keywords: [
        'microsoft office',
        'ms office',
        'ilimin ms office',
        'komi na ms office',
        'office suite',
        'microsoft 365',
        'outlook',
        'microsoft access',
        'ms access',
        'onenote',
        'publisher',
      ],
      answerEn:
        '### Complete Microsoft Office & Microsoft 365 Mastery\n\n' +
        'Microsoft Office is the world\'s leading productivity suite, built around specialized applications:\n\n' +
        '1. **Microsoft Excel (Spreadsheets, Formulas & BI)**: Calculations across Lookup (`XLOOKUP`, `VLOOKUP`, `INDEX/MATCH`), Dynamic Arrays (`FILTER`, `UNIQUE`, `SORT`, `LAMBDA`), Logical (`IF`, `IFS`, `IFERROR`), Conditional (`SUMIFS`, `COUNTIFS`), Text (`TEXTJOIN`, `TEXTSPLIT`), Date (`DATEDIF`, `NETWORKDAYS`), Financial (`PMT`, `NPV`, `IRR`), PivotTables, Power Query, DAX & VBA.\n' +
        '2. **Microsoft Word (Document Engineering)**: Styles (`Heading 1–3`), Automatic Table of Contents, Section Breaks for mixed Roman/Arabic numbering or Landscape pages, Mail Merge from Excel, Track Changes, Citations & Bibliography.\n' +
        '3. **Microsoft PowerPoint (Presentations)**: Slide Master brand templates, 16:9 visual hierarchy, Morph Transitions, Animation Pane sequencing, Presenter View (`Alt+F5`), and PDF/MP4 export.\n' +
        '4. **Microsoft Outlook**: Email Rules, Quick Steps, Scheduling Assistant, Tasks, and PST archives.\n' +
        '5. **Microsoft Access**: Relational databases with Primary/Foreign Keys, Referential Integrity, SQL Queries, Forms, and printable Reports.\n' +
        '6. **Microsoft OneNote, Publisher & OneDrive**: Digital notebooks with OCR search, print flyers/certificates, and cloud co-authoring.\n\n' +
        'Ask me about any specific Excel formula, error (`#N/A`, `#SPILL!`, `#VALUE!`), Word layout task, or PowerPoint slide workflow!',
      answerHa:
        '### Cikakken Ilimin Microsoft Office da Microsoft 365\n\n' +
        '**Microsoft Office** babbar manhaja ce ta ayyukan ofis, makaranta, lissafi, da kasuwanci:\n\n' +
        '1. **Microsoft Excel (Lissafi da Tebur)**: Ya ƙunshi dukkan **Formulas** (`XLOOKUP`, `VLOOKUP`, `INDEX/MATCH`, `SUMIFS`, `COUNTIFS`, `IF`, `IFS`, `IFERROR`, `FILTER`, `UNIQUE`, `DATEDIF`, `PMT`, `RANK.EQ`), teburin **PivotTable**, **Power Query**, **Data Validation** (Dropdown), da **Conditional Formatting**.\n' +
        '2. **Microsoft Word (Rubutu da Takardu)**: Tsara takarda da **Styles**, **Automatic Table of Contents**, raba shafi da **Section Breaks** don lambobin shafi daban-daban, **Mail Merge** (haɗa sunaye daga Excel), da **Track Changes**.\n' +
        '3. **Microsoft PowerPoint (Gabatarwa / Slides)**: Kera gabatarwa mai ƙayatarwa ta hanyar **Slide Master**, **Morph Transition**, **Animations**, da **Presenter View (`Alt+F5`)**.\n' +
        '4. **Microsoft Outlook**: Sarrafa sakonnin email, **Rules** na tace sako, da jadawalin **Calendar**.\n' +
        '5. **Microsoft Access**: Gina **Database** mai teburori masu alaƙa (Tables, Primary/Foreign Keys, SQL Queries, Forms da Reports).\n' +
        '6. **OneNote, Publisher & OneDrive**: Littafin rubutu na dijital, ƙera kati/takardu, da ajiyar cloud.\n\n' +
        'Za ka iya tambayata kowace **formula ta Excel** ko matsalolin Word/PowerPoint kai tsaye!',
      answerFr:
        'Microsoft Office comprend **Excel** (formules `XLOOKUP`, `SUMIFS`, tableaux croisés dynamiques, Power Query), **Word** (Styles, table des matières, publipostage), **PowerPoint** (Masque des diapositives, Morphose), **Outlook**, **Access** et **OneNote**.',
      answerAr:
        'تضم حزمة **مايكروسوفت أوفيس (Microsoft Office)** كلاً من **Excel** (الصيغ مثل `XLOOKUP` و`SUMIFS` والجداول المحورية وPower Query)، و**Word** (الأنماط وفهرس المحتويات ودمج المراسلات)، و**PowerPoint** (الشريحة الرئيسية والانتقالات)، و**Outlook**، و**Access**، و**OneNote**.',
    },
    {
      keywords: [
        'microsoft excel',
        'excel formulas',
        'excel',
        'excell',
        'fomulers na excel',
        'formulas na excel',
        'xlookup',
        'vlookup',
        'index match',
        'sumifs',
        'countifs',
        'pivot table',
        'pivottable',
        'power query',
      ],
      answerEn:
        '### Microsoft Excel — Complete Formulas & Mastery Guide\n\n' +
        'Key Excel formula categories every user should master:\n\n' +
        '1. **Lookup & Reference**:\n' +
        '   - `=XLOOKUP(lookup_value, lookup_array, return_array, [if_not_found])` — Modern bi-directional lookup replacing VLOOKUP.\n' +
        '   - `=VLOOKUP(A2, $D$2:$G$100, 3, FALSE)` — Vertical lookup (`FALSE` = exact match).\n' +
        '   - `=INDEX($C$2:$C$100, MATCH(E2, $A$2:$A$100, 0))` — Flexible lookup across any column.\n' +
        '2. **Dynamic Arrays & Lambda (Excel 365/2021+)**:\n' +
        '   - `=FILTER(A2:D100, C2:C100="Kano", "None")`, `=UNIQUE(A2:A100)`, `=SORT(A2:D100, 3, -1)`, `=LET()`, `=LAMBDA()`.\n' +
        '3. **Logical & Error Handling**:\n' +
        '   - `=IF(B2>=50, "Pass", "Fail")`, `=IFS(...)`, `=AND()`, `=OR()`, `=IFERROR(formula, 0)`.\n' +
        '4. **Math & Conditional Aggregation**:\n' +
        '   - `=SUM()`, `=SUMIFS(sum_range, criteria_range1, criteria1)`, `=COUNTIFS()`, `=AVERAGEIFS()`, `=SUMPRODUCT()`, `=SUBTOTAL(9, ...)`.\n' +
        '5. **Text, Date & Financial**:\n' +
        '   - Text: `=TEXTJOIN(", ", TRUE, A2:D2)`, `=TRIM()`, `=LEFT()`, `=MID()`, `=RIGHT()`, `=TEXT(A2, "#,##0")`.\n' +
        '   - Date: `=TODAY()`, `=DATEDIF(A2, TODAY(), "Y")`, `=EOMONTH(A2, 0)`, `=NETWORKDAYS(A2, B2)`.\n' +
        '   - Finance: `=PMT(0.12/12, 36, -1000000)`, `=NPV()`, `=XIRR()`.\n' +
        '6. **Error Debugging**: `#N/A` (missing match/extra spaces), `#VALUE!` (wrong type), `#REF!` (deleted cell), `#DIV/0!`, `#NAME?` (typo in function), `#SPILL!` (blocked dynamic array output).\n\n' +
        'Ask me for a step-by-step formula for your exact Excel sheet!',
      answerHa:
        '### Cikakken Ilimin Microsoft Excel da Dukkan Formulas\n\n' +
        'Ga muhimman rukunin **Formulas na Excel** da yadda ake amfani da su:\n\n' +
        '1. **Bincike a Tebur (Lookup & Reference)**:\n' +
        '   - `=XLOOKUP(A2, D2:D100, F2:F100, "Ba a samu ba")` — Sabuwar formula da ta fi VLOOKUP sauƙi da ƙarfi.\n' +
        '   - `=VLOOKUP(A2, $D$2:$G$100, 3, FALSE)` — Bincike a tsaye; koyaushe a sa `FALSE` don samun daidaito.\n' +
        '   - `=INDEX($C$2:$C$100, MATCH(E2, $A$2:$A$100, 0))` — Hanyar haɗa INDEX da MATCH.\n' +
        '2. **Dynamic Arrays (Excel 365 / 2021+)**:\n' +
        '   - `=FILTER(A2:D100, C2:C100="Kano", "Babu")` — Tace layuka masu cika sharaɗi.\n' +
        '   - `=UNIQUE(A2:A100)` da `=SORT(A2:D100, 3, -1)` — Cire maimaituwa da jera bayanai.\n' +
        '3. **Sharaɗi da Kariya Daga Kuskure (Logical)**:\n' +
        '   - `=IF(B2>=50, "Ya Ci", "Ya Faɗi")`, `=IFS(...)`, `=IFERROR(VLOOKUP(...), "Babu")`.\n' +
        '4. **Lissafi da Haɗawa da Sharaɗi (Math & Conditional)**:\n' +
        '   - `=SUM(B2:B20)`, `=SUMIFS(C2:C100, A2:A100, "Kano")`, `=COUNTIFS(...)`, `=AVERAGEIFS(...)`, `=SUMPRODUCT(...)`.\n' +
        '5. **Rubutu, Kwanan Wata da Kuɗi**:\n' +
        '   - Rubutu: `=TEXTJOIN(" ", TRUE, A2:C2)`, `=TRIM(A2)` (goge sarari), `=LEFT()`, `=MID()`, `=RIGHT()`.\n' +
        '   - Kwanan wata: `=TODAY()`, `=DATEDIF(A2, TODAY(), "Y")` (shekaru), `=NETWORKDAYS(A2, B2)`.\n' +
        '   - Kuɗi: `=PMT(0.12/12, 36, -1000000)` (biyan bashi), `=NPV()`, `=IRR()`.\n' +
        '6. **Gyaran Kurakuran Excel**: `#N/A` (ba a samu ba — duba `TRIM`), `#VALUE!` (rubutu a inda lamba take), `#REF!` (an goge sel), `#DIV/0!` (raba da sifili), `#SPILL!` (wani abu ya toshe wurin fitar da formula).\n\n' +
        'Kana iya buɗe **Universal Knowledge Academy -> MS Office & Excel** a Settings domin ganin dukkan jerin formulas 80+!',
    },
    {
      keywords: [
        'microsoft word',
        'ms word',
        'microsoft ward',
        'word processing',
        'mail merge',
        'table of contents in word',
        'section break in word',
      ],
      answerEn:
        '### Microsoft Word — Complete Document Mastery\n\n' +
        '1. **Styles & Automatic Table of Contents**: Apply `Heading 1`, `Heading 2`, `Heading 3` (`Home > Styles`), then insert `References > Table of Contents > Automatic Table` (update anytime with `F9`).\n' +
        '2. **Section Breaks & Different Page Numbers**: Use `Layout > Breaks > Next Page`, double-click Header/Footer in the new section, turn OFF **Link to Previous**, then use `Page Number > Format Page Numbers` (Roman `i, ii` for front pages, `1, 2, 3` starting on Chapter 1).\n' +
        '3. **Mail Merge**: `Mailings > Start Mail Merge > Select Recipients > Use Existing List` (connect an Excel workbook) -> `Insert Merge Field` -> `Finish & Merge` to generate personalized letters or certificates.\n' +
        '4. **Review & Shortcuts**: `Track Changes` (`Ctrl+Shift+E`), Format Painter (`Ctrl+Shift+C / V`), Page Break (`Ctrl+Enter`), Find & Replace (`Ctrl+H`), Case Cycle (`Shift+F3`).',
      answerHa:
        '### Microsoft Word — Cikakken Ilimin Tsara Takardu\n\n' +
        '1. **Styles da Table of Contents**: Sanya `Heading 1`, `Heading 2`, `Heading 3` a kanun bayanai (`Home > Styles`), sannan ka shiga `References > Table of Contents` domin Word ya ƙirƙira jeren shafuka da kansa.\n' +
        '2. **Section Breaks da Lambobin Shafi Daban-daban**: Shiga `Layout > Breaks > Next Page`, danna Header/Footer sau biyu a sabon sashe ka cire **Link to Previous**, sannan ka sa lambobin Roman (`i, ii`) a gaba ko `1, 2, 3` a Chapter 1—haka kuma za ka iya juya shafi ɗaya zuwa **Landscape**.\n' +
        '3. **Mail Merge (Haɗa Excel da Word)**: Shiga `Mailings > Select Recipients > Use Existing List`, zaɓi fayil ɗin Excel don fitar da takardun shaida ko wasiƙu da yawa nan take.\n' +
        '4. **Track Changes da Gajerun Hanyoyi (Shortcuts)**: `Ctrl+Shift+E` (Track Changes), `Ctrl+Enter` (Page Break), `Ctrl+H` (Find & Replace), `Shift+F3` (canza babba/ƙaramin baƙi).',
    },
    {
      keywords: [
        'microsoft powerpoint',
        'powerpoint',
        'power point',
        'pptx',
        'slide master',
        'morph transition',
        'presenter view',
      ],
      answerEn:
        '### Microsoft PowerPoint — Complete Presentation Mastery\n\n' +
        '1. **Slide Master (`View > Slide Master`)**: Edit the top Master Slide once to lock brand logo, palette, fonts, footers, and slide numbers across every layout.\n' +
        '2. **Visual Hierarchy**: Use 16:9 widescreen, one key message per slide, high-contrast typography, aligned SmartArt/shapes, and minimal text density.\n' +
        '3. **Morph & Animations**: Use `Transitions > Morph` on duplicated slides for cinematic smooth object movement (prefix shared shapes with `!!name` in Selection Pane); control order via `Animations > Animation Pane` (`On Click`, `With Previous`, `After Previous`).\n' +
        '4. **Presenting & Export Shortcuts**: `F5` (start slideshow), `Shift+F5` (from current slide), `Alt+F5` (**Presenter View** with private notes & timer), `B`/`W` (black/white screen), `Ctrl+L` (laser pointer), `File > Export > Create a Video (MP4)`.',
      answerHa:
        '### Microsoft PowerPoint — Cikakken Ilimin Gabatarwa (Slides)\n\n' +
        '1. **Slide Master (`View > Slide Master`)**: Gyara babban Slide na farko sau ɗaya domin saka logo, launuka, da salon rubutu a dukkan slides kai tsaye.\n' +
        '2. **Tsarin Gani (16:9 Visual Design)**: Kiyaye rubutu kaɗan amma mai ma’ana a kowane slide tare da hotuna masu kyau.\n' +
        '3. **Morph Transition da Animation Pane**: Yi amfani da `Transitions > Morph` domin motsa hotuna ko rubutu cikin santsi tsakanin slides, sannan ka tsara jeren motsi a `Animation Pane`.\n' +
        '4. **Gudanar da Gabatarwa**: `F5` (fara nunawa), `Alt+F5` (**Presenter View** don ganin bayanan sirri a kwamfutarka), `B`/`W` (duhu/farin allo), `Ctrl+L` (Laser Pointer), da fitarwa zuwa **PDF** ko **MP4 Video**.',
    },

    // ------------------------------------------------------------------------
    // 5. CLINICAL, HIV/AIDS, PMTCT, ANC/PNC, MATERNAL/THEATRE & IMMUNIZATION
    // ------------------------------------------------------------------------
    {
      keywords: [
        'hiv',
        'aids',
        'hiv and aids',
        'what is hiv',
        'menene hiv',
        'ilimin hiv',
        'tld',
        'art',
        'prep',
        'pep',
        'viral load',
        'cd4',
        'eid',
      ],
      answerEn:
        '### HIV & AIDS — Complete Guide (Beginning to End)\n\n' +
        '1. **Biology & Progression**: HIV (Human Immunodeficiency Virus) targets **CD4+ T-lymphocytes** (reverse transcription, integration, viral replication). Stages: **Acute HIV** (2–4 wks flu-like illness) -> **Clinical Latency** -> **Advanced HIV / AIDS** (CD4 < 200 cells/mm³ or opportunistic infections such as TB, PCP, Cryptococcal meningitis).\n' +
        '2. **Transmission vs Non-Transmission**: Spread ONLY via unprotected sexual intercourse, contaminated blood/needles/sharps, or mother-to-child (pregnancy, birth, breastfeeding). **Never** spread via hugging, handshakes, sharing food/cups, toilets, or mosquitoes.\n' +
        '3. **Prevention & U=U**: Condoms, **PrEP** (daily oral TDF/FTC or injectable CAB-LA for HIV-negative at-risk individuals), **PEP** (start 3-drug ART within **72 hours** of exposure for **28 days**), sterile needles, and **U=U (Undetectable = Untransmittable)**.\n' +
        '4. **Testing & EID**: Adults/children >=18m use serial rapid HIV tests. Infants <18m need **HIV DNA PCR (EID)** at 4–6 weeks, 9 months, and 6 weeks after breastfeeding cessation.\n' +
        '5. **Treatment (Treat-All & TLD)**: Start lifelong ART immediately upon diagnosis—1st-line **TLD** (`Tenofovir 300mg + Lamivudine 300mg + Dolutegravir 50mg` once daily). Pediatric 1st-line: `ABC/3TC + pDTG`. Check **Viral Load** at 6 months, 12 months, and yearly (`<1,000` / `<50` copies/mL suppressed); offer **Co-trimoxazole (CPT)** and TB preventive therapy (**TPT**).',
      answerHa:
        '### Cikakken Ilimin Cutar HIV da AIDS (Tun Daga Farko Har Ƙarshe)\n\n' +
        '1. **Asali da Matakai**: **HIV** ƙwayar cuta ce da ke raunana garkuwar jiki ta hanyar kai hari ga ƙwayoyin **CD4**. Idan ba a sha magani ba, tana wucewa matakin farko (*Acute*), sai matakin kwanciya (*Latency*), har zuwa **AIDS** idan CD4 ya faɗi ƙasa da 200 ko cututtuka suka bayyana.\n' +
        '2. **Yadda Ake Kamuwa**: Ta hanyar saduwa ba tare da kariya ba, jini/allura marar tsafta, ko daga uwa zuwa ɗa. **Ba ta yaɗuwa** ta cin abinci tare, gaisawa, runguma, bayan gida, ko cizon sauro.\n' +
        '3. **Kariya (PrEP, PEP da U=U)**: **PrEP** (magani kafin haɗari), **PEP** (maganin gaggawa cikin **sa’o’i 72** na tsawon kwanaki 28 bayan haɗari), kwaroron roba, da **U=U** (idan *Viral Load* ya sauka ƙasa gaba ɗaya, ba a yaɗa cutar).\n' +
        '4. **Gwaji (HTS da EID)**: Manya na yin gwajin jini na gaggawa (*Rapid Test*). Jarirai ‘yan ƙasa da wata 18 ana yi musu gwajin **DNA PCR (EID)** a makonni 4–6, wata 9, da makonni 6 bayan yaye.\n' +
        '5. **Magani (TLD / ART)**: Ana farawa nan take (**TLD**: *Tenofovir + Lamivudine + Dolutegravir*, ƙwaya 1 a rana). Ana auna *Viral Load* a wata 6, wata 12, da duk shekara, tare da maganin kare cututtuka na *Co-trimoxazole (CPT)* da rigakafin tarin fuka (*TPT*).',
      answerFr:
        'Le VIH attaque les lymphocytes T CD4+. Il se transmet uniquement par voie sexuelle non protégée, sang/aiguilles contaminés ou transmission mère-enfant. La prévention inclut la PrEP, la PPE (<72h), les préservatifs et **I=I (Indétectable = Intransmissible)**. Le traitement de première intention repose sur le schéma TLD.',
      answerAr:
        'يهاجم فيروس نقص المناعة البشرية (**HIV**) خلايا **CD4** المناعية. وتقتصر طرق انتقاله على الاتصال الجنسي غير المحمي، أو الدم والأدوات الملوثة، أو من الأم إلى الطفل. تشمل الوقاية **PrEP** و**PEP** (خلال 72 ساعة) ومبدأ **U=U** (غير قابل للكشف = غير قابل للانتقال)، ويُعالج فورياً بنظام **TLD**.',
    },
    {
      keywords: [
        'pmtct',
        'anc',
        'post anc',
        'post-anc',
        'pnc',
        'antenatal',
        'postnatal',
        'awon ciki',
        'awo ciki',
        'kula bayan haihuwa',
      ],
      answerEn:
        '### PMTCT, Antenatal Care (ANC) & Postnatal Care (PNC / Post-ANC)\n\n' +
        '1. **PMTCT (4 WHO Prongs)**:\n' +
        '   - (1) Primary HIV prevention in women of reproductive age; (2) Preventing unintended pregnancies; (3) Lifelong maternal ART (**TLD**) during pregnancy/labor/breastfeeding + safe delivery + **infant ARV prophylaxis** (`NVP` 6 wks or dual `AZT+NVP` 6–12 wks for high-risk infants) + **EID DNA PCR** (4–6 wks, 9m, post-weaning) + CPT from 6 wks; (4) Ongoing family care.\n' +
        '2. **ANC (WHO 8-Contact Model: <=12, 20, 26, 30, 34, 36, 38, 40 weeks)**:\n' +
        '   - Screen BP & urine protein (pre-eclampsia), Hb/anemia, Blood Group & **Rhesus** (Anti-D for Rh-negative), Triple tests (**HIV, Syphilis, Hepatitis B**), **IPTp-SP** malaria prevention (monthly from 13+ wks) + bed net, **Td** vaccine, Iron + Folic Acid, deworming, and danger signs counseling.\n' +
        '3. **Post-ANC / PNC (4 Critical Contacts: <=24h, Day 3, Days 7–14, Week 6)**:\n' +
        '   - Mother: Uterine involution, lochia, wound/episiotomy healing, BP, mental health, and postpartum family planning.\n' +
        '   - Newborn: Warmth/KMC, cord care (chlorhexidine/dry), breastfeeding within 1h, Vitamin K1 IM, eye prophylaxis, birth vaccines, and danger signs check.',
      answerHa:
        '### Ilimin PMTCT, Awo (ANC) da Kula Bayan Haihuwa (Post-ANC / PNC)\n\n' +
        '1. **PMTCT (Hana Yaɗuwar HIV Daga Uwa Zuwa Ɗa)**:\n' +
        '   - Ba wa uwa maganin **ART (TLD)** nan take don saukar da ƙwayar cutar; haihuwa cikin aminci; ba wa jariri maganin kariya na **Nevirapine (NVP)** (ko **AZT + NVP** idan haɗari ya yi yawa); gwajin **DNA PCR (EID)** a mako 4–6, wata 9, da bayan yaye; da ba shi *Co-trimoxazole* daga mako 6.\n' +
        '2. **Awon Ciki (ANC — Tuntuɓar Likita Sau 8)**:\n' +
        '   - Auna BP da fitsari don gano hawan jini/pre-eclampsia, duba ƙarancin jini (Hb), rukunin jini da Rhesus, gwajin **HIV / Syphilis / Hepatitis B**, maganin zazzabin cizon sauro (**IPTp-SP** daga mako 13), allurar **Td**, **Iron + Folic Acid**, da sanin alamomin haɗari.\n' +
        '3. **Kula Bayan Haihuwa (Post-ANC / PNC — Sa’o’i 24, Rana 3, Kwana 7–14, Mako 6)**:\n' +
        '   - Uwa: duba komawar mahaifa, jinin biki (*lochia*), dinki, hawan jini, da tazarar haihuwa. Jariri: ɗumi (*skin-to-skin*), kula da cibiya, shayarwa cikin awa 1, Vitamin K1, alluran haihuwa, da lura da alamomin haɗari.',
    },
    {
      keywords: [
        'operation',
        'tiyat',
        'tiyata',
        'operating theatre',
        'operating theater',
        'cesarean',
        'c-section',
        'haihuwa',
        'harkar haihuwa',
        'labor',
        'labour',
        'amtsl',
        'breastfeeding',
        'shayarwa',
        'nono',
        'maternal service',
      ],
      answerEn:
        '### Operating Theatre ("Tiyat"), Labor & Delivery, Breastfeeding & Maternal Services\n\n' +
        '1. **Operating Theatre ("Tiyat") & Surgery**:\n' +
        '   - **WHO Surgical Safety Checklist**: *Sign In* (before anesthesia) -> *Time Out* (before skin incision + prophylactic antibiotic <=60m) -> *Sign Out* (100% sponge/instrument count).\n' +
        '   - **Pre-Op / Post-Op**: Informed consent, fasting (NPO), crossmatched blood; post-op ABCDE vitals, pain control, early ambulation, wound infection vigilance. Obstetric surgeries include **Cesarean Section (LSCS)**, Myomectomy, Ectopic laparotomy, Cervical Cerclage, and MVA.\n' +
        '2. **Labor & Delivery ("Harkar Haihuwa" — 4 Stages)**:\n' +
        '   - Stage 1 (contractions to 10 cm dilation, monitored by Partograph); Stage 2 (birth of baby); Stage 3 (placenta via **AMTSL**: `Oxytocin 10 IU IM` within 1 min + Controlled Cord Traction + Uterine Massage to stop PPH); Stage 4 (2h stabilization). Emergency **BEmONC/CEmONC** handles PPH (`Tranexamic Acid 1g IV` + uterotonics), Eclampsia (`MgSO4`), and Golden Minute newborn resuscitation.\n' +
        '3. **Breastfeeding ("Shayarwa")**:\n' +
        '   - Initiate within **1 hour**, feed antibody-rich **Colostrum**, practice **Exclusive Breastfeeding** for **6 months** (zero extra water), then complementary foods + breastfeeding to **24 months+**. Ensure wide mouth, outward lower lip, chin touching breast, and more areola visible above than below.',
      answerHa:
        '### Ilimin Aikin Tiyat (Operation), Haihuwa, Shayarwa da Kula da Uwa\n\n' +
        '1. **Dakin Tiyat (Operation Theatre)**:\n' +
        '   - Bin tsarin **WHO Surgical Safety Checklist**: *Sign In* (kafin allurar bacci), *Time Out* (kafin yanka + maganin rigakafi), da *Sign Out* (ƙirga auduga da kayan aiki bayan an gama). Ana yin tiyatar **Cesarean Section (CS)** idan nakuda ta tsaya ko jariri/uwa na cikin haɗari, Myomectomy, da sauransu—tare da kula da dinki da numfashi bayan tiyata.\n' +
        '2. **Harkar Haihuwa (Matakai 4 & AMTSL)**:\n' +
        '   - Mataki na 1 (nakuda da budewar mahaifa zuwa 10cm), Mataki na 2 (fito da jariri), Mataki na 3 (fito da mahaifa ta **AMTSL** — allurar *Oxytocin 10 IU* cikin minti 1 don hana zubar jini/PPH), Mataki na 4 (sa’o’i 2 na lura). Akwai aikin gaggawa na **MgSO4** don jijjigar ciki (*Eclampsia*) da ceto numfashin jariri (*Golden Minute*).\n' +
        '3. **Shayarwa (Breastfeeding)**:\n' +
        '   - Fara shayarwa cikin **awa 1**; ba da nonon farko (**Colostrum**); **Shayarwa Zalla** na tsawon **watanni 6** (ba ruwa ko koko); sannan a haɗa da abinci mai gina jiki har **shekara 2**. Tabbatar bakin jariri ya buɗe sosai ya kama nono yadda ya kamata.',
    },
    {
      keywords: [
        'immunization',
        'immunisation',
        'vaccination',
        'vaccine',
        'rigakafi',
        'allura',
        'bcg',
        'pentavalent',
        'measles',
        'yellow fever',
        'cold chain',
        'vvm',
      ],
      answerEn:
        '### Complete Immunization & Cold Chain Mastery\n\n' +
        '1. **Routine EPI / NPI Immunization Schedule**:\n' +
        '   - **At Birth**: `BCG` (intradermal left arm), `OPV-0` (oral), `HepB-0` (IM thigh <=24h).\n' +
        '   - **6 Weeks**: `Penta-1` (DTP-HepB-Hib), `PCV-1`, `OPV-1`, `IPV-1`, `Rota-1`.\n' +
        '   - **10 Weeks**: `Penta-2`, `PCV-2`, `OPV-2`, `Rota-2`.\n' +
        '   - **14 Weeks**: `Penta-3`, `PCV-3`, `OPV-3`, `IPV-2`, `Rota-3` (3-dose countries).\n' +
        '   - **6 Months**: `Vitamin A (100,000 IU)` + `Malaria vaccine (R21/RTS,S)` in EPI zones.\n' +
        '   - **9 Months**: `Measles-1 (MCV1)`, `Yellow Fever`, `MenA Conjugate`, `Vitamin A (200,000 IU)`.\n' +
        '   - **15 Months**: `Measles-2 (MCV2)` + catch-up doses.\n' +
        '   - **Adolescents & Women**: `HPV` (girls 9–14y against cervical cancer) & 5-dose Maternal `Td1–Td5` (lifelong tetanus protection).\n' +
        '2. **Cold Chain (+2°C to +8°C), VVM & Vaccine Safety**:\n' +
        '   - Monitor fridge **twice daily (+2°C to +8°C)**; read **VVM** (use Stages 1–2 only; **discard** Stages 3–4); run **Shake Test** if freezing suspected; discard reconstituted BCG/Measles/Yellow Fever after **6 hours** (28 days MDVP for liquid OPV/Penta/PCV/Td); keep **Adrenaline (Epinephrine 1:1000)** ready for AEFI/anaphylaxis.',
      answerHa:
        '### Cikakken Ilimin Alluran Rigakafi (Immunization) da Cold Chain\n\n' +
        '1. **Jadawalin Rigakafin Yara da Mata Gaba Ɗaya**:\n' +
        '   - **Da Haihuwa**: `BCG` (hannun hagu don tarin fuka), `OPV-0` (ɗigon polio), `HepB-0` (allurar hanta cikin sa’o’i 24).\n' +
        '   - **Makonni 6**: `Penta-1`, `PCV-1` (ciwon huhu), `OPV-1`, `IPV-1`, `Rota-1` (zawo).\n' +
        '   - **Makonni 10**: `Penta-2`, `PCV-2`, `OPV-2`, `Rota-2`.\n' +
        '   - **Makonni 14**: `Penta-3`, `PCV-3`, `OPV-3`, `IPV-2`, `Rota-3`.\n' +
        '   - **Watanni 6**: `Vitamin A` da allurar zazzabin cizon sauro (`R21/RTS,S`) a yankunan EPI.\n' +
        '   - **Watanni 9**: `Measles-1` (Kyanda), `Yellow Fever` (Zazzabin Shawara), `MenA` (Sankarau), `Vitamin A`.\n' +
        '   - **Watanni 15**: `Measles-2` (Kyanda ta biyu).\n' +
        '   - **‘Yan Mata & Mata Masu Ciki**: `HPV` (shekara 9–14 don sankarar mahaifa) da `Td1–Td5` (rigakafin shasshaka).\n' +
        '2. **Cold Chain (+2°C zuwa +8°C), VVM da Tsaro**:\n' +
        '   - A kiyaye zafin firjin tsakanin **+2°C zuwa +8°C**; a duba **VVM** (amfani da Stage 1–2 kawai; jefar da 3–4); a zubar da BCG/Measles/Yellow Fever bayan **sa’o’i 6** da haɗawa; a kula da sirinji ta AD da maganin gaggawa na **Adrenaline (1:1000)** don AEFI.',
    },
  ];

  /**
   * Search knowledge base by matching tokens with typo tolerance, language-modifier stripping, and intent boosting
   */
  public static query(prompt: string, lang: 'ha' | 'en' | 'fr' | 'ar' = 'en'): string | null {
    const lower = prompt.toLowerCase().trim();
    const cleanLower = lower
      .replace(/[?!.,;:]+$/g, '')
      // Common spelling variants & typos
      .replace(/\borisis\b/g, 'osiris')
      .replace(/\bosirus\b/g, 'osiris')
      .replace(/\bchartgpt\b/g, 'chatgpt')
      .replace(/\bexcell\b/g, 'excel')
      .replace(/\bfomulers\b/g, 'formulas')
      .replace(/\bformulars\b/g, 'formulas')
      .replace(/\bmicrosoft\s+ward\b/g, 'microsoft word')
      .replace(/\bms\s+ward\b/g, 'ms word')
      .replace(/\bpost\s+ance\b/g, 'post anc')
      .replace(/\bpostance\b/g, 'post anc')
      .replace(/\btiyata\b/g, 'tiyat')
      .replace(/\bimunization\b/g, 'immunization')
      .replace(/\bimmunisation\b/g, 'immunization')
      .replace(/\bminene\b/g, 'menene')
      .replace(/\bmine\s+ne\b/g, 'menene')
      .replace(/\bgayamin\b/g, 'gaya min')
      .replace(/\bfadamin\b/g, 'fada min')
      .trim();

    // Remove target-language translation suffixes ("da hausa", "in hausa", "to english") when checking subject keywords
    const subjectWithoutLangModifier = cleanLower
      .replace(/\b(da|a|in|to|into)\s+(hausa|turanci|english|french|faransanci|arabic|larabci)\b/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    // Normalizations for plurals and common title synonyms
    const normalized = (subjectWithoutLangModifier || cleanLower)
      .replace(/\bapis\b/g, 'api')
      .replace(/\bsheikh\b/g, 'shehu')
      .replace(/^(who|what)\s+(was|is|were|are)\s+/g, '')
      .replace(/^(tell\s+me\s+about|explain|describe|menene|mecece|mi\s+ake\s+nufi\s+da|me\s+ake\s+nufi\s+da|wanene|wacece)\s+/g, '')
      .trim();

    const hasStepByStepIntent = cleanLower.includes('step by step') || cleanLower.includes('mataki');
    const targetsExternalEntityForFounder =
      /\b(founder|creator|owner)\s+of\s+(?!m2\b|this\s+(?:ai|app|assistant|system)\b)[a-z0-9]/i.test(cleanLower);

    let bestMatch: KnowledgeEntry | null = null;
    let highestScore = 0;

    for (const entry of UniversalKnowledgeBase.ENTRIES) {
      let score = 0;
      const isStepByStepEntry = entry.keywords.some((k) => k.includes('step by step') || k.includes('mataki'));
      const isHausaLangEntry = entry.keywords.includes('harshen hausa');
      const isM2MasterEntry = entry.keywords.includes('m2 master');

      if (isM2MasterEntry && targetsExternalEntityForFounder) {
        continue;
      }

      for (const kw of entry.keywords) {
        // Prevent generic "da hausa" / "in hausa" modifiers from matching the "Hausa language" article
        if (isHausaLangEntry && kw === 'hausa') {
          const explicitHausaTopic = /\b(harshen\s+hausa|yaren\s+hausa|what\s+is\s+hausa|menene\s+hausa|about\s+hausa|hausa\s+language)\b/.test(
            cleanLower
          );
          if (!explicitHausaTopic && normalized !== 'hausa') {
            continue;
          }
        }

        // Prevent "who is the founder of SpaceX" from substring-matching unqualified 'who is the founder'
        if (isM2MasterEntry && (kw === 'who is the founder' || kw === 'who is the creator' || kw === 'who is the owner')) {
          if (cleanLower !== kw && normalized !== kw && !/\b(m2|you|your|this\s+(?:ai|app|assistant|system))\b/i.test(cleanLower)) {
            continue;
          }
        }

        if (cleanLower === kw || normalized === kw || subjectWithoutLangModifier === kw) {
          score += 100;
        } else if (kw.length <= 3) {
          const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          const regex = new RegExp(`\\b${escaped}\\b`, 'i');
          if (regex.test(subjectWithoutLangModifier) || regex.test(normalized)) {
            score += kw.length * 5;
          }
        } else if (
          subjectWithoutLangModifier.startsWith(kw) ||
          subjectWithoutLangModifier.includes(kw) ||
          normalized.includes(kw)
        ) {
          score += kw.length * 3;
        } else {
          const kwWords = kw.split(/\s+/);
          const matchedWords = kwWords.filter(
            (w) => w.length >= 3 && (subjectWithoutLangModifier.includes(w) || normalized.includes(w))
          );
          if (matchedWords.length === kwWords.length && kwWords.length >= 2) {
            score += kw.length * 2;
          }
        }
      }

      if (hasStepByStepIntent && isStepByStepEntry) {
        score += 60;
      }

      if (score > highestScore && score >= 8) {
        highestScore = score;
        bestMatch = entry;
      }
    }

    if (bestMatch) {
      if (lang === 'ha') return bestMatch.answerHa;
      if (lang === 'fr' && bestMatch.answerFr) return bestMatch.answerFr;
      if (lang === 'ar' && bestMatch.answerAr) return bestMatch.answerAr;
      return bestMatch.answerEn;
    }

    return null;
  }
}
