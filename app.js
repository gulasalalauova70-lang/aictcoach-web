/* ==========================================
   AI COMPUTATIONAL THINKING COACH
   v8.8 — COMPACT PRACTICAL TASKS
========================================== */

/* 1. ICONS */

const icons = {
    home: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    book: '<path d="M12 5v16M3 4h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5v15h-5a4 4 0 0 0-4 2 4 4 0 0 0-4-2H3Z"/>',
    layers: '<path d="m12 3 9 5-9 5-9-5Z M3 12l9 5 9-5M3 16l9 5 9-5"/>',
    sparkles: '<path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5Z M19 2v4M17 4h4"/>',
    clipboard: '<rect x="5" y="4" width="14" height="17" rx="2"/><rect x="9" y="2" width="6" height="4" rx="1"/><path d="m9 13 2 2 4-4"/>',
    chart: '<path d="M3 3v18h18M8 17v-5M13 17V7M18 17V4"/>',
    users: '<circle cx="9" cy="7" r="3"/><path d="M3 21v-3a6 6 0 0 1 12 0v3M16 4a3 3 0 0 1 0 6M17 14a5 5 0 0 1 4 5v2"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',
    flask: '<path d="M9 3h6M10 3v7L4 19a1 1 0 0 0 1 2h14a1 1 0 0 0 1-2l-6-9V3M7 15h10"/>',
    blocks: '<rect x="9" y="2" width="6" height="6" rx="1"/><rect x="2" y="16" width="6" height="6" rx="1"/><rect x="16" y="16" width="6" height="6" rx="1"/><path d="M12 8v5M5 16v-3h14v3"/>',
    pattern: '<circle cx="5" cy="5" r="2"/><circle cx="19" cy="5" r="2"/><rect x="9" y="9" width="6" height="6" rx="1"/><circle cx="5" cy="19" r="2"/><circle cx="19" cy="19" r="2"/>',
    filter: '<path d="M3 4h18l-7 9v6l-4 2v-8Z"/>',
    workflow: '<rect x="3" y="3" width="6" height="6" rx="1"/><rect x="15" y="15" width="6" height="6" rx="1"/><path d="M9 6h7a2 2 0 0 1 2 2v7"/>',
    bug: '<rect x="7" y="7" width="10" height="14" rx="5"/><path d="m9 7-2-4M15 7l2-4M3 10h4M17 10h4M3 15h4M17 15h4M12 9v12"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    arrow: '<path d="M4 12h16m-6-6 6 6-6 6"/>',
    check: '<path d="m5 12 4 4L19 6"/>'
};

function icon(name) {
    return `
        <svg viewBox="0 0 24 24" aria-hidden="true">
            ${icons[name] || icons.sparkles}
        </svg>
    `;
}

function loadIcons() {
    document.querySelectorAll("[data-icon]").forEach(el => {
        el.innerHTML = icon(el.dataset.icon);
    });
}


/* ==========================================
   2. CURRICULUM DATA
========================================== */

let skills = [];
let tasks = [];
let stages = {};
let rubric = [];

const stageKeys = ["pre", "post", "transfer"];

function getSkill(id) {
    return skills.find(skill => skill.id === id);
}


/* ==========================================
   3. APPLICATION STATE
========================================== */

let state = {
    active: null,
    students: {}
};

let analysisData = null;

let modelStatus = {
    ready: false,
    model: "qwen3:4b"
};

let busy = false;
let coachPending = null;
let coachRetry = null;
let newCredential = null;

let selectedTask = 1;
let selectedLesson = null;
let selectedStage = null;
let currentPage = "home";

function student() {
    return state.students[state.active] || {
        completed: [],
        logs: {},
        tests: {},
        activeStage: null,
        notes: {},
        trainers: {}
    };
}


/* ==========================================
   4. SERVER API
========================================== */

async function api(path, body, signal) {

    const options = body === undefined
        ? {
            cache: "no-store"
        }
        : {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(body)
        };

    if (signal) {
        options.signal = signal;
    }

    let response;

    try {
        response = await fetch(
            "/api/" + path,
            options
        );
    } catch (error) {

        if (signal && signal.aborted) {
            throw new Error(
                "Сервердің жауап беру уақыты аяқталды."
            );
        }

        throw new Error(
            "Сервермен байланыс жоқ. Терминалда python app.py командасын іске қосыңыз."
        );
    }

    let result;

    try {
        result = await response.json();
    } catch (_) {
        throw new Error(
            "Сервер жауабы жарамсыз. Python серверін тексеріңіз."
        );
    }

    if (!response.ok) {
        const error = new Error(
            result.error || "Сервер қатесі."
        );

        error.status = response.status;
        throw error;
    }

    return result;
}


function setState(result) {
    if (result.state) {
        state = result.state;
    }
}


async function refreshTeacher() {
    analysisData = await api("analytics");
}


async function refreshQuestions() {

    Object.values(stages).forEach(stage => {
        stage.questions = [];
    });

    const result = await api("questions");

    Object.entries(result.questions).forEach(
        ([key, questions]) => {

            if (stages[key]) {
                stages[key].questions = questions;
            }

        }
    );
}


async function refreshAIStatus() {

    try {
        modelStatus = await api("status");
    } catch (_) {

        modelStatus = {
            ready: false,
            model: "qwen3:4b"
        };

    }
}


async function action(work, button) {

    if (busy) return;

    busy = true;

    if (button) {
        button.disabled = true;
    }

    try {
        await work();
    } catch (error) {
        notify(error.message);
    } finally {

        busy = false;

        if (button && button.isConnected) {
            button.disabled = false;
        }

    }
}


/* ==========================================
   5. HELPER FUNCTIONS
========================================== */

function escapeHTML(value) {

    return String(value ?? "").replace(
        /[&<>"']/g,
        char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        }[char])
    );
}


function testTotal(test) {

    if (!test || !Array.isArray(test.ratings)) {
        return null;
    }

    return test.ratings.reduce(
        (sum, rating) => sum + rating,
        0
    );
}


let toastTimer;

function notify(message) {

    const toast = document.getElementById("toast");

    if (!toast) {
        console.log(message);
        return;
    }

    toast.textContent = message;
    toast.classList.add("visible");

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {
        toast.classList.remove("visible");
    }, 3500);
}


/* ==========================================
   6. SHARED INTERFACE
========================================== */

const app = document.getElementById("app");

const pageTitles = {
    home: "Басты бет",
    theory: "Теориялық бөлім",
    tasks: "Тапсырмалар банкі",
    coach: "AI Coach",
    diagnostics: "Диагностика",
    results: "Менің нәтижелерім",
    teacher: "Мұғалім кабинеті",
    research: "Жоба туралы"
};


function heading(label, title, description) {

    return `
        <div class="page-heading">
            <span class="eyebrow">${label}</span>
            <h1>${title}</h1>
            <p>${description}</p>
        </div>
    `;
}


function statCard(symbol, value, label) {

    return `
        <div class="stat-card">
            <div class="stat-icon">
                ${icon(symbol)}
            </div>

            <div class="stat-value">
                ${value}
            </div>

            <div class="stat-label">
                ${label}
            </div>
        </div>
    `;
}


function skillCard(skill) {

    return `
        <article class="skill-card">

            <div class="skill-icon"
                style="--accent:${skill.color};--tint:${skill.tint}">
                ${icon(skill.icon)}
            </div>

            <h3>${escapeHTML(skill.title)}</h3>

            <span class="english">
                ${escapeHTML(skill.english)}
            </span>

            <p>${escapeHTML(skill.description)}</p>

            <button
                class="text-link"
                data-lesson="${skill.id}"
                ${CTProfile.canOpen("theory") ? "" : "disabled"}
            >
                Толығырақ →
            </button>

        </article>
    `;
}


function progressBar(percent, color) {

    return `
        <div class="progress-track">
            <div
                class="progress-fill"
                style="
                    width:${Math.max(0, Math.min(100, percent))}%;
                    background:${color || "#7461d9"};
                "
            ></div>
        </div>
    `;
}


function progressBars() {

    return skills.map(skill => {

        const total = tasks.filter(
            task => task.skill === skill.id
        ).length;

        const done = tasks.filter(
            task =>
                task.skill === skill.id &&
                student().completed.includes(task.id)
        ).length;

        const percent = total
            ? Math.round(done / total * 100)
            : 0;

        return `
            <div class="progress-item">
                <div class="progress-label">
                    <span>${escapeHTML(skill.title)}</span>
                    <strong>${done}/${total}</strong>
                </div>

                ${progressBar(percent, skill.color)}
            </div>
        `;

    }).join("");
}


/* ==========================================
   7. HERO ILLUSTRATION
========================================== */

function heroArt() {

    return `
        <div class="hero-art" aria-hidden="true">
            <svg viewBox="0 0 300 260">

                <circle
                    cx="150" cy="130" r="110"
                    fill="#ffffff" stroke="none" opacity=".06"
                />

                <circle
                    cx="150" cy="130" r="85"
                    stroke="#c4b5ff" stroke-dasharray="5 8"
                />

                <circle
                    cx="150" cy="130" r="65"
                    stroke="#b4a5f5" opacity=".4"
                />

                <g stroke="#c9bfff" stroke-width="1.5">
                    <path d="M150 130L55 50"/>
                    <path d="M150 130L245 50"/>
                    <path d="M150 130L260 150"/>
                    <path d="M150 130L205 225"/>
                    <path d="M150 130L65 220"/>
                    <path d="M150 130L35 140"/>
                </g>

                <g fill="#c9bfff" stroke="none">
                    <circle cx="55" cy="50" r="12"/>
                    <circle cx="245" cy="50" r="10"/>
                    <circle cx="260" cy="150" r="13"/>
                    <circle cx="205" cy="225" r="9"/>
                    <circle cx="65" cy="220" r="12"/>
                    <circle cx="35" cy="140" r="7"/>
                </g>

                <rect
                    x="113" y="93"
                    width="74" height="74"
                    rx="20"
                    fill="#ede8ff"
                    stroke="none"
                />

                <g stroke="#7660d7" stroke-width="3">

                    <circle cx="150" cy="130" r="11"/>

                    <path d="
                        M150 119V105
                        M150 141v14
                        M139 130h-14
                        M161 130h14
                        M142 122l-9-9
                        M158 122l9-9
                        M142 138l-9 9
                        M158 138l9 9
                    "/>

                </g>

            </svg>
        </div>
    `;
}


/* ==========================================
   8. STUDENT HOME
========================================== */

