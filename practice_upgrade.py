from pathlib import Path
from datetime import datetime
import shutil
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parent
BACKEND = ROOT / 'app.py'
FRONTEND = ROOT / 'app.js'
MARK = 'CT_PRACTICE_WORK_V1'


# ==========================================
# 1. BACKEND — STUDENT PRACTICAL WORK
# ==========================================

ROUTES = '''
                # CT_PRACTICE_WORK_V1

                if path == '/api/practice-submit':

                    require(role == 'student')

                    p = D.get_progress(db, code)

                    require(
                        p is not None,
                        'Профиль табылмады.',
                        404
                    )

                    require(
                        practice(p),
                        'Практика кезеңі жабық.',
                        403
                    )

                    require(
                        code not in AI_PENDING,
                        'AI сұранысы аяқталмаған.',
                        409
                    )

                    i = task_id(body)

                    answer = string(
                        body.get('answer'),
                        4000
                    )

                    works = p.setdefault(
                        'practice_work',
                        {}
                    )

                    require(
                        str(i) not in works,
                        'Жұмыс бұрын тапсырылған.',
                        409
                    )

                    works[str(i)] = {
                        'answer': answer,
                        'submitted_at': now(),
                        'rating': None,
                        'feedback': '',
                        'reviewed_at': None
                    }

                    if i not in p['completed']:
                        p['completed'].append(i)

                    D.put_progress(db, code, p)

                    db.commit()

                    return self.output({
                        'state': D.scoped_snapshot(db, u)
                    })


                # ==================================
                # TEACHER PRACTICAL ASSESSMENT
                # ==================================

                if path == '/api/practice-review':

                    require(role == 'teacher')

                    target = string(
                        body.get('code'),
                        12
                    ).upper()

                    require(
                        D.teacher_owns_student(
                            db,
                            code,
                            target
                        ),
                        'Оқушы табылмады немесе рұқсат жоқ.',
                        404
                    )

                    i = task_id(body)

                    rating = body.get('rating')

                    require(
                        type(rating) is int
                        and 0 <= rating <= 3,
                        'Балл 0–3 аралығында болуы керек.',
                        400
                    )

                    feedback = body.get(
                        'feedback',
                        ''
                    )

                    require(
                        isinstance(feedback, str)
                        and len(feedback.strip()) <= 2000,
                        'Кері байланыс көлемі жарамсыз.',
                        400
                    )

                    p = D.get_progress(db, target)

                    require(
                        p is not None,
                        'Профиль табылмады.',
                        404
                    )

                    work = p.get(
                        'practice_work',
                        {}
                    ).get(str(i))

                    require(
                        work is not None,
                        'Жұмыс табылмады.',
                        404
                    )

                    work.update(
                        rating=rating,
                        feedback=feedback.strip(),
                        reviewed_at=now()
                    )

                    D.put_progress(db, target, p)

                    db.commit()

                    return self.output({
                        'state': D.scoped_snapshot(db, u)
                    })

'''


# ==========================================
# 2. FRONTEND — PRACTICAL WORK INTERFACE
# ==========================================

