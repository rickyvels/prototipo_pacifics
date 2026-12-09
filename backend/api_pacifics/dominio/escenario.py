"""Rules for the Andina Pay demonstration scenario."""

from dataclasses import dataclass
from datetime import datetime, timezone
from typing import NotRequired, TypedDict


SOURCES = {"AWS", "Tenable", "Red Team", "SIEM / EDR"}
MAX_LONGITUD_COMENTARIO = 2000
WRITE_ROLES = {
    "import": {"analyst", "admin"},
    "verify": {"analyst", "admin"},
    "approve": {"admin"},
    "reject": {"admin"},
    "request-evidence": {"admin"},
    "reopen": {"admin"},
    "refresh-evidence": {"admin"},
    "reset": {"admin"},
}
DECISIONS = {
    "approve": ("approved", "HITL_APPROVED", "Propuesta aprobada"),
    "reject": ("rejected", "HITL_REJECTED", "Propuesta rechazada"),
    "request-evidence": ("awaiting_evidence", "HITL_EVIDENCE_REQUESTED", "Evidencia solicitada"),
    "reopen": ("pending", "HITL_REOPENED", "Revisión reabierta"),
    "refresh-evidence": ("pending", "HITL_EVIDENCE_REVISED", "Evidencia de prueba revisada"),
    "verify": ("approved", "HITL_VERIFIED", "Cambio verificado en el modelo"),
}


@dataclass(frozen=True, slots=True)
class AccionEscenario:
    tipo: str
    valor: str | None = None
    revision: int | None = None
    revisada: bool = False


class EventoEscenario(TypedDict):
    time: str
    event: str
    detail: str


class RevisionEscenario(TypedDict):
    at: str
    event: str
    title: str
    note: str
    revision: int
    actor: str


class DecisionEscenario(TypedDict):
    status: str
    reason: str
    evidenceRevision: int
    approvedRevision: int | None
    history: list[RevisionEscenario]
    executionRecorded: bool


class EstadoEscenario(TypedDict):
    approved: bool
    verified: bool
    imports: list[str]
    logs: list[EventoEscenario]
    decision: NotRequired[DecisionEscenario]


def audit_event(event: str, detail: str) -> EventoEscenario:
    return {
        "time": datetime.now(timezone.utc).isoformat(timespec="milliseconds"),
        "event": event,
        "detail": detail,
    }


def initial_state() -> EstadoEscenario:
    return {
        "approved": False,
        "verified": False,
        "imports": [],
        "logs": [audit_event("DEMO_INITIALIZED", "Conjunto ficticio Andina Pay cargado")],
    }


class InvalidAction(ValueError):
    pass


class ActionConflict(ValueError):
    pass


class ActionForbidden(PermissionError):
    pass


def permitted_actions(role: str) -> list[str]:
    return [action for action, roles in WRITE_ROLES.items() if role in roles]


def authorize_action(role: str, action: str) -> None:
    if action not in WRITE_ROLES:
        raise InvalidAction("Acción inválida")
    if role not in WRITE_ROLES[action]:
        raise ActionForbidden("Tu rol no permite esta acción")


def record_decision(state: EstadoEscenario, command: AccionEscenario, actor: str) -> EstadoEscenario:
    action = command.tipo
    decision = state.setdefault("decision", {
        "status": "approved" if state["approved"] else "pending",
        "reason": "",
        "evidenceRevision": 1,
        "approvedRevision": 1 if state["approved"] else None,
        "history": [],
        "executionRecorded": False,
    })
    note = command.valor or ""
    if len(note) > MAX_LONGITUD_COMENTARIO:
        raise InvalidAction("Comentario inválido")
    note = note.strip()
    if state["verified"]:
        raise ActionConflict("La propuesta ya fue verificada")
    if command.revision != decision["evidenceRevision"]:
        raise ActionConflict("La revisión cambió. Actualiza la consola y vuelve a intentarlo.")
    if action == "approve":
        if decision["status"] != "pending":
            raise ActionConflict("Reabre la revisión antes de aprobar")
        if not command.revisada:
            raise InvalidAction("Confirma que revisaste la evidencia")
    elif action == "verify":
        if not state["approved"] or decision["approvedRevision"] != decision["evidenceRevision"]:
            raise ActionConflict("Hace falta una aprobación vigente")
        state["verified"] = True
        decision["executionRecorded"] = True
    elif action in {"reject", "request-evidence"} and not note:
        raise InvalidAction("Añade un motivo para registrar la decisión")
    elif action == "refresh-evidence":
        decision["evidenceRevision"] += 1
    status, event, title = DECISIONS[action]
    state["approved"] = status == "approved"
    decision["status"] = status
    if action != "verify":
        decision["reason"] = note
    decision["approvedRevision"] = decision["evidenceRevision"] if state["approved"] else None
    detail = f"{title} · Revisión {decision['evidenceRevision']}"
    if note:
        detail += f" · {note}"
    log = audit_event(event, detail)
    decision["history"].insert(0, {
        "at": log["time"], "event": event, "title": title, "note": note,
        "revision": decision["evidenceRevision"], "actor": actor,
    })
    state["logs"].insert(0, log)
    return state


def apply_action(state: EstadoEscenario, command: AccionEscenario, actor: str) -> EstadoEscenario:
    action = command.tipo
    if action == "reset":
        return initial_state()
    if action in DECISIONS:
        return record_decision(state, command, actor)
    if action != "import":
        raise InvalidAction("Acción inválida")
    source = command.valor
    if source is None or source not in SOURCES:
        raise InvalidAction("Fuente inválida")
    if source not in state["imports"]:
        state["imports"].append(source)
    state["logs"].insert(0, audit_event("IMPORT_DEMO", f"{source} · conjunto ficticio"))
    return state
