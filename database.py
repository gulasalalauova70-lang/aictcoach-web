"""CT Coach v8.8 — SQLite database and data protection."""

import sqlite3
import json
import secrets
import hashlib
import hmac
import os
import time

from pathlib import Path
from datetime import datetime, timezone
from contextlib import closing


# ==========================================
# 1. DATABASE CONFIGURATION
# ==========================================

DB = Path(os.environ.get(
    'CT_DB',
    str(
        Path(__file__).resolve().parent
        / 'ctcoach.sqlite3'
    )
))


# ==========================================
# 2. DATABASE CONNECTIONS
# ==========================================

class Connection(sqlite3.Connection):

    def __exit__(self, exc_type, exc, tb):

        try:
            return super().__exit__(
                exc_type, exc, tb
            )

        finally:
            self.close()


def connect():

    db = sqlite3.connect(
        DB,
        timeout=20,
        factory=Connection
    )

    try:

        db.row_factory = sqlite3.Row

        db.execute('PRAGMA foreign_keys=ON')

        db.execute('PRAGMA busy_timeout=20000')

        return db

    except Exception:

        db.close()

        raise


# ==========================================
# 3. PASSWORD SECURITY
# ==========================================

def password_hash(password, salt):

    return hashlib.pbkdf2_hmac(
        'sha256',
        password.encode(),
        bytes.fromhex(salt),
        300000
    ).hex()


# ==========================================
# 4. STUDENT PROGRESS STRUCTURE
# ==========================================

def new_progress():

    return {
        'completed': [],
        'logs': {},
        'tests': {},
        'activeStage': None,
        'notes': {},
        'trainers': {}
    }


# ==========================================
# 5. USER MANAGEMENT
# ==========================================

def create_user(db, code, role, password):

    if role not in ('student', 'teacher'):

        raise ValueError('Рөл жарамсыз.')

    salt = secrets.token_hex(16)

    db.execute(
        'INSERT INTO users(code,role,salt,pw) VALUES(?,?,?,?)',
        (
            code,
            role,
            salt,
            password_hash(password, salt)
        )
    )

    # Оқушыға жеке оқу профилін құру.

    if role == 'student':

        db.execute(
            'INSERT INTO progress(code,data) VALUES(?,?)',
            (
                code,
                json.dumps(
                    new_progress(),
                    ensure_ascii=False
                )
            )
        )


# ==========================================
# 6. DATABASE INITIALIZATION
# ==========================================

def init():

    with connect() as db:

        # WAL режимі оқу мен жазу
        # операцияларының қатар орындалуын
        # жақсартады.

        db.execute(
            'PRAGMA journal_mode=WAL'
        ).fetchone()

        # Бұрынғы кестелер өшірілмейді.
        # Тек жоқ кестелер мен индекстер құрылады.

        db.executescript('''

            CREATE TABLE IF NOT EXISTS users(
                code TEXT PRIMARY KEY,
                role TEXT NOT NULL,
                salt TEXT NOT NULL,
                pw TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS progress(
                code TEXT PRIMARY KEY REFERENCES users(code),
                data TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS sessions(
                token TEXT PRIMARY KEY,
                code TEXT REFERENCES users(code),
                expires REAL NOT NULL
            );

            CREATE TABLE IF NOT EXISTS classes(
                id INTEGER PRIMARY KEY,
                teacher_code TEXT NOT NULL REFERENCES users(code),
                name TEXT NOT NULL,
                join_code TEXT NOT NULL UNIQUE,
                created_at REAL NOT NULL,
                UNIQUE(teacher_code,name)
            );

            CREATE TABLE IF NOT EXISTS class_members(
                student_code TEXT PRIMARY KEY REFERENCES users(code),
                class_id INTEGER NOT NULL REFERENCES classes(id),
                joined_at REAL NOT NULL
            );

            CREATE INDEX IF NOT EXISTS idx_members_class
                ON class_members(class_id);

            CREATE INDEX IF NOT EXISTS idx_sessions_code
                ON sessions(code);

            CREATE INDEX IF NOT EXISTS idx_sessions_expires
                ON sessions(expires);

        ''')

        # Бастапқы аккаунттың бірнеше рет
        # құрылуына жол бермеу.

        db.execute('BEGIN IMMEDIATE')

        existing = db.execute(
            "SELECT 1 FROM users WHERE code='T-001'"
        ).fetchone()

        # Бастапқы мұғалім аккаунты.

        if not existing:

            password = (
                os.environ.get('CT_TEACHER_PASSWORD')
                or secrets.token_urlsafe(12)
            )

            if (
                not 10 <= len(password) <= 128
                or password != password.strip()
            ):

                raise ValueError(
                    'Құпиясөз 10–128 таңба болуы және '
                    'шеттерінде бос орын болмауы керек.'
                )

            create_user(
                db,
                'T-001',
                'teacher',
                password
            )

            print(
                'Мұғалім: T-001 | Бастапқы құпиясөз:',
                password,
                flush=True
            )

        # Мерзімі аяқталған сессияларды тазалау.

        db.execute(
            'DELETE FROM sessions WHERE expires<=?',
            (time.time(),)
        )


