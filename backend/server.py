"""
FastAPI Backend for Smart Hospital Knowledge Graph Explorer.

Strictly imports `Final.py` WITHOUT modifying a single byte of it,
exposing the asserted & OWL 2 RL reasoned graphs, all 17 SPARQL queries,
Before/After reasoning metrics, 3D spatial graph data, ontology metadata,
and Turtle (.ttl) export.
"""

from __future__ import annotations

from collections import deque
import math
import os
import sys
import tempfile
import threading
from pathlib import Path
from typing import Any

from fastapi import FastAPI, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, PlainTextResponse
from pydantic import BaseModel
from rdflib import Graph, Literal, URIRef
from rdflib.namespace import OWL, RDF, RDFS, XSD

# Import untouched Final.py from the parent workspace directory
ROOT_DIR = Path(__file__).resolve().parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

import Final  # noqa: E402  (untouched IS315 project file)

app = FastAPI(
    title="Smart Hospital Knowledge Graph Explorer API",
    version="1.0.0",
    description="Luxury Semantic Observatory API powered by untouched Final.py (RDFLib + OWL 2 RL)",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Build and cache the graphs once at startup using Final.py's exact functions
ASSERTED_GRAPH: Graph = Final.build_graph()
REASONED_GRAPH: Graph = Final.apply_reasoning(ASSERTED_GRAPH)
HOSP_NS = str(Final.HOSP)
# RDFLib's pyparsing SPARQL parser is not thread-safe across concurrent FastAPI worker threads
SPARQL_LOCK = threading.Lock()


def local_name(uri: object) -> str:
    s = str(uri)
    if s.startswith(HOSP_NS):
        return s[len(HOSP_NS) :]
    if "#" in s:
        return s.split("#")[-1]
    return s.split("/")[-1]


def pick_graph(mode: str) -> Graph:
    return ASSERTED_GRAPH if mode.lower() == "asserted" else REASONED_GRAPH


QUERY_META: dict[int, dict[str, str]] = {
    1: {
        "category": "Inferred RDFS & OWL",
        "rule": "rdfs:subClassOf + rdfs:domain",
        "summary": "Lists every patient, room, condition, and severity — including untyped Nadia Fathy inferred via rdfs:domain.",
    },
    2: {
        "category": "Inferred RDFS & OWL",
        "rule": "rdfs:subClassOf + OPTIONAL",
        "summary": "Retrieves all doctors across specialist subclasses while preserving Dr. Tarek Adel who has no asserted department.",
    },
    3: {
        "category": "Inferred RDFS & OWL",
        "rule": "owl:equivalentClass + owl:someValuesFrom",
        "summary": "Automatically surfaces Critical Care ICU patients via Patient ∩ (∃ admittedTo . ICURoom).",
    },
    4: {
        "category": "Inferred RDFS & OWL",
        "rule": "rdfs:subPropertyOf (caresFor)",
        "summary": "Unifies physician treats links and nurse assistsPatient links into a single hospital care roster.",
    },
    5: {
        "category": "Inferred RDFS & OWL",
        "rule": "owl:inverseOf (treats ↔ hasPrimaryDoctor)",
        "summary": "Derives Patient → Doctor relationships purely from asserted Doctor → Patient treats links.",
    },
    6: {
        "category": "Inferred RDFS & OWL",
        "rule": "owl:SymmetricProperty",
        "summary": "Expands bidirectional physician collaboration links while excluding self-loops via FILTER.",
    },
    7: {
        "category": "Property Paths & IoT",
        "rule": "SPARQL Property Path (subDepartmentOf+)",
        "summary": "Traverses multi-level hospital department hierarchies up to Smart Hospital Medical Center.",
    },
    8: {
        "category": "Property Paths & IoT",
        "rule": "Sequence Path (admittedTo/locatedIn)",
        "summary": "Maps patients directly to their clinical departments across room assignments in one hop.",
    },
    9: {
        "category": "Property Paths & IoT",
        "rule": "FILTER (?bpm > 100)",
        "summary": "Detects elevated cardiac telemetry readings above 100 BPM from clinical IoT sensors.",
    },
    10: {
        "category": "Property Paths & IoT",
        "rule": "Multiple OPTIONAL",
        "summary": "Displays patient medications and IoT monitors under the Open-World Assumption without dropping incomplete records.",
    },
    11: {
        "category": "Clinical Aggregations",
        "rule": "GROUP BY + COUNT(DISTINCT)",
        "summary": "Calculates active patient caseload per attending physician using inferred hasPrimaryDoctor links.",
    },
    12: {
        "category": "Clinical Aggregations",
        "rule": "GROUP BY + SUM (EGP)",
        "summary": "Aggregates total treatment billing cost per patient in Egyptian Pounds (EGP).",
    },
    13: {
        "category": "Clinical Aggregations",
        "rule": "GROUP BY + AVG",
        "summary": "Computes mean heart rate (BPM) grouped by medical condition severity level.",
    },
    14: {
        "category": "ASK & CONSTRUCT",
        "rule": "SPARQL ASK (Boolean)",
        "summary": "Verifies whether any patients are currently classified under Critical Care (ICU).",
    },
    15: {
        "category": "ASK & CONSTRUCT",
        "rule": "SPARQL CONSTRUCT (Turtle Subgraph)",
        "summary": "Materializes a dedicated 9-triple Critical Care Alert RDF subgraph in Turtle format.",
    },
}

# Curated architectural 3D spatial coordinates for all 38 domain entities
CURATED_POSITIONS: dict[str, list[float]] = {
    # Departments — Elevated Crown
    "Dept_Hospital": [0.0, 5.6, 0.0],
    "Dept_GeneralMedicine": [0.0, 4.2, 0.0],
    "Dept_Cardiology": [-3.4, 3.1, 0.9],
    "Dept_InterventionalCardio": [-5.2, 2.0, 1.7],
    "Dept_Neurology": [3.4, 3.1, -0.9],
    "Dept_Neurosurgery": [5.2, 2.0, -1.7],
    # Rooms — Central Clinical Pavilion
    "Room_ICU_101": [-3.1, 0.5, 2.7],
    "Room_ICU_102": [3.2, 0.5, 2.3],
    "Room_Ward_305": [-3.6, 0.5, -2.5],
    "Room_Ward_410": [3.6, 0.5, -2.5],
    "Room_Clinic_201": [0.0, 0.5, -4.3],
    # Patients — Inner Halo
    "Pat_Mahmoud": [-4.9, -0.35, 4.3],
    "Pat_Nadia": [-1.4, -0.35, 4.8],
    "Pat_Omar": [4.6, -0.35, 4.0],
    "Pat_Youssef": [-5.3, -0.35, -3.6],
    "Pat_Hoda": [5.3, -0.35, -3.6],
    "Pat_Salma": [0.0, -0.35, -6.1],
    # Doctors — Specialist Constellation
    "Doc_Ahmed": [-5.8, 1.6, 4.1],
    "Doc_Sara": [-0.2, 1.9, -0.1],
    "Doc_Khaled": [5.8, 1.6, 3.7],
    "Doc_Tarek": [-6.9, 1.5, -2.1],
    "Doc_Laila": [2.2, 1.5, -5.7],
    # Nurses — Support Ring
    "Nurse_Mona": [-3.2, -1.85, 3.6],
    "Nurse_Hana": [3.5, -1.85, 3.3],
    "Nurse_Dina": [-1.8, -1.85, -3.5],
    # Medical Conditions — Diagnostic Arc
    "Cond_MyocardialInf": [-3.6, -2.75, 6.2],
    "Cond_Stroke": [5.6, -2.75, 5.5],
    "Cond_Arrhythmia": [-6.9, -2.75, -4.4],
    "Cond_Migraine": [6.9, -2.75, -4.4],
    "Cond_Hypertension": [0.0, -2.75, -7.9],
    # IoT Devices — Vital Telemetry Perimeter
    "Dev_ECG_01": [-6.6, -1.15, 5.6],
    "Dev_Cardio_03": [-0.9, -1.15, 6.6],
    "Dev_Neuro_01": [6.3, -1.15, 5.1],
    "Dev_ECG_02": [-6.9, -1.15, -5.3],
    "Dev_Clinic_04": [-1.7, -1.15, -7.3],
    # Treatments & Medications — Lower Clinical Ring
    "Treat_Angioplasty": [-6.1, -3.45, 2.9],
    "Treat_ECGMonitor": [-4.0, -3.45, 0.2],
    "Treat_Thrombolysis": [6.2, -3.45, 2.1],
    "Treat_BrainMRI": [5.7, -3.45, -1.3],
    "Treat_Consult": [1.9, -3.45, -7.3],
    "Med_Heparin": [-5.1, -3.55, 5.6],
    "Med_Alteplase": [4.3, -3.55, 5.7],
    "Med_Sumatriptan": [6.5, -3.55, -2.9],
}

PREDICATE_LABELS: dict[str, str] = {
    "caresFor": "cares for",
    "treats": "treats",
    "hasPrimaryDoctor": "has primary doctor",
    "assistsPatient": "assists patient",
    "collaboratesWith": "collaborates with",
    "subDepartmentOf": "sub-department of",
    "worksIn": "works in",
    "admittedTo": "admitted to",
    "locatedIn": "located in",
    "monitoredByDevice": "monitored by",
    "diagnosedWith": "diagnosed with",
    "receivesTreatment": "receives treatment",
    "prescribedMedication": "prescribed",
}


def classify_entity(uri: URIRef) -> str:
    """Determine primary visual category for a domain instance URI."""
    reasoned_types = {local_name(t) for t in REASONED_GRAPH.objects(uri, RDF.type)}
    if "CriticalCarePatient" in reasoned_types or "Patient" in reasoned_types:
        return "Patient"
    if "Doctor" in reasoned_types:
        return "Doctor"
    if "Nurse" in reasoned_types:
        return "Nurse"
    if "ICURoom" in reasoned_types or "Room" in reasoned_types:
        return "Room"
    if "Department" in reasoned_types:
        return "Department"
    if "MedicalDevice" in reasoned_types:
        return "MedicalDevice"
    if "MedicalCondition" in reasoned_types:
        return "MedicalCondition"
    if "Treatment" in reasoned_types:
        return "Treatment"
    if "Medication" in reasoned_types:
        return "Medication"
    return "Entity"


def get_entity_label(uri: URIRef) -> str:
    for prop in (Final.HOSP.fullName, RDFS.label):
        val = REASONED_GRAPH.value(uri, prop)
        if val is not None:
            return str(val)
    return local_name(uri)


def get_domain_instances() -> list[URIRef]:
    """Collect all domain instance URIs (excluding schema classes & properties)."""
    schema_types = {RDFS.Class, OWL.Class, RDF.Property, OWL.ObjectProperty, OWL.DatatypeProperty}
    schema_uris: set[URIRef] = set()
    for s, _, o in ASSERTED_GRAPH.triples((None, RDF.type, None)):
        if o in schema_types and isinstance(s, URIRef):
            schema_uris.add(s)

    candidates: set[URIRef] = set()
    for s, p, o in ASSERTED_GRAPH:
        if isinstance(s, URIRef) and str(s).startswith(HOSP_NS) and s not in schema_uris:
            candidates.add(s)
        if isinstance(o, URIRef) and str(o).startswith(HOSP_NS) and o not in schema_uris:
            candidates.add(o)

    return sorted(candidates, key=lambda u: local_name(u))


def run_sparql_query(qid: int, mode: str = "reasoned") -> dict[str, Any]:
    if qid not in Final.STATIC_QUERIES:
        return {"error": f"Query Q{qid} does not exist."}

    title, headers, query_str = Final.STATIC_QUERIES[qid]
    graph = pick_graph(mode)
    with SPARQL_LOCK:
        res = graph.query(query_str)
    meta = QUERY_META.get(qid, {})

    clean_sparql = "\n".join(line.strip() for line in query_str.strip().splitlines())

    payload: dict[str, Any] = {
        "id": qid,
        "code": f"Q{qid}",
        "title": title,
        "mode": mode,
        "category": meta.get("category", "General"),
        "rule": meta.get("rule", ""),
        "summary": meta.get("summary", ""),
        "queryType": res.type,
        "sparql": clean_sparql,
        "headers": headers,
        "rows": [],
        "rowCount": 0,
    }

    if res.type == "ASK":
        answer = bool(res.askAnswer)
        payload["askAnswer"] = answer
        payload["rowCount"] = 1 if answer else 0
    elif res.type == "CONSTRUCT":
        sub = res.graph
        for p, ns in graph.namespaces():
            sub.bind(p, ns)
        turtle_text = sub.serialize(format="turtle") if len(sub) else ""
        triples_list = [
            {
                "subject": local_name(s),
                "predicate": local_name(p),
                "object": local_name(o) if isinstance(o, URIRef) else str(o),
            }
            for s, p, o in sorted(sub, key=lambda t: (str(t[0]), str(t[1]), str(t[2])))
        ]
        payload["turtle"] = turtle_text
        payload["constructedTriples"] = triples_list
        payload["rowCount"] = len(sub)
    else:
        rows = [[Final.fmt(v) for v in row] for row in res]
        payload["rows"] = rows
        payload["rowCount"] = len(rows)

    return payload


def build_patient_profiles() -> list[dict[str, Any]]:
    """Build enriched clinical dossiers for all patients from the reasoned & asserted graphs."""
    profiles: list[dict[str, Any]] = []
    patients = sorted(
        {p for p in REASONED_GRAPH.subjects(RDF.type, Final.HOSP.Patient) if isinstance(p, URIRef)},
        key=lambda u: get_entity_label(u),
    )

    for p in patients:
        pid = local_name(p)
        name = get_entity_label(p)

        asserted_types = sorted(
            local_name(t)
            for t in ASSERTED_GRAPH.objects(p, RDF.type)
            if str(t).startswith(HOSP_NS)
        )
        inferred_types = sorted(
            local_name(t)
            for t in REASONED_GRAPH.objects(p, RDF.type)
            if str(t).startswith(HOSP_NS) and (p, RDF.type, t) not in ASSERTED_GRAPH
        )

        is_critical = (p, RDF.type, Final.HOSP.CriticalCarePatient) in REASONED_GRAPH
        is_untyped_in_source = len(asserted_types) == 0

        room_uri = REASONED_GRAPH.value(p, Final.HOSP.admittedTo)
        room_label = get_entity_label(room_uri) if isinstance(room_uri, URIRef) else "—"
        room_is_icu = (
            isinstance(room_uri, URIRef)
            and (room_uri, RDF.type, Final.HOSP.ICURoom) in REASONED_GRAPH
        )

        dept_uri = (
            REASONED_GRAPH.value(room_uri, Final.HOSP.locatedIn)
            if isinstance(room_uri, URIRef)
            else None
        )
        dept_label = get_entity_label(dept_uri) if isinstance(dept_uri, URIRef) else "—"
        ancestor_depts: list[str] = []
        if isinstance(dept_uri, URIRef):
            cur = dept_uri
            visited_d: set[URIRef] = {cur}
            while True:
                nxt = ASSERTED_GRAPH.value(cur, Final.HOSP.subDepartmentOf)
                if not isinstance(nxt, URIRef) or nxt in visited_d:
                    break
                visited_d.add(nxt)
                ancestor_depts.append(get_entity_label(nxt))
                cur = nxt

        cond_uri = REASONED_GRAPH.value(p, Final.HOSP.diagnosedWith)
        cond_label = get_entity_label(cond_uri) if isinstance(cond_uri, URIRef) else "—"
        severity = (
            str(REASONED_GRAPH.value(cond_uri, Final.HOSP.severityLevel))
            if isinstance(cond_uri, URIRef)
            and REASONED_GRAPH.value(cond_uri, Final.HOSP.severityLevel) is not None
            else "Unknown"
        )

        dev_uri = REASONED_GRAPH.value(p, Final.HOSP.monitoredByDevice)
        dev_label = get_entity_label(dev_uri) if isinstance(dev_uri, URIRef) else None
        bpm_lit = (
            REASONED_GRAPH.value(dev_uri, Final.HOSP.heartRateBpm)
            if isinstance(dev_uri, URIRef)
            else None
        )
        bpm = int(bpm_lit) if bpm_lit is not None else None

        doctors = sorted(
            get_entity_label(d)
            for d in REASONED_GRAPH.objects(p, Final.HOSP.hasPrimaryDoctor)
            if isinstance(d, URIRef)
        )
        nurses = sorted(
            get_entity_label(n)
            for n in REASONED_GRAPH.subjects(Final.HOSP.assistsPatient, p)
            if isinstance(n, URIRef)
        )
        medications = sorted(
            get_entity_label(m)
            for m in REASONED_GRAPH.objects(p, Final.HOSP.prescribedMedication)
            if isinstance(m, URIRef)
        )

        treatments = []
        total_cost = 0.0
        for tr in REASONED_GRAPH.objects(p, Final.HOSP.receivesTreatment):
            if isinstance(tr, URIRef):
                cost_lit = REASONED_GRAPH.value(tr, Final.HOSP.treatmentCost)
                cost_val = float(cost_lit) if cost_lit is not None else 0.0
                total_cost += cost_val
                treatments.append({"name": get_entity_label(tr), "costEgp": round(cost_val, 2)})
        treatments.sort(key=lambda x: -x["costEgp"])

        profiles.append(
            {
                "id": pid,
                "uri": str(p),
                "name": name,
                "assertedTypes": asserted_types,
                "inferredTypes": inferred_types,
                "isCriticalCare": is_critical,
                "isUntypedSource": is_untyped_in_source,
                "room": room_label,
                "roomId": local_name(room_uri) if isinstance(room_uri, URIRef) else None,
                "roomIsIcu": room_is_icu,
                "department": dept_label,
                "ancestorDepartments": ancestor_depts,
                "condition": cond_label,
                "severity": severity,
                "device": dev_label,
                "heartRateBpm": bpm,
                "highAlert": bpm is not None and bpm > 100,
                "primaryDoctors": doctors,
                "nurses": nurses,
                "medications": medications,
                "treatments": treatments,
                "totalCostEgp": round(total_cost, 2),
            }
        )

    # Order critical high-BPM patients first for clinical command clarity
    sev_rank = {"Critical": 0, "High": 1, "Moderate": 2, "Low": 3}
    profiles.sort(key=lambda x: (sev_rank.get(x["severity"], 9), -(x["heartRateBpm"] or 0), x["name"]))
    return profiles


# -----------------------------------------------------------------------------
# API Endpoints
# -----------------------------------------------------------------------------
@app.get("/api/health")
def health() -> dict[str, Any]:
    return {
        "status": "ok",
        "assertedTriples": len(ASSERTED_GRAPH),
        "reasonedTriples": len(REASONED_GRAPH),
        "source": "Final.py (untouched)",
    }


@app.get("/api/overview")
def get_overview() -> dict[str, Any]:
    patients = build_patient_profiles()
    compare = get_comparison()
    critical_patients = [p for p in patients if p["isCriticalCare"]]
    high_bpm_patients = [p for p in patients if p["highAlert"]]
    max_bpm = max((p["heartRateBpm"] or 0) for p in patients) if patients else 0
    total_billing = round(sum(p["totalCostEgp"] for p in patients), 2)

    return {
        "metrics": {
            "assertedTriples": len(ASSERTED_GRAPH),
            "reasonedTriples": len(REASONED_GRAPH),
            "inferredTriples": len(REASONED_GRAPH) - len(ASSERTED_GRAPH),
            "expansionRatio": round(len(REASONED_GRAPH) / max(len(ASSERTED_GRAPH), 1), 2),
            "totalPatients": len(patients),
            "criticalCareCount": len(critical_patients),
            "highHeartRateAlerts": len(high_bpm_patients),
            "maxHeartRateBpm": max_bpm,
            "totalBillingEgp": total_billing,
            "totalQueries": len(Final.STATIC_QUERIES) + 2,
            "queryGainBefore": compare["totalBefore"],
            "queryGainAfter": compare["totalAfter"],
            "queryGainPercent": compare["gainPercent"],
            "entityCount": len(get_domain_instances()),
        },
        "patients": patients,
        "nadiaSpotlight": {
            "entityId": "Pat_Nadia",
            "name": "Nadia Fathy",
            "assertedTypes": [],
            "inferredTypes": sorted(
                local_name(t)
                for t in REASONED_GRAPH.objects(Final.HOSP.Pat_Nadia, RDF.type)
                if str(t).startswith(HOSP_NS)
            ),
            "steps": [
                {
                    "step": 1,
                    "label": "Untyped Source Record",
                    "axiom": "Zero explicit rdf:type triples",
                    "detail": "Pat_Nadia is asserted with only hosp:admittedTo hosp:Room_ICU_101, diagnosedWith, and IoT ECG-03 (106 BPM) — no rdf:type.",
                },
                {
                    "step": 2,
                    "label": "RDFS Domain Inference",
                    "axiom": "hosp:admittedTo rdfs:domain hosp:Patient",
                    "detail": "The RDFS reasoner automatically deduces Pat_Nadia rdf:type hosp:Patient and hosp:Person.",
                },
                {
                    "step": 3,
                    "label": "OWL 2 RL Existential Classification",
                    "axiom": "CriticalCarePatient ≡ Patient ∩ (∃ admittedTo . ICURoom)",
                    "detail": "Because Room_ICU_101 is an ICURoom, OWL 2 RL promotes Pat_Nadia to CriticalCarePatient and surfaces her in Q1, Q3, Q14, Q15 & Q16.",
                },
            ],
        },
    }


@app.get("/api/graph")
def get_3d_graph() -> dict[str, Any]:
    instances = get_domain_instances()
    instance_set = set(instances)
    nodes: list[dict[str, Any]] = []

    for idx, uri in enumerate(instances):
        nid = local_name(uri)
        category = classify_entity(uri)
        label = get_entity_label(uri)

        asserted_types = sorted(
            local_name(t)
            for t in ASSERTED_GRAPH.objects(uri, RDF.type)
            if str(t).startswith(HOSP_NS)
        )
        inferred_types = sorted(
            local_name(t)
            for t in REASONED_GRAPH.objects(uri, RDF.type)
            if str(t).startswith(HOSP_NS) and (uri, RDF.type, t) not in ASSERTED_GRAPH
        )

        # Literal attributes
        props: dict[str, Any] = {}
        for p, o in REASONED_GRAPH.predicate_objects(uri):
            if isinstance(o, Literal) and str(p).startswith(HOSP_NS):
                pname = local_name(p)
                if o.datatype == XSD.integer:
                    props[pname] = int(o)
                elif o.datatype in (XSD.decimal, XSD.double, XSD.float):
                    props[pname] = round(float(o), 2)
                else:
                    props[pname] = str(o)

        # Enrich patient node with linked device BPM & condition severity for 3D visual pulse
        is_critical = "CriticalCarePatient" in inferred_types or "CriticalCarePatient" in asserted_types
        is_icu_room = "ICURoom" in asserted_types or "ICURoom" in inferred_types
        bpm = props.get("heartRateBpm")
        if category == "Patient":
            dev = REASONED_GRAPH.value(uri, Final.HOSP.monitoredByDevice)
            if isinstance(dev, URIRef):
                bpm_val = REASONED_GRAPH.value(dev, Final.HOSP.heartRateBpm)
                if bpm_val is not None:
                    bpm = int(bpm_val)
                    props["linkedHeartRateBpm"] = bpm
            cond = REASONED_GRAPH.value(uri, Final.HOSP.diagnosedWith)
            if isinstance(cond, URIRef):
                sev = REASONED_GRAPH.value(cond, Final.HOSP.severityLevel)
                if sev is not None:
                    props["severityLevel"] = str(sev)

        pos = CURATED_POSITIONS.get(nid)
        if pos is None:
            angle = (idx / max(len(instances), 1)) * math.tau
            pos = [round(math.cos(angle) * 7.5, 2), 0.0, round(math.sin(angle) * 7.5, 2)]

        nodes.append(
            {
                "id": nid,
                "uri": str(uri),
                "label": label,
                "category": category,
                "position": pos,
                "assertedTypes": asserted_types,
                "inferredTypes": inferred_types,
                "isCriticalCare": is_critical,
                "isIcuRoom": is_icu_room,
                "isUntypedSource": len(asserted_types) == 0,
                "heartRateBpm": bpm,
                "properties": props,
            }
        )

    edges: list[dict[str, Any]] = []
    seen_edges: set[tuple[str, str, str]] = set()

    for s, p, o in REASONED_GRAPH:
        if (
            isinstance(s, URIRef)
            and isinstance(o, URIRef)
            and s in instance_set
            and o in instance_set
            and s != o
            and str(p).startswith(HOSP_NS)
        ):
            src = local_name(s)
            pred = local_name(p)
            tgt = local_name(o)
            key = (src, pred, tgt)
            if key in seen_edges:
                continue
            seen_edges.add(key)

            is_inferred = (s, p, o) not in ASSERTED_GRAPH
            edges.append(
                {
                    "id": f"{src}__{pred}__{tgt}",
                    "source": src,
                    "target": tgt,
                    "predicate": pred,
                    "label": PREDICATE_LABELS.get(pred, pred),
                    "inferred": is_inferred,
                }
            )

    edges.sort(key=lambda e: (e["inferred"], e["predicate"], e["source"], e["target"]))

    return {
        "nodes": nodes,
        "edges": edges,
        "stats": {
            "nodeCount": len(nodes),
            "assertedEdgeCount": sum(1 for e in edges if not e["inferred"]),
            "inferredEdgeCount": sum(1 for e in edges if e["inferred"]),
            "assertedTriples": len(ASSERTED_GRAPH),
            "reasonedTriples": len(REASONED_GRAPH),
        },
    }


@app.get("/api/queries")
def list_queries() -> dict[str, Any]:
    static_list = []
    for qid in sorted(Final.STATIC_QUERIES.keys()):
        title, headers, query_str = Final.STATIC_QUERIES[qid]
        meta = QUERY_META.get(qid, {})
        qtype = "ASK" if "ASK {" in query_str else ("CONSTRUCT" if "CONSTRUCT {" in query_str else "SELECT")
        static_list.append(
            {
                "id": qid,
                "code": f"Q{qid}",
                "title": title,
                "headers": headers,
                "queryType": qtype,
                "category": meta.get("category", "General"),
                "rule": meta.get("rule", ""),
                "summary": meta.get("summary", ""),
                "sparql": "\n".join(line.strip() for line in query_str.strip().splitlines()),
            }
        )

    interactive_list = [
        {
            "id": 16,
            "code": "Q16",
            "title": "INTERACTIVE — Search Patients by Severity Level",
            "category": "Interactive Parameterized",
            "rule": "Validated FILTER + LCASE",
            "summary": "Filters patients dynamically by clinical condition severity (Critical, High, Moderate, Low).",
            "queryType": "SELECT",
        },
        {
            "id": 17,
            "code": "Q17",
            "title": "INTERACTIVE — Search Patients by Min Heart Rate (BPM)",
            "category": "Interactive Parameterized",
            "rule": "Validated FILTER (?bpm >= N)",
            "summary": "Queries IoT heart-rate telemetry against a validated integer threshold (30–250 BPM).",
            "queryType": "SELECT",
        },
    ]

    return {"static": static_list, "interactive": interactive_list}


@app.get("/api/queries/batch/all")
def run_all_static_queries(mode: str = Query("reasoned", pattern="^(asserted|reasoned)$")) -> dict[str, Any]:
    results = [run_sparql_query(qid, mode) for qid in sorted(Final.STATIC_QUERIES.keys())]
    return {"mode": mode, "count": len(results), "results": results}


@app.get("/api/queries/{qid}")
def execute_static_query(
    qid: int, mode: str = Query("reasoned", pattern="^(asserted|reasoned)$")
) -> JSONResponse:
    if qid not in Final.STATIC_QUERIES:
        return JSONResponse(status_code=404, content={"error": f"Query Q{qid} not found (valid: 1–15)."})
    return JSONResponse(content=run_sparql_query(qid, mode))


@app.get("/api/interactive/severity")
def execute_q16_severity(
    level: str = Query(..., description="Critical, High, Moderate, or Low"),
    mode: str = Query("reasoned", pattern="^(asserted|reasoned)$"),
) -> JSONResponse:
    allowed = {"critical": "Critical", "high": "High", "moderate": "Moderate", "low": "Low"}
    raw = level.strip().lower()
    if raw not in allowed:
        return JSONResponse(
            status_code=422,
            content={
                "valid": False,
                "error": "[Invalid Input] Please enter: Critical, High, Moderate, or Low.",
                "allowed": ["Critical", "High", "Moderate", "Low"],
            },
        )

    canonical = allowed[raw]
    query_str = Final.PREFIXES + f"""
SELECT DISTINCT ?name ?cLabel ?sev ?rLabel WHERE {{
  ?p a hosp:Patient ; hosp:fullName ?name ; hosp:diagnosedWith ?c .
  ?c rdfs:label ?cLabel ; hosp:severityLevel ?sev .
  OPTIONAL {{ ?p hosp:admittedTo ?r . ?r rdfs:label ?rLabel . }}
  FILTER(LCASE(STR(?sev)) = LCASE("{canonical}"))
}} ORDER BY ?name"""

    graph = pick_graph(mode)
    with SPARQL_LOCK:
        rows = [[Final.fmt(v) for v in row] for row in graph.query(query_str)]

    return JSONResponse(
        content={
            "valid": True,
            "code": "Q16",
            "title": "INTERACTIVE — Search Patients by Condition Severity",
            "mode": mode,
            "parameter": canonical,
            "sparql": query_str.strip(),
            "headers": ["Patient", "Condition", "Severity", "Room"],
            "rows": rows,
            "rowCount": len(rows),
        }
    )


@app.get("/api/interactive/bpm")
def execute_q17_bpm(
    min_bpm: str = Query(..., description="Integer between 30 and 250"),
    mode: str = Query("reasoned", pattern="^(asserted|reasoned)$"),
) -> JSONResponse:
    raw = min_bpm.strip()
    try:
        bpm_val = int(raw)
        if not (30 <= bpm_val <= 250):
            raise ValueError
    except ValueError:
        return JSONResponse(
            status_code=422,
            content={
                "valid": False,
                "error": "[Invalid Input] Enter a whole number between 30 and 250.",
            },
        )

    query_str = Final.PREFIXES + f"""
SELECT DISTINCT ?name ?dLabel ?bpm WHERE {{
  ?p a hosp:Patient ; hosp:fullName ?name ; hosp:monitoredByDevice ?d .
  ?d rdfs:label ?dLabel ; hosp:heartRateBpm ?bpm .
  FILTER(?bpm >= {bpm_val})
}} ORDER BY DESC(?bpm)"""

    graph = pick_graph(mode)
    with SPARQL_LOCK:
        rows = [[Final.fmt(v) for v in row] for row in graph.query(query_str)]

    return JSONResponse(
        content={
            "valid": True,
            "code": "Q17",
            "title": "INTERACTIVE — Search Patients by Min Heart Rate (BPM)",
            "mode": mode,
            "parameter": bpm_val,
            "sparql": query_str.strip(),
            "headers": ["Patient", "IoT Device", "Heart Rate (BPM)"],
            "rows": rows,
            "rowCount": len(rows),
            "emptyMessage": f"No patients found with heart rate >= {bpm_val} BPM." if not rows else None,
        }
    )


@app.get("/api/compare")
def get_comparison() -> dict[str, Any]:
    rows = []
    total_before = 0
    total_after = 0
    for qid in range(1, 7):
        title, _, q = Final.STATIC_QUERIES[qid]
        with SPARQL_LOCK:
            b = sum(1 for _ in ASSERTED_GRAPH.query(q))
            a = sum(1 for _ in REASONED_GRAPH.query(q))
        total_before += b
        total_after += a
        meta = QUERY_META.get(qid, {})
        rows.append(
            {
                "id": qid,
                "code": f"Q{qid}",
                "query": title.split("(")[0].strip(),
                "rule": meta.get("rule", ""),
                "before": b,
                "after": a,
                "gain": a - b,
                "gainLabel": f"+{a - b}",
            }
        )

    gain_percent = round(((total_after - total_before) / max(total_before, 1)) * 100)
    return {
        "assertedTriples": len(ASSERTED_GRAPH),
        "reasonedTriples": len(REASONED_GRAPH),
        "inferredTriples": len(REASONED_GRAPH) - len(ASSERTED_GRAPH),
        "totalBefore": total_before,
        "totalAfter": total_after,
        "totalGain": total_after - total_before,
        "gainPercent": gain_percent,
        "rows": rows,
    }


@app.get("/api/ontology")
def get_ontology() -> dict[str, Any]:
    classes = sorted(
        {local_name(c) for c in ASSERTED_GRAPH.subjects(RDF.type, OWL.Class) if isinstance(c, URIRef)}
    )
    hierarchy = [
        {"subclass": local_name(s), "superclass": local_name(o)}
        for s, o in sorted(
            ASSERTED_GRAPH.subject_objects(RDFS.subClassOf),
            key=lambda x: (local_name(x[1]), local_name(x[0])),
        )
        if isinstance(s, URIRef) and isinstance(o, URIRef) and str(s).startswith(HOSP_NS)
    ]

    object_properties = []
    for p in sorted(
        {p for p in ASSERTED_GRAPH.subjects(RDF.type, OWL.ObjectProperty) if isinstance(p, URIRef)},
        key=lambda u: local_name(u),
    ):
        dom = ASSERTED_GRAPH.value(p, RDFS.domain)
        rng = ASSERTED_GRAPH.value(p, RDFS.range)
        flags = []
        if (p, RDF.type, OWL.SymmetricProperty) in ASSERTED_GRAPH:
            flags.append("owl:SymmetricProperty")
        if (p, RDF.type, OWL.TransitiveProperty) in ASSERTED_GRAPH:
            flags.append("owl:TransitiveProperty")
        inv = ASSERTED_GRAPH.value(p, OWL.inverseOf)
        if inv is not None:
            flags.append(f"owl:inverseOf {local_name(inv)}")
        sup = ASSERTED_GRAPH.value(p, RDFS.subPropertyOf)
        if sup is not None:
            flags.append(f"rdfs:subPropertyOf {local_name(sup)}")
        object_properties.append(
            {
                "name": local_name(p),
                "domain": local_name(dom) if dom else "—",
                "range": local_name(rng) if rng else "—",
                "axioms": flags,
            }
        )

    datatype_properties = []
    for p in sorted(
        {p for p in ASSERTED_GRAPH.subjects(RDF.type, OWL.DatatypeProperty) if isinstance(p, URIRef)},
        key=lambda u: local_name(u),
    ):
        rng = ASSERTED_GRAPH.value(p, RDFS.range)
        datatype_properties.append(
            {
                "name": local_name(p),
                "datatype": f"xsd:{local_name(rng)}" if rng else "—",
            }
        )

    axioms = [
        {
            "construct": "owl:equivalentClass + owl:someValuesFrom",
            "expression": "CriticalCarePatient ≡ Patient ∩ (∃ admittedTo . ICURoom)",
            "impact": "Automatically classifies Mahmoud, Omar & untyped Nadia as CriticalCarePatient.",
        },
        {
            "construct": "rdfs:subPropertyOf",
            "expression": "treats ⊑ caresFor ; assistsPatient ⊑ caresFor",
            "impact": "Unifies 7 doctor and 5 nurse assignments into a single 12-row care roster.",
        },
        {
            "construct": "owl:inverseOf",
            "expression": "treats ≡ hasPrimaryDoctor⁻¹",
            "impact": "Derives 7 Patient → Doctor links without asserting them directly.",
        },
        {
            "construct": "owl:SymmetricProperty",
            "expression": "collaboratesWith(A, B) → collaboratesWith(B, A)",
            "impact": "Expands Ahmed ↔ Sara and Sara ↔ Khaled into 4 bidirectional collaboration pairs.",
        },
        {
            "construct": "owl:TransitiveProperty",
            "expression": "subDepartmentOf(A, B) ∧ subDepartmentOf(B, C) → subDepartmentOf(A, C)",
            "impact": "Materializes ancestor department relationships across all 4 hospital tiers.",
        },
        {
            "construct": "owl:disjointWith",
            "expression": "ICURoom ⊥ WardRoom ; Person ⊥ Room ; Person ⊥ Department",
            "impact": "Enforces semantic integrity across mutually exclusive clinical categories.",
        },
    ]

    return {
        "classCount": len(classes),
        "classes": classes,
        "hierarchy": hierarchy,
        "objectProperties": object_properties,
        "datatypeProperties": datatype_properties,
        "axioms": axioms,
    }


@app.get("/api/export/turtle")
def export_turtle(mode: str = Query("asserted", pattern="^(asserted|reasoned)$")) -> PlainTextResponse:
    graph = pick_graph(mode)
    ttl = graph.serialize(format="turtle")
    filename = "smart_hospital.ttl" if mode == "asserted" else "smart_hospital_reasoned.ttl"
    return PlainTextResponse(
        content=ttl,
        media_type="text/turtle; charset=utf-8",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


class SaveTurtleRequest(BaseModel):
    mode: str = "asserted"


@app.post("/api/save-turtle")
def save_turtle_to_disk(req: SaveTurtleRequest) -> JSONResponse:
    """Web equivalent of CLI Option S: writes smart_hospital.ttl to disk (or /tmp on Vercel)."""
    mode = "reasoned" if req.mode == "reasoned" else "asserted"
    graph = pick_graph(mode)
    filename = "smart_hospital.ttl" if mode == "asserted" else "smart_hospital_reasoned.ttl"
    is_serverless = bool(os.environ.get("VERCEL"))
    dest = Path(tempfile.gettempdir()) / filename if is_serverless else ROOT_DIR / filename

    try:
        with SPARQL_LOCK:
            graph.serialize(destination=str(dest), format="turtle")
    except OSError:
        dest = Path(tempfile.gettempdir()) / filename
        is_serverless = True
        with SPARQL_LOCK:
            graph.serialize(destination=str(dest), format="turtle")

    size_bytes = dest.stat().st_size
    msg = (
        f"Serialized {mode} graph ({len(graph):,} triples) — click Download Copy to save {filename}"
        if is_serverless
        else f"Saved {mode} graph ({len(graph):,} triples) to {filename}"
    )
    return JSONResponse(
        content={
            "saved": True,
            "mode": mode,
            "filename": filename,
            "path": str(dest),
            "bytes": size_bytes,
            "triples": len(graph),
            "message": msg,
        }
    )


class CustomSparqlRequest(BaseModel):
    query: str
    mode: str = "reasoned"


@app.post("/api/sparql/custom")
def execute_custom_sparql(req: CustomSparqlRequest) -> JSONResponse:
    """Execute a custom read-only SPARQL 1.1 query directly from the Web UI."""
    raw = req.query.strip()
    if not raw:
        return JSONResponse(status_code=422, content={"valid": False, "error": "Please enter a SPARQL query."})

    upper = raw.upper()
    forbidden = ("INSERT ", "DELETE ", "DROP ", "CLEAR ", "LOAD ", "CREATE ", "COPY ", "MOVE ", "ADD ")
    if any(tok in upper for tok in forbidden):
        return JSONResponse(
            status_code=422,
            content={"valid": False, "error": "Only read-only SELECT, ASK, and CONSTRUCT queries are permitted."},
        )

    full_query = raw if "PREFIX " in upper else f"{Final.PREFIXES}\n{raw}"
    mode = "asserted" if req.mode == "asserted" else "reasoned"
    graph = pick_graph(mode)

    try:
        with SPARQL_LOCK:
            res = graph.query(full_query)
    except Exception as exc:
        return JSONResponse(
            status_code=422,
            content={"valid": False, "error": f"SPARQL Syntax/Execution Error: {exc}"},
        )

    payload: dict[str, Any] = {
        "valid": True,
        "code": "CUSTOM",
        "title": "Custom SPARQL 1.1 Execution",
        "mode": mode,
        "queryType": res.type,
        "sparql": full_query.strip(),
        "headers": [],
        "rows": [],
        "rowCount": 0,
    }

    if res.type == "ASK":
        ans = bool(res.askAnswer)
        payload["askAnswer"] = ans
        payload["rowCount"] = 1 if ans else 0
    elif res.type == "CONSTRUCT":
        sub = res.graph
        for p, ns in graph.namespaces():
            sub.bind(p, ns)
        payload["turtle"] = sub.serialize(format="turtle") if len(sub) else ""
        payload["constructedTriples"] = [
            {
                "subject": local_name(s),
                "predicate": local_name(p),
                "object": local_name(o) if isinstance(o, URIRef) else str(o),
            }
            for s, p, o in sorted(sub, key=lambda t: (str(t[0]), str(t[1]), str(t[2])))
        ]
        payload["rowCount"] = len(sub)
    else:
        vars_list = [str(v) for v in (res.vars or [])]
        rows = [[Final.fmt(v) for v in row] for row in res]
        payload["headers"] = vars_list
        payload["rows"] = rows
        payload["rowCount"] = len(rows)

    return JSONResponse(content=payload)


@app.get("/api/analytics")
def get_analytics() -> dict[str, Any]:
    """Structured clinical & semantic chart datasets directly computed from Final.py."""
    q11 = run_sparql_query(11, "reasoned")
    q12 = run_sparql_query(12, "reasoned")
    q13 = run_sparql_query(13, "reasoned")
    patients = build_patient_profiles()

    doctor_caseload = [
        {"doctor": r[0].replace("Dr. ", ""), "fullName": r[0], "patients": int(r[1])}
        for r in q11["rows"]
    ]
    treatment_costs = [
        {"patient": r[0].split(" ")[0], "fullName": r[0], "costEgp": float(r[1])}
        for r in q12["rows"]
    ]
    avg_bpm_by_severity = [
        {"severity": r[0], "avgBpm": round(float(r[1]), 1)}
        for r in q13["rows"]
    ]
    patient_vitals = [
        {
            "patient": p["name"].split(" ")[0],
            "fullName": p["name"],
            "bpm": p["heartRateBpm"] or 0,
            "monitored": p["heartRateBpm"] is not None,
            "severity": p["severity"],
            "isCriticalCare": p["isCriticalCare"],
        }
        for p in patients
        if p["heartRateBpm"] is not None
    ]
    patient_vitals.sort(key=lambda x: -x["bpm"])

    triple_breakdown = [
        {"name": "Asserted Facts", "value": len(ASSERTED_GRAPH), "color": "#1FB8A6"},
        {
            "name": "OWL 2 RL Inferred",
            "value": len(REASONED_GRAPH) - len(ASSERTED_GRAPH),
            "color": "#D4AF6E",
        },
    ]

    entity_counts: dict[str, int] = {}
    for uri in get_domain_instances():
        cat = classify_entity(uri)
        entity_counts[cat] = entity_counts.get(cat, 0) + 1

    entity_distribution = [
        {"category": k.replace("Medical", ""), "count": v}
        for k, v in sorted(entity_counts.items(), key=lambda kv: -kv[1])
    ]

    return {
        "doctorCaseload": doctor_caseload,
        "treatmentCosts": treatment_costs,
        "avgBpmBySeverity": avg_bpm_by_severity,
        "patientVitals": patient_vitals,
        "tripleBreakdown": triple_breakdown,
        "entityDistribution": entity_distribution,
    }


@app.get("/api/hospital/directory")
def get_hospital_directory() -> dict[str, Any]:
    """Complete hospital floorplan (wards/rooms), executive staff roster, and live OWL consistency audit."""
    patients = build_patient_profiles()
    patients_by_room: dict[str, list[dict[str, Any]]] = {}
    for p in patients:
        if p["roomId"]:
            patients_by_room.setdefault(p["roomId"], []).append(p)

    # Departments hierarchy
    dept_uris = sorted(
        {d for d in REASONED_GRAPH.subjects(RDF.type, Final.HOSP.Department) if isinstance(d, URIRef)},
        key=lambda u: local_name(u),
    )
    departments = []
    for d in dept_uris:
        direct_parent = ASSERTED_GRAPH.value(d, Final.HOSP.subDepartmentOf)
        inferred_ancestors = sorted(
            get_entity_label(a)
            for a in REASONED_GRAPH.objects(d, Final.HOSP.subDepartmentOf)
            if isinstance(a, URIRef) and a != d and (d, Final.HOSP.subDepartmentOf, a) not in ASSERTED_GRAPH
        )
        departments.append(
            {
                "id": local_name(d),
                "name": get_entity_label(d),
                "parentId": local_name(direct_parent) if isinstance(direct_parent, URIRef) else None,
                "parentName": get_entity_label(direct_parent) if isinstance(direct_parent, URIRef) else None,
                "inferredAncestors": inferred_ancestors,
            }
        )

    # Rooms / Suites for Hospital Floorplan
    room_uris = sorted(
        {r for r in REASONED_GRAPH.subjects(RDF.type, Final.HOSP.Room) if isinstance(r, URIRef)},
        key=lambda u: local_name(u),
    )
    rooms = []
    for r in room_uris:
        rid = local_name(r)
        is_icu = (r, RDF.type, Final.HOSP.ICURoom) in REASONED_GRAPH
        is_ward = (r, RDF.type, Final.HOSP.WardRoom) in REASONED_GRAPH
        room_class = "ICURoom" if is_icu else ("WardRoom" if is_ward else "Room")
        dept_uri = REASONED_GRAPH.value(r, Final.HOSP.locatedIn)
        dept_name = get_entity_label(dept_uri) if isinstance(dept_uri, URIRef) else "—"
        dept_id = local_name(dept_uri) if isinstance(dept_uri, URIRef) else None

        # Assign wing based on real department ancestry
        wing = "Executive & General Medicine Wing"
        if dept_id in ("Dept_Cardiology", "Dept_InterventionalCardio"):
            wing = "Cardiology & Interventional Wing"
        elif dept_id in ("Dept_Neurology", "Dept_Neurosurgery"):
            wing = "Neurology & Neurosurgery Wing"

        occupants = patients_by_room.get(rid, [])
        rooms.append(
            {
                "id": rid,
                "name": get_entity_label(r),
                "roomClass": room_class,
                "isIcu": is_icu,
                "departmentId": dept_id,
                "department": dept_name,
                "wing": wing,
                "occupants": occupants,
                "maxBpm": max((o["heartRateBpm"] or 0) for o in occupants) if occupants else None,
            }
        )
    rooms.sort(key=lambda x: (0 if x["isIcu"] else 1, x["wing"], x["name"]))

    # Doctors directory with asserted vs symmetric collaborations
    doc_uris = sorted(
        {d for d in REASONED_GRAPH.subjects(RDF.type, Final.HOSP.Doctor) if isinstance(d, URIRef)},
        key=lambda u: get_entity_label(u),
    )
    doctors = []
    for d in doc_uris:
        did = local_name(d)
        asserted_types = sorted(
            local_name(t)
            for t in ASSERTED_GRAPH.objects(d, RDF.type)
            if str(t).startswith(HOSP_NS)
        )
        inferred_types = sorted(
            local_name(t)
            for t in REASONED_GRAPH.objects(d, RDF.type)
            if str(t).startswith(HOSP_NS) and (d, RDF.type, t) not in ASSERTED_GRAPH
        )
        dept_uri = REASONED_GRAPH.value(d, Final.HOSP.worksIn)
        treated_patients = sorted(
            [
                {"id": local_name(p), "name": get_entity_label(p)}
                for p in REASONED_GRAPH.objects(d, Final.HOSP.treats)
                if isinstance(p, URIRef)
            ],
            key=lambda x: x["name"],
        )
        collabs = []
        for other in REASONED_GRAPH.objects(d, Final.HOSP.collaboratesWith):
            if isinstance(other, URIRef) and other != d:
                collabs.append(
                    {
                        "id": local_name(other),
                        "name": get_entity_label(other),
                        "inferred": (d, Final.HOSP.collaboratesWith, other) not in ASSERTED_GRAPH,
                    }
                )
        collabs.sort(key=lambda x: x["name"])
        doctors.append(
            {
                "id": did,
                "name": get_entity_label(d),
                "specialty": asserted_types[0] if asserted_types else "Doctor",
                "assertedTypes": asserted_types,
                "inferredTypes": inferred_types,
                "department": get_entity_label(dept_uri) if isinstance(dept_uri, URIRef) else None,
                "patients": treated_patients,
                "collaborators": collabs,
            }
        )

    # Nurses directory
    nurse_uris = sorted(
        {n for n in REASONED_GRAPH.subjects(RDF.type, Final.HOSP.Nurse) if isinstance(n, URIRef)},
        key=lambda u: get_entity_label(u),
    )
    nurses = []
    for n in nurse_uris:
        dept_uri = REASONED_GRAPH.value(n, Final.HOSP.worksIn)
        assisted = sorted(
            [
                {"id": local_name(p), "name": get_entity_label(p)}
                for p in REASONED_GRAPH.objects(n, Final.HOSP.assistsPatient)
                if isinstance(p, URIRef)
            ],
            key=lambda x: x["name"],
        )
        nurses.append(
            {
                "id": local_name(n),
                "name": get_entity_label(n),
                "department": get_entity_label(dept_uri) if isinstance(dept_uri, URIRef) else None,
                "patients": assisted,
                "inferredSuperclasses": sorted(
                    local_name(t)
                    for t in REASONED_GRAPH.objects(n, RDF.type)
                    if str(t).startswith(HOSP_NS) and (n, RDF.type, t) not in ASSERTED_GRAPH
                ),
            }
        )

    # Real OWL Disjointness Consistency Audit on REASONED_GRAPH
    consistency_checks = []
    seen_pairs: set[tuple[str, str]] = set()
    for c1, c2 in ASSERTED_GRAPH.subject_objects(OWL.disjointWith):
        if isinstance(c1, URIRef) and isinstance(c2, URIRef):
            pair = tuple(sorted((local_name(c1), local_name(c2))))
            if pair in seen_pairs:
                continue
            seen_pairs.add(pair)
            set1 = {s for s in REASONED_GRAPH.subjects(RDF.type, c1) if isinstance(s, URIRef)}
            set2 = {s for s in REASONED_GRAPH.subjects(RDF.type, c2) if isinstance(s, URIRef)}
            overlap = sorted(local_name(x) for x in (set1 & set2))
            consistency_checks.append(
                {
                    "classA": local_name(c1),
                    "classB": local_name(c2),
                    "countA": len(set1),
                    "countB": len(set2),
                    "violations": overlap,
                    "passed": len(overlap) == 0,
                }
            )
    consistency_checks.sort(key=lambda x: (x["classA"], x["classB"]))

    return {
        "departments": departments,
        "rooms": rooms,
        "doctors": doctors,
        "nurses": nurses,
        "consistencyChecks": consistency_checks,
        "allConsistent": all(c["passed"] for c in consistency_checks),
    }


def _bfs_semantic_path(
    graph: Graph,
    instance_set: set[URIRef],
    source_id: str,
    target_id: str,
) -> dict[str, Any]:
    """Shortest path BFS over real domain RDF triples in the given graph."""
    src_uri = Final.HOSP[source_id]
    tgt_uri = Final.HOSP[target_id]

    if src_uri not in instance_set or tgt_uri not in instance_set:
        return {"found": False, "hops": 0, "steps": []}

    if source_id == target_id:
        return {"found": True, "hops": 0, "inferredHops": 0, "steps": []}

    # Build adjacency list prioritizing direct forward links, then inferred, then reverse
    adj: dict[str, list[dict[str, Any]]] = {}
    for s, p, o in graph:
        if (
            isinstance(s, URIRef)
            and isinstance(o, URIRef)
            and s in instance_set
            and o in instance_set
            and s != o
            and str(p).startswith(HOSP_NS)
        ):
            sn, pn, on = local_name(s), local_name(p), local_name(o)
            inferred = (s, p, o) not in ASSERTED_GRAPH
            adj.setdefault(sn, []).append(
                {
                    "from": sn,
                    "fromLabel": get_entity_label(s),
                    "to": on,
                    "toLabel": get_entity_label(o),
                    "predicate": pn,
                    "direction": "forward",
                    "inferred": inferred,
                }
            )
            adj.setdefault(on, []).append(
                {
                    "from": on,
                    "fromLabel": get_entity_label(o),
                    "to": sn,
                    "toLabel": get_entity_label(s),
                    "predicate": pn,
                    "direction": "reverse",
                    "inferred": inferred,
                }
            )

    # Prefer forward edges over reverse edges when lengths tie
    for k in adj:
        adj[k].sort(key=lambda e: (0 if e["direction"] == "forward" else 1, e["predicate"], e["to"]))

    queue: deque[tuple[str, list[dict[str, Any]]]] = deque([(source_id, [])])
    visited: set[str] = {source_id}

    while queue:
        curr, path = queue.popleft()
        if len(path) >= 8:
            continue
        for edge in adj.get(curr, []):
            nxt = edge["to"]
            if nxt in visited:
                continue
            new_path = path + [edge]
            if nxt == target_id:
                return {
                    "found": True,
                    "hops": len(new_path),
                    "inferredHops": sum(1 for st in new_path if st["inferred"]),
                    "steps": new_path,
                }
            visited.add(nxt)
            queue.append((nxt, new_path))

    return {"found": False, "hops": 0, "inferredHops": 0, "steps": []}


@app.get("/api/path")
def find_semantic_path(
    source: str = Query(..., description="Source entity ID, e.g. Pat_Nadia"),
    target: str = Query(..., description="Target entity ID, e.g. Doc_Khaled"),
) -> JSONResponse:
    instances = set(get_domain_instances())
    if Final.HOSP[source] not in instances or Final.HOSP[target] not in instances:
        return JSONResponse(
            status_code=404,
            content={"error": "Invalid source or target entity ID."},
        )

    asserted_path = _bfs_semantic_path(ASSERTED_GRAPH, instances, source, target)
    reasoned_path = _bfs_semantic_path(REASONED_GRAPH, instances, source, target)

    return JSONResponse(
        content={
            "source": {"id": source, "label": get_entity_label(Final.HOSP[source])},
            "target": {"id": target, "label": get_entity_label(Final.HOSP[target])},
            "asserted": asserted_path,
            "reasoned": reasoned_path,
        }
    )