function renderHome() {

    const p = student();

    const percent = tasks.length
        ? Math.round(
            p.completed.length / tasks.length * 100
        )
        : 0;

    let description;

    if (!p.tests.pre) {
        description =
            "Алдымен бастапқы диагностиканы орында. Содан кейін теориялық бөлім мен AI Coach ашылады.";
    } else if (p.tests.transfer) {
        description =
            "Барлық зерттеу кезеңдері аяқталды. Жеке нәтижелеріңді қара.";
    } else if (p.tests.post) {
        description =
            "Енді меңгерген дағдыларыңды жаңа жағдайда өздігінен қолдан.";
    } else {
        description =
            "Теорияны меңгеріп, AI Coach көмегімен практикалық тапсырмаларды орында.";
    }

    return `

        ${heading(
            "YOUR INTELLIGENT LEARNING SPACE",
            "Есептеуіш ойлау әлеміне қош келдің!",
            description
        )}

        <section class="hero">

            <div class="hero-content">

                <span class="eyebrow">
                    AI POWERED LEARNING
                </span>

                <h2>
                    Дайын жауап емес,<br>
                    өз шешіміңді тап.
                </h2>

                <p>
                    Есептеуіш ойлаудың бес компонентін меңгер.
                    Интеллектуалды ассистенттің метакогнитивтік
                    сұрақтары арқылы талдау, жоспарлау,
                    тексеру және шешім қабылдау
                    қабілеттеріңді дамыт.
                </p>

                <div class="hero-buttons">

                    <button
                        class="btn white"
                        data-page="diagnostics"
                    >
                        Диагностикаға өту
                        ${icon("arrow")}
                    </button>

                    <button
                        class="btn ghost"
                        data-page="coach"
                        ${CTProfile.canOpen("coach") ? "" : "disabled"}
                    >
                        AI Coach-пен жұмыс
                    </button>

                </div>

            </div>

            ${heroArt()}

        </section>

        <div class="stats-grid">

            ${statCard("blocks", skills.length, "Ойлау компоненті")}

            ${statCard("layers", tasks.length, "Практикалық тапсырма")}

            ${statCard("clipboard", 3, "Диагностика кезеңі")}

            ${statCard("chart", percent + "%", "Практика прогресі")}

        </div>

        <div class="section-heading">
            <div>
                <h2>Есептеуіш ойлаудың бес компоненті</h2>
                <p>Оқу бағытын таңдап, дағдыларыңды дамыт.</p>
            </div>
        </div>

        <div class="skills-grid">
            ${skills.map(skillCard).join("")}
        </div>

        <div class="two-column">

            <section class="panel">
                <h2>Оқу прогресі</h2>

                <p class="muted">
                    Аяқталған практикалық тапсырмалар
                </p>

                ${progressBars()}
            </section>

            <section class="panel">

                <h2>Зерттеу кезеңдері</h2>

                ${stageKeys.map((key, i) => `

                    <div class="progress-item">

                        <h3>
                            ${i + 1}. ${escapeHTML(stages[key].title)}
                        </h3>

                        <p class="muted">
                            ${escapeHTML(stages[key].subtitle)}
                        </p>

                        <span class="chip ${p.tests[key] ? "green" : ""}">
                            ${p.tests[key]
                                ? "Тапсырылды"
                                : "Аяқталмаған"}
                        </span>

                    </div>

                `).join("")}

                <button
                    class="btn secondary"
                    data-page="diagnostics"
                >
                    Диагностикаға өту
                </button>

            </section>

        </div>
    `;
}


/* ==========================================
   9. VISUAL INTERACTIVE THEORY
========================================== */

function renderTheory() {

    if (!selectedLesson || !getSkill(selectedLesson)) {

        return `
            ${heading(
                "KNOWLEDGE BASE",
                "Теориялық бөлім",
                "Бес интерактивті сабақ: теория, сызба, мысал және өзіндік тексеру."
            )}

            <div class="skills-grid">
                ${skills.map(skillCard).join("")}
            </div>
        `;
    }

    const skill = getSkill(selectedLesson);

    const firstTask = tasks.find(
        task => task.skill === skill.id
    );

    const ink = "#273047";
    const accent = skill.color;
    const tint = skill.tint;


    function node(
        x, y, w, h,
        lines,
        bg = tint,
        border = accent
    ) {

        return `
            <g>

                <rect
                    x="${x}"
                    y="${y}"
                    width="${w}"
                    height="${h}"
                    rx="12"
                    fill="${bg}"
                    stroke="${border}"
                    stroke-width="1.5"
                />

                <text
                    x="${x + w / 2}"
                    y="${y + h / 2 - (lines.length - 1) * 10 + 5}"
                    text-anchor="middle"
                    fill="${ink}"
                    stroke="none"
                    font-size="15"
                    font-weight="600"
                >

                    ${lines.map((line, i) => `
                        <tspan
                            x="${x + w / 2}"
                            dy="${i ? 20 : 0}"
                        >${escapeHTML(line)}</tspan>
                    `).join("")}

                </text>

            </g>
        `;
    }


    function arrow(d) {
        return `
            <path
                d="${d}"
                fill="none"
                stroke="#8590aa"
                stroke-width="2"
                marker-end="url(#ctLessonArrow)"
            />
        `;
    }


    function label(x, y, text) {

        return `
            <text
                x="${x}"
                y="${y}"
                text-anchor="middle"
                fill="${ink}"
                stroke="none"
                font-size="13"
            >${escapeHTML(text)}</text>
        `;
    }


    /* FIVE THEORY LESSONS */

    const lessons = {

        decomposition: {

            caption:
                "Бір веб-парақша үш байланысты қызметке бөлінеді. Өтінім қабылдау нәтижесі қатысушылар тізіміне беріледі.",

            height: 225,

            diagram: `

                ${arrow("M360 70 V100 H130 V135")}
                ${arrow("M360 70 V135")}
                ${arrow("M360 100 H590 V135")}

                ${node(
                    235, 12, 250, 58,
                    ["Мектеп мерекесінің", "веб-парақшасы"]
                )}

                ${node(
                    30, 135, 200, 58,
                    ["Мереке", "бағдарламасы"],
                    "#fff"
                )}

                ${node(
                    260, 135, 200, 58,
                    ["Өтінім", "қабылдау"],
                    "#fff"
                )}

                ${node(
                    490, 135, 200, 58,
                    ["Қатысушылар", "тізімі"],
                    "#fff"
                )}

                ${arrow("M460 165 H490")}

                ${label(475, 218, "Деректер байланысы")}

            `,

            terms: [
                [
                    "Модуль",
                    "Жүйенің жеке қызмет атқаратын бөлігі."
                ],
                [
                    "Кіші міндет",
                    "Үлкен есептің жеке шешілетін бөлігі."
                ],
                [
                    "Байланыс",
                    "Бір міндеттің нәтижесінің басқа міндетте қолданылуы."
                ]
            ],

            question:
                "Онлайн көрме сайтын кіші міндеттерге бөлудің қай нұсқасы тиімді?",

            choices: [
                [
                    "Барлық жұмысты бір үлкен міндетке біріктіру.",
                    false,
                    "Бұл күрделі жұмысты басқаруды жеңілдетпейді."
                ],
                [
                    "Суреттерді жүктеу, көрсету және іздеу қызметтерін бөлу.",
                    true,
                    "Әр қызметтің нақты мақсаты бар және олар бір жүйеге бірігеді."
                ],
                [
                    "Бір міндетті үш рет қайталап жазу.",
                    false,
                    "Қайталанған міндеттер жаңа функционал қоспайды."
                ]
            ]
        },


        pattern: {

            caption:
                "Файл атауының басы мен кеңейтімі тұрақты. Нөмірі өзгеріп отырады. Соңғы файл — осы ереже жалғасқандағы болжам.",

            height: 160,

            diagram: `

                ${["001", "002", "003", "004"].map(
                    (n, i) => node(
                        12 + i * 180,
                        45,
                        156,
                        65,
                        [
                            "photo_" + n + ".png",
                            i === 3 ? "Болжам" : "Берілген"
                        ],
                        i === 3 ? tint : "#fff"
                    )
                ).join("")}

                ${[168, 348, 528].map(x =>
                    arrow("M" + x + " 78 H" + (x + 24))
                ).join("")}

                ${label(
                    360, 144,
                    "Тұрақты бөлік: photo_ және .png • Өзгеретін бөлік: нөмір"
                )}

            `,

            terms: [
                [
                    "Заңдылық",
                    "Деректер арасындағы ортақ байланыс."
                ],
                [
                    "Период",
                    "Қайталанатын бөліктің ұзындығы."
                ],
                [
                    "Болжам",
                    "Байқалған ережеге сүйенген ықтимал нәтиже."
                ]
            ],

            question:
                "A, B, B, A, B, B тізбегінің қайталану ережесі сақталса, келесі белгі қандай?",

            choices: [
                [
                    "B",
                    false,
                    "Толық қайталанатын топты анықтап көр."
                ],
                [
                    "A",
                    true,
                    "A, B, B тобы екі рет қайталанған. Келесі топ A-дан басталады."
                ],
                [
                    "C",
                    false,
                    "Берілген деректерде C белгісі жоқ."
                ]
            ]
        },


        abstraction: {

            caption:
                "Температура виджетінің мақсатына сай үш дерек сақталады. Құрылғының сыртқы түрі бұл есепте қажет емес.",

            height: 225,

            diagram: `

                ${node(
                    15, 75, 185, 76,
                    ["Барлық деректер", "5 мәлімет"],
                    "#fff"
                )}

                ${arrow("M200 113 H265")}

                ${node(
                    265, 75, 190, 76,
                    ["Мақсатқа сай", "ақпаратты таңдау"]
                )}

                ${arrow("M455 113 H480 V55 H505")}
                ${arrow("M455 113 H480 V170 H505")}

                ${node(
                    505, 12, 200, 86,
                    [
                        "Қажетті деректер",
                        "Қала, температура,",
                        "өлшеу уақыты"
                    ],
                    "#e6f6f0",
                    "#259b82"
                )}

                ${node(
                    505, 132, 200, 76,
                    [
                        "Артық деректер",
                        "Датчиктің түсі,",
                        "қаптамасы"
                    ],
                    "#f1f3f7",
                    "#9aa4b6"
                )}

            `,

            terms: [
                [
                    "Модель",
                    "Нақты объектінің мақсатқа сай ықшам сипаттамасы."
                ],
                [
                    "Маңызды дерек",
                    "Есептің нәтижесіне әсер ететін мәлімет."
                ],
                [
                    "Абстракция",
                    "Мақсат үшін қажет белгілерді ғана сақтау."
                ]
            ],

            question:
                "Фильмнің ұзақтығын көрсететін қосымшаға қай дерек міндетті?",

            choices: [
                [
                    "Постердің түсі",
                    false,
                    "Түс фильмнің ұзақтығын көрсетпейді."
                ],
                [
                    "Кинотеатр қабырғасының түсі",
                    false,
                    "Бұл мәлімет есептің мақсатына қатысы жоқ."
                ],
                [
                    "Фильмнің ұзақтығы (минут)",
                    true,
                    "Бұл пайдаланушыға көрсетілуі тиіс негізгі дерек."
                ]
            ]
        },


        algorithm: {

            caption:
                "Құжатты сақтау алгоритмі: деректі тексеру нәтижесіне қарай сақтау немесе ескерту шығару әрекеті таңдалады.",

            height: 365,

            diagram: `

                ${arrow("M360 48 V70")}
                ${arrow("M360 122 V145")}
                ${arrow("M235 187 H150 V245")}
                ${arrow("M485 187 H570 V245")}
                ${arrow("M150 295 V320 H295")}
                ${arrow("M570 295 V320 H425")}

                ${node(
                    295, 8, 130, 40,
                    ["Басы"]
                )}

                ${node(
                    230, 70, 260, 52,
                    ["Файл атауы мен", "буманы таңдау"],
                    "#fff"
                )}

                <polygon
                    points="360,145 485,187 360,229 235,187"
                    fill="${tint}"
                    stroke="${accent}"
                    stroke-width="1.5"
                />

                ${label(360, 183, "Деректер")}
                ${label(360, 200, "жарамды ма?")}

                ${label(182, 178, "Иә")}
                ${label(537, 178, "Жоқ")}

                ${node(
                    45, 245, 210, 50,
                    ["Құжатты сақтау"],
                    "#e6f6f0",
                    "#259b82"
                )}

                ${node(
                    465, 245, 210, 50,
                    ["Ескерту шығару"],
                    "#fcecf1",
                    "#c26c81"
                )}

                ${node(
                    295, 300, 130, 40,
                    ["Соңы"]
                )}

            `,

            terms: [
                [
                    "Тізбектей орындау",
                    "Әрекеттердің белгілі ретпен орындалуы."
                ],
                [
                    "Тармақталу",
                    "Шартқа қарай әрекет таңдау."
                ],
                [
                    "Қайталау",
                    "Белгілі әрекетті бірнеше рет орындау."
                ]
            ],

            question:
                "Құжат атауы бос болса, сызба бойынша қай әрекет орындалады?",

            choices: [
                [
                    "Құжатты бірден сақтау",
                    false,
                    "Алдымен деректің жарамдылығы тексеріледі."
                ],
                [
                    "Ескерту шығару",
                    true,
                    "Атау бос болғандықтан жарамдылық шарты орындалмайды."
                ],
                [
                    "Тексеру қадамын өткізіп жіберу",
                    false,
                    "Тексеру қадамы алгоритмнің қажетті бөлігі."
                ]
            ]
        },


        debugging: {

            caption:
                "Тік төртбұрыштың ауданын есептеу мысалы: нақты және күтілетін нәтижелер салыстырылады, қате амал түзетіледі, нәтиже қайта тексеріледі.",

            height: 190,

            diagram: `

                ${node(
                    20, 35, 205, 100,
                    ["Күтілетін нәтиже", "6 × 4 = 24"],
                    "#e6f6f0",
                    "#259b82"
                )}

                ${arrow("M225 85 H258")}

                ${node(
                    258, 35, 205, 100,
                    ["Қате нәтиже", "6 + 4 = 10"],
                    "#fcecf1",
                    "#c26c81"
                )}

                ${arrow("M463 85 H496")}

                ${node(
                    496, 35, 204, 100,
                    ["Түзетілген нәтиже", "6 × 4 = 24"],
                    "#e6f6f0",
                    "#259b82"
                )}

                ${label(
                    360, 165,
                    "Салыстыру → Себебін табу → Түзету → Қайта тексеру"
                )}

            `,

            terms: [
                [
                    "Синтаксистік қате",
                    "Тілдің жазылу ережесінің бұзылуы."
                ],
                [
                    "Логикалық қате",
                    "Программа орындалады, бірақ нәтиже қате."
                ],
                [
                    "Тестілеу",
                    "Күтілетін және нақты нәтижені салыстыру."
                ]
            ],

            question:
                "Программа орындалды, бірақ дұрыс емес нәтиже шығарды. Бұл қандай қате болуы мүмкін?",

            choices: [
                [
                    "Синтаксистік қате",
                    false,
                    "Синтаксистік қате көбіне программаның орындалуына кедергі жасайды."
                ],
                [
                    "Логикалық қате",
                    true,
                    "Программа орындалса да, алгоритм немесе есептеу тәсілі қате болуы мүмкін."
                ],
                [
                    "Қате жоқ",
                    false,
                    "Программаның орындалуы оның нәтижесінің дұрыс екенін білдірмейді."
                ]
            ]
        }
    };


    const lesson = lessons[skill.id];

    if (!lesson) {
        return `
            <section class="panel">
                Сабақ табылмады.
            </section>
        `;
    }


    return `

        <style>

            .ct-visual-lesson {
                --lesson-accent: ${accent};
                --lesson-tint: ${tint};
            }

            .ct-visual-lesson .ct-banner {
                background: var(--lesson-tint);
                border-radius: 16px;
                padding: 22px;
                margin-bottom: 24px;
                display: flex;
                gap: 16px;
                align-items: center;
            }

            .ct-visual-lesson .ct-banner .skill-icon {
                flex-shrink: 0;
            }

            .ct-visual-lesson h3 {
                margin-top: 28px;
            }

            .ct-visual-lesson .ct-diagram {
                background: #f8f9fd;
                border: 1px solid #e5e8f1;
                border-radius: 16px;
                padding: 16px;
                margin: 14px 0;
                overflow-x: auto;
            }

            .ct-visual-lesson .ct-diagram svg {
                display: block;
                width: 100%;
                min-width: 530px;
                height: auto;
                font-family: inherit;
                fill: none;
                stroke: none;
            }

            .ct-visual-lesson .ct-steps-list {
                display: grid;
                gap: 10px;
                margin: 14px 0;
                padding: 0;
                list-style: none;
            }

            .ct-visual-lesson .ct-steps-list li {
                display: flex;
                align-items: flex-start;
                gap: 12px;
                background: #f7f8fc;
                border-radius: 10px;
                padding: 13px;
            }

            .ct-visual-lesson .ct-num {
                display: grid;
                place-items: center;
                background: var(--lesson-tint);
                color: var(--lesson-accent);
                width: 32px;
                height: 32px;
                flex: 0 0 32px;
                border-radius: 9px;
                font-weight: 700;
            }

            .ct-visual-lesson .ct-terms {
                display: grid;
                grid-template-columns:
                    repeat(auto-fit, minmax(160px, 1fr));
                gap: 12px;
                margin: 14px 0;
            }

            .ct-visual-lesson .ct-term {
                background: var(--lesson-tint);
                padding: 15px;
                border-radius: 12px;
                color: #273047;
            }

            .ct-visual-lesson .ct-term strong {
                display: block;
                margin-bottom: 8px;
            }

            .ct-visual-lesson .ct-quiz {
                border: 1px solid #e5e8f1;
                border-radius: 14px;
                padding: 18px;
                margin: 14px 0;
            }

            .ct-visual-lesson .ct-option {
                display: grid;
                grid-template-columns: 20px 1fr;
                gap: 8px;
                align-items: start;
                border: 1px solid #e2e5ef;
                border-radius: 10px;
                padding: 12px;
                margin-top: 10px;
                cursor: pointer;
            }

            .ct-visual-lesson .ct-option:hover {
                background: #f8f9fd;
            }

            .ct-visual-lesson .ct-option input {
                width: 16px;
                height: 16px;
                margin: 3px 0 0;
                accent-color: var(--lesson-accent);
            }

            .ct-visual-lesson .ct-feedback {
                display: none;
                grid-column: 2;
                padding: 9px;
                border-radius: 7px;
                font-size: 14px;
            }

            .ct-visual-lesson .ct-option input:checked ~ .ct-feedback {
                display: block;
            }

            .ct-visual-lesson .ct-good {
                background: #e6f6f0;
                color: #166b56;
            }

            .ct-visual-lesson .ct-retry {
                background: #fff4df;
                color: #805818;
            }

            .ct-visual-lesson .ct-example {
                background: #f7f8fc;
                border-radius: 12px;
                padding: 16px;
                line-height: 1.8;
            }

            .ct-visual-lesson ~ .ct-journey {
                display: none;
            }

        </style>


        ${heading(
            "COMPUTATIONAL THINKING",
            escapeHTML(skill.title),
            escapeHTML(skill.english)
        )}


        <section class="panel lesson-content ct-visual-lesson">

            <div class="ct-banner">

                <div
                    class="skill-icon"
                    style="--accent:${accent};--tint:${tint}"
                >
                    ${icon(skill.icon)}
                </div>

                <div>
                    <h2>Сабақтың мақсаты</h2>
                    <p>${escapeHTML(skill.purpose)}</p>
                </div>

            </div>


            <h2>Теориялық түсінік</h2>

            <p style="line-height:1.85">
                ${escapeHTML(skill.theory)}
            </p>


            <h3>Көрнекі сызба</h3>

            <figure class="ct-diagram" style="margin-inline:0">

                <svg
                    viewBox="0 0 720 ${lesson.height}"
                    role="img"
                    aria-label="${escapeHTML(lesson.caption)}"
                >

                    <defs>

                        <marker
                            id="ctLessonArrow"
                            markerWidth="7"
                            markerHeight="7"
                            refX="6"
                            refY="3.5"
                            orient="auto"
                        >
                            <path
                                d="M0 0 L7 3.5 L0 7 Z"
                                fill="#8590aa"
                                stroke="none"
                            />
                        </marker>

                    </defs>

                    ${lesson.diagram}

                </svg>

                <figcaption
                    class="muted"
                    style="margin-top:12px;line-height:1.6"
                >
                    ${escapeHTML(lesson.caption)}
                </figcaption>

            </figure>


            <h3>Негізгі терминдер</h3>

            <div class="ct-terms">

                ${lesson.terms.map(([term, meaning]) => `
                    <div class="ct-term">
                        <strong>${escapeHTML(term)}</strong>
                        ${escapeHTML(meaning)}
                    </div>
                `).join("")}

            </div>


            <h3>Қолдану кезеңдері</h3>

            <ol class="ct-steps-list">

                ${skill.steps.map((step, i) => `
                    <li>
                        <span class="ct-num">${i + 1}</span>
                        <span>${escapeHTML(step)}</span>
                    </li>
                `).join("")}

            </ol>


            <h3>Практикалық мысал</h3>

            <div class="ct-example">
                ${escapeHTML(skill.example)}
            </div>


            <h3>Өзіңді тексер</h3>

            <div
                class="ct-quiz"
                role="group"
                aria-label="Өзіндік тексеру"
            >

                <p>
                    <strong>${escapeHTML(lesson.question)}</strong>
                </p>

                <p class="muted">
                    Бір жауапты таңда. Түсіндірме бірден шығады.
                </p>

                ${lesson.choices.map(
                    ([answer, correct, explanation], i) => `

                        <label class="ct-option">

                            <input
                                type="radio"
                                name="ctTheoryQuiz"
                                value="${i}"
                            >

                            <span>${escapeHTML(answer)}</span>

                            <span class="ct-feedback ${correct ? "ct-good" : "ct-retry"}">

                                ${correct
                                    ? "Дұрыс! "
                                    : "Қайта ойланып көр. "}

                                ${escapeHTML(explanation)}

                            </span>

                        </label>

                    `
                ).join("")}

                <p class="muted" style="margin-top:12px;font-size:13px">
                    Бұл оқу жаттығуы.
                    Диагностикалық балға әсер етпейді.
                </p>

            </div>


            <h3>Өзіндік рефлексия</h3>

            <div class="notice">
                ${escapeHTML(skill.reflection)}
            </div>


            <div class="toolbar">

                ${firstTask ? `
                    <button
                        type="button"
                        class="btn primary"
                        data-task="${firstTask.id}"
                        ${CTProfile.canOpen("coach") ? "" : "disabled"}
                    >
                        Практикалық тапсырмаға өту
                    </button>
                ` : ""}

                <button
                    type="button"
                    class="btn outline"
                    data-page="theory"
                >
                    Барлық сабақтар
                </button>

            </div>

        </section>
    `;
}


