from typing import Any, Dict
from sqlalchemy.orm import Session

from app.models.operations import AdminAuditLog
from app.models.user import AdminUser


def log_admin_action(
    db: Session,
    admin: AdminUser,
    action: str,
    entity_type: str,
    entity_id: Any = "",
    details: Dict[str, Any] | None = None,
) -> None:
    """Record an immutable audit log entry for an administrative mutation."""
    db.add(
        AdminAuditLog(
            admin_id=admin.id,
            admin_email=admin.email,
            action=action,
            entity_type=entity_type,
            entity_id=str(entity_id),
            details=details or {},
        )
    )
