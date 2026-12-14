
"""Smart Hospital Knowledge Graph Explorer (IS315 Final Project)

Single-file Python CLI app using RDFLib + owlrl (RDFS & OWL 2 RL).
Includes: RDFS vocabulary, OWL ontology, instance data, reasoning,
17 SPARQL queries (2 interactive with validation), and Before/After diff.

Run:
    python -m pip install --upgrade rdflib owlrl
    python app.py
"""

from __future__ import annotations
from typing import Iterable, Sequence
from rdflib import BNode, Graph, Literal, Namespace, URIRef
from rdflib.namespace import OWL, RDF, RDFS, XSD

try:
    from owlrl import DeductiveClosure, RDFS_OWLRL_Semantics
except ImportError:
    DeductiveClosure = None
    RDFS_OWLRL_Semantics = None

HOSP = Namespace("https://example.org/smarthospital/")
PREFIXES = """\
PREFIX hosp: <https://example.org/smarthospital/>
PREFIX rdf:  <http://www.w3.org/1999/02/22-rdf-syntax-ns#>
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
PREFIX owl:  <http://www.w3.org/2002/07/owl#>
PREFIX xsd:  <http://www.w3.org/2001/XMLSchema#>
"""


# -----------------------------------------------------------------------------
# 1) Build Graph (RDFS Vocabulary + OWL Ontology + Instance Data)
# -----------------------------------------------------------------------------
def build_graph() -> Graph:
    g = Graph()
    g.bind("hosp", HOSP); g.bind("rdf", RDF); g.bind("rdfs", RDFS)
    g.bind("owl", OWL); g.bind("xsd", XSD)

    # A. Classes & Class Hierarchy (RDFS + OWL)
    classes = [
        HOSP.Person, HOSP.MedicalStaff, HOSP.Doctor, HOSP.Cardiologist,
        HOSP.Surgeon, HOSP.Neurologist, HOSP.Nurse, HOSP.Patient,
        HOSP.Inpatient, HOSP.Outpatient, HOSP.CriticalCarePatient,
        HOSP.Department, HOSP.Room, HOSP.ICURoom, HOSP.WardRoom,
        HOSP.MedicalDevice, HOSP.MedicalCondition, HOSP.Treatment, HOSP.Medication,
    ]
    for c in classes:
        g.add((c, RDF.type, RDFS.Class))
        g.add((c, RDF.type, OWL.Class))

    for sub, sup in [
        (HOSP.MedicalStaff, HOSP.Person), (HOSP.Doctor, HOSP.MedicalStaff),
        (HOSP.Cardiologist, HOSP.Doctor), (HOSP.Surgeon, HOSP.Doctor),
        (HOSP.Neurologist, HOSP.Doctor), (HOSP.Nurse, HOSP.MedicalStaff),
        (HOSP.Patient, HOSP.Person), (HOSP.Inpatient, HOSP.Patient),
        (HOSP.Outpatient, HOSP.Patient), (HOSP.CriticalCarePatient, HOSP.Patient),
        (HOSP.ICURoom, HOSP.Room), (HOSP.WardRoom, HOSP.Room),
    ]:
        g.add((sub, RDFS.subClassOf, sup))

    # B. OWL Disjointness & Defined Class: CriticalCarePatient ≡ Patient ∩ (∃ admittedTo . ICURoom)
    g.add((HOSP.ICURoom, OWL.disjointWith, HOSP.WardRoom))
    g.add((HOSP.Person, OWL.disjointWith, HOSP.Room))
    g.add((HOSP.Person, OWL.disjointWith, HOSP.Department))

    icu_rest, l1, l2, inter = BNode(), BNode(), BNode(), BNode()
    g.add((icu_rest, RDF.type, OWL.Restriction))
    g.add((icu_rest, OWL.onProperty, HOSP.admittedTo))
    g.add((icu_rest, OWL.someValuesFrom, HOSP.ICURoom))
    g.add((l1, RDF.first, HOSP.Patient)); g.add((l1, RDF.rest, l2))
    g.add((l2, RDF.first, icu_rest)); g.add((l2, RDF.rest, RDF.nil))
    g.add((inter, RDF.type, OWL.Class)); g.add((inter, OWL.intersectionOf, l1))
    g.add((HOSP.CriticalCarePatient, OWL.equivalentClass, inter))

    # C. Properties, Domain/Range & OWL Property Axioms (Fixed Directions!)
    for prop, dom, rng in [
        (HOSP.caresFor, HOSP.MedicalStaff, HOSP.Patient),
        (HOSP.treats, HOSP.Doctor, HOSP.Patient),
        (HOSP.hasPrimaryDoctor, HOSP.Patient, HOSP.Doctor),
        (HOSP.assistsPatient, HOSP.Nurse, HOSP.Patient),
        (HOSP.collaboratesWith, HOSP.Doctor, HOSP.Doctor),
        (HOSP.subDepartmentOf, HOSP.Department, HOSP.Department),
        (HOSP.worksIn, HOSP.MedicalStaff, HOSP.Department),
        (HOSP.admittedTo, HOSP.Patient, HOSP.Room),
        (HOSP.locatedIn, HOSP.Room, HOSP.Department),
        (HOSP.monitoredByDevice, HOSP.Patient, HOSP.MedicalDevice),
        (HOSP.diagnosedWith, HOSP.Patient, HOSP.MedicalCondition),
        (HOSP.receivesTreatment, HOSP.Patient, HOSP.Treatment),
        (HOSP.prescribedMedication, HOSP.Patient, HOSP.Medication),
    ]:
        g.add((prop, RDF.type, RDF.Property)); g.add((prop, RDF.type, OWL.ObjectProperty))
        g.add((prop, RDFS.domain, dom)); g.add((prop, RDFS.range, rng))

    for prop, rng in [
        (HOSP.fullName, XSD.string), (HOSP.heartRateBpm, XSD.integer),
        (HOSP.treatmentCost, XSD.decimal), (HOSP.severityLevel, XSD.string),
    ]:
        g.add((prop, RDF.type, RDF.Property)); g.add((prop, RDF.type, OWL.DatatypeProperty))
        g.add((prop, RDFS.range, rng))

    g.add((HOSP.treats, RDFS.subPropertyOf, HOSP.caresFor))
    g.add((HOSP.assistsPatient, RDFS.subPropertyOf, HOSP.caresFor))
    g.add((HOSP.treats, OWL.inverseOf, HOSP.hasPrimaryDoctor))
    g.add((HOSP.collaboratesWith, RDF.type, OWL.SymmetricProperty))
    g.add((HOSP.subDepartmentOf, RDF.type, OWL.TransitiveProperty))

    # D. Departments & Rooms
    for dept, label, parent in [
        (HOSP.Dept_Hospital, "Smart Hospital Medical Center", None),
        (HOSP.Dept_GeneralMedicine, "General Medicine", HOSP.Dept_Hospital),
        (HOSP.Dept_Cardiology, "Cardiology", HOSP.Dept_GeneralMedicine),
        (HOSP.Dept_InterventionalCardio, "Interventional Cardiology", HOSP.Dept_Cardiology),
        (HOSP.Dept_Neurology, "Neurology", HOSP.Dept_GeneralMedicine),
        (HOSP.Dept_Neurosurgery, "Neurosurgery", HOSP.Dept_Neurology),
    ]:
        g.add((dept, RDF.type, HOSP.Department)); g.add((dept, RDFS.label, Literal(label)))
        if parent:
            g.add((dept, HOSP.subDepartmentOf, parent))

    for room, cls, label, dept in [
        (HOSP.Room_ICU_101, HOSP.ICURoom, "ICU Room 101", HOSP.Dept_InterventionalCardio),
        (HOSP.Room_ICU_102, HOSP.ICURoom, "ICU Room 102", HOSP.Dept_Neurosurgery),
        (HOSP.Room_Ward_305, HOSP.WardRoom, "Cardiology Ward 305", HOSP.Dept_Cardiology),
        (HOSP.Room_Ward_410, HOSP.WardRoom, "Neurology Ward 410", HOSP.Dept_Neurology),
        (HOSP.Room_Clinic_201, HOSP.Room, "Outpatient Clinic 201", HOSP.Dept_GeneralMedicine),
    ]:
        g.add((room, RDF.type, cls)); g.add((room, RDFS.label, Literal(label)))
        g.add((room, HOSP.locatedIn, dept))

    # E. Doctors & Nurses (Staff -> Patient direction)
    for doc, cls, name, dept, pats in [
        (HOSP.Doc_Ahmed, HOSP.Cardiologist, "Dr. Ahmed Hassan", HOSP.Dept_InterventionalCardio, [HOSP.Pat_Mahmoud, HOSP.Pat_Nadia]),
        (HOSP.Doc_Sara, HOSP.Surgeon, "Dr. Sara Mansour", HOSP.Dept_Cardiology, [HOSP.Pat_Youssef, HOSP.Pat_Hoda]),
        (HOSP.Doc_Khaled, HOSP.Neurologist, "Dr. Khaled Farid", HOSP.Dept_Neurosurgery, [HOSP.Pat_Omar]),
        (HOSP.Doc_Tarek, HOSP.Cardiologist, "Dr. Tarek Adel", None, [HOSP.Pat_Youssef]),
        (HOSP.Doc_Laila, HOSP.Doctor, "Dr. Laila Mostafa", HOSP.Dept_GeneralMedicine, [HOSP.Pat_Salma]),
    ]:
        g.add((doc, RDF.type, cls)); g.add((doc, HOSP.fullName, Literal(name)))
        if dept:
            g.add((doc, HOSP.worksIn, dept))
        for p in pats:
            g.add((doc, HOSP.treats, p))

    g.add((HOSP.Doc_Ahmed, HOSP.collaboratesWith, HOSP.Doc_Sara))
    g.add((HOSP.Doc_Sara, HOSP.collaboratesWith, HOSP.Doc_Khaled))

    for nurse, name, dept, pats in [
        (HOSP.Nurse_Mona, "Nurse Mona Salem", HOSP.Dept_InterventionalCardio, [HOSP.Pat_Mahmoud, HOSP.Pat_Nadia]),
        (HOSP.Nurse_Hana, "Nurse Hana Yasser", HOSP.Dept_Neurosurgery, [HOSP.Pat_Omar]),
        (HOSP.Nurse_Dina, "Nurse Dina Samir", HOSP.Dept_Cardiology, [HOSP.Pat_Youssef, HOSP.Pat_Hoda]),
    ]:
        g.add((nurse, RDF.type, HOSP.Nurse)); g.add((nurse, HOSP.fullName, Literal(name)))
        g.add((nurse, HOSP.worksIn, dept))
        for p in pats:
            g.add((nurse, HOSP.assistsPatient, p))

    # F. Conditions, Treatments, Medications & IoT Devices
    for uri, label, sev in [
        (HOSP.Cond_MyocardialInf, "Myocardial Infarction", "Critical"),
        (HOSP.Cond_Stroke, "Acute Ischemic Stroke", "Critical"),
        (HOSP.Cond_Arrhythmia, "Cardiac Arrhythmia", "High"),
        (HOSP.Cond_Migraine, "Severe Migraine", "Moderate"),
        (HOSP.Cond_Hypertension, "Mild Hypertension", "Low"),
    ]:
        g.add((uri, RDF.type, HOSP.MedicalCondition))
        g.add((uri, RDFS.label, Literal(label))); g.add((uri, HOSP.severityLevel, Literal(sev)))

    for uri, label, cost in [
        (HOSP.Treat_Angioplasty, "Coronary Angioplasty", "4500.00"),
        (HOSP.Treat_Thrombolysis, "IV Thrombolysis Therapy", "5200.00"),
        (HOSP.Treat_ECGMonitor, "24h ECG Monitoring", "2200.00"),
        (HOSP.Treat_BrainMRI, "Brain MRI Scan", "1800.00"),
        (HOSP.Treat_Consult, "Outpatient Consultation", "400.00"),
    ]:
        g.add((uri, RDF.type, HOSP.Treatment)); g.add((uri, RDFS.label, Literal(label)))
        g.add((uri, HOSP.treatmentCost, Literal(cost, datatype=XSD.decimal)))

    for uri, label in [(HOSP.Med_Heparin, "Heparin"), (HOSP.Med_Alteplase, "Alteplase"), (HOSP.Med_Sumatriptan, "Sumatriptan")]:
        g.add((uri, RDF.type, HOSP.Medication)); g.add((uri, RDFS.label, Literal(label)))

    for uri, label, bpm in [
        (HOSP.Dev_ECG_01, "ICU ECG-01", 118), (HOSP.Dev_Neuro_01, "Neuro Monitor-01", 112),
        (HOSP.Dev_Cardio_03, "ICU ECG-03", 106), (HOSP.Dev_ECG_02, "Ward ECG-02", 96),
        (HOSP.Dev_Clinic_04, "Clinic Oximeter-04", 78),
    ]:
        g.add((uri, RDF.type, HOSP.MedicalDevice)); g.add((uri, RDFS.label, Literal(label)))
        g.add((uri, HOSP.heartRateBpm, Literal(bpm, datatype=XSD.integer)))

    # G. Patients (Pat_Nadia has NO explicit rdf:type -> inferred via rdfs:domain + OWL)
    for pat, cls, name, room, cond, treats, med, dev in [
        (HOSP.Pat_Mahmoud, HOSP.Inpatient, "Mahmoud Ibrahim", HOSP.Room_ICU_101, HOSP.Cond_MyocardialInf, [HOSP.Treat_Angioplasty, HOSP.Treat_ECGMonitor], HOSP.Med_Heparin, HOSP.Dev_ECG_01),
        (HOSP.Pat_Omar, HOSP.Inpatient, "Omar El-Sayed", HOSP.Room_ICU_102, HOSP.Cond_Stroke, [HOSP.Treat_Thrombolysis, HOSP.Treat_BrainMRI], HOSP.Med_Alteplase, HOSP.Dev_Neuro_01),
        (HOSP.Pat_Nadia, None, "Nadia Fathy", HOSP.Room_ICU_101, HOSP.Cond_MyocardialInf, [HOSP.Treat_ECGMonitor], None, HOSP.Dev_Cardio_03),
        (HOSP.Pat_Youssef, HOSP.Inpatient, "Youssef Kamal", HOSP.Room_Ward_305, HOSP.Cond_Arrhythmia, [HOSP.Treat_ECGMonitor], None, HOSP.Dev_ECG_02),
        (HOSP.Pat_Hoda, HOSP.Inpatient, "Hoda Mostafa", HOSP.Room_Ward_410, HOSP.Cond_Migraine, [HOSP.Treat_BrainMRI], HOSP.Med_Sumatriptan, None),
        (HOSP.Pat_Salma, HOSP.Outpatient, "Salma Nabil", HOSP.Room_Clinic_201, HOSP.Cond_Hypertension, [HOSP.Treat_Consult], None, HOSP.Dev_Clinic_04),
    ]:
        if cls:
            g.add((pat, RDF.type, cls))
        g.add((pat, HOSP.fullName, Literal(name)))
        g.add((pat, HOSP.admittedTo, room)); g.add((pat, HOSP.diagnosedWith, cond))
        for tr in treats:
            g.add((pat, HOSP.receivesTreatment, tr))
        if med:
            g.add((pat, HOSP.prescribedMedication, med))
        if dev:
            g.add((pat, HOSP.monitoredByDevice, dev))

    return g


