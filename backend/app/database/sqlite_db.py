"""SQLite database initialization and helpers for AgriSmart AI."""

import json
import sqlite3
from pathlib import Path


def get_connection(db_path: Path) -> sqlite3.Connection:
    db_path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(db_path))
    conn.row_factory = sqlite3.Row
    return conn


def init_db(db_path: Path) -> None:
    with get_connection(db_path) as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS farms (
                id TEXT PRIMARY KEY,
                location TEXT NOT NULL,
                area REAL NOT NULL,
                area_unit TEXT NOT NULL,
                soil_type TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS soil_measurements (
                id TEXT PRIMARY KEY,
                farm_id TEXT NOT NULL,
                nitrogen REAL NOT NULL,
                phosphorus REAL NOT NULL,
                potassium REAL NOT NULL,
                ph REAL NOT NULL,
                measurement_units TEXT NOT NULL,
                recorded_at TEXT NOT NULL,
                FOREIGN KEY (farm_id) REFERENCES farms(id)
            );

            CREATE TABLE IF NOT EXISTS recommendations (
                id TEXT PRIMARY KEY,
                farm_id TEXT NOT NULL,
                input_data TEXT NOT NULL,
                ranked_results TEXT NOT NULL,
                model_version TEXT NOT NULL,
                created_at TEXT NOT NULL,
                FOREIGN KEY (farm_id) REFERENCES farms(id)
            );

            CREATE TABLE IF NOT EXISTS crop_information (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                category TEXT NOT NULL,
                preferred_ph_min REAL NOT NULL,
                preferred_ph_max REAL NOT NULL,
                preferred_temperature_min REAL NOT NULL,
                preferred_temperature_max REAL NOT NULL,
                water_requirement TEXT NOT NULL,
                growing_season TEXT NOT NULL,
                source TEXT NOT NULL
            );
            """
        )


def save_history_entry(db_path: Path, entry_id: str, farm_id: str, payload: dict) -> None:
    with get_connection(db_path) as conn:
        conn.execute(
            """
            INSERT OR REPLACE INTO recommendations (id, farm_id, input_data, ranked_results, model_version, created_at)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (
                entry_id,
                farm_id,
                json.dumps(payload.get("input", {})),
                json.dumps(payload.get("recommendations", [])),
                payload.get("modelVersion", "rf-sklearn-1.0.0"),
                payload.get("createdAt", ""),
            ),
        )
