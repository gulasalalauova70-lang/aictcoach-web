/* CT Coach v8.6 — Learning Path */

(() => {
    'use strict';

    // ==========================================
    // 1. CONFIGURATION
    // ==========================================

    const POLICY = 'ct-adaptive-2';

    const STAGES = ['pre', 'post', 'transfer'];

    const GAP_TEXT = {
        goal: 'Есептің мақсатын өз сөзіңмен түсіндір.',
        plan: 'Шешу қадамдарын ретімен жоспарла.',
        reason: 'Таңдаған тәсіліңді не үшін қолданғаныңды негізде.',
        check: 'Шешіміңді нақты мысалмен тексер.',
        revision: 'Қате болған қадамды анықтап, қайта қара.'
    };

    const obj = v =>
        v && typeof v === 'object' && !Array.isArray(v)
            ? v
            : {};

    const list = v => Array.isArray(v) ? v : [];

    const esc = v => escapeHTML(String(v ?? ''));

    const fmt = v =>
        v == null
            ? '—'
            : String(Math.round(v * 100) / 100);

    const teacherScore = v =>
        Number.isInteger(v) && v >= 0 && v <= 3;


    // ==========================================
    // 2. STUDENT DATA ACCESS
    // ==========================================

    function ownProgress() {

        if (
            CTProfile.role() !== 'student' ||
            !state.active
        ) {
            return null;
        }

        return state.students?.[state.active] || null;

    }


    // ==========================================
    // 3. RESEARCH PHASE CONTROL
    // ==========================================

    function phase(p) {

        if (!p || p.activeStage) {
            return 'locked';
        }

        const tests = obj(p.tests);

        if (tests.transfer) {
            return 'finished';
        }

        if (tests.pre && !tests.post) {
            return 'practice';
        }

        return 'locked';

    }


    // ==========================================
    // 4. VALID AI ASSESSMENT
    // ==========================================

    function validAI(m) {

        return (
            m?.role === 'assistant' &&
            m.source === 'ollama' &&
            m.policy === POLICY &&
            teacherScore(m.score) &&
            [
                'incorrect',
                'partial',
                'correct',
                'verified'
            ].includes(m.category)
        );

    }


    // ==========================================
    // 5. INDIVIDUAL TASK PROGRESS
    // ==========================================

    function taskProgress(p, task) {

        const log = list(
            obj(p.logs)[String(task.id)]
        );

        const last = log[log.length - 1];

        let rating = null;


        // Тек оқушының жауабынан кейін берілген
        // жарамды AI бағасын есепке алу.
        //
        // Fallback және жергілікті жауаптар
        // бағалау ретінде қолданылмайды.

        for (let i = log.length - 1; i > 0; i--) {

            if (
                validAI(log[i]) &&
                log[i - 1]?.role === 'user'
            ) {

                rating = log[i];

                break;

            }

        }


        return {

            id: task.id,

            skill: task.skill,

            title: task.title,

            done: list(p.completed).includes(task.id),

            attempts: log.filter(
                m => m?.role === 'user'
            ).length,

            score: rating
                ? rating.score
                : null,

            gap: rating?.gap || null,

            ready: Boolean(

                rating &&
                rating === last &&
                rating.category === 'verified' &&
                rating.score === 3 &&
                rating.completion_ready === true

            )

        };

    }


    // ==========================================
    // 6. COMPUTATIONAL THINKING SKILL PROGRESS
    // ==========================================

    function skillProgress(all, skill) {

        const items = all.filter(
            t => t.skill === skill.id
        );

        const rated = items.filter(
            t => t.score !== null
        );


        return {

            id: skill.id,

            title: skill.title,

            total: items.length,

            done: items.filter(
                t => t.done
            ).length,

            observed: rated.length,

            average: rated.length
                ? rated.reduce(
                    (n, t) => n + t.score,
                    0
                ) / rated.length
                : null,

            attempts: items.reduce(
                (n, t) => n + t.attempts,
                0
            ),

            support: items.some(
                t =>
                    !t.done &&
                    t.score !== null &&
                    t.score <= 1
            )

        };

    }


    // ==========================================
    // 7. ADAPTIVE RECOMMENDATION PRIORITY
    // ==========================================

    function priority(t) {

        // Аяқтауға дайын тапсырма

        if (t.ready) {
            return 0;
        }


        // Қосымша қолдауды қажет етеді

        if (t.score === 0 || t.score === 1) {
            return 1;
        }


        // Шешімді негіздеу және тексеру қажет

        if (t.score === 2) {
            return 2;
        }


        // Жоғары баға бар, бірақ аяқталмаған

        if (t.score === 3) {
            return 3;
        }


        // Бағалау деректері әлі жоқ

        return 4;

    }


    // ==========================================
    // 8. PERSONAL LEARNING PATH MODEL
    // ==========================================

    function build(p, skillList, taskList) {

        const all = taskList.map(
            t => taskProgress(p, t)
        );


        const bySkill = skillList.map(
            s => skillProgress(all, s)
        );


        // Аяқталмаған тапсырмаларды
        // жеке басымдық бойынша орналастыру.

        const next = all

            .filter(t => !t.done)

            .sort((a, b) =>

                priority(a) - priority(b) ||

                (a.score ?? 4) - (b.score ?? 4) ||

                a.id - b.id

            )[0] || null;


        return {

            all,

            bySkill,

            next,

            done: all.filter(
                t => t.done
            ).length,

            total: all.length,

            attempts: all.reduce(
                (n, t) => n + t.attempts,
                0
            )

        };

    }


    // ==========================================
    // 9. INDIVIDUAL LEARNING RECOMMENDATIONS
    // ==========================================

    function reason(t) {

        if (t.ready) {

            return (
                'AI аяқтауға дайын деп белгіледі. ' +
                'Тапсырманы аяқтау батырмасы арқылы бекіт.'
            );

        }


        if (t.score === null) {

            return (
                'Бұл тапсырманың жарамды AI бағасы әлі жоқ. ' +
                'Өз шешіміңді ұсынып көр.'
            );

        }


        // Adaptive AI Coach анықтаған
        // метакогнитивтік қиындықты пайдалану.

        const gap = Object.prototype.hasOwnProperty.call(
            GAP_TEXT,
            t.gap
        )
            ? GAP_TEXT[t.gap]
            : null;


        if (gap) {

            return gap;

        }


        if (t.score <= 1) {

            return (
                'Тақырыпты қайталап, ' +
                'шешіміңді толықтырып көр.'
            );

        }


        return (
            'Шешіміңді негіздеп, ' +
            'нақты мысалмен тексер.'
        );

    }


    // ==========================================
    // 10. LEARNING PROGRESS VISUALIZATION
    // ==========================================

    function bar(value, max) {

        const percent = max > 0

            ? Math.max(
                0,
                Math.min(100, 100 * value / max)
            )

            : 0;


        return `

            <div class="lp-track" aria-hidden="true">

                <div style="width:${percent}%"></div>

            </div>

        `;

    }


    // ==========================================
    // 11. INDIVIDUAL SKILL CARD
    // ==========================================

    function skillCard(s) {

        const status =

            s.total && s.done === s.total

                ? 'Практика аяқталған'

                : s.support

                    ? 'Қосымша қолдау ұсынылады'

                    : s.observed

                        ? 'Оқу жалғасуда'

                        : 'Бағалау дерегі жоқ';


        return `

            <article class="lp-card">

                <h3>
                    ${esc(s.title)}
                </h3>

                <p>
                    ${esc(status)}
                </p>

                ${bar(s.done, s.total)}

                <p>
                    Орындалды: ${s.done} / ${s.total}
                </p>

                <p>
                    AI алдын ала орташа бағасы:
                    ${fmt(s.average)} / 3
                </p>

                <p class="muted">

                    Бағасы бар тапсырма:
                    ${s.observed} / ${s.total}

                    · Жауаптар: ${s.attempts}

                </p>

                <button
                    type="button"
                    class="btn outline"
                    data-lesson="${esc(s.id)}"
                >

                    Теорияны қайталау

                </button>

            </article>

        `;

    }


    // ==========================================
    // 12. PERSONAL LEARNING PATH INTERFACE
    // ==========================================

    function practicePanel(p) {

        const d = build(
            p,
            skills,
            tasks
        );

        const next = d.next;


        // ======================================
        // NEXT RECOMMENDED TASK
        // ======================================

        const suggestion = next

            ? `

                <div class="lp-recommend">

                    <h3>

                        Келесі ұсынылатын тапсырма

                    </h3>

                    <strong>

                        №${next.id} · ${esc(next.title)}

                    </strong>

                    <p>

                        ${esc(reason(next))}

                    </p>

                    <div class="toolbar lp-actions">

                        <button
                            type="button"
                            class="btn primary"
                            data-task="${next.id}"
                        >

                            Тапсырмаға өту

                        </button>

                        <button
                            type="button"
                            class="btn outline"
                            data-lesson="${esc(next.skill)}"
                        >

                            Теорияны ашу

                        </button>

                    </div>

                </div>

            `

            : d.total > 0

                ? `

                    <div class="lp-recommend">

                        <h3>

                            Барлық практикалық
                            тапсырма орындалды

                        </h3>

                        <p>

                            Енді қорытынды диагностиканы
                            өздігінен орында.

                        </p>

                        <button
                            type="button"
                            class="btn primary"
                            data-page="diagnostics"
                        >

                            Диагностикаға өту

                        </button>

                    </div>

                `

                : '<p>Оқу материалдары қолжетімсіз.</p>';


        // ======================================
        // STUDENT LEARNING DASHBOARD
        // ======================================

        return `

            <section
                class="panel"
                id="ctLearningPath"
            >

                <span class="eyebrow">

                    PERSONAL LEARNING PATH

                </span>

                <h2>

                    Жеке оқу траекториям

                </h2>

                <p>

                    Тапсырмалар мен соңғы жарамды
                    AI бағаларына негізделген
                    оқу ұсыныстары.

                </p>

                ${bar(d.done, d.total)}

                <p>

                    <strong>

                        ${d.done} / ${d.total}

                    </strong>

                    практикалық тапсырма аяқталды

                    · ${d.attempts} жауап

                </p>


                ${suggestion}


                <div class="lp-grid">

                    ${d.bySkill.map(skillCard).join('')}

                </div>


                <p class="muted">

                    AI орташа бағасы — әр тапсырманың
                    соңғы жарамды AI бағаларының орташа мәні.

                    Бұл диагностикалық балл немесе
                    дағдыны толық меңгерудің дәлелі емес.

                    Тренажер нәтижелері әзірге
                    есепке кірмейді.

                    Ұсыныс міндетті емес.

                </p>

            </section>

        `;

    }


    // ==========================================
    // 13. DIAGNOSTIC RATING VALIDATION
    // ==========================================

    function diagnosticRatings(p, stage) {

        const r = obj(p.tests)[stage]?.ratings;


        return (

            Array.isArray(r) &&

            r.length === 5 &&

            r.every(teacherScore)

        )

            ? r

            : null;

    }


    // ==========================================
    // 14. PERSONAL DEVELOPMENT ANALYSIS
    // ==========================================

    function resultRows(p, skillList) {

        const ratings = STAGES.map(
            s => diagnosticRatings(p, s)
        );


        const ids = [

            'decomposition',

            'pattern',

            'abstraction',

            'algorithm',

            'debugging'

        ];


        return ids.map((id, i) => {

            const values = ratings.map(
                r => r ? r[i] : null
            );


            const gain =

                values[0] !== null &&

                values[1] !== null

                    ? values[1] - values[0]

                    : null;


            return [

                skillList.find(
                    s => s.id === id
                )?.title || id,

                ...values,

                gain

            ];

        });

    }


    // ==========================================
    // 15. DIAGNOSTIC DEVELOPMENT INTERFACE
    // ==========================================

    function resultPanel(p) {

        const rows = resultRows(
            p,
            skills
        );


        return `

            <section
                class="panel"
                id="ctLearningPathResults"
            >

                <span class="eyebrow">

                    PERSONAL DEVELOPMENT

                </span>

                <h2>

                    Жеке даму динамикам

                </h2>

                <p>

                    Мұғалім бағалаған
                    диагностикалық нәтижелер.

                    Әр дағды 0–3 балл
                    аралығында бағаланады.

                </p>


                <div class="lp-table">

                    <table>

                        <thead>

                            <tr>

                                ${[
                                    'Дағды',
                                    'Pre',
                                    'Post',
                                    'Transfer',
                                    'Өзгеріс'
                                ].map(t => `

                                    <th scope="col">

                                        ${esc(t)}

                                    </th>

                                `).join('')}

                            </tr>

                        </thead>


                        <tbody>

                            ${rows.map(r => `

                                <tr>

                                    <th scope="row">

                                        ${esc(r[0])}

                                    </th>

                                    ${r.slice(1).map(v => `

                                        <td>

                                            ${fmt(v)}

                                        </td>

                                    `).join('')}

                                </tr>

                            `).join('')}

                        </tbody>

                    </table>

                </div>


                <p class="muted">

                    Өзгеріс = Post − Pre.

                    Сызықша — бағаланбаған
                    немесе жарамсыз нәтиже.

                    Бұл жеке диагностикалық динамика;
                    AI әсерінің себептік дәлелі емес.

                </p>

            </section>

        `;

    }


    // ==========================================
    // 16. PAGE INTEGRATION
    // ==========================================

    function afterHeading(html, panel) {

        if (!panel) {

            return html;

        }


        // Бұрынғы тақырыптан кейін
        // жаңа модульді орналастыру.

        const pattern =
            /<div class="page-heading">[\s\S]*?<\/div>/;


        if (!pattern.test(html)) {

            return html + panel;

        }


        return html.replace(

            pattern,

            match => match + panel

        );

    }


    // ==========================================
    // 17. LEARNING PATH DESIGN
    // ==========================================

    function installStyles() {

        if (
            document.getElementById(
                'ctLearningPathStyles'
            )
        ) {

            return;

        }


        const style = document.createElement(
            'style'
        );


        style.id = 'ctLearningPathStyles';


        style.textContent = `

            #ctLearningPath,
            #ctLearningPathResults {

                margin-bottom: 20px;

            }


            /* Five skill cards */

            .lp-grid {

                display: grid;

                grid-template-columns:
                    repeat(
                        auto-fit,
                        minmax(min(100%,230px),1fr)
                    );

                gap: 12px;

                margin: 16px 0;

            }


            .lp-card {

                border: 1px solid #dbe2e7;

                border-radius: 12px;

                padding: 14px;

                display: grid;

                gap: 8px;

            }


            .lp-card h3,
            .lp-card p {

                margin: 0;

            }


            .lp-card h3 {

                font-size: 16px;

            }


            .lp-card .btn {

                justify-self: start;

                white-space: normal;

            }


            /* Adaptive recommendation */

            .lp-recommend {

                border: 1px solid #b4d9cf;

                border-left: 4px solid #187b68;

                border-radius: 10px;

                padding: 15px;

                margin: 16px 0;

            }


            .lp-recommend h3 {

                margin: 0 0 8px;

            }


            .lp-recommend p {

                margin: 8px 0;

            }


            /* Progress visualization */

            .lp-track {

                height: 9px;

                background: #e7ebef;

                border-radius: 6px;

                overflow: hidden;

                margin: 8px 0;

            }


            .lp-track > div {

                height: 100%;

                background: #187b68;

                border-radius: 6px;

            }


            /* Learning action buttons */

            .lp-actions {

                display: flex;

                flex-wrap: wrap;

                gap: 8px;

            }


            /* Diagnostic results table */

            .lp-table {

                overflow-x: auto;

                margin: 14px 0;

            }


            .lp-table table {

                width: 100%;

                border-collapse: collapse;

            }


            .lp-table th,
            .lp-table td {

                padding: 10px;

                border-bottom: 1px solid #dbe2e7;

                text-align: left;

            }

        `;


        document.head.appendChild(style);

    }


    // ==========================================
    // 18. MAIN APPLICATION INTEGRATION
    // ==========================================

    const oldInit = CTProfile.init;


    let installed = false;


    CTProfile.init = function (...args) {

        const result = oldInit.apply(

            this,

            args

        );


        if (installed) {

            return result;

        }


        installed = true;


        const home = renderers.home;


        const results = renderers.results;


        // ======================================
        // STUDENT HOME PAGE
        // ======================================

        renderers.home = function (...args) {

            const html = home.apply(

                this,

                args

            );


            const p = ownProgress();


            return (

                phase(p) === 'practice' &&

                CTProfile.canOpen('coach') &&

                CTProfile.canOpen('theory')

            )

                ? afterHeading(

                    html,

                    practicePanel(p)

                )

                : html;

        };


        // ======================================
        // STUDENT FINAL RESULTS
        // ======================================

        renderers.results = function (...args) {

            const html = results.apply(

                this,

                args

            );


            const p = ownProgress();


            return (

                phase(p) === 'finished' &&

                CTProfile.canOpen('results')

            )

                ? afterHeading(

                    html,

                    resultPanel(p)

                )

                : html;

        };


        installStyles();


        return result;

    };

})();