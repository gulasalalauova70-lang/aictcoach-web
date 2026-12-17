"""
AI Computational Thinking Coach
v8.8 — Stability and Security
"""

import json
import threading
import webbrowser
import secrets
import time
import re
import os
import sqlite3
import hmac

from copy import deepcopy
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit, parse_qs
from http.cookies import SimpleCookie
from datetime import datetime, timezone

import database as D
import ai_coach as AI

from analytics import calculate


# ==========================================
# 1. PROJECT CONFIGURATION
# ==========================================

BASE = Path(__file__).resolve().parent

DATA = json.loads(
    (BASE / 'curriculum.json').read_text(
        encoding='utf-8'
    )
)

TASKS = {
    t['id']: t
    for t in DATA['tasks']
}

SKILLS = {
    s['id']: s
    for s in DATA['skills']
}

STAGES = DATA['stages']

HOST = '127.0.0.1'

PORT = int(
    os.environ.get('CT_PORT', '8000')
)

URL = f'http://{HOST}:{PORT}/index10.html?v=8.8-stable'


# ==========================================
# 2. STATIC FILES
# ==========================================

STATIC = {
    '/index10.html',
    '/styleAI.css',
    '/app.js',
    '/roles.js',
    '/trainers.js',
    '/research_center.js',
    '/learning_path.js'
}


# ==========================================
# 3. CONCURRENCY CONFIGURATION
# ==========================================

LOCK = threading.RLock()

AI_PENDING = set()

AI_LIMIT = max(
    1,
    min(
        4,
        int(os.environ.get('CT_AI_LIMIT', '1'))
    )
)

TEACHER_INVITE = secrets.token_urlsafe(18)


# ==========================================
# 4. HELPER FUNCTIONS
# ==========================================

def now():
    return datetime.now(
        timezone.utc
    ).isoformat()


class Problem(Exception):

    def __init__(self, message, status=400):
        super().__init__(message)
        self.message = message
        self.status = status


def require(
    condition,
    msg='Бұл әрекетке рұқсат жоқ.',
    status=403
):
    if not condition:
        raise Problem(msg, status)


def string(v, limit):

    require(
        isinstance(v, str)
        and 0 < len(v.strip()) <= limit,
        'Мәтін көлемін тексеріңіз.',
        400
    )

    return v.strip()


def task_id(body):

    i = body.get('task')

    require(
        type(i) is int and i in TASKS,
        'Тапсырма табылмады.',
        400
    )

    return i


# ==========================================
# 5. CLASS MANAGEMENT
# ==========================================

def join_code(body):

    code = string(
        body.get('join_code'),
        12
    ).upper()

    require(
        re.fullmatch(r'[0-9A-F]{12}', code),
        'Сынып коды 12 таңбадан тұруы керек.',
        400
    )

    return code


def owned_class(db, teacher_code, class_id):

    require(
        type(class_id) is int
        and class_id > 0,
        'Алдымен сыныпты таңдаңыз.',
        400
    )

    row = db.execute(
        '''
        SELECT id, join_code
        FROM classes
        WHERE id=? AND teacher_code=?
        ''',
        (class_id, teacher_code)
    ).fetchone()

    require(
        row is not None,
        'Сынып табылмады немесе рұқсат жоқ.',
        404
    )

    return row


def attach_student(db, student_code, invitation):

    try:

        return D.join_class(
            db,
            student_code,
            invitation
        )

    except ValueError as e:

        raise Problem(str(e), 400) from e

    except PermissionError as e:

        raise Problem(str(e), 403) from e


# ==========================================
# 6. RESEARCH STAGES
# ==========================================

def practice(p):

    return (
        'pre' in p['tests']
        and 'post' not in p['tests']
        and p['activeStage'] is None
    )


def stage_allowed(p, s):

    if s not in STAGES or s in p['tests']:
        return False

    if p['activeStage'] not in (None, s):
        return False

    if s == 'pre':
        return not p['completed']

    if s == 'post':

        return (
            'pre' in p['tests']
            and set(p['completed']) == set(TASKS)
        )

    return 'post' in p['tests']


