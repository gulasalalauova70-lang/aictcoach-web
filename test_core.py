
import unittest
import json
import io

from unittest.mock import patch
from pathlib import Path

import ai_coach
import analytics


DATA = json.loads(

    Path(__file__)
    .with_name('curriculum.json')
    .read_text()

)


class Tests(unittest.TestCase):


    def test_bank(self):

        self.assertEqual(
            len(DATA['tasks']),
            15
        )

        self.assertEqual(
            len(DATA['skills']),
            5
        )

        self.assertTrue(

            all(

                len(x['hints']) == 3

                for x in DATA['tasks']

            )

        )

        self.assertTrue(

            all(

                len(x['questions']) == 5

                for x in DATA['stages'].values()

            )

        )


    def test_safe_model_output(self):

        task = DATA['tasks'][0]

        skill = DATA['skills'][0]


        model = {

            'message': {

                'content': json.dumps({

                    'level': 2,

                    'score': 1,

                    'text': 'UNSAFE DIRECT SOLUTION'

                })

            }

        }


        with patch(

            'urllib.request.urlopen',

            return_value=io.BytesIO(

                json.dumps(model).encode()

            )

        ):

            r = ai_coach.analyze(

                task,

                skill,

                'Мен жоспар жасадым.',

                []

            )


        self.assertEqual(
            r['source'],
            'ollama'
        )

        self.assertEqual(
            r['score'],
            1
        )

        self.assertEqual(
            r['text'],
            task['hints'][1]
        )

        self.assertNotIn(
            'UNSAFE',
            r['text']
        )


    def test_fallback(self):

        with patch(

            'urllib.request.urlopen',

            side_effect=OSError

        ):

            r = ai_coach.analyze(

                DATA['tasks'][0],

                DATA['skills'][0],

                'білмеймін',

                []

            )


        self.assertEqual(
            r['source'],
            'fallback'
        )

        self.assertIsNone(
            r['score']
        )

        self.assertEqual(
            r['level'],
            1
        )


    def test_analytics(self):

        self.assertIsNone(

            analytics.calculate({})['mean']

        )


        p = {

            'logs': {},

            'tests': {

                'pre': {

                    'ratings': [1] * 5

                },

                'post': {

                    'ratings': [2] * 5

                },

                'transfer': {

                    'ratings': [2] * 5

                }

            }

        }


        a = analytics.calculate({

            'ST-001': p

        })


        self.assertEqual(
            a['mean'],
            5
        )

        self.assertEqual(
            a['n_complete'],
            1
        )

        self.assertIsNone(
            a['dz']
        )

        self.assertEqual(
            a['sign_p'],
            1
        )


if __name__ == '__main__':

    unittest.main()