# -----------------------------------------------------------------------------
# 2) Reasoning (RDFS + OWL 2 RL on a Cloned Graph)
# -----------------------------------------------------------------------------
def apply_reasoning(asserted: Graph) -> Graph:
    if DeductiveClosure is None or RDFS_OWLRL_Semantics is None:
        raise RuntimeError("Missing 'owlrl'. Run: python -m pip install --upgrade rdflib owlrl")
    reasoned = Graph()
    for prefix, ns in asserted.namespaces():
        reasoned.bind(prefix, ns)
    for triple in asserted:
        reasoned.add(triple)
    DeductiveClosure(RDFS_OWLRL_Semantics).expand(reasoned)
    return reasoned


# -----------------------------------------------------------------------------
# 3) Static SPARQL Queries (Q1–Q15)
# -----------------------------------------------------------------------------
STATIC_QUERIES: dict[int, tuple[str, list[str], str]] = {
    1: ("Patients, Rooms & Conditions (subClassOf + domain)", ["Patient", "Room", "Condition", "Severity"], PREFIXES + """
        SELECT DISTINCT ?name ?rLabel ?cLabel ?sev WHERE {
          ?p a hosp:Patient ; hosp:fullName ?name ; hosp:admittedTo ?r ; hosp:diagnosedWith ?c .
          ?r rdfs:label ?rLabel . ?c rdfs:label ?cLabel ; hosp:severityLevel ?sev .
        } ORDER BY ?name"""),
    2: ("Doctors & Departments (subClassOf + OPTIONAL)", ["Doctor", "Department"], PREFIXES + """
        SELECT DISTINCT ?name ?dLabel WHERE {
          ?d a hosp:Doctor ; hosp:fullName ?name .
          OPTIONAL { ?d hosp:worksIn ?dept . ?dept rdfs:label ?dLabel . }
        } ORDER BY ?name"""),
    3: ("Critical Care Patients (OWL equivalentClass)", ["Critical Care Patient", "ICU Room", "Condition"], PREFIXES + """
        SELECT DISTINCT ?name ?rLabel ?cLabel WHERE {
          ?p a hosp:CriticalCarePatient ; hosp:fullName ?name ; hosp:admittedTo ?r ; hosp:diagnosedWith ?c .
          ?r rdfs:label ?rLabel . ?c rdfs:label ?cLabel .
        } ORDER BY ?name"""),
    4: ("Full Care Roster (subPropertyOf caresFor)", ["Medical Staff", "Patient"], PREFIXES + """
        SELECT DISTINCT ?sName ?pName WHERE {
          ?s hosp:caresFor ?p ; hosp:fullName ?sName . ?p hosp:fullName ?pName .
        } ORDER BY ?sName ?pName"""),
    5: ("Patients & Primary Doctors (owl:inverseOf)", ["Patient", "Primary Doctor"], PREFIXES + """
        SELECT DISTINCT ?pName ?dName WHERE {
          ?p hosp:hasPrimaryDoctor ?d ; hosp:fullName ?pName . ?d hosp:fullName ?dName .
        } ORDER BY ?pName ?dName"""),
    6: ("Doctor Collaboration Network (owl:SymmetricProperty)", ["Doctor A", "Doctor B"], PREFIXES + """
        SELECT DISTINCT ?aName ?bName WHERE {
          ?a hosp:collaboratesWith ?b ; hosp:fullName ?aName . ?b hosp:fullName ?bName .
          FILTER(?a != ?b)
        } ORDER BY ?aName ?bName"""),
    7: ("Department Hierarchy (Property Path: subDepartmentOf+)", ["Sub-Department", "Ancestor Department"], PREFIXES + """
        SELECT DISTINCT ?subL ?ancL WHERE {
          ?sub hosp:subDepartmentOf+ ?anc . ?sub rdfs:label ?subL . ?anc rdfs:label ?ancL .
        } ORDER BY ?subL ?ancL"""),
    8: ("Patients to Departments (Path: admittedTo/locatedIn)", ["Patient", "Department"], PREFIXES + """
        SELECT DISTINCT ?pName ?dLabel WHERE {
          ?p a hosp:Patient ; hosp:fullName ?pName ; hosp:admittedTo/hosp:locatedIn ?d .
          ?d rdfs:label ?dLabel .
        } ORDER BY ?dLabel ?pName"""),
    9: ("High Heart Rate IoT Alerts (FILTER ?bpm > 100)", ["Patient", "IoT Device", "BPM"], PREFIXES + """
        SELECT DISTINCT ?pName ?devL ?bpm WHERE {
          ?p hosp:fullName ?pName ; hosp:monitoredByDevice ?d .
          ?d rdfs:label ?devL ; hosp:heartRateBpm ?bpm . FILTER(?bpm > 100)
        } ORDER BY DESC(?bpm)"""),
    10: ("Patients with Optional Meds & Devices (OPTIONAL)", ["Patient", "Medication", "IoT Device"], PREFIXES + """
        SELECT DISTINCT ?pName ?mLabel ?dLabel WHERE {
          ?p a hosp:Patient ; hosp:fullName ?pName .
          OPTIONAL { ?p hosp:prescribedMedication ?m . ?m rdfs:label ?mLabel . }
          OPTIONAL { ?p hosp:monitoredByDevice ?d . ?d rdfs:label ?dLabel . }
        } ORDER BY ?pName"""),
    11: ("Patient Count per Doctor (GROUP BY + COUNT)", ["Doctor", "Patients"], PREFIXES + """
        SELECT ?dName (COUNT(DISTINCT ?p) AS ?cnt) WHERE {
          ?p hosp:hasPrimaryDoctor ?d . ?d hosp:fullName ?dName .
        } GROUP BY ?d ?dName ORDER BY DESC(?cnt) ?dName"""),
    12: ("Total Treatment Cost per Patient (GROUP BY + SUM)", ["Patient", "Total Cost (EGP)"], PREFIXES + """
        SELECT ?pName (SUM(?cost) AS ?total) WHERE {
          ?p a hosp:Patient ; hosp:fullName ?pName ; hosp:receivesTreatment ?t .
          ?t hosp:treatmentCost ?cost .
        } GROUP BY ?p ?pName ORDER BY DESC(?total)"""),
    13: ("Average Heart Rate by Severity (GROUP BY + AVG)", ["Severity", "Avg BPM"], PREFIXES + """
        SELECT ?sev (AVG(?bpm) AS ?avgBpm) WHERE {
          ?p hosp:diagnosedWith ?c ; hosp:monitoredByDevice ?d .
          ?c hosp:severityLevel ?sev . ?d hosp:heartRateBpm ?bpm .
        } GROUP BY ?sev ORDER BY DESC(?avgBpm)"""),
    14: ("ASK — Any Patients in Critical Care (ICU)?", [], PREFIXES + "ASK { ?p a hosp:CriticalCarePatient . }"),
    15: ("CONSTRUCT — Critical Care Alert Subgraph", [], PREFIXES + """
        CONSTRUCT { ?p hosp:criticalAlertIn ?r ; hosp:hasAlertSeverity ?sev ; hosp:assignedDoctor ?d . }
        WHERE {
          ?p a hosp:CriticalCarePatient ; hosp:admittedTo ?r ; hosp:diagnosedWith ?c .
          ?c hosp:severityLevel ?sev . OPTIONAL { ?p hosp:hasPrimaryDoctor ?d . }
        }"""),
}


