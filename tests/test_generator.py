import unittest
from services.generator import generate
from services.validation import validate
from services.insights import analyze


class GeneratorTests(unittest.TestCase):
    def test_all_templates(self):
        for i in range(11):
            p = generate({"template": str(i)})
            validate(p)
            self.assertTrue(p["tasks"])
            self.assertEqual(analyze(p)["planned"], 0)

    def test_custom_and_resource_matching(self):
        p = generate(
            {
                "name": "Poetry collage",
                "idea": "Mix my own stanzas",
                "equipment": "Text editor",
                "known": "Testing, Sketching",
            }
        )
        self.assertEqual(p["category"], "Custom")
        self.assertTrue(p["resources"][0]["owned"])
        self.assertTrue(next(s for s in p["skills"] if s["name"] == "Testing")["done"])
        self.assertIn("Sketching", [s["name"] for s in p["skills"]])