# ==========================================
# 7. AUTHENTICATION
# ==========================================

def authenticate(db, code, role, password):

    if (
        not isinstance(password, str)
        or not 1 <= len(password) <= 128
    ):
        return False

    row = db.execute(
        'SELECT salt,pw FROM users WHERE code=? AND role=?',
        (code, role)
    ).fetchone()

    # Аккаунт табылмаған кезде де
    # хэштеу операциясы орындалады.

    salt = row['salt'] if row else '00' * 16

    calculated = password_hash(
        password,
        salt
    )

    return bool(
        row
        and hmac.compare_digest(
            row['pw'],
            calculated
        )
    )


# ==========================================
# 8. SESSION MANAGEMENT
# ==========================================

def session(db, token):

    if (
        not isinstance(token, str)
        or not 1 <= len(token) <= 128
    ):
        return None

    return db.execute('''

        SELECT u.code,u.role

        FROM sessions s

        JOIN users u ON u.code=s.code

        WHERE s.token=?
            AND s.expires>?

    ''', (token, time.time())).fetchone()


# ==========================================
# 9. PROGRESS COMPATIBILITY
# ==========================================

def decode_progress(raw):

    p = json.loads(raw)

    if not isinstance(p, dict):

        raise ValueError(
            'Оқу деректерінің құрылымы жарамсыз.'
        )

    # Бұрынғы оқушылардың профиліне
    # жетіспейтін бөлімдер ғана қосылады.
    #
    # Бұрынғы нәтижелер өзгермейді.

    for key, value in new_progress().items():

        p.setdefault(
            key,
            value
        )

    return p


# ==========================================
# 10. LOAD STUDENT PROGRESS
# ==========================================

def get_progress(db, code):

    row = db.execute(
        'SELECT data FROM progress WHERE code=?',
        (code,)
    ).fetchone()

    return (
        decode_progress(row['data'])
        if row
        else None
    )


# ==========================================
# 11. SAVE STUDENT PROGRESS
# ==========================================

def put_progress(db, code, p):

    if not isinstance(p, dict):

        raise ValueError(
            'Оқу деректері жарамсыз.'
        )

    cur = db.execute(
        'UPDATE progress SET data=? WHERE code=?',
        (
            json.dumps(
                p,
                ensure_ascii=False,
                allow_nan=False
            ),
            code
        )
    )

    if cur.rowcount != 1:

        raise ValueError(
            'Оқушының профилі табылмады.'
        )


# ==========================================
# 12. USER ROLE
# ==========================================

def user_role(db, code):

    row = db.execute(
        'SELECT role FROM users WHERE code=?',
        (code,)
    ).fetchone()

    return (
        row['role']
        if row
        else None
    )


# ==========================================
# 13. CREATE CLASS
# ==========================================

