/* CT COACH v8.1 — INTELLIGENT TEACHER WORKSPACE */

const CTProfile = (() => {
    let activeRole = null;
    let chosenRole = null;
    let code = null;
    let mode = "login";

    const diagnosticDrafts = new Map();
    const el = id => document.getElementById(id);

    const submitButton = () =>
        el("roleForm").querySelector("button[type=submit]");

    function canOpen(page) {
        if (activeRole === "teacher") {
            return ["teacher", "theory", "tasks", "research"].includes(page);
        }

        if (activeRole !== "student") return false;

        const p = student();

        if (p.activeStage) {
            return ["home", "diagnostics"].includes(page);
        }

        if (!p.tests.pre || p.tests.post) {
            return ["home", "diagnostics", "results"].includes(page);
        }

        return [
            "home", "theory", "tasks", "coach",
            "diagnostics", "results"
        ].includes(page);
    }

    function sync() {
        if (!activeRole) return;

        if (activeRole === "student") {
            for (const key of diagnosticDrafts.keys()) {
                if (student().tests[key]) {
                    diagnosticDrafts.delete(key);
                }
            }
        }

        document.querySelectorAll(".nav-item").forEach(b => {
            const visible = activeRole === "teacher"
                ? canOpen(b.dataset.page)
                : [
                    "home", "theory", "tasks",
                    "coach", "diagnostics", "results"
                ].includes(b.dataset.page);

            const locked = visible && !canOpen(b.dataset.page);

            b.hidden = !visible;
            b.classList.toggle("ct-locked", locked);
            b.setAttribute("aria-disabled", String(locked));
            b.title = locked ? lockReason() : "";

            b.querySelector(".ct-lock")?.remove();

            if (locked) {
                b.insertAdjacentHTML(
                    "beforeend",
                    '<span class="ct-lock" aria-hidden="true">🔒</span>'
                );
            }
        });

        el("profileName").textContent = code;

        const teacher = activeRole === "teacher";

        document.querySelector(".profile-text small").textContent =
            teacher ? "Мұғалім профилі" : "Оқушы профилі";

        const labels = document.querySelectorAll(".menu-label");

        labels[0].textContent = teacher
            ? "ОҚУ МАТЕРИАЛДАРЫ"
            : "ОҚУ КЕҢІСТІГІ";

        labels[1].hidden = !teacher;

        el("profileButton").title = "Жеке профильді ашу";
        el("ctProfileCode").textContent = code;

        el("ctProfileRole").textContent = teacher
            ? "Мұғалім профилі"
            : "Оқушы профилі";
    }


    /* ======================================
       AUTHENTICATION INTERFACE
    ====================================== */

    function addRegistrationUI() {
        el("loginError").insertAdjacentHTML("beforebegin", `
            <div id="registerConfirmGroup" hidden>
                <label for="confirmPassword">
                    Құпиясөзді қайталаңыз
                </label>

                <input
                    type="password"
                    id="confirmPassword"
                    maxlength="128"
                    autocomplete="new-password"
                    disabled
                >
            </div>

            <div id="teacherInviteGroup" hidden>
                <label for="teacherInvite">
                    Мұғалімнің тіркелу рұқсат коды
                </label>

                <input
                    type="password"
                    id="teacherInvite"
                    maxlength="128"
                    autocomplete="off"
                    disabled
                >
            </div>
        `);

        submitButton().insertAdjacentHTML("afterend", `
            <button
                type="button"
                id="switchAuthMode"
                class="btn outline"
                style="width:100%;margin-top:12px"
            ></button>
        `);

        for (const [id, role] of [
            ["selectStudent", "student"],
            ["selectTeacher", "teacher"]
        ]) {
            const button = document.createElement("button");

            button.type = "button";
            button.className = "btn outline";
            button.style.cssText = "width:100%;margin-top:10px";

            button.textContent = role === "teacher"
                ? "Мұғалім ретінде тіркелу"
                : "Оқушы ретінде тіркелу";

            button.id = role === "teacher"
                ? "registerTeacher"
                : "registerStudent";

            button.onclick = () => choose(role, "register");

            el(id).insertAdjacentElement("afterend", button);
        }

        el("switchAuthMode").onclick = () => {
            if (!busy) {
                choose(
                    chosenRole,
                    mode === "login" ? "register" : "login"
                );
            }
        };
    }


    function selection() {
        chosenRole = null;
        mode = "login";

        el("roleSelection").hidden = false;
        el("roleLoginForm").hidden = true;
        el("loginError").textContent = "";

        for (const id of [
            "participantCode",
            "password",
            "confirmPassword",
            "teacherInvite"
        ]) {
            el(id).value = "";
        }
    }


    function choose(role, nextMode = "login") {
        if (busy) return;

        chosenRole = role;
        mode = nextMode;

        const teacher = role === "teacher";
        const register = mode === "register";

        el("roleSelection").hidden = true;
        el("roleLoginForm").hidden = false;

        el("loginTitle").textContent = register
            ? teacher
                ? "Мұғалімді тіркеу"
                : "Оқушыны тіркеу"
            : teacher
                ? "Мұғалім кабинеті"
                : "Оқушы кабинеті";

        el("loginDescription").textContent = register
            ? teacher
                ? "Жаңа T кодын, құпиясөзді және терминалдағы рұқсат кодын енгізіңіз."
                : "Жаңа ST кодын, жеке құпиясөзіңізді және мұғалім берген сынып кодын енгізіңіз."
            : "Өзіңіздің профиль кодыңызды және құпиясөзіңізді енгізіңіз.";

        el("participantCode").placeholder = teacher
            ? register ? "T-002" : "T-001"
            : "ST-001";

        el("participantCode").value = "";

        for (const id of [
            "password",
            "confirmPassword",
            "teacherInvite"
        ]) {
            el(id).value = "";
        }

        el("password").minLength = register ? 10 : 0;

        el("password").autocomplete = register
            ? "new-password"
            : "current-password";

        el("registerConfirmGroup").hidden = !register;
        el("confirmPassword").disabled = !register;
        el("confirmPassword").required = register;

        el("teacherInviteGroup").hidden = !(register && teacher);
        el("teacherInvite").disabled = !(register && teacher);
        el("teacherInvite").required = register && teacher;

        el("loginError").textContent = "";

        el("formIcon").innerHTML = icon(teacher ? "users" : "book");

        el("formIcon").style.background = teacher
            ? "#e5f5ef"
            : "#eeebff";

        el("formIcon").style.color = teacher
            ? "#187b68"
            : "#6350c9";

        submitButton().style.background = teacher
            ? "#187b68"
            : "#6350c9";

        submitButton().textContent = register
            ? "Тіркелу"
            : "Платформаға кіру →";

        el("switchAuthMode").textContent = register
            ? "Аккаунтым бар — кіру"
            : "Аккаунтым жоқ — тіркелу";

        document.querySelector(".login-info").textContent =
            register && teacher
                ? "Рұқсат кодын тек зерттеуге жауапты мұғалімдерге беріңіз. Әр мұғалім өзінің сыныптарын басқарады."
                : "Зерттеу кодын қолданыңыз. Аты-жөніңізді немесе басқа жеке деректерді енгізбеңіз.";

        el("participantCode").focus();
    }


    /* ======================================
       SESSION AND PROFILE
    ====================================== */

    function guest() {
        closeMenu();
        diagnosticDrafts.clear();

        activeRole = null;
        code = null;

        state = {
            active: null,
            students: {}
        };

        newCredential = null;
        analysisData = null;
        selectedStage = null;
        selectedLesson = null;
        selectedTask = 1;

        modelStatus = {
            ready: false,
            model: "qwen3:4b"
        };

        Object.values(stages).forEach(s => {
            s.questions = [];
        });

        document.body.dataset.role = "guest";

        el("sidebar").hidden = true;
        el("sidebar").classList.remove("open");

        document.querySelector(".workspace").hidden = true;

        el("app").replaceChildren();
        el("roleScreen").hidden = false;

        selection();
        window.scrollTo(0, 0);
    }


    async function logout() {
        if (busy) return;

        busy = true;
        el("ctLogout").disabled = true;

        try {
            await api("logout", {});
            guest();

        } catch (err) {
            if (err.status === 401) {
                guest();
            } else {
                notify(err.message);
            }

        } finally {
            busy = false;
            el("ctLogout").disabled = false;
        }
    }


    async function submit(event) {
        event.preventDefault();

        if (!chosenRole || busy) return;

        const role = chosenRole;
        const register = mode === "register";

        const enteredCode = el("participantCode")
            .value.trim().toUpperCase();

        const password = el("password").value;

        const pattern = role === "teacher"
            ? /^T-[0-9]{3,6}$/
            : /^ST-[0-9]{3,6}$/;

        if (!pattern.test(enteredCode)) {
            el("loginError").textContent = role === "teacher"
                ? "Кодты T-002 сияқты енгізіңіз."
                : "Кодты ST-001 сияқты енгізіңіз.";

            return;
        }

        if (
            register &&
            (
                password.length < 10 ||
                password.length > 128 ||
                password !== password.trim()
            )
        ) {
            el("loginError").textContent =
                "Құпиясөз 10–128 таңба болсын, шеттерінде бос орын болмасын.";

            return;
        }

        if (
            register &&
            password !== el("confirmPassword").value
        ) {
            el("loginError").textContent =
                "Құпиясөздер сәйкес емес.";

            return;
        }

        busy = true;

        const btn = submitButton();

        btn.disabled = true;
        el("backToRoles").disabled = true;
        el("switchAuthMode").disabled = true;
        el("loginError").textContent = "";

        try {
            if (register) {
                await api("register", {
                    role,
                    code: enteredCode,
                    password,
                    confirm: el("confirmPassword").value,
                    invite: el("teacherInvite").value
                });

                busy = false;

                choose(role, "login");

                el("participantCode").value = enteredCode;
                el("password").focus();

                notify(
                    "Тіркелу сәтті аяқталды. Енді құпиясөзіңізбен кіріңіз."
                );

                return;
            }

            const result = await api("login", {
                role,
                code: enteredCode,
                password
            });

            await openWorkspace(
                result,
                role,
                enteredCode
            );

            notify("Профильге кірдіңіз!");

        } catch (err) {
            if (activeRole) {
                try {
                    await api("logout", {});
                } catch (_) {}

                guest();
                busy = false;

                choose(role, "login");
                el("participantCode").value = enteredCode;
            }

            el("loginError").textContent =
                err.status === 409
                    ? "Бұл код тіркелген. Басқа код таңдаңыз немесе аккаунтыңызға кіріңіз."
                    : err.status === 401
                        ? "Код немесе құпиясөз қате."
                        : err.message;

        } finally {
            busy = false;

            btn.disabled = false;
            el("backToRoles").disabled = false;
            el("switchAuthMode").disabled = false;
        }
    }


    function lockReason() {
        const p = student();

        if (p.activeStage) {
            return "Алдымен белсенді диагностиканы аяқта.";
        }

        if (!p.tests.pre) {
            return "Алдымен Pre-test тапсыр.";
        }

        if (p.tests.post) {
            return "Практика кезеңі аяқталды. Диагностика нәтижелерін қара.";
        }

        return "Бұл бөлім қазір қолжетімсіз.";
    }


    function closeMenu() {
        if (el("ctProfileMenu")) {
            el("ctProfileMenu").hidden = true;
        }

        el("profileButton").setAttribute(
            "aria-expanded",
            "false"
        );
    }


    function toggleMenu() {
        if (!activeRole || busy) return;

        const menu = el("ctProfileMenu");

        menu.hidden = !menu.hidden;

        el("profileButton").setAttribute(
            "aria-expanded",
            String(!menu.hidden)
        );
    }


    async function openWorkspace(result, role, userCode) {
        setState(result);

        activeRole = role;
        code = userCode;

        selectedLesson = null;
        selectedStage = null;
        selectedTask = 1;
        newCredential = null;

        if (role === "teacher") {
            await refreshQuestions();
            await refreshTeacher();

        } else {
            try {
                modelStatus = await api("status");

            } catch (_) {
                modelStatus = {
                    ready: false,
                    model: "qwen3:4b"
                };
            }

            if (student().activeStage) {
                selectedStage = student().activeStage;

                try {
                    await refreshQuestions();
                } catch (_) {}
            }
        }

        document.body.dataset.role = role;

        el("roleScreen").hidden = true;
        el("sidebar").hidden = false;

        document.querySelector(".workspace").hidden = false;

        navigate(
            role === "teacher" ? "teacher" : "home"
        );

        el("password").value = "";
    }


    async function restoreSession() {
        busy = true;

        const buttons = [
            "selectStudent",
            "selectTeacher",
            "registerStudent",
            "registerTeacher"
        ].map(el);

        buttons.forEach(b => {
            b.disabled = true;
        });

        try {
            const result = await api("state");

            if (
                result.state &&
                result.code &&
                ["student", "teacher"].includes(result.role)
            ) {
                await openWorkspace(
                    result,
                    result.role,
                    result.code
                );
            }

        } catch (err) {
            guest();

            if (err.status !== 401) {
                notify(err.message);
            }

        } finally {
            busy = false;

            buttons.forEach(b => {
                b.disabled = false;
            });
        }
    }


    /* ======================================
       STUDENT LEARNING PROGRESS
    ====================================== */

    function learningProgress() {
        const p = student();

        const done = p.completed.length;

        const testsDone = stageKeys.filter(
            k => p.tests[k]
        ).length;

        const count = done + testsDone * 5;

        const next = tasks.find(
            t => !p.completed.includes(t.id)
        );

        const nextText = p.activeStage
            ? stages[p.activeStage].title + ": жалғастыру"
            : !p.tests.pre
                ? "Pre-test: бастапқы диагностика"
                : p.tests.transfer
                    ? "Барлық зерттеу кезеңдері аяқталды"
                    : p.tests.post
                        ? "Transfer task: дербес шешу"
                        : next
                            ? next.id + ". " + next.title
                            : "Post-test: қорытынды диагностика";

        const nextButton = p.tests.transfer
            ? 'data-page="results"'
            : canOpen("coach") && next
                ? 'data-task="' + next.id + '"'
                : 'data-page="diagnostics"';

        const milestones = [
            [
                "Pre-test",
                p.tests.pre ? "5/5" : "0/5",
                !!p.tests.pre
            ],
            [
                "Практика",
                done + "/15",
                done === 15
            ],
            [
                "Post-test",
                p.tests.post ? "5/5" : "0/5",
                !!p.tests.post
            ],
            [
                "Transfer",
                p.tests.transfer ? "5/5" : "0/5",
                !!p.tests.transfer
            ]
        ];

        return `
            <section class="panel ct-journey">

                <span class="eyebrow">
                    LEARNING JOURNEY
                </span>

                <h2>Жеке оқу траекториясы</h2>

                <div class="progress-label">
                    <span>Жалпы орындалған тапсырма</span>
                    <strong>${count}/30</strong>
                </div>

                ${progressBar(count / 30 * 100)}

                <div class="ct-steps">
                    ${milestones.map(
                        ([title, value, complete]) => `
                            <div class="ct-step ${complete ? "ct-done" : ""}">
                                <strong>${title}</strong>
                                <span>${value}</span>
                            </div>
                        `
                    ).join("")}
                </div>

                <p>
                    <strong>Келесі қадам:</strong>
                    ${escapeHTML(nextText)}
                </p>

                <button class="btn primary" ${nextButton}>
                    ${p.tests.transfer
                        ? "Нәтижені қарау"
                        : "Жалғастыру"}
                </button>

                <p class="muted">
                    Прогресс орындалған тапсырмалар санын
                    көрсетеді, білім сапасының бағасы емес.
                </p>

            </section>
        `;
    }


    const lessonViews = {
        decomposition: [
            "Мектеп мерекесін ұйымдастыру",
            "Бағдарлама жоспары",
            "Қатысушыларды тіркеу",
            "Ресурстарды дайындау",
            "Әр бөлімнің нәтижесін біріктіру"
        ],

        pattern: [
            "4, 8, 12, 16",
            "Көршілес мәндерді салыстыру",
            "Ортақ байланысты іздеу",
            "Жаңа мысалда тексеру"
        ],

        abstraction: [
            "Ауа райы виджетін жобалау",
            "Мақсатты анықтау",
            "Қажетті деректерді таңдау",
            "Артық белгілерді алып тастау"
        ],

        algorithm: [
            "Файлды сақтау",
            "Файл атауын таңдау",
            "Орнын таңдау",
            "Сақтау",
            "Файлдың ашылуын тексеру"
        ],

        debugging: [
            "Сурет ашылмайды",
            "Күтілетін нәтижені анықтау",
            "Қате себебін іздеу",
            "Түзету",
            "Қайта тексеру"
        ]
    };


    function lessonVisual() {
        const values = lessonViews[selectedLesson];

        if (!values) return "";

        return `
            <section class="panel ct-journey">

                <h2>Көрнекі мысал</h2>

                <p class="muted">
                    Практикалық тапсырмадан бөлек оқу мысалы.
                </p>

                <div class="ct-steps">

                    ${values.map((v, i) => `
                        <div class="ct-step">
                            <strong>
                                ${i === 0 ? "Мысал" : i + "-қадам"}
                            </strong>
                            <span>${escapeHTML(v)}</span>
                        </div>
                    `).join("")}

                </div>

            </section>
        `;
    }


    /* ======================================
       STUDENT WORKSPACE STYLES
    ====================================== */

    function installWorkspace() {
        const style = document.createElement("style");

        style.textContent = `
            .ct-locked {
                opacity: .65;
                cursor: help;
            }

            .ct-lock {
                margin-left: auto;
                font-size: 12px;
            }

            .profile-area {
                position: relative;
            }

            #ctProfileMenu {
                position: absolute;
                right: 0;
                top: calc(100% + 10px);
                width: 250px;
                max-width: calc(100vw - 32px);
                padding: 16px;
                border: 1px solid #e7e9f1;
                border-radius: 14px;
                background: white;
                box-shadow: 0 12px 32px #191d3226;
                z-index: 500;
                color: #262a40;
            }

            #ctProfileMenu p {
                margin: 6px 0 12px;
            }

            .ct-profile-status {
                display: flex;
                align-items: center;
                gap: 9px;
                background: #e8f6ef;
                color: #187b68;
                padding: 11px 12px;
                border-radius: 9px;
                font-weight: 600;
                font-size: 13px;
            }

            .ct-profile-dot {
                display: inline-block;
                width: 9px;
                height: 9px;
                border-radius: 50%;
                background: #21966b;
                flex-shrink: 0;
            }

            #ctLogout {
                width: 100%;
                border: 1px solid #f1d7dc;
                border-radius: 9px;
                padding: 10px;
                background: #fff1f3;
                color: #a93648;
                cursor: pointer;
            }

            .ct-journey {
                margin-bottom: 20px;
            }

            .ct-steps {
                display: grid;
                grid-template-columns:
                    repeat(auto-fit, minmax(125px, 1fr));
                gap: 10px;
                margin: 16px 0;
            }

            .ct-step {
                border: 1px solid #e7e9f1;
                border-radius: 10px;
                padding: 12px;
                background: #f8f8fc;
                display: grid;
                gap: 6px;
            }

            .ct-step span {
                font-size: 13px;
                overflow-wrap: anywhere;
            }

            .ct-done {
                background: #e8f6ef;
                border-color: #b5dfcf;
                color: #187b68;
            }

            .ct-journey .btn {
                margin: 12px 0;
            }
        `;

        document.head.appendChild(style);

        el("profileButton")
            .querySelector(".logout-label")
            .textContent = "▾";

        el("profileButton").setAttribute(
            "aria-controls",
            "ctProfileMenu"
        );

        el("profileButton").insertAdjacentHTML("afterend", `
            <div id="ctProfileMenu" hidden>

                <strong id="ctProfileCode"></strong>

                <p id="ctProfileRole" class="muted"></p>

                <p class="ct-profile-status">
                    <span class="ct-profile-dot" aria-hidden="true"></span>
                    Аккаунт белсенді
                </p>

                <button type="button" id="ctLogout">
                    Аккаунттан шығу
                </button>

            </div>
        `);

        el("ctLogout").onclick = logout;

        document.addEventListener("click", e => {
            if (
                !el("ctProfileMenu").contains(e.target) &&
                !el("profileButton").contains(e.target)
            ) {
                closeMenu();
            }
        });

        document.addEventListener("keydown", e => {
            if (
                e.key === "Escape" &&
                !el("ctProfileMenu").hidden
            ) {
                closeMenu();
                el("profileButton").focus();
            }
        });


        /* Locked student navigation */

        document.addEventListener("click", e => {
            const b = e.target.closest(".nav-item");

            if (!b || activeRole !== "student" || busy) {
                return;
            }

            if (!canOpen(b.dataset.page)) {
                e.preventDefault();
                e.stopImmediatePropagation();

                notify(lockReason());

            } else if (
                student().activeStage &&
                b.dataset.page === "diagnostics" &&
                el("diagnosticForm")
            ) {
                e.preventDefault();
                e.stopImmediatePropagation();
            }
        }, true);


        /* Student learning progress */

        for (const page of ["home", "tasks", "results"]) {
            const original = renderers[page];

            renderers[page] = () =>
                (activeRole === "student"
                    ? learningProgress()
                    : "") + original();
        }


        /* Preserve diagnostic drafts in current tab */

        document.addEventListener("input", e => {
            const form = e.target.form;

            if (
                activeRole !== "student" ||
                form?.id !== "diagnosticForm"
            ) {
                return;
            }

            const stage = student().activeStage;

            if (!stage) return;

            diagnosticDrafts.set(
                stage,
                Array.from(
                    form.querySelectorAll("textarea"),
                    a => a.value
                )
            );
        });


        const originalDiagnostics = renderers.diagnostics;

        renderers.diagnostics = () => {
            const html = originalDiagnostics();

            const stage = student().activeStage;
            const answers = diagnosticDrafts.get(stage);

            if (
                activeRole !== "student" ||
                !answers
            ) {
                return html;
            }

            const template = document.createElement("template");

            template.innerHTML = html;

            template.content
                .querySelectorAll("#diagnosticForm textarea")
                .forEach((field, i) => {
                    field.textContent = answers[i] ?? "";
                });

            return template.innerHTML;
        };


        const theory = renderers.theory;

        renderers.theory = () =>
            theory() + lessonVisual();
    }


    /* ======================================
       INITIALIZATION
    ====================================== */

    function init() {
        addRegistrationUI();
        installWorkspace();

        el("selectStudent").onclick = () =>
            choose("student");

        el("selectTeacher").onclick = () =>
            choose("teacher");

        el("backToRoles").onclick = () => {
            if (!busy) selection();
        };

        el("roleForm").addEventListener("submit", submit);

        el("profileButton").onclick = toggleMenu;

        guest();

        el("selectStudent").disabled = false;
        el("selectTeacher").disabled = false;

        el("roleStatus").textContent =
            "CT Coach v8.1 · Learning Workspace";

        restoreSession();
    }

    return {
        init,
        sync,
        canOpen,
        role: () => activeRole
    };

})();


