"""
AI COMPUTATIONAL THINKING COACH

Version: 8.4
Module: Research Analytics

Есептеуіш ойлау дағдыларын бағалау,
диагностикалық нәтижелерді салыстыру,
статистикалық және сапалық талдау модулі.
"""

import statistics
import math


# ==========================================
# 1. ANALYTICS CONFIGURATION
# ==========================================

STAGES = (
    'pre',
    'post',
    'transfer'
)


SKILLS = (
    'decomposition',
    'pattern',
    'abstraction',
    'algorithm',
    'debugging'
)


MAX_SKILL_SCORE = 3

MAX_TOTAL_SCORE = len(SKILLS) * MAX_SKILL_SCORE


TAGS = (
    'planning',
    'verification',
    'revision',
    'dependency',
    'misconception'
)


# ==========================================
# 2. SAFE DATA ACCESS
# ==========================================

def mapping(value):

    return value if isinstance(value, dict) else {}


# ==========================================
# 3. DIAGNOSTIC RATING VALIDATION
# ==========================================

def ratings(progress, stage):

    tests = mapping(
        mapping(progress).get('tests')
    )

    test = mapping(
        tests.get(stage)
    )

    values = test.get('ratings')


    if (

        isinstance(values, list)

        and len(values) == len(SKILLS)

        and all(

            type(x) is int

            and 0 <= x <= MAX_SKILL_SCORE

            for x in values

        )

    ):

        return values


    return None


# ==========================================
# 4. TOTAL DIAGNOSTIC SCORE
# ==========================================

def score(progress, stage):

    values = ratings(
        progress,
        stage
    )

    return (
        sum(values)
        if values is not None
        else None
    )


# ==========================================
# 5. BASIC STATISTICAL FUNCTIONS
# ==========================================

def average(values):

    return (
        statistics.mean(values)
        if values
        else None
    )


def sample_sd(values):

    return (
        statistics.stdev(values)
        if len(values) > 1
        else None
    )


def percentage(count, total):

    return (
        round(100 * count / total, 2)
        if total
        else None
    )


# ==========================================
# 6. EXACT TWO-SIDED SIGN TEST
# ==========================================

def sign_test(diffs):

    # Нәтижесі жақсарған оқушылар

    positive = sum(
        x > 0
        for x in diffs
    )


    # Нәтижесі төмендеген оқушылар

    negative = sum(
        x < 0
        for x in diffs
    )


    # Нәтижесі өзгермеген оқушылар

    ties = sum(
        x == 0
        for x in diffs
    )


    # Sign-test есептеу кезінде
    # нөлдік айырмашылықтар алынбайды.

    m = positive + negative

    p = None


    if m:

        tail = sum(

            math.comb(m, i)

            for i in range(
                min(positive, negative) + 1
            )

        )


        p = min(

            1.0,

            (2 * tail) / (2 ** m)

        )


    return {

        'positive': positive,

        'negative': negative,

        'ties': ties,

        'n_nonzero': m,

        'sign_p': p

    }


# ==========================================
# 7. PAIRED STATISTICAL ANALYSIS
# ==========================================

def paired_statistics(pairs):

    # Бірінші кезеңнің балдары

    first = [

        a

        for a, b in pairs

    ]


    # Екінші кезеңнің балдары

    second = [

        b

        for a, b in pairs

    ]


    # Әр оқушының жеке нәтижесінің өзгерісі

    diffs = [

        b - a

        for a, b in pairs

    ]


    # Жұпталған нәтижелер саны

    n = len(diffs)


    # Орташа өсім

    mean = average(diffs)


    # Өсімнің стандартты ауытқуы

    sd = sample_sd(diffs)


    # Sign-test нәтижесі

    signs = sign_test(diffs)


    return {

        'n': n,

        # Бірінші кезеңнің орташа балы

        'first_mean': average(first),

        # Екінші кезеңнің орташа балы

        'second_mean': average(second),

        # Бірінші кезеңнің стандартты ауытқуы

        'first_sd': sample_sd(first),

        # Екінші кезеңнің стандартты ауытқуы

        'second_sd': sample_sd(second),

        # Орташа өсім

        'mean': mean,

        # Өсімнің стандартты ауытқуы

        'sd': sd,

        # Өсім медианасы

        'median_change': (

            statistics.median(diffs)

            if n

            else None

        ),

        # Ең кіші өзгеріс

        'min_change': (

            min(diffs)

            if n

            else None

        ),

        # Ең үлкен өзгеріс

        'max_change': (

            max(diffs)

            if n

            else None

        ),

        # Cohen's dz — жұпталған
        # нәтижелердің әсер мөлшері

        'dz': (

            mean / sd

            if sd is not None and sd > 0

            else None

        ),

        # Sign-test және өзгеріс бағыттары

        **signs,

        # Нәтижесі жақсарған оқушылардың үлесі

        'improved_percent': percentage(

            signs['positive'],

            n

        )

    }


# ==========================================
# 8. DIAGNOSTIC STAGES COMPARISON
# ==========================================