def create_class(db, teacher_code, name):

    # Тек мұғалім сынып құра алады.

    if user_role(db, teacher_code) != 'teacher':

        raise PermissionError(
            'Сынып құруға тек мұғалім құқылы.'
        )

    # Сынып атауын тексеру.

    if (
        not isinstance(name, str)
        or not 1 <= len(name.strip()) <= 80
    ):

        raise ValueError(
            'Сынып атауы 1–80 таңба болуы керек.'
        )

    name = name.strip()

    # Бірегей сынып кодын жасау.
    # Кодтың қайталану ықтималдығы болған
    # жағдайда жаңа код жасалады.

    for _ in range(5):

        invite = secrets.token_hex(6).upper()

        try:

            cur = db.execute('''

                INSERT INTO classes(
                    teacher_code,
                    name,
                    join_code,
                    created_at
                )

                VALUES(?,?,?,?)

            ''', (
                teacher_code,
                name,
                invite,
                time.time()
            ))

            return {
                'id': cur.lastrowid,
                'name': name,
                'join_code': invite,
                'student_count': 0
            }

        except sqlite3.IntegrityError:

            # Бір мұғалімде бірдей атаулы
            # екі сынып болмауы керек.

            if db.execute(
                'SELECT 1 FROM classes '
                'WHERE teacher_code=? AND name=?',
                (teacher_code, name)
            ).fetchone():

                raise ValueError(
                    'Мұндай сынып бұрын құрылған.'
                ) from None

            # Егер сынып коды қайталанса,
            # келесі әрекетке өту.

            if not db.execute(
                'SELECT 1 FROM classes WHERE join_code=?',
                (invite,)
            ).fetchone():

                raise

    raise RuntimeError(
        'Сынып кодын жасау мүмкін болмады.'
    )


# ==========================================
# 14. FIND CLASS BY JOIN CODE
# ==========================================

def class_by_join_code(db, join_code):

    if not isinstance(join_code, str):
        return None

    return db.execute('''

        SELECT id,teacher_code,name

        FROM classes

        WHERE join_code=?

    ''', (
        join_code.strip().upper(),
    )).fetchone()


# ==========================================
# 15. JOIN CLASS
# ==========================================

def join_class(db, student_code, join_code):

    # Тек оқушы сыныпқа қосыла алады.

    if user_role(db, student_code) != 'student':

        raise PermissionError(
            'Сыныпқа тек оқушы қосыла алады.'
        )

    classroom = class_by_join_code(
        db,
        join_code
    )

    if classroom is None:

        raise ValueError(
            'Сынып коды қате.'
        )

    db.execute('''

        INSERT INTO class_members(
            student_code,
            class_id,
            joined_at
        )

        VALUES(?,?,?)

        ON CONFLICT(student_code) DO NOTHING

    ''', (
        student_code,
        classroom['id'],
        time.time()
    ))

    # Бір оқушы бір сыныпқа ғана тіркеледі.

    existing = db.execute('''

        SELECT class_id

        FROM class_members

        WHERE student_code=?

    ''', (student_code,)).fetchone()

    if existing['class_id'] != classroom['id']:

        raise ValueError(
            'Оқушы басқа сыныпқа тіркелген.'
        )

    return {
        'id': classroom['id'],
        'name': classroom['name']
    }


# ==========================================
# 16. STUDENT CLASS INFORMATION
# ==========================================

def student_class(db, student_code):

    row = db.execute('''

        SELECT c.id,c.name

        FROM classes c

        JOIN class_members m
            ON m.class_id=c.id

        WHERE m.student_code=?

    ''', (student_code,)).fetchone()

    return (
        dict(row)
        if row
        else None
    )


# ==========================================
# 17. TEACHER CLASS LIST
# ==========================================

def list_classes(db, teacher_code):

    if user_role(db, teacher_code) != 'teacher':

        raise PermissionError(
            'Мұғалімге ғана рұқсат.'
        )

    return [

        dict(row)

        for row in db.execute('''

            SELECT
                c.id,
                c.name,
                c.join_code,
                COUNT(m.student_code) AS student_count

            FROM classes c

            LEFT JOIN class_members m
                ON m.class_id=c.id

            WHERE c.teacher_code=?

            GROUP BY c.id

            ORDER BY c.name,c.id

        ''', (teacher_code,))

    ]


# ==========================================
# 18. TEACHER ACCESS CONTROL
# ==========================================

def teacher_owns_student(
    db,
    teacher_code,
    student_code
):

    # Мұғалім тек өзінің сыныбына
    # тіркелген оқушыларды басқара алады.

    return db.execute('''

        SELECT 1

        FROM class_members m

        JOIN classes c
            ON c.id=m.class_id

        JOIN users t
            ON t.code=c.teacher_code

        JOIN users s
            ON s.code=m.student_code

        WHERE c.teacher_code=?

            AND m.student_code=?

            AND t.role='teacher'

            AND s.role='student'

    ''', (
        teacher_code,
        student_code
    )).fetchone() is not None