/* ==========================================
   TEACHER WORKSPACE v8.1
========================================== */

(() => {

    const originalInit = CTProfile.init;
    const originalSync = CTProfile.sync;
    const originalCanOpen = CTProfile.canOpen;

    const $ = id => document.getElementById(id);

    let section = "dashboard";
    let classFilter = "";
    let pupil = "";
    let account = null;


    /* TEACHER NAVIGATION */

    const groups = [
        [
            "БАСҚАРУ",
            [
                ["dashboard", "home", "Басты бет"],
                ["classes", "blocks", "Менің сыныптарым"],
                ["students", "users", "Оқушылар"]
            ]
        ],

        [
            "ОҚУ ПРОЦЕСІ",
            [
                ["theory", "book", "Оқу материалдары"],
                ["tasks", "layers", "Тапсырмалар банкі"],
                ["assessment", "clipboard", "Бағалау"],
                ["dialogs", "sparkles", "AI диалогтары"]
            ]
        ],

        [
            "ЗЕРТТЕУ",
            [
                ["analytics", "chart", "Ғылыми аналитика"],
                ["reports", "clipboard", "Есептер"],
                ["research", "flask", "Жоба туралы"]
            ]
        ]
    ];

    const menu = groups.flatMap(g => g[1]);

    const esc = value => escapeHTML(value);

    const teacher = () =>
        CTProfile.role() === "teacher";

    const classes = () =>
        Array.isArray(state.classes)
            ? state.classes
            : [];

    const entries = () =>
        Object.entries(state.students || {});

    const className = id =>
        classes().find(
            c => String(c.id) === String(id)
        )?.name || "Сыныпсыз";

    const members = id =>
        entries().filter(
            ([c]) =>
                !id ||
                String(state.memberships?.[c]) === String(id)
        );

    const score = t => testTotal(t) ?? "—";

    const percent = list =>
        list.length
            ? Math.round(
                list.reduce(
                    (n, [, p]) => n + p.completed.length,
                    0
                ) / (
                    list.length * (tasks.length || 15)
                ) * 100
            )
            : 0;

    const title = (t, d) =>
        heading("TEACHER WORKSPACE", t, d);

    const option = (v, t, selected = false) => `
        <option value="${esc(v)}" ${selected ? "selected" : ""}>
            ${esc(t)}
        </option>
    `;

    const go = (key, label) => `
        <button
            type="button"
            class="btn secondary"
            data-ws-page="${key}"
        >
            ${esc(label)}
        </button>
    `;

    const classOptions = () =>
        classes().map(c =>
            option(
                c.id,
                c.name,
                String(c.id) === classFilter
            )
        ).join("");

    const protectedState = () =>
        Array.isArray(state.classes) &&
        state.memberships &&
        typeof state.memberships === "object";


    /* ======================================
       TEACHER DASHBOARD
    ====================================== */

    function dashboard() {
        const list = entries();

        const tests = list.flatMap(
            ([, p]) => Object.values(p.tests)
        );

        const waiting = tests.filter(
            t => testTotal(t) === null
        ).length;

        return `
            ${title(
                "Мұғалім кабинеті",
                "Өз сыныптарыңыздың оқу процесін басқарыңыз."
            )}

            <section class="panel ct-ws-welcome">

                <span class="eyebrow">
                    INTELLIGENT TEACHER WORKSPACE
                </span>

                <h2>
                    Қош келдіңіз, ${esc(state.active)}!
                </h2>

                <p>
                    Сыныптар, оқушылар және зерттеу
                    нәтижелері бір кеңістікте.
                </p>

            </section>

            <div class="stats-grid">

                ${statCard(
                    "blocks",
                    classes().length,
                    "Сыныптар"
                )}

                ${statCard(
                    "users",
                    list.length,
                    "Оқушылар"
                )}

                ${statCard(
                    "clipboard",
                    tests.length,
                    "Тапсырылған тесттер"
                )}

                ${statCard(
                    "chart",
                    percent(list) + "%",
                    "Практика прогресі"
                )}

            </div>

            <section class="panel">

                <h2>Сыныптар бойынша прогресс</h2>

                ${classes().map(c => `
                    <div class="progress-item">

                        <div class="progress-label">

                            <span>
                                ${esc(c.name)}
                                · ${members(c.id).length} оқушы
                            </span>

                            <strong>
                                ${percent(members(c.id))}%
                            </strong>

                        </div>

                        ${progressBar(
                            percent(members(c.id)),
                            "#187b68"
                        )}

                    </div>
                `).join("") ||
                    '<p class="muted">Әзірге сынып жоқ.</p>'}

                ${go("classes", "Сыныптарды басқару")}

            </section>

            <section class="panel">

                <h2>Бағалау кезегі</h2>

                <p>
                    ${waiting} жұмыс бағалауды қажет етеді.
                </p>

                ${go("assessment", "Бағалауға өту")}

            </section>
        `;
    }


    /* ======================================
       CLASS MANAGEMENT
    ====================================== */

    function classPage() {
        return `
            ${title(
                "Менің сыныптарым",
                "Сынып құрып, қосылу кодын оқушыларыңызға жеке беріңіз."
            )}

            <section class="panel">

                <h2>Жаңа сынып</h2>

                <form id="wsCreateClass" class="toolbar">

                    <input
                        name="name"
                        maxlength="80"
                        placeholder="8 «А» сыныбы"
                        aria-label="Сынып атауы"
                        required
                    >

                    <button class="btn primary" type="submit">
                        + Сынып құру
                    </button>

                </form>

            </section>

            <div class="skills-grid">

                ${classes().map(c => `
                    <article class="skill-card">

                        <div class="skill-icon"
                            style="--accent:#187b68;--tint:#e5f5ef">

                            ${icon("blocks")}

                        </div>

                        <h3>${esc(c.name)}</h3>

                        <p>${members(c.id).length} оқушы</p>

                        <p class="muted">
                            Сыныпқа қосылу коды
                        </p>

                        <div class="ct-ws-code">
                            ${esc(c.join_code)}
                        </div>

                        <button
                            type="button"
                            class="btn outline"
                            data-ws-copy="${esc(c.join_code)}"
                        >
                            Кодты көшіру
                        </button>

                        <button
                            type="button"
                            class="btn primary"
                            data-ws-class="${Number(c.id)}"
                        >
                            Оқушыларды қарау
                        </button>

                    </article>
                `).join("") ||
                    '<section class="panel">Алғашқы сыныбыңызды құрыңыз.</section>'}

            </div>
        `;
    }


    /* ======================================
       STUDENT MANAGEMENT
    ====================================== */

    function studentPage() {
        const list = members(classFilter);

        const p = list.find(
            ([id]) => id === pupil
        )?.[1];

        const selected = p ? `
            <section class="panel">

                <h2>
                    ${esc(pupil)}
                    · ${esc(className(state.memberships[pupil]))}
                </h2>

                <div class="stats-grid">

                    ${statCard(
                        "check",
                        p.completed.length + "/" + tasks.length,
                        "Практика"
                    )}

                    ${statCard(
                        "sparkles",
                        Object.values(p.logs)
                            .flat()
                            .filter(m => m.source === "ollama")
                            .length,
                        "AI талдауы"
                    )}

                    ${statCard(
                        "clipboard",
                        Object.keys(p.tests).length + "/3",
                        "Диагностика"
                    )}

                </div>

                <h3>Дағдылар бойынша практика</h3>

                ${skills.map(s => {
                    const all = tasks.filter(
                        t => t.skill === s.id
                    );

                    const n = all.filter(
                        t => p.completed.includes(t.id)
                    ).length;

                    return `
                        <div class="progress-item">

                            <div class="progress-label">

                                <span>${esc(s.title)}</span>

                                <strong>
                                    ${n}/${all.length}
                                </strong>

                            </div>

                            ${progressBar(
                                all.length
                                    ? n / all.length * 100
                                    : 0,
                                s.color
                            )}

                        </div>
                    `;
                }).join("")}

                <h3>Диагностика нәтижелері</h3>

                <div class="stats-grid">

                    ${stageKeys.map(k =>
                        statCard(
                            "clipboard",
                            score(p.tests[k]) +
                            (score(p.tests[k]) === "—"
                                ? ""
                                : "/15"),
                            esc(stages[k].title)
                        )
                    ).join("")}

                </div>

                <p class="muted">
                    «—» — бағаланбаған немесе тапсырылмаған тест.
                </p>

                ${go("assessment", "Жауаптарды бағалау")}

                ${go("dialogs", "AI диалогтарын қарау")}

            </section>
        ` : "";

        return `
            ${title(
                "Оқушылар",
                "Тек өз сыныптарыңызға тіркелген оқушылар."
            )}

            <section class="panel">

                <h2>Оқушылар тізімі</h2>

                <div class="toolbar">

                    <select
                        id="wsFilter"
                        aria-label="Сыныпты таңдау"
                    >

                        ${option(
                            "",
                            "Барлық сыныптар",
                            !classFilter
                        )}

                        ${classOptions()}

                    </select>

                </div>

                <div class="table-wrap">

                    <table>

                        <thead>
                            <tr>
                                <th>Код</th>
                                <th>Сынып</th>
                                <th>Практика</th>
                                <th>Pre-test</th>
                                <th>Post-test</th>
                                <th>Transfer</th>
                                <th>Профиль</th>
                            </tr>
                        </thead>

                        <tbody>

                            ${list.map(([id, p]) => `
                                <tr>

                                    <td>${esc(id)}</td>

                                    <td>
                                        ${esc(
                                            className(
                                                state.memberships[id]
                                            )
                                        )}
                                    </td>

                                    <td>
                                        ${p.completed.length}/${tasks.length}
                                    </td>

                                    ${stageKeys.map(k => `
                                        <td>
                                            ${score(p.tests[k])}
                                        </td>
                                    `).join("")}

                                    <td>

                                        <button
                                            type="button"
                                            class="btn outline"
                                            data-ws-pupil="${esc(id)}"
                                        >
                                            Ашу
                                        </button>

                                    </td>

                                </tr>
                            `).join("") ||
                                '<tr><td colspan="7">Оқушылар әлі қосылмаған.</td></tr>'}

                        </tbody>

                    </table>

                </div>

            </section>

            ${selected}

            <section class="panel">

                <h2>Оқушы қосу</h2>

                <form class="toolbar" id="wsCreateStudent">

                    <select
                        name="class_id"
                        required
                        aria-label="Сынып"
                    >

                        ${option(
                            "",
                            "Сыныпты таңдаңыз",
                            !classFilter
                        )}

                        ${classOptions()}

                    </select>

                    <input
                        name="code"
                        pattern="ST-[0-9]{3,6}"
                        placeholder="ST-001"
                        maxlength="9"
                        aria-label="Оқушы коды"
                        required
                    >

                    <button
                        class="btn primary"
                        type="submit"
                        ${classes().length ? "" : "disabled"}
                    >
                        Оқушы қосу
                    </button>

                </form>

                ${newCredential ? `
                    <div class="notice">

                        Код:
                        <strong>
                            ${esc(newCredential.code)}
                        </strong>

                        <br>

                        Құпиясөз:
                        <strong>
                            ${esc(newCredential.password)}
                        </strong>

                        <br>

                        Құпиясөзді оқушыға жеке беріңіз.

                        <button
                            type="button"
                            class="btn outline"
                            id="hideCredential"
                        >
                            Жасыру
                        </button>

                    </div>
                ` : ""}

                <h3>Құпиясөзді жаңарту</h3>

                <div class="toolbar">

                    <select id="resetCode" aria-label="Оқушы">

                        ${list.map(
                            ([id]) => option(id, id)
                        ).join("")}

                    </select>

                    <button
                        type="button"
                        id="resetPassword"
                        class="btn outline"
                        ${list.length ? "" : "disabled"}
                    >
                        Жаңарту
                    </button>

                </div>

            </section>
        `;
    }


    /* ======================================
       RESEARCH ANALYTICS AND RADAR CHART
    ====================================== */

    function analytics() {

        const template = document.createElement("template");

        template.innerHTML = researchPanel();

        template.content
            .querySelector("#createStudent")
            ?.closest("section")
            ?.remove();

        const paired = entries().filter(
            ([, p]) =>
                stageKeys.every(
                    k => testTotal(p.tests[k]) !== null
                )
        );

        const pageHeading = title(
            "Ғылыми аналитика",
            "Нақты бағаланған деректер бойынша статистика."
        );

        if (!paired.length) {
            return `
                ${pageHeading}

                ${template.innerHTML}

                <section class="panel">

                    <h2>Диагностикалық диаграмма</h2>

                    <p class="muted">
                        Үш тесті де бағаланған оқушы әлі жоқ.
                        Диаграмма дерек жиналғанда ашылады.
                    </p>

                </section>
            `;
        }

        const colors = [
            "#9aa4b6",
            "#7461d9",
            "#187b68"
        ];

        const means = stageKeys.map(k =>
            skills.map((_, i) =>
                paired.reduce(
                    (n, [, p]) =>
                        n + p.tests[k].ratings[i],
                    0
                ) / paired.length
            )
        );

        const point = (i, r) => {
            const x =
                180 + 85 * r * Math.sin(i * 2 * Math.PI / 5);

            const y =
                120 - 85 * r * Math.cos(i * 2 * Math.PI / 5);

            return x + "," + y;
        };

        const polygon = (values, attrs) => `
            <polygon
                points="${values.map(
                    (r, i) => point(i, r)
                ).join(" ")}"
                ${attrs}
            />
        `;

        const labels = [
            "Декомпозиция",
            "Заңдылық",
            "Абстракция",
            "Алгоритм",
            "Қатені түзету"
        ];

        return `
            ${pageHeading}

            ${template.innerHTML}

            <section class="panel">

                <h2>Үш кезеңнің салыстырмасы</h2>

                <p class="muted">

                    Барлық үш тесті бағаланған бірдей
                    ${paired.length} оқушының нәтижелері.
                    Әр дағды 0–3 балл аралығында бағаланады.

                </p>

                ${skills.map((s, i) => `
                    <div class="progress-item">

                        <strong>${esc(s.title)}</strong>

                        ${stageKeys.map((k, j) => `
                            <div class="progress-label">

                                <span>
                                    ${esc(stages[k].title)}
                                </span>

                                <strong>
                                    ${means[j][i].toFixed(2)}/3
                                </strong>

                            </div>

                            ${progressBar(
                                means[j][i] / 3 * 100,
                                colors[j]
                            )}

                        `).join("")}

                    </div>
                `).join("")}

                <h3>Есептеуіш ойлау компоненттері</h3>

                <svg
                    viewBox="-35 0 430 270"
                    role="img"
                    aria-label="Бес дағдының үш кезең бойынша радар диаграммасы"
                    style="
                        width:100%;
                        max-width:520px;
                        height:auto;
                        display:block;
                        margin:auto;
                        fill:none;
                        stroke:none
                    "
                >

                    ${[1/3, 2/3, 1].map(r =>
                        polygon(
                            Array(5).fill(r),
                            'fill="none" stroke="#d8dce6"'
                        )
                    ).join("")}

                    ${skills.map((_, i) => `
                        <polyline
                            points="180,120 ${point(i, 1)}"
                            stroke="#d8dce6"
                            fill="none"
                        />
                    `).join("")}

                    ${means.map((a, j) =>
                        polygon(
                            a.map(n => n / 3),
                            'fill="' + colors[j] +
                            '" fill-opacity=".12" stroke="' +
                            colors[j] +
                            '" stroke-width="2"'
                        )
                    ).join("")}

                    ${labels.map((s, i) => {
                        const [x, y] = point(i, 1.32).split(",");

                        return `
                            <text
                                x="${x}"
                                y="${y}"
                                font-size="11"
                                text-anchor="middle"
                                fill="#273047"
                                stroke="none"
                            >
                                ${s}
                            </text>
                        `;
                    }).join("")}

                    ${stageKeys.map((k, j) => `
                        <circle
                            cx="${35 + j * 112}"
                            cy="250"
                            r="4"
                            fill="${colors[j]}"
                        />

                        <text
                            x="${44 + j * 112}"
                            y="254"
                            font-size="11"
                            fill="#273047"
                        >
                            ${["Pre-test", "Post-test", "Transfer"][j]}
                        </text>
                    `).join("")}

                </svg>

            </section>
        `;
    }


    /* ======================================
       RESEARCH REPORTS
    ====================================== */

    function reports() {
        return `
            ${title(
                "Есептер",
                "Тек өз оқушыларыңыздың зерттеу деректерін экспорттаңыз."
            )}

            <section class="panel">

                <h2>Диагностикалық нәтижелер</h2>

                <p>
                    Pre-test, Post-test және Transfer task
                    нәтижелерін Excel арқылы ашылатын
                    CSV форматында жүктеу.
                </p>

                <button
                    type="button"
                    id="exportCSV"
                    class="btn primary"
                >
                    CSV жүктеу
                </button>

            </section>

            <section class="panel">

                <h2>AI диалогтары</h2>

                <p>
                    Оқушының жауаптары, бағыттау деңгейлері
                    және мұғалімнің сапалық талдау жазбалары.
                </p>

                <button
                    type="button"
                    id="exportQual"
                    class="btn primary"
                >
                    CSV жүктеу
                </button>

            </section>

            <section class="panel">

                <h2>Ғылыми есеп</h2>

                <p>
                    Диаграммаларды басып шығару немесе
                    браузер арқылы PDF ретінде сақтау.
                </p>

                ${go("analytics", "Аналитиканы ашу")}

                <button
                    type="button"
                    class="btn outline"
                    data-ws-print
                >
                    PDF / Басып шығару
                </button>

            </section>
        `;
    }


    /* ======================================
       TEACHER PAGE RENDERER
    ====================================== */

    function workspace() {
        if (!teacher() || !protectedState()) {
            return `
                <section class="panel">

                    v8.0 серверін іске қосыңыз.
                    Жеке сынып деректері жүктелмеді.

                </section>
            `;
        }

        const pages = {
            dashboard,
            classes: classPage,
            students: studentPage,
            analytics,
            reports,

            assessment: () =>
                title(
                    "Бағалау орталығы",
                    "Жауаптарды 0–3 балдық рубрикамен бағалаңыз."
                ) + rubricPanel() + assessmentForms(),

            dialogs: () =>
                title(
                    "AI диалогтары",
                    "Оқушылардың ойлау стратегияларын талдаңыз."
                ) + qualitativePanel()
        };

        return (pages[section] || dashboard)();
    }


    /* ======================================
       STUDENT CLASS JOINING
    ====================================== */

    function joinPanel() {
        if (CTProfile.role() !== "student") {
            return "";
        }

        if (state.classroom) {
            return `
                <section class="panel">

                    <h3>
                        Менің сыныбым:
                        ${esc(state.classroom.name)}
                    </h3>

                </section>
            `;
        }

        if (student().activeStage) {
            return "";
        }

        return `
            <section class="panel">

                <h2>Сыныпқа қосылу</h2>

                <p>

                    Мұғалім берген 12 таңбалы кодты енгіз.
                    Бұрынғы нәтижелерің сол мұғалімге көрінеді.

                </p>

                <form id="wsJoinClass" class="toolbar">

                    <input
                        name="join_code"
                        maxlength="12"
                        pattern="[0-9A-Fa-f]{12}"
                        placeholder="Сынып коды"
                        aria-label="Сынып коды"
                        required
                    >

                    <button type="submit" class="btn primary">
                        Қосылу
                    </button>

                </form>

            </section>
        `;
    }


    /* ======================================
       TEACHER NAVIGATION CONTROL
    ====================================== */

    function open(key) {
        if (
            !teacher() ||
            busy ||
            !menu.some(m => m[0] === key)
        ) {
            return;
        }

        section = key;
        selectedLesson = null;

        navigate(
            ["theory", "tasks", "research"].includes(key)
                ? key
                : "teacher"
        );
    }


    CTProfile.canOpen = page =>
        teacher() && page === "theory"
            ? true
            : originalCanOpen(page);


    CTProfile.sync = () => {
        originalSync();

        if (account !== state.active) {
            account = state.active;

            section = "dashboard";
            classFilter = "";
            pupil = "";
        }

        if (teacher()) {

            const key = currentPage === "teacher"
                ? section
                : currentPage;

            $("pageTitle").textContent =
                menu.find(m => m[0] === key)?.[2] ||
                "Мұғалім кабинеті";

            document.querySelectorAll(
                "#ctTeacherNav [data-ws-page]"
            ).forEach(b => {
                b.classList.toggle(
                    "active",
                    b.dataset.wsPage === key
                );
            });

        } else if (CTProfile.role() === "student") {

            $("ctProfileRole").textContent =
                state.classroom
                    ? "Оқушы · " + state.classroom.name
                    : "Оқушы · Сыныпқа қосылмаған";
        }
    };


    /* ======================================
       TEACHER WORKSPACE STYLES
    ====================================== */

    CTProfile.init = () => {
        originalInit();

        const sidebar = $("sidebar");

        sidebar.querySelector(".sidebar-bottom")
            .insertAdjacentHTML("beforebegin", `
                <div id="ctTeacherNav">

                    ${groups.map(([label, items]) => `

                        <div class="ct-ws-label">
                            ${label}
                        </div>

                        <nav class="navigation">

                            ${items.map(([key, symbol, text]) => `
                                <button
                                    type="button"
                                    class="ct-ws-nav"
                                    data-ws-page="${key}"
                                >

                                    <span class="nav-icon">
                                        ${icon(symbol)}
                                    </span>

                                    ${text}

                                </button>
                            `).join("")}

                        </nav>

                    `).join("")}

                </div>
            `);

        const style = document.createElement("style");

        style.textContent = `
            #ctTeacherNav {
                display: none;
            }

            body[data-role="teacher"] #ctTeacherNav {
                display: block;
            }

            body[data-role="teacher"] #sidebar > .navigation,
            body[data-role="teacher"] #sidebar > .menu-label {
                display: none !important;
            }

            #ctTeacherNav .ct-ws-label {
                font-size: 11px;
                letter-spacing: 1.5px;
                color: #a4aac0;
                margin: 18px 0 9px;
            }

            #ctTeacherNav .ct-ws-nav {
                width: 100%;
                background: transparent;
                border: 0;
                border-radius: 9px;
                color: #b8bed5;
                text-align: left;
                display: flex;
                align-items: center;
                gap: 11px;
                padding: 11px;
                font-size: 13px;
                cursor: pointer;
            }

            #ctTeacherNav .ct-ws-nav:hover,
            #ctTeacherNav .ct-ws-nav.active {
                background: #28483f;
                color: white;
            }

            .ct-ws-welcome {
                background: #e5f5ef;
                color: #185e50;
            }

            .ct-ws-code {
                font-family: monospace;
                background: #f3f5f8;
                padding: 12px;
                border-radius: 8px;
                overflow-wrap: anywhere;
                font-weight: 600;
            }

            .ct-ws-code + button {
                margin-top: 8px;
            }

            @media print {
                #sidebar,
                .topbar,
                .toolbar,
                button,
                #toast {
                    display: none !important;
                }

                .workspace {
                    margin: 0 !important;
                    width: 100% !important;
                }

                .panel {
                    break-inside: avoid;
                    box-shadow: none !important;
                }
            }
        `;

        document.head.appendChild(style);


        /* Install page renderers */

        renderers.teacher = workspace;

        const home = renderers.home;

        renderers.home = () =>
            joinPanel() + home();


        /* Student registration class code */

        $("loginError").insertAdjacentHTML(
            "beforebegin",
            `
                <div id="wsJoinGroup" hidden>

                    <label for="wsJoinCode">
                        Мұғалім берген сынып коды
                    </label>

                    <input
                        id="wsJoinCode"
                        maxlength="12"
                        pattern="[0-9A-Fa-f]{12}"
                        autocomplete="off"
                        placeholder="12 таңбалы код"
                        disabled
                    >

                </div>
            `
        );


        function syncRegistration() {
            const enabled =
                !$("registerConfirmGroup").hidden &&
                $("teacherInviteGroup").hidden &&
                !$("roleLoginForm").hidden;

            $("wsJoinGroup").hidden = !enabled;
            $("wsJoinCode").disabled = !enabled;
            $("wsJoinCode").required = enabled;

            if (!enabled) {
                $("wsJoinCode").value = "";
            }
        }


        const observer = new MutationObserver(
            syncRegistration
        );

        for (const id of [
            "registerConfirmGroup",
            "teacherInviteGroup",
            "roleLoginForm"
        ]) {
            observer.observe(
                $(id),
                {
                    attributes: true,
                    attributeFilter: ["hidden"]
                }
            );
        }

        syncRegistration();


        /* Extend the existing API function */

        const originalApi = api;

        api = async (path, body, signal) => {

            if (
                path === "register" &&
                body?.role === "student"
            ) {

                const classCode = $("wsJoinCode")
                    .value.trim().toUpperCase();

                if (!/^[0-9A-F]{12}$/.test(classCode)) {

                    throw new Error(
                        "Мұғалім берген 12 таңбалы сынып кодын енгізіңіз."
                    );
                }

                body = {
                    ...body,
                    join_code: classCode
                };
            }

            const result = await originalApi(
                path,
                body,
                signal
            );

            if (path === "login" || path === "logout") {
                account = null;
                section = "dashboard";
                classFilter = "";
                pupil = "";
            }

            return result;
        };

        $("roleStatus").textContent =
            "CT Coach v8.1 · Teacher Workspace";
    };


    /* ======================================
       TEACHER CLICK EVENTS
    ====================================== */

    document.addEventListener("click", e => {

        const b = e.target.closest("button");

        if (!b || b.disabled || !teacher()) {
            return;
        }

        if (!b.matches(
            "[data-ws-page]," +
            "[data-ws-class]," +
            "[data-ws-pupil]," +
            "[data-ws-copy]," +
            "[data-ws-print]"
        )) {
            return;
        }

        e.preventDefault();
        e.stopImmediatePropagation();

        if (busy) return;


        if (b.dataset.wsPage) {

            open(b.dataset.wsPage);

        } else if (b.dataset.wsClass) {

            classFilter = b.dataset.wsClass;
            pupil = "";

            open("students");

        } else if (b.dataset.wsPupil) {

            pupil = b.dataset.wsPupil;

            render();

        } else if (b.dataset.wsCopy) {

            if (navigator.clipboard) {
                navigator.clipboard
                    .writeText(b.dataset.wsCopy)
                    .then(
                        () => notify("Сынып коды көшірілді."),
                        () => notify("Кодты қолмен көшіріңіз.")
                    );
            } else {
                notify("Кодты қолмен көшіріңіз.");
            }

        } else if (b.hasAttribute("data-ws-print")) {

            open("analytics");
            window.print();
        }

    }, true);


    /* ======================================
       CLASS FILTER
    ====================================== */

    document.addEventListener("change", e => {

        if (
            teacher() &&
            e.target.id === "wsFilter"
        ) {

            classFilter = e.target.value;
            pupil = "";

            render();
        }
    });


    /* ======================================
       CLASS AND STUDENT FORM SUBMISSIONS
    ====================================== */

    document.addEventListener("submit", e => {

        const f = e.target;

        if (![
            "wsCreateClass",
            "wsCreateStudent",
            "wsJoinClass"
        ].includes(f.id)) {
            return;
        }

        e.preventDefault();
        e.stopImmediatePropagation();

        if (busy) return;

        const body = Object.fromEntries(
            new FormData(f)
        );

        const button = f.querySelector(
            "button[type=submit]"
        );

        action(async () => {


            /* Join an existing class */

            if (f.id === "wsJoinClass") {

                if (CTProfile.role() !== "student") {
                    return;
                }

                setState(
                    await api("join-class", {
                        join_code:
                            body.join_code.trim().toUpperCase()
                    })
                );

                render();

                notify("Сыныпқа қосылдың!");

                return;
            }


            /* Teacher access check */

            if (!teacher() || !protectedState()) {
                return;
            }


            /* Create a class */

            if (f.id === "wsCreateClass") {

                setState(
                    await api("create-class", {
                        name: body.name.trim()
                    })
                );

                render();

                notify("Сынып құрылды.");

            } else {


                /* Create a student */

                const result = await api("student", {
                    code: body.code.trim().toUpperCase(),
                    class_id: Number(body.class_id)
                });

                setState(result);

                newCredential = result;

                classFilter = String(body.class_id);

                pupil = "";

                render();

                await refreshTeacher();

                notify("Оқушы тіркелді.");
            }

        }, button);

    }, true);

})();