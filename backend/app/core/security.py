from dataclasses import dataclass
from typing import Optional
import jwt
from jwt import PyJWKClient
from fastapi import Depends, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.database.session import get_db
from app.models.entities import User

bearer_scheme = HTTPBearer(auto_error=False)


@dataclass
class AuthClaims:
    provider_user_id: str
    email: Optional[str] = None
    full_name: Optional[str] = None


def _verify_clerk_token(token: str, settings: Settings) -> AuthClaims:
    if not settings.CLERK_JWKS_URL:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="CLERK_JWKS_URL is not configured on the backend.",
        )
    try:
        jwk_client = PyJWKClient(settings.CLERK_JWKS_URL)
        signing_key = jwk_client.get_signing_key_from_jwt(token)
        payload = jwt.decode(
            token,
            signing_key.key,
            algorithms=["RS256"],
            options={"verify_aud": False},
        )
        sub = payload.get("sub")
        if not sub:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid authentication token: missing subject.",
            )
        return AuthClaims(
            provider_user_id=sub,
            email=payload.get("email"),
            full_name=payload.get("name"),
        )
    except jwt.PyJWTError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Invalid or expired authentication token: {exc}",
        ) from exc


def get_current_user(
    request: Request,
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme),
    settings: Settings = Depends(get_settings),
    db: Session = Depends(get_db),
) -> User:
    """
    Modular authentication dependency.
    Verifies Clerk JWTs by default; can be swapped to Supabase Auth by adding a provider branch.
    """
    claims: Optional[AuthClaims] = None

    if credentials and credentials.credentials:
        if settings.AUTH_PROVIDER == "clerk":
            claims = _verify_clerk_token(credentials.credentials, settings)
        else:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Unsupported AUTH_PROVIDER: {settings.AUTH_PROVIDER}",
            )
    elif settings.APP_ENV == "development" and settings.ALLOW_DEV_AUTH_BYPASS:
        dev_user_id = request.headers.get("X-Dev-User-Id", "dev_student_local")
        claims = AuthClaims(
            provider_user_id=dev_user_id,
            email="student@local.dev",
            full_name="Local Student",
        )
    else:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required. Provide a valid Bearer token.",
        )

    user = db.query(User).filter(User.clerk_user_id == claims.provider_user_id).first()
    if not user:
        user = User(
            clerk_user_id=claims.provider_user_id,
            email=claims.email or f"{claims.provider_user_id}@clerk.local",
            full_name=claims.full_name or "Student",
        )
        db.add(user)
        db.commit()
        db.refresh(user)
    return user
