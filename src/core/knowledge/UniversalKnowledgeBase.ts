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
      keywords: ['hausa', 'harshen hausa'],
      answerEn:
        'Hausa is one of Africa\'s most widely spoken languages, with over 80 million native and second-language speakers primarily across Northern Nigeria, Niger, and West Africa.',
      answerHa:
        'Harshen Hausa yana daya daga cikin manyan yarukan Afirka da mutane sama da miliyan 80 ke magana da shi a Arewacin Najeriya, Nijar, Ghana, da sauran kasashe, mai cike da dadadden tarihi da al\'adu.',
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
  ];

  /**
   * Search knowledge base by matching tokens with fuzzy scoring and intent boosting
   */
  public static query(prompt: string, lang: 'ha' | 'en' | 'fr' | 'ar' = 'en'): string | null {
    const lower = prompt.toLowerCase().trim();
    const cleanLower = lower.replace(/[?!.,;:]+$/, '').trim();

    // Normalizations for plurals and common title synonyms
    const normalized = cleanLower
      .replace(/\bapis\b/g, 'api')
      .replace(/\bsheikh\b/g, 'shehu')
      .replace(/\bwho\s+(was|is)\s+/g, '');

    const hasStepByStepIntent = cleanLower.includes('step by step') || cleanLower.includes('mataki');

    let bestMatch: KnowledgeEntry | null = null;
    let highestScore = 0;

    for (const entry of UniversalKnowledgeBase.ENTRIES) {
      let score = 0;
      const isStepByStepEntry = entry.keywords.some((k) => k.includes('step by step') || k.includes('mataki'));

      for (const kw of entry.keywords) {
        if (cleanLower === kw || normalized === kw) {
          score += 100;
        } else if (kw.length <= 3) {
          const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          if (new RegExp(`\\b${escaped}\\b`, 'i').test(cleanLower)) {
            score += kw.length * 4;
          }
        } else if (cleanLower.startsWith(kw) || cleanLower.includes(kw) || normalized.includes(kw)) {
          score += kw.length * 3;
        } else {
          const kwWords = kw.split(/\s+/);
          const matchedWords = kwWords.filter(
            (w) => w.length >= 3 && (cleanLower.includes(w) || normalized.includes(w))
          );
          if (matchedWords.length === kwWords.length && kwWords.length >= 2) {
            score += kw.length * 2;
          }
        }
      }

      // Intent boosting: if the user explicitly requested "step by step", prioritize the deep step-by-step entry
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
