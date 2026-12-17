"""CT Coach — ғылыми зерттеу есептері, v8.8."""

from io import BytesIO
from pathlib import Path
from datetime import datetime, timezone
from xml.sax.saxutils import escape
import os

from analytics import calculate, score, STAGES, SKILLS


LABELS = ('Pre-test', 'Post-test', 'Transfer task')

NOTICE = (
    'Бағаланбаған тесттер есепке кірмейді. '
    'Бір топтың нәтижелерін салыстыру '
    'AI әсерінің себептік дәлелі емес.'
)


class ReportError(ValueError):
    pass


# ==========================================
# 1. DATA VALIDATION
# ==========================================

def clean(value):
    return ''.join(
        c for c in str(value)
        if c in '\n\t\r'
        or 32 <= ord(c) <= 0xD7FF
        or 0xE000 <= ord(c) <= 0xFFFD
        or 0x10000 <= ord(c) <= 0x10FFFF
    )


def display(value):
    if value is None:
        return '—'

    return (
        f'{value:.4g}'
        if isinstance(value, float)
        else clean(value)
    )


# ==========================================
# 2. RESEARCH DATA
# ==========================================

def make_data(
    snapshot,
    curriculum,
    class_id='',
    student='',
    dialogs=False
):
    classes = {
        str(c['id']): c['name']
        for c in snapshot['classes']
    }

    members = snapshot['memberships']

    class_id = str(class_id) if class_id else ''

    if class_id and class_id not in classes:
        raise ReportError(
            'Сынып табылмады немесе рұқсат жоқ.'
        )

    selected = {
        code: p
        for code, p in snapshot['students'].items()
        if str(members.get(code)) in classes
        and (
            not class_id
            or str(members[code]) == class_id
        )
    }

    if student:
        if student not in selected:
            raise ReportError(
                'Оқушы табылмады немесе рұқсат жоқ.'
            )

        selected = {
            student: selected[student]
        }

    stats = calculate(selected)

    titles = {
        s['id']: s['title']
        for s in curriculum['skills']
    }

    rows = []
    logs = []

    for code, p in sorted(selected.items()):

        a, b, c = (
            score(p, s)
            for s in STAGES
        )

        done = {
            i for i in p.get('completed', [])
            if type(i) is int and 1 <= i <= 15
        }

        rows.append([
            code,
            classes[str(members[code])],
            a,
            b,
            c,
            b - a
            if a is not None and b is not None
            else None,
            len(done)
        ])

        if dialogs:

            for tid, messages in p.get(
                'logs', {}
            ).items():

                for m in messages:

                    logs.append([
                        code,
                        tid,
                        m.get('role', ''),
                        m.get('source', ''),
                        m.get('level'),
                        m.get('text', ''),
                        m.get('at', '')
                    ])

            for tid, note in p.get(
                'notes', {}
            ).items():

                logs.append([
                    code,
                    tid,
                    'teacher',
                    'note',
                    None,
                    ', '.join(
                        note.get('tags', [])
                    ) + '\n' + note.get('note', ''),
                    note.get('at', '')
                ])

    return {
        'teacher': snapshot['active'],

        'scope': classes.get(
            class_id,
            'Барлық сыныптар'
        ),

        'student': student,

        'date': datetime.now(
            timezone.utc
        ).isoformat(timespec='seconds'),

        'rows': rows,
        'stats': stats,
        'logs': logs,
        'dialogs': dialogs,
        'skill_titles': titles,

        'skills': [
            [
                titles[k],
                *[
                    stats['means'][s][i]
                    for s in STAGES
                ]
            ]
            for i, k in enumerate(SKILLS)
        ]
    }


# ==========================================
# 3. REPORT SECTIONS
# ==========================================

