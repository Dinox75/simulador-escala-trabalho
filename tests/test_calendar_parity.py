"""Shared scheduling contract for Python, Web and the native Android widget."""
import csv
from datetime import datetime
from pathlib import Path

import pytest

from escala import calcular_status, calcular_status_ciclo_horas, calcular_status_turno_rotativo


FIXTURE = Path(__file__).resolve().parents[1] / "android-widget/app/src/test/resources/parity-cases.tsv"
with FIXTURE.open(encoding="utf-8", newline="") as source:
    CASES = list(csv.DictReader(source, delimiter="\t"))


@pytest.mark.parametrize("case", CASES, ids=lambda c: f"{c['type']}-{c['anchor_date']}-{c['query']}")
def test_shared_calendar_contract(case):
    start = datetime.fromisoformat(case["anchor_date"] + "T" + case["anchor_time"])
    query = datetime.fromisoformat(case["query"])
    kind = case["type"]
    if kind == "ciclo_dias":
        status = calcular_status(start.date(), query.date(), int(case["work"]), int(case["off"]))
    elif kind == "ciclo_horas":
        status = calcular_status_ciclo_horas(start, query, int(case["work"]), int(case["off"]))
    else:
        assert kind == "turno_rotativo"
        status = calcular_status_turno_rotativo(start.date(), query.date(), case["turns"].split("|"))
    assert status == case["expected"]