# ==========================================
# 7. HTTP SERVER
# ==========================================

class Handler(SimpleHTTPRequestHandler):

    def __init__(self, *args, **kw):

        super().__init__(
            *args,
            directory=str(BASE),
            **kw
        )


    # ======================================
    # SECURITY HEADERS
    # ======================================

    def end_headers(self):

        self.send_header(
            'Cache-Control',
            'no-store'
        )

        self.send_header(
            'X-Content-Type-Options',
            'nosniff'
        )

        self.send_header(
            'X-Frame-Options',
            'DENY'
        )

        super().end_headers()


    # ======================================
    # JSON RESPONSE
    # ======================================

    def output(self, data, status=200, cookie=None):

        raw = json.dumps(
            data,
            ensure_ascii=False
        ).encode()

        self.send_response(status)

        self.send_header(
            'Content-Type',
            'application/json; charset=utf-8'
        )

        self.send_header(
            'Content-Length',
            str(len(raw))
        )

        if cookie is not None:

            self.send_header(
                'Set-Cookie',

                f'ct_session={cookie}; '
                'Path=/; HttpOnly; SameSite=Strict'

                + (
                    '; Max-Age=0'
                    if not cookie
                    else '; Max-Age=28800'
                )
            )

        self.end_headers()

        try:
            self.wfile.write(raw)

        except (BrokenPipeError, ConnectionResetError):
            pass


    # ======================================
    # SESSION TOKEN
    # ======================================

    def token(self):

        try:

            return SimpleCookie(
                self.headers.get('Cookie', '')
            )['ct_session'].value

        except Exception:
            return ''


    # ======================================
    # AUTHENTICATED USER
    # ======================================

    def user(self, db):

        user = D.session(
            db,
            self.token()
        )

        require(
            user is not None,
            'Алдымен профильге кіріңіз.',
            401
        )

        return user


    # ======================================
    # 8. SCIENTIFIC RESEARCH CENTER
    # ======================================

    def report(self, db, u):

        require(u['role'] == 'teacher')

        try:

            import reports as R

        except ImportError as e:

            raise Problem(
                'reports.py файлын және қажетті '
                'модульдерді тексеріңіз.',
                503
            ) from e

        query = parse_qs(
            urlsplit(self.path).query,
            keep_blank_values=True
        )

        def param(key, default=''):

            return query.get(
                key,
                [default]
            )[0]


        # Есеп форматын тексеру.

        fmt = param(
            'format',
            'preview'
        )

        require(
            fmt in (
                'preview',
                'xlsx',
                'docx',
                'pdf'
            ),
            'Файл форматы жарамсыз.',
            400
        )


        # AI диалогтарын қосу параметрі.

        dialogs = param(
            'dialogs',
            '0'
        )

        require(
            dialogs in ('0', '1'),
            'Диалогтарды қосу параметрі жарамсыз.',
            400
        )

        try:

            # Бір есепке алынатын деректердің
            # біртұтас күйін сақтау.

            if not db.in_transaction:
                db.execute('BEGIN')

            snapshot = D.scoped_snapshot(
                db,
                u
            )

            db.commit()

            report = R.make_data(
                snapshot,
                DATA,
                class_id=param('class_id'),
                student=param('student'),
                dialogs=dialogs == '1'
            )


            # Есепті алдын ала қарау.

            if fmt == 'preview':

                preview = {
                    key: value
                    for key, value in report.items()
                    if key != 'logs'
                }

                preview['log_count'] = len(
                    report['logs']
                )

                return self.output(preview)


            # Excel, Word немесе PDF құру.

            raw, mime, filename = R.generate(
                report,
                fmt
            )

        except R.ReportError as e:

            raise Problem(
                str(e),
                400
            ) from e

        except ImportError as e:

            raise Problem(
                'Есепке қажетті Python '
                'кітапханалары орнатылмаған.',
                503
            ) from e


        # Файлды браузерге жіберу.

        self.send_response(200)

        self.send_header(
            'Content-Type',
            mime
        )

        self.send_header(
            'Content-Length',
            str(len(raw))
        )

        self.send_header(
            'Content-Disposition',
            f'attachment; filename="{filename}"'
        )

        self.end_headers()

        try:
            self.wfile.write(raw)

        except (BrokenPipeError, ConnectionResetError):
            pass


    # ======================================
    # 9. GET REQUESTS
    # ======================================

    def do_GET(self):

        path = urlsplit(self.path).path

        if path == '/':

            self.path = '/index10.html?v=8.8-stable'

            path = '/index10.html'


        # Рұқсат етілген статикалық файлдар.

        if path in STATIC:
            return super().do_GET()


        # Оқу материалдары.

        if path == '/api/materials':

            return self.output({

                'skills': DATA['skills'],

                'tasks': DATA['tasks'],

                'rubric': DATA['rubric'],

                'stages': {

                    key: {
                        **value,
                        'questions': []
                    }

                    for key, value in STAGES.items()

                }

            })

        try:

            with D.connect() as db:

                u = self.user(db)


                # Ғылыми есептер.

                if path == '/api/report':

                    return self.report(
                        db,
                        u
                    )


                # Пайдаланушы сессиясын қалпына келтіру.

                if path == '/api/state':

                    return self.output({

                        'state': D.scoped_snapshot(
                            db,
                            u
                        ),

                        'role': u['role'],

                        'code': u['code']

                    })


                # AI моделінің жағдайы.

                if path == '/api/status':

                    return self.output(
                        AI.status()
                    )


                # Мұғалімнің сыныптары.

                if path == '/api/classes':

                    require(
                        u['role'] == 'teacher'
                    )

                    return self.output({

                        'classes': D.list_classes(
                            db,
                            u['code']
                        )

                    })


                # Ғылыми аналитика.

                if path == '/api/analytics':

                    require(
                        u['role'] == 'teacher'
                    )

                    return self.output(

                        calculate(

                            D.scoped_snapshot(
                                db,
                                u
                            )['students']

                        )

                    )


                # Диагностикалық тапсырмалар.

                if path == '/api/questions':

                    if u['role'] == 'teacher':

                        return self.output({

                            'questions': {
                                s: v['questions']
                                for s, v in STAGES.items()
                            }

                        })

                    p = D.get_progress(
                        db,
                        u['code']
                    )

                    require(
                        p is not None,
                        'Оқушының профилі табылмады.',
                        404
                    )

                    s = p['activeStage']

                    require(s in STAGES)

                    return self.output({

                        'questions': {
                            s: STAGES[s]['questions']
                        }

                    })

                raise Problem(
                    'Табылмады.',
                    404
                )

        except Problem as e:

            self.output(
                {'error': e.message},
                e.status
            )

        except PermissionError:

            self.output({
                'error': 'Бұл әрекетке рұқсат жоқ.'
            }, 403)

        except sqlite3.OperationalError as e:

            print(
                'SQLite:',
                type(e).__name__,
                flush=True
            )

            self.output({
                'error': 'Деректер қоры уақытша қолжетімсіз.'
            }, 503)

        except Exception as e:

            print(
                type(e).__name__,
                flush=True
            )

            self.output({
                'error': 'Сервер қатесі.'
            }, 500)


    # ======================================
    # 10. HEAD REQUESTS
    # ======================================

    def do_HEAD(self):

        if urlsplit(self.path).path in STATIC:
            return super().do_HEAD()

        self.send_error(404)


    # ======================================
    # 11. NON-BLOCKING AI COACH
    # ======================================

    def coach(self, body):

        reserved = False

        try:

            # ==================================
            # PHASE 1. PREPARE AI REQUEST
            # ==================================

            with LOCK, D.connect() as db:

                u = self.user(db)

                require(
                    u['role'] == 'student'
                )

                code = u['code']

                p = D.get_progress(
                    db,
                    code
                )

                require(
                    p is not None,
                    'Оқушының профилі табылмады.',
                    404
                )

                require(
                    practice(p),
                    'AI тек Pre-test пен Post-test '
                    'арасындағы жаттығуда қолжетімді.'
                )

                i = task_id(body)

                require(
                    i not in p['completed'],
                    'Тапсырма аяқталған.'
                )

                answer = string(
                    body.get('answer'),
                    3000
                )

                task = TASKS[i]

                key = str(i)


                # Диалогтың бастапқы күйін сақтау.

                previous = deepcopy(
                    p['logs'].get(key)
                )

                history = (

                    deepcopy(previous)

                    if previous is not None

                    else [

                        {
                            'role': 'assistant',

                            'text': task['hints'][0],

                            'level': 1,

                            'source': 'initial'
                        }

                    ]

                )

                require(
                    len(history) < 101,
                    'Диалог шегіне жеттіңіз.',
                    400
                )


                # Бір оқушы бір уақытта
                # бірнеше AI сұранысын жібере алмайды.

                require(
                    code not in AI_PENDING,
                    'Алдыңғы AI сұранысы әлі өңделуде.',
                    409
                )


                # AI моделінің жүктемесін шектеу.

                require(
                    len(AI_PENDING) < AI_LIMIT,
                    'AI қазір бос емес. '
                    'Сәл кейін қайталап көріңіз.',
                    429
                )

                AI_PENDING.add(code)

                reserved = True


            # ==================================
            # PHASE 2. AI ANALYSIS
            # ==================================
            #
            # AI талдауы кезінде жалпы LOCK
            # және деректер қорының байланысы бос.
            #
            # Басқа оқушылар платформаны
            # пайдалануды жалғастыра алады.

            answer_at = now()

            result = AI.analyze(
                task,
                SKILLS[task['skill']],
                answer,
                deepcopy(history)
            )


            # AI жауабының құрылымын тексеру.

            require(

                isinstance(result, dict)

                and result.get('role') == 'assistant'

                and isinstance(result.get('text'), str)

                and bool(result['text'].strip()),

                'AI жауабы жарамсыз.',

                503

            )


            # ==================================
            # PHASE 3. SAFE RESULT STORAGE
            # ==================================

            with LOCK, D.connect() as db:


                # Сессияның әлі белсенді екенін
                # қайта тексеру.

                u = self.user(db)

                require(
                    u['code'] == code
                    and u['role'] == 'student'
                )


                # Оқушының ең соңғы деректерін алу.

                p = D.get_progress(
                    db,
                    code
                )

                require(
                    p is not None,
                    'Оқушының профилі табылмады.',
                    404
                )


                # Оқу кезеңі өзгермегенін тексеру.

                require(
                    practice(p),
                    'Оқу кезеңі өзгерді.',
                    409
                )

                require(
                    i not in p['completed'],
                    'Тапсырма аяқталған.',
                    409
                )


                # Диалогтың үстінен жазылуына
                # жол бермеу.

                require(
                    p['logs'].get(key) == previous,
                    'Диалог өзгерді. Қайталап көріңіз.',
                    409
                )


                # Тек жаңа AI диалогын қосу.
                # Мұғалім бағалары және тренажер
                # нәтижелері өзгермейді.

                history.extend([

                    {
                        'role': 'user',

                        'text': answer,

                        'at': answer_at
                    },

                    {
                        **result,

                        'at': now()
                    }

                ])

                p['logs'][key] = history

                D.put_progress(
                    db,
                    code,
                    p
                )

                db.commit()

                snapshot = D.scoped_snapshot(
                    db,
                    u
                )

            return self.output({
                'state': snapshot
            })


        finally:

            # AI қатесі болған жағдайда да
            # сұраныс орнын міндетті түрде босату.

            if reserved:

                with LOCK:

                    AI_PENDING.discard(code)


    # ======================================
    # 12. POST REQUESTS
    # ======================================

    def do_POST(self):

        path = urlsplit(self.path).path

        try:

            # Сұраныстың шығу көзін тексеру.

            require(

                self.headers.get('Origin') in (
                    None,
                    f'http://{HOST}:{PORT}',
                    f'http://localhost:{PORT}',
                    'https://aictcoach-web.onrender.com'
                ),

                'Сұраныс көзі жарамсыз.'

            )


            # JSON форматын тексеру.

            require(

                self.headers.get(
                    'Content-Type',
                    ''
                ).split(';')[0].strip().lower()
                == 'application/json',

                'JSON қажет.',

                400

            )


            # Сұраныс көлемін тексеру.

            length = int(
                self.headers.get(
                    'Content-Length',
                    0
                )
            )

            require(
                0 < length <= 50000,
                'Сұраныс көлемі дұрыс емес.',
                400
            )

            body = json.loads(
                self.rfile.read(length)
            )

            require(
                isinstance(body, dict),
                'JSON объектісі қажет.',
                400
            )


            # ==================================
            # AI REQUEST — SEPARATE PROCESSING
            # ==================================

            if path == '/api/coach':

                return self.coach(body)


            # Қалған қысқа операциялар
            # ортақ LOCK арқылы қорғалады.

            with LOCK, D.connect() as db:


                # ==================================
                # 13. REGISTRATION
                # ==================================

                if path == '/api/register':

                    role = body.get('role')

                    require(
                        role in ('student', 'teacher'),
                        'Рөлді таңдаңыз.',
                        400
                    )

                    code = string(
                        body.get('code'),
                        10
                    ).upper()

                    pattern = (

                        r'T-[0-9]{3,6}'

                        if role == 'teacher'

                        else r'ST-[0-9]{3,6}'

                    )

                    require(
                        re.fullmatch(pattern, code),
                        'Профиль кодының форматы қате.',
                        400
                    )

                    password = body.get('password')

                    require(

                        isinstance(password, str)

                        and 10 <= len(password) <= 128

                        and password == password.strip(),

                        'Құпиясөз 10–128 таңба болуы '
                        'және шеттерінде бос орын болмауы керек.',

                        400

                    )

                    require(
                        password == body.get('confirm'),
                        'Құпиясөздер сәйкес емес.',
                        400
                    )


                    # Мұғалімді тіркеу рұқсат коды.

                    if role == 'teacher':

                        invite = body.get(
                            'invite',
                            ''
                        )

                        require(

                            isinstance(invite, str)

                            and hmac.compare_digest(
                                invite.strip().encode(),
                                TEACHER_INVITE.encode()
                            ),

                            'Мұғалімнің тіркелу рұқсат коды қате.',

                            403

                        )

                    invitation = None

                    if (
                        role == 'student'
                        and 'join_code' in body
                    ):

                        invitation = join_code(body)

                    D.create_user(
                        db,
                        code,
                        role,
                        password
                    )

                    if invitation is not None:

                        attach_student(
                            db,
                            code,
                            invitation
                        )

                    db.commit()

                    return self.output({

                        'ok': True,

                        'code': code

                    }, 201)


                # ==================================
                # 14. LOGIN
                # ==================================

                if path == '/api/login':

                    code = string(
                        body.get('code'),
                        12
                    ).upper()

                    role = body.get('role')

                    require(
                        role in ('student', 'teacher'),
                        'Рөлді таңдаңыз.',
                        400
                    )

                    password = string(
                        body.get('password'),
                        128
                    )

                    require(

                        D.authenticate(
                            db,
                            code,
                            role,
                            password
                        ),

                        'Код немесе құпиясөз қате.',

                        401

                    )


                    # Бұрынғы сессияны жою.

                    db.execute(
                        'DELETE FROM sessions WHERE token=?',
                        (self.token(),)
                    )


                    # Жаңа сессияны құру.

                    token = secrets.token_urlsafe(32)

                    db.execute(

                        'INSERT INTO sessions VALUES(?,?,?)',

                        (
                            token,
                            code,
                            time.time() + 28800
                        )

                    )

                    db.commit()

                    return self.output({

                        'state': D.scoped_snapshot(

                            db,

                            {
                                'code': code,
                                'role': role
                            }

                        )

                    }, cookie=token)


                # ==================================
                # AUTHENTICATED USER
                # ==================================

                u = self.user(db)

                code = u['code']

                role = u['role']


                # ==================================
                # 15. LOGOUT
                # ==================================

                if path == '/api/logout':

                    db.execute(
                        'DELETE FROM sessions WHERE token=?',
                        (self.token(),)
                    )

                    db.commit()

                    return self.output(
                        {'ok': True},
                        cookie=''
                    )


                # ==================================
                # 16. CREATE CLASS
                # ==================================

                if path == '/api/create-class':

                    require(
                        role == 'teacher'
                    )

                    name = string(
                        body.get('name'),
                        80
                    )

                    try:

                        classroom = D.create_class(
                            db,
                            code,
                            name
                        )

                    except ValueError as e:

                        raise Problem(
                            str(e),
                            400
                        ) from e

                    db.commit()

                    return self.output({

                        'classroom': classroom,

                        'state': D.scoped_snapshot(
                            db,
                            u
                        )

                    }, 201)


                # ==================================
                # 17. JOIN CLASS
                # ==================================

                if path == '/api/join-class':

                    require(
                        role == 'student'
                    )

                    classroom = attach_student(
                        db,
                        code,
                        join_code(body)
                    )

                    db.commit()

                    return self.output({

                        'classroom': classroom,

                        'state': D.scoped_snapshot(
                            db,
                            u
                        )

                    })


                # ==================================
                # 18. TEACHER CREATES STUDENT
                # ==================================

                if path == '/api/student':

                    require(
                        role == 'teacher'
                    )

                    new = string(
                        body.get('code'),
                        10
                    ).upper()

                    require(

                        re.fullmatch(
                            r'ST-[0-9]{3,6}',
                            new
                        ),

                        'ST-001 форматындағы код қажет.',

                        400

                    )

                    classroom = owned_class(
                        db,
                        code,
                        body.get('class_id')
                    )


                    # Оқушының бастапқы құпиясөзі.

                    pw = secrets.token_urlsafe(10)

                    D.create_user(
                        db,
                        new,
                        'student',
                        pw
                    )

                    attach_student(
                        db,
                        new,
                        classroom['join_code']
                    )

                    db.commit()

                    return self.output({

                        'state': D.scoped_snapshot(
                            db,
                            u
                        ),

                        'password': pw,

                        'code': new

                    })


                # ==================================
                # 19. TEACHER MANAGEMENT
                # ==================================

                if path in (

                    '/api/rate',

                    '/api/note',

                    '/api/reset-password'

                ):

                    require(
                        role == 'teacher'
                    )

                    target = string(
                        body.get('code'),
                        12
                    ).upper()


                    # Мұғалім тек өз оқушыларын
                    # басқара алады.

                    require(

                        D.teacher_owns_student(
                            db,
                            code,
                            target
                        ),

                        'Оқушы табылмады немесе рұқсат жоқ.',

                        404

                    )

                    p = D.get_progress(
                        db,
                        target
                    )

                    require(
                        p is not None,
                        'Оқушы табылмады.',
                        404
                    )


                    # ==================================
                    # RESET STUDENT PASSWORD
                    # ==================================

                    if path == '/api/reset-password':

                        pw = secrets.token_urlsafe(10)

                        salt = secrets.token_hex(16)

                        db.execute(

                            'UPDATE users '
                            'SET salt=?,pw=? '
                            'WHERE code=?',

                            (
                                salt,

                                D.password_hash(
                                    pw,
                                    salt
                                ),

                                target
                            )

                        )


                        # Бұрынғы сессияларды жою.

                        db.execute(

                            'DELETE FROM sessions WHERE code=?',

                            (target,)

                        )

                        db.commit()

                        return self.output({

                            'password': pw,

                            'code': target

                        })


                    # ==================================
                    # 20. DIAGNOSTIC ASSESSMENT
                    # ==================================

                    if path == '/api/rate':

                        s = body.get('stage')

                        ratings = body.get('ratings')

                        require(

                            isinstance(s, str)

                            and s in p['tests'],

                            'Тест тапсырылмаған.',

                            400

                        )

                        require(

                            isinstance(ratings, list)

                            and len(ratings) == 5

                            and all(

                                type(n) is int

                                and 0 <= n <= 3

                                for n in ratings

                            ),

                            'Балл жарамсыз.',

                            400

                        )

                        p['tests'][s]['ratings'] = ratings

                        p['tests'][s]['ratedAt'] = now()


                    # ==================================
                    # 21. QUALITATIVE ANALYSIS
                    # ==================================

                    else:

                        i = task_id(body)

                        require(
                            str(i) in p['logs'],
                            'Диалог жоқ.',
                            400
                        )

                        tags = body.get(
                            'tags',
                            []
                        )

                        allowed = {

                            'planning',

                            'verification',

                            'revision',

                            'dependency',

                            'misconception'

                        }

                        require(

                            isinstance(tags, list)

                            and all(

                                isinstance(x, str)

                                and x in allowed

                                for x in tags

                            ),

                            'Кодтау санаты қате.',

                            400

                        )

                        note = body.get(
                            'note',
                            ''
                        )

                        require(

                            isinstance(note, str)

                            and len(note) <= 2000,

                            'Ескерту тым ұзын.',

                            400

                        )

                        p['notes'][str(i)] = {

                            'tags': list(
                                dict.fromkeys(tags)
                            ),

                            'note': note,

                            'at': now()

                        }

                    D.put_progress(
                        db,
                        target,
                        p
                    )


                # ==================================
                # 22. STUDENT WORKSPACE
                # ==================================

                else:

                    require(
                        role == 'student'
                    )

                    p = D.get_progress(
                        db,
                        code
                    )

                    require(
                        p is not None,
                        'Оқушының профилі табылмады.',
                        404
                    )


                    # AI сұранысы өңделіп жатқанда
                    # оқу кезеңін ауыстыруға
                    # немесе тапсырманы аяқтауға болмайды.

                    if path in (
                        '/api/start',
                        '/api/complete'
                    ):

                        require(
                            code not in AI_PENDING,
                            'AI сұранысы аяқталмаған.',
                            409
                        )


                    # ==================================
                    # 23. START DIAGNOSTIC
                    # ==================================

                    if path == '/api/start':

                        s = body.get('stage')

                        require(

                            isinstance(s, str)

                            and stage_allowed(p, s),

                            'Кезең әлі ашылмаған.'

                        )

                        p['activeStage'] = s


                    # ==================================
                    # 24. SUBMIT DIAGNOSTIC
                    # ==================================

                    elif path == '/api/submit':

                        s = body.get('stage')

                        require(

                            isinstance(s, str)

                            and p['activeStage'] == s

                            and stage_allowed(p, s),

                            'Бұл тест белсенді емес.'

                        )

                        answers = body.get('answers')

                        require(

                            isinstance(answers, list)

                            and len(answers) == 5,

                            '5 жауап қажет.',

                            400

                        )

                        p['tests'][s] = {

                            'answers': [

                                string(a, 4000)

                                for a in answers

                            ],

                            'ratings': None,

                            'submittedAt': now()

                        }

                        p['activeStage'] = None


                    # ==================================
                    # 25. INTERACTIVE TRAINER SYSTEM
                    # ==================================

                    elif path == '/api/trainer-attempt':

                        require(

                            practice(p),

                            'Тренажер тек практикалық '
                            'оқу кезінде қолжетімді.'

                        )


                        # Тренажер бағалау модулі.

                        try:

                            import trainer_engine as TR

                        except ImportError as e:

                            raise Problem(

                                'trainer_engine.py '
                                'файлын тексеріңіз.',

                                503

                            ) from e


                        # Оқушының жауабын
                        # сервер жағында бағалау.

                        try:

                            result = TR.record(
                                p,
                                body
                            )

                        except TR.TrainerError as e:

                            raise Problem(
                                str(e),
                                400
                            ) from e


                        # Тренажер нәтижесін сақтау.

                        D.put_progress(
                            db,
                            code,
                            p
                        )

                        db.commit()

                        return self.output({

                            'result': result,

                            'state': D.scoped_snapshot(
                                db,
                                u
                            )

                        })


                    # ==================================
                    # 26. COMPLETE AI COACH TASK
                    # ==================================

                    elif path == '/api/complete':

                        require(
                            practice(p)
                        )

                        i = task_id(body)

                        log = p['logs'].get(
                            str(i),
                            []
                        )


                        # AI тапсырмасын аяқтау
                        # критерийлері.

                        require(

                            AI.can_complete(log),

                            'Кемінде екі мазмұнды жауап беріп, '
                            'шешіміңді негізде және тексер. '
                            'Нақты AI талдауы қажет.',

                            400

                        )

                        if i not in p['completed']:

                            p['completed'].append(i)


                    # Белгісіз сұраныс.

                    else:

                        raise Problem(
                            'Табылмады.',
                            404
                        )


                    # Оқушы нәтижелерін сақтау.

                    D.put_progress(
                        db,
                        code,
                        p
                    )


                # ==================================
                # COMMIT TRANSACTION
                # ==================================

                db.commit()

                return self.output({

                    'state': D.scoped_snapshot(
                        db,
                        u
                    )

                })


        # ======================================
        # 27. ERROR HANDLING
        # ======================================

        except Problem as e:

            self.output(
                {'error': e.message},
                e.status
            )

        except sqlite3.IntegrityError:

            self.output({

                'error': 'Мұндай код бұрын тіркелген.'

            }, 409)

        except (ValueError, TypeError, KeyError):

            self.output({

                'error': 'Сұраныс деректері қате.'

            }, 400)

        except PermissionError:

            self.output({

                'error': 'Бұл әрекетке рұқсат жоқ.'

            }, 403)

        except sqlite3.OperationalError as e:

            print(
                'SQLite:',
                type(e).__name__,
                flush=True
            )

            self.output({

                'error': 'Деректер қоры уақытша қолжетімсіз.'

            }, 503)

        except Exception as e:

            print(
                type(e).__name__,
                flush=True
            )

            self.output({

                'error': 'Сервер қатесі.'

            }, 500)


