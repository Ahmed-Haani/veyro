from pathlib import Path
from flask import Flask, render_template, jsonify
from werkzeug.exceptions import HTTPException
from database import initialize
from routes import api


def create_app(database=None):
    app = Flask(__name__)
    app.config.update(
        DATABASE=str(database or Path(app.instance_path) / "veyro.db"),
        MAX_CONTENT_LENGTH=16 * 1024 * 1024,
    )
    app.register_blueprint(api, url_prefix="/api")

    @app.teardown_appcontext
    def close(_error):
        from flask import g

        connection = g.pop("db", None)
        if connection:
            connection.close()

    @app.get("/")
    def home():
        return render_template("index.html")

    @app.errorhandler(HTTPException)
    def http_error(error):
        return jsonify(error=error.description), error.code

    @app.errorhandler(ValueError)
    def invalid(error):
        return jsonify(error=str(error)), 400

    with app.app_context():
        initialize()

    return app


if __name__ == "__main__":
    create_app().run(host="127.0.0.1", port=5000)