/* ==========================================
   10. UPDATED PRACTICAL TASK BANK
========================================== */

const taskLevels = [
    "Бастапқы",
    "Орташа",
    "Күрделі"
];


function taskLevelChip(task) {

    const index = taskLevels.indexOf(task.level);

    return `
        <span class="chip task-level level-${index}">
            ${escapeHTML(task.level)}
        </span>
    `;
}


/* ==========================================
   TASK VISUAL MATERIALS
========================================== */

function taskVisual(v) {

    if (!v) return "";

    const esc = escapeHTML;

    const facts = items => `
        <dl class="task-facts">

            ${items.map(([label, value]) => `
                <div>
                    <dt>${esc(label)}</dt>
                    <dd>${esc(value)}</dd>
                </div>
            `).join("")}

        </dl>
    `;

    let content = "";


    switch (v.type) {

        /* Numerical information */

        case "facts":

            content = facts(v.items);

            break;


        /* Number and command sequences */

        case "sequence":

            content = `

                <ol
                    class="task-sequence"
                    aria-label="${esc(v.caption)}"
                >

                    ${v.values.map(value => `

                        <li${value === "?"
                            ? ' class="task-unknown"'
                            : ""
                        }>
                            ${esc(value)}
                        </li>

                    `).join("")}

                </ol>
            `;

            break;


        /* Tables */

        case "table":

            content = `

                <div
                    class="task-table-scroll"
                    tabindex="0"
                    role="region"
                    aria-label="${esc(v.caption)}"
                >

                    <table class="task-data-table">

                        <thead>
                            <tr>
                                ${v.headers.map(h => `
                                    <th scope="col">
                                        ${esc(h)}
                                    </th>
                                `).join("")}
                            </tr>
                        </thead>

                        <tbody>

                            ${v.rows.map(row => `

                                <tr>

                                    ${row.map(value => `

                                        <td${value === "?"
                                            ? ' class="task-unknown"'
                                            : ""
                                        }>
                                            ${esc(value)}
                                        </td>

                                    `).join("")}

                                </tr>

                            `).join("")}

                        </tbody>

                    </table>

                </div>

            `;

            break;


        /* Route diagram */

        case "route":

            content = `

                <div
                    class="task-route"
                    aria-label="${esc(
                        v.stops.map((s, i) =>
                            i < v.distances.length
                                ? s + " — " + v.distances[i] + " — "
                                : s
                        ).join("")
                    )}"
                >

                    ${v.stops.map((stop, i) => `

                        <span class="task-stop">
                            ${esc(stop)}
                        </span>

                        ${i < v.distances.length ? `

                            <span class="task-distance">

                                <span>
                                    ${esc(v.distances[i])}
                                </span>

                                <i aria-hidden="true"></i>

                            </span>

                        ` : ""}

                    `).join("")}

                </div>

                ${facts(v.items)}

            `;

            break;


        /* Python code */

        case "code":

            content = `
                <pre class="task-code" tabindex="0"><code>${esc(v.text)}</code></pre>
            `;

            break;


        default:

            return "";
    }


    return `
        <div class="task-visual">

            <div class="task-visual-label">
                ${esc(v.caption)}
            </div>

            ${content}

        </div>
    `;
}


