"""How many bootcampers changed their plans: Survey 1 answers against Survey 2 answers, person by person.
Only counts leave this file. A person is "unclear" when the two answers cannot be compared fairly:
the Survey 2 form offers none of the universities they named, or they had not decided on a field (or picked "Other").
Universities: changed = the list is no longer the same, counting only universities the form offers.
Fields: changed = the broad areas are no longer the same (free text in Survey 1 is already sorted into these areas)."""
import re
import sqlite3
from config.config import DATABASE_FILE, BOOTCAMP_YEAR

AREAS = {
    "Law": ["Law"],
    "Business/Economics": ["Business & Economics", "Economics"],
    "Medicine/Health": ["Medicine & Health Sciences"],
    "STEM/Engineering": ["Computer Science", "Mechanical Engineering", "Electrical Engineering", "Chemical Engineering",
                         "Biomedical Engineering", "Physics", "Chemistry", "Mathematics", "Biology", "Environmental Science"],
    "Social Sciences": ["Psychology", "Political Science", "Sociology", "International Relations", "Anthropology"],
    "Humanities": ["Literature & Languages", "History", "Philosophy", "Classics"],
    "Arts/Media": ["Architecture", "Arts & Design", "Music"],
}
AREA_OF = {label: area for area, labels in AREAS.items() for label in labels}


def _picks(v):
    return {p.strip() for p in str(v or "").split(" | ") if p.strip()}


def _tally(pairs):
    t = {"changed": 0, "same": 0, "unclear": 0}
    for before, now in pairs:
        t["unclear" if not before or not now else "same" if before == now else "changed"] += 1
    return t


def plan_changes(year=BOOTCAMP_YEAR):
    conn = sqlite3.connect(DATABASE_FILE)
    try:
        rows = conn.execute(f"""SELECT p.candidate_id, p.dream_universities, m.changed_universities, m.changed_major
            FROM pre_bootcamp_{year} p JOIN mid_bootcamp_{year} m USING (candidate_id)""").fetchall()
        options = [r[0] for r in conn.execute("""SELECT DISTINCT c.label FROM survey_choices c JOIN survey_forms f USING (form_id)
            WHERE f.year=? AND f.survey_no=2 AND c.column_name='changed_universities'""", (year,))]
        aliases = [re.compile(r[0], re.I) for r in conn.execute("SELECT pattern FROM university_aliases")]
        areas = {}
        for cid, cat in conn.execute(f"SELECT candidate_id, category FROM field_categories_{year}"):
            if cat != "Undecided/Exploring":
                areas.setdefault(cid, set()).add(cat)
    except sqlite3.Error:
        return []   # a new cohort without these tables yet: the page leaves the section out
    finally:
        conn.close()
    if not rows or not options:
        return []
    find = {o: [a for a in aliases if a.search(o)] or [re.compile(r"\b" + re.escape(o.split()[0]) + r"\b", re.I)] for o in options}
    unis = _tally(({o for o in options if any(a.search(before or "") for a in find[o])}, _picks(now)) for _, before, now, _ in rows)
    majors = _tally((areas.get(cid, set()), {AREA_OF[p] for p in _picks(now) if p in AREA_OF}) for cid, _, _, now in rows)
    return [{"key": "universities", **unis}, {"key": "majors", **majors}]