# ==========================================
# 19. PRIVATE WORKSPACE SNAPSHOT
# ==========================================

def scoped_snapshot(db, user):

    code = user['code']

    role = user['role']

    # Пайдаланушының рөлін
    # деректер қорынан тексеру.

    if (
        role not in ('student', 'teacher')
        or user_role(db, code) != role
    ):

        raise PermissionError(
            'Рұқсат жоқ.'
        )

    # ======================================
    # STUDENT WORKSPACE
    # ======================================

    if role == 'student':

        p = get_progress(db, code)

        if p is None:

            raise ValueError(
                'Оқушының профилі табылмады.'
            )

        # Transfer task тапсырылғанға дейін
        # диагностикалық бағалар көрсетілмейді.
        #
        # Деректер қорындағы бағалар сақталады.

        if 'transfer' not in p['tests']:

            for test in p['tests'].values():

                test['ratings'] = None

        # Мұғалімнің сапалық зерттеу
        # жазбаларын оқушыға көрсетпеу.

        p.pop('notes', None)

        return {

            'active': code,

            'students': {
                code: p
            },

            'classroom': student_class(
                db,
                code
            )

        }

    # ======================================
    # TEACHER WORKSPACE
    # ======================================

    # Мұғалімге тек өз сыныптарындағы
    # оқушылардың деректері беріледі.

    rows = db.execute('''

        SELECT
            p.code,
            p.data,
            c.id AS class_id

        FROM progress p

        JOIN class_members m
            ON m.student_code=p.code

        JOIN classes c
            ON c.id=m.class_id

        JOIN users s
            ON s.code=p.code

        WHERE c.teacher_code=?

            AND s.role='student'

        ORDER BY p.code

    ''', (code,)).fetchall()

    return {

        'active': code,

        'students': {

            row['code']: decode_progress(
                row['data']
            )

            for row in rows

        },

        'classes': list_classes(
            db,
            code
        ),

        'memberships': {

            row['code']: row['class_id']

            for row in rows

        }

    }


# ==========================================
# 20. LEGACY SNAPSHOT COMPATIBILITY
# ==========================================

def snapshot(db, user):

    # Бұрынғы функцияның атауы сақталады.
    # Бірақ барлық оқушылардың деректерін
    # бір мұғалімге беру мүмкіндігі жойылды.

    return scoped_snapshot(
        db,
        user
    )


# ==========================================
# 21. SQLITE BACKUP SYSTEM
# ==========================================

def backup():

    if not DB.is_file():

        raise FileNotFoundError(str(DB))

    # Резервтік көшірмелер папкасы.

    directory = DB.parent / 'backups'

    directory.mkdir(
        mode=0o700,
        exist_ok=True
    )

    # Бірегей файл атауы.

    stamp = datetime.now(
        timezone.utc
    ).strftime(
        '%Y%m%d_%H%M%S_%f'
    )

    target = directory / (
        f'{DB.stem}_{stamp}_'
        f'{secrets.token_hex(3)}.sqlite3'
    )

    # Файлды шектеулі рұқсатпен құру.
    # Бұрынғы көшірме өшірілмейді.

    fd = os.open(
        target,
        os.O_WRONLY | os.O_CREAT | os.O_EXCL,
        0o600
    )

    os.close(fd)

    try:

        # SQLite Backup API пайдаланылады.
        # WAL режиміндегі деректер де
        # резервтік көшірмеге енгізіледі.

        with closing(connect()) as source, closing(
            sqlite3.connect(target)
        ) as dest:

            source.backup(
                dest,
                pages=100,
                sleep=0.05
            )

            # Резервтік көшірменің
            # тұтастығын тексеру.

            if dest.execute(
                'PRAGMA quick_check'
            ).fetchall() != [('ok',)]:

                raise RuntimeError(
                    'Резервтік көшірме тексеруден өтпеді.'
                )

        return target

    except BaseException:

        # Аяқталмаған көшірмені өшіру.

        target.unlink(missing_ok=True)

        raise


# ==========================================
# 22. BACKUP COMMAND
# ==========================================

if __name__ == '__main__':

    import sys

    if sys.argv[1:] == ['--backup']:

        print(
            'Резервтік көшірме:',
            backup()
        )

    else:

        raise SystemExit(
            'Қолдану: python database.py --backup'
        )