def compare(rows, first, second):

    pairs = []


    for p in rows:

        a = score(
            p,
            first
        )

        b = score(
            p,
            second
        )


        # Екі кезеңнің де бағасы бар
        # оқушылар ғана салыстырылады.

        if a is not None and b is not None:

            pairs.append(
                (a, b)
            )


    return paired_statistics(pairs)


# ==========================================
# 9. INDIVIDUAL STAGE STATISTICS
# ==========================================

def stage_statistics(rows, stage):

    values = []

    submitted = 0

    pending = 0

    invalid = 0


    for p in rows:

        tests = mapping(
            p.get('tests')
        )


        # Тест тапсырылмаған жағдайда

        if stage not in tests:

            continue


        submitted += 1

        test = tests[stage]


        # Жарамсыз тест деректері

        if not isinstance(test, dict):

            invalid += 1

            continue


        # Мұғалім әлі бағаламаған тест

        if test.get('ratings') is None:

            pending += 1

            continue


        value = score(
            p,
            stage
        )


        if value is None:

            invalid += 1

        else:

            values.append(value)


    return {

        # Тест тапсырған оқушылар

        'submitted': submitted,

        # Бағаланған оқушылар

        'rated': len(values),

        # Бағалауды күтіп тұрған оқушылар

        'pending': pending,

        # Жарамсыз бағалар

        'invalid': invalid,

        # Тест тапсырмаған оқушылар

        'not_submitted': len(rows) - submitted,

        # Орташа балл

        'mean': average(values),

        # Стандартты ауытқу

        'sd': sample_sd(values),

        # Медиана

        'median': (

            statistics.median(values)

            if values

            else None

        ),

        # Минималды балл

        'minimum': (

            min(values)

            if values

            else None

        ),

        # Максималды балл

        'maximum': (

            max(values)

            if values

            else None

        ),

        # Максималды 15 балға қатысты
        # орташа нәтиженің пайыздық көрсеткіші

        'mean_percent': (

            round(

                100 * average(values) / MAX_TOTAL_SCORE,

                2

            )

            if values

            else None

        )

    }


# ==========================================
# 10. COMPUTATIONAL THINKING SKILLS ANALYSIS
# ==========================================

def skill_statistics(rows):

    # Pre-test және Post-test бағалары
    # толық берілген оқушыларды таңдау.

    paired = [

        p

        for p in rows

        if ratings(p, 'pre') is not None

        and ratings(p, 'post') is not None

    ]


    result = {}


    # Бес есептеуіш ойлау компонентін
    # жеке-жеке талдау.

    for i, skill in enumerate(SKILLS):

        pairs = [

            (

                ratings(p, 'pre')[i],

                ratings(p, 'post')[i]

            )

            for p in paired

        ]


        stats = paired_statistics(pairs)


        result[skill] = {

            # Салыстырылған оқушылар саны

            'n': stats['n'],

            # Бастапқы орташа балл

            'pre_mean': stats['first_mean'],

            # Қорытынды орташа балл

            'post_mean': stats['second_mean'],

            # Дағдының орташа өсімі

            'mean_gain': stats['mean'],

            # Өсімнің стандартты ауытқуы

            'sd_gain': stats['sd'],

            # Дағдысы жақсарған оқушылар

            'improved': stats['positive'],

            # Нәтижесі өзгермеген оқушылар

            'unchanged': stats['ties'],

            # Нәтижесі төмендеген оқушылар

            'declined': stats['negative']

        }


    return result


# ==========================================
# 11. COMPLETE RESEARCH COHORT
# ==========================================

def complete_cohort(rows):

    # Үш диагностикалық кезеңді де
    # тапсырып, бағаланған оқушылар.

    return [

        p

        for p in rows

        if all(

            ratings(p, s) is not None

            for s in STAGES

        )

    ]


# ==========================================
# 12. THREE-STAGE SKILL COMPARISON
# ==========================================

def common_means(complete):

    # Pre-test, Post-test және Transfer
    # кезеңдерін бірдей оқушылар арқылы
    # салыстыру.

    return {

        s: [

            round(

                statistics.mean(

                    ratings(p, s)[i]

                    for p in complete

                ),

                2

            )

            if complete

            else None

            for i in range(len(SKILLS))

        ]

        for s in STAGES

    }


# ==========================================
# 13. AI COACH ACTIVITY ANALYSIS
# ==========================================

