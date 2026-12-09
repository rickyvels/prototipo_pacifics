from dataclasses import dataclass


SESSION_SECONDS = 8 * 60 * 60
LOGIN_WINDOW = 60
LOGIN_ATTEMPTS = 5
ROLES = ("viewer", "analyst", "admin")


@dataclass(frozen=True)
class Account:
    email: str
    organization: str
    role: str