/* ==========================================
   STRUCTURED TASK DESCRIPTION
========================================== */

function taskBrief(task) {

    const b = task.brief;


    // Compatibility with the old curriculum.

    if (
        !b ||
        !Array.isArray(b.instructions)
    ) {

        return `
            <div class="task-description">
                ${escapeHTML(task.description)}
            </div>
        `;
    }


    return `

        <div class="task-brief">


            <div class="task-brief-section">

                <strong>Шарты</strong>

                <p>
                    ${escapeHTML(b.condition)}
                </p>

            </div>


            ${taskVisual(b.visual)}


            <div class="task-brief-section">

                <strong>Орында</strong>

                <ol>

                    ${b.instructions.map(step => `
                        <li>${escapeHTML(step)}</li>
                    `).join("")}

                </ol>

            </div>


            <div class="task-answer-format">

                <strong>Жауап форматы</strong>

                <p>
                    ${escapeHTML(b.response)}
                </p>

            </div>


            ${b.check ? `

                <div class="task-brief-section task-check">

                    <strong>Тексер</strong>

                    <p>
                        ${escapeHTML(b.check)}
                    </p>

                </div>

            ` : ""}


        </div>
    `;
}


/* ==========================================
   TASK CARDS
========================================== */

function taskCards(list) {

    if (!list.length) {

        return `
            <div class="panel empty-state">
                Тапсырма табылмады.
            </div>
        `;
    }


    const teacher =
        CTProfile.role() === "teacher";


    return list.map(task => {

        const skill = getSkill(task.skill);

        const done =
            !teacher &&
            student().completed.includes(task.id);


        return `

            <article class="task-card task-compact-card">


                <div class="task-card-meta">

                    <div
                        class="skill-icon"
                        style="
                            --accent:${skill.color};
                            --tint:${skill.tint};
                        "
                    >
                        ${icon(skill.icon)}
                    </div>


                    ${taskLevelChip(task)}


                    ${done
                        ? '<span class="chip green">Аяқталды</span>'
                        : ""
                    }

                </div>


                <div class="task-card-heading">

                    <h3>
                        ${String(task.id).padStart(2, "0")}.
                        ${escapeHTML(task.title)}
                    </h3>

                    <span class="english">
                        ${escapeHTML(skill.title)}
                    </span>

                </div>


                ${taskBrief(task)}


                ${teacher ? `

                    <details class="task-teacher-hints">

                        <summary>
                            Бағыттаушы сұрақтар
                        </summary>

                        <ol>

                            ${task.hints.map(hint => `
                                <li>${escapeHTML(hint)}</li>
                            `).join("")}

                        </ol>

                    </details>

                ` : `

                    <button
                        type="button"
                        class="btn secondary"
                        data-task="${task.id}"
                        ${CTProfile.canOpen("coach") ? "" : "disabled"}
                    >
                        ${done
                            ? "Қайта қарау"
                            : "Тапсырманы бастау"
                        }
                    </button>

                `}


            </article>
        `;

    }).join("");
}


/* ==========================================
   TASK BANK PAGE
========================================== */

function renderTasks() {

    return `

        ${heading(
            "PRACTICE LAB",
            "Тапсырмалар банкі",
            "5 дағды · 15 тапсырма · 3 деңгей"
        )}


        <div class="toolbar task-bank-toolbar">


            <input
                type="search"
                id="taskSearch"
                aria-label="Тапсырманы іздеу"
                placeholder="Тапсырманы іздеу..."
            >


            <select
                id="skillFilter"
                aria-label="Ойлау компоненті"
            >

                <option value="all">
                    Барлық компоненттер
                </option>

                ${skills.map(skill => `

                    <option value="${escapeHTML(skill.id)}">
                        ${escapeHTML(skill.title)}
                    </option>

                `).join("")}

            </select>


            <select
                id="taskLevelFilter"
                aria-label="Қиындық деңгейі"
            >

                <option value="all">
                    Барлық деңгейлер
                </option>

                ${taskLevels.map(level => `

                    <option value="${escapeHTML(level)}">
                        ${escapeHTML(level)}
                    </option>

                `).join("")}

            </select>


            <span
                class="task-count"
                id="taskCount"
                role="status"
            >
                ${tasks.length} / ${tasks.length}
            </span>


        </div>


        <div
            class="skills-grid task-bank-grid"
            id="taskGrid"
        >

            ${taskCards(tasks)}

        </div>
    `;
}


/* ==========================================
   SEARCH AND DIFFICULTY FILTER
========================================== */

function filterTasks() {

    const grid =
        document.getElementById("taskGrid");

    if (!grid) return;


    const query = (
        document.getElementById("taskSearch")
            ?.value || ""
    ).trim().toLowerCase();


    const selected =
        document.getElementById("skillFilter")
            ?.value || "all";


    const level =
        document.getElementById("taskLevelFilter")
            ?.value || "all";


    const filtered = tasks.filter(task => {

        const text = [

            task.title,
            task.description,
            task.level,
            getSkill(task.skill)?.title || ""

        ].join(" ").toLowerCase();


        return (

            text.includes(query)

            &&

            (
                selected === "all" ||
                task.skill === selected
            )

            &&

            (
                level === "all" ||
                task.level === level
            )

        );

    });


    grid.innerHTML = taskCards(filtered);


    const count =
        document.getElementById("taskCount");

    if (count) {
        count.textContent =
            `${filtered.length} / ${tasks.length}`;
    }
}


/* ==========================================
   11. RESPONSIVE AI COACH
========================================== */

const levelNames = {
    1: "Бастапқы бағыттау",
    2: "Нақтылау және талдау",
    3: "Рефлексия және тексеру"
};

const levelColors = {
    1: "#259b82",
    2: "#b88936",
    3: "#6350c9"
};


function getChat(task) {

    return student().logs[task.id] || [
        {
            role: "assistant",
            text: task.hints[0],
            level: 1,
            source: "initial"
        }
    ];
}


/* ==========================================
   CHAT MESSAGE
========================================== */

function renderMessage(message) {

    const assistant =
        message.role === "assistant";

    let metadata = "";


    if (message.source === "ollama") {

        metadata = `
            <small style="
                display:block;
                color:#187b68;
                font-size:11px;
                margin-top:8px
            ">
                AI · ${escapeHTML(message.level)}-деңгей
            </small>
        `;

    } else if (message.source === "local") {

        metadata = `
            <small
                class="muted"
                style="display:block;font-size:11px;margin-top:8px"
            >
                Жедел бағыттау · AI бағасы емес
            </small>
        `;

    } else if (message.source === "fallback") {

        metadata = `
            <small style="
                display:block;
                color:#a93648;
                font-size:11px;
                margin-top:8px
            ">
                Резервтік режим · AI емес
            </small>
        `;

    } else if (message.source === "initial") {

        metadata = `
            <small
                class="muted"
                style="font-size:11px"
            >
                Бастапқы бағыттаушы сұрақ
            </small>
        `;
    }


    return `

        <div class="message ${assistant ? "assistant" : "user"}">

            ${assistant ? `
                <div class="bot-avatar">
                    ${icon("sparkles")}
                </div>
            ` : ""}


            <div
                class="bubble"
                style="
                    white-space:normal;
                    min-height:0;
                    padding:14px 17px;
                    text-align:left;
                    overflow-wrap:anywhere
                "
            >

                <div style="white-space:pre-wrap">${escapeHTML(message.text)}</div>

                ${metadata}

            </div>

        </div>
    `;
}


/* ==========================================
   AI COACH INTERFACE
========================================== */

function renderCoach() {

    const task =
        tasks.find(t => t.id === selectedTask) ||
        tasks[0];

    if (!task) {
        return `
            <section class="panel">
                Тапсырма жүктелмеді.
            </section>
        `;
    }


    const skill = getSkill(task.skill);

    const log = getChat(task);

    const attempts = log.filter(
        message => message.role === "user"
    ).length;

    const lastAssistant = log.filter(
        message => message.role === "assistant"
    ).at(-1);

    const lastLevel =
        lastAssistant?.level || 1;


    const completionReady =

        lastAssistant?.completion_ready === true

        &&

        lastAssistant?.source === "ollama"

        &&

        lastAssistant?.policy === "ct-adaptive-2";


    const done =
        student().completed.includes(task.id);


    const aiTurns = log.filter(
        message => message.source === "ollama"
    ).length;


    const pending = coachPending !== null;


    return `

        ${heading(
            "INTELLIGENT SCAFFOLDING",
            "AI Computational Thinking Coach",
            "Өз шешіміңді құрастыр, негізде және тексер."
        )}


        <section class="panel">

            <span class="chip">
                ${escapeHTML(skill.title)}
            </span>

            ${taskLevelChip(task)}

            <h2 class="coach-task-title">
                ${escapeHTML(task.title)}
            </h2>

            ${taskBrief(task)}

        </section>


        <div class="coach-layout">


            <section class="chat-panel">


                <div class="chat-header">

                    <div class="bot-avatar">
                        ${icon("sparkles")}
                    </div>


                    <div style="flex:1">

                        <h3>CT Coach Assistant</h3>

                        <small style="
                            display:flex;
                            align-items:center;
                            gap:7px;
                            color:${modelStatus.ready
                                ? "#187b68"
                                : "#a93648"}
                        ">

                            <span style="
                                display:inline-block;
                                width:8px;
                                height:8px;
                                border-radius:50%;
                                background:${modelStatus.ready
                                    ? "#21966b"
                                    : "#a93648"}
                            "></span>


                            ${modelStatus.ready

                                ? "AI белсенді · " +
                                    escapeHTML(modelStatus.model)

                                : "AI қосылмаған"}

                        </small>

                    </div>


                    <button
                        class="btn outline"
                        id="refreshAI"
                        type="button"
                        ${pending ? "disabled" : ""}
                    >
                        Тексеру
                    </button>

                </div>


                ${!modelStatus.ready ? `

                    <div class="notice" style="margin:12px">

                        Қазір нақты AI талдауы қолжетімсіз.
                        Ollama бағдарламасын және
                        ${escapeHTML(modelStatus.model)}
                        моделін тексер.

                        Резервтік жауаптар AI бағасы ретінде
                        есептелмейді.

                    </div>

                ` : ""}


                <div class="messages" id="messages">


                    ${log.map(renderMessage).join("")}


                    ${pending && coachPending.task === task.id ? `


                        <div class="message user">

                            <div
                                class="bubble"
                                style="white-space:pre-wrap;min-height:0"
                            >${escapeHTML(coachPending.answer)}</div>

                        </div>


                        <div class="message assistant">

                            <div class="bot-avatar">
                                ${icon("sparkles")}
                            </div>


                            <div
                                class="bubble"
                                style="min-height:0;padding:14px 17px"
                            >

                                <style>

                                    .ct-thinking {
                                        display:flex;
                                        gap:6px;
                                        align-items:center;
                                        margin-bottom:8px
                                    }

                                    .ct-thinking span {
                                        width:7px;
                                        height:7px;
                                        border-radius:50%;
                                        background:#7461d9;
                                        animation:ctPulse 1.2s infinite
                                    }

                                    .ct-thinking span:nth-child(2) {
                                        animation-delay:.2s
                                    }

                                    .ct-thinking span:nth-child(3) {
                                        animation-delay:.4s
                                    }

                                    @keyframes ctPulse {

                                        0%, 80%, 100% {
                                            opacity:.3;
                                            transform:translateY(0)
                                        }

                                        40% {
                                            opacity:1;
                                            transform:translateY(-4px)
                                        }

                                    }

                                </style>


                                <div class="ct-thinking">
                                    <span></span>
                                    <span></span>
                                    <span></span>
                                </div>


                                Жауабың талданып жатыр.


                                <p
                                    class="muted"
                                    style="font-size:12px"
                                >
                                    Осы уақытта басқа оқу
                                    бөлімдерін қарай аласың.
                                </p>

                            </div>

                        </div>


                    ` : ""}


                </div>


                <form
                    class="chat-form"
                    id="coachForm"
                >

                    <label for="coachAnswer">
                        Шешу жолыңды түсіндір
                    </label>


                    <textarea
                        id="coachAnswer"
                        maxlength="3000"
                        placeholder="Өз ойыңды жаз..."
                        ${done || pending ? "disabled" : "required"}
                    ></textarea>


                    <div class="chat-actions">


                        <small class="muted">

                            AI дайын жауап бермейді.
                            Ол өз шешіміңді табуға бағыттайды.

                        </small>


                        <button
                            class="btn primary"
                            type="submit"
                            ${done || pending ? "disabled" : ""}
                        >

                            ${pending
                                ? "AI талдап жатыр..."
                                : "Жіберу"}

                            ${pending ? "" : icon("arrow")}

                        </button>


                    </div>

                </form>


            </section>


            <aside class="coach-side">


                <section class="panel">

                    <h3>Тапсырманы таңдау</h3>

                    <select
                        id="coachTask"
                        aria-label="Тапсырма"
                        ${pending ? "disabled" : ""}
                    >

                        ${tasks.map(item => `

                            <option
                                value="${item.id}"
                                ${item.id === task.id ? "selected" : ""}
                            >
                                ${item.id}. ${escapeHTML(item.title)}
                            </option>

                        `).join("")}

                    </select>

                    ${taskLevelChip(task)}

                </section>


                <section class="panel">

                    <h3>Диалог көрсеткіштері</h3>


                    <div class="progress-item">

                        <div class="progress-label">
                            <span>Жауап саны</span>
                            <strong>${attempts}</strong>
                        </div>

                    </div>


                    <div class="progress-item">

                        <div class="progress-label">
                            <span>Нақты AI талдауы</span>
                            <strong>${aiTurns}</strong>
                        </div>

                    </div>


                    <div class="progress-item">

                        <div class="progress-label">
                            <span>Сұрақ деңгейі</span>
                            <strong>${lastLevel}/3</strong>
                        </div>

                        ${progressBar(
                            lastLevel / 3 * 100,
                            levelColors[lastLevel]
                        )}

                        <p style="
                            margin-top:10px;
                            color:${levelColors[lastLevel]};
                            font-weight:600;
                            font-size:13px
                        ">
                            ${levelNames[lastLevel] || ""}
                        </p>

                    </div>


                    <p class="muted">
                        Сұрақ деңгейі жауап санына емес,
                        жауаптың мазмұны мен ойлау
                        стратегиясына байланысты өзгереді.
                    </p>

                </section>


                <section class="panel">

                    <h3>AI Coach әдістемесі</h3>

                    <p class="muted">
                        Талдау, жоспарлау, негіздеу және тексеру.
                    </p>

                    <p class="muted" style="margin-top:10px">
                        Дайын шешім немесе программалық
                        код ұсынылмайды.
                    </p>

                </section>


                <section class="panel">

                    <h3>Өзіндік бағалау</h3>


                    ${done ? `

                        <div style="
                            background:#e8f6ef;
                            color:#187b68;
                            padding:12px;
                            border-radius:10px
                        ">
                            ✓ Тапсырма аяқталды.
                        </div>

                    ` : completionReady ? `

                        <div style="
                            background:#e8f6ef;
                            color:#187b68;
                            padding:12px;
                            border-radius:10px
                        ">
                            Шешімің негізделген және тексерілген
                            деп алдын ала бағаланды.
                            Тапсырманы аяқтай аласың.
                        </div>

                    ` : `

                        <p class="muted">
                            Кемінде екі мазмұнды және әртүрлі
                            жауап бер.
                            Шешіміңді негіздеп, тексеру
                            жолын түсіндір.
                        </p>

                    `}


                    <br>


                    <button
                        class="btn primary"
                        data-complete="${task.id}"
                        ${done || pending || !completionReady
                            ? "disabled"
                            : ""}
                    >
                        ${done
                            ? "Аяқталды"
                            : "Тапсырманы аяқтау"}
                    </button>


                    <p
                        class="muted"
                        style="font-size:12px;margin-top:12px"
                    >
                        AI талдауы қорытынды диагностикалық
                        балл болып есептелмейді.
                    </p>


                </section>


            </aside>


        </div>
    `;
}


