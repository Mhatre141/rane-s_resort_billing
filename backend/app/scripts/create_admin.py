import argparse
import os
import sys
from getpass import getpass

# Add backend directory to sys.path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))

from app.database.session import SessionLocal, engine
from app.models import Base
from app.services.auth_service import auth_service
from app.core.security import get_password_hash


def main():
    parser = argparse.ArgumentParser(
        description="Create or reset the initial Administrator account for Rane's Resort."
    )
    parser.add_argument("--username", help="Admin username (default: reads ADMIN_USERNAME env var or prompts)")
    parser.add_argument("--email", help="Admin email address (default: reads ADMIN_EMAIL env var or prompts)")
    parser.add_argument("--password", help="Admin password (default: reads ADMIN_PASSWORD env var or prompts securely)")

    args = parser.parse_args()

    username = args.username or os.environ.get("ADMIN_USERNAME")
    email = args.email or os.environ.get("ADMIN_EMAIL")
    password = args.password or os.environ.get("ADMIN_PASSWORD")

    print("\n--- Rane's Resort Admin Setup ---")
    if not username:
        username = input("Enter admin username: ").strip()
    if not email:
        email = input("Enter admin email: ").strip()
    if not password:
        password = getpass("Enter admin password (min 6 chars): ").strip()
        confirm = getpass("Confirm password: ").strip()
        if password != confirm:
            print("Error: Passwords do not match. Aborting.")
            sys.exit(1)

    if not username or not email or not password:
        print("Error: Username, email, and password are all required.")
        sys.exit(1)

    if len(password) < 6:
        print("Error: Password must be at least 6 characters.")
        sys.exit(1)

    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        existing = auth_service.get_by_username_or_email(db, username=username, email=email)
        if existing:
            print(f"\nUser with username '{username}' or email '{email}' already exists.")
            existing.password_hash = get_password_hash(password)
            existing.is_active = True
            db.commit()
            print(f"Successfully updated password for existing admin '{existing.username}'.")
        else:
            admin = auth_service.create_admin(
                db,
                username=username,
                email=email,
                password=password,
            )
            print(f"\nSuccessfully created administrator: '{admin.username}' ({admin.email}) [ID: {admin.id}]")
    except Exception as e:
        print(f"Error creating admin: {e}")
        db.rollback()
        sys.exit(1)
    finally:
        db.close()


if __name__ == "__main__":
    main()