# -----------------------------------------------------------------------------
# 4) Display, Interactive Queries (Q16–Q17) & Reasoning Comparison
# -----------------------------------------------------------------------------
def fmt(v: object) -> str:
    if v is None:
        return "—"
    if isinstance(v, URIRef):
        return str(v).split("/")[-1]
    if isinstance(v, Literal) and v.datatype in (XSD.decimal, XSD.double, XSD.float):
        return f"{float(v):.2f}"
    return str(v)


def print_table(headers: Sequence[str], rows: Iterable[Sequence[object]]) -> None:
    data = [[fmt(v) for v in row] for row in rows]
    widths = [len(h) for h in headers]
    for row in data:
        for i, cell in enumerate(row):
            widths[i] = max(widths[i], len(cell))
    print(" | ".join(headers[i].ljust(widths[i]) for i in range(len(headers))))
    print("-+-".join("-" * w for w in widths))
    if not data:
        print("(No matching results found.)")
        return
    for row in data:
        print(" | ".join(row[i].ljust(widths[i]) for i in range(len(headers))))


def run_static(qid: int, graph: Graph) -> None:
    title, headers, query = STATIC_QUERIES[qid]
    print(f"\n{'=' * 78}\nQ{qid} — {title}\n{'=' * 78}")
    res = graph.query(query)
    if res.type == "ASK":
        print("Result:", "TRUE" if bool(res.askAnswer) else "FALSE")
    elif res.type == "CONSTRUCT":
        sub = res.graph
        for p, ns in graph.namespaces():
            sub.bind(p, ns)
        print(f"Constructed {len(sub)} triples:\n")
        print(sub.serialize(format="turtle") if len(sub) else "(No triples constructed.)")
    else:
        print_table(headers, [tuple(r) for r in res])