/* ==========================================
   12. DIAGNOSTICS
========================================== */

function stageLocked(key) {

    const p = student();

    if (p.activeStage && p.activeStage !== key) {
        return true;
    }

    if (key === "post") {
        return (
            !p.tests.pre ||
            p.completed.length < tasks.length
        );
    }

    if (key === "transfer") {
        return !p.tests.post;
    }

    return false;
}


function renderDiagnostics() {

    const p = student();


    if (p.activeStage) {
        selectedStage = p.activeStage;
    }


    if (selectedStage) {

        const key = selectedStage;

        const stage = stages[key];


        if (!stage || p.tests[key] || stageLocked(key)) {

            selectedStage = null;

            return `
                <section class="panel">
                    Бұл диагностикалық кезең қазір қолжетімді емес.
                </section>
            `;
        }


        if (!stage.questions.length) {

            return `
                <section class="panel">

                    <h2>Сұрақтар жүктелмеді</h2>

                    <p>Диагностикалық сұрақтарды қайта жүктеп көр.</p>

                    <button
                        class="btn primary"
                        data-stage="${key}"
                    >
                        Қайта жүктеу
                    </button>

                </section>
            `;
        }


        return `

            ${heading(
                "INDEPENDENT ASSESSMENT",
                escapeHTML(stage.title),
                escapeHTML(stage.subtitle)
            )}


            <div class="notice">

                Бұл кезеңде AI Coach қолданылмайды.
                Барлық тапсырманы өздігінен орында.
                Әр жауапта өз шешу жолыңды түсіндір.
                Жауаптарыңды мұғалім бағалау рубрикасы
                арқылы бағалайды.

            </div>


            <form id="diagnosticForm">


                ${stage.questions.map((question, index) => `

                    <article class="question-card">

                        <span class="chip">
                            ${escapeHTML(skills[index].title)}
                        </span>

                        <h3>Тапсырма ${index + 1}</h3>

                        <div
                            class="task-description"
                            style="
                                white-space:pre-wrap;
                                text-align:left;
                                line-height:1.8;
                                padding:20px
                            "
                        >${escapeHTML(question)}</div>


                        <label for="answer${index}">
                            Шешу жолың және түсіндірмең
                        </label>


                        <textarea
                            id="answer${index}"
                            name="answer${index}"
                            maxlength="4000"
                            placeholder="Жауабыңды толық жаз..."
                            required
                        ></textarea>


                    </article>

                `).join("")}


                <button
                    class="btn primary"
                    type="submit"
                >
                    Диагностиканы тапсыру
                </button>


            </form>
        `;
    }


    return `

        ${heading(
            "ASSESSMENT CENTER",
            "Диагностикалық бағалау",
            "Есептеуіш ойлау дағдыларын зерттеудің үш негізгі кезеңі."
        )}


        <div class="stages-grid">


            ${stageKeys.map((key, index) => {

                const stage = stages[key];

                const test = p.tests[key];

                const locked = stageLocked(key);

                const total = testTotal(test);


                const status = test

                    ? total === null

                        ? "Бағалау күтілуде"

                        : total + "/15 балл"

                    : "5 тапсырма · 15 балл";


                const navigationAttribute = test

                    ? 'data-page="results"'

                    : 'data-stage="' + key + '"';


                return `

                    <article class="stage-card">

                        <div class="stat-icon">
                            ${icon("clipboard")}
                        </div>


                        <span class="english">
                            0${index + 1} / ЗЕРТТЕУ КЕЗЕҢІ
                        </span>


                        <h3>
                            ${escapeHTML(stage.title)}
                        </h3>


                        <span class="chip ${test ? "green" : ""}">
                            ${status}
                        </span>


                        <p>
                            ${escapeHTML(stage.description)}
                        </p>


                        ${locked && !test ? `

                            <p class="muted">

                                ${key === "post"

                                    ? "Алдымен Pre-test пен 15 практикалық тапсырманы аяқта."

                                    : "Алдыңғы диагностикалық кезеңді аяқта."}

                            </p>

                        ` : ""}


                        <button
                            class="btn ${test ? "secondary" : "primary"}"
                            ${navigationAttribute}
                            ${locked && !test ? "disabled" : ""}
                        >
                            ${test ? "Нәтижені қарау" : "Бастау"}
                        </button>


                    </article>
                `;

            }).join("")}


        </div>


        <section class="panel" style="margin-top:22px">

            <h2>Зерттеу траекториясы</h2>

            <div class="task-description">
                Pre-test → AI Coach → Post-test → Transfer task
            </div>

            <p>

                Transfer task кезінде оқушы бұрын кездеспеген
                тапсырмаларға AI көмегінсіз жауап береді.
                Бұл есептеуіш ойлау дағдыларының жаңа
                жағдайға тасымалдануын зерттеуге мүмкіндік береді.

            </p>

        </section>
    `;
}


/* ==========================================
   13. STUDENT RESULTS
========================================== */

function renderResults() {

    const p = student();

    const done = p.completed.length;

    const testCount =
        Object.keys(p.tests).length;


    const messages = Object.values(p.logs)
        .flat()
        .filter(message => message.role === "user")
        .length;


    const pre = testTotal(p.tests.pre);

    const post = testTotal(p.tests.post);


    const gain = pre !== null && post !== null

        ? (post - pre > 0 ? "+" : "") + (post - pre)

        : "—";


    return `

        ${heading(
            "PERSONAL ANALYTICS",
            "Менің нәтижелерім",
            "Оқу белсенділігіңді және диагностикалық көрсеткіштеріңді бақыла."
        )}


        <div class="stats-grid">

            ${statCard("check", done + "/15", "Аяқталған тапсырмалар")}

            ${statCard("clipboard", testCount + "/3", "Диагностика")}

            ${statCard("sparkles", messages, "Ассистентке берілген жауап")}

            ${statCard("chart", gain, "Балл өсімі")}

        </div>


        <div class="two-column">


            <section class="panel">

                <h2>Практикалық прогресс</h2>

                <p class="muted">
                    Аяқталған тапсырмалар саны
                </p>

                ${progressBars()}

            </section>


            <section class="panel">

                <h2>Диагностика нәтижелері</h2>


                ${stageKeys.map(key => {

                    const test = p.tests[key];

                    const score = testTotal(test);


                    const result = score !== null

                        ? score + "/15"

                        : test

                            ? "Бағалау күтілуде"

                            : "Тапсырылмаған";


                    return `

                        <div class="progress-item">

                            <div class="progress-label">

                                <span>
                                    ${escapeHTML(stages[key].title)}
                                </span>

                                <strong>${result}</strong>

                            </div>

                            ${score !== null

                                ? progressBar(score / 15 * 100)

                                : ""}

                        </div>
                    `;

                }).join("")}


                <p class="muted">

                    Балдар мұғалім бағалағаннан және
                    Transfer task тапсырылғаннан кейін көрсетіледі.

                </p>


            </section>


        </div>


        <section class="panel">

            <h2>Тапсырмалар тарихы</h2>

            <div class="table-wrap">

                <table>

                    <thead>
                        <tr>
                            <th>Тапсырма</th>
                            <th>Дағды</th>
                            <th>Жауап саны</th>
                            <th>Күйі</th>
                        </tr>
                    </thead>


                    <tbody>

                        ${tasks.map(task => `

                            <tr>

                                <td>
                                    ${escapeHTML(task.title)}
                                </td>

                                <td>
                                    ${escapeHTML(getSkill(task.skill).title)}
                                </td>

                                <td>

                                    ${(p.logs[task.id] || [])
                                        .filter(m => m.role === "user")
                                        .length}

                                </td>

                                <td>

                                    ${p.completed.includes(task.id)

                                        ? '<span class="chip green">Аяқталды</span>'

                                        : '<span class="muted">Аяқталмаған</span>'}

                                </td>

                            </tr>

                        `).join("")}

                    </tbody>

                </table>

            </div>

        </section>
    `;
}