JS = r'''
/* CT_PRACTICE_WORK_V1 */

(() => {

    "use strict";

    const esc = escapeHTML;

    const drafts = new Map();


    /* ======================================
       INTERFACE STYLES
    ====================================== */

    const style = document.createElement("style");

    style.textContent = `

        .pw-box {
            margin: 18px 0;
            padding: 20px;
            border: 1px solid #d9d4ef;
            border-radius: 14px;
            background: #fff;
            min-width: 0;
        }

        .pw-box h3 {
            color: #51449c;
            margin: 0 0 10px;
        }

        .pw-box p {
            line-height: 1.65;
            margin: 8px 0;
        }

        .pw-box textarea {
            display: block;
            width: 100%;
            box-sizing: border-box;
            min-height: 150px;
            padding: 12px;
            margin: 10px 0;
            resize: vertical;
            line-height: 1.6;
        }

        .pw-text {
            white-space: pre-wrap;
            overflow-wrap: anywhere;
            background: #f6f5fb;
            padding: 14px;
            border-radius: 9px;
            line-height: 1.6;
            margin: 12px 0;
        }

        .pw-record {
            border: 1px solid #e1dfed;
            padding: 14px;
            margin: 12px 0;
            border-radius: 11px;
        }

        .pw-record summary {
            cursor: pointer;
            line-height: 1.6;
        }

        .pw-grade {
            display: flex;
            align-items: center;
            gap: 10px;
            flex-wrap: wrap;
            margin: 10px 0;
        }

        .pw-grade select {
            min-width: 90px;
        }

        .pw-help-form {
            padding: 14px;
        }

        .pw-help-form textarea {
            min-height: 85px;
            max-height: 220px;
        }

        .coach-layout .message .bubble {
            min-height: 0 !important;
            height: auto !important;
            padding: 12px 15px !important;
            white-space: normal !important;
            text-align: left !important;
        }

        .coach-layout .message .bubble
        > div:not(.ct-thinking) {
            margin: 0;
        }

        .pw-status {
            color: #187b68;
            font-weight: 600;
        }

    `;

    document.head.appendChild(style);


    /* ======================================
       HELPER FUNCTIONS
    ====================================== */

    function dateText(value) {

        if (!value) return "—";

        const d = new Date(value);

        return Number.isNaN(d.getTime())

            ? String(value)

            : d.toLocaleString("kk-KZ");

    }


    function draftKey(taskId) {

        return String(state.active) + ":" + taskId;

    }


    function practiceOpen(p) {

        return Boolean(

            p.tests?.pre

            && !p.tests?.post

            && !p.activeStage

        );

    }


    /* ======================================
       3. STUDENT INDEPENDENT WORK
    ====================================== */

    function workPanel(task) {

        const p = student();

        const work = p.practice_work?.[task.id];


        /* SUBMITTED WORK */

        if (work) {

            return `

                <section
                    class="pw-box"
                    id="pwStudent"
                >

                    <h3>
                        Оқушының жеке жұмысы
                    </h3>

                    <p class="pw-status">
                        ✓ Мұғалімге тапсырылды
                    </p>

                    <small>
                        Уақыты:
                        ${esc(dateText(work.submitted_at))}
                    </small>

                    <div class="pw-text">
                        ${esc(work.answer)}
                    </div>

                    <p>

                        <strong>Бағасы:</strong>

                        ${work.rating == null

                            ? "Бағалау күтілуде"

                            : esc(work.rating) + "/3"

                        }

                    </p>

                    ${work.feedback ? `

                        <p>

                            <strong>
                                Мұғалімнің кері байланысы
                            </strong>

                        </p>

                        <div class="pw-text">
                            ${esc(work.feedback)}
                        </div>

                    ` : ""}

                    <button

                        type="button"

                        class="btn secondary"

                        id="pwRefresh"

                    >

                        Нәтижені жаңарту

                    </button>

                </section>

            `;

        }


        /* NEW INDEPENDENT ANSWER */

        const disabled =

            !practiceOpen(p)

            ||

            Boolean(coachPending);


        return `

            <section
                class="pw-box"
                id="pwStudent"
            >

                <h3>
                    1. Оқушының жеке жұмысы
                </h3>

                <p>

                    Тапсырманың шешімін, негіздемесін
                    және тексеру нәтижесін жаз.

                    AI-ға сұрақ қою міндетті емес.

                </p>


                <form

                    id="pwSubmit"

                    data-task="${task.id}"

                >

                    <label for="pwAnswer">

                        Менің тапсырмаға жауабым

                    </label>

                    <textarea

                        id="pwAnswer"

                        name="answer"

                        rows="7"

                        maxlength="4000"

                        placeholder="Шешу жолым:&#10;Негіздемем:&#10;Тексеру нәтижем:"

                        ${disabled ? "disabled" : "required"}

                    >${esc(drafts.get(draftKey(task.id)) || "")}</textarea>


                    <button

                        class="btn primary"

                        type="submit"

                        ${disabled ? "disabled" : ""}

                    >

                        Мұғалімге тапсыру

                    </button>

                    <p class="muted">

                        Тапсырғаннан кейін осы жауап
                        сақталады және мұғалімге көрінеді.

                    </p>

                </form>

            </section>

        `;

    }


    /* ======================================
       4. SEPARATE AI ASSISTANT
    ====================================== */

    function mountCoach() {

        if (CTProfile.role() !== "student") {

            return;

        }


        const task =

            tasks.find(t => t.id === selectedTask)

            ||

            tasks[0];


        if (!task) return;


        const panel = app.querySelector(

            ".coach-task-title"

        )?.closest("section.panel");


        const chat = app.querySelector(
            ".chat-panel"
        );


        const helper = app.querySelector(
            "#coachForm"
        );


        if (

            !panel

            ||

            !chat

            ||

            !helper

            ||

            app.querySelector("#pwStudent")

        ) {

            return;

        }


        // AI формасындағы артық бөлімдерді алып тастау.

        helper.querySelectorAll(

            ".ct-current, .ct-current-question, h3, details"

        ).forEach(el => el.remove());


        helper.classList.remove("ct-answer");

        helper.classList.add("pw-help-form");


        const label = helper.querySelector(

            'label[for="coachAnswer"]'

        );


        if (label) {

            label.textContent =

                "2. AI көмекшіге сұрағың";

        }


        const input = helper.querySelector(
            "#coachAnswer"
        );


        if (input) {

            input.placeholder =

                "Қай қадамды түсінбедім? AI-ға сұрағым...";

            input.rows = 3;

        }


        const send = helper.querySelector(

            'button[type="submit"]'

        );


        if (send && !coachPending) {

            send.textContent =

                "AI-ға сұрақ жіберу";

        }


        // AI диалогын жеке панельге орналастыру.

        chat.appendChild(helper);


        const heading = chat.querySelector(
            ".chat-header h3"
        );


        if (heading) {

            heading.textContent =

                "AI көмекші — жеке кеңес";

        }


        panel.querySelectorAll(

            'a[href="#coachAnswer"]'

        ).forEach(a => {

            a.href = "#pwStudent";

            a.textContent =

                "Өз жауабыңды жазуға өту ↓";

        });


        // AI бағасына тәуелді бұрынғы аяқтау батырмасы.

        app.querySelectorAll(

            "[data-complete]"

        ).forEach(b => {

            const section = b.closest("section.panel");

            if (

                section

                && section !== panel

                && !section.contains(chat)

            ) {

                section.remove();

            } else {

                b.remove();

            }

        });


        // Жеке жауап өрісін тапсырманың астына қосу.

        panel.insertAdjacentHTML(

            "beforeend",

            workPanel(task)

        );


        // Диалогтағы артық бос орындарды түзету.

        app.querySelectorAll(

            ".message .bubble > div"

        ).forEach(el => {

            if (

                !el.children.length

                &&

                !el.classList.contains("ct-thinking")

            ) {

                el.textContent = el.textContent.trim();

            }

        });


        const msg = chat.querySelector("#messages");


        if (msg) {

            msg.scrollTop = msg.scrollHeight;

        }

    }


    /* ======================================
       5. TEACHER — RECEIVED PRACTICAL WORK
    ====================================== */

    function mountTeacher() {

        if (

            CTProfile.role() !== "teacher"

            ||

            app.querySelector("#pwTeacher")

        ) {

            return;

        }


        const records = [];


        for (

            const [code, p]

            of Object.entries(state.students || {})

        ) {

            for (

                const [id, work]

                of Object.entries(p.practice_work || {})

            ) {

                const task = tasks.find(

                    t => t.id === Number(id)

                );


                if (task) {

                    records.push({

                        code,

                        p,

                        task,

                        work

                    });

                }

            }

        }


        records.sort(

            (a, b) => String(b.work.submitted_at)

                .localeCompare(

                    String(a.work.submitted_at)

                )

        );


        const html = `

            <section

                class="pw-box"

                id="pwTeacher"

            >

                <h3>

                    Оқушылардың тапсырған
                    практикалық жұмыстары

                </h3>


                <p>

                    Тапсырылғаны: ${records.length}

                    ·

                    Бағаланбағаны:

                    ${records.filter(

                        r => r.work.rating == null

                    ).length}

                </p>


                <button

                    type="button"

                    class="btn secondary"

                    id="pwRefresh"

                >

                    Жауаптарды жаңарту

                </button>


                ${records.length ? records.map(

                    ({code, p, task, work}) => `

                        <details class="pw-record">

                            <summary>

                                <strong>

                                    ${esc(code)}

                                    ·

                                    ${esc(task.title)}

                                </strong>

                                ·

                                ${work.rating == null

                                    ? "Жаңа жұмыс"

                                    : esc(work.rating) + "/3"

                                }

                                ·

                                ${esc(dateText(work.submitted_at))}

                            </summary>


                            <p>

                                <strong>

                                    Оқушының жеке жауабы

                                </strong>

                            </p>


                            <div class="pw-text">

                                ${esc(work.answer)}

                            </div>


                            <details>

                                <summary>

                                    AI көмекшімен
                                    диалог тарихы

                                </summary>


                                ${(p.logs?.[task.id] || []).map(

                                    m => `

                                        <div class="pw-text">

                                            <strong>

                                                ${m.role === "user"

                                                    ? "Оқушы"

                                                    : "AI"

                                                }

                                            </strong>

                                            ·

                                            ${esc(m.source || "")}

                                            ${esc(m.text)}

                                        </div>

                                    `

                                ).join("") ||

                                    "<p>AI көмекші пайдаланылмаған.</p>"

                                }

                            </details>


                            <form

                                class="pw-review"

                                data-code="${esc(code)}"

                                data-task="${task.id}"

                            >

                                <div class="pw-grade">

                                    <label>

                                        Практикалық баға

                                    </label>


                                    <select

                                        name="rating"

                                        required

                                    >

                                        <option value="">

                                            Балл таңдаңыз

                                        </option>


                                        ${[0, 1, 2, 3].map(n => `

                                            <option

                                                value="${n}"

                                                ${work.rating === n

                                                    ? "selected"

                                                    : ""

                                                }

                                            >

                                                ${n}/3

                                            </option>

                                        `).join("")}

                                    </select>

                                </div>


                                <label>

                                    Оқушыға кері байланыс

                                </label>


                                <textarea

                                    name="feedback"

                                    maxlength="2000"

                                    rows="3"

                                >${esc(work.feedback || "")}</textarea>


                                <button

                                    class="btn primary"

                                    type="submit"

                                >

                                    Бағалауды сақтау

                                </button>

                            </form>

                        </details>

                    `

                ).join("") :

                    "<p>Әзірге тапсырылған жұмыс жоқ.</p>"

                }


                <p class="muted">

                    Практикалық баға Pre-test, Post-test

                    және Transfer балдарына қосылмайды.

                </p>

            </section>

        `;


        const heading = app.querySelector(
            ".page-heading"
        );


        if (heading) {

            heading.insertAdjacentHTML(

                "afterend",

                html

            );

        } else {

            app.insertAdjacentHTML(

                "afterbegin",

                html

            );

        }

    }


    /* ======================================
       6. PRESERVE EXISTING APPLICATION
    ====================================== */

    const originalRender = render;


    render = function (...args) {

        const result = originalRender.apply(

            this,

            args

        );


        if (

            !CTProfile.role()

            ||

            !CTProfile.canOpen(currentPage)

        ) {

            return result;

        }


        if (currentPage === "coach") {

            mountCoach();

        }


        if (currentPage === "teacher") {

            mountTeacher();

        }


        return result;

    };


    /* ======================================
       7. KEEP STUDENT DRAFT WHILE USING AI
    ====================================== */

    document.addEventListener("input", event => {

        if (event.target.id === "pwAnswer") {

            const form = event.target.closest(

                "#pwSubmit"

            );


            if (form) {

                drafts.set(

                    draftKey(Number(form.dataset.task)),

                    event.target.value

                );

            }

        }

    });


    /* ======================================
       8. SUBMIT WORK AND TEACHER FEEDBACK
    ====================================== */

    document.addEventListener("submit", event => {

        const form = event.target;


        const isWork = form.id === "pwSubmit";

        const isReview = form.classList.contains(

            "pw-review"

        );


        if (!isWork && !isReview) return;


        event.preventDefault();

        event.stopImmediatePropagation();


        if (busy) {

            return notify(

                "Басқа сұраныс өңделіп жатыр."

            );

        }


        const button = form.querySelector(

            'button[type="submit"]'

        );


        action(async () => {


            /* STUDENT SENDS INDEPENDENT ANSWER */

            if (isWork) {

                if (CTProfile.role() !== "student") {

                    return;

                }


                const task = Number(

                    form.dataset.task

                );


                const answer = form.elements.answer

                    .value.trim();


                if (!answer) {

                    throw new Error(

                        "Жауабыңды жаз."

                    );

                }


                if (!window.confirm(

                    "Жұмысты мұғалімге тапсырасың ба?"

                )) {

                    return;

                }


                setState(

                    await api(

                        "practice-submit",

                        {

                            task,

                            answer

                        }

                    )

                );


                drafts.delete(draftKey(task));

                coachRetry = null;


                render();


                notify(

                    "Жұмысың мұғалімге тапсырылды."

                );


            /* TEACHER GRADES THE ANSWER */

            } else {

                if (CTProfile.role() !== "teacher") {

                    return;

                }


                const value = form.elements.rating.value;


                if (value === "") {

                    throw new Error(

                        "Балл таңдаңыз."

                    );

                }


                setState(

                    await api(

                        "practice-review",

                        {

                            code: form.dataset.code,

                            task: Number(form.dataset.task),

                            rating: Number(value),

                            feedback:

                                form.elements.feedback.value

                        }

                    )

                );


                render();


                notify(

                    "Практикалық баға сақталды."

                );

            }

        }, button);

    }, true);


    /* ======================================
       9. REFRESH RECEIVED ANSWERS
    ====================================== */

    document.addEventListener("click", event => {

        const button = event.target.closest(

            "#pwRefresh"

        );


        if (!button) return;


        event.preventDefault();

        event.stopImmediatePropagation();


        if (busy) return;


        action(async () => {

            setState(await api("state"));


            if (CTProfile.role() === "teacher") {

                await refreshTeacher();

            }


            render();


            notify(

                "Жауаптар жаңартылды."

            );

        }, button);

    }, true);

})();

/* END OF PRACTICAL WORK UPDATE */

'''