def run_q16_by_severity(graph: Graph) -> None:
    print(f"\n{'=' * 78}\nQ16 — INTERACTIVE: Search Patients by Condition Severity\n{'=' * 78}")
    allowed = {"critical": "Critical", "high": "High", "moderate": "Moderate", "low": "Low"}
    raw = input("Enter Severity (Critical / High / Moderate / Low): ").strip().lower()
    if raw not in allowed:
        print("[Invalid Input] Please enter: Critical, High, Moderate, or Low.")
        return
    q = PREFIXES + f"""
    SELECT DISTINCT ?name ?cLabel ?sev ?rLabel WHERE {{
      ?p a hosp:Patient ; hosp:fullName ?name ; hosp:diagnosedWith ?c .
      ?c rdfs:label ?cLabel ; hosp:severityLevel ?sev .
      OPTIONAL {{ ?p hosp:admittedTo ?r . ?r rdfs:label ?rLabel . }}
      FILTER(LCASE(STR(?sev)) = LCASE("{allowed[raw]}"))
    }} ORDER BY ?name"""
    print_table(["Patient", "Condition", "Severity", "Room"], [tuple(r) for r in graph.query(q)])


def run_q17_by_bpm(graph: Graph) -> None:
    print(f"\n{'=' * 78}\nQ17 — INTERACTIVE: Search Patients by Min Heart Rate (BPM)\n{'=' * 78}")
    raw = input("Enter minimum BPM (30–250, e.g. 100 or 150 for empty test): ").strip()
    try:
        min_bpm = int(raw)
        if not (30 <= min_bpm <= 250):
            raise ValueError
    except ValueError:
        print("[Invalid Input] Enter a whole number between 30 and 250.")
        return
    q = PREFIXES + f"""
    SELECT DISTINCT ?name ?dLabel ?bpm WHERE {{
      ?p a hosp:Patient ; hosp:fullName ?name ; hosp:monitoredByDevice ?d .
      ?d rdfs:label ?dLabel ; hosp:heartRateBpm ?bpm .
      FILTER(?bpm >= {min_bpm})
    }} ORDER BY DESC(?bpm)"""
    rows = [tuple(r) for r in graph.query(q)]
    if not rows:
        print(f"(No patients found with heart rate >= {min_bpm} BPM.)")
        return
    print_table(["Patient", "IoT Device", "Heart Rate (BPM)"], rows)


