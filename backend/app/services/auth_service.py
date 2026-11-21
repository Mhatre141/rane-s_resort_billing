from typing import Optional
from sqlalchemy.orm import Session
from sqlalchemy import or_, select
from app.models.user import User
from app.core.security import verify_password, get_password_hash


class AuthService:
    @staticmethod
    def authenticate_admin(
        db: Session,
        username_or_email: str,
        password: str,
    ) -> Optional[User]:
        """
        Authenticates an admin user using username or email and plaintext password.
        Returns the User instance on success or None if credentials are invalid or user is inactive.
        Does not reveal whether username or password was incorrect.
        """
        stmt = select(User).where(
            or_(
                User.username == username_or_email.strip(),
                User.email == username_or_email.strip().lower(),
            )
        )
        user = db.execute(stmt).scalar_one_or_none()
        if not user:
            return None
        if not verify_password(password, user.password_hash):
            return None
        if not user.is_active:
            return None
        return user

    @staticmethod
    def get_by_id(db: Session, user_id: int) -> Optional[User]:
        """Retrieves a user by primary key ID."""
        return db.get(User, user_id)

    @staticmethod
    def get_by_username_or_email(
        db: Session,
        username: str,
        email: str,
    ) -> Optional[User]:
        """Checks if a user already exists with given username or email."""
        stmt = select(User).where(
            or_(User.username == username.strip(), User.email == email.strip().lower())
        )
        return db.execute(stmt).scalar_one_or_none()

    @staticmethod
    def create_admin(
        db: Session,
        username: str,
        email: str,
        password: str,
    ) -> User:
        """Creates a new admin user with hashed password."""
        hashed_password = get_password_hash(password)
        admin = User(
            username=username.strip(),
            email=email.strip().lower(),
            password_hash=hashed_password,
            is_active=True,
        )
        db.add(admin)
        db.commit()
        db.refresh(admin)
        return admin


auth_service = AuthService()