def sections(d):

    s = d['stats']

    pairs = (
        'paired_pre_post',
        'paired_post_transfer',
        'paired_pre_transfer'
    )

    gain_keys = (
        'n',
        'pre_mean',
        'post_mean',
        'mean_gain',
        'sd_gain',
        'improved',
        'unchanged',
        'declined'
    )

    result = [

        (
            'Шолу',

            ['Көрсеткіш', 'Мән'],

            [
                ['Мұғалім', d['teacher']],
                ['Сынып', d['scope']],
                ['Оқушы', d['student'] or 'Барлығы'],
                ['UTC', d['date']],
                ['Оқушы саны', len(d['rows'])],
                ['Жұп саны', s['n']],
                ['Орташа өсім', s['mean']],
                ['SD', s['sd']],
                ['Cohen dz', s['dz']],
                ['Sign-test p', s['sign_p']],
                ['Ескерту', NOTICE]
            ]
        ),

        (
            'Диагностика',

            [
                'Оқушы',
                'Сынып',
                *LABELS,
                'Өсім',
                'Практика /15'
            ],

            d['rows']
        ),

        (
            'Бес дағды',

            ['Дағды', *LABELS],

            d['skills']
        ),

        (
            'Кезеңдер',

            ['Көрсеткіш', *LABELS],

            [
                [
                    k,
                    *[
                        s['stage_statistics'][st].get(k)
                        for st in STAGES
                    ]
                ]
                for k in s['stage_statistics']['pre']
            ]
        ),

        (
            'Жұпталған талдау',

            [
                'Көрсеткіш',
                'Pre/Post',
                'Post/Transfer',
                'Pre/Transfer'
            ],

            [
                [
                    k,
                    *[
                        s[p].get(k)
                        for p in pairs
                    ]
                ]
                for k in s[pairs[0]]
            ]
        ),

        (
            'Дағды өсімі',

            [
                'Дағды',
                'n',
                'Pre',
                'Post',
                'Өсім',
                'SD',
                'Жақсарған',
                'Өзгермеген',
                'Төмендеген'
            ],

            [
                [
                    d['skill_titles'][k],
                    *[
                        s['skill_statistics'][k].get(v)
                        for v in gain_keys
                    ]
                ]
                for k in SKILLS
            ]
        ),

        (
            'Үш кезең',

            ['n', *LABELS],

            [
                [
                    s['n_complete'],
                    *[
                        s['complete_cohort_totals'][k]
                        for k in STAGES
                    ]
                ]
            ]
        ),

        (
            'Белсенділік',

            ['Көрсеткіш', 'Мән'],

            [
                [k, v]
                for k, v in s['activity'].items()
                if not isinstance(v, (dict, list))
            ]
        ),

        (
            'Сапалық талдау',

            ['Белгі', 'Саны'],

            list(
                s['activity']['qualitative_tags'].items()
            )
        )
    ]

    if d['dialogs']:

        result.append(
            (
                'AI диалогтары',

                [
                    'Оқушы',
                    'Тапсырма',
                    'Рөл',
                    'Дереккөз',
                    'Деңгей',
                    'Мәтін',
                    'UTC'
                ],

                d['logs']
            )
        )

    return result


# ==========================================
# 4. EXCEL EXPORT
# ==========================================

def xlsx(d):

    from openpyxl import Workbook

    from openpyxl.styles import (
        Font,
        PatternFill,
        Alignment
    )

    from openpyxl.utils import get_column_letter

    from openpyxl.chart import (
        BarChart,
        Reference
    )

    wb = Workbook()

    wb.remove(wb.active)

    for name, headers, rows in sections(d):

        ws = wb.create_sheet(name)

        for row in [headers, *rows]:

            ws.append([
                clean(v)
                if isinstance(v, str)
                else v
                for v in row
            ])

            for cell in ws[ws.max_row]:

                if isinstance(cell.value, str):
                    cell.data_type = 's'

                cell.alignment = Alignment(
                    wrap_text=True,
                    vertical='top'
                )

        for cell in ws[1]:

            cell.font = Font(
                bold=True,
                color='FFFFFF'
            )

            cell.fill = PatternFill(
                'solid',
                fgColor='187B68'
            )

        for i in range(1, len(headers) + 1):

            ws.column_dimensions[
                get_column_letter(i)
            ].width = 35 if i == 1 else 22

        if name == 'Шолу':
            ws.column_dimensions['B'].width = 85

        if name == 'AI диалогтары':
            ws.column_dimensions['F'].width = 85

        ws.freeze_panes = 'A2'

        ws.auto_filter.ref = ws.dimensions

    if d['stats']['n_complete']:

        ws = wb['Бес дағды']

        chart = BarChart()

        chart.title = (
            'Үш кезеңнің орташа балдары'
        )

        chart.y_axis.scaling.min = 0
        chart.y_axis.scaling.max = 3

        chart.add_data(
            Reference(
                ws,
                min_col=2,
                max_col=4,
                min_row=1,
                max_row=6
            ),
            titles_from_data=True
        )

        chart.set_categories(
            Reference(
                ws,
                min_col=1,
                min_row=2,
                max_row=6
            )
        )

        ws.add_chart(chart, 'A9')

    out = BytesIO()

    wb.save(out)

    return out.getvalue()


# ==========================================
# 5. WORD EXPORT
# ==========================================