/* ==========================================
   14. TEACHER STUDENT MANAGEMENT
========================================== */

function registrationPanel() {

    const codes = Object.keys(state.students);

    const classes = state.classes || [];


    return `

        <section class="panel">

            <h2>Оқушыларды тіркеу</h2>


            <p class="muted">

                Оқушы өздігінен тіркеле алады.
                Қажет болған жағдайда мұғалім де оқушыға
                жаңа зерттеу кодын және жеке құпиясөз жасай алады.

            </p>


            <br>


            <form id="createStudent" class="toolbar">


                <select
                    name="class_id"
                    aria-label="Сынып"
                    required
                >

                    <option value="">
                        Сыныпты таңдаңыз
                    </option>

                    ${classes.map(c => `
                        <option value="${Number(c.id)}">
                            ${escapeHTML(c.name)}
                        </option>
                    `).join("")}

                </select>


                <input
                    name="code"
                    placeholder="ST-001"
                    pattern="ST-[0-9]{3,6}"
                    maxlength="10"
                    aria-label="Оқушы коды"
                    required
                >


                <button
                    class="btn primary"
                    type="submit"
                    ${classes.length ? "" : "disabled"}
                >
                    Оқушы қосу
                </button>


            </form>


            ${newCredential ? `

                <div class="notice">

                    Оқушы:
                    <strong>${escapeHTML(newCredential.code)}</strong>

                    <br>

                    Құпиясөз:
                    <strong>${escapeHTML(newCredential.password)}</strong>

                    <br>

                    Құпиясөзді оқушыға жеке беріңіз.

                    <button
                        class="btn small outline"
                        id="hideCredential"
                    >
                        Жасыру
                    </button>

                </div>

            ` : ""}


            <h3 style="margin-top:16px">
                Құпиясөзді жаңарту
            </h3>


            <div class="toolbar">

                <select
                    id="resetCode"
                    aria-label="Оқушыны таңдаңыз"
                >

                    ${codes.map(code => `

                        <option value="${escapeHTML(code)}">
                            ${escapeHTML(code)}
                        </option>

                    `).join("")}

                </select>


                <button
                    class="btn outline"
                    id="resetPassword"
                    ${codes.length ? "" : "disabled"}
                >
                    Құпиясөзді жаңарту
                </button>


            </div>

        </section>
    `;
}


/* ==========================================
   15. STATISTICAL ANALYSIS
========================================== */

function researchPanel() {

    const a = analysisData;

    const fmt = value =>

        value === null || value === undefined

            ? "—"

            : Number(value).toFixed(2);


    return `

        ${registrationPanel()}


        <section class="panel">

            <h2>Статистикалық талдау</h2>


            ${a ? `

                <div class="stats-grid">

                    ${statCard(
                        "users",
                        a.n,
                        "Жұпталған Pre/Post"
                    )}

                    ${statCard(
                        "chart",
                        fmt(a.mean),
                        "Орташа балл өсімі"
                    )}

                    ${statCard(
                        "chart",
                        fmt(a.dz),
                        "Cohen d_z"
                    )}

                    ${statCard(
                        "chart",
                        a.sign_p == null

                            ? "—"

                            : a.sign_p < 0.001

                                ? "&lt;0.001"

                                : Number(a.sign_p).toFixed(3),

                        "Sign test p"
                    )}

                </div>


                <p class="muted">

                    Өсімнің стандартты ауытқуы:
                    ${fmt(a.sd)}.

                    Нөлден өзгеше айырмалар:
                    ${a.n_nonzero}.

                    Үш тесті бағаланған оқушылар:
                    ${a.n_complete}.

                </p>


                <br>


                <div class="two-column">

                    ${statCard(
                        "sparkles",
                        a.ai_turns,
                        "Нақты AI талдаулары"
                    )}

                    ${statCard(
                        "layers",
                        a.fallback_turns,
                        "Резервтік жауаптар"
                    )}

                </div>


                <br>


                <h3>Бес компонент бойынша орташа балл</h3>

                <p class="muted">

                    Үш диагностикалық тесті де бағаланған
                    оқушылардың нәтижелері бойынша есептеледі.

                </p>


                ${skills.map((skill, index) => `

                    <div class="progress-item">

                        <strong>${escapeHTML(skill.title)}</strong>


                        ${stageKeys.map(key => {

                            const value =
                                a.means?.[key]?.[index];

                            const color = {
                                pre: "#9aa4b6",
                                post: "#6350c9",
                                transfer: "#187b68"
                            }[key];


                            return `

                                <div
                                    class="progress-label"
                                    style="margin-top:10px"
                                >

                                    <span>
                                        ${escapeHTML(stages[key].title)}
                                    </span>

                                    <span>${fmt(value)}/3</span>

                                </div>


                                ${progressBar(
                                    (value || 0) / 3 * 100,
                                    color
                                )}

                            `;

                        }).join("")}


                    </div>

                `).join("")}


                <div class="notice">

                    Бақылау тобы болмаған жағдайда
                    нәтижелердің өзгеруі тек AI Coach әсерінен
                    болды деп қорытынды жасауға болмайды.

                </div>


            ` : `

                <p class="muted">
                    Статистикалық деректер әлі жоқ.
                </p>

            `}


        </section>
    `;
}


/* ==========================================
   16. QUALITATIVE ANALYSIS
========================================== */

const tagNames = {
    planning: "Жоспарлау",
    verification: "Тексеру",
    revision: "Шешімді қайта қарау",
    dependency: "Көмекке тәуелділік",
    misconception: "Қате түсінік"
};


function qualitativePanel() {

    return `

        <section class="panel">


            <h2>Сапалық талдау және AI диалогтары</h2>


            <p class="muted">

                Оқушылардың жауаптарын зерттеп,
                олардың ойлау стратегияларын белгілеңіз.
                AI бағасы алдын ала талдау ретінде қолданылады.

            </p>


            <br>


            <button
                class="btn outline"
                id="exportQual"
            >
                Диалогтар CSV
            </button>


            ${Object.entries(state.students).map(

                ([id, progress]) =>

                    Object.entries(progress.logs).map(

                        ([taskId, log]) => {

                            const task = tasks.find(
                                t => t.id === Number(taskId)
                            );

                            if (!task) return "";


                            const note =
                                progress.notes?.[taskId] || {};


                            return `

                                <details class="question-card">


                                    <summary>

                                        <strong>
                                            ${escapeHTML(id)}
                                            · ${escapeHTML(task.title)}
                                        </strong>

                                        (${log.filter(
                                            m => m.role === "user"
                                        ).length} жауап)

                                    </summary>


                                    <div
                                        class="task-description"
                                        style="white-space:normal"
                                    >

                                        ${log.map(message => {

                                            let metadata = "";


                                            if (message.source === "ollama") {

                                                metadata =
                                                    " [AI · " +
                                                    message.level +
                                                    "-деңгей · " +
                                                    (
                                                        message.score == null

                                                            ? "Бағаланбайды"

                                                            : message.score + "/3"
                                                    ) +
                                                    "]";

                                            } else if (
                                                message.source === "local"
                                            ) {

                                                metadata =
                                                    " [Жедел бағыттау · AI емес]";

                                            } else if (
                                                message.source === "fallback"
                                            ) {

                                                metadata =
                                                    " [Резервтік режим]";
                                            }


                                            return `

                                                <div
                                                    style="
                                                        margin-bottom:14px;
                                                        white-space:pre-wrap
                                                    "
                                                ><strong>${message.role === "user" ? "Оқушы:" : "Ассистент:"}</strong> ${escapeHTML(message.text)}<small>${escapeHTML(metadata)}</small></div>

                                            `;

                                        }).join("")}

                                    </div>


                                    <form
                                        class="note-form"
                                        data-student="${escapeHTML(id)}"
                                        data-task="${Number(taskId)}"
                                    >


                                        ${Object.entries(tagNames).map(

                                            ([key, title]) => `

                                                <label class="qual-check">

                                                    <input
                                                        type="checkbox"
                                                        name="tag"
                                                        value="${key}"
                                                        ${(note.tags || [])
                                                            .includes(key)
                                                                ? "checked"
                                                                : ""
                                                        }
                                                    >

                                                    ${title}

                                                </label>

                                            `

                                        ).join("")}


                                        <textarea
                                            name="note"
                                            maxlength="2000"
                                            placeholder="Дәлел мен мұғалім түсіндірмесі"
                                        >${escapeHTML(note.note || "")}</textarea>


                                        <button
                                            class="btn primary"
                                            type="submit"
                                        >
                                            Сапалық талдауды сақтау
                                        </button>


                                    </form>


                                </details>
                            `;
                        }

                    ).join("")

            ).join("")}


        </section>
    `;
}


/* ==========================================
   17. ASSESSMENT RUBRIC
========================================== */

function rubricPanel() {

    return `

        <section class="panel">

            <h2>Есептеуіш ойлауды бағалау рубрикасы</h2>

            <p class="muted">

                Бес компоненттің әрқайсысы
                0–3 балл аралығында бағаланады.
                Жалпы максималды балл — 15.

            </p>


            <div class="table-wrap">

                <table>

                    <thead>

                        <tr>
                            <th>Компонент</th>
                            <th>0 балл</th>
                            <th>1 балл</th>
                            <th>2 балл</th>
                            <th>3 балл</th>
                        </tr>

                    </thead>


                    <tbody>

                        ${skills.map((skill, index) => `

                            <tr>

                                <td>
                                    <strong>
                                        ${escapeHTML(skill.title)}
                                    </strong>
                                </td>

                                ${rubric[index].map(text => `
                                    <td>${escapeHTML(text)}</td>
                                `).join("")}

                            </tr>

                        `).join("")}

                    </tbody>

                </table>

            </div>

        </section>
    `;
}


/* ==========================================
   18. TEACHER ASSESSMENT
========================================== */

function assessmentForms() {

    const entries = Object.entries(state.students);


    const forms = entries.map(

        ([id, progress]) =>

            stageKeys.filter(

                key => progress.tests[key]

            ).map(key => {

                const test = progress.tests[key];


                return `

                    <section class="panel">

                        <h3>
                            ${escapeHTML(id)}
                            — ${escapeHTML(stages[key].title)}
                        </h3>


                        <form
                            class="rating-form"
                            data-student="${escapeHTML(id)}"
                            data-test="${key}"
                        >


                            <div class="table-wrap">

                                <table>

                                    <thead>

                                        <tr>
                                            <th>Дағды және тапсырма</th>
                                            <th>Оқушы жауабы</th>
                                            <th>Балл</th>
                                        </tr>

                                    </thead>


                                    <tbody>

                                        ${test.answers.map((answer, index) => `

                                            <tr>


                                                <td>

                                                    <strong>
                                                        ${escapeHTML(skills[index].title)}
                                                    </strong>

                                                    <p
                                                        class="muted"
                                                        style="white-space:pre-wrap;margin-top:10px"
                                                    >${escapeHTML(stages[key].questions[index] || "")}</p>

                                                </td>


                                                <td
                                                    class="answer-cell"
                                                    style="white-space:pre-wrap"
                                                >${escapeHTML(answer)}</td>


                                                <td>

                                                    <select
                                                        name="rating${index}"
                                                        aria-label="${escapeHTML(skills[index].title)}"
                                                        required
                                                    >

                                                        <option value="">
                                                            Таңдау
                                                        </option>

                                                        ${[0, 1, 2, 3].map(n => `

                                                            <option
                                                                value="${n}"
                                                                ${test.ratings?.[index] === n
                                                                    ? "selected"
                                                                    : ""}
                                                            >
                                                                ${n} балл
                                                            </option>

                                                        `).join("")}

                                                    </select>

                                                </td>


                                            </tr>

                                        `).join("")}

                                    </tbody>

                                </table>

                            </div>


                            <br>


                            <button
                                class="btn primary"
                                type="submit"
                            >
                                Бағалауды сақтау
                            </button>


                            <span class="chip">

                                ${testTotal(test) !== null

                                    ? testTotal(test) + "/15 балл"

                                    : "Бағалау күтілуде"}

                            </span>


                        </form>

                    </section>
                `;
            }).join("")

    ).join("");


    return forms || `

        <section class="panel empty-state">
            Әзірге тапсырылған диагностикалық жауаптар жоқ.
        </section>

    `;
}


