"""CT Coach v8.7 — серверлік тренажер бағалауы."""

import re
from datetime import datetime, timezone


SKILLS = (
    'decomposition',
    'pattern',
    'abstraction',
    'algorithm',
    'debugging'
)


# Жауап нұсқаларының саны және дұрыс индекстері.

BANK = {
    'decomposition': [
        (5, (0, 2, 4)),
        (5, (0, 1, 3, 4)),
        (6, (1, 2, 4, 5))
    ],

    'pattern': [
        (3, (0,)),
        (4, (2,)),
        (4, (0,))
    ],

    'abstraction': [
        (5, (0, 3)),
        (5, (1, 4)),
        (5, (2, 4))
    ],

    'debugging': [
        (3, (0,)),
        (3, (1,)),
        (3, (2,))
    ]
}


# Робот алаңындағы кедергілер.

WALLS = [
    (6, 7, 8),
    (1, 6, 11, 13, 18),
    (6, 7, 8, 9, 15, 16, 17, 18)
]


MOVES = {
    'U': (0, -1),
    'D': (0, 1),
    'L': (-1, 0),
    'R': (1, 0)
}


MAX_ATTEMPTS = 200


class TrainerError(ValueError):
    pass


def now():
    return datetime.now(
        timezone.utc
    ).isoformat(
        timespec='seconds'
    )


# ==========================================
# 1. SERVER-SIDE ANSWER VALIDATION
# ==========================================

def evaluate(skill, level, answer):

    if (
        not isinstance(skill, str)
        or skill not in SKILLS
    ):
        raise TrainerError('Дағды жарамсыз.')

    if type(level) is not int or not 0 <= level <= 2:
        raise TrainerError('Деңгей жарамсыз.')

    if not isinstance(answer, list) or not answer:
        raise TrainerError('Жауап таңдаңыз.')


    # ======================================
    # ROBOT ROUTE VALIDATION
    # ======================================

    if skill == 'algorithm':

        if len(answer) > 40 or any(
            not isinstance(x, str)
            or x not in MOVES
            for x in answer
        ):
            raise TrainerError('Командалар жарамсыз.')

        pos = 20
        path = [pos]

        for i, cmd in enumerate(answer, 1):

            dx, dy = MOVES[cmd]

            x = pos % 5 + dx
            y = pos // 5 + dy

            if not (0 <= x < 5 and 0 <= y < 5):

                return {
                    'ok': False,
                    'pos': pos,
                    'path': path,
                    'message': (
                        f'{i}-командада алаң шекарасынан '
                        'шығуға әрекет жасалды.'
                    )
                }

            nxt = y * 5 + x

            if nxt in WALLS[level]:

                return {
                    'ok': False,
                    'pos': pos,
                    'path': path,
                    'message': (
                        f'{i}-командада робот '
                        'кедергіге кездесті.'
                    )
                }

            pos = nxt
            path.append(pos)

        return {
            'ok': pos == 4,
            'pos': pos,
            'path': path,
            'message': (
                'Робот мақсатқа жетті!'
                if pos == 4
                else 'Робот мақсатқа әлі жеткен жоқ. '
                     'Соңғы орнын тексер.'
            )
        }


    # ======================================
    # OTHER FOUR COMPUTATIONAL SKILLS
    # ======================================

    count, correct = BANK[skill][level]

    if len(answer) > count or any(
        type(x) is not int
        or not 0 <= x < count
        for x in answer
    ):
        raise TrainerError('Жауап нұсқалары жарамсыз.')

    if (
        len(set(answer)) != len(answer)
        or (
            skill in ('pattern', 'debugging')
            and len(answer) != 1
        )
    ):
        raise TrainerError('Жауап саны жарамсыз.')

    return {
        'ok': tuple(sorted(answer)) == correct
    }


# ==========================================
# 2. SAVE STUDENT TRAINER PROGRESS
# ==========================================

def record(p, body):

    # Тренажер диагностика кезінде жабық.

    if (
        p.get('activeStage') is not None
        or 'pre' not in p['tests']
        or 'post' in p['tests']
    ):
        raise TrainerError(
            'Тренажер тек практикалық оқу '
            'кезінде қолжетімді.'
        )

    skill = body.get('skill')
    level = body.get('level')
    answer = body.get('answer')
    request_id = body.get('request_id')


    # Сұраныс идентификаторын тексеру.

    if (
        not isinstance(request_id, str)
        or not re.fullmatch(r'[0-9a-f]{32}', request_id)
    ):
        raise TrainerError(
            'Сұраныс идентификаторы жарамсыз.'
        )


    # Жауапты сервер тексереді.

    result = evaluate(
        skill,
        level,
        answer
    )

    key = f'{skill}:{level}'


    # Бұрынғы оқушылардың деректерін
    # өзгертпей жаңа бөлім қосу.

    records = p.setdefault('trainers', {})

    row = records.setdefault(
        key,
        {
            'attempts': 0,
            'errors': 0,
            'completed': False,
            'first_completed_at': None,
            'last_at': None
        }
    )


    # Соңғы бір сұраныс қайта жіберілсе,
    # талпынысты екі рет санамау.

    if row.get('last_request_id') == request_id:

        if row.get('last_answer') != answer:
            raise TrainerError('Сұраныс қайшылықты.')

        return result


    # Шектен тыс сұраныстарды шектеу.

    if row['attempts'] >= MAX_ATTEMPTS:
        raise TrainerError(
            'Бұл жаттығудың талпыныс '
            'шегіне жеттіңіз.'
        )


    # Статистиканы жаңарту.

    at = now()

    row['attempts'] += 1
    row['errors'] += int(not result['ok'])

    row['last_at'] = at
    row['last_request_id'] = request_id
    row['last_answer'] = list(answer)


    # Алғаш рет дұрыс орындалған уақыт.

    if result['ok'] and not row['completed']:

        row['completed'] = True
        row['first_completed_at'] = at

    return result