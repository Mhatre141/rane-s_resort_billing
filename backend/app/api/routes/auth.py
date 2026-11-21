from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.orm import Session
from app.api.deps import get_current_admin
from app.core.config import settings
from app.core.security import create_access_token
from app.database.session import get_db
from app.models.user import User
from app.schemas.auth import AdminResponse, LoginRequest, Token
from app.schemas.common import MessageResponse
from app.services.auth_service import auth_service

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/login", response_model=Token)
async def login(
    request: Request,
    db: Session = Depends(get_db),
) -> Token:
    """
    Authenticate the resort administrator and issue a signed JWT access token.
    Supports both JSON body (username_or_email, password) and form data.
    """
    content_type = request.headers.get("content-type", "")
    identifier: Optional[str] = None
    password: Optional[str] = None

    if "application/json" in content_type:
        try:
            body = await request.json()
            identifier = body.get("username_or_email") or body.get("username")
            password = body.get("password")
        except Exception:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid JSON payload",
            )
    else:
        try:
            form = await request.form()
            identifier = form.get("username") or form.get("username_or_email")
            password = form.get("password")
        except Exception:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid form data",
            )

    if not identifier or not password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Both username/email and password are required",
        )

    user = auth_service.authenticate_admin(
        db,
        username_or_email=identifier,
        password=password,
    )
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username/email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )

    access_token = create_access_token(subject=user.id)
    return Token(
        access_token=access_token,
        token_type="bearer",
        expires_in_minutes=settings.JWT_ACCESS_TOKEN_EXPIRE_MINUTES,
    )


@router.get("/me", response_model=AdminResponse)
def get_current_admin_profile(
    current_admin: User = Depends(get_current_admin),
) -> AdminResponse:
    """
    Protected endpoint: Returns the profile of the currently authenticated administrator.
    """
    return current_admin


@router.post("/logout", response_model=MessageResponse)
def logout(
    current_admin: User = Depends(get_current_admin),
) -> MessageResponse:
    """
    Logout endpoint for client session cleanup.
    Instructs the frontend to discard the stored JWT token.
    """
    return MessageResponse(
        message="Successfully signed out of Rane's Resort Billing Console",
        success=True,
    )