def activity_statistics(rows):

    counts = {

        'ollama': 0,

        'fallback': 0,

        'initial': 0

    }


    student_turns = 0

    students_with_dialog = 0

    note_count = 0

    completed_count = 0


    # Мұғалімнің сапалық бағалау санаттары

    tag_counts = {

        tag: 0

        for tag in TAGS

    }


    for p in rows:

        has_dialog = False


        # ==================================
        # COMPLETED PRACTICAL TASKS
        # ==================================

        completed = p.get('completed')


        if isinstance(completed, list):

            completed_count += len({

                x

                for x in completed

                if type(x) is int

                and 1 <= x <= 15

            })


        # ==================================
        # AI DIALOGUE ANALYSIS
        # ==================================

        for log in mapping(
            p.get('logs')
        ).values():


            if not isinstance(log, list):

                continue


            for msg in log:


                if not isinstance(msg, dict):

                    continue


                # Оқушының жауаптары

                if msg.get('role') == 'user':

                    student_turns += 1

                    has_dialog = True


                source = msg.get('source')


                # AI жауаптарының дереккөзі

                if (

                    isinstance(source, str)

                    and source in counts

                ):

                    counts[source] += 1


                    if source in (

                        'ollama',

                        'fallback'

                    ):

                        has_dialog = True


        students_with_dialog += int(
            has_dialog
        )


        # ==================================
        # TEACHER QUALITATIVE ANALYSIS
        # ==================================

        for note in mapping(
            p.get('notes')
        ).values():


            if not isinstance(note, dict):

                continue


            tags = note.get('tags')


            tags = (

                {

                    x

                    for x in tags

                    if isinstance(x, str)

                    and x in TAGS

                }

                if isinstance(tags, list)

                else set()

            )


            text = note.get('note')


            # Бос бақылау жазбаларын
            # есепке қоспау.

            if tags or (

                isinstance(text, str)

                and text.strip()

            ):

                note_count += 1


                for tag in tags:

                    tag_counts[tag] += 1


    # AI талдауы мен резервтік
    # жауаптардың жалпы саны.

    total = (

        counts['ollama']

        + counts['fallback']

    )


    return {

        # Ollama моделінің жауаптары

        'ai_turns': counts['ollama'],

        # Резервтік жауаптар

        'fallback_turns': counts['fallback'],

        # Бастапқы бағыттаушы сұрақтар

        'initial_turns': counts['initial'],

        # Оқушының диалогтағы жауаптары

        'student_turns': student_turns,

        # AI диалогына қатысқан оқушылар

        'students_with_dialog': students_with_dialog,

        # Резервтік жауаптардың үлесі

        'fallback_percent': percentage(

            counts['fallback'],

            total

        ),

        # Мұғалімнің бақылау жазбалары

        'teacher_note_count': note_count,

        # Сапалық зерттеу санаттары

        'qualitative_tags': tag_counts,

        # Аяқталған практикалық тапсырмалар

        'completed_tasks': completed_count,

        # Практикалық тапсырмалардың
        # жалпы орындалу пайызы

        'practice_percent': percentage(

            completed_count,

            len(rows) * 15

        )

    }


# ==========================================
# 14. MAIN RESEARCH ANALYTICS FUNCTION
# ==========================================

def calculate(students):

    # Оқушылардың деректерін алу

    rows = [

        p

        for p in mapping(students).values()

        if isinstance(p, dict)

    ]


    # ======================================
    # PRE-TEST AND POST-TEST
    # ======================================

    pre_post = compare(

        rows,

        'pre',

        'post'

    )


    # ======================================
    # COMPLETE RESEARCH COHORT
    # ======================================

    complete = complete_cohort(rows)


    means = common_means(complete)


    # ======================================
    # AI COACH ACTIVITY
    # ======================================

    activity = activity_statistics(rows)


    # ======================================
    # 15. FINAL ANALYTICS RESPONSE
    # ======================================

    return {

        # ==================================
        # PREVIOUS API FIELDS
        # Бұрынғы интерфейспен үйлесімділік
        # ==================================

        'n': pre_post['n'],

        'mean': pre_post['mean'],

        'sd': pre_post['sd'],

        'dz': pre_post['dz'],

        'sign_p': pre_post['sign_p'],

        'n_nonzero': pre_post['n_nonzero'],

        'n_complete': len(complete),

        'means': means,

        'ai_turns': activity['ai_turns'],

        'fallback_turns': activity['fallback_turns'],


        # ==================================
        # EXTENDED RESEARCH STATISTICS
        # ==================================

        'student_count': len(rows),

        'max_total_score': MAX_TOTAL_SCORE,


        # ==================================
        # INDIVIDUAL DIAGNOSTIC STAGES
        # ==================================

        'stage_statistics': {

            s: stage_statistics(rows, s)

            for s in STAGES

        },


        # ==================================
        # PRE-TEST / POST-TEST COMPARISON
        # ==================================

        'paired_pre_post': pre_post,


        # ==================================
        # POST-TEST / TRANSFER COMPARISON
        # ==================================

        'paired_post_transfer': compare(

            rows,

            'post',

            'transfer'

        ),


        # ==================================
        # PRE-TEST / TRANSFER COMPARISON
        # ==================================

        'paired_pre_transfer': compare(

            rows,

            'pre',

            'transfer'

        ),


        # ==================================
        # FIVE COMPUTATIONAL THINKING SKILLS
        # ==================================

        'skill_statistics': skill_statistics(rows),


        # ==================================
        # COMMON COHORT TOTAL SCORES
        # ==================================

        'complete_cohort_totals': {

            s: average([

                score(p, s)

                for p in complete

            ])

            for s in STAGES

        },


        # ==================================
        # AI AND QUALITATIVE ACTIVITY
        # ==================================

        'activity': activity

    }