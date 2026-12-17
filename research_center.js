/* CT Coach v8.4 — Research Center */

(() => {
    'use strict';

    const MENU_TITLE = 'Зерттеу нәтижелері';

    const STAGES = ['pre', 'post', 'transfer'];

    const LABELS = [
        'Pre-test',
        'Post-test',
        'Transfer task'
    ];

    const COLORS = [
        '#9aa4b6',
        '#7461d9',
        '#187b68'
    ];

    const FORMATS = {
        xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        pdf: 'application/pdf'
    };

    const SKILL_IDS = [
        'decomposition',
        'pattern',
        'abstraction',
        'algorithm',
        'debugging'
    ];

    const TAGS = {
        planning: 'Шешімді жоспарлау',
        verification: 'Шешімді тексеру',
        revision: 'Шешімді қайта қарау',
        dependency: 'AI көмегіне тәуелділік',
        misconception: 'Қате түсініктер'
    };


    // ==========================================
    // 1. HELPER FUNCTIONS
    // ==========================================

    const $ = id => document.getElementById(id);

    const esc = v => escapeHTML(String(v ?? ''));

    const teacher = () =>
        CTProfile.role() === 'teacher';

    const fmt = v =>

        v == null

            ? '—'

            : typeof v === 'number'

                ? (
                    Number.isFinite(v)

                        ? String(Number(v.toPrecision(4)))

                        : '—'
                )

                : esc(v);


    const option = (v, label) => `

        <option value="${esc(v)}">
            ${esc(label)}
        </option>

    `;


    const classes = () =>

        Array.isArray(state.classes)

            ? state.classes

            : [];


    // ==========================================
    // 2. STUDENT AND CLASS FILTERING
    // ==========================================

    function studentOptions(classId = '') {

        const allowed = new Set(

            classes().map(c => String(c.id))

        );


        const codes = Object.keys(

            state.students || {}

        ).filter(code => {

            const id = String(

                state.memberships?.[code]

            );

            return allowed.has(id)

                && (!classId || id === classId);

        }).sort();


        return option('', 'Барлық оқушылар')

            + codes.map(c =>

                option(c, c)

            ).join('');

    }


    // ==========================================
    // 3. RESEARCH CENTER INTERFACE
    // ==========================================

    function page() {

        return heading(

            'RESEARCH CENTER',

            MENU_TITLE,

            'Диагностикалық нәтижелерді салыстырып, ' +
            'ғылыми статистиканы талдаңыз және экспорттаңыз.'

        ) + `

        <section class="panel" id="ctResearchCenter">

            <h2>Зерттеу деректерін таңдау</h2>

            <p class="muted">
                Тек өз сыныптарыңыздың нәтижелері қолжетімді.
            </p>


            <form id="ctReportForm">

                <div class="rc-fields">

                    <!-- CLASS FILTER -->

                    <div>

                        <label for="ctReportClass">
                            Сынып
                        </label>

                        <select
                            id="ctReportClass"
                            name="class_id"
                        >

                            ${option(
                                '',
                                'Барлық сыныптар'
                            )}

                            ${classes().map(c =>

                                option(
                                    c.id,
                                    c.name
                                )

                            ).join('')}

                        </select>

                    </div>


                    <!-- STUDENT FILTER -->

                    <div>

                        <label for="ctReportStudent">
                            Оқушы
                        </label>

                        <select
                            id="ctReportStudent"
                            name="student"
                        >

                            ${studentOptions()}

                        </select>

                    </div>


                    <!-- REPORT FORMAT -->

                    <div>

                        <label for="ctReportFormat">
                            Файл форматы
                        </label>

                        <select
                            id="ctReportFormat"
                            name="format"
                        >

                            ${option(
                                'xlsx',
                                'Excel (.xlsx)'
                            )}

                            ${option(
                                'docx',
                                'Word (.docx)'
                            )}

                            ${option(
                                'pdf',
                                'PDF (.pdf)'
                            )}

                        </select>

                    </div>

                </div>


                <!-- OPTIONAL DIALOG EXPORT -->

                <label class="rc-check">

                    <input
                        type="checkbox"
                        name="dialogs"
                        value="1"
                    >

                    AI диалогтарының мәтіндері
                    мен мұғалім жазбаларын қосу

                </label>


                <p class="muted">

                    Жеке ақпарат болуы мүмкін.
                    Диалогтарды тек зерттеу мақсатына
                    сай экспорттаңыз.

                </p>


                <!-- ACTION BUTTONS -->

                <div class="toolbar rc-actions">

                    <button
                        type="submit"
                        value="preview"
                        class="btn outline"
                    >

                        Алдын ала қарау

                    </button>


                    <button
                        type="submit"
                        value="download"
                        class="btn primary"
                    >

                        Есепті жүктеу

                    </button>


                    <button
                        type="reset"
                        class="btn outline"
                    >

                        Сүзгіні тазарту

                    </button>

                </div>

            </form>


            <!-- SYSTEM STATUS -->

            <div
                id="ctReportStatus"
                role="status"
                aria-live="polite"
            ></div>


            <!-- RESEARCH PREVIEW -->

            <div id="ctReportPreview">

                <p class="muted">

                    Нәтижелерді көру үшін
                    «Алдын ала қарау» батырмасын басыңыз.

                </p>

            </div>

        </section>


        <!-- LEGACY EXPORT FUNCTIONS -->

        <section class="panel">

            <h2>Қосымша экспорт және аналитика</h2>


            <div class="toolbar rc-actions">

                <button
                    type="button"
                    id="exportCSV"
                    class="btn outline"
                >

                    Диагностика CSV

                </button>


                <button
                    type="button"
                    id="exportQual"
                    class="btn outline"
                >

                    Диалогтар CSV

                </button>


                <button
                    type="button"
                    data-ws-page="analytics"
                    class="btn secondary"
                >

                    Ғылыми аналитика

                </button>


                <button
                    type="button"
                    data-ws-print
                    class="btn outline"
                >

                    Аналитиканы басып шығару

                </button>

            </div>


            <p class="muted">

                Бұл бұрынғы батырмалар барлық
                өз оқушыларыңызды қамтиды.

                Сүзгі тек жаңа зерттеу есебіне
                қолданылады.

            </p>

        </section>

        `;

    }


    // ==========================================
    // 4. STATISTICAL CARDS
    // ==========================================

    function card(label, value) {

        return `

            <div class="rc-card">

                <span>
                    ${esc(label)}
                </span>

                <strong>
                    ${fmt(value)}
                </strong>

            </div>

        `;

    }


    // ==========================================
    // 5. UNIVERSAL RESEARCH TABLE
    // ==========================================

    function table(headers, rows) {

        return `

            <div class="table-wrap rc-table">

                <table>

                    <thead>

                        <tr>

                            ${headers.map(h => `

                                <th scope="col">

                                    ${esc(h)}

                                </th>

                            `).join('')}

                        </tr>

                    </thead>


                    <tbody>

                        ${rows.length

                            ? rows.map(row => `

                                <tr>

                                    ${row.map(v => `

                                        <td>

                                            ${fmt(v)}

                                        </td>

                                    `).join('')}

                                </tr>

                            `).join('')

                            : `

                                <tr>

                                    <td colspan="${headers.length}">

                                        Дерек жоқ.

                                    </td>

                                </tr>

                            `

                        }

                    </tbody>

                </table>

            </div>

        `;

    }


    // ==========================================
    // 6. RESEARCH SECTION
    // ==========================================

    function section(title, description, content) {

        return `

            <section class="rc-section">

                <h3>
                    ${esc(title)}
                </h3>

                <p class="muted">
                    ${esc(description)}
                </p>

                ${content}

            </section>

        `;

    }


    // ==========================================
    // 7. CHART GENERATOR
    // ==========================================

    function bar(label, value, max, color) {

        const valid =

            typeof value === 'number'

            && Number.isFinite(value)

            && value >= 0

            && value <= max;


        const width = valid

            ? 100 * value / max

            : 0;


        return `

            <div class="rc-bar-row">

                <span>

                    ${esc(label)}

                </span>


                <div
                    class="rc-track"
                    aria-hidden="true"
                >

                    <div style="
                        width:${width}%;
                        background:${color}
                    "></div>

                </div>


                <strong>

                    ${valid

                        ? fmt(value) + ' / ' + max

                        : '—'

                    }

                </strong>

            </div>

        `;

    }


    // ==========================================
    // 8. FIVE COMPUTATIONAL THINKING SKILLS
    // ==========================================

    function skillChart(d) {

        if (!d.stats.n_complete) {

            return `

                <p class="muted">

                    Үш кезеңі де бағаланған
                    оқушы әлі жоқ.

                </p>

            `;

        }


        return d.skills.map(row => `

            <div class="rc-skill">

                <strong>

                    ${esc(row[0])}

                </strong>


                ${LABELS.map((label, i) =>

                    bar(

                        label,

                        row[i + 1],

                        3,

                        COLORS[i]

                    )

                ).join('')}

            </div>

        `).join('');

    }


    // ==========================================
    // 9. DESCRIPTIVE STATISTICAL METRICS
    // ==========================================

    const STAGE_METRICS = [

        ['submitted', 'Тест тапсырғандар'],

        ['rated', 'Бағаланғандар'],

        ['pending', 'Бағалауды күтуде'],

        ['invalid', 'Жарамсыз бағалар'],

        ['not_submitted', 'Тапсырмағандар'],

        ['mean', 'Орташа балл /15'],

        ['sd', 'Стандартты ауытқу'],

        ['median', 'Медиана'],

        ['minimum', 'Минимум'],

        ['maximum', 'Максимум'],

        ['mean_percent', 'Орташа нәтиже, %']

    ];


    // ==========================================
    // 10. PAIRED RESEARCH COMPARISONS
    // ==========================================

    const PAIR_KEYS = [

        'paired_pre_post',

        'paired_post_transfer',

        'paired_pre_transfer'

    ];


    const PAIR_METRICS = [

        ['n', 'Жұп саны'],

        ['first_mean', 'Бірінші кезең орташа балы'],

        ['second_mean', 'Екінші кезең орташа балы'],

        ['first_sd', 'Бірінші кезең SD'],

        ['second_sd', 'Екінші кезең SD'],

        ['mean', 'Орташа өсім'],

        ['sd', 'Өсім SD'],

        ['median_change', 'Өсім медианасы'],

        ['min_change', 'Минималды өсім'],

        ['max_change', 'Максималды өсім'],

        ['dz', "Cohen's dz"],

        ['sign_p', 'Sign-test p (екіжақты)'],

        ['n_nonzero', 'Нөлден өзгеше өсімдер'],

        ['positive', 'Жақсарғандар'],

        ['negative', 'Төмендегендер'],

        ['ties', 'Өзгермегендер'],

        ['improved_percent', 'Жақсарғандар, %']

    ];


    // ==========================================
    // 11. AI ACTIVITY METRICS
    // ==========================================

    const ACTIVITY_METRICS = [

        ['ai_turns', 'Ollama жауаптары'],

        ['fallback_turns', 'Fallback жауаптары'],

        ['initial_turns', 'Бастапқы бағыттаушы сұрақтар'],

        ['student_turns', 'Оқушы жауаптары'],

        ['students_with_dialog', 'Диалогқа қатысқан оқушылар'],

        ['fallback_percent', 'Fallback үлесі, %'],

        ['teacher_note_count', 'Мұғалімнің бақылау жазбалары'],

        ['completed_tasks', 'Аяқталған практикалық тапсырмалар'],

        ['practice_percent', 'Практиканың орындалуы, %']

    ];


    // ==========================================
    // 12. COMPLETE RESEARCH PREVIEW
    // ==========================================

    function preview(d) {

        // Серверден келген деректерді тексеру.

        if (

            !d

            || !Array.isArray(d.rows)

            || !Array.isArray(d.skills)

            || !d.stats

        ) {

            throw new Error(

                'Сервердің есеп деректері жарамсыз.'

            );

        }


        const s = d.stats;

        const pair = s.paired_pre_post;


        // Жаңартылған статистикалық модульдерді тексеру.

        if (

            !pair

            || !s.stage_statistics

            || !s.skill_statistics

            || !s.activity

            || !s.complete_cohort_totals

            || !d.skill_titles

        ) {

            throw new Error(

                'Жаңартылған analytics.py және ' +
                'reports.py файлдарын тексеріңіз.'

            );

        }


        // ======================================
        // STAGE STATISTICS
        // ======================================

        const stages = STAGE_METRICS.map(

            ([k, label]) => [

                label,

                ...STAGES.map(stage =>

                    s.stage_statistics[stage]?.[k]

                )

            ]

        );


        // ======================================
        // PAIRED STATISTICS
        // ======================================

        const comparisons = PAIR_METRICS.map(

            ([k, label]) => [

                label,

                ...PAIR_KEYS.map(key =>

                    s[key]?.[k]

                )

            ]

        );


        // ======================================
        // SKILL GAINS
        // ======================================

        const gains = SKILL_IDS.map(id => {

            const k = s.skill_statistics[id] || {};


            return [

                d.skill_titles[id],

                k.n,

                k.pre_mean,

                k.post_mean,

                k.mean_gain,

                k.sd_gain,

                k.improved,

                k.unchanged,

                k.declined

            ];

        });


        const a = s.activity;


        // ======================================
        // PREVIEW CONTENT
        // ======================================

        return `

            <div class="rc-results">

                <h2>

                    Есептің алдын ала көрінісі

                </h2>


                <p>

                    ${esc(d.scope)}

                    · ${esc(d.student || 'Барлық оқушылар')}

                    · ${fmt(d.date)} (UTC)

                </p>


                ${!d.rows.length

                    ? `

                        <p class="rc-notice">

                            Таңдалған топта оқушы жоқ.
                            Статистика қалыптасқан жоқ.

                        </p>

                    `

                    : ''

                }


                <!-- GENERAL STATISTICAL CARDS -->

                <div class="rc-cards">

                    ${card(
                        'Оқушылар',
                        d.rows.length
                    )}

                    ${card(
                        'Pre/Post жұп саны',
                        s.n
                    )}

                    ${card(
                        'Орташа өсім /15',
                        s.mean
                    )}

                    ${card(
                        'Өсім SD',
                        s.sd
                    )}

                    ${card(
                        "Cohen's dz",
                        s.dz
                    )}

                    ${card(
                        'Sign-test p',
                        s.sign_p
                    )}

                    ${card(
                        'Үш кезеңі бағаланғандар',
                        s.n_complete
                    )}

                    ${card(
                        'Жақсарған оқушылар',
                        pair.positive
                    )}

                </div>


                <!-- INDIVIDUAL STUDENT RESULTS -->

                ${section(

                    'Жеке диагностикалық нәтижелер',

                    'Сызықша — жарамды бағаланған нәтиже жоқ.',

                    table(

                        [

                            'Оқушы',

                            'Сынып',

                            ...LABELS,

                            'Өсім',

                            'Практика /15'

                        ],

                        d.rows

                    )

                )}


                <!-- DESCRIPTIVE STATISTICS -->

                ${section(

                    'Кезеңдердің сипаттамалық статистикасы',

                    'Әр кезеңнің барлық жарамды бағалары алынады. ' +
                    'Топтар әртүрлі болуы мүмкін.',

                    table(

                        ['Көрсеткіш', ...LABELS],

                        stages

                    )

                )}


                <!-- PAIRED STATISTICAL ANALYSIS -->

                ${section(

                    'Жұпталған статистикалық талдау',

                    'Әр бағанда екі тиісті тесті бағаланған ' +
                    'бірдей оқушылар салыстырылады.',

                    table(

                        [

                            'Көрсеткіш',

                            'Pre → Post',

                            'Post → Transfer',

                            'Pre → Transfer'

                        ],

                        comparisons

                    )

                )}


                <!-- THREE-STAGE TOTAL RESULTS -->

                ${section(

                    'Үш кезеңнің жалпы нәтижелері',

                    'Үш кезеңі бағаланған бірдей топ: ' +
                    'n = ' + s.n_complete + '.',

                    s.n_complete

                        ? STAGES.map((k, i) =>

                            bar(

                                LABELS[i],

                                s.complete_cohort_totals[k],

                                15,

                                COLORS[i]

                            )

                        ).join('')

                        : `

                            <p class="muted">

                                Салыстыруға жеткілікті дерек жоқ.

                            </p>

                        `

                )}


                <!-- THREE-STAGE SKILL CHART -->

                ${section(

                    'Бес компоненттің үш кезеңдегі нәтижелері',

                    'Әр дағды 0–3 балл. ' +
                    'Бірдей үш кезеңдік топ.',

                    skillChart(d)

                )}


                <!-- INDIVIDUAL SKILL DEVELOPMENT -->

                ${section(

                    'Бес компоненттің Pre/Post өсімі',

                    'Жұпталған топ: n = ' + s.n + '.',

                    table(

                        [

                            'Дағды',

                            'n',

                            'Pre /3',

                            'Post /3',

                            'Өсім',

                            'SD',

                            'Жақсарған',

                            'Өзгермеген',

                            'Төмендеген'

                        ],

                        gains

                    )

                    + (

                        s.n

                            ? gains.map(row => `

                                <div class="rc-skill">

                                    <strong>

                                        ${esc(row[0])}

                                    </strong>

                                    ${bar(

                                        'Pre-test',

                                        row[2],

                                        3,

                                        COLORS[0]

                                    )}

                                    ${bar(

                                        'Post-test',

                                        row[3],

                                        3,

                                        COLORS[1]

                                    )}

                                </div>

                            `).join('')

                            : ''

                    )

                )}


                <!-- AI COACH ACTIVITY -->

                ${section(

                    'AI Coach белсенділігі',

                    'Нақты диалогтар мен орындалған ' +
                    'тапсырмалардан есептеледі.',

                    table(

                        ['Көрсеткіш', 'Мән'],

                        ACTIVITY_METRICS.map(

                            ([k, label]) => [

                                label,

                                a[k]

                            ]

                        )

                    )

                )}


                <!-- QUALITATIVE RESEARCH -->

                ${section(

                    'Сапалық зерттеу',

                    'Санаттарды мұғалім белгілейді. ' +
                    'Бір жазбада бірнеше санат болуы мүмкін.',

                    table(

                        [

                            'Санат',

                            'Код',

                            'Жазба саны'

                        ],

                        Object.entries(TAGS).map(

                            ([k, label]) => [

                                label,

                                k,

                                a.qualitative_tags?.[k]

                            ]

                        )

                    )

                )}


                <!-- PRIVACY AND EXPORT INFORMATION -->

                <p class="rc-notice">

                    Экспортталатын диалогтар мен жазбалар:

                    ${fmt(d.log_count)}.

                    Мәтіндер алдын ала қарауда көрсетілмейді.

                </p>


                <!-- RESEARCH LIMITATIONS -->

                <p class="muted">

                    Бағаланбаған және жарамсыз бағалар
                    статистикаға кірмейді.

                    Бір топтағы өзгеріс AI әсерінің
                    себептік дәлелі емес.

                    Жүктеу кезінде деректер
                    серверден қайта алынады.

                </p>

            </div>

        `;

    }


    // ==========================================
    // 13. TEACHER MENU RENAMING
    // ==========================================

    function renameMenu() {

        const nav = document.querySelector(

            '#ctTeacherNav [data-ws-page="reports"]'

        );


        if (!nav) return;


        const symbol = nav.querySelector(

            '.nav-icon'

        );


        // Бұрынғы мәзір белгішесін сақтау.

        if (nav.textContent.trim() !== MENU_TITLE) {

            nav.replaceChildren(

                ...(symbol ? [symbol] : []),

                document.createTextNode(MENU_TITLE)

            );

        }


        // Жоғарғы панельдегі атауды жаңарту.

        if (

            teacher()

            && nav.classList.contains('active')

            && $('pageTitle')

        ) {

            $('pageTitle').textContent = MENU_TITLE;

        }

    }


    // ==========================================
    // 14. RESEARCH CENTER DESIGN
    // ==========================================

    function installStyles() {

        if ($('ctResearchStyles')) return;


        const style = document.createElement(

            'style'

        );


        style.id = 'ctResearchStyles';


        style.textContent = `

            /* FILTER GRID */

            .rc-fields,
            .rc-cards {

                display: grid;

                grid-template-columns:
                    repeat(auto-fit, minmax(170px, 1fr));

                gap: 12px;

            }


            .rc-fields label {

                display: block;

                font-weight: 600;

                margin-bottom: 7px;

            }


            .rc-fields select {

                width: 100%;

            }


            /* CHECKBOX */

            .rc-check {

                display: flex;

                gap: 10px;

                align-items: center;

                margin: 18px 0 8px;

            }


            .rc-check input {

                width: auto;

                margin: 0;

            }


            /* ACTION BUTTONS */

            .rc-actions {

                display: flex;

                gap: 9px;

                flex-wrap: wrap;

                margin: 14px 0;

            }


            /* STATISTICAL CARDS */

            .rc-card {

                border: 1px solid #dbe2e7;

                border-radius: 12px;

                padding: 15px;

                display: grid;

                gap: 9px;

            }


            .rc-card span {

                font-size: 13px;

            }


            .rc-card strong {

                font-size: 24px;

                color: #187b68;

                overflow-wrap: anywhere;

            }


            /* RESEARCH SECTIONS */

            .rc-section {

                margin-top: 22px;

                padding-top: 16px;

                border-top: 1px solid #dbe2e7;

            }


            /* STATISTICAL TABLES */

            .rc-table {

                overflow-x: auto;

                margin: 12px 0;

            }


            .rc-table table {

                width: 100%;

                border-collapse: collapse;

            }


            .rc-table th,
            .rc-table td {

                padding: 10px;

                vertical-align: top;

                overflow-wrap: anywhere;

            }


            /* SKILL CHARTS */

            .rc-skill {

                margin: 14px 0;

            }


            .rc-bar-row {

                display: grid;

                grid-template-columns:
                    105px minmax(0, 1fr) 80px;

                align-items: center;

                gap: 10px;

                margin: 8px 0;

                font-size: 13px;

            }


            .rc-track {

                height: 13px;

                border-radius: 6px;

                background: #e7ebef;

                overflow: hidden;

            }


            .rc-track > div {

                height: 100%;

                border-radius: 6px;

            }


            /* INFORMATION BOX */

            .rc-notice {

                padding: 12px;

                border: 1px solid #dbe2e7;

                border-radius: 8px;

                overflow-wrap: anywhere;

            }


            /* REPORT STATUS */

            #ctReportStatus {

                margin: 12px 0;

                overflow-wrap: anywhere;

            }


            #ctReportStatus[data-error="true"] {

                color: #b42318;

            }


            /* RESPONSIVE DESIGN */

            @media (max-width: 540px) {

                .rc-bar-row {

                    grid-template-columns:
                        80px minmax(0, 1fr) 68px;

                    gap: 6px;

                }


                .rc-card strong {

                    font-size: 21px;

                }

            }

        `;


        document.head.appendChild(style);

    }


    // ==========================================
    // 15. INTEGRATION WITH TEACHER WORKSPACE
    // ==========================================

    const oldInit = CTProfile.init;


    let installed = false;


    CTProfile.init = function (...args) {

        const result = oldInit.apply(

            this,

            args

        );


        if (installed) return result;


        installed = true;


        const old = renderers.teacher;


        // Бұрынғы мұғалім кабинетінің
        // барлық басқа бөлімдерін сақтау.

        renderers.teacher = function (...args) {

            const html = old.apply(

                this,

                args

            );


            return teacher()

                && typeof html === 'string'

                && html.includes('data-ws-print')

                    ? page()

                    : html;

        };


        const oldSync = CTProfile.sync;


        CTProfile.sync = function (...args) {

            const result = oldSync.apply(

                this,

                args

            );


            renameMenu();


            return result;

        };


        installStyles();


        renameMenu();


        return result;

    };


    // ==========================================
    // 16. CLEAR PREVIEW
    // ==========================================

    function clearPreview() {

        const status = $('ctReportStatus');

        const box = $('ctReportPreview');


        if (status) {

            status.textContent = '';

            delete status.dataset.error;

        }


        if (box) {

            box.textContent =

                'Жаңартылған нәтижелерді көру үшін ' +
                'алдын ала қараңыз.';

        }

    }


    // ==========================================
    // 17. FILTER CHANGE HANDLER
    // ==========================================

    document.addEventListener('change', e => {

        if (!e.target.closest('#ctReportForm')) {

            return;

        }


        if (e.target.id === 'ctReportClass') {

            $('ctReportStudent').innerHTML =

                studentOptions(e.target.value);

        }


        clearPreview();

    });


    // ==========================================
    // 18. RESET FILTER HANDLER
    // ==========================================

    document.addEventListener('reset', e => {

        if (e.target.id !== 'ctReportForm') {

            return;

        }


        setTimeout(() => {

            if (!e.target.isConnected) {

                return;

            }


            $('ctReportStudent').innerHTML =

                studentOptions(

                    $('ctReportClass').value

                );


            clearPreview();

        }, 0);

    });


    // ==========================================
    // 19. SERVER REQUEST AND FILE DOWNLOAD
    // ==========================================

    document.addEventListener('submit', async e => {

        const form = e.target;


        if (form.id !== 'ctReportForm') {

            return;

        }


        e.preventDefault();

        e.stopImmediatePropagation();


        // Қолжетімділікті және қайталанған
        // сұраныстарды тексеру.

        if (

            !teacher()

            || busy

            || form.dataset.pending === '1'

        ) {

            return;

        }


        const account = state.active;


        // Аккаунт ауысқан жағдайда бұрынғы
        // сұраныстың нәтижесін көрсетпеу.

        const active = () =>

            form.isConnected

            && teacher()

            && state.active === account;


        const status = $('ctReportStatus');

        const box = $('ctReportPreview');


        const mode =

            e.submitter?.value === 'download'

                ? 'download'

                : 'preview';


        // ======================================
        // REQUEST PARAMETERS
        // ======================================

        const query = new URLSearchParams(

            new FormData(form)

        );


        const format = query.get('format');


        if (!Object.hasOwn(FORMATS, format)) {

            return;

        }


        if (mode === 'preview') {

            query.set(

                'format',

                'preview'

            );

        }


        // ======================================
        // DISABLE CONTROLS DURING REQUEST
        // ======================================

        const controls = [...form.elements].map(

            c => [c, c.disabled]

        );


        form.dataset.pending = '1';


        controls.forEach(([c]) => {

            c.disabled = true;

        });


        status.textContent =

            'Деректер өңделуде…';


        delete status.dataset.error;


        // ======================================
        // REQUEST TIMEOUT
        // ======================================

        const controller = new AbortController();


        const timeout = setTimeout(

            () => controller.abort(),

            90000

        );


        try {

            // ==================================
            // AUTHENTICATED SERVER REQUEST
            // ==================================

            const response = await fetch(

                '/api/report?' + query.toString(),

                {

                    method: 'GET',

                    credentials: 'same-origin',

                    cache: 'no-store',

                    signal: controller.signal

                }

            );


            // ==================================
            // SERVER ERROR HANDLING
            // ==================================

            if (!response.ok) {

                const error = await response.json()

                    .catch(() => ({}));


                throw new Error(

                    error.error

                    || `Сервер қатесі (${response.status}).`

                );

            }


            // ==================================
            // RESPONSE FORMAT VALIDATION
            // ==================================

            const mime = (

                response.headers.get('Content-Type')

                || ''

            ).split(';')[0].trim().toLowerCase();


            // ==================================
            // REPORT PREVIEW
            // ==================================

            if (mode === 'preview') {

                if (mime !== 'application/json') {

                    throw new Error(

                        'Сервер JSON деректерін қайтармады.'

                    );

                }


                const data = await response.json();


                if (!active()) return;


                box.innerHTML = preview(data);


                status.textContent =

                    'Алдын ала көрініс дайын.';

            }


            // ==================================
            // DOWNLOAD REAL REPORT FILE
            // ==================================

            else {

                // Қате форматтағы файлдарды жүктемеу.

                if (mime !== FORMATS[format]) {

                    throw new Error(

                        'Сервер қажетті файл форматын қайтармады.'

                    );

                }


                const blob = await response.blob();


                if (!blob.size) {

                    throw new Error(

                        'Есеп файлы бос.'

                    );

                }


                if (!active()) return;


                // Файлды браузер арқылы жүктеу.

                const url = URL.createObjectURL(blob);


                const link = document.createElement('a');


                link.href = url;


                link.download =

                    'CT_Coach_Report.' + format;


                document.body.appendChild(link);


                try {

                    link.click();

                } finally {

                    link.remove();


                    setTimeout(

                        () => URL.revokeObjectURL(url),

                        30000

                    );

                }


                status.textContent =

                    'Есеп дайын. Браузердің жүктеулер бөлімін тексеріңіз.';

            }

        }


        // ======================================
        // REQUEST ERROR
        // ======================================

        catch (error) {

            if (active()) {

                status.dataset.error = 'true';


                status.textContent =

                    error.name === 'AbortError'

                        ? 'Сұраныс уақыты аяқталды. Қайта көріңіз.'

                        : error.message;

            }

        }


        // ======================================
        // RESTORE FORM CONTROLS
        // ======================================

        finally {

            clearTimeout(timeout);


            delete form.dataset.pending;


            controls.forEach(([c, disabled]) => {

                c.disabled = disabled;

            });

        }

    }, true);

})();