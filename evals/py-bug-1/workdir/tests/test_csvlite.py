import unittest

from csvlite import parse_line, read_records


class ParseLineTest(unittest.TestCase):
    def test_plain_fields(self):
        self.assertEqual(parse_line("a,b,c"), ["a", "b", "c"])

    def test_spaces_around_plain_fields_are_trimmed(self):
        self.assertEqual(parse_line("a , b,c "), ["a", "b", "c"])

    def test_line_ending_is_ignored(self):
        self.assertEqual(parse_line("a,b\r\n"), ["a", "b"])

    def test_quoted_field_with_comma(self):
        self.assertEqual(parse_line('a,"b,c",d'), ["a", "b,c", "d"])


class ReadRecordsTest(unittest.TestCase):
    def test_records(self):
        text = "name,city\nAda,London\nLin,Oslo\n"
        self.assertEqual(
            read_records(text),
            [{"name": "Ada", "city": "London"}, {"name": "Lin", "city": "Oslo"}],
        )

    def test_wrong_field_count(self):
        with self.assertRaises(ValueError):
            read_records("a,b\n1\n")


if __name__ == "__main__":
    unittest.main()