def compare_before_after(asserted: Graph, reasoned: Graph) -> None:
    print(f"\n{'=' * 78}\nBEFORE vs. AFTER RDFS + OWL 2 RL REASONING\n{'=' * 78}")
    print(f"Triples: {len(asserted)} asserted -> {len(reasoned)} reasoned (+{len(reasoned) - len(asserted)})\n")
    rows = []
    for qid in range(1, 7):
        title, _, q = STATIC_QUERIES[qid]
        b = sum(1 for _ in asserted.query(q))
        a = sum(1 for _ in reasoned.query(q))
        rows.append((f"Q{qid}", title.split("(")[0].strip(), b, a, f"+{a - b}"))
    print_table(["ID", "Query", "Before", "After", "Gain"], rows)


# -----------------------------------------------------------------------------
# 5) CLI Menu
# -----------------------------------------------------------------------------
def main() -> None:
    if DeductiveClosure is None:
        print("Missing 'owlrl'. Run: python -m pip install --upgrade rdflib owlrl")
        return

    asserted = build_graph()
    reasoned = apply_reasoning(asserted)
    print(f"\nSmart Hospital Graph Ready! ({len(asserted)} asserted -> {len(reasoned)} reasoned triples)")

    while True:
        print(f"\n{'=' * 78}\nSMART HOSPITAL KNOWLEDGE GRAPH EXPLORER\n{'=' * 78}")
        for qid in range(1, 16):
            print(f" {qid:2d}. {STATIC_QUERIES[qid][0]}")
        print(" 16. INTERACTIVE — Search Patients by Severity Level")
        print(" 17. INTERACTIVE — Search Patients by Min Heart Rate (BPM)")
        print("\n  R. Compare Before vs. After Reasoning (Q1–Q6)")
        print("  A. Run ALL Static Queries (Q1–Q15)")
        print("  S. Save Graph to Turtle (smart_hospital.ttl)")
        print("  0. Exit")

        choice = input("\nYour choice: ").strip().upper()
        if choice == "0":
            print("Goodbye!")
            break
        elif choice == "R":
            compare_before_after(asserted, reasoned)
        elif choice == "A":
            for qid in range(1, 16):
                run_static(qid, reasoned)
        elif choice == "S":
            asserted.serialize(destination="smart_hospital.ttl", format="turtle")
            print("Saved asserted graph to smart_hospital.ttl")
        elif choice.isdigit() and 1 <= int(choice) <= 15:
            run_static(int(choice), reasoned)
        elif choice == "16":
            run_q16_by_severity(reasoned)
        elif choice == "17":
            run_q17_by_bpm(reasoned)
        else:
            print("[Invalid Choice] Enter 1–17, R, A, S, or 0.")

        input("\nPress Enter to continue...")


if __name__ == "__main__":
    main()