def docx(d):

    from docx import Document

    from docx.shared import Cm, Pt

    from docx.enum.section import WD_ORIENT

    doc = Document()

    sec = doc.sections[0]

    sec.orientation = WD_ORIENT.LANDSCAPE

    sec.page_width = Cm(29.7)
    sec.page_height = Cm(21)

    sec.left_margin = Cm(1.5)
    sec.right_margin = Cm(1.5)
    sec.top_margin = Cm(1.5)
    sec.bottom_margin = Cm(1.5)

    doc.styles['Normal'].font.name = 'Arial'

    doc.styles['Normal'].font.size = Pt(10)

    doc.add_heading(
        'CT Coach — ғылыми есеп',
        0
    )

    for name, headers, rows in sections(d):

        doc.add_heading(name, 1)

        if not rows:

            doc.add_paragraph('Дерек жоқ.')

        elif name == 'AI диалогтары':

            for row in rows:

                doc.add_paragraph(
                    ' · '.join(
                        display(v)
                        for v in [*row[:5], row[6]]
                    )
                )

                doc.add_paragraph(
                    display(row[5])
                )

        else:

            table = doc.add_table(
                rows=1,
                cols=len(headers)
            )

            table.style = (
                'Light Shading Accent 1'
            )

            for cell, value in zip(
                table.rows[0].cells,
                headers
            ):
                cell.text = value

            for row in rows:

                for cell, value in zip(
                    table.add_row().cells,
                    row
                ):
                    cell.text = display(value)

    out = BytesIO()

    doc.save(out)

    return out.getvalue()


# ==========================================
# 6. PDF EXPORT
# ==========================================

def pdf(d):

    from reportlab.pdfbase import pdfmetrics

    from reportlab.pdfbase.ttfonts import TTFont

    from reportlab.lib import colors

    from reportlab.lib.styles import ParagraphStyle

    from reportlab.lib.pagesizes import (
        A4,
        landscape
    )

    from reportlab.platypus import (
        SimpleDocTemplate,
        Paragraph,
        LongTable,
        TableStyle,
        Spacer
    )

    fonts = [

        os.environ.get(
            'CT_REPORT_FONT',
            ''
        ),

        str(
            Path(__file__).parent
            / 'fonts'
            / 'DejaVuSans.ttf'
        ),

        '/System/Library/Fonts/Supplemental/Arial Unicode.ttf',

        '/System/Library/Fonts/Supplemental/Arial.ttf',

        '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'

    ]

    for path in fonts:

        if not path or not Path(path).is_file():
            continue

        try:

            font = TTFont(
                'CTReport',
                path
            )

            if not all(
                ord(c) in font.face.charToGlyph
                for c in 'ӘәҒғҚқҢңӨөҰұҮүҺһІі'
            ):
                continue

            pdfmetrics.registerFont(font)

            break

        except Exception:

            continue

    else:

        raise ReportError(
            'PDF үшін қазақша әріптері '
            'бар TTF қаріп қажет.'
        )

    normal = ParagraphStyle(
        'CTNormal',
        fontName='CTReport',
        fontSize=9,
        leading=13,
        splitLongWords=True
    )

    heading = ParagraphStyle(
        'CTHeading',
        parent=normal,
        fontSize=15,
        leading=20,
        spaceBefore=10,
        spaceAfter=10,
        textColor=colors.HexColor('#187B68')
    )

    def para(v, style=normal):

        return Paragraph(
            escape(display(v)).replace(
                '\n',
                '<br/>'
            ),
            style
        )

    story = [
        para(
            'CT Coach — ғылыми есеп',
            heading
        )
    ]

    for name, headers, rows in sections(d):

        story.append(
            para(name, heading)
        )

        if not rows:

            story.append(
                para('Дерек жоқ.')
            )

        elif name == 'AI диалогтары':

            for row in rows:

                story.extend([

                    para(
                        ' · '.join(
                            display(v)
                            for v in [*row[:5], row[6]]
                        )
                    ),

                    para(row[5]),

                    Spacer(1, 8)

                ])

        else:

            n = len(headers)

            widths = (
                [210, 535]
                if n == 2
                else [745 / n] * n
            )

            table = LongTable(

                [
                    [para(v) for v in row]
                    for row in [headers, *rows]
                ],

                colWidths=widths,

                repeatRows=1
            )

            table.setStyle(
                TableStyle([

                    (
                        'BACKGROUND',
                        (0, 0),
                        (-1, 0),
                        colors.HexColor('#D9EEE7')
                    ),

                    (
                        'VALIGN',
                        (0, 0),
                        (-1, -1),
                        'TOP'
                    ),

                    (
                        'GRID',
                        (0, 0),
                        (-1, -1),
                        0.3,
                        colors.lightgrey
                    )

                ])
            )

            story.extend([
                table,
                Spacer(1, 8)
            ])

    out = BytesIO()

    SimpleDocTemplate(

        out,

        pagesize=landscape(A4),

        leftMargin=42,
        rightMargin=42,

        topMargin=36,
        bottomMargin=36

    ).build(story)

    return out.getvalue()


# ==========================================
# 7. REPORT FORMAT SELECTION
# ==========================================

def generate(d, fmt):

    formats = {

        'xlsx': (
            xlsx,
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        ),

        'docx': (
            docx,
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
        ),

        'pdf': (
            pdf,
            'application/pdf'
        )

    }

    if fmt not in formats:

        raise ReportError(
            'Файл форматы жарамсыз.'
        )

    fn, mime = formats[fmt]

    return (
        fn(d),
        mime,
        'CT_Coach_Report.' + fmt
    )