# ==========================================
# 28. START SERVER
# ==========================================

def main():

    # Деректер қорын дайындау.

    D.init()


    # HTTP серверін құру.

    server = ThreadingHTTPServer(
        (HOST, PORT),
        Handler
    )


    # Сервер туралы ақпарат.

    print(

        'CT Coach v8.8-stable |',

        BASE,

        '|',

        URL,

        flush=True

    )


    # Мұғалімді тіркеу рұқсат коды.

    print(

        'Мұғалімді тіркеу рұқсат коды:',

        TEACHER_INVITE,

        flush=True

    )


    # Браузерді автоматты түрде ашу.

    if not os.environ.get('CT_NO_BROWSER'):

        threading.Timer(

            0.5,

            lambda: webbrowser.open(URL)

        ).start()

    try:

        server.serve_forever()

    except KeyboardInterrupt:

        pass

    finally:

        server.server_close()


# ==========================================
# 29. RESET TEACHER PASSWORD
# ==========================================

if __name__ == '__main__':

    import sys
    import getpass

    if '--reset-teacher' in sys.argv:

        D.init()

        password = getpass.getpass(

            'Жаңа құпиясөз (кемінде 10 таңба): '

        )

        require_valid_password = (

            10 <= len(password) <= 128

            and password == password.strip()

        )

        if not require_valid_password:

            raise SystemExit(

                'Құпиясөз 10–128 таңба болуы '

                'және шеттерінде бос орын болмауы керек.'

            )

        if password != getpass.getpass(

            'Қайта енгізіңіз: '

        ):

            raise SystemExit(

                'Құпиясөздер сәйкес емес.'

            )

        salt = secrets.token_hex(16)

        with D.connect() as db:

            db.execute(

                "UPDATE users SET salt=?,pw=? WHERE code='T-001'",

                (
                    salt,

                    D.password_hash(
                        password,
                        salt
                    )

                )

            )

            db.execute(

                "DELETE FROM sessions WHERE code='T-001'"

            )

        print(

            'Мұғалім құпиясөзі жаңартылды.'

        )

    else:

        main()
