import os
import sys
import unittest

sys.path.insert(0, os.getcwd())

from csvlite import parse_line, read_records  # noqa: E402


class HiddenParseTest(unittest.TestCase):
    def test_comma_inside_quotes(self):
        self.assertEqual(parse_line('a,"b,c",d'), ["a", "b,c", "d"])

    def test_doubled_quote_is_one_quote(self):
        self.assertEqual(parse_line('"say ""hi""",x'), ['say "hi"', "x"])

    def test_doubled_quote_next_to_comma(self):
        self.assertEqual(parse_line('"a"",""b",c'), ['a","b', "c"])

    def test_empty_fields_are_kept(self):
        self.assertEqual(parse_line("a,,c"), ["a", "", "c"])

    def test_trailing_comma_gives_empty_last_field(self):
        self.assertEqual(parse_line("a,b,"), ["a", "b", ""])

    def test_empty_quoted_field(self):
        self.assertEqual(parse_line('"",x'), ["", "x"])
        self.assertEqual(parse_line('x,""'), ["x", ""])

    def test_quoted_field_keeps_inner_spaces(self):
        self.assertEqual(parse_line('a," b ",c'), ["a", " b ", "c"])

    def test_single_quoted_field(self):
        self.assertEqual(parse_line('"a,b"'), ["a,b"])

    def test_quote_inside_unquoted_field_is_plain(self):
        self.assertEqual(parse_line('5" pipe,x'), ['5" pipe', "x"])

    def test_line_ending_with_quoted_last_field(self):
        self.assertEqual(parse_line('a,"b,c"\r\n'), ["a", "b,c"])

    def test_plain_behavior_kept(self):
        self.assertEqual(parse_line("a , b,c "), ["a", "b", "c"])


class HiddenReadTest(unittest.TestCase):
    def test_records_with_quoted_values(self):
        text = 'name,note\nAda,"likes ""tea"", coffee"\nLin,\n'
        self.assertEqual(
            read_records(text),
            [
                {"name": "Ada", "note": 'likes "tea", coffee'},
                {"name": "Lin", "note": ""},
            ],
        )


if __name__ == "__main__":
    unittest.main()
