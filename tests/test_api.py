import tempfile
import unittest
from pathlib import Path
from app import create_app


class WorkspaceTests(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.path = Path(folder.name) / "test.db"
        self.client = create_app(self.path).test_client()

    def project(self, **options):
        response = self.client.post(
            "/api/projects/generate",
            json={"name": "Balcony weather", "budget": 900, **options},
        )
        self.assertEqual(response.status_code, 201, response.data)
        return response.json

    def test_generation_budget_and_preview(self):
        preview = self.client.post(
            "/api/preview", json={"template": "0", "budget": 0}
        ).json
        self.assertEqual(preview["insights"]["planned"], 0)
        self.assertEqual(self.client.get("/api/projects").json, [])
        p = self.project()
        self.assertEqual(p["insights"]["planned"], 650)
        self.assertEqual(p["category"], "IoT")
        self.assertIn("truth", self.project(template="4")["outcome"].lower())
        self.assertEqual(len(self.client.get("/api/templates").json["templates"]), 11)

    def test_persistence_archive_duplicate_delete(self):
        p = self.project()
        url = "/api/projects/" + p["id"]
        self.assertEqual(create_app(self.path).test_client().get(url).json, p)
        self.assertTrue(self.client.post(url + "/archive").json["archived"])
        other = self.client.post(url + "/duplicate").json
        self.assertFalse(other["archived"])
        self.assertNotEqual(p["id"], other["id"])
        self.assertEqual(self.client.delete(url).status_code, 204)
        self.assertEqual(self.client.get(url).status_code, 404)
        self.assertEqual(len(self.client.get("/api/projects").json), 1)

    def test_validation_conflict_and_link_cleanup(self):
        p = self.project()
        url = "/api/projects/" + p["id"]
        self.assertEqual(self.client.put(url, json={"budget": -1}).status_code, 400)
        t = p["tasks"][0]
        self.assertEqual(
            self.client.put(
                url + "/tasks/" + t["id"], json={"depends": p["tasks"][-1]["id"]}
            ).status_code,
            400,
        )
        changed = self.client.put(url + "/tasks/" + t["id"], json={"done": True}).json
        self.assertGreater(changed["insights"]["tasks"], 0)
        self.assertEqual(
            self.client.put(url, json={"revision": 1, "name": "Stale"}).status_code, 409
        )
        self.assertLess(
            len(
                self.client.delete(url + "/nodes/" + p["nodes"][0]["id"]).json[
                    "connections"
                ]
            ),
            len(p["connections"]),
        )
        self.assertEqual(
            self.client.delete(url + "/tasks/" + t["id"]).json["tasks"][0]["depends"],
            "",
        )

    def test_backup_roundtrip_and_atomic_validation(self):
        p = self.project()
        backup = self.client.get("/api/backup").json
        restored = self.client.post("/api/import", json=backup)
        self.assertEqual(restored.status_code, 201)
        copy = self.client.get("/api/projects/" + restored.json["ids"][0]).json
        self.assertEqual(p["tasks"], copy["tasks"])
        backup["projects"].append({"name": "corrupt"})
        self.assertEqual(self.client.post("/api/import", json=backup).status_code, 400)
        self.assertEqual(len(self.client.get("/api/projects").json), 2)

    def test_legacy(self):
        old = dict(
            type="iot",
            name="Old station",
            parts=[],
            nodes=[],
            edges=[],
            skills={"Testing": True},
            notes="Bench log",
            goal="Chart",
            problem="Read weather",
            budget=0,
            weeks=2,
            milestones=[dict(id="one", name="Try input", estimate=1, done=True)],
        )
        response = self.client.post(
            "/api/import", json={"projects": [old], "active": "old"}
        )
        p = self.client.get("/api/projects/" + response.json["ids"][0]).json
        self.assertEqual(p["notes"][0]["description"], "Bench log")
        self.assertTrue(p["tasks"][0]["done"])
        self.assertEqual(p["hours"], 16)

    def test_expenses_rescue_and_preferences(self):
        p = self.project()
        url = "/api/projects/" + p["id"]
        result = self.client.post(
            url + "/expenses", json={"name": "Sensor", "amount": 100}
        ).json
        self.assertEqual(result["insights"]["remaining"], 800)
        self.assertEqual(
            self.client.put("/api/settings", json={"theme": "dark"}).json["theme"],
            "dark",
        )
        response = self.client.post(
            "/api/rescue",
            json=dict(
                project=p["id"],
                hours=3,
                progress="Reads samples",
                problem="No sensor",
                resources="CSV",
                difficulty="Integration",
            ),
        )
        self.assertEqual(len(response.json["tasks"]), 3)
        self.assertEqual(len(self.client.get(url).json["tasks"]), 5)