# ==========================================
# 3. SAFE FILE UPDATE
# ==========================================

def once(text, old, new):

    if text.count(old) != 1:

        raise SystemExit(
            'Файл нұсқасы сәйкес емес. '
            'Ештеңе өзгертілмеді: '
            + old[:60]
        )

    return text.replace(old, new, 1)


def main():

    if (
        not BACKEND.is_file()
        or not FRONTEND.is_file()
    ):

        raise SystemExit(
            'Бұл файлды app.py және app.js '
            'тұрған папкаға сақтаңыз.'
        )


    py = BACKEND.read_text(
        encoding='utf-8-sig'
    )

    js = FRONTEND.read_text(
        encoding='utf-8-sig'
    )


    if MARK in py or MARK in js:

        raise SystemExit(
            'Жаңарту бұрын енгізілген немесе '
            'жартылай енгізілген. '
            'Файлдарды тексеріңіз.'
        )


    # Серверге жаңа сұраныстар қосу.

    anchor = "                if path == '/api/logout':"

    py = once(
        py,
        anchor,
        ROUTES + anchor
    )


    # AI бағасын тапсырма аяқтаудың
    # міндетті шарты ретінде алып тастау.

    py = once(
        py,
        'AI.can_complete(log),',
        "str(i) in p.get('practice_work', {}),"
    )


    py = once(
        py,
        "'Кемінде екі мазмұнды жауап беріп, '\n"
        "                            'шешіміңді негізде және тексер. '\n"
        "                            'Нақты AI талдауы қажет.',",

        "'Алдымен жеке жұмысыңды мұғалімге тапсыр.',"
    )


    # AI диалогын жеке көмек ретінде белгілеу.

    py = once(
        py,
        "'text': answer,\n\n"
        "                        'at': answer_at",

        "'text': answer,\n"
        "                        'purpose': 'help',\n"
        "                        'at': answer_at"
    )


    py = once(
        py,
        "**result,\n\n"
        "                        'at': now()",

        "**result,\n"
        "                        'purpose': 'help',\n"
        "                        'score': None,\n"
        "                        'completion_ready': False,\n"
        "                        'at': now()"
    )


    # Бұрынғы JavaScript кодын сақтау.

    js += '\n' + JS + '\n'


    # Python синтаксисін тексеру.

    compile(
        py,
        str(BACKEND),
        'exec'
    )


    # Node.js орнатылған болса,
    # JavaScript синтаксисін тексеру.

    if shutil.which('node'):

        with tempfile.TemporaryDirectory() as temp:

            check = Path(temp) / 'app.js'

            check.write_text(
                js,
                encoding='utf-8'
            )

            subprocess.run(
                ['node', '--check', str(check)],
                check=True
            )


    # Резервтік көшірме.

    backup = ROOT / (
        'practice_backup_' +
        datetime.now().strftime(
            '%Y%m%d_%H%M%S_%f'
        )
    )

    backup.mkdir()


    for p in (BACKEND, FRONTEND):

        shutil.copy2(
            p,
            backup / p.name
        )


    try:

        BACKEND.write_text(
            py,
            encoding='utf-8'
        )

        FRONTEND.write_text(
            js,
            encoding='utf-8'
        )

    except Exception:

        for p in (BACKEND, FRONTEND):

            shutil.copy2(
                backup / p.name,
                p
            )

        raise


    print(
        'Жаңарту сақталды. '
        'Резервтік көшірме:',
        backup.name
    )


if __name__ == '__main__':

    main()