/* ==========================================
   19. TEACHER DASHBOARD
========================================== */

function renderTeacher() {

    const entries = Object.entries(state.students);


    const totalTests = entries.reduce(

        (sum, [, p]) =>
            sum + Object.keys(p.tests).length,

        0
    );


    const ratedTests = entries.reduce(

        (sum, [, p]) =>

            sum + Object.values(p.tests)

                .filter(test => testTotal(test) !== null)

                .length,

        0
    );


    const paired = entries.filter(

        ([, p]) =>

            testTotal(p.tests.pre) !== null

            &&

            testTotal(p.tests.post) !== null

    );


    const meanGain = paired.length

        ? (

            paired.reduce(

                (sum, [, p]) =>

                    sum +
                    testTotal(p.tests.post) -
                    testTotal(p.tests.pre),

                0

            ) / paired.length

        ).toFixed(2)

        : "—";


    return `

        ${heading(
            "RESEARCH & ANALYTICS",
            "Мұғалім кабинеті",
            "Оқушылардың есептеуіш ойлау дағдыларын бағалау, AI диалогтарын бақылау және ғылыми зерттеу нәтижелерін талдау."
        )}


        <div class="notice">

            Мұғалім кабинеті зерттеу деректерін басқаруға арналған.
            Оқушылардың жеке мәліметтерінің орнына
            зерттеу кодтарын пайдаланыңыз.

            Мұғалімге тек өз сыныптарына тіркелген
            оқушылардың деректері қолжетімді.

        </div>


        <div class="stats-grid">

            ${statCard(
                "users",
                entries.length,
                "Тіркелген оқушылар"
            )}

            ${statCard(
                "clipboard",
                totalTests,
                "Тапсырылған тесттер"
            )}

            ${statCard(
                "check",
                ratedTests,
                "Бағаланған тесттер"
            )}

            ${statCard(
                "chart",
                meanGain,
                "Орташа балл өсімі"
            )}

        </div>


        ${researchPanel()}


        <div class="section-heading">

            <h2>Зерттеу нәтижелері</h2>

            <button
                class="btn primary"
                id="exportCSV"
            >
                CSV жүктеу
            </button>

        </div>


        <section class="panel">

            <p class="muted">

                Орташа балл өсімі екі тесті де бағаланған
                ${paired.length} оқушы бойынша есептеледі.

            </p>


            <div class="table-wrap">

                <table>

                    <thead>

                        <tr>
                            <th>Қатысушы</th>
                            <th>Практика</th>
                            <th>Pre-test</th>
                            <th>Post-test</th>
                            <th>Transfer task</th>
                        </tr>

                    </thead>


                    <tbody>

                        ${entries.length ? entries.map(([id, p]) => `

                            <tr>

                                <td>${escapeHTML(id)}</td>

                                <td>${p.completed.length}/15</td>

                                ${stageKeys.map(key => `

                                    <td>
                                        ${testTotal(p.tests[key]) ?? "—"}
                                    </td>

                                `).join("")}

                            </tr>

                        `).join("") : `

                            <tr>
                                <td colspan="5">
                                    Әзірге оқушылар тіркелмеген.
                                </td>
                            </tr>

                        `}

                    </tbody>

                </table>

            </div>

        </section>


        ${rubricPanel()}


        <div class="section-heading">
            <h2>Диагностикалық жауаптарды бағалау</h2>
        </div>


        ${assessmentForms()}


        ${qualitativePanel()}
    `;
}


/* ==========================================
   20. RESEARCH INFORMATION
========================================== */

function renderResearch() {

    return `

        ${heading(
            "ABOUT THE PROJECT",
            "Ғылыми-зерттеу жобасы",
            "AI Computational Thinking Coach"
        )}


        <section class="panel">

            <h2>Жобаның мақсаты</h2>

            <p>

                Оқушыға дайын программалық код немесе шешім
                ұсынбай, оның есепті шешу процесін талдайтын
                және есептеуіш ойлау стратегияларын
                қалыптастыруға көмектесетін интеллектуалды
                ассистент әзірлеу.

            </p>

        </section>


        <section class="panel">

            <span class="eyebrow">
                RESEARCH QUESTION
            </span>

            <h2>Зерттеу сұрағы</h2>

            <p>

                AI негізіндегі метакогнитивтік scaffolding
                оқушылардың есептеуіш ойлауы мен есепті
                өздігінен шешу қабілетіне қалай әсер етеді?

            </p>

        </section>


        <section class="panel">

            <h2>Зерттеу әдістемесі</h2>


            <div class="task-description">
                Pre-test → AI Coach → Post-test → Transfer task
            </div>


            <p>

                Диагностикалық нәтижелер бес есептеуіш ойлау
                компоненті бойынша 0–3 балдық рубрика арқылы
                бағаланады. Максималды көрсеткіш — 15 балл.

            </p>


            <p>

                Зерттеу барысында сандық нәтижелермен бірге
                оқушылардың шешу стратегиялары, қателері
                және метакогнитивтік жауаптары сапалық
                тұрғыда талданады.

            </p>

        </section>


        <section class="panel">

            <h2>Педагогикалық модель</h2>

            ${skills.map(skill => `

                <div class="progress-item">

                    <h3>${escapeHTML(skill.title)}</h3>

                    <p>${escapeHTML(skill.description)}</p>

                </div>

            `).join("")}

        </section>


        <section class="panel">

            <h2>Адаптивті метакогнитивтік scaffolding</h2>

            <p>

                Жасанды интеллект оқушының жауабын тапсырма
                шартымен, мақсатты дағдымен және алдыңғы
                диалогпен салыстырып талдайды.

            </p>


            <div class="progress-item">

                <h3>1-деңгей — бастапқы бағыттау</h3>

                <p>

                    Оқушы қиналғанда немесе тапсырманы
                    түсінбегенде негізгі мақсатты
                    анықтауға бағыттайды.

                </p>

            </div>


            <div class="progress-item">

                <h3>2-деңгей — нақтылау және талдау</h3>

                <p>

                    Жартылай дұрыс жауаптарды толықтыруға
                    және ойлау стратегиясын түсіндіруге
                    бағыттайды.

                </p>

            </div>


            <div class="progress-item">

                <h3>3-деңгей — рефлексия және тексеру</h3>

                <p>

                    Шешімді негіздеуге, тексеруге
                    және басқа жағдайда қолдануға бағыттайды.

                </p>

            </div>

        </section>


        <section class="panel">

            <h2>AI Ethics және академиялық адалдық</h2>


            <div class="notice">

                Ассистент дайын жауап бермейді.
                Қорытынды диагностикалық бағалауды мұғалім жүргізеді.

            </div>


            <p>

                Қатысушыларға жеке зерттеу кодтары беріледі.
                Деректер жергілікті SQLite қорында сақталады.
                Серверлік авторизация және рөлдерді тексеру
                жүйесі қолданылады.

            </p>


            <p>

                Ollama жергілікті моделі оқушының мазмұнды
                жауабын талдап, алдын ала тексерілген
                метакогнитивтік сұрақтардың бірін таңдайды.

            </p>


            <p>

                Қарапайым хабарламалар жергілікті ережелер
                арқылы өңделеді және AI бағасы болып есептелмейді.
                Модель қолжетімсіз болған кезде резервтік
                режим қолданылады.

            </p>


            <p>

                Жасанды интеллект қате бағалауы мүмкін.
                Сондықтан ғылыми экспериментке дейін мұғалімнің
                бақылауы, модельді сынау және қатысушылардың
                келісімін ұйымдастыру қажет.

            </p>

        </section>
    `;
}


/* ==========================================
   21. CSV EXPORT
========================================== */

