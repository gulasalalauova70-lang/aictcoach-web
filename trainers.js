/* CT Coach v8.7 — Interactive Learning Lab */

(() => {
    'use strict';

    const levels = [
        'Бастапқы',
        'Орташа',
        'Күрделі'
    ];

    const ids = [
        'decomposition',
        'pattern',
        'abstraction',
        'algorithm',
        'debugging'
    ];

    const names = [
        'Декомпозиция',
        'Заңдылықтарды тану',
        'Абстракция',
        'Алгоритмдік ойлау',
        'Қатені түзету'
    ];


    // ==========================================
    // 1. INTERACTIVE EXERCISE BANK
    // ==========================================

    const bank = {

        decomposition: [

            {
                title: 'Мектептің цифрлық көрмесі',

                prompt: 'Оқушылар жұмыстарын жүктей алатын, көре алатын және іздей алатын көрме сайтының қажетті қызметтерін таңда.',

                options: [
                    'Жұмысты жүктеу',
                    'Компьютер корпусын бояу',
                    'Жұмыстарды көрсету',
                    'Пернетақтаны ауыстыру',
                    'Іздеу'
                ],

                correct: [0, 2, 4],

                hint: 'Сайттың мақсатына қай қызмет тікелей көмектеседі?',

                explanation: 'Жүктеу, көрсету және іздеу — үш жеке қызмет. Жүктелген дерек көрсету мен іздеуге қажет.'
            },

            {
                title: 'Үйірмеге жазылу',

                prompt: 'Жүйе үйірмелерді көрсетеді, өтінімді қабылдайды, орын санын тексереді және нәтижені хабарлайды. Қажетті модульдерді таңда.',

                options: [
                    'Үйірмелер тізімі',
                    'Өтінім қабылдау',
                    'Монитор жарығын реттеу',
                    'Бос орынды тексеру',
                    'Нәтижені хабарлау'
                ],

                correct: [0, 1, 3, 4],

                hint: 'Өтінім келгеннен кейін қандай дерек тексеріледі?',

                explanation: 'Тізім таңдау үшін, өтінім тіркеу үшін, орын саны шешім үшін, хабарлама нәтиже үшін қажет.'
            },

            {
                title: 'Цифрлық мұражай',

                prompt: 'Келуші экспонатты іздейді, сипаттамасын оқиды, билетке уақыт таңдайды және бронь нәтижесін алады. Қызметтерді таңда.',

                options: [
                    'Принтерді сырлау',
                    'Экспонат іздеу',
                    'Сипаттаманы көрсету',
                    'Файл атауларын кездейсоқ өзгерту',
                    'Бос уақыттарды тексеру',
                    'Броньды сақтау және хабарлау'
                ],

                correct: [1, 2, 4, 5],

                hint: 'Келушінің әрекетін басынан соңына дейін елестет.',

                explanation: 'Іздеу сипаттамаға, уақытты тексеру бронь жасауға, ал бронь дерегі хабарламаға негіз болады.'
            }

        ],


        // ======================================
        // PATTERN RECOGNITION
        // ======================================

        pattern: [

            {
                title: 'Фигуралар',

                prompt: 'Келесі фигураны таңда.',

                sequence: [
                    '●', '■', '▲',
                    '●', '■', '▲', '?'
                ],

                options: [
                    '●',
                    '■',
                    '▲'
                ],

                correct: [0],

                hint: 'Ең қысқа қайталанатын топты тап.',

                explanation: 'Дөңгелек, шаршы, үшбұрыш тобы қайталанады.'
            },

            {
                title: 'Еселік байланыс',

                prompt: 'Ең қарапайым тұрақты еселік ереже жалғасса, келесі сан қандай?',

                sequence: [
                    '3', '6', '12', '24', '?'
                ],

                options: [
                    '27',
                    '36',
                    '48',
                    '72'
                ],

                correct: [2],

                hint: 'Көршілес сандардың қатынасын салыстыр.',

                explanation: 'Әр сан алдыңғысынан екі есе үлкен: 24 × 2 = 48.'
            },

            {
                title: 'Кезектесетін амалдар',

                prompt: 'Бір қосу және бір көбейту амалы кезектеседі деп ал. Келесі екі мәнді таңда.',

                sequence: [
                    '2', '5', '10', '13', '26', '?', '?'
                ],

                options: [
                    '29, 58',
                    '52, 55',
                    '29, 32',
                    '28, 56'
                ],

                correct: [0],

                hint: '2-ден 5-ке және 5-тен 10-ға қалай өттік?',

                explanation: '3 қосу мен 2-ге көбейту кезектеседі. Сондықтан 29, 58.'
            }

        ],


        // ======================================
        // ABSTRACTION
        // ======================================

        abstraction: [

            {
                title: 'Тік төртбұрыш',

                prompt: 'Ауданын есептеуге қажет деректерді таңда.',

                options: [
                    'Ұзындығы — 8 см',
                    'Түсі — жасыл',
                    'Қағаз материалы',
                    'Ені — 5 см',
                    'Суреттің атауы'
                ],

                correct: [0, 3],

                hint: 'Қай мәлімет өзгерсе, аудан өзгереді?',

                explanation: 'Аудан үшін ұзындық пен ен жеткілікті.'
            },

            {
                title: 'Саяхат бюджеті',

                prompt: 'Үш адамға билеттің жалпы құнын есептеу керек. Жеңілдік жоқ. Қажетті деректерді таңда.',

                options: [
                    'Автобус түсі',
                    'Бір билет бағасы — 2400 тг',
                    'Жолдың атауы',
                    'Орындық материалы',
                    'Адам саны — 3'
                ],

                correct: [1, 4],

                hint: 'Жалпы құн қандай шамаларға байланысты?',

                explanation: 'Билет бағасы мен адам саны жеткілікті: 2400 × 3.'
            },

            {
                title: 'Күн энергиясы',

                prompt: 'Панельдің тұрақты қуаты мен жұмыс уақытынан өндірілген энергияны Вт·сағ түрінде есепте. Қажетті деректерді таңда.',

                options: [
                    'Панель түсі',
                    'Өндіруші логотипі',
                    'Қуаты — 200 Вт',
                    'Орнату күнінің атауы',
                    'Жұмыс уақыты — 4 сағ'
                ],

                correct: [2, 4],

                hint: 'Энергияны есептеу үшін қандай екі шама қажет?',

                explanation: 'Тұрақты қуат пен уақыт жеткілікті: 200 × 4 = 800 Вт·сағ.'
            }

        ],


        // ======================================
        // ALGORITHMIC THINKING
        // ======================================

        algorithm: [

            {
                title: 'Алғашқы маршрут',

                prompt: 'Роботты жасыл мақсатқа жеткіз. Әр команда бір ұяшыққа жылжытады.',

                walls: [6, 7, 8],

                start: 20,

                goal: 4
            },

            {
                title: 'Кедергілер алаңы',

                prompt: 'Кедергілерге тимей, жасыл ұяшыққа жететін командалар тізбегін құрастыр.',

                walls: [1, 6, 11, 13, 18],

                start: 20,

                goal: 4
            },

            {
                title: 'Күрделі маршрут',

                prompt: 'Роботқа қауіпсіз жол жоспарла. Әр командадан кейінгі орнын тексер.',

                walls: [6, 7, 8, 9, 15, 16, 17, 18],

                start: 20,

                goal: 4
            }

        ],


        // ======================================
        // DEBUGGING
        // ======================================

        debugging: [

            {
                title: 'Шаршы ауданы',

                prompt: 'Қай нұсқа қате жолды дұрыс түзетеді?',

                code: '1  a = 5\n2  area = a + a\n3  print(area)',

                options: [
                    '2-жол: area = a * a',
                    '1-жол: a = 0',
                    '3-жол: print(a)'
                ],

                correct: [0],

                hint: 'Шаршы ауданы мен екі қабырғаның қосындысын салыстыр.',

                explanation: 'Бастапқы нәтиже 10, күтілетіні 25. Қабырғаны өзіне көбейту қажет.'
            },

            {
                title: 'Жинақталған қосынды',

                prompt: '[4, 6, 8] сандарының қосындысы 18 болуы керек. Түзетуді таңда.',

                code: '1  total = 0\n2  for n in [4, 6, 8]:\n3      total = n\n4  print(total)',

                options: [
                    '1-жол: total = 1',
                    '3-жол: total = total + n',
                    '4-жол: print(n)'
                ],

                correct: [1],

                hint: 'Әр айналымда бұрынғы қосынды сақтала ма?',

                explanation: 'Бұрын total мәндері 4, 6, 8 болды. Түзетуден кейін 4, 10, 18 болады.'
            },

            {
                title: 'Жас шектеуі',

                prompt: '12 жастан бастап қатысуға рұқсат. 12 жас та кіреді. Түзетуді таңда.',

                code: '1  age = 12\n2  if age > 12:\n3      print("Рұқсат")\n4  else:\n5      print("Рұқсат жоқ")',

                options: [
                    '1-жол: age = 13',
                    '2-жол: if age < 12:',
                    '2-жол: if age >= 12:'
                ],

                correct: [2],

                hint: 'Шекаралық мән — 12. Шарт оны қамти ма?',

                explanation: 'Түзетілген шарт 11 жаста жалған, 12 және 13 жаста ақиқат болады.'
            }

        ]

    };


    // ==========================================
    // 2. APPLICATION STATE
    // ==========================================

    let active = false;

    let skill = 0;

    let level = 0;

    let picked = [];

    let commands = [];

    let result = null;

    let pending = false;

    let retry = null;

    let owner = '';

    let epoch = 0;


    const esc = v => escapeHTML(
        String(v ?? '')
    );

    const role = () => CTProfile.role();

    const identity = () =>
        `${role()}:${state.active || ''}`;

    const progress = () =>
        state.students?.[state.active] || {};


    // ==========================================
    // 3. ROLE AND PHASE VALIDATION
    // ==========================================

    const allowed = () => {

        if (!CTProfile.canOpen('theory')) {
            return false;
        }

        if (role() === 'teacher') {
            return true;
        }

        if (role() !== 'student') {
            return false;
        }

        const p = progress();

        return Boolean(
            p.tests?.pre &&
            !p.tests?.post &&
            p.activeStage == null
        );

    };


    const item = () =>
        bank[ids[skill]][level];


    const moves = {
        U: [0, -1],
        D: [0, 1],
        L: [-1, 0],
        R: [1, 0]
    };


    const arrows = {
        U: '↑',
        D: '↓',
        L: '←',
        R: '→'
    };


    // ==========================================
    // 4. SAVED TRAINER RECORDS
    // ==========================================

    const record = (p, i, j) =>

        p?.trainers?.[`${ids[i]}:${j}`] || {};


    const count = n =>

        Number.isInteger(n) && n >= 0
            ? n
            : 0;


    // ==========================================
    // 5. INDIVIDUAL TRAINER STATISTICS
    // ==========================================

    function stats(p, i = null) {

        let done = 0;

        let attempts = 0;

        let errors = 0;


        for (let k = 0; k < ids.length; k++) {

            if (i !== null && i !== k) {
                continue;
            }

            for (let j = 0; j < 3; j++) {

                const r = record(p, k, j);

                done += Number(
                    r.completed === true
                );

                attempts += count(r.attempts);

                errors += count(r.errors);

            }

        }


        return {
            done,
            attempts,
            errors
        };

    }


    // ==========================================
    // 6. ADAPTIVE EXERCISE RECOMMENDATION
    // ==========================================

    function nextExercise(p) {

        let first = null;


        for (let i = 0; i < ids.length; i++) {

            for (let j = 0; j < 3; j++) {

                const r = record(p, i, j);


                if (r.completed === true) {
                    continue;
                }


                // Қате тексеруі бар тапсырмаға
                // бірінші кезекте басымдық беру.

                if (count(r.errors) > 0) {
                    return {i, j};
                }


                if (!first) {
                    first = {i, j};
                }

            }

        }

        return first;

    }


    // ==========================================
    // 7. ROBOT SIMULATION
    // ==========================================

    // Мұғалімнің танысу режиміне арналған.
    // Оқушының нәтижесін сервер тексереді.

    function simulate(q, steps) {

        let pos = q.start;

        const path = [pos];


        for (let i = 0; i < steps.length; i++) {

            const delta = moves[steps[i]];


            if (!delta) {

                return {
                    ok: false,
                    pos,
                    path,
                    message: 'Команда жарамсыз.'
                };

            }


            const x = pos % 5 + delta[0];

            const y = Math.floor(pos / 5) + delta[1];


            if (
                x < 0 || x >= 5 ||
                y < 0 || y >= 5
            ) {

                return {
                    ok: false,
                    pos,
                    path,
                    message: `${i + 1}-командада алаң шекарасынан шығуға әрекет жасалды.`
                };

            }


            const next = y * 5 + x;


            if (q.walls.includes(next)) {

                return {
                    ok: false,
                    pos,
                    path,
                    message: `${i + 1}-командада робот кедергіге кездесті.`
                };

            }


            pos = next;

            path.push(pos);

        }


        return {

            ok: pos === q.goal,

            pos,

            path,

            message: pos === q.goal

                ? 'Робот мақсатқа жетті!'

                : 'Робот мақсатқа әлі жеткен жоқ. Соңғы орнын тексер.'

        };

    }


    // ==========================================
    // 8. RESET CURRENT EXERCISE
    // ==========================================

    function reset() {

        picked = [];

        commands = [];

        result = null;

        retry = null;

        epoch++;

    }


    // ==========================================
    // 9. BUTTON GENERATOR
    // ==========================================

    function button(
        action,
        label,
        value = '',
        extra = ''
    ) {

        return `

            <button
                type="button"
                class="btn outline"
                data-lab="${action}"
                data-value="${esc(value)}"
                ${extra}
            >

                ${esc(label)}

            </button>

        `;

    }


    // ==========================================
    // 10. INTERACTIVE ROBOT BOARD
    // ==========================================

    function board(q) {

        const s = result || {

            pos: q.start,

            path: [q.start]

        };


        return `

            <div
                class="ct-lab-board"
                role="img"
                aria-label="Робот алаңы"
            >

                ${Array.from(
                    {length: 25},
                    (_, i) => {

                        const cls =

                            q.walls.includes(i)

                                ? 'wall'

                                : i === q.goal

                                    ? 'goal'

                                    : s.path.includes(i)

                                        ? 'visited'

                                        : '';


                        return `

                            <div class="ct-lab-cell ${cls}">

                                ${i === s.pos

                                    ? '🤖'

                                    : i === q.goal

                                        ? '⚑'

                                        : q.walls.includes(i)

                                            ? '■'

                                            : i === q.start

                                                ? 'Б'

                                                : ''

                                }

                            </div>

                        `;

                    }

                ).join('')}

            </div>


            <p class="muted">

                🤖 Робот · ⚑ Мақсат · ■ Кедергі
                · Б — бастапқы орын

            </p>


            <div class="ct-lab-actions">

                ${Object.keys(arrows).map(k =>

                    button(

                        'move',

                        arrows[k],

                        k,

                        commands.length >= 40
                            ? 'disabled'
                            : ''

                    )

                ).join('')}

            </div>


            <p class="ct-lab-sequence">

                ${commands.length

                    ? commands.map(k =>
                        arrows[k]
                    ).join(' ')

                    : 'Командаларды таңда'

                }

            </p>


            <div class="ct-lab-actions">

                ${button(

                    'undo',

                    'Соңғысын өшіру',

                    '',

                    commands.length ? '' : 'disabled'

                )}


                ${button(

                    'check',

                    'Орындау',

                    '',

                    commands.length ? '' : 'disabled'

                )}

            </div>

        `;

    }


    // ==========================================
    // 11. GENERAL PROGRESS SUMMARY
    // ==========================================

    function summary(p) {

        const s = stats(p);


        return `

            <div class="ct-lab-stats">

                <span>

                    Орындалды:

                    <b>${s.done}/15</b>

                </span>


                <span>

                    Талпыныстар:

                    <b>${s.attempts}</b>

                </span>


                <span>

                    Қате тексерулер:

                    <b>${s.errors}</b>

                </span>

            </div>

        `;

    }


    // ==========================================
    // 12. TRAINER INTERFACE
    // ==========================================

    function content() {

        const q = item();

        const multi = skill === 0 || skill === 2;

        const student = role() === 'student';

        const p = progress();

        const r = record(p, skill, level);


        return `

            ${student

                ? summary(p)

                : `

                    <p class="muted">

                        Мұғалімнің танысу режимі.
                        Нәтиже сақталмайды.

                    </p>

                `

            }


            <!-- SKILL SELECTION -->

            <div class="ct-lab-actions">

                ${names.map((n, i) =>

                    button(

                        'skill',

                        n + (

                            student

                                ? \` (${stats(p, i).done}/3)\`

                                : ''

                        ),

                        i,

                        \`aria-pressed="${skill === i}"\`

                    )

                ).join('')}

            </div>


            <!-- LEVEL SELECTION -->

            <div class="ct-lab-actions">

                ${levels.map((n, i) =>

                    button(

                        'level',

                        n + (

                            student &&
                            record(p, skill, i).completed === true

                                ? ' ✓'

                                : ''

                        ),

                        i,

                        \`aria-pressed="${level === i}"\`

                    )

                ).join('')}

            </div>


            <h2>

                ${esc(q.title)}

            </h2>


            <p>

                ${esc(q.prompt)}

            </p>


            <!-- SAVED LEVEL STATISTICS -->

            ${student

                ? \`

                    <p class="muted">

                        Осы деңгей:

                        ${count(r.attempts)} талпыныс

                        · ${count(r.errors)} қате тексеру

                        · ${r.completed === true

                            ? 'Орындалған'

                            : 'Әлі орындалмаған'

                        }

                    </p>

                \`

                : ''

            }


            <!-- EXERCISE CONTENT -->

            ${skill === 3

                ? board(q)

                : \`

                    ${q.sequence

                        ? \`

                            <div class="ct-lab-pattern">

                                ${q.sequence.map(x =>

                                    \`<span>${esc(x)}</span>\`

                                ).join('')}

                            </div>

                        \`

                        : ''

                    }


                    ${q.code

                        ? \`

                            <pre class="ct-lab-code">${esc(q.code)}</pre>

                        \`

                        : ''

                    }


                    <p class="muted">

                        ${multi

                            ? 'Бірнеше жауап таңдауға болады.'

                            : 'Бір дұрыс нұсқаны таңда.'

                        }

                    </p>


                    <div class="ct-lab-options">

                        ${q.options.map((x, i) =>

                            button(

                                'pick',

                                x,

                                i,

                                \`aria-pressed="${picked.includes(i)}"\`

                            )

                        ).join('')}

                    </div>


                    ${button(

                        'check',

                        'Жауапты тексеру',

                        '',

                        picked.length ? '' : 'disabled'

                    )}

                \`

            }


            ${pending

                ? '<p role="status">Нәтиже тексерілуде…</p>'

                : ''

            }


            ${result

                ? \`

                    <div
                        class="ct-lab-feedback ${result.ok ? 'good' : 'retry'}"
                        role="status"
                    >

                        ${esc(result.message)}

                    </div>

                \`

                : ''

            }


            <!-- NAVIGATION ACTIONS -->

            <div class="ct-lab-actions">

                ${button('reset', 'Қайта орындау')}

                ${button('next', 'Келесі жаттығу')}

                ${button('exit', 'Теорияға оралу')}

            </div>

        `;

    }


    // ==========================================
    // 13. TRAINER PAGE
    // ==========================================

    function lab() {

        return \`

            ${heading(

                'INTERACTIVE LEARNING LAB',

                'Интерактивті тренажерлер',

                'Бес дағды · 15 жаттығу · үш деңгей'

            )}


            <section class="panel" id="ctLab">

                ${content()}

            </section>


            <p class="muted">

                Жаттығулар диагностикалық балға әсер етпейді.

                Оқушының тексерілген нәтижелері
                серверде сақталады.

            </p>

        \`;

    }


    function paint() {

        const root = document.getElementById(
            'ctLab'
        );


        if (root) {

            root.innerHTML = content();


            if (pending) {

                root.querySelectorAll('button')

                    .forEach(b => b.disabled = true);

            }

        }

    }


    function open(index = 0, stage = 0) {

        if (

            !allowed() ||

            busy ||

            pending ||

            !Number.isInteger(index) ||

            index < 0 ||

            index >= ids.length ||

            !Number.isInteger(stage) ||

            stage < 0 ||

            stage > 2

        ) {

            return;

        }


        skill = index;

        level = stage;

        reset();

        active = true;

        owner = identity();

        selectedLesson = null;

        navigate('theory');

    }


    // ==========================================
    // 14. PERSONAL LEARNING PATH INTEGRATION
    // ==========================================

    function homePanel() {

        const p = progress();

        const n = nextExercise(p);


        return \`

            <section class="panel">

                <h2>

                    Тренажер бойынша жеке ұсыныс

                </h2>


                ${summary(p)}


                <div class="ct-lab-stats">

                    ${names.map((name, i) => \`

                        <span>

                            ${esc(name)}:

                            <b>${stats(p, i).done}/3</b>

                        </span>

                    \`).join('')}

                </div>


                ${n

                    ? \`

                        <p>

                            Ұсынылатын жаттығу:

                            <strong>

                                ${esc(bank[ids[n.i]][n.j].title)}

                            </strong>

                            · ${esc(levels[n.j])}

                        </p>


                        ${button(

                            'recommend',

                            'Жаттығуды ашу',

                            \`${n.i}:${n.j}\`

                        )}

                    \`

                    : \`

                        <p>

                            Барлық 15 жаттығу кемінде
                            бір рет дұрыс орындалған.

                        </p>

                    \`

                }


                <p class="muted">

                    Бұл ұсыныс практикалық AI Coach
                    тапсырмаларынан бөлек.

                    Қате тексеруі бар аяқталмаған
                    деңгейлерге басымдық беріледі.

                </p>

            </section>

        \`;

    }


    // ==========================================
    // 15. TEACHER TRAINER ANALYTICS
    // ==========================================

    function teacherPanel() {

        const rows = Object.entries(
            state.students || {}
        ).sort(
            ([a], [b]) => a.localeCompare(b)
        );


        return \`

            <section class="panel">

                <h2>

                    Тренажер нәтижелері

                </h2>


                <p class="muted">

                    Барлық өз сыныптарыңыздың нәтижелері.

                    0 — тіркелген талпыныс жоқ.

                </p>


                <div class="table-wrap">

                    <table>

                        <thead>

                            <tr>

                                <th>Оқушы</th>

                                ${names.map(n => \`

                                    <th>${esc(n)} /3</th>

                                \`).join('')}

                                <th>Барлығы /15</th>

                                <th>Талпыныс</th>

                                <th>Қате</th>

                            </tr>

                        </thead>


                        <tbody>

                            ${rows.map(([code, p]) => {

                                const s = stats(p);


                                return \`

                                    <tr>

                                        <td>${esc(code)}</td>

                                        ${ids.map((_, i) => \`

                                            <td>${stats(p, i).done}</td>

                                        \`).join('')}

                                        <td>${s.done}</td>

                                        <td>${s.attempts}</td>

                                        <td>${s.errors}</td>

                                    </tr>

                                \`;

                            }).join('') ||

                                '<tr><td colspan="9">Оқушылар жоқ.</td></tr>'

                            }

                        </tbody>

                    </table>

                </div>

            </section>

        \`;

    }


    // ==========================================
    // 16. REQUEST IDENTIFIER
    // ==========================================

    function requestId() {

        return Array.from(

            crypto.getRandomValues(
                new Uint8Array(16)
            ),

            x => x.toString(16).padStart(2, '0')

        ).join('');

    }


    // ==========================================
    // 17. SERVER-SIDE ANSWER CHECKING
    // ==========================================

    async function check() {

        const q = item();


        const answer = skill === 3

            ? [...commands]

            : [...picked].sort(
                (a, b) => a - b
            );


        if (

            !answer.length ||

            pending ||

            busy ||

            !allowed()

        ) {

            return;

        }


        // ======================================
        // TEACHER PREVIEW
        // ======================================

        if (role() === 'teacher') {

            if (skill === 3) {

                result = simulate(q, answer);

            } else {

                const ok =

                    answer.length === q.correct.length &&

                    q.correct.every(
                        n => answer.includes(n)
                    );


                result = {

                    ok,

                    message: ok

                        ? 'Дұрыс! ' + q.explanation

                        : q.hint

                };

            }


            paint();

            return;

        }


        // ======================================
        // STUDENT REQUEST
        // ======================================

        const account = identity();

        const version = epoch;

        const isRoute = skill === 3;


        const payload = {

            skill: ids[skill],

            level,

            answer

        };


        const signature = JSON.stringify(
            payload
        );


        if (

            !retry ||

            retry.signature !== signature

        ) {

            retry = {

                signature,

                id: requestId()

            };

        }


        payload.request_id = retry.id;


        pending = true;

        busy = true;

        result = null;

        paint();


        try {

            const data = await api(

                'trainer-attempt',

                payload

            );


            // Басқа профильге өткен жағдайда
            // бұрынғы деректерді көрсетпеу.

            if (identity() !== account) {
                return;
            }


            const r = data.result;


            if (

                !r ||

                typeof r.ok !== 'boolean' ||

                !data.state ||

                (

                    isRoute &&

                    (

                        !Array.isArray(r.path) ||

                        !Number.isInteger(r.pos)

                    )

                )

            ) {

                throw new Error(

                    'Сервер жауабы жарамсыз.'

                );

            }


            // Сервердің жаңартылған деректерін алу.

            setState(data);


            if (

                epoch !== version ||

                !active

            ) {

                return;

            }


            retry = null;


            result = isRoute

                ? r

                : {

                    ok: r.ok,

                    message: r.ok

                        ? 'Дұрыс! ' + q.explanation

                        : q.hint

                };

        }


        catch (error) {

            if (

                identity() === account &&

                epoch === version &&

                active

            ) {

                result = {

                    ok: false,

                    pos: q.start,

                    path: [q.start],

                    message: \`Нәтиже расталмады: ${error.message}. Сол жауапты қайта жіберуге болады.\`

                };

            }

        }


        finally {

            pending = false;

            busy = false;


            if (

                identity() === account &&

                active &&

                currentPage === 'theory'

            ) {

                paint();

            }

        }

    }


    // ==========================================
    // 18. APPLICATION INTEGRATION
    // ==========================================

    function install() {

        const oldTheory = renderers.theory;

        const oldHome = renderers.home;

        const oldTeacher = renderers.teacher;


        renderers.theory = () =>

            active &&

            owner === identity() &&

            allowed()

                ? lab()

                : oldTheory() + \`

                    <section class="panel">

                        <h2>Интерактивті тренажерлер</h2>

                        <p>Теорияны тәжірибеде тексер.</p>

                        ${button(

                            'open',

                            'Тренажерді ашу',

                            Math.max(
                                0,
                                ids.indexOf(selectedLesson)
                            )

                        )}

                    </section>

                \`;


        renderers.home = (...args) => {

            const html = oldHome(...args);


            return role() === 'student' && allowed()

                ? html + homePanel()

                : html;

        };


        renderers.teacher = (...args) => {

            const html = oldTeacher(...args);


            return role() === 'teacher' &&

                html.includes('id="wsFilter"')

                    ? html + teacherPanel()

                    : html;

        };


        // ======================================
        // 19. INTERACTIVE TRAINER STYLES
        // ======================================

        const style = document.createElement(
            'style'
        );


        style.textContent = \`

            #ctLab {
                display: grid;
                gap: 16px;
                line-height: 1.65;
            }

            .ct-lab-actions,
            .ct-lab-stats {
                display: flex;
                flex-wrap: wrap;
                gap: 8px;
                margin: 8px 0;
            }

            .ct-lab-stats span {
                border: 1px solid #dbe0ea;
                border-radius: 8px;
                padding: 8px 12px;
            }

            #ctLab button[aria-pressed="true"] {
                background: #6350c9;
                color: white;
                border-color: #6350c9;
            }

            .ct-lab-options {
                display: grid;
                gap: 8px;
            }

            .ct-lab-options button {
                text-align: left;
                justify-content: flex-start;
                white-space: normal;
            }

            .ct-lab-pattern {
                display: flex;
                flex-wrap: wrap;
                gap: 9px;
            }

            .ct-lab-pattern span {
                background: #eeebff;
                color: #6350c9;
                padding: 12px;
                border-radius: 9px;
                font-size: 22px;
                font-weight: 700;
            }

            .ct-lab-code {
                background: #191d30;
                color: #fff;
                padding: 16px;
                border-radius: 12px;
                overflow: auto;
                line-height: 1.7;
            }

            .ct-lab-board {
                display: grid;
                grid-template-columns: repeat(5, 1fr);
                gap: 5px;
                width: min(100%, 350px);
                margin: auto;
            }

            .ct-lab-cell {
                aspect-ratio: 1;
                display: grid;
                place-items: center;
                background: #f0f2f7;
                border: 1px solid #dbe0ea;
                border-radius: 6px;
                font-size: 22px;
            }

            .ct-lab-cell.wall {
                background: #8d95a5;
                color: white;
            }

            .ct-lab-cell.goal {
                background: #b5e6d1;
                color: #187b68;
            }

            .ct-lab-cell.visited {
                background: #ddd5ff;
            }

            .ct-lab-sequence {
                padding: 12px;
                background: #f4f2ff;
                color: #6350c9;
                border-radius: 9px;
                overflow-wrap: anywhere;
            }

            .ct-lab-feedback {
                padding: 14px;
                border-radius: 9px;
            }

            .ct-lab-feedback.good {
                background: #e6f6f0;
                color: #166b56;
            }

            .ct-lab-feedback.retry {
                background: #fff4df;
                color: #805818;
            }

            .ct-lab-nav[hidden] {
                display: none !important;
            }

        \`;


        document.head.appendChild(style);


        // ======================================
        // 20. SIDEBAR NAVIGATION
        // ======================================

        const links = [

            [

                '#sidebar .nav-item[data-page="theory"]',

                'nav-item',

                'student'

            ],

            [

                '#ctTeacherNav [data-ws-page="theory"]',

                'ct-ws-nav',

                'teacher'

            ]

        ];


        for (const [selector, cls, r] of links) {

            const anchor = document.querySelector(
                selector
            );


            if (!anchor) {
                continue;
            }


            anchor.insertAdjacentHTML(

                'afterend',

                \`

                    <button
                        type="button"
                        class="${cls} ct-lab-nav"
                        data-lab="open"
                        data-value="0"
                        data-lab-role="${r}"
                        hidden
                    >

                        <span class="nav-icon">

                            ${icon('workflow')}

                        </span>

                        Тренажерлер

                    </button>

                \`

            );

        }


        // ======================================
        // 21. PROFILE SYNCHRONIZATION
        // ======================================

        const oldSync = CTProfile.sync;


        CTProfile.sync = (...args) => {

            if (

                active &&

                (

                    owner !== identity() ||

                    !allowed()

                )

            ) {

                active = false;

                reset();

            }


            const res = oldSync(...args);


            document.querySelectorAll(
                '.ct-lab-nav'
            ).forEach(b => {

                b.hidden =

                    b.dataset.labRole !== role();


                b.disabled = !allowed();


                b.title = b.disabled

                    ? 'Практикалық оқу кезінде қолжетімді.'

                    : '';


                b.classList.toggle(

                    'active',

                    active &&
                    currentPage === 'theory'

                );

            });


            const title = document.getElementById(
                'pageTitle'
            );


            if (

                title &&

                active &&

                currentPage === 'theory'

            ) {

                title.textContent =

                    'Интерактивті тренажерлер';

            }


            return res;

        };


        // ======================================
        // 22. PAGE RENDERING
        // ======================================

        const oldRender = render;


        render = (...args) => {

            const res = oldRender(...args);


            if (

                active &&

                currentPage === 'theory'

            ) {

                document.querySelectorAll(

                    '.ct-lab-nav:not([hidden])'

                ).forEach(b =>

                    b.classList.add('active')

                );


                document.querySelectorAll(

                    '[data-page="theory"],' +
                    '[data-ws-page="theory"]'

                ).forEach(b =>

                    b.classList.remove('active')

                );

            }


            return res;

        };

    }


    // ==========================================
    // 23. MODULE INITIALIZATION
    // ==========================================

    const oldInit = CTProfile.init;

    let installed = false;


    CTProfile.init = function (...args) {

        const res = oldInit.apply(this, args);


        if (!installed) {

            installed = true;

            install();

        }


        return res;

    };


    // ==========================================
    // 24. INTERACTIVE EVENT HANDLING
    // ==========================================

    document.addEventListener('click', e => {

        const b = e.target.closest('button');


        if (!b) {
            return;
        }


        if (!b.dataset.lab) {

            if (

                b.matches(

                    '[data-page],' +

                    '[data-lesson],' +

                    '[data-ws-page],' +

                    '[data-task],' +

                    '#ctLogout,' +

                    '#profileButton'

                )

            ) {

                active = false;

                reset();

            }

            return;

        }


        e.preventDefault();

        e.stopImmediatePropagation();


        if (

            b.disabled ||

            !allowed() ||

            busy ||

            pending

        ) {

            return;

        }


        const a = b.dataset.lab;

        const v = b.dataset.value;


        // Open trainer.

        if (a === 'open') {

            open(Number(v));

            return;

        }


        // Open recommended exercise.

        if (a === 'recommend') {

            const [i, j] = v.split(':').map(Number);

            open(i, j);

            return;

        }


        if (

            !active ||

            owner !== identity() ||

            currentPage !== 'theory'

        ) {

            return;

        }


        // Exit trainer.

        if (a === 'exit') {

            active = false;

            selectedLesson = ids[skill];

            reset();

            render();

            return;

        }


        // Select skill.

        if (

            a === 'skill' &&

            Number.isInteger(Number(v)) &&

            Number(v) >= 0 &&

            Number(v) < 5

        ) {

            skill = Number(v);

            level = 0;

            reset();

        }


        // Select level.

        if (

            a === 'level' &&

            Number.isInteger(Number(v)) &&

            Number(v) >= 0 &&

            Number(v) < 3

        ) {

            level = Number(v);

            reset();

        }


        // Next exercise.

        if (a === 'next') {

            level++;


            if (level === 3) {

                level = 0;

                skill = (skill + 1) % 5;

            }


            reset();

        }


        // Restart current exercise.

        if (a === 'reset') {

            reset();

        }


        // Select an answer.

        if (a === 'pick' && skill !== 3) {

            const n = Number(v);


            if (

                !Number.isInteger(n) ||

                n < 0 ||

                n >= item().options.length

            ) {

                return;

            }


            picked = skill === 0 || skill === 2

                ? (

                    picked.includes(n)

                        ? picked.filter(x => x !== n)

                        : [...picked, n]

                )

                : [n];


            result = null;

            retry = null;

        }


        // Add robot command.

        if (

            a === 'move' &&

            skill === 3 &&

            Object.hasOwn(moves, v) &&

            commands.length < 40

        ) {

            commands.push(v);

            result = null;

            retry = null;

        }


        // Remove previous command.

        if (a === 'undo' && skill === 3) {

            commands.pop();

            result = null;

            retry = null;

        }


        // Check and save answer.

        if (a === 'check') {

            check();

            return;

        }


        paint();

    }, true);

})();