function csvCell(value) {

    let text = String(value ?? "");


    if (/^\s*[=+\-@]/.test(text)) {
        text = "'" + text;
    }


    return '"' +
        text.replace(/"/g, '""') +
        '"';
}


function downloadRows(rows, name) {

    const csv = "\uFEFF" +

        rows.map(
            row => row.map(csvCell).join(",")
        ).join("\r\n");


    const blob = new Blob(
        [csv],
        {
            type: "text/csv;charset=utf-8;"
        }
    );


    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;

    link.download = name;


    document.body.appendChild(link);

    link.click();

    link.remove();


    setTimeout(() => {
        URL.revokeObjectURL(url);
    }, 1000);
}


function exportCSV() {

    if (CTProfile.role() !== "teacher") return;


    const rows = [
        [
            "Participant",
            "CompletedTasks",
            "Stage",
            "SubmittedAt",
            "Decomposition",
            "PatternRecognition",
            "Abstraction",
            "AlgorithmicThinking",
            "Debugging",
            "Total"
        ]
    ];


    Object.entries(state.students).forEach(
        ([id, progress]) => {

            stageKeys.forEach(key => {

                const test = progress.tests[key];

                if (!test) return;


                rows.push([
                    id,
                    progress.completed.length,
                    key,
                    test.submittedAt,
                    ...(test.ratings || ["", "", "", "", ""]),
                    testTotal(test) ?? ""
                ]);

            });

        }
    );


    downloadRows(
        rows,
        "CT_Coach_Research.csv"
    );
}


function exportQual() {

    if (CTProfile.role() !== "teacher") return;


    const rows = [
        [
            "Participant",
            "Task",
            "Role",
            "Text",
            "Source",
            "Model",
            "Level",
            "Category",
            "FormativeScore",
            "CompletionReady",
            "Policy",
            "Timestamp",
            "TeacherTags",
            "TeacherNote"
        ]
    ];


    Object.entries(state.students).forEach(

        ([id, progress]) => {

            Object.entries(progress.logs).forEach(

                ([taskId, log]) => {

                    log.forEach(message => {

                        rows.push([

                            id,

                            taskId,

                            message.role,

                            message.text,

                            message.source,

                            message.model,

                            message.level,

                            message.category,

                            message.score,

                            message.completion_ready,

                            message.policy,

                            message.at,

                            (progress.notes?.[taskId]?.tags || [])
                                .join(";"),

                            progress.notes?.[taskId]?.note

                        ]);

                    });

                }

            );

        }

    );


    downloadRows(
        rows,
        "CT_Qualitative.csv"
    );
}


/* ==========================================
   22. PAGE RENDERERS
========================================== */

const renderers = {

    home: renderHome,

    theory: renderTheory,

    tasks: renderTasks,

    coach: renderCoach,

    diagnostics: renderDiagnostics,

    results: renderResults,

    teacher: renderTeacher,

    research: renderResearch

};


/* ==========================================
   23. RESPONSIVE PAGE RENDERING
========================================== */

function render() {

    if (!CTProfile.canOpen(currentPage)) {
        return;
    }


    const title =
        document.getElementById("pageTitle");

    if (title) {
        title.textContent =
            pageTitles[currentPage];
    }


    CTProfile.sync();


    document.querySelectorAll(".nav-item").forEach(
        button => {

            button.classList.toggle(
                "active",
                button.dataset.page === currentPage
            );

        }
    );


    app.innerHTML = renderers[currentPage]();


    if (currentPage === "coach") {

        const field =
            document.getElementById("coachAnswer");


        const submit =
            document.querySelector(
                "#coachForm button[type=submit]"
            );


        const selector =
            document.getElementById("coachTask");


        const refresh =
            document.getElementById("refreshAI");


        if (coachPending) {


            if (field) {

                field.disabled = true;

                if (selectedTask === coachPending.task) {

                    field.value =
                        coachPending.answer;
                }

            }


            if (submit) {

                submit.disabled = true;

                submit.textContent =
                    "AI талдап жатыр...";
            }


            if (selector) {
                selector.disabled = true;
            }


            if (refresh) {
                refresh.disabled = true;
            }


        } else if (

            coachRetry &&

            field &&

            !field.disabled &&

            coachRetry.code === state.active &&

            coachRetry.task === selectedTask

        ) {

            field.value = coachRetry.answer;

        }
    }


    loadIcons();


    const messages =
        document.getElementById("messages");

    if (messages) {

        messages.scrollTop =
            messages.scrollHeight;
    }
}


function navigate(page) {

    if (!renderers[page]) return;


    if (!CTProfile.canOpen(page)) {

        notify(
            "Бұл бөлім қазір қолжетімді емес."
        );

        return;
    }


    currentPage = page;


    document.getElementById("sidebar")
        ?.classList.remove("open");


    render();


    window.scrollTo({
        top: 0,
        behavior: "auto"
    });
}


/* ==========================================
   24. CLICK EVENTS
========================================== */

document.addEventListener("click", event => {

    const button =
        event.target.closest("button");


    if (

        !button ||

        button.disabled ||

        !CTProfile.role()

    ) {

        return;
    }


    const isNavigation =

        button.dataset.page ||

        button.dataset.lesson ||

        button.dataset.task;


    if (

        busy &&

        !(coachPending && isNavigation)

    ) {

        if (coachPending) {

            notify(
                "AI талдауы жүріп жатыр. Басқа оқу бөлімдерін аша аласың."
            );

        }

        return;
    }


    /* PAGE NAVIGATION */

    if (button.dataset.page) {

        selectedLesson = null;

        selectedStage =

            CTProfile.role() === "student"

                ? student().activeStage

                : null;


        navigate(button.dataset.page);

        return;
    }


    /* THEORY LESSON */

    if (

        button.dataset.lesson &&

        CTProfile.canOpen("theory")

    ) {

        selectedLesson =
            button.dataset.lesson;


        navigate("theory");

        return;
    }


    /* OPEN PRACTICAL TASK */

    if (

        button.dataset.task &&

        CTProfile.canOpen("coach")

    ) {

        selectedTask =
            Number(button.dataset.task);


        navigate("coach");

        return;
    }


    /* REFRESH AI STATUS */

    if (

        button.id === "refreshAI" &&

        CTProfile.canOpen("coach")

    ) {

        const answer =
            document.getElementById("coachAnswer")
                ?.value;


        action(async () => {

            await refreshAIStatus();

            render();


            const field =
                document.getElementById("coachAnswer");


            if (field && answer) {
                field.value = answer;
            }


            notify(

                modelStatus.ready

                    ? "AI моделі қолжетімді."

                    : "AI әлі қосылмаған."

            );

        }, button);

        return;
    }


    /* START DIAGNOSTICS */

    if (

        button.dataset.stage &&

        CTProfile.role() === "student"

    ) {

        action(async () => {

            const key = button.dataset.stage;


            setState(

                await api("start", {
                    stage: key
                })

            );


            selectedStage = key;


            await refreshQuestions();


            navigate("diagnostics");


        }, button);

        return;
    }


    /* COMPLETE PRACTICAL TASK */

    if (

        button.dataset.complete &&

        CTProfile.canOpen("coach")

    ) {

        action(async () => {

            setState(

                await api("complete", {
                    task: Number(button.dataset.complete)
                })

            );


            coachRetry = null;

            render();


            notify(
                "Тапсырма сәтті аяқталды."
            );


        }, button);

        return;
    }


    /* TEACHER ACTIONS */

    if (CTProfile.role() === "teacher") {


        if (button.id === "exportCSV") {
            exportCSV();
        }


        if (button.id === "exportQual") {
            exportQual();
        }


        if (button.id === "hideCredential") {

            newCredential = null;

            render();
        }


        if (button.id === "resetPassword") {

            action(async () => {

                const code =
                    document.getElementById("resetCode")
                        .value;


                if (!code) {

                    throw new Error(
                        "Алдымен оқушыны таңдаңыз."
                    );

                }


                newCredential = await api(

                    "reset-password",

                    {
                        code: code
                    }

                );


                render();


                notify(
                    "Құпиясөз жаңартылды."
                );


            }, button);

        }
    }

});


/* ==========================================
   25. TASK SEARCH AND FILTER EVENTS
========================================== */

document.addEventListener("input", event => {

    if (event.target.id === "taskSearch") {

        filterTasks();

    }

});


document.addEventListener("change", event => {


    if (

        [
            "skillFilter",
            "taskLevelFilter"
        ].includes(event.target.id)

    ) {

        filterTasks();
    }


    if (

        event.target.id === "coachTask" &&

        !busy &&

        CTProfile.canOpen("coach")

    ) {

        selectedTask =
            Number(event.target.value);

        render();
    }

});


/* ==========================================
   26. FORM SUBMISSION
========================================== */

document.addEventListener("submit", event => {

    const form = event.target;


    // Authorization is managed by roles.js.

    if (form.id === "roleForm") return;


    const knownForm =

        [
            "coachForm",
            "diagnosticForm",
            "createStudent"
        ].includes(form.id)

        ||

        form.classList.contains("rating-form")

        ||

        form.classList.contains("note-form");


    if (!knownForm) return;


    event.preventDefault();


    if (busy) return;


    const button =

        form.querySelector("button[type=submit]")

        ||

        form.querySelector("button");


    /* ======================================
       SEND MESSAGE TO AI
    ====================================== */

    if (

        form.id === "coachForm" &&

        CTProfile.canOpen("coach")

    ) {

        const field =
            document.getElementById("coachAnswer");


        const answer = field.value.trim();


        if (!answer) {

            notify(
                "Алдымен жауабыңды жаз."
            );

            return;
        }


        if (coachPending) {

            notify(
                "Алдыңғы жауап әлі талданып жатыр."
            );

            return;
        }


        const request = {

            task: selectedTask,

            answer: answer,

            code: state.active

        };


        coachPending = request;

        coachRetry = null;


        action(async () => {


            // Browser request timeout: 65 seconds.

            const controller =
                new AbortController();


            const timer = setTimeout(() => {

                controller.abort();

            }, 65000);


            try {


                render();


                const result = await api(

                    "coach",

                    {

                        task: request.task,

                        answer: request.answer

                    },

                    controller.signal

                );


                // Do not apply a response to another account.

                if (state.active !== request.code) {
                    return;
                }


                setState(result);


                const log =
                    student().logs[request.task] || [];


                const last = log.at(-1);


                if (last?.source === "fallback") {

                    coachRetry = request;

                }


                if (last?.source === "ollama") {

                    modelStatus = {

                        ...modelStatus,

                        ready: true

                    };

                }


                if (currentPage !== "coach") {

                    notify(
                        "AI талдауы аяқталды. AI Coach бөлімінен қара."
                    );

                }


            } catch (error) {


                if (state.active === request.code) {

                    coachRetry = request;

                }


                if (controller.signal.aborted) {

                    throw new Error(
                        "AI сұранысы тым ұзаққа созылды. Қайта жібермес бұрын бетті жаңартып, диалогты тексер."
                    );

                }


                throw error;


            } finally {


                clearTimeout(timer);


                if (coachPending === request) {

                    coachPending = null;

                }


                if (

                    currentPage === "coach" &&

                    state.active === request.code

                ) {

                    render();


                    document.getElementById("coachAnswer")
                        ?.focus();

                }

            }


        }, button);


        return;
    }


    /* ======================================
       SUBMIT DIAGNOSTIC
    ====================================== */

    if (

        form.id === "diagnosticForm" &&

        CTProfile.role() === "student"

    ) {

        action(async () => {


            const answers = skills.map(

                (_, index) =>

                    form.elements["answer" + index]
                        .value.trim()

            );


            if (answers.some(answer => !answer)) {

                throw new Error(
                    "Барлық тапсырмаға жауап жаз."
                );

            }


            const result = await api(

                "submit",

                {

                    stage: selectedStage,

                    answers: answers

                }

            );


            setState(result);


            selectedStage = null;


            Object.values(stages).forEach(stage => {

                stage.questions = [];

            });


            navigate("results");


            notify(
                "Диагностика сәтті тапсырылды."
            );


        }, button);


        return;
    }


    /* TEACHER FORMS */

    if (CTProfile.role() !== "teacher") {
        return;
    }


    /* ======================================
       CREATE STUDENT
    ====================================== */

    if (form.id === "createStudent") {

        action(async () => {


            const code =

                form.elements.code.value
                    .trim()
                    .toUpperCase();


            if (!/^ST-[0-9]{3,6}$/.test(code)) {

                throw new Error(
                    "Оқушы кодын ST-001 форматында енгізіңіз."
                );

            }


            const classId = Number(

                form.elements.class_id?.value

            );


            if (

                !Number.isInteger(classId) ||

                classId <= 0

            ) {

                throw new Error(
                    "Алдымен сыныпты таңдаңыз."
                );

            }


            const result = await api(

                "student",

                {
                    code: code,
                    class_id: classId
                }

            );


            setState(result);


            newCredential = result;


            await refreshTeacher();


            render();


            notify(
                "Оқушы тіркелді. Құпиясөзді сақтап алыңыз."
            );


        }, button);


        return;
    }


    /* ======================================
       RATE DIAGNOSTIC ANSWERS
    ====================================== */

    if (form.classList.contains("rating-form")) {

        action(async () => {


            const values = skills.map(

                (_, index) =>

                    form.elements["rating" + index]
                        .value

            );


            if (values.some(value => value === "")) {

                throw new Error(
                    "Барлық компонент бойынша балл қойыңыз."
                );

            }


            const ratings = values.map(Number);


            if (

                ratings.some(value =>

                    !Number.isInteger(value) ||

                    value < 0 ||

                    value > 3

                )

            ) {

                throw new Error(
                    "Бағалау 0–3 балл аралығында болуы керек."
                );

            }


            const result = await api(

                "rate",

                {

                    code: form.dataset.student,

                    stage: form.dataset.test,

                    ratings: ratings

                }

            );


            setState(result);


            await refreshTeacher();


            render();


            notify(
                "Бағалау нәтижелері сақталды."
            );


        }, button);


        return;
    }


    /* ======================================
       QUALITATIVE RESEARCH NOTES
    ====================================== */

    if (form.classList.contains("note-form")) {

        action(async () => {


            const tags =
                new FormData(form).getAll("tag");


            const result = await api(

                "note",

                {

                    code: form.dataset.student,

                    task: Number(form.dataset.task),

                    tags: tags,

                    note: form.elements.note.value

                }

            );


            setState(result);


            render();


            notify(
                "Сапалық талдау сақталды."
            );


        }, button);

    }

});


/* ==========================================
   27. MOBILE NAVIGATION
========================================== */

document.getElementById("menuToggle")
    ?.addEventListener("click", () => {

        document.getElementById("sidebar")
            ?.classList.toggle("open");

    });


/* ==========================================
   28. APPLICATION INITIALIZATION
========================================== */

async function boot() {


    const status =
        document.getElementById("roleStatus");


    const studentButton =
        document.getElementById("selectStudent");


    const teacherButton =
        document.getElementById("selectTeacher");


    try {


        studentButton.disabled = true;

        teacherButton.disabled = true;


        if (status) {

            status.textContent =
                "Оқу материалдары жүктелуде...";

        }


        const data = await api("materials");


        if (

            !Array.isArray(data.skills) ||

            !Array.isArray(data.tasks) ||

            !Array.isArray(data.rubric) ||

            !data.stages

        ) {

            throw new Error(
                "Оқу материалдарының құрылымы жарамсыз."
            );

        }


        skills = data.skills;

        tasks = data.tasks;

        stages = data.stages;

        rubric = data.rubric;


        if (

            skills.length !== 5 ||

            tasks.length !== 15 ||

            rubric.length !== 5 ||

            stageKeys.some(key => !stages[key])

        ) {

            throw new Error(
                "curriculum.json файлын тексеріңіз."
            );

        }


        // Verify task identifiers and skill links.

        const ids = new Set(
            tasks.map(task => task.id)
        );


        if (

            ids.size !== tasks.length ||

            tasks.some(task => !getSkill(task.skill))

        ) {

            throw new Error(
                "Тапсырмалар банкінің құрылымы жарамсыз."
            );

        }


        loadIcons();


        CTProfile.init();


        console.log(

            "CT Coach v8.8 — Compact Practical Tasks initialized."

        );


    } catch (error) {


        console.error(error);


        if (status) {

            status.textContent =

                "Жүйені іске қосу қатесі: " +

                error.message;


            status.style.color = "#a93648";

        }

    }

}


/* ==========================================
   START APPLICATION
========================================== */

boot();